// Centralized UI Theme & Design Tokens (Mobile Thumb-Ergonomic Look-Dev Spec)

export const UI_THEME = {
  surface: {
    base: 'rgba(18, 22, 32, 0.72)',
    baseSolid: '#151924',
    control: 'rgba(31, 38, 54, 0.92)',
    controlActive: 'rgba(43, 52, 74, 0.96)',
    disabled: 'rgba(31, 38, 54, 0.55)',
    backdropScrim: 'rgba(10, 14, 24, 0.52)',
    bubbleBg: 'rgba(241, 245, 253, 0.94)'
  },
  border: {
    subtle: 'rgba(220, 230, 255, 0.12)',
    subtleSolid: 'rgba(220, 230, 255, 0.20)',
    disabled: 'rgba(220, 230, 255, 0.08)',
    highlight: 'rgba(244, 247, 255, 0.22)',
    scrimRing: 'rgba(11, 14, 23, 0.35)'
  },
  text: {
    primary: '#F1F5FD',
    muted: '#A2B0C9',
    onAccent: '#0B1220',
    onDanger: '#FFFFFF',
    inkDark: '#0B1220'
  },
  accent: {
    primary: '#3B82F6',
    hover: '#60A5FA',
    glow: 'rgba(59, 130, 246, 0.35)'
  },
  semantic: {
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
    dangerSoft: 'rgba(239, 68, 68, 0.22)',
    dangerBorder: 'rgba(239, 68, 68, 0.78)',
    warningSoft: 'rgba(245, 158, 11, 0.20)',
    successSoft: 'rgba(34, 197, 94, 0.20)'
  },
  elevation: {
    1: 'inset 0 1px 0 rgba(244, 247, 255, 0.18), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 4px 16px rgba(7, 10, 18, 0.36)',
    2: 'inset 0 1px 0 rgba(244, 247, 255, 0.24), inset 0 -1px 0 rgba(7, 10, 18, 0.45), 0 6px 18px rgba(7, 10, 18, 0.44)',
    3: 'inset 0 1px 0 rgba(244, 247, 255, 0.26), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 16px 40px rgba(7, 10, 18, 0.58)',
    pressed: 'inset 0 2px 6px rgba(7, 10, 18, 0.55), 0 1px 4px rgba(7, 10, 18, 0.40)',
    textShadow: '0 2px 6px rgba(7, 10, 18, 0.85)',
    bubbleShadow: '0 3px 10px rgba(7, 10, 18, 0.32)'
  },
  blur: {
    glass: 'blur(16px) saturate(135%)',
    scrim: 'blur(4px)'
  },
  radii: {
    sheetTop: '20px',
    card: '16px',
    tool: '12px',
    pill: '9999px'
  },
  spacing: {
    hitMin: '48px',
    primaryHeight: '56px',
    fabSize: '64px',
    gapMin: '8px',
    gapDestructive: '12px',
    safeBottomOffset: '20px',
    safeSideOffset: '16px'
  },
  motion: {
    pressMs: '60ms',
    reboundMs: '180ms',
    reboundEase: 'cubic-bezier(0.22, 1, 0.36, 1)',
    rippleMs: '260ms',
    sheetMs: '240ms',
    reducedMs: '80ms',
    rippleColor: 'rgba(244, 247, 255, 0.16)'
  },
  typography: {
    fontFamily: "'Inter', 'SF Pro Text', 'Segoe UI', system-ui, -apple-system, sans-serif"
  }
};

let cachedNoiseUri = null;

export function createNoiseDataUri() {
  if (cachedNoiseUri) return cachedNoiseUri;
  if (typeof document === 'undefined') return '';

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  // Deterministic lightweight LCG so noise is consistent across reloads
  let seed = 1337;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) & 0xff;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 6; // ~2.4% alpha monochrome grain
  }
  ctx.putImageData(img, 0, 0);
  cachedNoiseUri = `url("${canvas.toDataURL('image/png')}")`;
  return cachedNoiseUri;
}

