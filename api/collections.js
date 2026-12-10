import supabase from './db-client.js';
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const { active } = req.query;
      let query = supabase.from('collections').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: true });
      if (active === 'true') query = query.eq('is_active', true);
      const { data, error } = await query;
      if (error) throw error;
      // Only display published collections containing published products — filter those with at least one product
      // For now return all active; frontend will filter empty
      return res.status(200).json(data);
    }
    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return res.status(401).json({ error: 'Invalid session' });
      const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
      if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
      const { name, slug, description, cover_image_path, display_order, is_active } = req.body;
      if (!name || !slug) return res.status(400).json({ error: 'name and slug required' });
      const { data, error } = await supabase.from('collections').insert({ name, slug: slug.toLowerCase().trim(), description, cover_image_path, display_order: display_order||0, is_active: is_active!==undefined? is_active:true }).select().single();
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'create_collection', resource_type: 'collections', resource_id: String(data.id), details: { name, slug } });
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user } } = await supabase.auth.getUser(token);
      if (!user) return res.status(401).json({ error: 'Invalid session' });
      const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
      if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
      const { id, name, slug, description, cover_image_path, display_order, is_active } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const updates = {};
      if (name!==undefined) updates.name=name;
      if (slug!==undefined) updates.slug=slug.toLowerCase().trim();
      if (description!==undefined) updates.description=description;
      if (cover_image_path!==undefined) updates.cover_image_path=cover_image_path;
      if (display_order!==undefined) updates.display_order=display_order;
      if (is_active!==undefined) updates.is_active=is_active;
      updates.updated_at = new Date().toISOString();
      const { data, error } = await supabase.from('collections').update(updates).eq('id', id).select().single();
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'update_collection', resource_type: 'collections', resource_id: String(id), details: updates });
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
      const { error } = await supabase.from('collections').delete().eq('id', id);
      if (error) throw error;
      await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'delete_collection', resource_type: 'collections', resource_id: String(id), details: {} });
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
