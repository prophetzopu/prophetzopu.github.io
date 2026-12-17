import * as THREE from 'three';
import { SoundEngine } from './audio.js';
import { CityWorld } from './world.js';
import { StormCloud } from './cloud.js';
import { EntityManager } from './entities.js';
import { WeatherPowers, POWERS } from './powers.js';
import { createSkyDomeMaterial } from './shaders.js';
import { applyUiTheme } from './ui/uiTheme.js';
import {
  initTactileFeedback,
  triggerHaptic,
  triggerInvalidShake,
  attachBottomSheetDrag
} from './ui/uiFeedback.js';
import { initUiDebug } from './ui/uiDebug.js';

const UPGRADE_POOL = [
  {
    id: 'chain',
    title: '⚡ Superconductor',
    desc: '+3 extra Chain Lightning jumps on wet targets!',
    apply: (p) => { p.upgrades.chainBonus += 3; }
  },
  {
    id: 'cooldown',
    title: '⏱️ Hyper Storm',
    desc: '25% faster cooldowns on all weather powers!',
    apply: (p) => { p.upgrades.cooldownMult *= 0.75; }
  },
  {
    id: 'tornado',
    title: '🌪️ Category 5 Funnel',
    desc: '+30% larger Tornado pull radius!',
    apply: (p) => { p.upgrades.tornadoScale *= 1.3; }
  },
  {
    id: 'hail',
    title: '🧊 Freezing Hailstones',
    desc: 'Rain storms now drop damaging hailstones!',
    apply: (p) => { p.upgrades.hailstones = true; }
  },
  {
    id: 'quake',
    title: '🌋 Tectonic Fury',
    desc: '+5 Earthquake shockwave radius!',
    apply: (p) => { p.upgrades.quakeRadiusBonus += 5; }
  },
  {
    id: 'repair',
    title: '🏰 Stronghold Repair',
    desc: 'Restore +40 HP to your Stronghold HQ!',
    apply: (_p, world) => {
      if (world.stronghold) {
        world.stronghold.hp = Math.min(world.stronghold.maxHp, world.stronghold.hp + 40);
      }
    }
  }
];

class BadWeatherGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.bubbleLayer = document.getElementById('bubble-layer');

    this._initThree();
    this.audio = new SoundEngine();
    this.world = new CityWorld(this.scene);
    this.cloud = new StormCloud(this.scene);
    this.entities = new EntityManager(this.scene, this.world, this.audio, this.bubbleLayer, this.camera);
    this.powers = new WeatherPowers(this.scene, this.world, this.cloud, this.entities, this.audio, {
      onComboEvent: (kind, val) => this._handleComboEvent(kind, val)
    });

    this.mode = 'title'; // title | rampage | defense | sandbox
    this.paused = false;
    this.selectedPower = 1;
    this.score = 0;
    this.streak = 0;
    this.multiplier = 1;
    this.streakTimer = 0;

    // Rampage round state
    this.round = 1;
    this.roundTime = 60;
    this.roundStats = { kills: 0, buildings: 0, fires: 0, chains: 0 };
    this.roundGoal = null;

    // Defense wave state
    this.wave = 1;
    this.waveEnemiesLeft = 0;
    this.waveSpawnTimer = 0;
    this.waveClearedPending = false;

    // Input state
    this.keys = new Set();
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.targetGround = new THREE.Vector3(0, 0, 0);
    this.rightMouseDown = false;
    this.leftMouseDown = false;
    this.mouseFollowActive = true;
    this.camZoom = 1.0;
    this.portraitZoomBoost = 1.0;

    // Touch gesture state
    this.activeTouches = new Map();
    this.touchPrimaryId = null;
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchMoved = false;
    this.isPinching = false;
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1.0;
    this.rainHoldBtnDown = false;

    if (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) {
      document.body.classList.add('touch-ui');
    }

    applyUiTheme();
    initTactileFeedback();
    this.uiDebug = initUiDebug({
      onHandednessChange: (side) => this._syncHandednessUI(side)
    });
    this._syncHandednessUI(this.uiDebug.getState().handedness);

    this._bindEvents();
    this._buildPowerDock();
    this._refreshBestScores();

    // Populate scenic town on title screen
    this.world.populateCity('rampage');
    this.entities.spawnCivilians(35);

    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  _initThree() {
    const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.baseSkyColor = new THREE.Color(0x7dd3fc);
    this.darkSkyColor = new THREE.Color(0x0f172a);
    this.scene.background = this.baseSkyColor.clone();
    this.scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0042);

    // Procedural Sky Dome Shader
    this.skyMat = createSkyDomeMaterial();
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), this.skyMat);
    this.scene.add(this.skyDome);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 320);
    this.camera.position.set(0, 42, 48);
    this.camera.lookAt(0, 0, 0);
    this._updateCameraProjection();

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    this.sunLight.position.set(28, 48, 24);
    this.sunLight.castShadow = true;
    const shadowSize = isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 42;
    this.sunLight.shadow.camera.bottom = -42;
    this.sunLight.shadow.camera.far = 140;
    this.scene.add(this.sunLight);
  }

  _updateCameraProjection() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    if (aspect < 1) {
      this.camera.fov = Math.min(58, 46 / Math.pow(aspect, 0.25));
      this.portraitZoomBoost = THREE.MathUtils.clamp(1 / Math.sqrt(aspect), 1.0, 1.45);
    } else {
      this.camera.fov = 46;
      this.portraitZoomBoost = 1.0;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _updateTargetGroundFromClient(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      this.targetGround.copy(hit);
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._updateCameraProjection());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this._updateCameraProjection(), 80);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') {
        if (!this.activeTouches.has(e.pointerId)) return;
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (this.isPinching && this.activeTouches.size >= 2) {
          const pts = Array.from(this.activeTouches.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.camZoom = THREE.MathUtils.clamp(
            this.pinchStartZoom * (this.pinchStartDist / Math.max(20, dist)),
            0.65,
            1.65
          );
          return;
        }

        if (e.pointerId === this.touchPrimaryId) {
          if (Math.hypot(e.clientX - this.touchStartX, e.clientY - this.touchStartY) > 14) {
            this.touchMoved = true;
          }
          this._updateTargetGroundFromClient(e.clientX, e.clientY);
          this.mouseFollowActive = true;
        }
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.mouseFollowActive = true;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        document.body.classList.add('touch-ui');
        e.preventDefault();
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {}
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.mode === 'title' || this.paused) return;
        this.audio.ensureContext();

        if (this.activeTouches.size === 1) {
          this.touchPrimaryId = e.pointerId;
          this.touchStartX = e.clientX;
          this.touchStartY = e.clientY;
          this.touchMoved = false;
          this.isPinching = false;
          this._updateTargetGroundFromClient(e.clientX, e.clientY);
          this.mouseFollowActive = true;
          if (this.selectedPower === 2) {
            this.powers.setRaining(true);
          }
        } else if (this.activeTouches.size === 2) {
          this.isPinching = true;
          this.touchMoved = true;
          if (!this.rainHoldBtnDown) {
            this.powers.setRaining(false);
          }
          const pts = Array.from(this.activeTouches.values());
          this.pinchStartDist = Math.max(20, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
          this.pinchStartZoom = this.camZoom;
        }
        return;
      }

      if (this.mode === 'title' || this.paused) return;
      this.audio.ensureContext();
      this._updateTargetGroundFromClient(e.clientX, e.clientY);
      this.mouseFollowActive = true;
      if (e.button === 2) {
        this.rightMouseDown = true;
        this.powers.setRaining(true);
      } else if (e.button === 0) {
        this.leftMouseDown = true;
        if (this.selectedPower === 2) {
          this.powers.setRaining(true);
        } else {
          this._castSelectedOrQuick(this.selectedPower);
        }
      }
    });

    const handlePointerEnd = (e) => {
      if (e.pointerType === 'touch') {
        const wasPrimary = e.pointerId === this.touchPrimaryId;
        this.activeTouches.delete(e.pointerId);

        if (
          wasPrimary &&
          !this.isPinching &&
          !this.touchMoved &&
          e.type === 'pointerup' &&
          this.mode !== 'title' &&
          !this.paused
        ) {
          this._updateTargetGroundFromClient(e.clientX, e.clientY);
          const toTap = new THREE.Vector3(
            this.targetGround.x - this.cloud.position.x,
            0,
            this.targetGround.z - this.cloud.position.z
          );
          if (toTap.length() > 1.0) {
            this.cloud.aimDir.copy(toTap).normalize();
          }
          this.cloud.targetPos.copy(this.targetGround);
          this._castSelectedOrQuick(this.selectedPower, this.targetGround);
        }

        if (this.activeTouches.size === 0) {
          this.isPinching = false;
          this.touchPrimaryId = null;
          if (!this.rainHoldBtnDown && !this.rightMouseDown && !this.keys.has('Digit2')) {
            this.powers.setRaining(false);
          }
        }
        return;
      }

      if (e.button === 2) {
        this.rightMouseDown = false;
        if (!this.rainHoldBtnDown && !this.keys.has('Digit2') && !(this.leftMouseDown && this.selectedPower === 2)) {
          this.powers.setRaining(false);
        }
      } else if (e.button === 0) {
        this.leftMouseDown = false;
        if (!this.rainHoldBtnDown && !this.rightMouseDown && !this.keys.has('Digit2')) {
          this.powers.setRaining(false);
        }
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('wheel', (e) => {
      if (this.mode === 'title') return;
      this.camZoom = THREE.MathUtils.clamp(this.camZoom + e.deltaY * 0.0008, 0.65, 1.55);
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.mode === 'title' || this.paused) return;

      if (e.code === 'Digit1') this._selectPower(1);
      else if (e.code === 'Digit2') {
        this._selectPower(2);
        this.powers.setRaining(true);
      }
      else if (e.code === 'Digit3') this._selectPower(3);
      else if (e.code === 'Digit4') this._selectPower(4);
      else if (e.code === 'Digit5') this._selectPower(5);
      else if (e.code === 'Digit6') this._selectPower(6);
      else if (e.code === 'Space') {
        e.preventDefault();
        this._castSelectedOrQuick(this.selectedPower);
      }
      else if (e.code === 'KeyE') this._castSelectedOrQuick(3);
      else if (e.code === 'KeyR') this._castSelectedOrQuick(4);
      else if (e.code === 'KeyF') this._castSelectedOrQuick(5);
      else if (e.code === 'KeyT') this._castSelectedOrQuick(6);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Digit2' && !this.rightMouseDown) {
        this.powers.setRaining(false);
      }
    });

    // Entity callbacks
    this.entities.onActorKilled = (actor, source) => {
      if (this.mode === 'title') return;
      this.streak++;
      this.streakTimer = 4.5;
      // Report-inspired multiplier scaling (up to 4x at 30 kills, and even 8x at 50!)
      if (this.streak >= 50) this.multiplier = 8;
      else if (this.streak >= 30) this.multiplier = 4;
      else if (this.streak >= 15) this.multiplier = 3;
      else if (this.streak >= 6) this.multiplier = 2;
      else this.multiplier = 1;

      const pts = actor.points * this.multiplier;
      this.score += pts;
      this.roundStats.kills++;
      this.entities.spawnPopup(actor.pos, `+${pts}`, source === 'fire' ? '#fb923c' : '#facc15');
      this._updateHUD();
    };

    this.entities.onBuildingDestroyed = (b) => {
      if (this.mode === 'title') return;
      this.audio.playExplosion();
      this.powers.spawnBurst(b.pos, 18, 0x94a3b8, 12);
      const pts = (b.kind === 'tower' ? 220 : 120) * this.multiplier;
      this.score += pts;
      this.roundStats.buildings++;
      this.entities.spawnPopup(b.pos, `+${pts} CRUSH!`, '#f87171', true);
      this._updateHUD();
    };

    this.entities.onStrongholdHit = (dmg) => {
      if (this.mode !== 'defense' || !this.world.stronghold) return;
      this.world.stronghold.hp = Math.max(0, this.world.stronghold.hp - dmg);
      this.streak = 0;
      this.multiplier = 1;
      this.powers.cameraShake = Math.max(this.powers.cameraShake, 0.55);
      this.audio.playPop(210);
      this._updateHUD();
      if (this.world.stronghold.hp <= 0) {
        this._endGame('Stronghold Destroyed!', `You survived until Wave ${this.wave}.`);
      }
    };

    // UI Buttons
    document.querySelectorAll('.mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.ensureContext();
        this.startMode(btn.dataset.mode);
      });
    });

    const rebuildCityAction = () => {
      this.powers.reset();
      this.world.populateCity('rampage');
      this.entities.clear();
      this.entities.spawnCivilians(46);
      this._toast('CITY REBUILT!');
    };

    const toggleMuteAction = () => {
      const next = !this.audio.muted;
      this.audio.setMuted(next);
      this._syncMuteUI(next);
      triggerHaptic('toggle');
    };

    const openMenuSheet = () => {
      this.paused = true;
      document.getElementById('hud-menu-sheet').classList.remove('hidden');
    };

    const closeMenuSheet = () => {
      document.getElementById('hud-menu-sheet').classList.add('hidden');
      this.paused = false;
    };

    const openCombosModal = () => {
      this.paused = true;
      document.getElementById('combos-modal').classList.remove('hidden');
    };

    const closeCombosModal = () => {
      this.paused = false;
      document.getElementById('combos-modal').classList.add('hidden');
    };

    document.getElementById('btn-menu').addEventListener('click', () => this.returnToMenu());
    document.getElementById('btn-go-menu').addEventListener('click', () => this.returnToMenu());
    document.getElementById('btn-retry').addEventListener('click', () => this.startMode(this.mode));
    document.getElementById('btn-rebuild').addEventListener('click', rebuildCityAction);
    document.getElementById('btn-touch-rebuild')?.addEventListener('click', rebuildCityAction);

    document.getElementById('btn-mute').addEventListener('click', toggleMuteAction);
    document.getElementById('btn-synergies').addEventListener('click', openCombosModal);
    document.getElementById('btn-close-combos').addEventListener('click', closeCombosModal);

    // Mobile HUD Menu Sheet
    document.getElementById('btn-hud-drawer')?.addEventListener('click', openMenuSheet);
    document.getElementById('btn-sheet-resume')?.addEventListener('click', closeMenuSheet);
    document.getElementById('btn-sheet-mute')?.addEventListener('click', toggleMuteAction);
    document.getElementById('btn-sheet-handedness')?.addEventListener('click', () => {
      const next = this.uiDebug.getState().handedness === 'right' ? 'left' : 'right';
      this.uiDebug.setHandedness(next);
      triggerHaptic('toggle');
    });
    document.getElementById('btn-sheet-combos')?.addEventListener('click', () => {
      document.getElementById('hud-menu-sheet').classList.add('hidden');
      openCombosModal();
    });
    document.getElementById('btn-sheet-rebuild')?.addEventListener('click', () => {
      closeMenuSheet();
      rebuildCityAction();
    });
    document.getElementById('btn-sheet-menu')?.addEventListener('click', () => {
      document.getElementById('hud-menu-sheet').classList.add('hidden');
      this.returnToMenu();
    });

    const menuSheetPanel = document.querySelector('#hud-menu-sheet .sheet-panel');
    attachBottomSheetDrag(menuSheetPanel, closeMenuSheet);
    const combosSheetPanel = document.querySelector('#combos-modal .sheet-panel');
    attachBottomSheetDrag(combosSheetPanel, closeCombosModal);

    // Touch Hold-to-Rain button
    const touchRainBtn = document.getElementById('btn-touch-rain');
    if (touchRainBtn) {
      let rainTapStart = 0;
      const startHoldRain = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.mode === 'title' || this.paused) return;
        this.audio.ensureContext();
        rainTapStart = performance.now();
        this.rainHoldBtnDown = true;
        touchRainBtn.classList.add('active');
        this.powers.setRaining(true);
        triggerHaptic('toggle');
      };
      const stopHoldRain = (e) => {
        e.preventDefault();
        const wasDown = this.rainHoldBtnDown;
        this.rainHoldBtnDown = false;
        touchRainBtn.classList.remove('active');
        if (!this.rightMouseDown && !this.keys.has('Digit2')) {
          this.powers.setRaining(false);
        }
        if (wasDown && performance.now() - rainTapStart < 220 && this.mode !== 'title' && !this.paused) {
          this.powers.triggerRainBurst(this.cloud.position.clone().setY(0));
        }
      };
      touchRainBtn.addEventListener('pointerdown', startHoldRain);
      touchRainBtn.addEventListener('pointerup', stopHoldRain);
      touchRainBtn.addEventListener('pointercancel', stopHoldRain);
      touchRainBtn.addEventListener('lostpointercapture', stopHoldRain);
    }

    const resetActiveInputs = () => {
      this.activeTouches.clear();
      this.keys.clear();
      this.isPinching = false;
      this.touchPrimaryId = null;
      this.rainHoldBtnDown = false;
      this.rightMouseDown = false;
      this.leftMouseDown = false;
      document.getElementById('btn-touch-rain')?.classList.remove('active');
      this.powers.setRaining(false);
    };
    window.addEventListener('blur', resetActiveInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetActiveInputs();
    });
  }

  _buildPowerDock() {
    const row = document.getElementById('power-buttons');
    row.innerHTML = '';
    this.powerEls = {};

    for (const p of POWERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'power-btn' + (p.id === 1 ? ' active' : '');
      btn.dataset.powerId = String(p.id);
      btn.style.setProperty('--pcolor', p.color);
      btn.title = p.desc;
      btn.innerHTML = `
        <span class="picon" aria-hidden="true">${p.icon}</span>
        <span class="pkey">[${p.key}]</span>
        <div class="pname">${p.name}</div>
        <div class="pshort">${p.shortName}</div>
        <div class="pcd hidden"></div>
      `;
      btn.addEventListener('click', () => {
        this.audio.ensureContext();
        const sandboxFree = this.mode === 'sandbox';
        if (document.body.classList.contains('touch-ui')) {
          const shouldCastNow = p.id === 6 || this.selectedPower === p.id;
          this._selectPower(p.id);
          if (shouldCastNow) {
            if (!this.powers.canCast(p.id, sandboxFree)) {
              triggerInvalidShake(btn);
              return;
            }
            this._castSelectedOrQuick(p.id);
          }
        } else {
          this._selectPower(p.id);
          if (!this.powers.canCast(p.id, sandboxFree)) {
            triggerInvalidShake(btn);
            return;
          }
          this._castSelectedOrQuick(p.id);
        }
      });
      row.appendChild(btn);
      this.powerEls[p.id] = { btn, cd: btn.querySelector('.pcd') };
    }
  }

  _selectPower(id) {
    this.selectedPower = id;
    this.cloud.setPowerColor(id);
    for (const k of Object.keys(this.powerEls)) {
      this.powerEls[k].btn.classList.toggle('active', Number(k) === id);
    }
  }

  _castSelectedOrQuick(id, explicitTarget = null) {
    const sandboxFree = this.mode === 'sandbox';
    const castPos = explicitTarget ? explicitTarget.clone().setY(0) : this.cloud.position.clone().setY(0);
    this.powers.cast(id, castPos, sandboxFree);
  }

  _handleComboEvent(kind, val) {
    if (kind === 'chain') {
      this.roundStats.chains++;
      this._toast(`⚡ CHAIN LIGHTNING x${val}!`);
    } else if (kind === 'firenado') {
      this._toast('🔥 FIRENADO UNLEASHED!');
    } else if (kind === 'quake') {
      this._toast(`🌋 QUAKE SLAM x${val}!`);
    }
  }

  _toast(msg) {
    const el = document.getElementById('synergy-toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 1800);
  }

  startMode(mode) {
    this.mode = mode;
    this.paused = false;
    this.score = 0;
    this.streak = 0;
    this.multiplier = 1;
    this.round = 1;
    this.wave = 1;
    this.camZoom = 1.0;
    this.powers.reset();
    this.entities.clear();

    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('upgrade-modal').classList.add('hidden');
    document.getElementById('hud-top').classList.remove('hidden');
    document.getElementById('power-dock').classList.remove('hidden');
    document.getElementById('btn-touch-rain')?.classList.remove('hidden');

    const shWrap = document.getElementById('stronghold-bar-wrap');
    const rebuildBtn = document.getElementById('btn-rebuild');
    const sheetRebuildBtn = document.getElementById('btn-sheet-rebuild');
    const touchRebuildBtn = document.getElementById('btn-touch-rebuild');

    if (mode === 'defense') {
      shWrap.classList.remove('hidden');
      rebuildBtn.classList.add('hidden');
      sheetRebuildBtn?.classList.add('hidden');
      touchRebuildBtn?.classList.add('hidden');
      document.getElementById('hud-mode-title').textContent = 'STORM DEFENSE';
      this.world.populateCity('defense');
      this._startWave(1);
    } else if (mode === 'rampage') {
      shWrap.classList.add('hidden');
      rebuildBtn.classList.remove('hidden');
      sheetRebuildBtn?.classList.remove('hidden');
      touchRebuildBtn?.classList.remove('hidden');
      document.getElementById('hud-mode-title').textContent = 'CITY RAMPAGE';
      this.world.populateCity('rampage');
      this.entities.spawnCivilians(46);
      this._startRampageRound(1);
    } else {
      shWrap.classList.add('hidden');
      rebuildBtn.classList.remove('hidden');
      sheetRebuildBtn?.classList.remove('hidden');
      touchRebuildBtn?.classList.remove('hidden');
      document.getElementById('hud-mode-title').textContent = 'FREE SANDBOX';
      document.getElementById('hud-objective').textContent = 'Zero cooldowns — unleash every weather combo!';
      this.world.populateCity('rampage');
      this.entities.spawnCivilians(50);
    }

    this._selectPower(1);
    this._updateHUD();
  }

  returnToMenu() {
    this.mode = 'title';
    this.paused = false;
    this.powers.reset();
    this.entities.clear();
    this.world.populateCity('rampage');
    this.entities.spawnCivilians(35);

    document.getElementById('hud-top').classList.add('hidden');
    document.getElementById('power-dock').classList.add('hidden');
    document.getElementById('hud-menu-sheet')?.classList.add('hidden');
    document.getElementById('btn-touch-rebuild')?.classList.add('hidden');
    const touchRainBtn = document.getElementById('btn-touch-rain');
    if (touchRainBtn) {
      touchRainBtn.classList.add('hidden');
      touchRainBtn.classList.remove('active');
    }
    this.rainHoldBtnDown = false;
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('upgrade-modal').classList.add('hidden');
    document.getElementById('title-screen').classList.remove('hidden');
    this._refreshBestScores();
  }

  _startRampageRound(round) {
    this.round = round;
    this.roundTime = 55;
    this.roundStats = { kills: 0, buildings: 0, fires: 0, chains: 0 };

    const goals = [
      { text: 'Zap or Launch 10 Civilians', check: () => this.roundStats.kills >= 10, prog: () => `${Math.min(10, this.roundStats.kills)}/10` },
      { text: 'Smash 6 Buildings', check: () => this.roundStats.buildings >= 6, prog: () => `${Math.min(6, this.roundStats.buildings)}/6` },
      { text: 'Ignite 3 Buildings at Once', check: () => this.world.buildings.filter((b) => !b.destroyed && b.burning > 0).length >= 3, prog: () => `${this.world.buildings.filter((b) => !b.destroyed && b.burning > 0).length}/3` },
      { text: 'Trigger 2 Chain Lightnings', check: () => this.roundStats.chains >= 2, prog: () => `${Math.min(2, this.roundStats.chains)}/2` }
    ];
    this.roundGoal = goals[(round - 1) % goals.length];
    this._toast(`ROUND ${round}: ${this.roundGoal.text}`);
  }

  _startWave(wave) {
    this.wave = wave;
    this.waveEnemiesLeft = 8 + wave * 4;
    this.waveSpawnTimer = 0.6;
    this.waveClearedPending = false;
    this._toast(`WAVE ${wave} INCOMING!`);
    this._updateHUD();
  }

  _spawnWaveEnemy() {
    const laneZ = [-18, 0, 18, (Math.random() - 0.5) * 44][Math.floor(Math.random() * 4)];
    const x = 39 + Math.random() * 4;
    const waveScale = 1 + (this.wave - 1) * 0.14;

    const r = Math.random();
    let type = 'marcher';
    if (this.wave >= 2 && r < 0.25) type = 'umbrella';
    if (this.wave >= 2 && r >= 0.25 && r < 0.45) type = 'buggy';
    if (this.wave >= 3 && r >= 0.45 && r < 0.68) type = 'rodbot';
    if (this.wave >= 4 && r >= 0.86) type = 'dozer';

    this.entities.spawnEnemy(type, x, laneZ, waveScale);
  }

  _showUpgradeModal() {
    this.paused = true;
    const choices = [...UPGRADE_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    const wrap = document.getElementById('upgrade-choices');
    wrap.innerHTML = '';
    for (const u of choices) {
      const btn = document.createElement('button');
      btn.className = 'upgrade-btn';
      btn.innerHTML = `<strong>${u.title}</strong><span>${u.desc}</span>`;
      btn.addEventListener('click', () => {
        u.apply(this.powers, this.world);
        document.getElementById('upgrade-modal').classList.add('hidden');
        this.paused = false;
        this._startWave(this.wave + 1);
      });
      wrap.appendChild(btn);
    }
    document.getElementById('upgrade-modal').classList.remove('hidden');
  }

  _endGame(title, summary) {
    this.paused = true;
    this.powers.setRaining(false);
    this.audio.playFanfare(false);

    const key = `badweather_best_${this.mode}`;
    const prevBest = Number(localStorage.getItem(key) || 0);
    const best = Math.max(prevBest, this.score);
    localStorage.setItem(key, String(best));

    document.getElementById('go-title').textContent = title;
    document.getElementById('go-summary').textContent = summary;
    document.getElementById('go-score').textContent = String(this.score);
    document.getElementById('go-best').textContent = String(best);
    document.getElementById('gameover-modal').classList.remove('hidden');
  }

  _refreshBestScores() {
    document.getElementById('best-rampage').textContent = localStorage.getItem('badweather_best_rampage') || '0';
    document.getElementById('best-defense').textContent = localStorage.getItem('badweather_best_defense') || '0';
  }

  _updateHUD() {
    document.getElementById('hud-score').textContent = String(this.score);
    const multEl = document.getElementById('hud-mult');
    multEl.textContent = `${this.multiplier}x`;
    multEl.classList.toggle('hot', this.multiplier >= 3);
    document.getElementById('hud-streak').textContent = `Streak: ${this.streak}`;

    if (this.mode === 'defense' && this.world.stronghold) {
      const sh = this.world.stronghold;
      document.getElementById('hud-objective').textContent = `Wave ${this.wave} — Stop the invaders!`;
      document.getElementById('stronghold-hp-text').textContent = `${Math.ceil(sh.hp)}/${sh.maxHp}`;
      document.getElementById('stronghold-bar').style.width = `${(sh.hp / sh.maxHp) * 100}%`;
    } else if (this.mode === 'rampage' && this.roundGoal) {
      document.getElementById('hud-objective').textContent =
        `Round ${this.round} (${Math.ceil(this.roundTime)}s): ${this.roundGoal.text} [${this.roundGoal.prog()}]`;
    }
  }

  _syncMuteUI(muted) {
    const label = muted ? 'Sound: OFF' : 'Sound: ON';
    const desktopBtn = document.getElementById('btn-mute');
    const sheetBtn = document.getElementById('btn-sheet-mute');
    if (desktopBtn) desktopBtn.textContent = label;
    if (sheetBtn) sheetBtn.textContent = label;
  }

  _syncHandednessUI(side) {
    const btn = document.getElementById('btn-sheet-handedness');
    if (btn) {
      btn.textContent = side === 'left' ? 'Thumb Side: Left' : 'Thumb Side: Right';
    }
  }

  _updateCooldownUI() {
    const sandboxFree = this.mode === 'sandbox';
    for (const p of POWERS) {
      const el = this.powerEls[p.id];
      const rem = sandboxFree ? 0 : this.powers.cooldowns[p.id];
      const onCd = rem > 0.05;
      el.btn.classList.toggle('on-cooldown', onCd);
      if (onCd) {
        el.cd.classList.remove('hidden');
        el.cd.textContent = rem.toFixed(1);
      } else {
        el.cd.classList.add('hidden');
      }
    }
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = now / 1000;

    if (!this.paused) {
      // Compute keyboard move vector
      const moveInput = new THREE.Vector3();
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveInput.z -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveInput.z += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveInput.x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveInput.x += 1;
      if (moveInput.lengthSq() > 0) {
        moveInput.normalize();
        this.mouseFollowActive = false;
      }

      // Raycast mouse to ground plane
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
        this.targetGround.copy(hit);
      }

      if (this.mode === 'title') {
        const flyPos = new THREE.Vector3(Math.cos(elapsed * 0.45) * 20, 0, Math.sin(elapsed * 0.35) * 14);
        this.cloud.update(dt, elapsed, flyPos, false, new THREE.Vector3());
      } else {
        this.cloud.update(dt, elapsed, this.mouseFollowActive ? this.targetGround : null, this.powers.isRaining, moveInput);
      }

      this.world.update(dt, elapsed, this.powers.isRaining);
      this.entities.update(dt, elapsed, this.mode);
      this.powers.update(dt, elapsed, this.targetGround);

      // Streak decay
      if (this.streakTimer > 0) {
        this.streakTimer -= dt;
        if (this.streakTimer <= 0 && this.mode !== 'defense') {
          this.streak = 0;
          this.multiplier = 1;
        }
      }

      // Mode logic
      if (this.mode === 'rampage') {
        this.roundTime -= dt;
        if (this.roundGoal && this.roundGoal.check()) {
          this.score += 500 + Math.round(this.roundTime * 15);
          this.audio.playFanfare(true);
          if (this.entities.actors.length < 15) this.entities.spawnCivilians(30);
          if (this.world.buildings.filter((b) => !b.destroyed).length < 10) this.world.populateCity('rampage');
          this._startRampageRound(this.round + 1);
        } else if (this.roundTime <= 0) {
          this._endGame('Time Up!', `You reached Round ${this.round} of mayhem!`);
        }
        this._updateHUD();
      } else if (this.mode === 'defense') {
        if (this.waveEnemiesLeft > 0) {
          this.waveSpawnTimer -= dt;
          if (this.waveSpawnTimer <= 0) {
            this._spawnWaveEnemy();
            this.waveEnemiesLeft--;
            this.waveSpawnTimer = Math.max(0.45, 1.35 - this.wave * 0.08);
          }
        } else if (this.entities.actors.length === 0 && !this.waveClearedPending) {
          this.waveClearedPending = true;
          this.audio.playFanfare(true);
          this.score += 300 * this.wave;
          this._showUpgradeModal();
        }
      } else if (this.mode === 'sandbox') {
        if (this.entities.actors.length < 18) this.entities.spawnCivilians(16);
      }

      this._updateCooldownUI();
    }

    // Sky dome + flash lighting (darken then flash on lightning!)
    this.skyMat.uniforms.uTime.value = elapsed;
    this.skyMat.uniforms.uFlash.value = this.powers.skyFlash;
    const targetStorm = this.powers.isRaining ? 1.0 : 0.0;
    this.skyMat.uniforms.uStorminess.value = THREE.MathUtils.lerp(
      this.skyMat.uniforms.uStorminess.value,
      targetStorm,
      Math.min(1, dt * 3)
    );

    if (this.powers.skyFlash > 0) {
      const f = this.powers.skyFlash;
      const flashBg = f > 0.72 ? new THREE.Color(0xffffff) : this.darkSkyColor;
      this.scene.fog.color.copy(flashBg);
    } else {
      const rainDim = this.powers.isRaining ? 0.45 : 0;
      this.scene.fog.color.copy(this.baseSkyColor).lerp(this.darkSkyColor, rainDim);
    }

    // Camera positioning + shake
    const shakeX = (Math.random() - 0.5) * this.powers.cameraShake * 1.8;
    const shakeY = (Math.random() - 0.5) * this.powers.cameraShake * 1.4;
    if (this.mode === 'title') {
      const ang = elapsed * 0.14;
      this.camera.position.set(Math.sin(ang) * 58, 36, Math.cos(ang) * 58);
      this.camera.lookAt(0, 2, 0);
    } else {
      const followX = this.cloud.position.x * 0.42;
      const followZ = this.cloud.position.z * 0.42;
      const zoom = this.camZoom * this.portraitZoomBoost;
      const desiredCam = new THREE.Vector3(
        followX + shakeX,
        40 * zoom + shakeY,
        followZ + 44 * zoom
      );
      this.camera.position.lerp(desiredCam, Math.min(1, dt * 6));
      this.camera.lookAt(followX, 0, followZ - 2);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new BadWeatherGame();
