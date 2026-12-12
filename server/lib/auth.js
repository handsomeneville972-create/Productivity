import supabase from './db-client.js';

/**
 * Shared admin authentication / authorisation helpers for the serverless API.
 *
 * Every mutating endpoint resolves the caller's Supabase access token, loads the
 * admin membership and then checks the specific permission key required by the
 * operation. The service-role client bypasses RLS, so this is the only gate.
 */

export function getBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) return null;
  const match = String(value).match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function getAdminSession(req) {
  const token = getBearerToken(req);
  if (!token) return { error: 'missing_token' };

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) return { error: 'invalid_token' };

  const { data: membership } = await supabase
    .from('admin_memberships')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership) return { error: 'not_admin' };
  if (membership.is_suspended) return { error: 'suspended' };

  let permissions = [];
  if (membership.role_id) {
    const { data: rolePermissions } = await supabase
      .from('admin_role_permissions')
      .select('admin_permissions(key, category)')
      .eq('role_id', membership.role_id);
    permissions = (rolePermissions || [])
      .map((row) => row.admin_permissions?.key)
      .filter(Boolean);
  }
  if (Array.isArray(membership.custom_permissions)) {
    permissions = [...new Set([...permissions, ...membership.custom_permissions])];
  }

  return { user, membership, permissions };
}

/**
 * Returns the session when the caller is an admin holding `permission`
 * (owners implicitly hold every permission). Otherwise it writes the response
 * and returns null.
 */
export async function requireAdmin(req, res, permission) {
  const session = await getAdminSession(req);

  if (session.error) {
    const status = session.error === 'missing_token' || session.error === 'invalid_token' ? 401 : 403;
    res.status(status).json({ error: 'Unauthorized', code: session.error });
    return null;
  }

  // Accept one key, or any key from a list (e.g. uploads for products and store).
  const required = Array.isArray(permission) ? permission : permission ? [permission] : [];
  if (required.length && !session.membership.is_owner && !required.some((key) => session.permissions.includes(key))) {
    res.status(403).json({ error: 'Forbidden', code: 'missing_permission', required: required.join('|') });
    return null;
  }

  return session;
}

export async function logAudit(session, action, resourceType, resourceId, details = {}) {
  try {
    await supabase.from('admin_audit_logs').insert({
      actor_user_id: session?.user?.id ?? null,
      actor_email: session?.user?.email ?? null,
      action,
      resource_type: resourceType,
      resource_id: resourceId ? String(resourceId) : null,
      details,
    });
  } catch (error) {
    console.error('audit log failed', error);
  }
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  return res.status(405).json({ error: 'Method not allowed' });
}

export function applyCors(res, methods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']) {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', methods.join(', '));
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Vary', 'Origin');
}
