import * as THREE from 'three';
import { SceneManager } from './engine/SceneManager.js?v=4';
import { SoundEngine } from './audio/SoundEngine.js';
import { GameEngine } from './game/GameEngine.js';
import { UIManager } from './ui/UIManager.js';

const SAVE_KEY = 'flyborg_resonant_save_v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    highestUnlocked: 1,
    ranks: {},
    unlockedUpgrades: ['wings'],
    equippedUpgrades: ['wings'],
    allAccess: false,
    handedness: 'right',
  };
}

function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage errors
  }
}

const save = loadSave();
const canvas = document.getElementById('webgl-canvas');
const sceneMgr = new SceneManager(canvas);
const sound = new SoundEngine();

let currentSectorId = 1;
let engine = null;

const ui = new UIManager(sceneMgr, sound, {
  getSave: () => save,
  onContinueCampaign: () => {
    const startId = Math.min(100, save.highestUnlocked || 1);
    launchSector(startId);
  },
  onLaunchSector: (id) => launchSector(id),
  onStartClassic: () => {
    ui.showScreen('game');
    engine.setUpgrades(save.equippedUpgrades);
    engine.startClassic();
  },
  onNextSector: () => {
    const next = currentSectorId + 1;
    if (next <= 100) launchSector(next);
    else ui.openNexus();
  },
  onRestart: () => {
    ui.showScreen('game');
    engine.restartCurrent();
  },
  onTogglePause: () => {
    if (!engine.running) return;
    engine.paused = !engine.paused;
    if (engine.paused) ui.showScreen('pause');
    else ui.showScreen('game');
  },
  onReturnTitle: () => {
    sound.stopMusic();
    engine.startTitleShowcase();
    ui.showScreen('title');
  },
  onOpenNexus: () => {
    sound.stopMusic();
    engine.startTitleShowcase();
    ui.openNexus();
  },
  onSelectPower: (idx) => engine?.setPower(idx),
  onTouchMode: (enabled) => {
    engine?.setTouchMode(enabled);
  },
  onHandednessChange: (side) => {
    save.handedness = side;
    persistSave(save);
  },
  onTouchMove: (x, z) => engine?.setTouchMove(x, z),
  onTouchAim: (x, y, active, firing) => engine?.setTouchAim(x, y, active, firing),
  onJump: () => engine?.jump(),
  onDash: () => engine?.dash(),
  onTongue: () => engine?.useTongue(),
  onTimeShift: () => engine?.toggleTimeEra(),
  onToggleAllAccess: (checked) => {
    save.allAccess = checked;
    persistSave(save);
  },
  onToggleUpgrade: (id) => {
    const idx = save.equippedUpgrades.indexOf(id);
    if (idx === -1) save.equippedUpgrades.push(id);
    else save.equippedUpgrades.splice(idx, 1);
    persistSave(save);
    engine.setUpgrades(save.equippedUpgrades);
  },
});

