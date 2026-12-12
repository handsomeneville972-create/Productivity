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
      const session = await requireAdmin(req, res, 'customers:read');
      if (!session) return;
      const { data, error } = await supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0];
      if (!rateLimit(`enquiry_${ip}`)) return res.status(429).json({ error: 'Too many requests' });

      const payload = req.body || {};
      if (!payload.name || String(payload.name).trim().length < 2) {
        return res.status(400).json({ error: 'Name required' });
      }
      if (!isValidEmail(payload.email)) return res.status(400).json({ error: 'Valid email required' });

      const row = {
        type: payload.type ? String(payload.type).slice(0, 40) : 'general',
        name: String(payload.name).trim().slice(0, 120),
        email: String(payload.email).toLowerCase().trim(),
        phone: payload.phone ? String(payload.phone).slice(0, 40) : null,
        message: payload.message ? String(payload.message).slice(0, 4000) : '',
        status: 'New',
      };

      const { data, error } = await supabase.from('enquiries').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json({ ok: true, id: data.id });
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'customers:write');
      if (!session) return;
      const id = req.body?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });
      const allowed = ['status', 'message', 'phone'];
      const updates = {};
      for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
      if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No updatable fields supplied' });
      const { data, error } = await supabase.from('enquiries').update(updates).eq('id', id).select().single();
      if (error) throw error;
      await logAudit(session, 'enquiry_update', 'enquiry', id, updates);
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('enquiries API error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
