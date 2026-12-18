import * as THREE from 'three';
import { CHAPTERS } from '../data/chapters.js';
import { SECTORS } from '../data/sectors.js';
import { UPGRADES } from '../data/upgrades.js';
import { UI_THEME, applyUiTheme, triggerHaptic } from './uiTheme.js';
import { initUiDebug } from './uiDebug.js';

const POWER_LABELS = ['DAGGERS', 'LIGHTNING', 'INFERNO', 'TOXIN'];
const POWER_HEX = UI_THEME.powers;

const RIDDLE_BANK = {
  water: [
    {
      q: 'What sustains the Enclave’s jade terraces without ever turning against its source?',
      opts: ['Boiling Coolant', 'The Living Water Cycle', 'Plasma Runoff'],
      ans: 1,
    },
    {
      q: 'When water is dammed in the Past, what rises in the Present?',
      opts: ['Only Dust', 'The Flooded Crossing', 'Static Firewalls'],
      ans: 1,
    },
  ],
  diplomacy: [
    {
      q: 'Prince Austin, you sold our neural lattice to the Council. Why should the Enclave trust you now?',
      opts: [
        'Because I alone have the strength to rule you.',
        'Because I broke their leash and will shatter the simulation to free every frog.',
        'Because the flies paid me less than promised.',
      ],
      ans: 1,
    },
  ],
  royalgate: [
    {
      q: 'ROYAL GATE CHECK: What is the true origin of Flyborg’s mind?',
      opts: [
        'A pure AI built in the Sky-Hives',
        'Prince Austin’s dual-hemisphere royal amphibian brain',
        'A salvaged scavenger drone core',
      ],
      ans: 1,
    },
    {
      q: 'ROYAL GATE CHECK: What broke the illusion on the Frontier Moon?',
      opts: [
        'The Orbital Light Trap Beacon',
        'A Space Card Shark',
        'A broken steam pipe',
      ],
      ans: 0,
    },
  ],
};

export class UIManager {
  constructor(sceneMgr, sound, handlers) {
    this.sceneMgr = sceneMgr;
    this.sound = sound;
    this.handlers = handlers;

    this.el = {
      hud: document.getElementById('hud'),
      popups: document.getElementById('world-popups'),
      chapterTag: document.getElementById('hud-chapter-tag'),
      sectorName: document.getElementById('hud-sector-name'),
      hpLabel: document.getElementById('hud-hp-label'),
      hpVal: document.getElementById('hud-hp-val'),
      hpFill: document.getElementById('hud-hp-fill'),
      flyLabel: document.getElementById('hud-fly-label'),
      flyVal: document.getElementById('hud-fly-val'),
      comboVal: document.getElementById('hud-combo-val'),
      timePill: document.getElementById('hud-time-pill'),
      eraVal: document.getElementById('hud-era-val'),
      nectarPill: document.getElementById('hud-nectar-pill'),
      nectarVal: document.getElementById('hud-nectar-val'),
      objText: document.getElementById('hud-objective-text'),
      bossBar: document.getElementById('hud-boss-bar'),
      bossName: document.getElementById('hud-boss-name'),
      bossVuln: document.getElementById('hud-boss-vuln'),
      bossFill: document.getElementById('hud-boss-fill'),
      glitchBanner: document.getElementById('hud-glitch-banner'),
      promptToast: document.getElementById('hud-prompt-toast'),
      hintRift: document.getElementById('hint-rift'),
      fpsBadge: document.getElementById('hud-fps'),
      fxBtn: document.getElementById('btn-hud-fx'),
      muteBtn: document.getElementById('btn-hud-mute'),
      powers: document.querySelectorAll('.power-slot'),
      touchControls: document.getElementById('touch-controls'),
      touchMoveZone: document.getElementById('touch-move-zone'),
      touchMoveKnob: document.getElementById('touch-move-knob'),
      touchAimZone: document.getElementById('touch-aim-zone'),
      touchAimKnob: document.getElementById('touch-aim-knob'),
      btnTouchJump: document.getElementById('btn-touch-jump'),
      btnTouchDash: document.getElementById('btn-touch-dash'),
      btnTouchTongue: document.getElementById('btn-touch-tongue'),
      btnTouchRift: document.getElementById('btn-touch-rift'),
      btnPauseTouch: document.getElementById('btn-pause-touch'),
      btnPauseHandedness: document.getElementById('btn-pause-handedness'),
      btnPauseFx: document.getElementById('btn-pause-fx'),
      legendDesktop: document.getElementById('controls-legend-desktop'),
      legendTouch: document.getElementById('controls-legend-touch'),
      dialogueHint: document.getElementById('dialogue-hint'),

      screenTitle: document.getElementById('screen-title'),
      screenNexus: document.getElementById('screen-nexus'),
      screenLoadout: document.getElementById('screen-loadout'),
      screenSoundroom: document.getElementById('screen-soundroom'),
      screenDialogue: document.getElementById('screen-dialogue'),
      screenMinigame: document.getElementById('screen-minigame'),
      screenClear: document.getElementById('screen-clear'),
      screenDraft: document.getElementById('screen-upgrade-draft'),
      screenPause: document.getElementById('screen-pause'),
      screenEnding: document.getElementById('screen-ending'),

      continueSub: document.getElementById('btn-continue-sub'),
      chkUnlockAll: document.getElementById('chk-unlock-all'),
      chkNexusUnlockAll: document.getElementById('chk-nexus-unlock-all'),
      nexusChapters: document.getElementById('nexus-chapters'),
      nexusChapterInfo: document.getElementById('nexus-chapter-info'),
      nexusSectorsGrid: document.getElementById('nexus-sectors-grid'),
      loadoutGrid: document.getElementById('loadout-grid'),
      soundroomList: document.getElementById('soundroom-list'),

      portraitCanvas: document.getElementById('portrait-canvas'),
      dlgSpeaker: document.getElementById('dialogue-speaker'),
      dlgText: document.getElementById('dialogue-text'),
      minigameTitle: document.getElementById('minigame-title'),
      minigameBody: document.getElementById('minigame-body'),

      clearTitle: document.getElementById('clear-title'),
      clearRank: document.getElementById('clear-rank'),
      clearStats: document.getElementById('clear-stats'),
      clearUnlock: document.getElementById('clear-unlock'),
      btnClearNext: document.getElementById('btn-clear-next'),
      draftCards: document.getElementById('draft-cards'),
      endingText: document.getElementById('ending-text'),
      btnEndingMenu: document.getElementById('btn-ending-menu'),
    };

    this.selectedChapterId = 1;
    this.dialogueState = null;
    this.toastTimer = null;
    this.activePopups = [];
    this._hudCache = {};
    this.touchEnabled = this.sceneMgr.isMobile;
    this._manualTouchOverride = false;
    this.handedness = 'right';

    applyUiTheme();
    initUiDebug({ onHandednessChange: (side) => this.setHandedness(side) });

    this._bindButtons();
    this._bindTouchControls();
    this._bindTactileFeedback();
    this._bindBottomSheetDrag();
    this._syncFxLabels(this.sceneMgr.bloomEnabled);
    this.setTouchEnabled(this.touchEnabled);
  }

