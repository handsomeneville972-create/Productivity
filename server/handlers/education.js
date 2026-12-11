import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

const FIELDS = ['title', 'category', 'excerpt', 'content', 'image', 'read_time', 'is_published'];

function pick(body) {
  const out = {};
  for (const key of FIELDS) if (body[key] !== undefined) out[key] = body[key];
  return out;
}

export default async function handler(req, res) {
  applyCors(res, ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('education_articles')
        .select('*')
        .order('id', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;
      const payload = pick(req.body || {});
      if (!payload.title) return res.status(400).json({ error: 'title is required' });
      const { data, error } = await supabase.from('education_articles').insert(payload).select().single();
      if (error) throw error;
      await logAudit(session, 'article_create', 'education_article', data.id, { title: data.title });
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;
      const id = req.body?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });
      const updates = pick(req.body || {});
      if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No updatable fields supplied' });
      const { data, error } = await supabase.from('education_articles').update(updates).eq('id', id).select().single();
      if (error) throw error;
      await logAudit(session, 'article_update', 'education_article', id, updates);
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });
      const { error } = await supabase.from('education_articles').delete().eq('id', id);
      if (error) throw error;
      await logAudit(session, 'article_delete', 'education_article', id);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('education API error', err);
    return res.status(500).json({ error: err.message });
  }
}
