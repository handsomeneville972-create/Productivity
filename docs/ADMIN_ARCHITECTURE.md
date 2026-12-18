# Admin Architecture — RBAC & Security

## Identity
- Immutable `auth.users.id` (uuid) is admin primary key (`admin_memberships.user_id`). Never email-based promotion. Owners are seeded server-side (`hamanasi.support@gmail.com`, `scorptec.comps@gmail.com`, `martha@scorptec.shop`, all `role_id = 1`, `is_owner = true`).

## Roles & Permissions (5 × 22)
- Owner: all 22, exclusive owner-transfer and security:write on Owner.
- Super Admin: all 22 except cannot assign Owner or delete Owner.
- Inventory Manager: products/inventory + categories/brands + analytics.
- Order Manager: orders/fulfilment + customers + payments:read + analytics.
- Support Staff: orders:read, customers:read, discounts:read, security:read.
Custom `admin_memberships.custom_permissions` (jsonb) merges with role perms (union) — granular override without new role.

## Enforcement Layers
1. **Frontend**: `hasPerm(k)` hides nav/modules. Not security — convenience only.
2. **API**: Every `api/admin-*` does `supabase.auth.getUser(token)` → lookup `admin_memberships` → check `is_suspended` → fetch `admin_role_permissions` → verify required key (or `is_owner`). Returns 403 otherwise. Owner checks are explicit (`if (target.is_owner) 403`). Signed with service_role so RLS bypass is safe because permission was already checked.
3. **Database RLS**: All tables `ENABLE ROW LEVEL SECURITY`.
   - Public catalog (`inventory`, `services`, `portfolio_projects`, `partners`, `categories`, `brands`, `discounts`, `site_settings`, `homepage_sections`, `products`) → `SELECT true`, write `auth.role()='authenticated'` (so anon cannot write even if API bug, service_role still can).
   - Private (`orders`, `quotations`, `order_items`, etc.) → `INSERT true` for guests, `SELECT` only `authenticated`, gated per table by `public.has_admin_permission('orders:read' | 'payments:read' | 'inventory:read' | 'customers:read')`. API's service_role bypass lets the admin endpoints read after their own permission check; PostgREST returns 0 rows for anyone not holding the key.
   - Admin tables → `SELECT` only for active memberships (`public.is_active_admin()`), no anon read; writes only via service_role (no `INSERT` policy for anon). Suspended check is also enforced in RLS, so a stale JWT sees no rows; `api/admin-check` additionally rejects if `is_suspended`.

## MFA
- `supabase.auth.mfa.enroll` (TOTP) → QR → `challengeAndVerify` → `supabase.auth.mfa.verify` with `challengeId`. `AdminSystem` gates dashboard on `getAuthenticatorAssuranceLevel()` (`aal1` → force enroll/verify, `aal2` → allow). `email_verified` also required (`user.email_confirmed_at`). Recovery via `resetPasswordForEmail`.

## Sessions
- Supabase JWT expiry (~60m). `api/admin-revoke-session` calls `auth.admin.signOut(userId)` (service_role) which invalidates refresh tokens. Subsequent `getUser(oldToken)` still returns user but `admin_memberships.is_suspended` check blocks `api/admin-*`. Frontend shows minutes-left and forces re-login on 401/403.

## Audit
- `admin_audit_logs` append-only: only `INSERT` via service_role + `SELECT` for authenticated. No UPDATE/DELETE policies. Every invite, role change, suspend, revoke, session revoke, bootstrap is logged with actor, IP, details.

## Staff Flows (Edge Function style via Vercel api)
- Invite: `POST /api/admin-invite` (rate-limited) → `admin_invitations` row with `token`, `expires_at` + audit. Email sending would be Edge Function; current returns token for manual accept.
- Accept: `POST /api/admin-staff-accept` (service_role) → `auth.admin.createUser` (email_confirm:true) → `admin_memberships` insert → invitation `accepted` → audit (transactional, rollback deletes Auth user on failure).
- Suspend/reactivate/revoke: `PUT/DELETE /api/admin-members` → `signOut` → update/delete → audit.

## Design Tokens
- Charcoal #0a1510, forest #1a4d2e, silver #eef1f3, white — same as storefront. Sidebar #0a1510, cards white rounded-2xl border-zinc-200, tables professional with search/filter, confirm dialogs for destructive, permission badges, loading/empty/error states throughout.
