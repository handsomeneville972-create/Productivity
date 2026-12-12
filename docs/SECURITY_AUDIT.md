# Security audit

Date: 12 December 2026
Scope: the Vite/React storefront, the Vercel `/api` functions, the Supabase
schema and the build configuration.

## 1. Secrets

| Check | Result |
| --- | --- |
| Access tokens committed to git | None. A scan for `sbp_`, `sb_secret_`, `sb_publishable_`, `vck_` and `ghp_` found only the variable name in a comment in `scripts/db-apply.mjs`. |
| `.env` files | Not committed. `.gitignore` blocks `.env` and `.env.*` but keeps `.env.example`. |
| Key file | `keys.txt` and `.cloud-attachments/` are now in `.gitignore`. |
| Browser bundle | The service role key is only read in server code (`server/lib/db-client.js`). Only `VITE_SUPABASE_URL` and the publishable key reach the client. |

Action: keep `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN` and
`RESEND_API_KEY` set in Vercel only. Never add them to a `VITE_` variable.

## 2. Database row level security

Checked through the Supabase Management API (`scripts/security/rls-audit.mjs`).

- 37 tables in `public`.
- RLS is enabled on all 37.
- 5 tables have no policy, so they deny every request made with the anon key:

  `admin_activity_logs`, `admin_audit_logs`, `admin_invitations`,
  `service_enquiries`, `web_design_enquiries`.

This is the safe default. These tables are written and read only by the
service role in `server/handlers`, which bypasses RLS. Do not add an anon
policy to them.

## 3. API authorisation

`api/[...path].js` sends every request to one handler. Each mutating handler
calls `requireAdmin(req, res, '<permission>')` from `server/lib/auth.js`, which

1. reads the bearer token,
2. asks Supabase Auth who the user is,
3. loads `admin_memberships` and rejects suspended members,
4. checks the role permissions plus any custom permissions.

Guests can reach only the intended endpoints: `products` (GET),
`categories`, `collections`, `collection_products`, `education`, `projects`,
`sitemap`, `health`, `orders` (POST and GET with a tracking code),
`enquiries` (POST), `quotations` (POST), `web-design-enquiry`,
`web-design-attachment` and `email`.

## 4. Fixes applied in this pass

| Issue | Where | Fix |
| --- | --- | --- |
| Client could choose the order tracking code, the key used for guest order lookup | `server/handlers/orders.js` | The code is always generated on the server. |
| Email endpoint had no throttle, so it could be used to flood a customer inbox | `server/handlers/email.js` | 5 sends per IP per minute. |
| Customer name was put in email HTML without escaping | `server/handlers/email.js` | Added an `esc()` helper. |
| SVG upload allowed, which is stored XSS in the public bucket | `server/handlers/upload.js` | SVG removed from the allowed types. |
| Search text went into a PostgREST `or` filter unchanged | `server/handlers/products.js` | The query is stripped of `, ( ) \ % *` and cut to 80 characters. |
| Internal error text sent to clients | `products`, `quotations`, `enquiries`, `upload`, `admin/*` | Generic message to the client; the detail goes to the server log only. |
| Missing HSTS and CSP | `vercel.json` | Added `Strict-Transport-Security` and a `Content-Security-Policy` that allows only self-hosted scripts, Fontshare/Google fonts and Supabase over HTTPS. |

## 5. Already correct

- Order prices and stock come from the database, never from the client body.
  Stock is reserved with `decrement_product_stock` and rolled back on failure.
- Order create is idempotent through `idempotency_key`.
- Guest order lookup returns six non-personal fields only.
- Kenyan phone numbers and emails are validated and normalised.
- Enquiries, quotations, orders, the design form and uploads have in-memory
  rate limits.
- Admin invitation tokens are stored as a SHA-256 hash; the raw token is shown
  once. Passwords must be at least 12 characters.
- Every admin change writes to `admin_audit_logs`.
- `vercel.json` sets `nosniff`, `Referrer-Policy`, `X-Frame-Options` and
  `Permissions-Policy`. The `dist` assets are immutable for one year.

## 6. Open points

1. The rate limits use an in-memory `Map`. Serverless instances are short
   lived, so the limits are best effort. Use Upstash Redis or Vercel KV if you
   need a hard limit.
2. CORS falls back to `*` when `APP_ORIGIN` is not set. Set `APP_ORIGIN` to
   `https://www.scorptec.shop` in Vercel to pin it.
3. Run `bun run lint` and `bun run test` in CI, and enable Dependabot or
   `bun audit` on a schedule.
4. The client bundle is 765 kB (205 kB gzip). Not a security issue, but code
   splitting the admin module would cut the first load.

## How to re-run the database check

```bash
bun scripts/security/rls-audit.mjs <keys-file>
```

The script is read-only and prints only counts and table names.
