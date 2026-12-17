export const UI_THEME = {
  surface: {
    base: 'rgba(18, 22, 32, 0.72)',
    baseSolid: '#151924',
    control: 'rgba(31, 38, 54, 0.92)',
    controlActive: 'rgba(43, 52, 74, 0.96)',
    controlDisabled: 'rgba(31, 38, 54, 0.55)',
    well: 'rgba(11, 15, 24, 0.84)',
    scrim: 'rgba(10, 14, 24, 0.52)',
    paper: '#f6f0df'
  },
  border: {
    subtle: 'rgba(220, 230, 255, 0.12)',
    subtleSolid: 'rgba(220, 230, 255, 0.20)',
    disabled: 'rgba(220, 230, 255, 0.08)',
    highlight: 'rgba(244, 247, 255, 0.22)',
    highlightE1: 'rgba(244, 247, 255, 0.18)',
    highlightE2: 'rgba(244, 247, 255, 0.24)',
    highlightE3: 'rgba(244, 247, 255, 0.26)',
    bottomLip: 'rgba(7, 10, 18, 0.45)',
    outerScrimRing: 'rgba(11, 14, 23, 0.35)'
  },
  text: {
    primary: '#F1F5FD',
    muted: '#A2B0C9',
    onAccent: '#0B1220',
    inkDark: '#1E293B'
  },
  accent: {
    primary: '#3B82F6',
    primaryHover: '#60A5FA',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
    teal: '#2DD4BF',
    violet: '#A855F7'
  },
  shadow: {
    e1: '0 4px 16px rgba(7, 10, 18, 0.36), inset 0 1px 0 rgba(244, 247, 255, 0.18), 0 0 0 1px rgba(11, 14, 23, 0.35)',
    e2: '0 6px 18px rgba(7, 10, 18, 0.44), inset 0 1px 0 rgba(244, 247, 255, 0.24), inset 0 -1px 0 rgba(7, 10, 18, 0.45), 0 0 0 1px rgba(11, 14, 23, 0.35)',
    e3: '0 16px 40px rgba(7, 10, 18, 0.58), inset 0 1px 0 rgba(244, 247, 255, 0.26), 0 0 0 1px rgba(11, 14, 23, 0.35)',
    pressed: '0 1px 4px rgba(7, 10, 18, 0.40), inset 0 2px 6px rgba(7, 10, 18, 0.55)'
  },
  blur: {
    glass: 'blur(16px) saturate(135%)',
    scrim: 'blur(4px)'
  },
  radius: {
    sheet: '20px',
    card: '16px',
    tool: '12px',
    pill: '9999px'
  },
  ergonomics: {
    safeBottomOffset: '20px',
    safeEdgeOffset: '16px',
    hitMin: '48px',
    primaryMin: '56px',
    fabSize: '64px',
    gapStandard: '8px',
    gapDestructive: '12px'
  },
  motion: {
    pressDuration: '60ms',
    reboundDuration: '180ms',
    reboundEase: 'cubic-bezier(0.22, 1, 0.36, 1)',
    sheetDuration: '240ms',
    rippleDuration: '260ms',
    shakeDuration: '120ms',
    reducedDuration: '80ms'
  },
  font: {
    ui: "Inter, 'SF Pro Text', 'Segoe UI', Roboto, system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', 'SF Mono', Consolas, 'Courier New', monospace"
  }
};

const HANDEDNESS_KEY = 'bizcorp_handedness';

function createNoiseDataUri() {
  if (typeof document === 'undefined') return 'none';
  try {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return 'none';
    const img = ctx.createImageData(size, size);
    const data = img.data;
    // Deterministic PRNG for clean, band-free bead-blasted glass grain at ~2.5% opacity
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = (seed >>> 24) & 0xff;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 7; // ~2.7% alpha
    }
    ctx.putImageData(img, 0, 0);
    return `url("${c.toDataURL('image/png')}")`;
  } catch {
    return 'none';
  }
}

export function getHandedness() {
  try {
    const stored = localStorage.getItem(HANDEDNESS_KEY);
    return stored === 'left' ? 'left' : 'right';
  } catch {
    return 'right';
  }
}

export function setHandedness(hand) {
  const normalized = hand === 'left' ? 'left' : 'right';
  try {
    localStorage.setItem(HANDEDNESS_KEY, normalized);
  } catch {
    // ignore storage failures
  }
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.handedness = normalized;
  }
  return normalized;
}

export function getReducedTransparency() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.reducedTransparency === 'true';
}

export function setReducedTransparency(enabled) {
  if (typeof document === 'undefined') return false;
  const val = Boolean(enabled);
  document.documentElement.dataset.reducedTransparency = val ? 'true' : 'false';
  return val;
}

