import { GAME_CONFIG } from './config.js';
import { gameState } from './state.js';
import { audio } from './audio.js';
import { isWalkablePixel, findNearestInteractable, PROPS } from './world/mapData.js';
import { NPCManager } from './world/npcs.js';
import { WorldRenderer } from './world/renderer.js';
import { interactWithProp, interactWithNPC, setQuest, triggerRandomCorporateEvent, showDialogueModal } from './quests.js';
import { NightmareRunner } from './nightmare.js';
import { applyUiTheme } from './ui/uiTheme.js';
import { initTactileUI } from './ui/uiTactile.js';
import { initUiDebug } from './ui/uiDebug.js';
import {
  showToast,
  updateHUD,
  showIntroModal,
  showBriefcaseModal,
  showHandbookModal,
  showLayoffRouletteModal,
  showEndingModal
} from './ui.js';

const canvas = document.getElementById('game-canvas');
const renderer = new WorldRenderer(canvas);
const npcManager = new NPCManager();
let nightmareRunner = null;
const keysDown = new Set();
let stepAudioCooldown = 0;
let pendingInteractTarget = null;
const activePointers = new Map();
let lastPinchDist = null;
let isNightmareDragging = false;
const joystick = { active: false, pointerId: null, dx: 0, dy: 0 };

const T = GAME_CONFIG.TILE_SIZE;
const touchJoystickEl = document.getElementById('touch-joystick');
const joystickKnobEl = document.getElementById('joystick-knob');
const btnInteractEl = document.getElementById('btn-interact');
const mobileZoomEl = document.getElementById('mobile-zoom');
const hudQuestEl = document.getElementById('hud-quest');

if (hudQuestEl && window.innerWidth <= 768) {
  hudQuestEl.classList.add('collapsed');
}
if (hudQuestEl) {
  hudQuestEl.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      hudQuestEl.classList.toggle('collapsed');
    }
  });
}

function launchIntro() {
  gameState.reset('coffee_addict', 'corporate_blue', false);
  showIntroModal({
    onStart: (traitId, tieId) => {
      gameState.reset(traitId, tieId, true);
      npcManager.syncWithRoster(gameState.data.roster);
      npcManager.resetPositions();
      audio.setMusicMode('office');
      showToast('Day 1 Begins! Talk to Brenda in the Lobby & find your Cubicle Desk.', 'info');
      updateHUD(renderer.getRoomName(gameState.data));
    },
    onContinue: () => {
      if (gameState.loadFromDisk()) {
        npcManager.syncWithRoster(gameState.data.roster);
        audio.setMusicMode(gameState.data.day >= 4 ? 'office_tense' : 'office');
        showToast(`Welcome back! Day ${gameState.data.day} resumed.`, 'info');
        updateHUD(renderer.getRoomName(gameState.data));
      } else {
        launchIntro();
      }
    },
    onQuitImmediately: () => {
      gameState.unlockAchievement('quit_day_1');
      showEndingModal('quit_day1', launchIntro);
    }
  });
}

function triggerEndingSequence() {
  const s = gameState.data;
  let path = s.chosenPath;
  if (!path) {
    if (s.paths.climber >= s.paths.rebel && s.paths.climber >= s.paths.chaos) path = 'climber';
    else if (s.paths.rebel >= s.paths.chaos) path = 'rebel';
    else path = 'chaos';
  }

  if (s.flags.defeatedSynergy || (path === 'rebel' && s.inventory.blackmail_drive > 0)) {
    showEndingModal('rebel_hero', launchIntro);
  } else if (path === 'climber' && s.stats.reputation >= 20) {
    showEndingModal('climber_ceo', launchIntro);
  } else if (path === 'chaos' && (s.flags.buttScannedXerox || s.flags.microwavedFish || s.flags.donutDistractionCount > 0)) {
    showEndingModal('chaos_legend', launchIntro);
  } else {
    showEndingModal('survivor_grind', launchIntro);
  }
}

