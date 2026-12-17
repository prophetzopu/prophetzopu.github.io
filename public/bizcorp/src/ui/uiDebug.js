import {
  getHandedness,
  setHandedness,
  getReducedTransparency,
  setReducedTransparency
} from './uiTheme.js';

const TARGET_SELECTOR = 'button, .hud-quest, .touch-joystick, [role="button"]';
const MIN_HIT_PX = 48;
const MIN_GAP_PX = 8;

let thumbZoneEl = null;
let hitBoxEl = null;
let backdropEl = null;
let hitBoxActive = false;
let thumbZoneActive = false;

function isElementVisible(el) {
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function renderThumbZoneOverlay() {
  if (!thumbZoneEl) return;
  const handedness = getHandedness();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const arcX = handedness === 'left' ? 0 : w;
  const arcR = Math.min(w * 0.88, h * 0.42);

  thumbZoneEl.innerHTML = `
    <div style="position:absolute;top:0;left:0;right:0;height:34%;background:rgba(239,68,68,0.14);border-bottom:1px dashed rgba(239,68,68,0.55);display:flex;align-items:flex-start;justify-content:flex-end;padding:6px 10px;font:700 11px monospace;color:#FCA5A5;">RED ZONE (34% Hard Reach)</div>
    <div style="position:absolute;top:34%;left:0;right:0;height:28%;background:rgba(245,158,11,0.10);border-bottom:1px dashed rgba(245,158,11,0.55);display:flex;align-items:flex-start;justify-content:flex-end;padding:6px 10px;font:700 11px monospace;color:#FDE68A;">YELLOW ZONE (28% Stretch Arc)</div>
    <div style="position:absolute;bottom:0;left:0;right:0;height:38%;background:rgba(34,197,94,0.12);display:flex;align-items:flex-start;justify-content:flex-end;padding:6px 10px;font:700 11px monospace;color:#86EFAC;">GREEN ZONE (38% Natural Thumb Arc &bull; ${handedness.toUpperCase()})</div>
    <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;pointer-events:none;">
      <circle cx="${arcX}" cy="${h}" r="${arcR}" fill="rgba(34,197,94,0.10)" stroke="rgba(34,197,94,0.75)" stroke-width="2" stroke-dasharray="6 4" />
    </svg>
  `;
}

function measureTargets() {
  const nodes = Array.from(document.querySelectorAll(TARGET_SELECTOR)).filter(isElementVisible);
  const items = nodes.map((el) => {
    const rect = el.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const sizeViolation = width < MIN_HIT_PX || height < MIN_HIT_PX;
    return {
      el,
      id: el.id || el.className.toString().split(' ')[0] || el.tagName.toLowerCase(),
      rect,
      width,
      height,
      sizeViolation,
      gapViolation: false
    };
  });

  // Check pairwise gaps between sibling/same-container interactive elements
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i].rect;
      const b = items[j].rect;
      // Only flag elements that are near each other in the same visual cluster
      const dx = Math.max(0, Math.max(a.left - b.right, b.left - a.right));
      const dy = Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom));
      const gap = Math.hypot(dx, dy);
      const overlaps = dx === 0 && dy === 0;
      if (!overlaps && gap < MIN_GAP_PX) {
        items[i].gapViolation = true;
        items[j].gapViolation = true;
      }
    }
  }

  return items;
}

function renderHitBoxOverlay() {
  if (!hitBoxEl || !hitBoxActive) return;
  const items = measureTargets();
  hitBoxEl.innerHTML = items.map((item) => {
    const bad = item.sizeViolation || item.gapViolation;
    const color = bad ? '#EF4444' : '#22C55E';
    const bg = bad ? 'rgba(239, 68, 68, 0.14)' : 'rgba(34, 197, 94, 0.08)';
    const tag = `${item.width}x${item.height}${item.gapViolation ? ' GAP!' : ''}`;
    return `
      <div style="position:fixed;left:${item.rect.left}px;top:${item.rect.top}px;width:${item.rect.width}px;height:${item.rect.height}px;border:2px solid ${color};background:${bg};box-sizing:border-box;pointer-events:none;">
        <span style="position:absolute;top:0;left:0;background:${color};color:#0B1220;font:800 9px/1.2 monospace;padding:1px 3px;">${tag}</span>
      </div>
    `;
  }).join('');
}