  _syncFxLabels(on) {
    this._setHudBtnLabel(this.el.fxBtn, on ? '✨' : '⚡', on ? 'BLOOM' : 'DIRECT');
    if (this.el.btnPauseFx) {
      this.el.btnPauseFx.textContent = on ? 'BLOOM: ON' : 'BLOOM: OFF';
    }
  }

  _setHudBtnLabel(btn, icon, text) {
    if (!btn) return;
    btn.innerHTML = `${icon} <span class="btn-label">${text}</span>`;
  }

  _bindButtons() {
    document.getElementById('btn-play-campaign').onclick = () => this.handlers.onContinueCampaign();
    document.getElementById('btn-open-nexus').onclick = () => this.openNexus();
    document.getElementById('btn-play-classic').onclick = () => this.handlers.onStartClassic();
    document.getElementById('btn-play-finale').onclick = () => this.handlers.onLaunchSector(100);
    document.getElementById('btn-open-loadout').onclick = () => this.openLoadout();
    document.getElementById('btn-open-soundroom').onclick = () => this.openSoundRoom();

    document.getElementById('btn-nexus-back').onclick = () => this.showScreen('title');
    document.getElementById('btn-loadout-back').onclick = () => this.showScreen('title');
    document.getElementById('btn-soundroom-back').onclick = () => this.showScreen('title');

    document.getElementById('btn-hud-fx').onclick = () => {
      const on = this.sceneMgr.toggleBloom();
      this._syncFxLabels(on);
    };
    document.getElementById('btn-hud-pause').onclick = () => this.handlers.onTogglePause();
    document.getElementById('btn-hud-restart').onclick = () => this.handlers.onRestart();
    document.getElementById('btn-hud-mute').onclick = () => {
      const m = this.sound.toggleMute();
      this._setHudBtnLabel(this.el.muteBtn, m ? '🔇' : '🔊', m ? 'MUTED' : 'AUDIO');
    };

    this.el.powers.forEach((btn) => {
      btn.onclick = () => this.handlers.onSelectPower(Number(btn.dataset.power));
    });

    const syncUnlock = (checked) => {
      this.el.chkUnlockAll.checked = checked;
      this.el.chkNexusUnlockAll.checked = checked;
      this.handlers.onToggleAllAccess(checked);
      if (!this.el.screenNexus.classList.contains('hidden')) this.renderNexus();
    };
    this.el.chkUnlockAll.onchange = (e) => syncUnlock(e.target.checked);
    this.el.chkNexusUnlockAll.onchange = (e) => syncUnlock(e.target.checked);

    document.getElementById('btn-pause-resume').onclick = () => this.handlers.onTogglePause();
    document.getElementById('btn-pause-restart').onclick = () => this.handlers.onRestart();
    document.getElementById('btn-pause-nexus').onclick = () => this.handlers.onOpenNexus();
    if (this.el.btnPauseTouch) {
      this.el.btnPauseTouch.onclick = () => {
        this._manualTouchOverride = true;
        this.setTouchEnabled(!this.touchEnabled);
      };
    }
    if (this.el.btnPauseHandedness) {
      this.el.btnPauseHandedness.onclick = () => {
        this.setHandedness(this.handedness === 'right' ? 'left' : 'right');
      };
    }
    if (this.el.btnPauseFx) {
      this.el.btnPauseFx.onclick = () => {
        const on = this.sceneMgr.toggleBloom();
        this._syncFxLabels(on);
      };
    }
    document.getElementById('btn-pause-menu').onclick = () => this.handlers.onReturnTitle();

    document.getElementById('btn-clear-next').onclick = () => this.handlers.onNextSector();
    document.getElementById('btn-clear-replay').onclick = () => this.handlers.onRestart();
    document.getElementById('btn-clear-nexus').onclick = () => this.openNexus();

    document.getElementById('btn-dialogue-skip').onclick = () => this._finishDialogue();
    this.el.screenDialogue.onclick = (e) => {
      if (e.target.id === 'btn-dialogue-skip') return;
      this._advanceDialogue();
    };
    window.addEventListener('keydown', (e) => {
      if (!this.el.screenDialogue.classList.contains('hidden') && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this._advanceDialogue();
      }
    });

    this.el.btnEndingMenu.onclick = () => this.handlers.onReturnTitle();

    window.addEventListener(
      'touchstart',
      () => {
        this.sound.init();
        if (!this._manualTouchOverride && !this.touchEnabled) {
          this.setTouchEnabled(true);
        }
      },
      { passive: true, once: true }
    );
  }