engine = new GameEngine(sceneMgr, sound, {
  onHud: (data) => ui.updateHud(data),
  onPopup: (pos, text, color) => ui.spawnPopup(pos, text, color),
  onToast: (msg) => ui.showToast(msg),
  onDialogue: (dlg, onDone) => ui.showDialogue(dlg, onDone),
  onMinigame: (sector, onDone) => ui.showMinigame(sector, onDone),
  onUpgradeFound: (id) => {
    if (!save.unlockedUpgrades.includes(id)) save.unlockedUpgrades.push(id);
    if (!save.equippedUpgrades.includes(id)) save.equippedUpgrades.push(id);
    persistSave(save);
  },
  onDraft: (choices, onPick) => ui.showDraft(choices, onPick),
  onEnding: () => {
    save.highestUnlocked = 100;
    save.ranks[100] = 'S';
    persistSave(save);
    ui.showEnding();
  },
  onClear: ({ sector, elapsed, deaths, biomass, upgradeDrop }) => {
    const rank = ui.showClear({ sector, elapsed, deaths, biomass, upgradeDrop });
    if (sector.id >= (save.highestUnlocked || 1) && sector.id < 100) {
      save.highestUnlocked = sector.id + 1;
    }
    const prevRank = save.ranks[sector.id];
    const order = { S: 4, A: 3, B: 2, C: 1 };
    if (!prevRank || (order[rank] || 0) > (order[prevRank] || 0)) {
      save.ranks[sector.id] = rank;
    }
    if (upgradeDrop) {
      if (!save.unlockedUpgrades.includes(upgradeDrop)) save.unlockedUpgrades.push(upgradeDrop);
      if (!save.equippedUpgrades.includes(upgradeDrop)) save.equippedUpgrades.push(upgradeDrop);
    }
    persistSave(save);
  },
  onFail: (sector, isClassic) => {
    ui.showToast(isClassic ? 'INTEGRITY LOST — RESTARTING CLASSIC RUN...' : 'INTEGRITY LOST — REBOOTING SECTOR...');
    setTimeout(() => {
      if (isClassic) engine.startClassic();
      else engine.startSector(sector.id);
    }, 950);
  },
});

engine.setTouchMode(ui.touchEnabled);
ui.setHandedness(save.handedness || 'right');

function launchSector(id) {
  currentSectorId = id;
  ui.showScreen('game');
  if (save.allAccess) {
    engine.setUpgrades(save.equippedUpgrades);
  } else {
    engine.setUpgrades(save.equippedUpgrades);
  }
  engine.startSector(id);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && engine.running) {
    engine.paused = !engine.paused;
    if (engine.paused) ui.showScreen('pause');
    else ui.showScreen('game');
  } else if (e.code === 'KeyM') {
    const m = sound.toggleMute();
    const btn = document.getElementById('btn-hud-mute');
    if (btn) btn.innerHTML = `${m ? '🔇' : '🔊'} <span class="btn-label">${m ? 'MUTED' : 'AUDIO'}</span>`;
  } else if (e.code === 'KeyB') {
    const on = sceneMgr.toggleBloom();
    const btn = document.getElementById('btn-hud-fx');
    if (btn) btn.innerHTML = `${on ? '✨' : '⚡'} <span class="btn-label">${on ? 'BLOOM' : 'DIRECT'}</span>`;
  }
});

// Boot title showcase & native refresh-rate loop (uncapped 60/120/144Hz+)
engine.startTitleShowcase();
ui.showScreen('title');

sceneMgr.renderer.info.autoReset = false;
const perfStats = (i) => ({ calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, texs: i.memory.textures, progs: i.programs ? i.programs.length : 0 });
window.__perf = () => perfStats(sceneMgr.renderer.info);
let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;
let workAccum = 0;
function loop(now) {
  // Title/menu/paused screens: cap at ~30 fps to save GPU/battery (gameplay stays uncapped).
  if ((!engine.running || engine.paused) && now - lastTime < 32) {
    requestAnimationFrame(loop);
    return;
  }
  const dt = Math.min((now - lastTime) / 1000, 0.25);
  if (engine.running && !engine.paused && !document.hidden) sceneMgr.updateAdaptiveQuality(dt * 1000, now);
  lastTime = now;

  sceneMgr.renderer.info.reset();
  const t0 = performance.now();
  engine.update(dt);
  const workMs = performance.now() - t0;

  fpsFrames++;
  fpsAccum += dt;
  workAccum += workMs;
  if (fpsAccum >= 0.5) {
    const fps = Math.round(fpsFrames / fpsAccum);
    const avgMs = workAccum / fpsFrames;
    const inf = sceneMgr.renderer.info;
    ui.updateFps(fps, avgMs, perfStats(inf));
    fpsFrames = 0;
    fpsAccum = 0;
    workAccum = 0;
  }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
