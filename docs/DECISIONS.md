# SCORPTEC — Architecture Decision Records

## ADR-001: Preserve Vite for This Phase, Defer Next.js Migration
- **Context:** Request asks to "establish or refine Next.js App Router" but the live deliverable is Vite 7 + React 19 + `vite.config.ts` + `api/*.js`. A full framework swap would violate "Do not build the entire website in this phase" and "Preserve useful existing work."
- **Decision:** Keep Vite as runtime; document Next.js target architecture and env mapping (`VITE_*` ↔ `NEXT_PUBLIC_*` already handled). Migration is opt-in Phase 5, gated on approval.
- **Consequences:** No `next` dependency added; build remains `tsc -b && vite build`; Vercel deployment unchanged; docs explain the path.

## ADR-002: Monolith Preservation with Modular Scaffold
- **Context:** `src/App.tsx` is 1,615 LOC containing all marketplace logic. Splitting it now risks regressions before tests exist.
- **Decision:** Create `src/modules/*` and `src/components/ui` as scaffolding (READMEs + primitives) without moving runtime code. Decomposition is Phase 2 behind tests.
- **Consequences:** Duplication temporarily; but existing functionality remains intact and `npm run build` stays green.

## ADR-003: Supabase-Only Data Layer
- **Decision:** No ORM, no direct `pg` usage. All `api/[...path].js` import the pre-created `api/db-client.js` (service_role + restore trigger) and use the Supabase query builder. Keep `api/db-client.js` and `api/db-wake.js` untouched.
- **Consequences:** Consistent resilience; PostgREST embed rules respected (FK required for embeds).

## ADR-004: Design Tokens as Single Source of Truth
- **Decision:** Charcoal #0a1510, white #ffffff, silver #eef1f3/#d8dde2, deep forest #0f2b19/#1a4d2e (+ accent #1a4d2e) emitted in three places: Tailwind `@theme` in `src/index.css`, `src/tokens/designTokens.ts`, and `tailwind` CSS variables. No orange ever. Future components must import tokens, not hex literals.
- **Consequences:** Brand compliance is lintable; no visual drift.

## ADR-005: Guest-Only Checkout (No Customer Accounts)
- **Decision:** Enforce "No customer account registration or login" — cart/wishlist/compare in `localStorage`; orders via guest form + tracking code. Admin auth remains mandatory (`supabase.auth`).
- **Consequences:** Simpler auth, no RLS on customer tables yet; admin tables ready for RLS when institutions require it.

## ADR-006: Testing Foundations Before Decomposition
- **Decision:** Add Vitest + Testing Library scaffolding and `docs/TESTING.md` now, but do not block the marketplace release on coverage thresholds. Decomposition (Phase 2) will be test-driven.
- **Consequences:** `npm run lint` and `tsc --noEmit` are gates; `npm test` is non-blocking until coverage is meaningful.

## ADR-007: PDF & Notifications Stay Client-Side This Phase
- **Decision:** Quotation PDF uses `window.open` HTML + `window.print`; email/WhatsApp use `mailto:` / `wa.me`. Server-side PDF (e.g., `pdf-lib`) and Resend/WhatsApp Cloud deferred to Phase 3.
- **Consequences:** Zero extra deps; meets acceptance without AI or paid APIs.