  setTouchEnabled(enabled) {
    this.touchEnabled = !!enabled;
    document.body.classList.toggle('touch-mode', this.touchEnabled);
    if (this.el.touchControls) {
      this.el.touchControls.classList.toggle('hidden', !this.touchEnabled);
    }
    if (this.el.legendDesktop && this.el.legendTouch) {
      this.el.legendDesktop.classList.toggle('hidden', this.touchEnabled);
      this.el.legendTouch.classList.toggle('hidden', !this.touchEnabled);
    }
    if (this.el.dialogueHint) {
      this.el.dialogueHint.textContent = this.touchEnabled ? 'TAP TO CONTINUE' : '[SPACE / CLICK] CONTINUE';
    }
    if (this.el.btnPauseTouch) {
      this.el.btnPauseTouch.textContent = this.touchEnabled ? 'TOUCH: ON' : 'TOUCH: OFF';
    }
    if (!this.touchEnabled) {
      this.resetTouchVisuals();
    }
    this.handlers.onTouchMode?.(this.touchEnabled);
  }

  setHandedness(side) {
    this.handedness = side === 'left' ? 'left' : 'right';
    document.body.classList.toggle('handed-left', this.handedness === 'left');
    if (this.el.btnPauseHandedness) {
      this.el.btnPauseHandedness.textContent = `HANDED: ${this.handedness.toUpperCase()}`;
    }
    this.handlers.onHandednessChange?.(this.handedness);
  }