function startNextMorning(buffId) {
  const s = gameState.data;
  s.day += 1;
  s.mode = 'overworld';
  s.timeMinutes = GAME_CONFIG.WORKDAY_START_MIN;
  s.kpiToday = 0;
  s.kpiGoal = 55 + (s.day - 1) * 15;
  s.morningBuff = buffId;
  s.cooldowns = {};

  const buff = GAME_CONFIG.MORNING_BUFFS[buffId];
  s.stats.bandwidth = Math.max(40, Math.min(120, 90 + (buff ? buff.bwDelta : 0)));
  s.stats.stress = Math.max(0, Math.min(100, s.stats.stress + (buff ? buff.stressDelta : 0)));
  s.stats.comfort = 90;

  // Reset player near lobby entrance
  s.player.x = 6 * GAME_CONFIG.TILE_SIZE + 22;
  s.player.y = 14.5 * GAME_CONFIG.TILE_SIZE + 22;
  s.player.targetX = null;
  s.player.targetY = null;

  npcManager.syncWithRoster(s.roster);
  npcManager.resetPositions();
  audio.setMusicMode(s.day >= 4 ? 'office_tense' : 'office');

  if (s.day === 2) {
    setQuest('day2_pizza', 'Day 2: Free Pizza & Xerox Rampage', 'Check the Breakroom Pizza Table, investigate the Stolen Lunch, or confront the Xerox 9000 in IT!');
  } else if (s.day === 3) {
    setQuest('day3_fork', 'Day 3: Choose Your Corporate Destiny', 'Talk to Chad (Climber), Mina (Rebel), or Shady Greg & the Executive Restroom (Chaos/Combat)!');
  } else if (s.day === 4) {
    setQuest('day4_climax', 'Day 4: The Skeleton Crew Climax', 'Grab the Executive Keycard from Snack-Tron 3000 in the Breakroom, then enter the C-Suite!');
  } else if (s.day === 5) {
    setQuest('day5_final', 'Day 5: The Final All-Hands', 'Walk the quiet floor, settle any unfinished business, and clock out at the Elevator for the finale!');
  }

  const lastWave = s.laidOffLog[s.laidOffLog.length - 1];
  const waveText = lastWave ? `Last night's Layoff Roulette cut: ${lastWave.names.join(', ')}.` : '';

  showDialogueModal({
    speaker: `☀️ MORNING OF DAY ${s.day}`,
    title: buff ? `Morning Status: ${buff.name}` : 'Commute Complete',
    portrait: { suit: s.player.suit, hair: s.player.hair, skin: s.player.skin, tieColor: '#2563eb' },
    text: `${waveText} ${buff ? buff.desc : ''} Headcount remaining: ${s.roster.filter((r) => r.alive).length}/${s.roster.length}.`,
    choices: [{ label: '☕ Clock In for Duty', tag: `Day ${s.day}` }]
  });

  gameState.saveToDisk();
  updateHUD(renderer.getRoomName(s));
}

function beginEndOfDayFlow() {
  const s = gameState.data;
  if (s.day >= GAME_CONFIG.MAX_DAYS) {
    triggerEndingSequence();
    return;
  }

  showLayoffRouletteModal({
    onSurvived: () => {
      s.mode = 'nightmare';
      audio.setMusicMode('nightmare');
      updateHUD('');
      nightmareRunner = new NightmareRunner(canvas, s.day, (chosenBuff) => {
        nightmareRunner = null;
        startNextMorning(chosenBuff);
      });
    },
    onTerminated: () => {
      showEndingModal('terminated', launchIntro);
    }
  });
}

function interactTarget(target) {
  if (!target) return;
  if (target.type === 'npc') {
    interactWithNPC(target.ref, { notify: showToast });
  } else if (target.type === 'prop') {
    interactWithProp(target.ref, {
      notify: showToast,
      onTriggerEndDay: beginEndOfDayFlow,
      onTriggerEnding: triggerEndingSequence
    });
  }
}

