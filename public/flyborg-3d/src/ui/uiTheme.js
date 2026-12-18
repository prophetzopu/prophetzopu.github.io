// Centralized Mobile Thumb-Ergonomic UI Theme Tokens & Haptics Adapter
// Single source of truth for colors, elevation shadows, blur, radii, hit boxes, safe areas, and motion.

const NOISE_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'>" +
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter>" +
  "<rect width='120' height='120' filter='url(#n)' opacity='0.025'/>" +
  '</svg>';

export const UI_THEME = {
  surface: {
    base: 'rgba(18, 22, 32, 0.72)',
    baseSolid: '#151924',
    control: 'rgba(31, 38, 54, 0.92)',
    controlActive: 'rgba(43, 52, 74, 0.96)',
    disabled: 'rgba(31, 38, 54, 0.55)',
    scrim: 'rgba(10, 14, 24, 0.52)',
  },
  border: {
    subtle: 'rgba(220, 230, 255, 0.12)',
    subtleSolid: 'rgba(220, 230, 255, 0.20)',
    highlight: 'rgba(244, 247, 255, 0.22)',
    disabled: 'rgba(220, 230, 255, 0.08)',
    scrimRing: 'rgba(11, 14, 23, 0.35)',
  },
  text: {
    primary: '#F1F5FD',
    muted: '#A2B0C9',
    onAccent: '#0B1220',
  },
  accent: {
    primary: '#3B82F6',
    primaryHover: '#60A5FA',
  },
  semantic: {
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
  },
  powers: ['#D0D8E8', '#38BDF8', '#F97316', '#C084FC'],
  shadow: {
    e1: 'inset 0 1px 0 rgba(244, 247, 255, 0.18), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 4px 16px rgba(7, 10, 18, 0.36)',
    e2: 'inset 0 1px 0 rgba(244, 247, 255, 0.24), inset 0 -1px 0 rgba(7, 10, 18, 0.45), 0 6px 18px rgba(7, 10, 18, 0.44)',
    e3: 'inset 0 1px 0 rgba(244, 247, 255, 0.26), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 16px 40px rgba(7, 10, 18, 0.58)',
    pressed: 'inset 0 2px 6px rgba(7, 10, 18, 0.55), 0 1px 4px rgba(7, 10, 18, 0.40)',
  },
  glass: {
    blur: 'blur(16px) saturate(135%)',
    scrimBlur: 'blur(4px)',
    noiseDataUri: `url("data:image/svg+xml;utf8,${encodeURIComponent(NOISE_SVG)}")`,
  },
  radius: {
    sheet: '20px',
    card: '16px',
    tool: '12px',
    pill: '9999px',
  },
  hit: {
    min: '48px',
    primary: '56px',
    fab: '64px',
  },
  gap: {
    std: '8px',
    destructive: '12px',
  },
  safe: {
    bottom: '20px',
    side: '16px',
  },
  font: {
    sans: "'Inter', 'SF Pro Text', 'Roboto', 'Segoe UI', system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', 'Cascadia Code', 'Consolas', 'Courier New', monospace",
  },
  motion: {
    press: '60ms',
    rebound: '180ms',
    reboundCurve: 'cubic-bezier(0.22, 1, 0.36, 1)',
    sheet: '240ms',
    ripple: '260ms',
    shake: '120ms',
    reduced: '80ms',
  },
};

export function applyUiTheme(root = document.documentElement) {
  if (!root || !root.style) return;
  const s = root.style;
  s.setProperty('--ui-surface-base', UI_THEME.surface.base);
  s.setProperty('--ui-surface-base-solid', UI_THEME.surface.baseSolid);
  s.setProperty('--ui-surface-control', UI_THEME.surface.control);
  s.setProperty('--ui-surface-control-active', UI_THEME.surface.controlActive);
  s.setProperty('--ui-surface-disabled', UI_THEME.surface.disabled);
  s.setProperty('--ui-surface-scrim', UI_THEME.surface.scrim);

  s.setProperty('--ui-border-subtle', UI_THEME.border.subtle);
  s.setProperty('--ui-border-subtle-solid', UI_THEME.border.subtleSolid);
  s.setProperty('--ui-border-highlight', UI_THEME.border.highlight);
  s.setProperty('--ui-border-disabled', UI_THEME.border.disabled);
  s.setProperty('--ui-border-scrim-ring', UI_THEME.border.scrimRing);

  s.setProperty('--ui-text-primary', UI_THEME.text.primary);
  s.setProperty('--ui-text-muted', UI_THEME.text.muted);
  s.setProperty('--ui-text-on-accent', UI_THEME.text.onAccent);

  s.setProperty('--ui-accent-primary', UI_THEME.accent.primary);
  s.setProperty('--ui-accent-primary-hover', UI_THEME.accent.primaryHover);

  s.setProperty('--ui-success', UI_THEME.semantic.success);
  s.setProperty('--ui-warning', UI_THEME.semantic.warning);
  s.setProperty('--ui-danger', UI_THEME.semantic.danger);

  s.setProperty('--ui-shadow-e1', UI_THEME.shadow.e1);
  s.setProperty('--ui-shadow-e2', UI_THEME.shadow.e2);
  s.setProperty('--ui-shadow-e3', UI_THEME.shadow.e3);
  s.setProperty('--ui-shadow-pressed', UI_THEME.shadow.pressed);

  s.setProperty('--ui-glass-blur', UI_THEME.glass.blur);
  s.setProperty('--ui-scrim-blur', UI_THEME.glass.scrimBlur);
  s.setProperty('--ui-glass-noise', UI_THEME.glass.noiseDataUri);

  s.setProperty('--ui-radius-sheet', UI_THEME.radius.sheet);
  s.setProperty('--ui-radius-card', UI_THEME.radius.card);
  s.setProperty('--ui-radius-tool', UI_THEME.radius.tool);
  s.setProperty('--ui-radius-pill', UI_THEME.radius.pill);

  s.setProperty('--ui-hit-min', UI_THEME.hit.min);
  s.setProperty('--ui-hit-primary', UI_THEME.hit.primary);
  s.setProperty('--ui-hit-fab', UI_THEME.hit.fab);

  s.setProperty('--ui-gap-std', UI_THEME.gap.std);
  s.setProperty('--ui-gap-destructive', UI_THEME.gap.destructive);

  s.setProperty('--ui-safe-bottom', UI_THEME.safe.bottom);
  s.setProperty('--ui-safe-side', UI_THEME.safe.side);

  s.setProperty('--ui-font-sans', UI_THEME.font.sans);
  s.setProperty('--ui-font-mono', UI_THEME.font.mono);

  s.setProperty('--ui-motion-press', UI_THEME.motion.press);
  s.setProperty('--ui-motion-rebound', UI_THEME.motion.rebound);
  s.setProperty('--ui-motion-rebound-curve', UI_THEME.motion.reboundCurve);
  s.setProperty('--ui-motion-sheet', UI_THEME.motion.sheet);
  s.setProperty('--ui-motion-ripple', UI_THEME.motion.ripple);
  s.setProperty('--ui-motion-shake', UI_THEME.motion.shake);
  s.setProperty('--ui-motion-reduced', UI_THEME.motion.reduced);
}

const HAPTIC_PATTERNS = {
  tap: 10,
  primary: 16,
  toggle: 12,
  error: [18, 28, 18],
  destructive: [24, 30, 24],
};

export function triggerHaptic(kind = 'tap') {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(HAPTIC_PATTERNS[kind] ?? HAPTIC_PATTERNS.tap);
    }
  } catch {
    // Ignore haptic errors on unsupported browsers
  }
}