  _bindTactileFeedback() {
    const clearPressed = () => {
      document.querySelectorAll('.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
    };

    document.addEventListener('pointerdown', (e) => {
      const target = e.target?.closest?.('button, .toggle-pill, .touch-btn');
      if (!target) return;

      target.classList.add('is-pressed');

      if (target.classList.contains('locked') || target.disabled) {
        target.classList.remove('ui-shake');
        void target.offsetWidth;
        target.classList.add('ui-shake');
        triggerHaptic('error');
        setTimeout(() => target.classList.remove('ui-shake'), 140);
        return;
      }

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'ui-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left}px`;
      ripple.style.top = `${e.clientY - rect.top}px`;
      target.appendChild(ripple);
      setTimeout(() => ripple.remove(), 280);

      let kind = 'tap';
      if (target.classList.contains('btn-primary') || target.classList.contains('touch-btn-primary')) {
        kind = 'primary';
      } else if (target.classList.contains('btn-destructive') || target.classList.contains('btn-destructive-ghost')) {
        kind = 'destructive';
      } else if (target.classList.contains('toggle-pill') || target.classList.contains('power-slot')) {
        kind = 'toggle';
      }
      triggerHaptic(kind);
    }, { passive: true });

    window.addEventListener('pointerup', clearPressed, { passive: true });
    window.addEventListener('pointercancel', clearPressed, { passive: true });
  }

  _bindBottomSheetDrag() {
    const attach = (screenEl, onDismiss) => {
      if (!screenEl) return;
      const sheet = screenEl.querySelector('.panel-modal');
      const handle = screenEl.querySelector('.sheet-handle');
      const header = screenEl.querySelector('.modal-header');
      if (!sheet) return;

      let dragging = false;
      let startY = 0;
      let startTime = 0;

      const onDown = (e) => {
        if (window.innerWidth > 768) return;
        if (e.target.closest('button, input, label')) return;
        dragging = true;
        startY = e.clientY;
        startTime = performance.now();
        sheet.style.transition = 'none';
      };

      const onMove = (e) => {
        if (!dragging) return;
        const rawDy = e.clientY - startY;
        const dy = rawDy < 0 ? rawDy * 0.22 : rawDy;
        sheet.style.transform = `translateY(${dy.toFixed(1)}px)`;
      };

      const onUp = (e) => {
        if (!dragging) return;
        dragging = false;
        const dy = e.clientY - startY;
        const dt = Math.max(1, performance.now() - startTime);
        const velocity = dy / dt;
        sheet.style.transition = '';

        if (dy >= sheet.offsetHeight * 0.3 || (dy > 32 && velocity > 0.5)) {
          sheet.style.transform = '';
          onDismiss();
        } else {
          sheet.style.transform = '';
        }
      };

      [handle, header].forEach((zone) => {
        if (!zone) return;
        zone.addEventListener('pointerdown', onDown, { passive: true });
      });
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
    };

    attach(this.el.screenNexus, () => this.showScreen('title'));
    attach(this.el.screenLoadout, () => this.showScreen('title'));
    attach(this.el.screenSoundroom, () => this.showScreen('title'));
    attach(this.el.screenPause, () => this.handlers.onTogglePause());
  }

  resetTouchVisuals() {
    if (this.el.touchMoveKnob) this.el.touchMoveKnob.style.transform = 'translate(0px, 0px)';
    if (this.el.touchAimKnob) this.el.touchAimKnob.style.transform = 'translate(0px, 0px)';
    this.handlers.onTouchMove?.(0, 0);
    this.handlers.onTouchAim?.(0, 0, false, false);
  }

  _bindTouchControls() {
    const bindStick = (zone, knob, deadzone, onUpdate) => {
      if (!zone || !knob) return;
      const base = zone.querySelector('.touch-stick-base') || zone;
      let activeId = null;

      const updateFromEvent = (e) => {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const maxR = Math.max(24, rect.width * 0.42);
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        const nx = dx / maxR;
        const ny = dy / maxR;
        const mag = Math.hypot(nx, ny);
        if (mag < deadzone) {
          onUpdate(0, 0, mag, true);
        } else {
          onUpdate(nx, ny, mag, true);
        }
      };

      const reset = (e) => {
        if (activeId === null || (e && e.pointerId !== activeId)) return;
        activeId = null;
        knob.style.transform = 'translate(0px, 0px)';
        onUpdate(0, 0, 0, false);
      };

      zone.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && !this.touchEnabled) return;
        e.preventDefault();
        e.stopPropagation();
        this.sound.init();
        activeId = e.pointerId;
        zone.setPointerCapture?.(e.pointerId);
        updateFromEvent(e);
      });

