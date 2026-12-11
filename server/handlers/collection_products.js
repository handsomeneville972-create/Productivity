import supabase from '../lib/db-client.js';
import { applyCors, logAudit, methodNotAllowed, requireAdmin } from '../lib/auth.js';

export default async function handler(req, res) {
  applyCors(res, ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { collection_id } = req.query || {};
      let query = supabase
        .from('collection_products')
        .select('*, products(*)')
        .order('display_order', { ascending: true });
      if (collection_id) query = query.eq('collection_id', collection_id);

      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { collection_id, product_id, display_order } = req.body || {};
      if (!collection_id || !product_id) return res.status(400).json({ error: 'collection_id and product_id required' });

      const { data: existing } = await supabase
        .from('collection_products')
        .select('id')
        .eq('collection_id', collection_id)
        .eq('product_id', product_id)
        .maybeSingle();
      if (existing) return res.status(409).json({ error: 'Product already in collection' });

      const { data, error } = await supabase
        .from('collection_products')
        .insert({
          collection_id,
          product_id,
          display_order: Number.isFinite(Number(display_order)) ? Number(display_order) : 0,
        })
        .select()
        .single();
      if (error) throw error;

      await logAudit(session, 'add_to_collection', 'collection_products', data.id, { collection_id, product_id });
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { id, display_order } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      const { data, error } = await supabase
        .from('collection_products')
        .update({ display_order: Number(display_order) || 0 })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;

      await logAudit(session, 'reorder_collection_product', 'collection_products', id, { display_order });
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const session = await requireAdmin(req, res, 'store:write');
      if (!session) return;

      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'id required' });

      const { error } = await supabase.from('collection_products').delete().eq('id', id);
      if (error) throw error;

      await logAudit(session, 'remove_from_collection', 'collection_products', id, {});
      return res.status(200).json({ ok: true });
    }

    return methodNotAllowed(res, ['GET', 'POST', 'PUT', 'DELETE']);
  } catch (err) {
    console.error('collection_products error', err);
    return res.status(500).json({ error: 'Request failed' });
  }
}
