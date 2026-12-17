const INTERACTIVE_SELECTOR = [
  'button',
  '.btn',
  '.btn-hud',
  '.btn-interact',
  '.btn-zoom',
  '.choice-btn',
  '.tab-btn',
  '.trait-card',
  '.os-app-card',
  '.app-tile',
  '.hud-quest'
].join(', ');

const CLOSE_BTN_SELECTOR = '#dlg-close, #os-close, #hb-close, #bc-close, #btn-flee, #bh-back, #sb-back, #em-back';

const HAPTIC_PATTERNS = {
  tap: 10,
  toggle: [8, 22, 8],
  invalid: [14, 28, 14],
  destructive: [18, 24, 22],
  success: [10, 20, 14]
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
    // ignore unsupported vibrate calls
  }
}

function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth <= 768 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

function spawnRipple(target, clientX, clientY) {
  if (prefersReducedMotion()) return;
  const rect = target.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const size = Math.max(rect.width, rect.height) * 1.6;
  const x = (Number.isFinite(clientX) && clientX !== 0 ? clientX - rect.left : rect.width / 2) - size / 2;
  const y = (Number.isFinite(clientY) && clientY !== 0 ? clientY - rect.top : rect.height / 2) - size / 2;

  const ripple = document.createElement('span');
  ripple.className = 'ui-ripple';
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  target.appendChild(ripple);
  setTimeout(() => ripple.remove(), 280);
}

function triggerShake(target) {
  target.classList.remove('ui-shake');
  // Force reflow so consecutive invalid taps re-trigger the animation
  void target.offsetWidth;
  target.classList.add('ui-shake');
  setTimeout(() => target.classList.remove('ui-shake'), 140);
}

function attachBottomSheetController(card) {
  if (!card || card.dataset.sheetBound === 'true') return;
  card.dataset.sheetBound = 'true';

  const closeBtn = card.querySelector(CLOSE_BTN_SELECTOR);
  if (!closeBtn) return;

  let handle = card.querySelector('.sheet-handle');
  if (!handle) {
    handle = document.createElement('div');
    handle.className = 'sheet-handle';
    handle.setAttribute('aria-hidden', 'true');
    handle.innerHTML = '<span></span>';
    card.prepend(handle);
  }

  let dragging = false;
  let pointerId = null;
  let startY = 0;
  let startTime = 0;
  let lastY = 0;

  function onPointerDown(e) {
    if (!isMobileViewport()) return;
    if (e.target.closest('button, a, input, select, textarea')) return;

    const onHandle = Boolean(e.target.closest('.sheet-handle, .modal-header'));
    if (!onHandle && card.scrollTop > 0) return;

    dragging = true;
    pointerId = e.pointerId;
    startY = e.clientY;
    lastY = e.clientY;
    startTime = performance.now();
    card.style.transition = 'none';
    if (card.setPointerCapture) {
      try {
        card.setPointerCapture(pointerId);
      } catch {
        // ignore capture errors
      }
    }
  }

  function onPointerMove(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    lastY = e.clientY;
    const rawDy = lastY - startY;
    // Rubber-band damping when pulling upward past top detent
    const dy = rawDy < 0 ? rawDy * 0.2 : rawDy;
    card.style.transform = `translateY(${dy}px)`;
  }

  function finishDrag(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    const dy = (e.clientY ?? lastY) - startY;
    const elapsed = Math.max(16, performance.now() - startTime);
    const velocity = dy / elapsed; // px per ms
    const rect = card.getBoundingClientRect();
    const shouldDismiss = dy >= rect.height * 0.30 || (dy > 24 && velocity >= 0.55);

    card.style.transition = 'transform var(--ui-motion-rebound, 180ms) var(--ui-motion-rebound-ease, cubic-bezier(0.22, 1, 0.36, 1))';
    if (shouldDismiss) {
      card.style.transform = `translateY(${rect.height + 40}px)`;
      triggerHaptic('tap');
      setTimeout(() => closeBtn.click(), 140);
    } else {
      card.style.transform = 'translateY(0)';
      setTimeout(() => {
        if (!dragging) card.style.transform = '';
      }, 200);
    }
    pointerId = null;
  }

  handle.addEventListener('pointerdown', onPointerDown);
  const header = card.querySelector('.modal-header');
  if (header) header.addEventListener('pointerdown', onPointerDown);
  card.addEventListener('pointermove', onPointerMove);
  card.addEventListener('pointerup', finishDrag);
  card.addEventListener('pointercancel', finishDrag);
}

let tactileInitialized = false;

export function initTactileUI() {
  if (tactileInitialized || typeof document === 'undefined') return;
  tactileInitialized = true;

  let activePressed = null;

  document.addEventListener('pointerdown', (e) => {
    const target = e.target?.closest?.(INTERACTIVE_SELECTOR);
    if (!target) return;

    if (target.disabled || target.getAttribute('aria-disabled') === 'true') {
      triggerShake(target);
      triggerHaptic('invalid');
      return;
    }

    if (activePressed && activePressed !== target) {
      activePressed.classList.remove('is-pressed');
    }
    activePressed = target;
    target.classList.add('is-pressed');

    spawnRipple(target, e.clientX, e.clientY);

    if (target.classList.contains('btn-danger') || target.classList.contains('btn-end-day')) {
      triggerHaptic('destructive');
    } else if (target.classList.contains('tab-btn')) {
      triggerHaptic('toggle');
    } else {
      triggerHaptic('tap');
    }
  }, { passive: true });

  function clearPressed() {
    if (activePressed) {
      activePressed.classList.remove('is-pressed');
      activePressed = null;
    }
  }

  document.addEventListener('pointerup', clearPressed, { passive: true });
  document.addEventListener('pointercancel', clearPressed, { passive: true });
  document.addEventListener('pointerleave', (e) => {
    if (activePressed && e.target === activePressed) {
      clearPressed();
    }
  }, { passive: true });

  const modalRoot = document.getElementById('modal-root');
  if (modalRoot && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => {
      const card = modalRoot.querySelector('.modal-card');
      if (card) attachBottomSheetController(card);
    });
    observer.observe(modalRoot, { childList: true, subtree: true });
    const existingCard = modalRoot.querySelector('.modal-card');
    if (existingCard) attachBottomSheetController(existingCard);
  }
}
