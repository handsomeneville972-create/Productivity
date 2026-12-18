# SCORPTEC — Admin Setup

## 1. Current production state

- Supabase project: **`blchczeppmsffjoqqnyu`** (`https://blchczeppmsffjoqqnyu.supabase.co`, eu-west-1, Postgres 17).
- Schema applied from `supabase/migrations/0001` → `0012`.
- Auth: Site URL `https://www.scorptec.shop`, public sign-up **disabled**, password minimum length **12**, TOTP MFA available.
- Storage buckets: `scorptec-media` (public), `portfolio-images` (public), `web-design-attachments` (private).
- Owner accounts (all `is_owner = true`, role `Owner`):
  - `hamanasi.support@gmail.com`
  - `scorptec.comps@gmail.com`
  - `martha@scorptec.shop` (Martha Mugenyu)

Passwords are never stored in this repository. Rotate them from
**Supabase Dashboard → Authentication → Users** if they are ever exposed.

## 2. Roles and permissions

| Role | ID | Notes |
| --- | --- | --- |
| Owner | 1 | Full control; bypasses per-permission checks in the API |
| Super Admin | 2 | Every permission; cannot modify owners |
| Inventory Manager | 3 | Products, inventory, categories, discounts |
| Order Manager | 4 | Orders, customers, payments |
| Support Staff | 5 | Read-only support access |

The 22 permission keys are seeded in `supabase/migrations/0010_seed_admin_rbac.sql`
(`analytics`, `products`, `inventory`, `orders`, `customers`, `payments`,
`discounts`, `categories`, `staff`, `store`, `security` × `:read`/`:write`).

## 3. Adding staff

1. Dashboard → Authentication → Users → **Add user** (email confirmed), or use the
   admin console's invite flow (`/admin → Staff`).
2. Insert the membership:

```sql
insert into public.admin_memberships (user_id, email, role_id, is_owner, email_verified)
values ('<auth-user-uuid>', 'person@example.com', 4, false, true);
```

3. The member signs in at `/admin`. Permission checks resolve through
   `admin_role_permissions`; `custom_permissions` (jsonb array) can grant extras.

## 4. Security notes

- Public sign-up is disabled; accounts are created by an owner or by invitation.
- Every table has RLS enabled. Anonymous reads are limited to storefront content.
- All mutations go through the single function `api/[...path].js`, which verifies
  the session and permission in `server/lib/auth.js` before using the service-role
  client.
- Staff tables (`orders`, `payments`, `quotations`, `inventory_movements`, …) use
  permission-aware RLS via `public.has_admin_permission(...)`, so a signed-in admin
  without the matching `:read` key still gets zero rows from PostgREST.
- `admin_invitations`, `admin_audit_logs` and `admin_activity_logs` have no RLS
  policies: only the service role can read them.
- Money and identity data (`orders`, `payments`, `quotations`, `enquiries`) is
  never readable by anonymous clients.

## 5. Verification checklist

```sql
select count(*) from public.admin_permissions;              -- 22
select email, is_owner, role_id from public.admin_memberships;
select tablename, rowsecurity from pg_tables where schemaname='public' order by 1;
```
