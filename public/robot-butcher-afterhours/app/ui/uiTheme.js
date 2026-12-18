export const UI_THEME = {
    surfaces: {
        base: 'rgba(18, 22, 32, 0.72)',
        baseSolid: '#151924',
        control: 'rgba(31, 38, 54, 0.92)',
        controlActive: 'rgba(43, 52, 74, 0.96)',
        disabled: 'rgba(31, 38, 54, 0.55)',
        scrim: 'rgba(10, 14, 24, 0.52)'
    },
    borders: {
        subtle: 'rgba(220, 230, 255, 0.12)',
        subtleSolid: 'rgba(220, 230, 255, 0.20)',
        highlight: 'rgba(244, 247, 255, 0.22)',
        scrim: 'rgba(11, 14, 23, 0.35)',
        disabled: 'rgba(220, 230, 255, 0.08)'
    },
    text: {
        primary: '#F1F5FD',
        muted: '#A2B0C9',
        onAccent: '#FFFFFF',
        onAccentLight: '#0B1220'
    },
    accents: {
        primary: '#3B82F6',
        hover: '#60A5FA',
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444'
    },
    shadows: {
        elev1: 'inset 0 1px 0 rgba(244, 247, 255, 0.18), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 4px 16px rgba(7, 10, 18, 0.36)',
        elev2: 'inset 0 1px 0 rgba(244, 247, 255, 0.24), inset 0 -1px 0 rgba(7, 10, 18, 0.45), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 6px 18px rgba(7, 10, 18, 0.44)',
        elev3: 'inset 0 1px 0 rgba(244, 247, 255, 0.26), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 16px 40px rgba(7, 10, 18, 0.58)',
        pressed: 'inset 0 2px 6px rgba(7, 10, 18, 0.55), 0 0 0 1px rgba(11, 14, 23, 0.35), 0 1px 4px rgba(7, 10, 18, 0.40)'
    },
    radii: {
        sheetTop: '20px',
        card: '16px',
        control: '12px',
        pill: '9999px'
    },
    targets: {
        minHit: '48px',
        primaryHeight: '56px',
        fabSize: '64px'
    },
    gaps: {
        std: '8px',
        destructive: '12px'
    },
    safe: {
        bottom: '20px',
        edge: '16px'
    },
    blur: {
        glass: 'blur(16px) saturate(135%)',
        scrim: 'blur(4px)'
    },
    motion: {
        pressMs: '60ms',
        reboundCurve: 'cubic-bezier(0.22, 1, 0.36, 1)',
        reboundMs: '180ms',
        collapseMs: '180ms',
        sheetMs: '240ms'
    },
    coverage: {
        maxRestRatio: 0.15
    },
    idle: {
        fadeMs: 3500,
        opacity: 0.4
    },
    detents: {
        peek: 0.3,
        expanded: 0.72
    }
};
export function applyUiThemeVars(root = document.documentElement) {
    const s = root.style;
    s.setProperty('--ui-surface-base', UI_THEME.surfaces.base);
    s.setProperty('--ui-surface-base-solid', UI_THEME.surfaces.baseSolid);
    s.setProperty('--ui-surface-control', UI_THEME.surfaces.control);
    s.setProperty('--ui-surface-control-active', UI_THEME.surfaces.controlActive);
    s.setProperty('--ui-surface-disabled', UI_THEME.surfaces.disabled);
    s.setProperty('--ui-scrim', UI_THEME.surfaces.scrim);
    s.setProperty('--ui-border-subtle', UI_THEME.borders.subtle);
    s.setProperty('--ui-border-subtle-solid', UI_THEME.borders.subtleSolid);
    s.setProperty('--ui-border-highlight', UI_THEME.borders.highlight);
    s.setProperty('--ui-border-scrim', UI_THEME.borders.scrim);
    s.setProperty('--ui-border-disabled', UI_THEME.borders.disabled);
    s.setProperty('--ui-text-primary', UI_THEME.text.primary);
    s.setProperty('--ui-text-muted', UI_THEME.text.muted);
    s.setProperty('--ui-text-on-accent', UI_THEME.text.onAccent);
    s.setProperty('--ui-text-on-accent-light', UI_THEME.text.onAccentLight);
    s.setProperty('--ui-accent-primary', UI_THEME.accents.primary);
    s.setProperty('--ui-accent-hover', UI_THEME.accents.hover);
    s.setProperty('--ui-success', UI_THEME.accents.success);
    s.setProperty('--ui-warning', UI_THEME.accents.warning);
    s.setProperty('--ui-danger', UI_THEME.accents.danger);
    s.setProperty('--ui-shadow-elev1', UI_THEME.shadows.elev1);
    s.setProperty('--ui-shadow-elev2', UI_THEME.shadows.elev2);
    s.setProperty('--ui-shadow-elev3', UI_THEME.shadows.elev3);
    s.setProperty('--ui-shadow-pressed', UI_THEME.shadows.pressed);
    s.setProperty('--ui-radius-sheet-top', UI_THEME.radii.sheetTop);
    s.setProperty('--ui-radius-card', UI_THEME.radii.card);
    s.setProperty('--ui-radius-control', UI_THEME.radii.control);
    s.setProperty('--ui-radius-pill', UI_THEME.radii.pill);
    s.setProperty('--ui-min-hit', UI_THEME.targets.minHit);
    s.setProperty('--ui-primary-height', UI_THEME.targets.primaryHeight);
    s.setProperty('--ui-fab-size', UI_THEME.targets.fabSize);
    s.setProperty('--ui-gap-std', UI_THEME.gaps.std);
    s.setProperty('--ui-gap-destructive', UI_THEME.gaps.destructive);
    s.setProperty('--ui-safe-bottom', UI_THEME.safe.bottom);
    s.setProperty('--ui-safe-edge', UI_THEME.safe.edge);
    s.setProperty('--ui-blur-glass', UI_THEME.blur.glass);
    s.setProperty('--ui-blur-scrim', UI_THEME.blur.scrim);
    s.setProperty('--ui-press-ms', UI_THEME.motion.pressMs);
    s.setProperty('--ui-rebound-curve', UI_THEME.motion.reboundCurve);
    s.setProperty('--ui-rebound-ms', UI_THEME.motion.reboundMs);
    s.setProperty('--ui-collapse-ms', UI_THEME.motion.collapseMs);
    s.setProperty('--ui-sheet-ms', UI_THEME.motion.sheetMs);
    s.setProperty('--ui-idle-opacity', String(UI_THEME.idle.opacity));
    s.setProperty('--ui-detent-peek', `${Math.round(UI_THEME.detents.peek * 100)}dvh`);
    s.setProperty('--ui-detent-expanded', `${Math.round(UI_THEME.detents.expanded * 100)}dvh`);
}
const HAPTIC_PATTERNS = {
    tap: 10,
    primary: 16,
    toggle: 12,
    error: [18, 35, 18],
    destructive: [24, 40, 24]
};
export function triggerHaptic(kind) {
    try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(HAPTIC_PATTERNS[kind]);
        }
    }
    catch {
        // Ignore unsupported or blocked vibration calls
    }
}
let tactileInstalled = false;
export function installTactileFeedback() {
    if (tactileInstalled || typeof document === 'undefined')
        return;
    tactileInstalled = true;
    let activeEl = null;
    const clearPressed = () => {
        if (activeEl) {
            activeEl.classList.remove('is-pressed');
            activeEl = null;
        }
    };
    const prefersReducedMotion = () => typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.addEventListener('pointerdown', (e) => {
        const rawTarget = e.target;
        if (!rawTarget)
            return;
        const target = rawTarget.closest('button, [role="button"], .dialogue-panel');
        if (!target)
            return;
        const isDisabled = target.disabled === true ||
            target.getAttribute('aria-disabled') === 'true';
        if (isDisabled) {
            triggerHaptic('error');
            if (!prefersReducedMotion()) {
                target.classList.remove('ui-shake');
                void target.offsetWidth;
                target.classList.add('ui-shake');
                window.setTimeout(() => target.classList.remove('ui-shake'), 160);
            }
            return;
        }
        clearPressed();
        activeEl = target;
        target.classList.add('is-pressed');
        if (target.classList.contains('primary-btn')) {
            triggerHaptic('primary');
        }
        else if (target.classList.contains('danger')) {
            triggerHaptic('destructive');
        }
        else {
            triggerHaptic('tap');
        }
        if (!prefersReducedMotion()) {
            const rect = target.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                const ripple = document.createElement('span');
                ripple.className = 'ui-ripple';
                const size = Math.max(rect.width, rect.height) * 1.4;
                const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
                const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
                ripple.style.width = `${size}px`;
                ripple.style.height = `${size}px`;
                ripple.style.left = `${x - size / 2}px`;
                ripple.style.top = `${y - size / 2}px`;
                target.appendChild(ripple);
                const remove = () => ripple.remove();
                ripple.addEventListener('animationend', remove, { once: true });
                window.setTimeout(remove, 320);
            }
        }
    }, { passive: true });
    document.addEventListener('pointerup', clearPressed, { passive: true });
    document.addEventListener('pointercancel', clearPressed, { passive: true });
    window.addEventListener('blur', clearPressed);
}
export function installUiDebug(onHandednessChange) {
    if (typeof window === 'undefined' || typeof document === 'undefined')
        return;
    let thumbEl = null;
    let hitEl = null;
    let hitEnabled = false;
    let backdropEl = null;
    const isVisible = (el) => {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
            return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    };
    const renderHitBoxes = () => {
        if (!hitEl)
            return { total: 0, sizeViolations: 0, gapViolations: 0 };
        hitEl.innerHTML = '';
        const nodes = Array.from(document.querySelectorAll('button, [role="button"], a[href], input, .dialogue-panel')).filter((el) => el instanceof HTMLElement && isVisible(el));
        const rects = nodes.map((el) => ({ el, rect: el.getBoundingClientRect() }));
        let sizeViolations = 0;
        let gapViolations = 0;
        const gapViolationSet = new Set();
        for (let i = 0; i < rects.length; i++) {
            for (let j = i + 1; j < rects.length; j++) {
                const a = rects[i].rect;
                const b = rects[j].rect;
                if (rects[i].el.contains(rects[j].el) || rects[j].el.contains(rects[i].el))
                    continue;
                const dx = Math.max(0, Math.max(a.left - b.right, b.left - a.right));
                const dy = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom));
                const dist = Math.hypot(dx, dy);
                // Adjacent controls within 16px that are closer than 8px
                if (dist > 0 && dist < 8) {
                    gapViolationSet.add(i);
                    gapViolationSet.add(j);
                }
            }
        }
        gapViolations = gapViolationSet.size;
        rects.forEach(({ rect }, idx) => {
            const w = Math.round(rect.width);
            const h = Math.round(rect.height);
            const sizeBad = w < 48 || h < 48;
            const gapBad = gapViolationSet.has(idx);
            if (sizeBad)
                sizeViolations++;
            const box = document.createElement('div');
            const color = sizeBad || gapBad ? '#EF4444' : '#22C55E';
            box.style.position = 'fixed';
            box.style.left = `${rect.left}px`;
            box.style.top = `${rect.top}px`;
            box.style.width = `${rect.width}px`;
            box.style.height = `${rect.height}px`;
            box.style.border = `2px solid ${color}`;
            box.style.background = sizeBad || gapBad ? 'rgba(239, 68, 68, 0.14)' : 'rgba(34, 197, 94, 0.08)';
            box.style.boxSizing = 'border-box';
            box.style.pointerEvents = 'none';
            const tag = document.createElement('span');
            tag.textContent = `${w}×${h}${gapBad ? ' GAP<8' : ''}`;
            tag.style.position = 'absolute';
            tag.style.top = '0';
            tag.style.left = '0';
            tag.style.background = color;
            tag.style.color = '#0B1220';
            tag.style.fontSize = '10px';
            tag.style.fontWeight = '700';
            tag.style.lineHeight = '1.2';
            tag.style.padding = '1px 4px';
            tag.style.fontFamily = 'monospace';
            box.appendChild(tag);
            hitEl?.appendChild(box);
        });
        return { total: rects.length, sizeViolations, gapViolations };
    };
    const onViewportChange = () => {
        if (hitEnabled)
            renderHitBoxes();
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    window.__uiDebug = {
        setThumbZoneOverlay(enabled) {
            if (!enabled) {
                thumbEl?.remove();
                thumbEl = null;
                return;
            }
            if (!thumbEl) {
                thumbEl = document.createElement('div');
                thumbEl.id = 'ui-debug-thumb-zones';
                thumbEl.style.cssText =
                    'position:fixed;inset:0;z-index:9998;pointer-events:none;display:flex;flex-direction:column;';
                thumbEl.innerHTML = `
          <div style="height:34%;background:rgba(239,68,68,0.18);border-bottom:2px dashed rgba(239,68,68,0.75);display:flex;align-items:flex-start;justify-content:flex-end;padding:8px 12px;font:700 11px/1 sans-serif;color:#FCA5A5;">RED ZONE 34% (READ-ONLY / RARE)</div>
          <div style="height:28%;background:rgba(245,158,11,0.15);border-bottom:2px dashed rgba(245,158,11,0.75);display:flex;align-items:flex-start;justify-content:flex-end;padding:8px 12px;font:700 11px/1 sans-serif;color:#FDE68A;">YELLOW ZONE 28% (STRETCH)</div>
          <div style="height:38%;background:radial-gradient(ellipse 95% 88% at 75% 100%, rgba(34,197,94,0.28), rgba(34,197,94,0.12));display:flex;align-items:flex-start;justify-content:flex-end;padding:8px 12px;font:700 11px/1 sans-serif;color:#86EFAC;">GREEN ZONE 38% (NATURAL THUMB ARC)</div>
        `;
                document.body.appendChild(thumbEl);
            }
        },
        setHitBoxOverlay(enabled) {
            hitEnabled = enabled;
            if (!enabled) {
                hitEl?.remove();
                hitEl = null;
                return { total: 0, sizeViolations: 0, gapViolations: 0 };
            }
            if (!hitEl) {
                hitEl = document.createElement('div');
                hitEl.id = 'ui-debug-hit-boxes';
                hitEl.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;';
                document.body.appendChild(hitEl);
            }
            const report = renderHitBoxes();
            hitEl.dataset.report = JSON.stringify(report);
            return report;
        },
        setHandedness(hand) {
            document.documentElement.dataset.handedness = hand;
            onHandednessChange?.(hand);
            if (hitEnabled)
                window.setTimeout(renderHitBoxes, 30);
        },
        setBackdropTest(mode) {
            if (!mode) {
                backdropEl?.remove();
                backdropEl = null;
                delete document.documentElement.dataset.backdropTest;
                return;
            }
            document.documentElement.dataset.backdropTest = mode;
            if (!backdropEl) {
                backdropEl = document.createElement('div');
                backdropEl.id = 'ui-debug-backdrop-test';
                backdropEl.style.cssText = 'position:fixed;inset:0;z-index:1;pointer-events:none;';
                document.body.appendChild(backdropEl);
            }
            if (mode === 'checker') {
                backdropEl.style.backgroundImage =
                    'linear-gradient(45deg, #0D1117 25%, #F2F4F8 25%, #F2F4F8 50%, #0D1117 50%, #0D1117 75%, #F2F4F8 75%)';
                backdropEl.style.backgroundSize = '40px 40px';
                backdropEl.style.backgroundColor = '#F2F4F8';
            }
            else {
                backdropEl.style.backgroundImage = 'none';
                backdropEl.style.backgroundColor = mode;
            }
        },
        setReducedTransparency(enabled) {
            document.documentElement.dataset.reducedTransparency = enabled ? 'true' : 'false';
        },
        setPanelState(state) {
            document.documentElement.dataset.panelState = state;
            window.dispatchEvent(new CustomEvent('ui-debug-panel-state', { detail: state }));
        },
        setIdleRecede(enabled) {
            if (enabled) {
                document.documentElement.dataset.idleRecede = 'true';
                document.documentElement.dataset.idleRecedeForced = 'true';
            }
            else {
                delete document.documentElement.dataset.idleRecedeForced;
                delete document.documentElement.dataset.idleRecede;
            }
        },
        getViewportCoverage() {
            const vw = Math.max(1, window.innerWidth);
            const vh = Math.max(1, window.innerHeight);
            const vpArea = vw * vh;
            const chromeSelectors = ['.vn-topbar', '.vn-bottom-dock', '.dialogue-panel', '.choices-stack'];
            let coveredArea = 0;
            for (const sel of chromeSelectors) {
                const el = document.querySelector(sel);
                if (el instanceof HTMLElement && isVisible(el)) {
                    const r = el.getBoundingClientRect();
                    coveredArea += Math.max(0, r.width) * Math.max(0, r.height);
                }
            }
            const ratio = Math.min(1, coveredArea / vpArea);
            const percent = Math.round(ratio * 1000) / 10;
            const exceedsBudget = ratio > UI_THEME.coverage.maxRestRatio;
            if (exceedsBudget) {
                console.warn(`%c[UI Coverage] ${percent}% exceeds ${UI_THEME.coverage.maxRestRatio * 100}% budget`, `color: ${UI_THEME.accents.danger}; font-weight: bold;`);
            }
            return { ratio, percent, exceedsBudget };
        }
    };
    // Optional URL query parameter triggers for automated screenshot verification
    try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('thumbZone') === '1')
            window.__uiDebug.setThumbZoneOverlay(true);
        if (params.get('hitBox') === '1') {
            window.setTimeout(() => window.__uiDebug?.setHitBoxOverlay(true), 250);
        }
        const bd = params.get('backdropTest');
        if (bd === '#F2F4F8' || bd === '#0D1117' || bd === 'checker') {
            window.__uiDebug.setBackdropTest(bd);
        }
        if (params.get('reducedTransparency') === '1') {
            window.__uiDebug.setReducedTransparency(true);
        }
        const hand = params.get('hand');
        if (hand === 'left' || hand === 'right') {
            window.__uiDebug.setHandedness(hand);
        }
    }
    catch {
        // Ignore invalid URLSearchParams
    }
}
