# Shared Components

All marketplace UI must compose from `src/components/ui` primitives — no bespoke buttons/cards.

- `Button` — variants: `primary` (charcoal), `secondary` (white), `ghost`, `whatsapp` (#25D366). Sizes `sm|md|lg`. Always `rounded-full` + `font-bold`.
- `Card` / `CardHeader` / `CardBody` — `bg-white rounded-2xl border border-zinc-200`.
- `Badge` — variants `charcoal|forest|silver|success|warning|danger`.

Tokens: import from `src/tokens/designTokens.ts` — never hardcode `#0a1510` etc. outside tokens.
