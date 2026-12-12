/**
 * SCORPTEC — Design Tokens
 * Single source of truth for brand colours and shared primitives.
 * Mirrors the Tailwind @theme block in src/index.css. Import this — never
 * hardcode a hex value anywhere else.
 */
export const tokens = {
  color: {
    // Surfaces
    paper: '#f7f5f1',
    paperDeep: '#f0ebe1',
    card: '#ffffff',
    line: '#e4ded2',
    // Ink
    ink: '#12161f',
    ink2: '#1c2536',
    ink3: '#0b1220',
    inkSoft: '#5a6068',
    // Accents
    amber: '#f8920e',
    amberDeep: '#e07f05',
    amberSoft: '#fdf0dc',
    mist: '#e3f6f8',
    // Semantic
    background: '#f7f5f1',
    foreground: '#12161f',
    muted: '#5a6068',
    border: '#e4ded2',
    success: '#15803d',
    warning: '#a16207',
    danger: '#dc2626',
  },
  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '0.875rem',
    xl: '1.25rem',
    pill: '9999px',
  },
  shadow: {
    card: '0 1px 2px rgba(18,22,31,0.04), 0 8px 24px -18px rgba(18,22,31,0.35)',
    drawer: '0 16px 48px rgba(18,22,31,0.22)',
  },
  font: {
    sans: "'Satoshi', 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
  },
} as const;

export type Tokens = typeof tokens;

// Tailwind class helpers that enforce token usage
export const ui = {
  inkBg: 'bg-[#12161f]',
  ink2Bg: 'bg-[#1c2536]',
  amberBg: 'bg-[#f8920e]',
  amberText: 'text-[#e07f05]',
  amberBorder: 'border-[#f8920e]',
  softBg: 'bg-[#f4f0e8]',
  card: 'bg-white rounded-xl border border-[#e4ded2]',
  pill: 'rounded-full',
  label: 'label-mono',
} as const;
