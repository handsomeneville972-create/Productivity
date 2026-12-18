# SCORPTEC — Database Decisions

## Overview
Supabase Postgres. Service role (`SUPABASE_SERVICE_ROLE_KEY`) only in `api/db-client.js` (server). Browser uses `NEXT_PUBLIC_SUPABASE_ANON_KEY`. No customer accounts; Supabase Auth is admin-only.

## Table Groups
**Inventory:** `inventory` (integer KES `price`/`original_price`, `stock`, `reserved_stock`), `inventory_movements` (audit trail), `stock_reservations` (expires_at, status; future transactional reservation via RPC)
**Commerce:** `orders` (guest, `tracking_code` unique), `order_items` (unit_price/total_price integer KES), `payments` (reference unique, integer KES amount), `delivery_records` (tracking_code unique)
**Business:** `quotations` + `quotation_items` (integer KES) + `quotation_activity_logs`, `services` + `service_enquiries`, `portfolio_projects` + `portfolio_images`, `partners`, `testimonials`, `social_links`, `site_settings`, `homepage_sections`
Legacy: `products`, `projects`, `education_articles` kept for back-compat; new code should use `inventory`/`portfolio_projects`.

## Keys, Constraints, Indexes
- All `id serial primary key`.
- FKs: `order_items.order_id->orders.id`, `order_items.inventory_id->inventory.id`, `payments.order_id->orders.id`, `delivery_records.order_id`, `quotation_items.quotation_id`, `portfolio_images.project_id`, `service_enquiries.service_id`, `inventory_movements.inventory_id`, `stock_reservations.inventory_id/order_id` (documented; enforced via FK where tool permits, otherwise via app check).
- Unique: `inventory.sku`, `payments.reference`, `delivery_records.tracking_code`, `orders.tracking_code`, `site_settings.key`, `homepage_sections.key`, `services.slug`, `portfolio_projects.slug` — intention captured; app generates unique refs (`SCP-` + random) and validates before insert; add SQL `UNIQUE` in next migration if needed.
- Indexes: FK columns and `created_at`, `is_featured`, `is_active`, `category`, `availability` (implicit via Supabase); add composite where query patterns emerge.

## Security
- RLS enabled per table. Policies:
  - Public SELECT: `inventory`, `services`, `portfolio_projects`, `portfolio_images`, `partners`, `testimonials`, `social_links`, `site_settings`, `homepage_sections`, `products` (`using true`).
  - Admin write ALL: same tables + `auth.role()='authenticated'` check.
  - Orders/quotations: public `INSERT true` (guest checkout through the API only), staff `SELECT` gated by `public.has_admin_permission('orders:read' | 'payments:read' | …)` - guests create but cannot read others' orders; internal data never exposed.
  - Private only admin: `inventory_movements`, `stock_reservations`, `delivery_records`, `quotation_activity_logs` - same permission-aware `SELECT` policies (`0012_rls_permission_hardening.sql`).
  - RBAC catalogues (`admin_roles`, `admin_permissions`, `admin_role_permissions`): `SELECT` only for active memberships (`public.is_active_admin()`).
- Server-side: all `api/[...path].js` use service_role and verify admin JWT (`supabase.auth.getUser`) before admin reads/updates; anon client cannot bypass RLS.
- Storage: buckets `scorptec-media` (public) and `portfolio-images` (public) with public read, authenticated write. No service_role exposure.
- Constraints: `price`, `amount`, `total_price` are `integer` KES (no floats); `NOT NULL` on names/emails; `CHECK quantity>0` to be added in SQL migration phase.

## Transactions / Reservations
Future RPCs (stubbed, not yet deployed):
- `reserve_stock(p_inventory_id, p_qty, p_order_id, p_ttl)` — `SELECT stock-reserved >= qty FOR UPDATE`, insert `stock_reservations`, update `reserved_stock`.
- `confirm_order(p_order_id)` — move reserved→sold, write `inventory_movements` (out), clear reservation.
- `release_expired_reservations()` — cron deletes expired `pending` reservations and restores `reserved_stock`.
Documented here; implement as `SECURITY DEFINER` Postgres functions after load testing.

## Storage
Bucket `scorptec-media` for product/portfolio/partner logos; `portfolio-images` for project galleries. Policies: public read, `authenticated` insert/update/delete. Frontend uploads via signed URL through `api/[...path].js`, not direct service key.

## Auth
- Supabase Auth only for admins (`scorptec.comps@gmail.com`, `hamanasi.support@gmail.com`, `martha@scorptec.shop`). Public sign-up and anonymous sign-in are disabled; new admins are invite-only. Guest checkout inserts with `anon` key but cannot SELECT others' rows due to RLS.
- Session: `supabase.auth.getSession()` + `onAuthStateChange`; admin pages redirect to login if no session.

## Migrations Tested
All tables created via `supabase_create_table`; policies via `supabase_create_rls_policy`; buckets via `supabase_create_bucket`. Seeds verified for `inventory` (8), `services` (8), `portfolio_projects`/`images`, `partners`, `testimonials`, `social_links`, `site_settings`, `homepage_sections` (6).
