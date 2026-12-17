// Tactile Feedback, Haptics & Bottom-Sheet Gestures

const HAPTIC_PATTERNS = {
  tap: 10,
  toggle: [12, 24, 12],
  invalid: [18, 28, 18],
  destructive: 28
};

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function triggerHaptic(kind = 'tap') {
  if (prefersReducedMotion()) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const pattern = HAPTIC_PATTERNS[kind] ?? HAPTIC_PATTERNS.tap;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported or blocked vibration calls
  }
}

function spawnThumbRipple(target, clientX, clientY) {
  if (prefersReducedMotion()) return;
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;

  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const maxDim = Math.max(rect.width, rect.height) * 1.45;
  const ripple = document.createElement('span');
  ripple.className = 'ui-ripple';
  ripple.style.width = `${maxDim}px`;
  ripple.style.height = `${maxDim}px`;
  ripple.style.left = `${clientX - rect.left}px`;
  ripple.style.top = `${clientY - rect.top}px`;

  target.appendChild(ripple);
  const remove = () => ripple.remove();
  ripple.addEventListener('animationend', remove, { once: true });
  setTimeout(remove, 320);
}

export function initTactileFeedback() {
  if (typeof document === 'undefined') return;
  let activeEl = null;

  const clearPressed = () => {
    if (activeEl) {
      activeEl.classList.remove('is-pressed');
      activeEl = null;
    }
  };

  document.addEventListener('pointerdown', (e) => {
    const target = e.target?.closest?.('button, .ui-pressable');
    if (!target || target.disabled) return;

    clearPressed();
    activeEl = target;
    target.classList.add('is-pressed');

    if (!target.classList.contains('on-cooldown')) {
      spawnThumbRipple(target, e.clientX, e.clientY);
      const isDestructive = target.classList.contains('is-destructive') || target.classList.contains('danger');
      triggerHaptic(isDestructive ? 'destructive' : 'tap');
    }
  }, { passive: true });

  window.addEventListener('pointerup', clearPressed, { passive: true });
  window.addEventListener('pointercancel', clearPressed, { passive: true });
  document.addEventListener('pointerleave', clearPressed, { passive: true });
}

export function triggerInvalidShake(el) {
  if (!el) return;
  triggerHaptic('invalid');
  if (prefersReducedMotion()) return;
  el.classList.remove('is-shaking');
  // Force reflow to restart animation on repeated taps
  void el.offsetWidth;
  el.classList.add('is-shaking');
  el.addEventListener('animationend', () => {
    el.classList.remove('is-shaking');
  }, { once: true });
}

export function attachBottomSheetDrag(sheetPanelEl, onDismiss) {
  if (!sheetPanelEl || typeof onDismiss !== 'function') return;

  let dragging = false;
  let startY = 0;
  let startTime = 0;
  let currentDy = 0;
  let activePointerId = null;

  const canDragFrom = (target) => {
    if (!target) return false;
    if (target.closest('button, a, input, select, textarea')) return false;
    return Boolean(target.closest('.sheet-handle, .sheet-drag-area') || sheetPanelEl.scrollTop <= 0);
  };

  const resetTransform = () => {
    sheetPanelEl.style.transition = '';
    sheetPanelEl.style.transform = '';
  };

  sheetPanelEl.addEventListener('pointerdown', (e) => {
    if (window.innerWidth > 720) return;
    if (!canDragFrom(e.target)) return;

    dragging = true;
    activePointerId = e.pointerId;
    startY = e.clientY;
    startTime = performance.now();
    currentDy = 0;
    sheetPanelEl.style.transition = 'none';
    try {
      sheetPanelEl.setPointerCapture(e.pointerId);
    } catch {}
  });

  sheetPanelEl.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;
    const rawDy = e.clientY - startY;
    // Rubber-band damping when pulled upward past top detent
    currentDy = rawDy < 0 ? rawDy * 0.2 : rawDy;
    sheetPanelEl.style.transform = `translateY(${currentDy}px)`;
  });

  const endDrag = (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;
    dragging = false;
    activePointerId = null;

    const elapsed = Math.max(1, performance.now() - startTime);
    const velocity = currentDy / elapsed;
    const height = Math.max(1, sheetPanelEl.getBoundingClientRect().height);

    if (currentDy >= height * 0.3 || velocity >= 0.5) {
      resetTransform();
      triggerHaptic('tap');
      onDismiss();
    } else {
      sheetPanelEl.style.transition = prefersReducedMotion()
        ? 'opacity var(--ui-reduced-ms) ease-out'
        : 'transform var(--ui-sheet-ms) var(--ui-rebound-ease)';
      sheetPanelEl.style.transform = 'translateY(0)';
      setTimeout(() => {
        if (!dragging) resetTransform();
      }, 260);
    }
  };

  sheetPanelEl.addEventListener('pointerup', endDrag);
  sheetPanelEl.addEventListener('pointercancel', endDrag);
}
