import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

const attempts = new Map();
function rateLimit(key, max = 5, windowMs = 60000) {
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  attempts.set(key, recent);
  return true;
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || ''));
}

export default async function handler(req, res) {
  applyCors(res, ['GET', 'POST', 'PUT', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const session = await requireAdmin(req, res, 'orders:read');
      if (!session) return;
      const { data, error } = await supabase
        .from('quotations')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
      if (!rateLimit(`quote_${ip}`)) return res.status(429).json({ error: 'Too many requests' });

      const payload = req.body || {};
      if (!payload.customer_name || String(payload.customer_name).trim().length < 2) {
        return res.status(400).json({ error: 'Name required' });
      }
      if (!isValidEmail(payload.customer_email)) return res.status(400).json({ error: 'Valid email required' });

      // Quotation totals are quoted by staff, never by the client.
      const row = {
        customer_name: String(payload.customer_name).trim().slice(0, 120),
        customer_email: String(payload.customer_email).toLowerCase().trim(),
        customer_phone: payload.customer_phone ? String(payload.customer_phone).slice(0, 40) : null,
        company: payload.company ? String(payload.company).slice(0, 160) : null,
        items: Array.isArray(payload.items) ? payload.items.slice(0, 50) : [],
        total: 0,
        delivery_method: payload.delivery_method ? String(payload.delivery_method).slice(0, 80) : null,
        status: 'New',
        notes: payload.notes ? String(payload.notes).slice(0, 4000) : null,
      };

      const { data, error } = await supabase.from('quotations').insert(row).select().single();
      if (error) throw error;

      try {
        await supabase.from('quotation_activity_logs').insert({
          quotation_id: data.id,
          action: 'created',
          actor: 'customer',
          details: { source: 'website' },
        });
      } catch {}

      return res.status(201).json({ ok: true, id: data.id });
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'orders:write');
      if (!session) return;
      const id = req.body?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });

      const allowed = ['status', 'notes', 'total', 'items', 'delivery_method'];
      const updates = {};
      for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
      if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No updatable fields supplied' });

      const { data, error } = await supabase.from('quotations').update(updates).eq('id', id).select().single();
      if (error) throw error;

      try {
        await supabase.from('quotation_activity_logs').insert({
          quotation_id: id,
          action: 'updated',
          actor: session.user.email,
          details: updates,
        });
      } catch {}

      await logAudit(session, 'quotation_update', 'quotation', id, updates);
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('quotations API error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
