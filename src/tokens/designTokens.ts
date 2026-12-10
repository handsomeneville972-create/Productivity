/**
 * SCORPTEC — Design Tokens
 * Single source of truth for brand colors and shared primitives.
 * Mirrors Tailwind @theme in src/index.css. Import this — never hardcode hex elsewhere.
 */
export const tokens = {
  color: {
    charcoal: '#0a1510',
    charcoal2: '#111c14',
    white: '#ffffff',
    silver: '#eef1f3',
    silverDark: '#d8dde2',
    forest: '#143620',
    forestDeep: '#0f2b19',
    forestAccent: '#1a4d2e',
    // semantic
    background: '#f8fafc',
    foreground: '#0f172a',
    muted: '#64748b',
    border: '#e2e8f0',
    success: '#1a4d2e',
    warning: '#a16207',
    danger: '#dc2626',
  },
  radius: {
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '1.75rem',
    pill: '9999px',
  },
  shadow: {
    card: '0 1px 3px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06)',
    drawer: '0 16px 48px rgba(0,0,0,0.22)',
  },
  font: {
    sans: "'Inter', system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
  },
} as const;

export type Tokens = typeof tokens;

// Tailwind class helpers that enforce token usage
export const ui = {
  charcoalBg: 'bg-[#0a1510]',
  forestBg: 'bg-[#1a4d2e]',
  forestText: 'text-[#1a4d2e]',
  forestBorder: 'border-[#1a4d2e]',
  silverBg: 'bg-[#eef1f3]',
  card: 'bg-white rounded-2xl border border-zinc-200',
  pill: 'rounded-full',
} as const;
