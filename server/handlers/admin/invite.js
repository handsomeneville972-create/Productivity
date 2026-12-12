import supabase from '../../lib/db-client.js';
import crypto from 'crypto';

const inviteAttempts = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const arr = inviteAttempts.get(ip) || [];
  const recent = arr.filter(t => now - t < 60000);
  if (recent.length >= 5) return false;
  recent.push(now);
  inviteAttempts.set(ip, recent);
  return true;
}
function isValidEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

const PROTECTED = ['scorptec.comps@gmail.com','hamanasi.support@gmail.com'];
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    if (!rateLimit(String(ip))) return res.status(429).json({ error: 'Rate limited. Try again shortly.' });
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Invalid session' });
    const { data: inviter } = await supabase.from('admin_memberships').select('*, admin_roles(name)').eq('user_id', user.id).maybeSingle();
    if (!inviter || inviter.is_suspended) return res.status(403).json({ error: 'Not authorized or revoked' });
    // Only Super Admins (Super Admin or Owner) may invite per Phase 7
    const isSuper = inviter.admin_roles?.name === 'Super Admin' || inviter.admin_roles?.name === 'Owner' || inviter.is_owner || PROTECTED.includes(inviter.email.toLowerCase());
    if (!isSuper) return res.status(403).json({ error: 'Only Super Admins may invite administrators' });
    const { email, full_name, role_id, custom_permissions, permissions } = req.body;
    const rawEmail = (email||'').toLowerCase().trim();
    if (!rawEmail || !isValidEmail(rawEmail)) return res.status(400).json({ error: 'Valid email required' });
    if (!role_id) return res.status(400).json({ error: 'role_id required' });
    if (rawEmail.length > 254) return res.status(400).json({ error: 'Email too long' });
    const perms = custom_permissions || permissions || null;
    const { data: targetRole } = await supabase.from('admin_roles').select('*').eq('id', role_id).single();
    if (!targetRole) return res.status(400).json({ error: 'Invalid role' });
    if (targetRole.name === 'Owner' && !isSuper) return res.status(403).json({ error: 'Only Super Admin can invite Owner' });
    // Side Admin cannot invite check already done via isSuper
    // Check existing membership - allow if revoked/suspended (fresh invitation required)
    const { data: existingMember } = await supabase.from('admin_memberships').select('id, is_suspended, email').eq('email', rawEmail).maybeSingle();
    if (existingMember && !existingMember.is_suspended) return res.status(409).json({ error: 'User already an active admin' });
    // Check pending invitation - duplicate invitation edge case
    const { data: pending } = await supabase.from('admin_invitations').select('id').eq('email', rawEmail).eq('status', 'pending').maybeSingle();
    if (pending) return res.status(409).json({ error: 'Invitation already pending for this email' });
    // Generate secure token, hash before storing (do not store raw)
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    // Store invitation with hashed token, not raw, plus metadata
    const { data: inv, error: invErr } = await supabase.from('admin_invitations').insert({
      email: rawEmail,
      role_id,
      custom_permissions: perms || null,
      invited_by: user.id,
      token: tokenHash, // store hash only per security requirement
      status: 'pending',
      expires_at: expiresAt,
    }).select().single();
    if (invErr) throw invErr;
    // Audit both logs
    await supabase.from('admin_audit_logs').insert({
      actor_user_id: user.id,
      actor_email: user.email,
      action: 'invite_staff',
      resource_type: 'admin_invitations',
      resource_id: String(inv.id),
      details: { email: rawEmail, full_name: full_name||null, role: targetRole.name, permissions: perms },
      ip_address: String(ip),
    });
    await supabase.from('admin_activity_logs').insert({
      actor_user_id: user.id,
      target_user_id: null,
      action: 'invite_staff',
      description: `Invited ${rawEmail} as ${targetRole.name}`,
      metadata: { email: rawEmail, role: targetRole.name },
    }).catch(()=>{});
    // Return raw token once - invitee will use it to accept, server will hash and compare. Never log raw again.
    return res.status(201).json({ invitation: { id: inv.id, email: rawEmail, role: targetRole.name, expires_at: expiresAt, status: 'pending' }, token: rawToken, message: 'Invitation created. Share token securely via verified channel. Token shown once.' });
  } catch (e) {
    console.error('invite error', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
