import supabase from '../lib/db-client.js';

/**
 * Transactional email sender.
 *
 * SECURITY: this endpoint is intentionally reachable by guests (the checkout
 * fires confirmation emails after an order is created), so the recipient and
 * the order data are always re-derived from the database. The client can only
 * pick a template type and a tracking code.
 */

const BUSINESS_EMAIL = process.env.WEB_DESIGN_NOTIFICATION_EMAIL || 'info@scorptec.co.ke';

// Guests can call this endpoint, so keep a small throttle in place to stop
// anyone using it to flood a customer inbox.
const sends = new Map();
function rateLimit(key, max = 5, windowMs = 60000) {
  const now = Date.now();
  const recent = (sends.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  sends.set(key, recent);
  return true;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const businessOrigin = () => (process.env.VITE_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.scorptec.shop').replace(/\/$/, '');

function formatKES(n) {
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(n || 0));
}

const templates = {
  customer_order_received: (order) => ({
    subject: `SCORPTEC â€” Order received ${order.tracking_code}`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #E7E9E7;border-radius:16px;overflow:hidden">
      <div style="background:#17191C;color:white;padding:16px 20px"><span style="font-weight:800;letter-spacing:0.12em">SCORPTEC</span></div>
      <div style="padding:20px"><h2 style="margin:0 0 8px">Order received â€” ${order.tracking_code}</h2>
      <p style="color:#555">Hi ${order.customer_name},</p>
      <p>We received your order for ${formatKES(order.total)} (${order.delivery_method}). Payment status: ${order.payment_status}.</p>
      <p>Your tracking code is <strong>${order.tracking_code}</strong> â€” use the "Track order" box on the homepage to follow it.</p>
      <p><a href="${businessOrigin()}/">${businessOrigin()}</a></p>
      <p style="font-size:12px;color:#999">Westlands, Nairobi Â· ${BUSINESS_EMAIL}</p></div></div>`,
  }),
  customer_payment_confirmed: (order) => ({
    subject: `SCORPTEC â€” Payment confirmed ${order.tracking_code}`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #E7E9E7;border-radius:16px;overflow:hidden">
      <div style="background:#123B2C;color:white;padding:16px 20px">Payment confirmed</div>
      <div style="padding:20px"><p>Payment for ${order.tracking_code} verified â€” ${formatKES(order.total)} via ${order.payment_method}.</p>
      <p>Status: ${order.status}.</p></div></div>`,
  }),
  business_new_order: (order) => ({
    subject: `New order ${order.tracking_code} â€” ${order.customer_name}`,
    html: `<div style="font-family:Inter,Arial,sans-serif;padding:20px"><h3>New order ${order.tracking_code}</h3>
      <p>Customer: ${order.customer_name} (${order.customer_email}, ${order.customer_phone})</p>
      <p>Total: ${formatKES(order.total)} Â· ${order.delivery_method} Â· ${order.payment_status}</p>
      <p>Items: ${JSON.stringify(order.items || []).slice(0, 800)}</p></div>`,
  }),
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
    if (!rateLimit(`email_${ip}`)) return res.status(429).json({ error: 'Too many requests' });

    const body = req.body || {};
    const type = String(body.type || '');
    const template = templates[type];
    if (!template) return res.status(400).json({ error: 'Unknown template' });
    if (!body.to) return res.status(400).json({ error: 'to required' });

    const trackingCode = String(body.tracking_code || body.order?.tracking_code || '').toUpperCase();
    if (!trackingCode) return res.status(400).json({ error: 'tracking_code required' });

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('tracking_code', trackingCode)
      .maybeSingle();
    if (orderError) throw orderError;
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const recipient = String(body.to).toLowerCase().trim();
    const allowed = new Set([String(order.customer_email || '').toLowerCase(), BUSINESS_EMAIL.toLowerCase()]);
    if (!allowed.has(recipient)) return res.status(403).json({ error: 'Recipient not allowed for this order' });

    const { subject, html } = template({ ...order, customer_name: esc(order.customer_name) });

    // Provider integration point (Resend/SendGrid). Until a provider key is
    // configured the email is logged and recorded for retry.
    if (process.env.RESEND_API_KEY) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'SCORPTEC <orders@scorptec.shop>',
          to: [recipient],
          subject,
          html,
        }),
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Email provider error: ${response.status} ${detail.slice(0, 200)}`);
      }
    } else {
      console.log(`[email:simulated] ${type} -> ${recipient} :: ${subject}`);
    }

    try {
      await supabase.from('admin_audit_logs').insert({
        actor_user_id: null,
        actor_email: 'system_email',
        action: `email_${type}`,
        resource_type: 'email',
        resource_id: recipient,
        details: { subject, order_id: order.id, tracking: order.tracking_code },
      });
    } catch {}

    return res.status(200).json({ ok: true, subject, simulated: !process.env.RESEND_API_KEY });
  } catch (err) {
    console.error('email error', err);
    return res.status(200).json({ ok: false, error: 'Email could not be sent', retry: true });
  }
}
