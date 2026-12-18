// Runtime UI Debug Overlay for Thumb-Zone, Hit-Box, Handedness, Backdrop & Transparency Verification

const MIN_HIT_PX = 48;
const MIN_GAP_PX = 8;

function rectGap(a, b) {
  const dx = Math.max(0, Math.max(a.left - b.right, b.left - a.right));
  const dy = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom));
  if (dx === 0 && dy === 0) return 0; // overlapping
  if (dx === 0) return dy;
  if (dy === 0) return dx;
  return Math.hypot(dx, dy);
}

export function initUiDebug({ onHandednessChange } = {}) {
  let thumbEl = null;
  let hitEl = null;
  let backdropEl = null;
  let hitActive = false;
  let currentHandedness = document.body.classList.contains('handed-left') ? 'left' : 'right';

  const renderThumbOverlay = () => {
    if (!thumbEl) return;
    const isLeft = currentHandedness === 'left';
    const arcSide = isLeft ? 'left: -15%;' : 'right: -15%;';
    thumbEl.innerHTML = `
      <div style="position:absolute;top:0;left:0;right:0;height:34%;background:rgba(239,68,68,0.14);border-bottom:1px dashed rgba(239,68,68,0.7);display:flex;align-items:flex-end;padding:6px 10px;font:700 11px/1.2 var(--ui-font-mono);color:#FCA5A5;">
        RED ZONE (TOP 34%) — TELEMETRY / RARE
      </div>
      <div style="position:absolute;top:34%;left:0;right:0;height:28%;background:rgba(245,158,11,0.12);border-bottom:1px dashed rgba(245,158,11,0.7);display:flex;align-items:flex-end;padding:6px 10px;font:700 11px/1.2 var(--ui-font-mono);color:#FCD34D;">
        YELLOW ZONE (MID 28%) — STRETCH
      </div>
      <div style="position:absolute;top:62%;left:0;right:0;bottom:0;background:rgba(34,197,94,0.16);display:flex;align-items:flex-start;padding:6px 10px;font:700 11px/1.2 var(--ui-font-mono);color:#86EFAC;overflow:hidden;">
        <span>GREEN ZONE (BOTTOM 38%) — NATURAL THUMB ARC (${currentHandedness.toUpperCase()})</span>
        <div style="position:absolute;bottom:-12%;${arcSide}width:82vw;height:82vw;max-width:340px;max-height:340px;border-radius:50%;border:2px dashed rgba(34,197,94,0.75);pointer-events:none;"></div>
      </div>
    `;
  };

  const scanHitBoxes = () => {
    if (!hitActive || !hitEl) return { total: 0, violationCount: 0, violations: [] };
    hitEl.innerHTML = '';

    const activeOverlay = Array.from(document.querySelectorAll('.overlay-screen')).find(
      (s) => !s.classList.contains('hidden')
    );

    const candidates = Array.from(
      document.querySelectorAll('button, [role="button"], .toggle-pill, .touch-stick-zone')
    ).filter((el) => {
      if (el.closest('#ui-debug-hitbox-overlay, #ui-debug-thumb-overlay')) return false;
      if (activeOverlay && !activeOverlay.contains(el)) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && el.getClientRects().length > 0;
    });

    const items = candidates.map((el) => ({
      el,
      rect: el.getBoundingClientRect(),
      id: el.id || el.className || el.tagName,
    }));

    const violations = [];

    items.forEach((item, idx) => {
      const { rect } = item;
      const sizeOk = rect.width >= MIN_HIT_PX - 0.5 && rect.height >= MIN_HIT_PX - 0.5;
      let minGap = Infinity;

      for (let j = 0; j < items.length; j++) {
        if (idx === j) continue;
        const other = items[j];
        // Skip parent/child containment
        if (item.el.contains(other.el) || other.el.contains(item.el)) continue;
        const g = rectGap(rect, other.rect);
        if (g < minGap) minGap = g;
      }

      const gapOk = minGap >= MIN_GAP_PX - 0.5;
      const ok = sizeOk && gapOk;

      if (!ok) {
        violations.push({
          id: item.id,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          minGap: minGap === Infinity ? null : Math.round(minGap),
          sizeOk,
          gapOk,
        });
      }

      const box = document.createElement('div');
      box.style.cssText = `
        position: fixed;
        left: ${rect.left}px;
        top: ${rect.top}px;
        width: ${rect.width}px;
        height: ${rect.height}px;
        border: 2px solid ${ok ? '#22C55E' : '#EF4444'};
        background: ${ok ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.18)'};
        box-sizing: border-box;
        pointer-events: none;
      `;

      const badge = document.createElement('span');
      const gapTxt = minGap === Infinity || gapOk ? '' : ` gap:${Math.round(minGap)}px`;
      badge.textContent = `${Math.round(rect.width)}x${Math.round(rect.height)}${gapTxt}`;
      badge.style.cssText = `
        position: absolute;
        top: -1px;
        left: -1px;
        padding: 1px 4px;
        font: 700 9px/1 var(--ui-font-mono);
        background: ${ok ? '#22C55E' : '#EF4444'};
        color: #0B1220;
        white-space: nowrap;
      `;
      box.appendChild(badge);
      hitEl.appendChild(box);
    });

    return { total: items.length, violationCount: violations.length, violations };
  };

  const onViewportChange = () => {
    if (hitActive) requestAnimationFrame(scanHitBoxes);
  };

  window.addEventListener('resize', onViewportChange);
  window.addEventListener('click', onViewportChange, true);

  const api = {
    setThumbZoneOverlay(enabled) {
      if (enabled) {
        if (!thumbEl) {
          thumbEl = document.createElement('div');
          thumbEl.id = 'ui-debug-thumb-overlay';
          thumbEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;';
          document.body.appendChild(thumbEl);
        }
        renderThumbOverlay();
        thumbEl.style.display = 'block';
      } else if (thumbEl) {
        thumbEl.style.display = 'none';
      }
      return !!enabled;
    },

    setHitBoxOverlay(enabled) {
      hitActive = !!enabled;
      if (hitActive) {
        if (!hitEl) {
          hitEl = document.createElement('div');
          hitEl.id = 'ui-debug-hitbox-overlay';
          hitEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9991;';
          document.body.appendChild(hitEl);
        }
        hitEl.style.display = 'block';
        return scanHitBoxes();
      }
      if (hitEl) {
        hitEl.style.display = 'none';
        hitEl.innerHTML = '';
      }
      return { total: 0, violationCount: 0, violations: [] };
    },

    setHandedness(side) {
      currentHandedness = side === 'left' ? 'left' : 'right';
      onHandednessChange?.(currentHandedness);
      if (thumbEl && thumbEl.style.display !== 'none') renderThumbOverlay();
      if (hitActive) requestAnimationFrame(scanHitBoxes);
      return currentHandedness;
    },

    setBackdropTest(mode) {
      if (!mode) {
        if (backdropEl) backdropEl.remove();
        backdropEl = null;
        return null;
      }
      if (!backdropEl) {
        backdropEl = document.createElement('div');
        backdropEl.id = 'ui-debug-backdrop';
        backdropEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;';
        document.body.appendChild(backdropEl);
      }
      if (mode === 'checker') {
        backdropEl.style.background =
          'repeating-conic-gradient(#CBD5E1 0% 25%, #1E293B 0% 50%) 50% / 32px 32px';
      } else {
        backdropEl.style.background = mode;
      }
      if (hitActive) requestAnimationFrame(scanHitBoxes);
      return mode;
    },

    setReducedTransparency(enabled) {
      document.body.classList.toggle('reduced-transparency', !!enabled);
      return !!enabled;
    },
  };

  window.__uiDebug = api;

  // Optional URL query-param activation for automated/webview verification
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('handed') === 'left' || params.get('handed') === 'right') {
      api.setHandedness(params.get('handed'));
    }
    if (params.get('solid') === '1') api.setReducedTransparency(true);
    const bg = params.get('backdrop');
    if (bg) api.setBackdropTest(bg === 'checker' ? 'checker' : bg.startsWith('#') ? bg : `#${bg}`);
    if (params.get('thumb') === '1') api.setThumbZoneOverlay(true);
    if (params.get('hitbox') === '1') {
      requestAnimationFrame(() => api.setHitBoxOverlay(true));
    }
  } catch {
    // ignore URLSearchParams errors
  }

  return api;
}