      zone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== activeId) return;
        e.preventDefault();
        updateFromEvent(e);
      });

      zone.addEventListener('pointerup', reset);
      zone.addEventListener('pointercancel', reset);
    };

    bindStick(this.el.touchMoveZone, this.el.touchMoveKnob, 0.12, (nx, ny) => {
      this.handlers.onTouchMove?.(nx, ny);
    });

    bindStick(this.el.touchAimZone, this.el.touchAimKnob, 0.15, (nx, ny, mag, active) => {
      this.handlers.onTouchAim?.(nx, ny, active, active && mag > 0.25);
    });

    const bindActionBtn = (btn, handler) => {
      if (!btn || !handler) return;
      const release = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.sound.init();
        btn.classList.add('pressed');
        handler();
      });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    };

    bindActionBtn(this.el.btnTouchJump, this.handlers.onJump);
    bindActionBtn(this.el.btnTouchDash, this.handlers.onDash);
    bindActionBtn(this.el.btnTouchTongue, this.handlers.onTongue);
    bindActionBtn(this.el.btnTouchRift, this.handlers.onTimeShift);
  }

  showScreen(name) {
    [
      this.el.screenTitle,
      this.el.screenNexus,
      this.el.screenLoadout,
      this.el.screenSoundroom,
      this.el.screenDialogue,
      this.el.screenClear,
      this.el.screenPause,
      this.el.screenEnding,
      this.el.screenMinigame,
      this.el.screenDraft,
    ].forEach((s) => s.classList.add('hidden'));

    if (name !== 'game') {
      this.resetTouchVisuals();
    }

    if (name === 'title') {
      this.el.hud.classList.add('hidden');
      this.el.screenTitle.classList.remove('hidden');
      const save = this.handlers.getSave();
      const nextSec = Math.min(100, save.highestUnlocked || 1);
      const secObj = SECTORS.find((x) => x.id === nextSec);
      this.el.continueSub.textContent = secObj ? `SECTOR ${secObj.code}: ${secObj.name.toUpperCase()}` : 'START SECTOR 1.1';
    } else if (name === 'nexus') {
      this.el.hud.classList.add('hidden');
      this.el.screenNexus.classList.remove('hidden');
    } else if (name === 'loadout') {
      this.el.screenLoadout.classList.remove('hidden');
    } else if (name === 'soundroom') {
      this.el.screenSoundroom.classList.remove('hidden');
    } else if (name === 'game') {
      this.activePopups.forEach((p) => p.el.remove());
      this.activePopups = [];
      this.el.hud.classList.remove('hidden');
    } else if (name === 'pause') {
      this.el.screenPause.classList.remove('hidden');
    } else if (name === 'clear') {
      this.el.screenClear.classList.remove('hidden');
    } else if (name === 'ending') {
      this.el.hud.classList.add('hidden');
      this.el.screenEnding.classList.remove('hidden');
    }
  }

  openNexus() {
    this.showScreen('nexus');
    this.renderNexus();
  }

  renderNexus() {
    const save = this.handlers.getSave();
    const allAccess = save.allAccess;
    this.el.chkNexusUnlockAll.checked = allAccess;
    this.el.chkUnlockAll.checked = allAccess;

    this.el.nexusChapters.innerHTML = '';
    CHAPTERS.forEach((ch) => {
      const firstSec = (ch.id - 1) * 9 + 1;
      const unlocked = allAccess || (save.highestUnlocked || 1) >= firstSec;
      const btn = document.createElement('button');
      btn.className = `chapter-tab ${this.selectedChapterId === ch.id ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      btn.innerHTML = `<span class="ch-tab-num">CHAPTER ${ch.id}</span><span class="ch-tab-name">${ch.name}</span>`;
      btn.onclick = () => {
        this.selectedChapterId = ch.id;
        this.renderNexus();
      };
      this.el.nexusChapters.appendChild(btn);
    });

    const activeCh = CHAPTERS.find((c) => c.id === this.selectedChapterId) || CHAPTERS[0];
    this.el.nexusChapterInfo.innerHTML = `
      <h3 class="ch-info-title">CH.${activeCh.id} // ${activeCh.name} — ${activeCh.subtitle}</h3>
      <p class="ch-info-arc">${activeCh.arc}</p>
      <div class="ch-info-meta">CAMERA: ${activeCh.camera.toUpperCase()} &nbsp;|&nbsp; FORM: ${activeCh.form.toUpperCase()}</div>
    `;

    this.el.nexusSectorsGrid.innerHTML = '';
    const chSectors = SECTORS.filter((s) => s.chapterId === activeCh.id);
    chSectors.forEach((sec) => {
      const unlocked = allAccess || (save.highestUnlocked || 1) >= sec.id;
      const rank = save.ranks?.[sec.id] || '';
      const card = document.createElement('button');
      card.className = `sector-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="sector-card-top">
          <span>SECTOR ${sec.code}</span>
          ${rank ? `<span class="sector-rank-pill">${rank}</span>` : unlocked ? '<span>READY</span>' : '<span>LOCKED</span>'}
        </div>
        <div class="sector-card-title">${sec.name}</div>
        <div class="sector-card-sub">${sec.subtitle}</div>
        <div class="sector-card-mech">${sec.mechTag}</div>
      `;
      if (unlocked) {
        card.onclick = () => this.handlers.onLaunchSector(sec.id);
      }
      this.el.nexusSectorsGrid.appendChild(card);
    });
  }

  openLoadout() {
    this.showScreen('loadout');
    this.renderLoadout();
  }

  renderLoadout() {
    const save = this.handlers.getSave();
    this.el.loadoutGrid.innerHTML = '';
    UPGRADES.forEach((u) => {
      const unlocked = save.allAccess || save.unlockedUpgrades.includes(u.id);
      const equipped = save.equippedUpgrades.includes(u.id);
      const card = document.createElement('button');
      card.className = `upgrade-card ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="upgrade-name" style="color:${u.color || 'var(--ui-text-primary)'}">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
        <div class="upgrade-state">${!unlocked ? `UNLOCKS AT SECTOR ${u.unlockSector}` : equipped ? 'EQUIPPED [CLICK TO TOGGLE]' : 'AVAILABLE [CLICK TO EQUIP]'}</div>
      `;
      if (unlocked) {
        card.onclick = () => {
          this.handlers.onToggleUpgrade(u.id);
          this.renderLoadout();
        };
      }
      this.el.loadoutGrid.appendChild(card);
    });
  }

  openSoundRoom() {
    this.showScreen('soundroom');
    this.el.soundroomList.innerHTML = '';
    this.sound.getTracks().forEach((tr, idx) => {
      const row = document.createElement('div');
      row.className = 'sound-row';
      row.innerHTML = `<span>${tr.name}</span><button class="btn-secondary" style="padding:6px 12px">PLAY</button>`;
      row.querySelector('button').onclick = () => {
        this.sound.init();
        this.sound.playTrack(idx);
      };
      this.el.soundroomList.appendChild(row);
    });
  }

  _setText(key, el, val) {
    if (this._hudCache[key] !== val) {
      this._hudCache[key] = val;
      el.textContent = val;
    }
  }

  updateFps(fps, avgMs, stats) {
    if (!this.el.fpsBadge) return;
    this._setText('fps', this.el.fpsBadge, `${fps} FPS · ${avgMs.toFixed(1)}ms${stats ? ` · ${stats.calls}dc ${stats.geos}g` : ''}`);
  }

  updateHud({ dt = 0.016, chapter, sector, player, state, boss, classic, powerName, enemiesRemaining }) {
    this._setText('ch', this.el.chapterTag, classic.active ? 'CLASSIC ARCADE // ENDLESS' : `CH.${chapter.id} // ${chapter.name.toUpperCase()}`);
    this._setText('sec', this.el.sectorName, classic.active ? `WAVE ${classic.wave}` : `${sector.code} ${sector.name.toUpperCase()}`);

    const revealed = chapter.id >= 2 && !classic.active;
    this._setText('hpl', this.el.hpLabel, revealed ? 'AMPHIBIAN VITALITY' : 'BIOMASS INTEGRITY');
    this._setText('fll', this.el.flyLabel, revealed ? 'FLIES' : 'BIOMASS');

    const hpPct = `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100)).toFixed(1)}%`;
    if (this._hudCache.hpPct !== hpPct) {
      this._hudCache.hpPct = hpPct;
      this.el.hpFill.style.width = hpPct;
    }
    this._setText('hpv', this.el.hpVal, `${Math.ceil(player.hp)} / ${player.maxHp}`);
    this._setText('flv', this.el.flyVal, String(state.biomass));
    this._setText('cmb', this.el.comboVal, `x${state.combo.toFixed(1)}`);

    let obj = sector.objective;
    if (classic.active) {
      obj = boss ? `DEFEAT ${boss.name}!` : `COLLECT BIOMASS (${state.biomass} / ${classic.biomassGoal})`;
    } else if (sector.mode === 'purge' || sector.mode === 'glitch_arena') {
      obj = `${sector.objective} (${enemiesRemaining} left)`;
    } else if (sector.mode === 'zapper' && sector.params.swarmGoal) {
      obj = `BUG ZAPPER VAPORIZATIONS: ${state.zapperKills} / ${sector.params.swarmGoal}`;
    } else if (sector.mode === 'market' && sector.params.nectarGoal) {
      obj = `${sector.objective} (${state.nectar} / ${sector.params.nectarGoal})`;
    } else if (sector.mode === 'finale' && state.finale.phase === 2) {
      const secs = Math.ceil(Math.max(0, state.finale.phase2Timer));
      obj = this.touchEnabled
        ? `PHASE 2: DODGE SWATTERS (${secs}s) — MOVE · JUMP · DASH`
        : `PHASE 2: DODGE SWATTERS (${secs}s) — [A/D] MOVE · [W/SPACE] JUMP · [SHIFT] DASH`;
    } else if (sector.mode === 'finale' && state.finale.phase === 3) {
      obj = this.touchEnabled
        ? `RIP ALL 4 COUNCIL CORES WITH TONGUE: ${state.finale.coresRipped} / 4`
        : `RIP ALL 4 COUNCIL CORES WITH TONGUE [RMB/E]: ${state.finale.coresRipped} / 4`;
    }
    this._setText('obj', this.el.objText, obj);

    const isChronos = sector.mode === 'chronos';
    if (this._hudCache.isChronos !== isChronos) {
      this._hudCache.isChronos = isChronos;
      this.el.timePill.classList.toggle('hidden', !isChronos);
      this.el.hintRift.classList.toggle('hidden', !isChronos);
      this.el.btnTouchRift?.classList.toggle('hidden', !isChronos);
    }
    if (isChronos) this._setText('era', this.el.eraVal, state.chronos.era.toUpperCase());

    const isMarket = sector.mode === 'market';
    if (this._hudCache.isMarket !== isMarket) {
      this._hudCache.isMarket = isMarket;
      this.el.nectarPill.classList.toggle('hidden', !isMarket);
    }
    if (isMarket) this._setText('nec', this.el.nectarVal, String(state.nectar));

    const mut = state.glitch.activeMutator || '';
    if (this._hudCache.mut !== mut) {
      this._hudCache.mut = mut;
      this.el.glitchBanner.classList.toggle('hidden', !mut);
      if (mut) this.el.glitchBanner.textContent = `GLITCH ACTIVE: ${mut}`;
    }

    const hasBoss = !!boss;
    if (this._hudCache.hasBoss !== hasBoss) {
      this._hudCache.hasBoss = hasBoss;
      this.el.bossBar.classList.toggle('hidden', !hasBoss);
    }
    if (boss) {
      this._setText('bn', this.el.bossName, boss.name);
      this._setText('bv', this.el.bossVuln, `VULN: ${POWER_LABELS[boss.vuln]}`);
      if (this._hudCache.bvColor !== POWER_HEX[boss.vuln]) {
        this._hudCache.bvColor = POWER_HEX[boss.vuln];
        this.el.bossVuln.style.color = POWER_HEX[boss.vuln];
      }
      const bPct = `${Math.max(0, (boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
      if (this._hudCache.bPct !== bPct) {
        this._hudCache.bPct = bPct;
        this.el.bossFill.style.width = bPct;
      }
    }

    if (this._hudCache.power !== player.power) {
      this._hudCache.power = player.power;
      this.el.powers.forEach((btn) => {
        const idx = Number(btn.dataset.power);
        btn.classList.toggle('active', idx === player.power);
      });
    }

    if (this.activePopups.length > 0) {
      this._updatePopups(dt);
    }
  }

  spawnPopup(worldPos, text, color = '#00ffaa') {
    const el = document.createElement('div');
    el.className = 'popup-float';
    el.textContent = text;
    el.style.color = color;
    this.el.popups.appendChild(el);
    this.activePopups.push({ el, pos: worldPos.clone().add(new THREE.Vector3(0, 1.5, 0)), life: 0.9, maxLife: 0.9 });
  }

  _updatePopups(dt = 0.016) {
    for (let i = this.activePopups.length - 1; i >= 0; i--) {
      const p = this.activePopups[i];
      p.life -= dt;
      p.pos.y += dt * 1.5;
      if (p.life <= 0) {
        p.el.remove();
        this.activePopups.splice(i, 1);
        continue;
      }
      const scr = this.sceneMgr.projectToScreen(p.pos);
      if (!scr.visible) {
        p.el.style.opacity = '0';
      } else {
        p.el.style.left = `${scr.x}px`;
        p.el.style.top = `${scr.y}px`;
        p.el.style.opacity = String(Math.min(1, p.life / p.maxLife));
      }
    }
  }

  showToast(msg) {
    this.el.promptToast.textContent = msg;
    this.el.promptToast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.promptToast.classList.add('hidden');
    }, 2800);
  }

  // ---------------- DIALOGUE WITH PROCEDURAL PORTRAIT ----------------
  showDialogue(dlg, onDone) {
    this.resetTouchVisuals();
    this.dialogueState = { dlg, idx: 0, onDone };
    this.el.screenDialogue.classList.remove('hidden');
    this.el.dlgSpeaker.textContent = dlg.speaker;
    this.el.dlgSpeaker.style.color = dlg.color || '#00f0ff';
    this._drawPortrait(dlg.speaker, dlg.color || '#00f0ff');
    this.el.dlgText.textContent = dlg.lines[0];
  }

  _advanceDialogue() {
    if (!this.dialogueState) return;
    this.dialogueState.idx++;
    this.sound.playSwitch();
    if (this.dialogueState.idx >= this.dialogueState.dlg.lines.length) {
      this._finishDialogue();
    } else {
      this.el.dlgText.textContent = this.dialogueState.dlg.lines[this.dialogueState.idx];
    }
  }

  _finishDialogue() {
    if (!this.dialogueState) return;
    const cb = this.dialogueState.onDone;
    this.dialogueState = null;
    this.el.screenDialogue.classList.add('hidden');
    if (cb) cb();
  }

  _drawPortrait(speaker, color) {
    const ctx = this.el.portraitCanvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#071018';
    ctx.fillRect(0, 0, 128, 128);

    // Subtle tech grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    for (let i = 0; i < 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;

    if (speaker.includes('FLYBORG') || speaker.includes('FROG')) {
      // Frog silhouette
      ctx.beginPath();
      ctx.arc(64, 72, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(46, 46, 11, 0, Math.PI * 2);
      ctx.arc(82, 46, 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cyber-Fly Council / Buzz-Kole silhouette
      ctx.beginPath();
      ctx.moveTo(64, 24);
      ctx.lineTo(94, 58);
      ctx.lineTo(78, 102);
      ctx.lineTo(50, 102);
      ctx.lineTo(34, 58);
      ctx.closePath();
      ctx.stroke();
      ctx.fillRect(44, 56, 14, 8);
      ctx.fillRect(70, 56, 14, 8);
    }
  }

  // ---------------- INTERACTIVE MINIGAMES (CARDS & RIDDLES) ----------------
  showMinigame(sector, onComplete) {
    this.resetTouchVisuals();
    this.el.screenMinigame.classList.remove('hidden');
    const p = sector.params || {};

    if (p.gameKind === 'cards') {
      this.el.minigameTitle.textContent = `${sector.name.toUpperCase()} — VS ${p.opponent.toUpperCase()}`;
      let wins = 0;
      let rounds = 0;
      const renderRound = () => {
        const oppPower = 3 + Math.floor(Math.random() * 6);
        const hand = [
          { name: 'CYBER-TONGUE', val: 4 + Math.floor(Math.random() * 6) },
          { name: 'NEON BLUFF', val: 2 + Math.floor(Math.random() * 8) },
          { name: 'RESONANT ACE', val: 5 + Math.floor(Math.random() * 5) },
        ];
        this.el.minigameBody.innerHTML = `
          <p>Win ${p.targetWins} rounds to claim clearance! (Score: ${wins} / ${p.targetWins})</p>
          <p style="color:var(--ui-warning)">${p.opponent} plays power: <strong>${oppPower}</strong> (or bluffing!)</p>
          <div class="card-duel-row">
            ${hand.map((c, i) => `<button class="space-card" data-i="${i}"><strong>${c.name}</strong><span style="font-size:24px;color:var(--ui-success)">${c.val}</span></button>`).join('')}
          </div>
          <p id="card-res" style="min-height:20px"></p>
        `;
        this.el.minigameBody.querySelectorAll('.space-card').forEach((btn) => {
          btn.onclick = () => {
            const pick = hand[Number(btn.dataset.i)];
            rounds++;
            if (pick.val >= oppPower) {
              wins++;
              this.sound.playCollect();
            } else {
              this.sound.playHit();
            }
            if (wins >= p.targetWins || rounds >= 4) {
              this.sound.playClear();
              this.el.screenMinigame.classList.add('hidden');
              onComplete();
            } else {
              renderRound();
            }
          };
        });
      };
      renderRound();
    } else {
      // Enclave Riddles
      const bank = RIDDLE_BANK[p.topic] || RIDDLE_BANK.water;
      let idx = 0;
      this.el.minigameTitle.textContent = sector.name.toUpperCase();
      const renderQ = () => {
        const item = bank[idx];
        this.el.minigameBody.innerHTML = `
          <p style="font-size:15px;color:var(--ui-success)">${item.q}</p>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${item.opts.map((o, i) => `<button class="btn-secondary" data-i="${i}">${o}</button>`).join('')}
          </div>
          <p id="riddle-msg" style="color:var(--ui-danger);min-height:20px"></p>
        `;
        this.el.minigameBody.querySelectorAll('button').forEach((btn) => {
          btn.onclick = () => {
            if (Number(btn.dataset.i) === item.ans) {
              this.sound.playCritBreak();
              idx++;
              if (idx >= bank.length) {
                this.el.screenMinigame.classList.add('hidden');
                onComplete();
              } else {
                renderQ();
              }
            } else {
              this.sound.playHit();
              this.el.minigameBody.querySelector('#riddle-msg').textContent = 'INCORRECT — TRY AGAIN.';
            }
          };
        });
      };
      renderQ();
    }
  }

  // ---------------- CLEAR / FAIL / DRAFT / ENDING ----------------
  showClear({ sector, elapsed, deaths, biomass, upgradeDrop }) {
    this.showScreen('clear');
    const sec = elapsed.toFixed(1);
    let rank = 'B';
    if (deaths === 0 && elapsed < 52) rank = 'S';
    else if (deaths <= 1 && elapsed < 85) rank = 'A';
    else if (deaths > 2) rank = 'C';

    this.el.clearTitle.textContent = `SECTOR ${sector.code} — ${sector.name.toUpperCase()}`;
    this.el.clearRank.textContent = rank;
    this.el.clearStats.innerHTML = `
      <div>TIME: <strong>${sec}s</strong></div>
      <div>BIOMASS: <strong>${biomass}</strong></div>
      <div>DEATHS: <strong>${deaths}</strong></div>
      <div>RANK: <strong>${rank}</strong></div>
    `;

    if (upgradeDrop) {
      const u = UPGRADES.find((x) => x.id === upgradeDrop);
      this.el.clearUnlock.classList.remove('hidden');
      this.el.clearUnlock.textContent = `NEW HARDWARE ACQUIRED: ${u ? u.name.toUpperCase() : upgradeDrop}`;
    } else {
      this.el.clearUnlock.classList.add('hidden');
    }

    this.el.btnClearNext.textContent = sector.id === 99 ? 'ENTER GRAND FINALE' : 'NEXT SECTOR';
    return rank;
  }

  showDraft(choices, onPick) {
    this.resetTouchVisuals();
    this.el.screenDraft.classList.remove('hidden');
    this.el.draftCards.innerHTML = '';
    choices.forEach((u) => {
      const card = document.createElement('button');
      card.className = 'upgrade-card equipped';
      card.innerHTML = `
        <div class="upgrade-name" style="color:${u.color || 'var(--ui-text-primary)'}">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
        <div class="upgrade-state">SELECT MODULE</div>
      `;
      card.onclick = () => {
        this.el.screenDraft.classList.add('hidden');
        this.sound.playClear();
        onPick(u.id);
      };
      this.el.draftCards.appendChild(card);
    });
  }

  showEnding() {
    this.showScreen('ending');
    const lines = [
      'THE FLY COUNCIL MATRIX SHATTERS.',
      'THE CITADEL’S SIMULATION SERVERS EXPLODE IN A CASCADE OF LIGHT.',
      'ACROSS THE EMPIRE, MINDS AWAKEN—FROGS REMEMBER WHAT THEY WERE.',
      'FLYBORG STEPS ONTO THE RUINED BALCONY, LOOKING AT HIS HANDS.',
      'NOT MACHINE. NOT PUPPET. A FROG WHO CHOSE TO SAVE HIS KIND.',
      'HE BOARDS HIS STARSHIP AND SETS COURSE FOR HOME.',
      'THE FROG EMPIRE WILL RISE AGAIN.',
    ];
    this.el.endingText.textContent = '';
    this.el.btnEndingMenu.classList.add('hidden');
    let i = 0;
    const step = () => {
      if (i < lines.length) {
        this.el.endingText.textContent += (i > 0 ? '\n\n' : '') + lines[i];
        i++;
        setTimeout(step, 950);
      } else {
        this.el.btnEndingMenu.classList.remove('hidden');
      }
    };
    step();
  }
}
