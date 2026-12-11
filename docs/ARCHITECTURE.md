# SCORPTEC — Architecture

## 1. Goals
- **Marketplace-first UX** (Alibaba/AliExpress functional reference, not visual copy) — search + products are immediately visible; no hero above them.
- **Modular, evolvable codebase** that can absorb institutional features (bulk procurement, LPO, quotations, warranty, Paystack KES) without homepage bloat.
- **Security:** no customer accounts today; guest checkout. Admin Auth via Supabase Auth. RLS-ready tables for future per-institution scoping.
- **Simplicity over visual complexity.**

## 2. Current Runtime (preserved)
```
Vite + React 19 + TypeScript (strict) + Tailwind v4 + react-router-dom 7
  src/App.tsx  — monolithic HomePage + AdminPage (~1.6k LOC, intentionally preserved this phase)
  src/lib/supabase.ts — Supabase anon client
  api/*.js — Vercel serverless, all import supabase from api/db-client.js (service_role + auto-restore)
  Supabase Postgres — products, projects, quotations, orders, enquiries, education_articles
```
Build: `tsc -b && vite build` → `dist/` → Vercel. Env via `VITE_*` / `NEXT_PUBLIC_*` mapped to `process.env.*` in `vite.config.ts`.

## 3. Target Modular Structure (scaffolded — code still in App.tsx this phase)
```
src/
  tokens/
    designTokens.ts        # charcoal/white/silver/forest + spacing/radius/shadow
  components/
    ui/                    # shared primitives: Button, Card, Badge, Input, Modal, Drawer
    layout/                # Header, MarketplaceShell, Footer
  modules/
    storefront/            # header + search bar + category nav composition
    marketplace/           # filter sidebar/drawer, product grid, featured, top bar
    catalogue/             # ProductCard, ProductDetail, comparison, wishlist
    checkout/              # cart drawer, guest form (delivery/collection), live stock
    payments/              # Paystack KES (simulated) → future verify via webhook
    inventory/             # stock display, admin inventory mutations
    quotations/            # bulk quote, PDF generation, WhatsApp/email notifications
    business-services/     # Web Design + SEO section, Portfolio section, IT Services
    portfolio/             # Our Work & Accomplishments (projects)
    administration/        # /admin — products, projects, quotations, orders, enquiries
  lib/
    supabase.ts            # anon client
    api.ts                 # fetch helpers (future)
  types/
    domain.ts              # Product, Project, Order, Quotation, Enquiry
  docs/                    # PROJECT_PROGRESS, ARCHITECTURE, DECISIONS, TESTING
api/
  db-client.js             # DO NOT OVERWRITE — resilience logic
  db-wake.js
  products.js | projects.js | quotations.js | orders.js | enquiries.js | education.js
```
Each module owns its **routes/components/hooks/types** but shares tokens + ui.

## 4. Data Flow
- Frontend fetches `/api/*` on mount and after mutations (`fetch` + `re-fetch` pattern). No hardcoded arrays.
- `api/[...path].js` uses Supabase JS query builder only; always sends CORS headers; `.select()` after insert/update.
- Cart/wishlist/compare/quotation are `localStorage` (guest model) — future: sync to `orders`/`quotations` tables.
- Notifications: currently `mailto:` + `wa.me`; future: Resend + WhatsApp Cloud via serverless.

## 5. UI Conventions
- **Tokens first:** use `src/tokens/designTokens.ts` and Tailwind `@theme` variables — never hardcode new colors.
- **Primitives over bespoke:** compose `Button`/`Card`/`Badge` from `src/components/ui` — ensures charcoal/forest/silver consistency.
- **Accessibility:** filter drawer focus trap, modal ESC handling, keyboard-navigable category pills, `aria-label` on icon buttons.
- **Responsive:** desktop filter sidebar, mobile drawer; product grid 2/3/4 columns, list view fallback.

## 6. Next.js App Router Note (planned, not executed)
The stack is Vite now. A future migration would map:
- `src/App.tsx` routes → `app/(storefront)/page.tsx` (homepage) + `app/admin/page.tsx`
- `api/*.js` → `app/api/*/route.ts` (Route Handlers) reusing `api/db-client.js` logic
- Env: `VITE_*` → `NEXT_PUBLIC_*` already dual-prefixed in `vite.config.ts` for drop-in migration
- Tailwind v4 stays; `src/index.css` `@theme` tokens move to `app/globals.css`
Decision deferred — see `docs/DECISIONS.md` ADR-002. No code moved this phase to avoid regression.

## 7. Non-Goals This Phase
- No homepage reordering, no orange, no customer auth, no AI APIs (per brand restrictions).
- No full decomposition of `App.tsx`; scaffold only.
