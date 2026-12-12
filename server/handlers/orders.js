import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

// Delivery fees mirror the checkout UI (KES). Admin edits in Store Settings
// (site_settings.delivery_fee) override these defaults.
const DELIVERY_FEES = {
  Nairobi: 1500,
  Mombasa: 2200,
  Kisumu: 1800,
  Nakuru: 1700,
  Eldoret: 2000,
  Default: 2000,
};

// Simple in-memory rate limiting. Serverless instances are short lived so this
// is a best-effort guard, not a durable limiter.
const attempts = new Map();
function rateLimit(key, max = 10, windowMs = 60000) {
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  attempts.set(key, recent);
  return true;
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || ''));
}

function normalizeKEPhone(input) {
  let p = String(input || '').replace(/\s+/g, '').replace(/[-()]/g, '');
  if (p.startsWith('0')) p = '+254' + p.slice(1);
  if (p.startsWith('254')) p = '+' + p;
  if (!p.startsWith('+')) p = '+254' + p.replace(/^\+/, '');
  return /^\+254[17]\d{8}$/.test(p) ? p : null;
}

function makeTrackingCode() {
  return 'SCP-' + Math.random().toString(36).substring(2, 8).toUpperCase();
}

function feeFromSettings(fees, city) {
  if (!fees || typeof fees !== 'object') return null;
  const raw = fees[city] ?? fees[String(city || '').toLowerCase()];
  const n = Number(raw);
  return raw !== undefined && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

async function savedDeliveryFees() {
  try {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'delivery_fee')
      .maybeSingle();
    return data?.value && typeof data.value === 'object' ? data.value : null;
  } catch {
    return null;
  }
}

function deliveryFeeFor(city, method, savedFees) {
  if (method === 'collection') return 0;
  return feeFromSettings(savedFees, city) ?? feeFromSettings(savedFees, 'Default') ?? DELIVERY_FEES[city] ?? DELIVERY_FEES.Default;
}

