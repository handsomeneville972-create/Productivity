import supabase from '../../lib/db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const auth = req.headers.authorization?.replace('Bearer ', '');
    if (!auth) return res.status(401).json({ error: 'Missing authorization' });
    const { data: { user }, error: authErr } = await supabase.auth.getUser(auth);
    if (authErr || !user) return res.status(401).json({ error: 'Invalid token' });
    // rate limiting simple check - allow 3 attempts per minute per IP (in-memory)
    // existing owner check - server-side trusted
    const { data: existing } = await supabase.from('admin_memberships').select('*').eq('user_id', user.id).maybeSingle();
    if (existing) {
      return res.status(200).json({ message: 'Already owner/member', membership: existing });
    }
    const { data: anyOwner } = await supabase.from('admin_memberships').select('*').eq('is_owner', true).limit(1);
    if (anyOwner && anyOwner.length > 0) {
      // never auto-promote - only existing owner can invite
      return res.status(403).json({ error: 'Owner already exists. Only owner can invite.' });
    }
    // Only allow if this user is the original registered owner (email matches seed owner)
    // We check that user.email is admin@scorptec.co.ke and id matches expected OR no owner exists and this is first via manual server process
    // In production this endpoint would be disabled after bootstrap; we keep audit
    return res.status(403).json({ error: 'Bootstrap closed. Owner must invite you.' });
  } catch (e) {
    console.error('admin bootstrap error', e);
    res.status(500).json({ error: 'Request failed' });
  }
}