function findTappedTarget(worldX, worldY) {
  for (const actor of npcManager.actors) {
    if (Math.hypot(worldX - actor.x, worldY - (actor.y - 10)) <= 34) {
      return { type: 'npc', ref: actor };
    }
  }
  for (const prop of PROPS) {
    const x1 = prop.x * T - 16;
    const y1 = prop.y * T - 16;
    const x2 = (prop.x + prop.w) * T + 16;
    const y2 = (prop.y + prop.h) * T + 16;
    if (worldX >= x1 && worldX <= x2 && worldY >= y1 && worldY <= y2) {
      return { type: 'prop', ref: prop };
    }
  }
  return null;
}

function isWithinInteractRange(target, px, py) {
  if (!target) return false;
  if (target.type === 'npc') {
    return Math.hypot(target.ref.x - px, target.ref.y - py) <= 68;
  }
  const prop = target.ref;
  const x1 = prop.x * T;
  const y1 = prop.y * T;
  const x2 = (prop.x + prop.w) * T;
  const y2 = (prop.y + prop.h) * T;
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const nearX = Math.max(x1, Math.min(x2, px));
  const nearY = Math.max(y1, Math.min(y2, py));
  const distToEdge = Math.hypot(px - nearX, py - nearY);
  const distToCenter = Math.hypot(px - cx, py - cy);
  return distToCenter <= 74 || distToEdge <= 40;
}

function attemptInteract() {
  const s = gameState.data;
  if (!s.started || s.mode !== 'overworld' || s.activeModal) return;

  const nearNPC = npcManager.findNearestNPC(s.player.x, s.player.y, 66);
  const nearProp = findNearestInteractable(s.player.x, s.player.y, 74);

  if (nearNPC && (!nearProp || Math.hypot(nearNPC.x - s.player.x, nearNPC.y - s.player.y) < 56)) {
    interactWithNPC(nearNPC, { notify: showToast });
  } else if (nearProp) {
    interactWithProp(nearProp, {
      notify: showToast,
      onTriggerEndDay: beginEndOfDayFlow,
      onTriggerEnding: triggerEndingSequence
    });
  }
}

