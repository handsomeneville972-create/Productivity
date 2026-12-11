# SCORPTEC

Marketplace-first platform for computers, components and IT services in Kenya.
Storefront, catalogue, quotations, orders and an RBAC admin console.

- **Live:** https://www.scorptec.shop
- **Stack:** Vite 7 · React 19 · TypeScript (strict) · Tailwind CSS v4 · React Router 7 · Supabase (Postgres + Auth + Storage) · Vercel serverless functions
- **Database:** Supabase project `blchczeppmsffjoqqnyu` (eu-west-1)

## Quick start

```bash
npm ci
cp .env.example .env.local     # fill in the Supabase values
npm run dev
```

The frontend reads `VITE_*` variables. Every `/api/*` request is served by a
single Vercel function (`api/[...path].js`) that dispatches to
`server/handlers/*`; those handlers read `NEXT_PUBLIC_SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` at runtime. These are **server-only** and must never
be exposed to the browser.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Type-check (`tsc -b`) then build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `node scripts/db-apply.mjs` | Apply `supabase/migrations/*.sql` via the Supabase Management API |

## Database

Schema lives in `supabase/migrations/`, applied in filename order:

| File | Contents |
| --- | --- |
| `0001` | Extensions (`pgcrypto`, `pg_trgm`) and `set_updated_at()` |
| `0002` | Catalogue: categories, brands, products, inventory, collections, articles, terms, discounts, settings |
| `0003` | Content: projects, services, portfolio, partners, testimonials, homepage sections, web-design enquiries |
| `0004` | Commerce: orders, order items, payments, deliveries, reservations, quotations, enquiries |
| `0005` | Admin RBAC: roles, permissions, memberships, invitations, audit logs |
| `0006` | Triggers, product → inventory mirroring, atomic stock RPCs |
| `0007` | Row Level Security policies |
| `0008` | Storage buckets (`scorptec-media`, `portfolio-images`, `web-design-attachments`) |
| `0009` | Demo catalogue and content seed |
| `0010` | Roles, the 22 permission keys, role mappings |
| `0011` | Compensating `increment_product_stock()` RPC |
| `0012` | Permission-aware RLS for staff tables (`has_admin_permission()`) |

Regenerate a fresh environment by applying `0001` → `0012` in order.

### Security model

- RLS is enabled on **every** table. Anonymous users can read storefront content
  only (`products`, `inventory`, `categories`, `hardware_terms`, …).
- Staff tables (`orders`, `payments`, `quotations`, `inventory_movements`, …)
  restrict `SELECT` with `public.has_admin_permission('orders:read')` and friends,
  so a signed-in admin without the key still sees no rows via PostgREST.
- All writes go through a single serverless router (`api/[...path].js` →
  `server/handlers/*`), which authenticates the caller's Supabase access token,
  loads their `admin_memberships` row and checks the required permission
  (`products:write`, `orders:write`, …) via `server/lib/auth.js`.
- Guests may create orders, enquiries and quotations. Those endpoints validate
  input, rate limit, recompute prices server-side and never trust client totals.

## Admin

`/admin` → Supabase email/password sign-in → `/api/admin-check` returns the
membership and permission set. Permissions are the 22 `:read`/`:write` keys
seeded in `0010_seed_admin_rbac.sql`. Admins must enrol TOTP on first sign-in.

## API surface

| Endpoint | Methods | Access |
| --- | --- | --- |
| `/api/health` | GET | Public |
| `/api/products` | GET / POST / PUT / DELETE | Read public, write `products:write` |
| `/api/categories`, `/api/collections`, `/api/collection_products` | GET | Public |
| `/api/education`, `/api/projects` | GET, admin write | Read public |
| `/api/orders` | GET / POST / PUT | Guest create + track, admin read/update |
| `/api/quotations`, `/api/enquiries` | POST public, admin read/update | — |
| `/api/web-design-enquiry` | POST | Public (rate limited) |
| `/api/web-design-attachment` | POST | Public signed upload URL |
| `/api/upload` | POST | `store:write` |
| `/api/email` | POST | Public, restricted to an existing order + its recipient |
| `/api/admin-*` | Various | Admin session |
| `/sitemap.xml` | GET | Public (rewritten to `/api/sitemap`) |

`public/robots.txt` disallows `/admin`, `/checkout` and `/api/` and points at the sitemap.

## Deployment

Deployed on Vercel from this repository. Framework preset **Vite**, build
`npm run build`, output `dist`, SPA rewrites in `vercel.json`.

Required environment variables for Production and Preview:

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
VITE_APP_URL
NEXT_PUBLIC_SITE_URL
VITE_WHATSAPP_NUMBER
WEB_DESIGN_NOTIFICATION_EMAIL
```

## Known limitations

- **Payments are simulated.** No Paystack charge is created; orders are recorded
  with `payment_status = 'Pending'`.
- **Email is logged, not sent,** until `RESEND_API_KEY` is configured.
- Rate limiting is in-memory per serverless instance, not a durable limiter.
