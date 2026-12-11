import supabase from '../../lib/db-client.js';
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
    if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('admin_invitations').select('*, admin_roles(name)').order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.method === 'PUT') {
      const { id, action } = req.body; // action: revoke, resend
      if (!id || !action) return res.status(400).json({ error: 'id and action required' });
      const { data: inv } = await supabase.from('admin_invitations').select('*').eq('id', id).single();
      if (!inv) return res.status(404).json({ error: 'Not found' });
      if (action === 'revoke') {
        const { data: perms } = await supabase.from('admin_role_permissions').select('admin_permissions(key)').eq('role_id', me.role_id);
        const keys = (perms || []).map(p => p.admin_permissions?.key);
        if (!me.is_owner && !keys.includes('staff:write')) return res.status(403).json({ error: 'Missing staff:write' });
        await supabase.from('admin_invitations').update({ status: 'revoked' }).eq('id', id);
        await supabase.from('admin_audit_logs').insert({ actor_user_id: user.id, actor_email: user.email, action: 'revoke_invitation', resource_type: 'admin_invitations', resource_id: String(id), details: { email: inv.email } });
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'Unknown action' });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