// --- INPUT LISTENERS ---
window.addEventListener('keydown', (e) => {
  const s = gameState.data;
  if (s.mode === 'nightmare' && nightmareRunner) {
    nightmareRunner.handleKey(e.code, true);
    return;
  }
  keysDown.add(e.code);

  if (e.code === 'Tab' && s.started && s.mode === 'overworld') {
    e.preventDefault();
    if (s.activeModal === 'handbook') {
      document.getElementById('hb-close')?.click();
    } else if (!s.activeModal) {
      showHandbookModal('quests');
    }
  }

  if (e.code === 'Escape' && s.activeModal && s.activeModal !== 'intro' && s.activeModal !== 'roulette' && s.activeModal !== 'ending') {
    document.getElementById('dlg-close')?.click();
    document.getElementById('os-close')?.click();
    document.getElementById('hb-close')?.click();
    document.getElementById('bc-close')?.click();
  }

  if ((e.code === 'KeyE' || e.code === 'Space') && s.started && s.mode === 'overworld' && !s.activeModal) {
    e.preventDefault();
    attemptInteract();
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  if (nightmareRunner) nightmareRunner.handleKey(e.code, false);
});

canvas.addEventListener('wheel', (e) => {
  const s = gameState.data;
  if (!s.started || s.mode !== 'overworld' || s.activeModal) return;
  e.preventDefault();
  renderer.adjustZoom(e.deltaY < 0 ? 0.14 : -0.14);
}, { passive: false });

canvas.addEventListener('pointerdown', (e) => {
  const s = gameState.data;
  audio.init();
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    s.player.targetX = null;
    s.player.targetY = null;
    pendingInteractTarget = null;
    return;
  }

  if (s.mode === 'nightmare' && nightmareRunner) {
    isNightmareDragging = true;
    nightmareRunner.handleClick(e.clientX, e.clientY);
    return;
  }
  if (!s.started || s.mode !== 'overworld' || s.activeModal) return;

  const worldPt = renderer.screenToWorld(e.clientX, e.clientY);
  const tapped = findTappedTarget(worldPt.x, worldPt.y);
  if (tapped) {
    if (isWithinInteractRange(tapped, s.player.x, s.player.y)) {
      s.player.targetX = null;
      s.player.targetY = null;
      pendingInteractTarget = null;
      interactTarget(tapped);
      return;
    }
    pendingInteractTarget = tapped;
    if (tapped.type === 'npc') {
      s.player.targetX = tapped.ref.x;
      s.player.targetY = tapped.ref.y;
    } else {
      s.player.targetX = (tapped.ref.x + tapped.ref.w / 2) * T;
      s.player.targetY = (tapped.ref.y + tapped.ref.h / 2) * T;
    }
  } else {
    pendingInteractTarget = null;
    s.player.targetX = worldPt.x;
    s.player.targetY = worldPt.y;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  const s = gameState.data;
  if (activePointers.size === 2 && s.started && s.mode === 'overworld' && !s.activeModal) {
    const pts = [...activePointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (lastPinchDist !== null) {
      renderer.adjustZoom((dist - lastPinchDist) * 0.006);
    }
    lastPinchDist = dist;
    return;
  }
  if (isNightmareDragging && s.mode === 'nightmare' && nightmareRunner) {
    nightmareRunner.handleClick(e.clientX, e.clientY);
  }
});

function releaseCanvasPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = null;
  if (activePointers.size === 0) isNightmareDragging = false;
}
canvas.addEventListener('pointerup', releaseCanvasPointer);
canvas.addEventListener('pointercancel', releaseCanvasPointer);

// --- VIRTUAL THUMBSTICK ---
function updateJoystickFromEvent(e) {
  const base = touchJoystickEl?.querySelector('.joystick-base');
  if (!base) return;
  const rect = base.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;
  let ox = e.clientX - cx;
  let oy = e.clientY - cy;
  const dist = Math.hypot(ox, oy);
  if (dist > maxR) {
    ox = (ox / dist) * maxR;
    oy = (oy / dist) * maxR;
  }
  joystick.dx = dist > 6 ? ox / maxR : 0;
  joystick.dy = dist > 6 ? oy / maxR : 0;
  if (joystickKnobEl) {
    joystickKnobEl.style.transform = `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px))`;
  }
  if (nightmareRunner) {
    nightmareRunner.setJoystick(joystick.dx, joystick.dy);
  }
}

function resetJoystick() {
  joystick.active = false;
  joystick.pointerId = null;
  joystick.dx = 0;
  joystick.dy = 0;
  if (joystickKnobEl) {
    joystickKnobEl.style.transform = 'translate(-50%, -50%)';
  }
  if (nightmareRunner) {
    nightmareRunner.setJoystick(0, 0);
  }
}

if (touchJoystickEl) {
  touchJoystickEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio.init();
    touchJoystickEl.setPointerCapture(e.pointerId);
    joystick.active = true;
    joystick.pointerId = e.pointerId;
    gameState.data.player.targetX = null;
    gameState.data.player.targetY = null;
    pendingInteractTarget = null;
    updateJoystickFromEvent(e);
  });
  touchJoystickEl.addEventListener('pointermove', (e) => {
    if (!joystick.active || e.pointerId !== joystick.pointerId) return;
    e.preventDefault();
    updateJoystickFromEvent(e);
  });
  touchJoystickEl.addEventListener('pointerup', (e) => {
    if (e.pointerId === joystick.pointerId) resetJoystick();
  });
  touchJoystickEl.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joystick.pointerId) resetJoystick();
  });
}

