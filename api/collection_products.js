import supabase from './db-client.js';
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const { collection_id } = req.query;
      let query = supabase.from('collection_products').select('*, products(*)').order('display_order', { ascending: true });
      if (collection_id) query = query.eq('collection_id', collection_id);
      const { data, error } = await query;
      if (error) throw error;
      // Filter only published products that are not out of stock? For now return all, frontend filters
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return res.status(401).json({ error: 'Invalid session' });
      const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
      if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
      const { collection_id, product_id, display_order } = req.body;
      if (!collection_id || !product_id) return res.status(400).json({ error: 'collection_id and product_id required' });
      // Prevent duplicate
      const { data: existing } = await supabase.from('collection_products').select('id').eq('collection_id', collection_id).eq('product_id', product_id).maybeSingle();
      if (existing) return res.status(409).json({ error: 'Product already in collection' });
      const { data, error } = await supabase.from('collection_products').insert({ collection_id, product_id, display_order: display_order||0 }).select().single();
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'add_to_collection', resource_type: 'collection_products', resource_id: String(data.id), details: { collection_id, product_id } });
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return res.status(401).json({ error: 'Invalid session' });
      const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
      if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
      const { id, display_order } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { data, error } = await supabase.from('collection_products').update({ display_order }).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return res.status(401).json({ error: 'Invalid session' });
      const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
      if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase.from('collection_products').delete().eq('id', id);
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'remove_from_collection', resource_type: 'collection_products', resource_id: String(id), details: {} });
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
