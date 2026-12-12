import supabase from '../../lib/db-client.js';

const PROTECTED_SUPER_ADMINS = ['scorptec.comps@gmail.com', 'hamanasi.support@gmail.com'];
function isProtected(email) { return PROTECTED_SUPER_ADMINS.includes((email||'').toLowerCase()); }

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    // verify membership and status - source of truth is DB, not JWT
    const { data: me } = await supabase.from('admin_memberships').select('*, admin_roles(name)').eq('user_id', user.id).maybeSingle();
    if (!me) return res.status(403).json({ error: 'Not admin' });
    if (me.is_suspended) return res.status(403).json({ error: 'Account revoked or suspended', code: 'revoked' });
    // only Super Admins (role Super Admin or Owner) may access staff management per Phase 7
    const isSuperAdmin = me.admin_roles?.name === 'Super Admin' || me.admin_roles?.name === 'Owner' || me.is_owner || isProtected(me.email);
    if (!isSuperAdmin) return res.status(403).json({ error: 'Only Super Admins may access staff management' });
    // fetch permissions for secondary checks
    const { data: myPerms } = await supabase.from('admin_role_permissions').select('admin_permissions(key)').eq('role_id', me.role_id);
    const keys = (myPerms || []).map(p => p.admin_permissions?.key);
    const isOwner = me.is_owner || isProtected(me.email);

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('admin_memberships').select('*, admin_roles(name)').order('created_at', { ascending: false });
      if (error) throw error;
      // also fetch invitations and include status for revoked tab? client will separate
      return res.status(200).json(data);
    }
    if (req.method === 'PUT') {
      const { id, role_id, is_suspended, custom_permissions } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { data: target } = await supabase.from('admin_memberships').select('*, admin_roles(name)').eq('id', id).single();
      if (!target) return res.status(404).json({ error: 'Member not found' });
      // protect permanent Super Admins and Owner from ordinary modification
      if (isProtected(target.email) && !isOwner) return res.status(403).json({ error: 'Cannot modify protected Super Admin' });
      if (target.is_owner && !isProtected(me.email) && me.email !== 'admin@scorptec.co.ke') {
        // only owner or protected super admin can modify owner, but we already blocked above for non-owner; keep check
        if (!isOwner) return res.status(403).json({ error: 'Cannot modify Owner' });
      }
      // prevent self privilege escalation beyond Super Admin? allow but audit
      if (role_id) {
        const { data: newRole } = await supabase.from('admin_roles').select('*').eq('id', role_id).single();
        if (!newRole) return res.status(400).json({ error: 'Invalid role' });
        if (newRole.name === 'Owner' && !isOwner) return res.status(403).json({ error: 'Only Owner can assign Owner' });
        // Side Admin cannot modify permissions - only Super Admins can, already checked isSuperAdmin
      }
      const updates = {};
      if (role_id !== undefined) updates.role_id = role_id;
      if (custom_permissions !== undefined) {
        // Side Admin cannot modify own permissions - block if target is self and not Super Admin
        if (target.user_id === user.id && !isSuperAdmin) return res.status(403).json({ error: 'Cannot modify own permissions' });
        updates.custom_permissions = custom_permissions;
      }
      if (is_suspended !== undefined) {
        if (isProtected(target.email)) return res.status(403).json({ error: 'Cannot suspend protected Super Admin' });
        if (target.is_owner) return res.status(403).json({ error: 'Cannot suspend Owner' });
        updates.is_suspended = is_suspended;
        updates.suspended_at = is_suspended ? new Date().toISOString() : null;
        updates.suspended_by = is_suspended ? user.id : null;
        if (is_suspended) {
          try { await supabase.auth.admin.signOut(target.user_id); } catch {}
        }
      }
      updates.updated_at = new Date().toISOString();
      const { data, error } = await supabase.from('admin_memberships').update(updates).eq('id', id).select().single();
      if (error) throw error;
      const action = is_suspended !== undefined ? (is_suspended ? 'suspend_admin' : 'reactivate_admin') : 'update_permissions';
      await supabase.from('admin_audit_logs').insert({
        actor_user_id: user.id,
        actor_email: user.email,
        action,
        resource_type: 'admin_memberships',
        resource_id: String(id),
        details: { ...updates, previous_role: target.admin_roles?.name },
      });
      await supabase.from('admin_activity_logs').insert({
        actor_user_id: user.id,
        target_user_id: target.user_id,
        action,
        description: `${action} for ${target.email}`,
        metadata: updates,
      }).catch(()=>{});
      return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      // Phase 6: Remove Access -> Revoked status, not hard delete
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { data: target } = await supabase.from('admin_memberships').select('*, admin_roles(name)').eq('id', id).single();
      if (!target) return res.status(404).json({ error: 'Not found' });
      if (isProtected(target.email)) return res.status(403).json({ error: 'Cannot remove protected Super Admin' });
      if (target.is_owner) return res.status(403).json({ error: 'Cannot remove Owner - protected' });
      // Remove permissions, set Revoked (is_suspended), record revoked_by/at, revoke sessions, prevent future access, preserve audit
      const revokedAt = new Date().toISOString();
      const previousPerms = { role: target.admin_roles?.name, role_id: target.role_id, custom_permissions: target.custom_permissions };
      const updates = {
        is_suspended: true,
        suspended_at: revokedAt,
        suspended_by: user.id,
        custom_permissions: null, // remove administrative permissions
        updated_at: revokedAt,
      };
      // keep record but mark revoked - do not delete row
      const { data, error } = await supabase.from('admin_memberships').update(updates).eq('id', id).select().single();
      if (error) throw error;
      // revoke all active sessions via Supabase admin
      try { await supabase.auth.admin.signOut(target.user_id); } catch (e) { console.error('revoke session error', e); }
      // audit - append only, never delete history
      await supabase.from('admin_audit_logs').insert({
        actor_user_id: user.id,
        actor_email: user.email,
        action: 'revoke_admin',
        resource_type: 'admin_memberships',
        resource_id: String(id),
        details: { email: target.email, previous_permissions: previousPerms, revoked_at: revokedAt, revoked_by: user.email },
      });
      await supabase.from('admin_activity_logs').insert({
        actor_user_id: user.id,
        target_user_id: target.user_id,
        action: 'revoke_admin',
        description: `Revoked administrative access for ${target.email}`,
        metadata: { previous_permissions: previousPerms, revoked_at: revokedAt, revoked_by: user.email },
      }).catch(()=>{});
      return res.status(200).json({ ok: true, revoked: true, membership: data });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error('members api', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
