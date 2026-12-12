import supabase from '../../lib/db-client.js';
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    const { data: me } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
    if (!me || me.is_suspended) return res.status(403).json({ error: 'Not admin' });
    const { target_user_id } = req.body;
    if (!target_user_id) return res.status(400).json({ error: 'target_user_id required' });
    // check permission
    const { data: perms } = await supabase.from('admin_role_permissions').select('admin_permissions(key)').eq('role_id', me.role_id);
    const keys = (perms || []).map(p => p.admin_permissions?.key);
    if (!me.is_owner && !keys.includes('staff:write') && !keys.includes('security:write')) return res.status(403).json({ error: 'Missing permission' });
    // prevent revoking owner unless self
    const { data: target } = await supabase.from('admin_memberships').select('*').eq('user_id', target_user_id).maybeSingle();
    if (target?.is_owner && target.user_id !== user.id) return res.status(403).json({ error: 'Cannot revoke Owner' });
    // service_role can revoke all sessions for user
    const { error } = await supabase.auth.admin.signOut(target_user_id);
    // signOut with user_id revokes all sessions; if error, still audit
    await supabase.from('admin_audit_logs').insert({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'revoke_session',
      resource_type: 'admin_memberships',
      resource_id: target_user_id,
      details: { target: target?.email || target_user_id, error: error?.message || null },
    });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('revoke-session error', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
