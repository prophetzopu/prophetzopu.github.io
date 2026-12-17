// Runtime UI Debug Overlay & Verification Hooks (window.__uiDebug)

const HANDEDNESS_KEY = 'badweather_handedness';

export function initUiDebug({ onHandednessChange } = {}) {
  let thumbZoneEl = null;
  let hitBoxEl = null;
  let backdropEl = null;
  let hitBoxRefreshTimer = null;

  const getHandedness = () => (
    document.documentElement.dataset.handedness === 'left' ? 'left' : 'right'
  );

  const setHandedness = (side) => {
    const normalized = side === 'left' ? 'left' : 'right';
    document.documentElement.dataset.handedness = normalized;
    try {
      localStorage.setItem(HANDEDNESS_KEY, normalized);
    } catch {}
    if (typeof onHandednessChange === 'function') {
      onHandednessChange(normalized);
    }
    if (thumbZoneEl) renderThumbZone();
    if (hitBoxEl) measureHitBoxes();
    return normalized;
  };

  function renderThumbZone() {
    if (!thumbZoneEl) return;
    const side = getHandedness();
    const arcOrigin = side === 'left' ? '0% 100%' : '100% 100%';
    thumbZoneEl.innerHTML = `
      <div style="position:absolute;top:0;left:0;right:0;height:34%;background:rgba(239,68,68,0.16);border-bottom:1.5px dashed rgba(239,68,68,0.65);display:flex;align-items:flex-start;justify-content:center;padding-top:8px;font:700 11px/1 system-ui;color:#FCA5A5;letter-spacing:0.6px;">
        RED ZONE (34% — Read-Only Telemetry)
      </div>
      <div style="position:absolute;top:34%;left:0;right:0;height:28%;background:rgba(245,158,11,0.14);border-bottom:1.5px dashed rgba(245,158,11,0.65);display:flex;align-items:center;justify-content:center;font:700 11px/1 system-ui;color:#FCD34D;letter-spacing:0.6px;">
        YELLOW ZONE (28% — Stretch Arc)
      </div>
      <div style="position:absolute;bottom:0;left:0;right:0;height:38%;background:rgba(34,197,94,0.16);display:flex;align-items:flex-start;justify-content:center;padding-top:8px;font:700 11px/1 system-ui;color:#86EFAC;letter-spacing:0.6px;">
        GREEN ZONE (38% — Natural Thumb Arc · ${side.toUpperCase()})
      </div>
      <div style="position:absolute;bottom:-60px;${side === 'left' ? 'left:-60px;' : 'right:-60px;'}width:78vw;height:46vh;border-radius:9999px;border:2px dashed rgba(34,197,94,0.75);transform-origin:${arcOrigin};pointer-events:none;"></div>
    `;
  }

  function setThumbZoneOverlay(enabled) {
    if (enabled) {
      if (!thumbZoneEl) {
        thumbZoneEl = document.createElement('div');
        thumbZoneEl.id = 'ui-debug-thumb-zone';
        thumbZoneEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;';
        document.body.appendChild(thumbZoneEl);
      }
      renderThumbZone();
    } else if (thumbZoneEl) {
      thumbZoneEl.remove();
      thumbZoneEl = null;
    }
    return Boolean(enabled);
  }

  function isElementVisible(el) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      return false;
    }
    if (el.closest('.hidden')) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function rectGap(a, b) {
    const dx = Math.max(0, Math.max(a.left - b.right, b.left - a.right));
    const dy = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom));
    // If overlapping or touching in both axes, gap is 0; if separated in one axis, return axis gap
    if (dx === 0 && dy === 0) return 0;
    if (dx > 0 && dy > 0) return Math.hypot(dx, dy);
    return Math.max(dx, dy);
  }

  function measureHitBoxes() {
    if (!hitBoxEl) return { total: 0, violations: [] };
    hitBoxEl.innerHTML = '';

    const openOverlays = Array.from(document.querySelectorAll('.overlay-backdrop:not(.hidden)'));
    const topOverlay = openOverlays.length > 0 ? openOverlays[openOverlays.length - 1] : null;
    const scopeRoot = topOverlay || document;

    const candidates = Array.from(scopeRoot.querySelectorAll('button, [role="button"], a[href]'))
      .filter(isElementVisible);

    const items = candidates.map((el) => ({
      el,
      rect: el.getBoundingClientRect(),
      label: el.id || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 18) || el.tagName
    }));

    const violations = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const { rect, label } = item;
      const sizeIssues = [];
      if (rect.width < 47.5) sizeIssues.push(`w:${Math.round(rect.width)}`);
      if (rect.height < 47.5) sizeIssues.push(`h:${Math.round(rect.height)}`);

      let minGap = Infinity;
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const g = rectGap(rect, items[j].rect);
        if (g < minGap) minGap = g;
      }

      const gapIssue = minGap < 7.5 ? `gap:${minGap.toFixed(1)}` : null;
      const hasViolation = sizeIssues.length > 0 || Boolean(gapIssue);

      if (hasViolation) {
        violations.push({
          label,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          minGap: Number.isFinite(minGap) ? Number(minGap.toFixed(1)) : null,
          issues: [...sizeIssues, ...(gapIssue ? [gapIssue] : [])]
        });
      }

      const box = document.createElement('div');
      const color = hasViolation ? '#EF4444' : '#22C55E';
      box.style.cssText = `
        position:fixed;
        left:${rect.left}px;
        top:${rect.top}px;
        width:${rect.width}px;
        height:${rect.height}px;
        border:2px solid ${color};
        background:${hasViolation ? 'rgba(239,68,68,0.16)' : 'rgba(34,197,94,0.08)'};
        box-sizing:border-box;
        pointer-events:none;
      `;

      const tag = document.createElement('span');
      tag.textContent = hasViolation
        ? `${Math.round(rect.width)}x${Math.round(rect.height)} (${[...sizeIssues, ...(gapIssue ? [gapIssue] : [])].join(',')})`
        : `${Math.round(rect.width)}x${Math.round(rect.height)}`;
      tag.style.cssText = `
        position:absolute;
        top:-15px;
        left:0;
        background:${color};
        color:#0B1220;
        font:800 9px/1.2 system-ui;
        padding:1px 4px;
        border-radius:3px;
        white-space:nowrap;
      `;
      box.appendChild(tag);
      hitBoxEl.appendChild(box);
    }

    return { total: items.length, violations };
  }

  const scheduleMeasure = () => {
    if (!hitBoxEl) return;
    clearTimeout(hitBoxRefreshTimer);
    hitBoxRefreshTimer = setTimeout(() => measureHitBoxes(), 60);
  };

  function setHitBoxOverlay(enabled) {
    if (enabled) {
      if (!hitBoxEl) {
        hitBoxEl = document.createElement('div');
        hitBoxEl.id = 'ui-debug-hit-boxes';
        hitBoxEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9995;';
        document.body.appendChild(hitBoxEl);
        window.addEventListener('resize', scheduleMeasure);
        document.addEventListener('click', scheduleMeasure, true);
      }
      return measureHitBoxes();
    } else if (hitBoxEl) {
      window.removeEventListener('resize', scheduleMeasure);
      document.removeEventListener('click', scheduleMeasure, true);
      hitBoxEl.remove();
      hitBoxEl = null;
    }
    return { total: 0, violations: [] };
  }

  function setBackdropTest(mode) {
    if (!mode) {
      if (backdropEl) {
        backdropEl.remove();
        backdropEl = null;
      }
      return null;
    }
    if (!backdropEl) {
      backdropEl = document.createElement('div');
      backdropEl.id = 'ui-debug-backdrop';
      backdropEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;';
      document.body.appendChild(backdropEl);
    }
    if (mode === 'checker') {
      backdropEl.style.background =
        'repeating-conic-gradient(#F2F4F8 0% 25%, #0D1117 0% 50%) 50% / 36px 36px';
    } else {
      backdropEl.style.background = mode;
    }
    return mode;
  }

  function setReducedTransparency(enabled) {
    document.body.classList.toggle('reduced-transparency', Boolean(enabled));
    return Boolean(enabled);
  }

  // Restore persisted handedness on startup
  let initialHandedness = 'right';
  try {
    if (localStorage.getItem(HANDEDNESS_KEY) === 'left') {
      initialHandedness = 'left';
    }
  } catch {}
  document.documentElement.dataset.handedness = initialHandedness;

  const api = {
    setThumbZoneOverlay,
    setHitBoxOverlay,
    setHandedness,
    setBackdropTest,
    setReducedTransparency,
    getState: () => ({
      handedness: getHandedness(),
      reducedTransparency: document.body.classList.contains('reduced-transparency'),
      thumbZoneOverlay: Boolean(thumbZoneEl),
      hitBoxOverlay: Boolean(hitBoxEl)
    })
  };

  window.__uiDebug = api;
  return api;
}