export function applyUiTheme(root = document.documentElement) {
  const s = root.style;
  s.setProperty('--ui-surface-base', UI_THEME.surface.base);
  s.setProperty('--ui-surface-base-solid', UI_THEME.surface.baseSolid);
  s.setProperty('--ui-surface-control', UI_THEME.surface.control);
  s.setProperty('--ui-surface-control-active', UI_THEME.surface.controlActive);
  s.setProperty('--ui-surface-disabled', UI_THEME.surface.disabled);
  s.setProperty('--ui-backdrop-scrim', UI_THEME.surface.backdropScrim);
  s.setProperty('--ui-bubble-bg', UI_THEME.surface.bubbleBg);

  s.setProperty('--ui-border-subtle', UI_THEME.border.subtle);
  s.setProperty('--ui-border-subtle-solid', UI_THEME.border.subtleSolid);
  s.setProperty('--ui-border-disabled', UI_THEME.border.disabled);
  s.setProperty('--ui-border-highlight', UI_THEME.border.highlight);
  s.setProperty('--ui-border-scrim-ring', UI_THEME.border.scrimRing);

  s.setProperty('--ui-text-primary', UI_THEME.text.primary);
  s.setProperty('--ui-text-muted', UI_THEME.text.muted);
  s.setProperty('--ui-text-on-accent', UI_THEME.text.onAccent);
  s.setProperty('--ui-text-on-danger', UI_THEME.text.onDanger);
  s.setProperty('--ui-text-ink-dark', UI_THEME.text.inkDark);

  s.setProperty('--ui-accent-primary', UI_THEME.accent.primary);
  s.setProperty('--ui-accent-hover', UI_THEME.accent.hover);
  s.setProperty('--ui-accent-glow', UI_THEME.accent.glow);

  s.setProperty('--ui-semantic-success', UI_THEME.semantic.success);
  s.setProperty('--ui-semantic-warning', UI_THEME.semantic.warning);
  s.setProperty('--ui-semantic-danger', UI_THEME.semantic.danger);
  s.setProperty('--ui-semantic-danger-soft', UI_THEME.semantic.dangerSoft);
  s.setProperty('--ui-semantic-danger-border', UI_THEME.semantic.dangerBorder);
  s.setProperty('--ui-semantic-warning-soft', UI_THEME.semantic.warningSoft);
  s.setProperty('--ui-semantic-success-soft', UI_THEME.semantic.successSoft);

  s.setProperty('--ui-shadow-1', UI_THEME.elevation[1]);
  s.setProperty('--ui-shadow-2', UI_THEME.elevation[2]);
  s.setProperty('--ui-shadow-3', UI_THEME.elevation[3]);
  s.setProperty('--ui-shadow-pressed', UI_THEME.elevation.pressed);
  s.setProperty('--ui-text-shadow', UI_THEME.elevation.textShadow);
  s.setProperty('--ui-bubble-shadow', UI_THEME.elevation.bubbleShadow);

  s.setProperty('--ui-blur-glass', UI_THEME.blur.glass);
  s.setProperty('--ui-blur-scrim', UI_THEME.blur.scrim);

  s.setProperty('--ui-radius-sheet-top', UI_THEME.radii.sheetTop);
  s.setProperty('--ui-radius-card', UI_THEME.radii.card);
  s.setProperty('--ui-radius-tool', UI_THEME.radii.tool);
  s.setProperty('--ui-radius-pill', UI_THEME.radii.pill);

  s.setProperty('--ui-hit-min', UI_THEME.spacing.hitMin);
  s.setProperty('--ui-primary-height', UI_THEME.spacing.primaryHeight);
  s.setProperty('--ui-fab-size', UI_THEME.spacing.fabSize);
  s.setProperty('--ui-gap-min', UI_THEME.spacing.gapMin);
  s.setProperty('--ui-gap-destructive', UI_THEME.spacing.gapDestructive);
  s.setProperty('--ui-safe-bottom-offset', UI_THEME.spacing.safeBottomOffset);
  s.setProperty('--ui-safe-side-offset', UI_THEME.spacing.safeSideOffset);

  s.setProperty('--ui-press-ms', UI_THEME.motion.pressMs);
  s.setProperty('--ui-rebound-ms', UI_THEME.motion.reboundMs);
  s.setProperty('--ui-rebound-ease', UI_THEME.motion.reboundEase);
  s.setProperty('--ui-ripple-ms', UI_THEME.motion.rippleMs);
  s.setProperty('--ui-sheet-ms', UI_THEME.motion.sheetMs);
  s.setProperty('--ui-reduced-ms', UI_THEME.motion.reducedMs);
  s.setProperty('--ui-ripple-color', UI_THEME.motion.rippleColor);

  s.setProperty('--ui-font-family', UI_THEME.typography.fontFamily);

  const noise = createNoiseDataUri();
  if (noise) {
    s.setProperty('--ui-noise-url', noise);
  }
}
