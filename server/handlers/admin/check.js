import supabase from '../../lib/db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user }, error: uErr } = await supabase.auth.getUser(token);
    if (uErr || !user) return res.status(401).json({ error: 'Invalid session' });
    if (!user.email_confirmed_at) return res.status(403).json({ error: 'Email not verified', code: 'email_unverified' });
    const { data: membership, error: mErr } = await supabase.from('admin_memberships').select('*, admin_roles(name)').eq('user_id', user.id).maybeSingle();
    if (mErr) throw mErr;
    if (!membership) return res.status(403).json({ error: 'Not an administrator', code: 'not_admin' });
    if (membership.is_suspended) return res.status(403).json({ error: 'Account suspended', code: 'suspended' });
    // fetch permissions via role
    let permissions = [];
    if (membership.role_id) {
      const { data: rperms } = await supabase.from('admin_role_permissions').select('admin_permissions(key, category)').eq('role_id', membership.role_id);
      permissions = (rperms || []).map(r => r.admin_permissions?.key).filter(Boolean);
      if (membership.custom_permissions && Array.isArray(membership.custom_permissions)) {
        permissions = [...new Set([...permissions, ...membership.custom_permissions])];
      }
    }
    // check MFA assurance level - we return membership mfa_enrolled; client will verify via supabase.auth.mfa.getAuthenticatorAssuranceLevel
    // also fetch MFA factors to confirm
    return res.status(200).json({
      user: { id: user.id, email: user.email, email_verified: !!user.email_confirmed_at },
      membership,
      permissions,
      role: membership.admin_roles?.name || null,
    });
  } catch (e) {
    console.error('admin check error', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
