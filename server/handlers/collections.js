import supabase from '../lib/db-client.js';
import { applyCors, logAudit, methodNotAllowed, requireAdmin } from '../lib/auth.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normaliseSlug(value) {
  return String(value || '').toLowerCase().trim();
}

export default async function handler(req, res) {
  applyCors(res, ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      // Public storefront read: only active collections are exposed anonymously.
      let query = supabase
        .from('collections')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });

      const wantsAll = req.query?.all === 'true';
      if (wantsAll) {
        const session = await requireAdmin(req, res, 'store:read');
        if (!session) return;
      } else {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { name, slug, description, cover_image_path, display_order, is_active } = req.body || {};
      const cleanSlug = normaliseSlug(slug);
      if (!name || !cleanSlug) return res.status(400).json({ error: 'name and slug required' });
      if (!SLUG_RE.test(cleanSlug)) return res.status(400).json({ error: 'slug must be lowercase letters, numbers and dashes' });

      const { data, error } = await supabase
        .from('collections')
        .insert({
          name: String(name).slice(0, 200),
          slug: cleanSlug,
          description: description ? String(description).slice(0, 4000) : null,
          cover_image_path: cover_image_path || null,
          display_order: Number.isFinite(Number(display_order)) ? Number(display_order) : 0,
          is_active: is_active !== undefined ? Boolean(is_active) : true,
        })
        .select()
        .single();
      if (error) throw error;

      await logAudit(session, 'create_collection', 'collections', data.id, { name: data.name, slug: data.slug });
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { id, name, slug, description, cover_image_path, display_order, is_active } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      const updates = {};
      if (name !== undefined) updates.name = String(name).slice(0, 200);
      if (slug !== undefined) {
        const cleanSlug = normaliseSlug(slug);
        if (!SLUG_RE.test(cleanSlug)) return res.status(400).json({ error: 'slug must be lowercase letters, numbers and dashes' });
        updates.slug = cleanSlug;
      }
      if (description !== undefined) updates.description = description ? String(description).slice(0, 4000) : null;
      if (cover_image_path !== undefined) updates.cover_image_path = cover_image_path || null;
      if (display_order !== undefined) updates.display_order = Number(display_order) || 0;
      if (is_active !== undefined) updates.is_active = Boolean(is_active);
      updates.updated_at = new Date().toISOString();

      const { data, error } = await supabase.from('collections').update(updates).eq('id', id).select().single();
      if (error) throw error;

      await logAudit(session, 'update_collection', 'collections', id, updates);
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      const { error } = await supabase.from('collections').delete().eq('id', id);
      if (error) throw error;

      await logAudit(session, 'delete_collection', 'collections', id, {});
      return res.status(200).json({ ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PUT', 'DELETE']);
  } catch (err) {
    console.error('collections error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
