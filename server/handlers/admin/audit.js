import supabase from '../../lib/db-client.js';
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
    if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
    const { data: perms } = await supabase.from('admin_role_permissions').select('admin_permissions(key)').eq('role_id', me.role_id);
    const keys = (perms || []).map(p => p.admin_permissions?.key);
    if (!me.is_owner && !keys.includes('security:read') && !keys.includes('analytics:read') && !keys.includes('staff:read')) {
      return res.status(403).json({ error: 'Missing permission to view audit' });
    }
    const { data, error } = await supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    return res.status(200).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