function ensureOverlayContainer(id, zIndex) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.style.position = 'fixed';
    el.style.inset = '0';
    el.style.pointerEvents = 'none';
    el.style.zIndex = String(zIndex);
    document.body.appendChild(el);
  }
  return el;
}

export function initUiDebug() {
  if (typeof window === 'undefined') return;

  const debugApi = {
    setThumbZoneOverlay(enabled) {
      thumbZoneActive = Boolean(enabled);
      if (thumbZoneActive) {
        thumbZoneEl = ensureOverlayContainer('ui-debug-thumb-zones', 900);
        thumbZoneEl.style.display = 'block';
        renderThumbZoneOverlay();
      } else if (thumbZoneEl) {
        thumbZoneEl.style.display = 'none';
      }
      return thumbZoneActive;
    },

    setHitBoxOverlay(enabled) {
      hitBoxActive = Boolean(enabled);
      if (hitBoxActive) {
        hitBoxEl = ensureOverlayContainer('ui-debug-hit-boxes', 910);
        hitBoxEl.style.display = 'block';
        renderHitBoxOverlay();
      } else if (hitBoxEl) {
        hitBoxEl.style.display = 'none';
      }
      return hitBoxActive;
    },

    setHandedness(hand) {
      const next = setHandedness(hand);
      if (thumbZoneActive) renderThumbZoneOverlay();
      if (hitBoxActive) setTimeout(renderHitBoxOverlay, 20);
      return next;
    },

    setBackdropTest(mode) {
      if (!mode || mode === 'off' || mode === 'none') {
        if (backdropEl) backdropEl.remove();
        backdropEl = null;
        return null;
      }
      backdropEl = document.getElementById('ui-debug-backdrop');
      if (!backdropEl) {
        backdropEl = document.createElement('div');
        backdropEl.id = 'ui-debug-backdrop';
        backdropEl.style.position = 'fixed';
        backdropEl.style.inset = '0';
        backdropEl.style.pointerEvents = 'none';
        backdropEl.style.zIndex = '5';
        const app = document.getElementById('app') || document.body;
        app.appendChild(backdropEl);
      }
      if (mode === 'checker') {
        backdropEl.style.backgroundColor = '#F2F4F8';
        backdropEl.style.backgroundImage =
          'linear-gradient(45deg, #0D1117 25%, transparent 25%), ' +
          'linear-gradient(-45deg, #0D1117 25%, transparent 25%), ' +
          'linear-gradient(45deg, transparent 75%, #0D1117 75%), ' +
          'linear-gradient(-45deg, transparent 75%, #0D1117 75%)';
        backdropEl.style.backgroundSize = '32px 32px';
        backdropEl.style.backgroundPosition = '0 0, 0 16px, 16px -16px, -16px 0';
      } else {
        backdropEl.style.backgroundImage = 'none';
        backdropEl.style.backgroundColor = mode;
      }
      return mode;
    },

    setReducedTransparency(enabled) {
      const val = setReducedTransparency(enabled);
      if (hitBoxActive) setTimeout(renderHitBoxOverlay, 20);
      return val;
    },

    getAuditReport() {
      const items = measureTargets();
      const sizeViolations = items
        .filter((i) => i.sizeViolation)
        .map((i) => ({ id: i.id, width: i.width, height: i.height }));
      const gapViolations = items
        .filter((i) => i.gapViolation)
        .map((i) => ({ id: i.id, width: i.width, height: i.height }));
      return {
        total: items.length,
        sizeViolations,
        gapViolations,
        handedness: getHandedness(),
        reducedTransparency: getReducedTransparency()
      };
    }
  };

  window.__uiDebug = debugApi;

  window.addEventListener('resize', () => {
    if (thumbZoneActive) renderThumbZoneOverlay();
    if (hitBoxActive) renderHitBoxOverlay();
  });

  const modalRoot = document.getElementById('modal-root');
  if (modalRoot && typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(() => {
      if (hitBoxActive) setTimeout(renderHitBoxOverlay, 60);
    });
    obs.observe(modalRoot, { childList: true, subtree: true, attributes: true });
  }
}