if (btnInteractEl) {
  btnInteractEl.onclick = () => {
    audio.init();
    attemptInteract();
  };
}

document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
  renderer.adjustZoom(0.22);
});
document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
  renderer.adjustZoom(-0.22);
});

document.getElementById('btn-handbook').onclick = () => {
  if (!gameState.data.activeModal) showHandbookModal('quests');
};
document.getElementById('btn-use-item').onclick = () => {
  if (!gameState.data.activeModal) showBriefcaseModal(npcManager);
};
document.getElementById('btn-end-day').onclick = () => {
  if (!gameState.data.activeModal) beginEndOfDayFlow();
};
document.getElementById('btn-mute').onclick = () => {
  audio.init();
  audio.toggleMute();
  updateHUD(renderer.getRoomName(gameState.data));
};

// --- MAIN LOOP ---
let lastTime = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const s = gameState.data;

  if (s.mode === 'nightmare' && nightmareRunner) {
    if (touchJoystickEl) touchJoystickEl.classList.toggle('hidden', !!s.activeModal);
    if (btnInteractEl) btnInteractEl.classList.add('hidden');
    if (mobileZoomEl) mobileZoomEl.classList.add('hidden');
    if (!s.activeModal) {
      nightmareRunner.update(dt);
    }
    nightmareRunner.render();
    requestAnimationFrame(tick);
    return;
  }

  if (s.started && s.mode === 'overworld') {
    if (!s.activeModal) {
      // Player movement
      let dx = 0;
      let dy = 0;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) dy -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) dy += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) dx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) dx += 1;
      if (dx === 0 && dy === 0 && joystick.active) {
        dx = joystick.dx;
        dy = joystick.dy;
      }

      const buffMove = s.morningBuff && GAME_CONFIG.MORNING_BUFFS[s.morningBuff]
        ? GAME_CONFIG.MORNING_BUFFS[s.morningBuff].moveBonus
        : 0;
      const traitMove = s.traitId === 'coffee_addict' ? 0.12 : 0;
      const speed = 195 * (1 + buffMove + traitMove);

      let moved = false;
      let usingTargetWalk = false;
      if (dx !== 0 || dy !== 0) {
        s.player.targetX = null;
        s.player.targetY = null;
        pendingInteractTarget = null;
        const len = Math.hypot(dx, dy);
        const norm = len > 1 ? 1 / len : 1;
        s.player.facingX = dx / len;
        s.player.facingY = dy / len;
        dx = dx * norm * speed * dt;
        dy = dy * norm * speed * dt;
        moved = true;
      } else if (s.player.targetX !== null && s.player.targetY !== null) {
        if (pendingInteractTarget && pendingInteractTarget.type === 'npc') {
          s.player.targetX = pendingInteractTarget.ref.x;
          s.player.targetY = pendingInteractTarget.ref.y;
        }
        const tx = s.player.targetX - s.player.x;
        const ty = s.player.targetY - s.player.y;
        const dist = Math.hypot(tx, ty);
        if (dist > 8) {
          s.player.facingX = tx / dist;
          s.player.facingY = ty / dist;
          dx = s.player.facingX * speed * dt;
          dy = s.player.facingY * speed * dt;
          moved = true;
          usingTargetWalk = true;
        } else {
          s.player.targetX = null;
          s.player.targetY = null;
        }
      }

      if (moved) {
        let advanced = false;
        if (isWalkablePixel(s.player.x + dx, s.player.y)) {
          s.player.x += dx;
          advanced = true;
        }
        if (isWalkablePixel(s.player.x, s.player.y + dy)) {
          s.player.y += dy;
          advanced = true;
        }
        if (advanced) {
          s.player.walkPhase += dt * 11;
          stepAudioCooldown -= dt;
          if (stepAudioCooldown <= 0) {
            audio.playSfx('step');
            stepAudioCooldown = 0.28;
          }
        } else if (usingTargetWalk) {
          s.player.targetX = null;
          s.player.targetY = null;
          if (pendingInteractTarget && isWithinInteractRange(pendingInteractTarget, s.player.x, s.player.y)) {
            const target = pendingInteractTarget;
            pendingInteractTarget = null;
            interactTarget(target);
          } else {
            pendingInteractTarget = null;
          }
        }
      }

      if (pendingInteractTarget && isWithinInteractRange(pendingInteractTarget, s.player.x, s.player.y)) {
        const target = pendingInteractTarget;
        pendingInteractTarget = null;
        s.player.targetX = null;
        s.player.targetY = null;
        interactTarget(target);
      }

      // Advance work clock
      const minsPerSec = (GAME_CONFIG.WORKDAY_END_MIN - GAME_CONFIG.WORKDAY_START_MIN) / GAME_CONFIG.DAY_DURATION_SEC;
      s.timeMinutes += minsPerSec * dt;

      // Passive gentle stat drift
      s.stats.bandwidth = Math.max(0, s.stats.bandwidth - 0.35 * dt);
      s.stats.comfort = Math.max(0, s.stats.comfort - 0.25 * dt);
      if (s.stats.comfort < 20) {
        s.stats.stress = Math.min(100, s.stats.stress + 0.55 * dt);
      }

      // Trigger random mid-day corporate event around 1:30 PM
      if (s.timeMinutes >= 13.5 * 60 && s.flags.randomEventDay !== s.day) {
        triggerRandomCorporateEvent(showToast);
      }

      // Donut drop timer
      if (s.donutDrop) {
        s.donutDrop.timer -= dt;
        if (s.donutDrop.timer <= 0) s.donutDrop = null;
      }

      // NPC updates
      npcManager.update(dt, s, () => audio.playSfx('bubble'));

      // End of 5:00 PM shift
      if (s.timeMinutes >= GAME_CONFIG.WORKDAY_END_MIN) {
        beginEndOfDayFlow();
      }
    }

    // Floating texts
    for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
      s.floatingTexts[i].y -= 24 * dt;
      s.floatingTexts[i].life -= dt;
      if (s.floatingTexts[i].life <= 0) s.floatingTexts.splice(i, 1);
    }

    const nearNPC = npcManager.findNearestNPC(s.player.x, s.player.y, 66);
    const nearProp = findNearestInteractable(s.player.x, s.player.y, 74);
    const highlightTarget = nearNPC && (!nearProp || Math.hypot(nearNPC.x - s.player.x, nearNPC.y - s.player.y) < 56)
      ? nearNPC
      : nearProp;

    if (touchJoystickEl) touchJoystickEl.classList.toggle('hidden', !!s.activeModal);
    if (mobileZoomEl) mobileZoomEl.classList.toggle('hidden', !!s.activeModal);
    if (btnInteractEl) {
      const showBtn = !s.activeModal && !!highlightTarget;
      btnInteractEl.classList.toggle('hidden', !showBtn);
      if (showBtn) {
        btnInteractEl.textContent = `👆 ${highlightTarget.label || highlightTarget.name}`;
      }
    }

    renderer.render(dt, s, npcManager, highlightTarget);
    updateHUD(renderer.getRoomName(s));
  } else {
    if (touchJoystickEl) touchJoystickEl.classList.add('hidden');
    if (mobileZoomEl) mobileZoomEl.classList.add('hidden');
    if (btnInteractEl) btnInteractEl.classList.add('hidden');
    // Render serene background canvas behind intro/ending
    npcManager.syncWithRoster(s.roster);
    renderer.render(dt, s, npcManager, null);
  }

  requestAnimationFrame(tick);
}

applyUiTheme();
initTactileUI();
initUiDebug();
launchIntro();
requestAnimationFrame(tick);