export default async function handler(req, res) {
  applyCors(res, ['GET', 'POST', 'PUT', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { tracking_code } = req.query;

      // Guest order lookup is scoped strictly to the tracking code.
      if (tracking_code) {
        if (!rateLimit(`${clientIp(req)}_track`, 20)) {
          return res.status(429).json({ error: 'Too many requests' });
        }
        const { data, error } = await supabase
          .from('orders')
          .select('id,tracking_code,total,status,payment_status,delivery_method,created_at')
          .eq('tracking_code', String(tracking_code).toUpperCase())
          .maybeSingle();
        if (error) throw error;
        return res.status(200).json(data ? [data] : []);
      }

      const session = await requireAdmin(req, res, 'orders:read');
      if (!session) return;

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      if (!rateLimit(`${clientIp(req)}_order`, 10)) {
        return res.status(429).json({ error: 'Too many requests, please wait a minute' });
      }

      const payload = req.body || {};
      const errors = {};

      if (!payload.customer_name || String(payload.customer_name).trim().length < 2) {
        errors.customer_name = 'Full name required';
      }
      if (!isValidEmail(payload.customer_email)) errors.customer_email = 'Valid email required';

      const phone = normalizeKEPhone(payload.customer_phone);
      if (!phone) errors.customer_phone = 'Valid Kenyan phone required';

      const deliveryMethod = payload.delivery_method === 'collection' ? 'collection' : 'delivery';
      if (deliveryMethod === 'delivery' && !String(payload.address || '').trim()) {
        errors.address = 'Delivery address required';
      }

      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0) errors.items = 'Cart is empty';
      if (items.length > 30) errors.items = 'Too many items in one order';

      const paymentMethod = ['paystack', 'mpesa', 'cash', 'cod', 'bank'].includes(payload.payment_method)
        ? payload.payment_method
        : 'paystack';

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: errors });
      }

      // Idempotency: replaying the same key returns the original order.
      const idempotencyKey = payload.idempotency_key ? String(payload.idempotency_key) : null;
      if (idempotencyKey) {
        const { data: existing } = await supabase
          .from('orders')
          .select('*')
          .eq('idempotency_key', idempotencyKey)
          .maybeSingle();
        if (existing) return res.status(200).json(existing);
      }

      // Prices and stock always come from the database, never from the client.
      const pricedItems = [];
      for (const item of items) {
        const productId = Number(item.id);
        const qty = Number(item.qty);
        if (!Number.isFinite(productId) || !Number.isInteger(qty) || qty < 1 || qty > 50) {
          return res.status(400).json({ error: 'Invalid item' });
        }
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('id, name, price, stock')
          .eq('id', productId)
          .maybeSingle();
        if (productError) throw productError;
        if (!product) return res.status(400).json({ error: 'A product in your cart is no longer available' });
        if (product.stock < qty) {
          return res.status(409).json({ error: `Only ${product.stock} left of ${product.name}` });
        }
        pricedItems.push({
          id: product.id,
          name: product.name,
          price: Number(product.price),
          qty,
          lineTotal: Number(product.price) * qty,
        });
      }

      const subtotal = pricedItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const deliveryFee = deliveryFeeFor(payload.city, deliveryMethod, await savedDeliveryFees());
      const total = subtotal + deliveryFee;

      // Reserve stock atomically; roll back anything already taken on failure.
      const reserved = [];
      for (const item of pricedItems) {
        const { data: remaining, error: rpcError } = await supabase.rpc('decrement_product_stock', {
          p_product_id: item.id,
          p_qty: item.qty,
        });
        if (rpcError) {
          for (const done of reserved) {
            await supabase.rpc('increment_product_stock', { p_product_id: done.id, p_qty: done.qty });
          }
          throw rpcError;
        }
        if (remaining === null || remaining === undefined) {
          for (const done of reserved) {
            await supabase.rpc('increment_product_stock', { p_product_id: done.id, p_qty: done.qty });
          }
          return res.status(409).json({ error: `Sorry, ${item.name} just sold out` });
        }
        reserved.push(item);
      }

      const orderRow = {
        customer_name: String(payload.customer_name).trim(),
        customer_email: String(payload.customer_email).toLowerCase().trim(),
        customer_phone: phone,
        items: pricedItems.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
        total,
        delivery_method: deliveryMethod,
        address: deliveryMethod === 'delivery' ? String(payload.address || '').trim() : null,
        city: deliveryMethod === 'delivery' ? String(payload.city || 'Nairobi').trim() : null,
        delivery_fee: deliveryFee,
        payment_method: paymentMethod,
        payment_status: 'Pending',
        status: 'Processing',
        // The tracking code is always generated here. A client-supplied code
        // would let anyone pick the lookup key for guest order tracking.
        tracking_code: makeTrackingCode(),
        notes: payload.notes ? String(payload.notes).slice(0, 1000) : null,
        idempotency_key: idempotencyKey,
        paystack_amount_kobo: paymentMethod === 'paystack' ? total * 100 : null,
      };

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderRow)
        .select()
        .single();

      if (orderError) {
        for (const done of reserved) {
          await supabase.rpc('increment_product_stock', { p_product_id: done.id, p_qty: done.qty });
        }
        if (String(orderError.message).includes('duplicate') && idempotencyKey) {
          const { data: existing } = await supabase
            .from('orders')
            .select('*')
            .eq('idempotency_key', idempotencyKey)
            .maybeSingle();
          if (existing) return res.status(200).json(existing);
        }
        throw orderError;
      }

      try {
        await supabase.from('order_items').insert(
          pricedItems.map((item) => ({
            order_id: order.id,
            inventory_id: item.id,
            product_name: item.name,
            quantity: item.qty,
            unit_price: item.price,
            total_price: item.lineTotal,
          }))
        );
        await supabase.from('inventory_movements').insert(
          pricedItems.map((item) => ({
            inventory_id: item.id,
            movement_type: 'out',
            quantity: item.qty,
            reference: order.tracking_code,
            notes: 'Order reservation',
          }))
        );
      } catch (sideEffectError) {
        console.error('order side effects failed', sideEffectError);
      }

      return res.status(201).json(order);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'orders:write');
      if (!session) return;

      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      const allowed = ['status', 'payment_status', 'notes', 'tracking_code', 'address', 'city'];
      const updates = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) updates[key] = req.body[key];
      }
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ error: 'No updatable fields supplied' });
      }

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;

      await logAudit(session, 'order_update', 'order', id, updates);
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('orders error', err);
    return res.status(500).json({ error: 'Unable to process order' });
  }
}