export function applyUiTheme(rootEl = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!rootEl) return;
  const s = rootEl.style;

  s.setProperty('--ui-surface-base', UI_THEME.surface.base);
  s.setProperty('--ui-surface-base-solid', UI_THEME.surface.baseSolid);
  s.setProperty('--ui-surface-control', UI_THEME.surface.control);
  s.setProperty('--ui-surface-control-active', UI_THEME.surface.controlActive);
  s.setProperty('--ui-surface-control-disabled', UI_THEME.surface.controlDisabled);
  s.setProperty('--ui-surface-well', UI_THEME.surface.well);
  s.setProperty('--ui-surface-scrim', UI_THEME.surface.scrim);
  s.setProperty('--ui-surface-paper', UI_THEME.surface.paper);

  s.setProperty('--ui-border-subtle', UI_THEME.border.subtle);
  s.setProperty('--ui-border-subtle-solid', UI_THEME.border.subtleSolid);
  s.setProperty('--ui-border-disabled', UI_THEME.border.disabled);
  s.setProperty('--ui-border-highlight', UI_THEME.border.highlight);
  s.setProperty('--ui-border-highlight-e1', UI_THEME.border.highlightE1);
  s.setProperty('--ui-border-highlight-e2', UI_THEME.border.highlightE2);
  s.setProperty('--ui-border-highlight-e3', UI_THEME.border.highlightE3);
  s.setProperty('--ui-border-bottom-lip', UI_THEME.border.bottomLip);
  s.setProperty('--ui-border-outer-scrim', UI_THEME.border.outerScrimRing);

  s.setProperty('--ui-text-primary', UI_THEME.text.primary);
  s.setProperty('--ui-text-muted', UI_THEME.text.muted);
  s.setProperty('--ui-text-on-accent', UI_THEME.text.onAccent);
  s.setProperty('--ui-text-ink-dark', UI_THEME.text.inkDark);

  s.setProperty('--ui-accent-primary', UI_THEME.accent.primary);
  s.setProperty('--ui-accent-primary-hover', UI_THEME.accent.primaryHover);
  s.setProperty('--ui-accent-success', UI_THEME.accent.success);
  s.setProperty('--ui-accent-warning', UI_THEME.accent.warning);
  s.setProperty('--ui-accent-danger', UI_THEME.accent.danger);
  s.setProperty('--ui-accent-teal', UI_THEME.accent.teal);
  s.setProperty('--ui-accent-violet', UI_THEME.accent.violet);

  s.setProperty('--ui-shadow-e1', UI_THEME.shadow.e1);
  s.setProperty('--ui-shadow-e2', UI_THEME.shadow.e2);
  s.setProperty('--ui-shadow-e3', UI_THEME.shadow.e3);
  s.setProperty('--ui-shadow-pressed', UI_THEME.shadow.pressed);

  s.setProperty('--ui-blur-glass', UI_THEME.blur.glass);
  s.setProperty('--ui-blur-scrim', UI_THEME.blur.scrim);

  s.setProperty('--ui-radius-sheet', UI_THEME.radius.sheet);
  s.setProperty('--ui-radius-card', UI_THEME.radius.card);
  s.setProperty('--ui-radius-tool', UI_THEME.radius.tool);
  s.setProperty('--ui-radius-pill', UI_THEME.radius.pill);

  s.setProperty('--ui-safe-bottom-offset', UI_THEME.ergonomics.safeBottomOffset);
  s.setProperty('--ui-safe-edge-offset', UI_THEME.ergonomics.safeEdgeOffset);
  s.setProperty('--ui-hit-min', UI_THEME.ergonomics.hitMin);
  s.setProperty('--ui-primary-min', UI_THEME.ergonomics.primaryMin);
  s.setProperty('--ui-fab-size', UI_THEME.ergonomics.fabSize);
  s.setProperty('--ui-gap-standard', UI_THEME.ergonomics.gapStandard);
  s.setProperty('--ui-gap-destructive', UI_THEME.ergonomics.gapDestructive);

  s.setProperty('--ui-motion-press', UI_THEME.motion.pressDuration);
  s.setProperty('--ui-motion-rebound', UI_THEME.motion.reboundDuration);
  s.setProperty('--ui-motion-rebound-ease', UI_THEME.motion.reboundEase);
  s.setProperty('--ui-motion-sheet', UI_THEME.motion.sheetDuration);
  s.setProperty('--ui-motion-ripple', UI_THEME.motion.rippleDuration);
  s.setProperty('--ui-motion-shake', UI_THEME.motion.shakeDuration);
  s.setProperty('--ui-motion-reduced', UI_THEME.motion.reducedDuration);

  s.setProperty('--ui-font-ui', UI_THEME.font.ui);
  s.setProperty('--ui-font-mono', UI_THEME.font.mono);

  s.setProperty('--ui-noise-bg', createNoiseDataUri());

  rootEl.dataset.handedness = getHandedness();
  if (!rootEl.dataset.reducedTransparency) {
    rootEl.dataset.reducedTransparency = 'false';
  }
}
