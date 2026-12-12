import supabase from '../../lib/db-client.js';
import crypto from 'crypto';
function isValidEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { token, email, password, full_name } = req.body;
    if (!token || !email || !password) return res.status(400).json({ error: 'token, email, password required' });
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Invalid email' });
    if (String(password).length < 12) return res.status(400).json({ error: 'Password must be at least 12 characters' });
    const rawEmail = email.toLowerCase().trim();
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    // Find invitation by hash, email normalized, status pending
    const { data: inv } = await supabase.from('admin_invitations').select('*, admin_roles(name)').eq('token', tokenHash).eq('email', rawEmail).eq('status', 'pending').maybeSingle();
    if (!inv) {
      // try to give specific edge case messages without leaking token existence
      const { data: anyInv } = await supabase.from('admin_invitations').select('*').eq('email', rawEmail).order('created_at', {ascending:false}).limit(1).maybeSingle();
      if (!anyInv) return res.status(404).json({ error: 'No invitation found for this email' });
      if (anyInv.status === 'accepted') return res.status(409).json({ error: 'Invitation already accepted' });
      if (anyInv.status === 'revoked' || anyInv.status === 'cancelled') return res.status(410).json({ error: 'Invitation was cancelled' });
      if (anyInv.expires_at && new Date(anyInv.expires_at) < new Date()) return res.status(410).json({ error: 'Invitation expired' });
      return res.status(404).json({ error: 'Invalid invitation token' });
    }
    if (inv.expires_at && new Date(inv.expires_at) < new Date()) {
      await supabase.from('admin_invitations').update({ status: 'expired' }).eq('id', inv.id);
      return res.status(410).json({ error: 'Invitation expired' });
    }
    // Check if auth user already exists (re-invite of revoked admin)
    const { data: existingAuth } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existingUser = (existingAuth?.users || []).find(u => u.email?.toLowerCase() === rawEmail);
    let newUserId;
    if (existingUser) {
      // Existing authenticated user - check if already active admin
      const { data: existingMembership } = await supabase.from('admin_memberships').select('*').eq('user_id', existingUser.id).maybeSingle();
      if (existingMembership && !existingMembership.is_suspended) return res.status(409).json({ error: 'User already an active admin' });
      // If revoked/suspended, reactivate with new role/permissions and update password
      const { error: updErr } = await supabase.auth.admin.updateUserById(existingUser.id, { password, email_confirm: true, user_metadata: { full_name: full_name||rawEmail } });
      if (updErr) return res.status(400).json({ error: updErr.message });
      newUserId = existingUser.id;
      // Update or create membership - if exists revoked, update to active
      if (existingMembership) {
        await supabase.from('admin_memberships').update({
          role_id: inv.role_id,
          custom_permissions: inv.custom_permissions,
          is_suspended: false,
          suspended_at: null,
          suspended_by: null,
          updated_at: new Date().toISOString(),
        }).eq('id', existingMembership.id);
      } else {
        await supabase.from('admin_memberships').insert({
          user_id: newUserId,
          email: rawEmail,
          role_id: inv.role_id,
          custom_permissions: inv.custom_permissions,
          is_owner: false,
          is_suspended: false,
          email_verified: true,
          created_by: inv.invited_by,
        });
      }
    } else {
      // Fresh user creation via Supabase Auth (invitation-only, no public registration)
      const { data: created, error: cErr } = await supabase.auth.admin.createUser({
        email: rawEmail,
        password,
        email_confirm: true,
        user_metadata: { full_name: full_name||rawEmail, invited_via: 'admin' }
      });
      if (cErr) return res.status(400).json({ error: cErr.message });
      newUserId = created.user.id;
      const { error: mErr } = await supabase.from('admin_memberships').insert({
        user_id: newUserId,
        email: rawEmail,
        role_id: inv.role_id,
        custom_permissions: inv.custom_permissions,
        is_owner: false,
        is_suspended: false,
        email_verified: true,
        created_by: inv.invited_by,
      });
      if (mErr) {
        try { await supabase.auth.admin.deleteUser(newUserId); } catch {}
        throw mErr;
      }
    }
    await supabase.from('admin_invitations').update({ status: 'accepted', accepted_at: new Date().toISOString() }).eq('id', inv.id);
    await supabase.from('admin_audit_logs').insert({
      actor_user_id: inv.invited_by,
      actor_email: 'system',
      action: 'accept_invitation',
      resource_type: 'admin_memberships',
      resource_id: String(newUserId),
      details: { email: rawEmail, role: inv.admin_roles?.name, full_name: full_name||null },
    });
    await supabase.from('admin_activity_logs').insert({
      actor_user_id: inv.invited_by,
      target_user_id: newUserId,
      action: 'accept_invitation',
      description: `${rawEmail} accepted invitation as ${inv.admin_roles?.name}`,
      metadata: { email: rawEmail },
    }).catch(()=>{});
    return res.status(201).json({ ok: true, user_id: newUserId });
  } catch (e) {
    console.error('staff-accept error', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
