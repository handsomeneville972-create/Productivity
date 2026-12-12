import supabase from '../lib/db-client.js';
import { applyCors, requireAdmin, logAudit } from '../lib/auth.js';

const PRODUCT_FIELDS = [
  'name', 'brand', 'category', 'price', 'original_price', 'condition',
  'condition_grade', 'condition_description', 'processor', 'ram', 'storage',
  'graphics', 'availability', 'stock', 'sku', 'is_featured', 'image', 'images',
  'rating', 'warranty_months', 'description', 'variants', 'subcategories',
];

function pickProductFields(body) {
  const out = {};
  for (const key of PRODUCT_FIELDS) {
    if (body[key] !== undefined) out[key] = body[key];
  }
  // A product carries at most five gallery images. The first image is the
  // main one stored in `image`; the rest go in `images`.
  if (Array.isArray(out.images)) {
    out.images = [...new Set(out.images.filter((u) => typeof u === 'string' && u.trim()).map((u) => u.trim()))].slice(0, 5);
  }
  if (typeof out.image === 'string') out.image = out.image.trim();
  return out;
}

export default async function handler(req, res) {
  applyCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      // Short cache: a visitor still sees current prices (max 60s old) and
      // Vercel can serve most catalogue reads without waking the server,
      // which is what produced the intermittent 499 "client closed" errors.
      const { q, category, limit, offset, page, pageSize, sort } = req.query;
      let query = supabase.from('products').select('*', { count: 'exact' });
      res.setHeader('Cache-Control', req.headers?.authorization
        ? 'private, no-store'
        : 'public, s-maxage=60, stale-while-revalidate=300');
      if (q) {
        // Strip characters that would break out of the PostgREST `or` filter.
        const safe = String(q).replace(/[,()\\%*]/g, ' ').trim().slice(0, 80);
        const s = `%${safe}%`;
        query = query.or(
          `name.ilike.${s},brand.ilike.${s},category.ilike.${s},processor.ilike.${s},ram.ilike.${s},storage.ilike.${s},graphics.ilike.${s}`
        );
      }
      if (category && category !== 'All') query = query.eq('category', category);

      if (sort === 'price-asc') query = query.order('price', { ascending: true });
      else if (sort === 'price-desc') query = query.order('price', { ascending: false });
      else if (sort === 'newest') query = query.order('id', { ascending: false });
      else if (sort === 'featured') query = query.order('is_featured', { ascending: false }).order('id', { ascending: false });
      else query = query.order('id', { ascending: true });

      const lim = Math.min(parseInt(limit || pageSize || '50', 10) || 50, 100);
      const off = parseInt(offset || '0', 10) || (page ? (parseInt(page, 10) - 1) * lim : 0);
      query = query.range(off, off + lim - 1);

      const { data, error, count } = await query;
      if (error) throw error;

      if (limit || offset || page || pageSize) {
        return res.status(200).json({
          data,
          count,
          page: page ? parseInt(page, 10) : Math.floor(off / lim) + 1,
          pageSize: lim,
        });
      }
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const session = await requireAdmin(req, res, 'products:write');
      if (!session) return;

      const payload = pickProductFields(req.body || {});
      if (!payload.name) return res.status(400).json({ error: 'name is required' });
      if (payload.price === undefined) return res.status(400).json({ error: 'price is required' });
      if (!payload.sku) payload.sku = 'SCP-' + Date.now().toString(36).toUpperCase();

      const { data, error } = await supabase.from('products').insert(payload).select().single();
      if (error) throw error;
      await logAudit(session, 'product_create', 'product', data.id, { name: data.name });
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'products:write');
      if (!session) return;

      const id = req.body?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });
      const updates = pickProductFields(req.body || {});
      if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No updatable fields supplied' });

      const { data, error } = await supabase.from('products').update(updates).eq('id', id).select().single();
      if (error) throw error;
      await logAudit(session, 'product_update', 'product', id, updates);
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const session = await requireAdmin(req, res, 'products:write');
      if (!session) return;

      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'id is required' });

      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      await logAudit(session, 'product_delete', 'product', id);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('products API error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
