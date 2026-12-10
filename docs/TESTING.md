# SCORPTEC — Testing Strategy

## 1. Principles
- **Marketplace-first means marketplace-tested first.** Filters, search, sorting, cart, checkout, tracking, quotations, and admin auth are P0.
- **No homepage reordering regressions** — E2E asserts section order 1–10.
- **Guest-only, no customer auth** — tests must not assume a login wall.

## 2. Stack
- **Unit/Component:** Vitest + jsdom + @testing-library/react + @testing-library/user-event
- **E2E:** Playwright (Chromium preinstalled in workspace; `npm i -D @playwright/test@1.62.0` offline)
- **Type & Lint gates:** `tsc --noEmit` and `eslint .` must pass before any deploy

## 3. Scripts (to be enabled when deps are installed)
```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:e2e": "playwright test",
  "typecheck": "tsc --noEmit",
  "lint": "eslint ."
}
```
Install when ready (one command):
```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @playwright/test@1.62.0
```

## 4. What to Test First (priority order)
1. **Marketplace filters & search** — brand/price/condition/processor/RAM/storage/graphics/availability + sorting + featured priority
2. **Commercial flows** — add to cart → guest checkout (delivery vs collection) → order + tracking code; bulk quotation → PDF + WhatsApp/Email
3. **Persistence** — wishlist/compare/quotation survives reload via localStorage
4. **Admin auth** — unauthenticated `/admin` shows login; demo creds succeed; inventory mutation persists
5. **Accessibility & responsive** — filter drawer focus trap, keyboard category nav, mobile grid vs list
6. **Section order** — header → search → categories → listings → partner strip → web design → portfolio → IT services → Our Work → footer

## 5. Conventions
- Co-locate `*.test.tsx` next to modules (e.g., `src/modules/marketplace/Filters.test.tsx`)
- Mock `fetch('/api/*')` with MSW or simple `vi.stubGlobal('fetch', ...)`; mock `supabase` with `vi.mock('../lib/supabase')`
- Keep tests deterministic — seed data mirrors `products` table (HP EliteBook, Dell XPS, etc.) and KES formatting
- No AI API mocking needed — AI is out of scope for initial release

## 6. Current Status
- Scaffolding created (`vitest.config.ts` and sample tests may be absent until Phase 2); docs and lint gates are active. `npm run build` is the deployment gate this phase.
