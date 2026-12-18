import * as THREE from 'three';
import { MeshFactory, POWER_COLORS } from '../engine/MeshFactory.js';
import { ParticleSystem } from '../engine/ParticleSystem.js?v=3';
import { EnvironmentBuilder } from '../engine/EnvironmentBuilder.js';
import { LevelBuilder } from './LevelBuilder.js';
import { CHAPTERS } from '../data/chapters.js';
import { getSectorById } from '../data/sectors.js';
import { UPGRADES } from '../data/upgrades.js';
import { getSharedGeometry, getSharedBasicMaterial, disposeObject } from '../engine/Resources.js';

const POWER_NAMES = ['DAGGERS', 'LIGHTNING', 'INFERNO', 'TOXIN'];

export class GameEngine {
  constructor(sceneMgr, sound, callbacks) {
    this.sceneMgr = sceneMgr;
    this.sound = sound;
    this.cb = callbacks; // { onHud, onClear, onFail, onDialogue, onMinigame, onPopup, onDraft, onEnding, onToast }

    this.particles = new ParticleSystem(sceneMgr.fxGroup);
    this.running = false;
    this.paused = false;

    this.keys = {};
    this.mouseNdc = { x: 0, y: 0 };
    this.mouseAimActive = false;
    this.mouseDown = false;
    this.aimPoint = new THREE.Vector3(0, 0, -4);
    this.touchInput = {
      active: false,
      moveX: 0,
      moveZ: 0,
      aimX: 0,
      aimY: 0,
      aimActive: false,
      firing: false,
      lastDirX: 0,
      lastDirZ: -1,
    };
    this._lastTouchTime = 0;

    this.equippedUpgrades = new Set();
    this.allAccess = false;

    // Scratch objects reused in hot loops (avoid per-frame GC allocations)
    this._zero = new THREE.Vector3();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();

    // Classic mode state
    this.classicState = { active: false, wave: 1, biomassGoal: 20, bossSpawned: false, kills: 0 };

    this._bindInput();
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;
      if (!this.running || this.paused) return;

      if (code === 'Digit1') this.setPower(0);
      else if (code === 'Digit2') this.setPower(1);
      else if (code === 'Digit3') this.setPower(2);
      else if (code === 'Digit4') this.setPower(3);
      else if (code === 'KeyQ') this.setPower((this.player.power + 1) % 4);
      else if (code === 'Space') this.jump();
      else if (code === 'ShiftLeft' || code === 'ShiftRight') this.dash();
      else if (code === 'KeyE') this.useTongue();
      else if (code === 'KeyT') this.toggleTimeEra();
      else if (code === 'KeyR') this.restartCurrent();
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (performance.now() - this._lastTouchTime < 800) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      if (Math.hypot(nx - this.mouseNdc.x, ny - this.mouseNdc.y) > 0.002) {
        this.mouseAimActive = true;
      }
      this.mouseNdc.x = nx;
      this.mouseNdc.y = ny;
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.running || this.paused) return;
      if (e.target.closest('button, .overlay-screen, .hud-powers, .hud-top-right, .touch-controls')) return;
      this.sound.init();
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.useTongue();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.running && !this.paused) e.preventDefault();
    });

    window.addEventListener('wheel', (e) => {
      if (!this.running || this.paused) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      this.setPower((this.player.power + dir + 4) % 4);
    });
  }

  setTouchMode(enabled) {
    this.touchInput.active = !!enabled;
    if (!enabled) this.resetTouchInput();
  }

  setTouchMove(x, z) {
    this.touchInput.moveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchInput.moveZ = THREE.MathUtils.clamp(z, -1, 1);
    this.touchInput.active = true;
    this._lastTouchTime = performance.now();
  }

  setTouchAim(x, y, active, firing) {
    this.touchInput.aimX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchInput.aimY = THREE.MathUtils.clamp(y, -1, 1);
    this.touchInput.aimActive = !!active;
    this.touchInput.firing = !!firing;
    this.touchInput.active = true;
    this._lastTouchTime = performance.now();
  }

  resetTouchInput() {
    this.touchInput.moveX = 0;
    this.touchInput.moveZ = 0;
    this.touchInput.aimX = 0;
    this.touchInput.aimY = 0;
    this.touchInput.aimActive = false;
    this.touchInput.firing = false;
  }

  setUpgrades(upgradeSet) {
    this.equippedUpgrades = new Set(upgradeSet);
  }

  hasUpgrade(id) {
    return this.equippedUpgrades.has(id);
  }

  setPower(idx) {
    if (!this.player) return;
    this.player.power = idx;
    this.sound.playSwitch();
    this._syncHud();
  }

  restartCurrent() {
    if (this.classicState.active) {
      this.startClassic();
    } else if (this.sector) {
      this.startSector(this.sector.id);
    }
  }

  // ==================== START SECTOR OR CLASSIC ====================
  startTitleShowcase() {
    this.running = false;
    this.paused = false;
    this.classicState.active = false;
    this.sceneMgr.clearDynamicGroups();
    this.particles.clear();
    const ch = CHAPTERS[0];
    this.sceneMgr.setBiomeAtmosphere({
      bg: ch.palette.bg,
      fogDensity: 0.0052,
      ambient: 0x88ccff,
      particleColor: 0x00f0ff,
      bloom: 0.52,
    });
    this.sceneMgr.setCameraMode('topdown');

    const showcaseState = {
      bounds: { shape: 'circle', rx: 26, rz: 26 },
      floorMesh: null,
      envController: null,
    };
    this.showcaseEnvCtrl = EnvironmentBuilder.build(
      this.sceneMgr.worldGroup,
      ch,
      { id: 1, envType: 'marsh_planet', params: {} },
      showcaseState,
      { hasAbyss: false }
    );
    this.showcaseElapsed = 0;

    const hero = MeshFactory.createPlayerMesh('robed');
    hero.userData.parts.wings.visible = true;
    this.sceneMgr.entityGroup.add(hero);
    this.showcaseHero = hero;

    for (let i = 0; i < 12; i++) {
      const fly = MeshFactory.createFlyMesh(0x00ffaa);
      const a = (i / 12) * Math.PI * 2;
      fly.position.set(Math.cos(a) * 5, 1.5 + (i % 3) * 0.4, Math.sin(a) * 5);
      this.sceneMgr.entityGroup.add(fly);
    }
  }

  startClassic() {
    this.classicState = { active: true, wave: 1, biomassGoal: 18, bossSpawned: false, kills: 0 };
    const pseudoSector = {
      id: 0,
      chapterId: 1,
      code: 'CLASSIC',
      name: 'Endless Purgatory',
      subtitle: 'Wave 1',
      mode: 'purge',
      envType: 'marsh_planet',
      boundShape: 'circle',
      mechTag: 'ENDLESS ARCADE',
      objective: 'Collect 18 Biomass to summon the Boss Frog',
      params: { arena: 58, enemies: 8, enemyTypes: ['frog', 'armored'], flies: 18 },
    };
    this._bootLevel(CHAPTERS[0], pseudoSector);
  }

  startSector(sectorId) {
    this.classicState.active = false;
    const sector = getSectorById(sectorId);
    const chapter = CHAPTERS.find((c) => c.id === sector.chapterId) || CHAPTERS[0];
    this._bootLevel(chapter, sector);
  }

  _bootLevel(chapter, sector) {
    this.resetTouchInput();
    this.mouseDown = false;
    this.chapter = chapter;
    this.sector = sector;
    this.sceneMgr.clearDynamicGroups();
    this.particles.clear();
    this.showcaseHero = null;

    const camMode = sector.camera || chapter.camera || 'topdown';
    this.sceneMgr.setCameraMode(camMode);
    this.sceneMgr.cameraRollOffset = 0;

    const p = sector.params || {};
    this.sceneMgr.setBiomeAtmosphere({
      bg: chapter.palette.bg,
      fogDensity: p.smog ? 0.020 : chapter.palette.fog,
      ambient: chapter.id === 10 ? 0xdde8f5 : 0x99bbdd,
      particleColor: chapter.palette.accent,
      bloom: chapter.id === 4 || chapter.id === 9 || chapter.id === 11 ? 0.58 : 0.42,
    });

    this.state = {
      elapsed: 0,
      cleared: false,
      deaths: 0,
      damageTaken: 0,
      biomass: 0,
      nectar: 0,
      combo: 1.0,
      comboTimer: 0,
      kills: 0,
      zapperKills: 0,
      spawnPos: new THREE.Vector3(0, 0.5, 8),
      platforms: [],
      sidePlatforms: [],
      obstacles: [],
      breakWalls: [],
      conveyors: [],
      hazardZones: [],
      slowZones: [],
      bouncePads: [],
      terminals: [],
      switches: [],
      levers: [],
      steamJets: [],
      searchlights: [],
      crushers: [],
      nectarNodes: [],
      stalls: [],
      zapperPylons: [],
      zapperLines: [],
      flightRings: [],
      upgradePickups: [],
      exitPortal: null,
      floorMesh: null,
      bounds: { shape: 'rect', rx: 13, rz: 13 },
      envController: null,
      chronos: {
        era: 'present',
        seedsHeld: 0,
        seeds: [],
        pots: [],
        riftMesh: null,
        floodPipe: null,
        syncPast: null,
        syncPres: null,
      },
      enclave: {
        sunMesh: null,
        mirrors: [],
        mirrorBeams: [],
        weights: [],
      },
      stealth: {
        sirenActive: true,
        sirenTimer: 4.5,
      },
      glitch: {
        timer: 14,
        activeMutator: null,
      },
      finale: {
        phase: 1,
        phase2Timer: 14,
        swatterTimer: 1.8,
        swatters: [],
        cores: [],
        coresRipped: 0,
      },
    };

    LevelBuilder.buildSectorWorld(this.sceneMgr.worldGroup, chapter, sector, this.state);

    // Player setup
    const form = sector.form || chapter.form || 'robed';
    const maxHp = 100 + (this.hasUpgrade('plating') ? 50 : 0);
    const mesh = MeshFactory.createPlayerMesh(form);
    mesh.position.copy(this.state.spawnPos);
    if (mesh.userData.parts.wings) {
      mesh.userData.parts.wings.visible = form === 'resonant' || this.hasUpgrade('wings');
    }
    if (mesh.userData.parts.shield) {
      mesh.userData.parts.shield.visible = this.hasUpgrade('plating');
    }
    if (mesh.userData.parts.horsefly && sector.mode === 'horsefly') {
      mesh.userData.parts.horsefly.visible = true;
    }
    this.sceneMgr.entityGroup.add(mesh);

    // Aim reticle
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.5, 18),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    reticle.rotation.x = -Math.PI / 2;
    this.sceneMgr.fxGroup.add(reticle);

    this.player = {
      mesh,
      reticle,
      form,
      pos: this.state.spawnPos.clone(),
      vel: new THREE.Vector3(),
      hp: maxHp,
      maxHp,
      power: 0,
      fireCd: 0,
      tongueCd: 0,
      dashCd: 0,
      dashTimer: 0,
      invulnTimer: 0.8,
      grounded: true,
      trailTimer: 0,
      facing: 1,
      aimFaceTimer: 0,
    };

    // Entity pools
    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.flies = [];
    this.boss = null;

    // Populate sector entities
    this._populateSectorEntities();

    // Audio
    this.sound.init();
    this.sound.playTrackForChapter(chapter.id);

    this.running = true;
    this.paused = false;

    // Handle minigame sectors right away
    if (sector.mode === 'minigame_cards') {
      this.paused = true;
      this.resetTouchInput();
      this.cb.onMinigame(sector, () => {
        this.paused = false;
        this._completeSector();
      });
      this._syncHud();
      return;
    }

    // Intro dialogue if present
    if (sector.intro) {
      this.paused = true;
      this.resetTouchInput();
      this.cb.onDialogue(sector.intro, () => {
        this.paused = false;
        this.player.invulnTimer = 1.4;
      });
    }

    this._syncHud();
  }

  _populateSectorEntities() {
    const p = this.sector.params || {};
    const b = this.state.bounds;
    const half = Math.max(4, b.rx - 2.5);
    const isSide = this.sceneMgr.camMode === 'sidescroll';

    // Spawn initial flies inside bounds
    const flyCount = p.flies || 6;
    for (let i = 0; i < flyCount; i++) {
      let fx, fz;
      if (isSide) {
        fx = (Math.random() - 0.5) * Math.max(24, b.rx * 1.75);
        fz = 0;
      } else if (b.shape === 'circle') {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * (half * 0.82);
        fx = Math.cos(ang) * rad;
        fz = Math.sin(ang) * rad;
      } else {
        fx = (Math.random() - 0.5) * (half * 1.64);
        fz = (Math.random() - 0.5) * (half * 1.64);
      }
      const fy = isSide ? 1.2 + Math.random() * 2.5 : 0.75;
      this._spawnFly(new THREE.Vector3(fx, fy, fz));
    }

    // Spawn regular enemies
    if (p.enemies && this.sector.mode !== 'boss' && this.sector.mode !== 'finale') {
      const types = p.enemyTypes || ['frog'];
      for (let i = 0; i < p.enemies; i++) {
        const t = types[i % types.length];
        const pos = this._randomEdgePos(isSide ? b.rx : half, isSide);
        this._spawnEnemy(t, pos);
      }
    }

    // Patrol enemies for stealth/market
    if (p.patrolCount) {
      const t = p.immuneGuards ? 'chronoguard' : 'scavenger';
      const spanX = Math.min(half * 0.58, 16);
      for (let i = 0; i < p.patrolCount; i++) {
        const frac = p.patrolCount === 1 ? 0 : (i / (p.patrolCount - 1)) * 2 - 1;
        const pos = new THREE.Vector3(frac * spanX, 0, -half * 0.25 + (i % 2) * (half * 0.35));
        const e = this._spawnEnemy(t, pos);
        e.isPatrol = true;
        e.patrolOrigin = pos.clone();
        e.patrolPhase = i * 1.7;
      }
    }

    // Chrono guards
    if (p.chronoGuards) {
      const spanX = Math.min(half * 0.58, 16);
      for (let i = 0; i < p.chronoGuards; i++) {
        const frac = p.chronoGuards === 1 ? 0 : (i / (p.chronoGuards - 1)) * 2 - 1;
        const pos = new THREE.Vector3(frac * spanX, 0, -half * 0.25 + (i % 2) * (half * 0.35));
        const g = this._spawnEnemy('chronoguard', pos);
        g.isPatrol = true;
        g.patrolOrigin = pos.clone();
        g.patrolPhase = i * 1.5;
      }
    }

    // Boss spawn for Boss / Finale sectors
    if (this.sector.mode === 'boss' || this.sector.mode === 'finale') {
      this._spawnBoss(p.bossType || 'default', p.bossName || 'BOSS', p.bossHp || 50);
    }
  }

  _randomEdgePos(half, isSide = false) {
    if (isSide) {
      const x = half * (-0.35 + Math.random() * 1.23);
      return new THREE.Vector3(x, 0.5, 0);
    }
    let ang = Math.random() * Math.PI * 2;
    const r = Math.max(8, half * (0.55 + Math.random() * 0.36));
    let px = Math.cos(ang) * r;
    let pz = Math.sin(ang) * r;
    if (this.state?.spawnPos && Math.hypot(px - this.state.spawnPos.x, pz - this.state.spawnPos.z) < 9.5) {
      ang += Math.PI;
      px = Math.cos(ang) * r;
      pz = Math.sin(ang) * r;
    }
    return new THREE.Vector3(px, 0, pz);
  }

  _spawnFly(pos, color = 0x88ff44) {
    const mesh = MeshFactory.createFlyMesh(color);
    mesh.position.copy(pos);
    this.sceneMgr.entityGroup.add(mesh);
    this.flies.push({
      mesh,
      pos: pos.clone(),
      baseY: pos.y,
      phase: Math.random() * Math.PI * 2,
    });
  }

  _spawnEnemy(type, pos, vulnOverride = null) {
    const vuln = vulnOverride !== null ? vulnOverride : Math.floor(Math.random() * 4);
    const mesh = MeshFactory.createEnemyMesh(type, type === 'chronoguard' ? null : vuln);
    mesh.position.copy(pos);
    this.sceneMgr.entityGroup.add(mesh);

    const hpMap = {
      frog: 12,
      armored: 26,
      scavenger: 10,
      windfly: 11,
      chronoguard: 999,
      clone: 22,
      elite: 30,
      jumper: 15,
      mercenary: 20,
    };
    const spdMap = {
      frog: 3.8,
      armored: 2.9,
      scavenger: 4.5,
      windfly: 3.6,
      chronoguard: 3.1,
      clone: 4.4,
      elite: 4.8,
      jumper: 5.0,
      mercenary: 5.5,
    };

    const e = {
      type,
      mesh,
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      hp: hpMap[type] || 14,
      maxHp: hpMap[type] || 14,
      armor: type === 'armored' ? 2 : 0,
      vuln,
      speed: (spdMap[type] || 3.8) * (this.sector && this.sector.id === 1 ? 0.72 : 1.0),
      shootCd: 1.4 + Math.random() * 1.5,
      hopTimer: Math.random() * 1.8,
      vulnTimer: 8,
      ally: false,
      stunTimer: 0,
      isPatrol: false,
      patrolOrigin: pos.clone(),
      patrolPhase: 0,
    };
    this.enemies.push(e);
    return e;
  }

  _spawnBoss(bossType, name, hp) {
    const isSide = (this.sector.camera || this.chapter.camera) === 'sidescroll';
    const vuln = Math.floor(Math.random() * 4);
    const mesh = MeshFactory.createBossMesh(bossType, vuln);
    const rx = this.state.bounds?.rx || 24;
    const rz = this.state.bounds?.rz || 24;
    const startPos = isSide
      ? new THREE.Vector3(Math.min(rx * 0.42, 13), 0, 0)
      : new THREE.Vector3(0, 0, -Math.min(rz * 0.32, 9));
    mesh.position.copy(startPos);
    this.sceneMgr.entityGroup.add(mesh);

    this.boss = {
      type: bossType,
      name,
      mesh,
      pos: startPos.clone(),
      hp,
      maxHp: hp,
      vuln,
      vulnTimer: 7.5,
      actionTimer: 2.2,
      spawnTimer: 5.5,
      leapVel: new THREE.Vector3(),
      vy: 0,
      burrowed: false,
      backToBackLeft: this.sector.params.backToBackHp || 0,
    };
  }

  // ==================== ACTIONS ====================
  jump() {
    const p = this.player;
    if (this.sector.mode === 'horsefly') {
      p.vel.y = 7.5;
      this.sound.playJump();
      return;
    }
    if (!p.grounded) return;
    const boost = this.hasUpgrade('wings') ? 1.2 : 1.0;
    p.vel.y = 9.5 * boost;
    p.grounded = false;
    this.sound.playJump();
    this.particles.burst(p.pos, 0x00ffaa, 6, 3.5, 0.25, 0.6);
  }

  dash() {
    const p = this.player;
    if (this.sector.params.noDash) {
      this.cb.onToast('BOOSTERS OFFLINE IN DEAD ZONE!');
      return;
    }
    if (p.dashCd > 0) return;
    const isSide = this.sceneMgr.camMode === 'sidescroll';
    const kbX = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const kbZ = (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) - (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0);
    const dir = new THREE.Vector3(
      THREE.MathUtils.clamp(kbX + this.touchInput.moveX, -1, 1),
      0,
      isSide ? 0 : THREE.MathUtils.clamp(kbZ + this.touchInput.moveZ, -1, 1)
    );
    if (dir.lengthSq() < 0.01) {
      if (isSide) {
        dir.set(p.facing || 1, 0, 0);
      } else {
        dir.subVectors(this.aimPoint, p.pos).setY(0);
      }
    }
    if (dir.lengthSq() < 0.0001) dir.set(1, 0, 0);
    dir.normalize();
    p.vel.x = dir.x * 22;
    if (isSide) {
      p.facing = dir.x >= 0 ? 1 : -1;
      this.mouseAimActive = false;
      p.vel.z = 0;
    } else {
      p.vel.z = dir.z * 22;
    }
    p.dashTimer = 0.18;
    p.invulnTimer = Math.max(p.invulnTimer, 0.25);
    p.dashCd = this.hasUpgrade('overcharge') ? 0.65 : 0.85;
    this.sound.playJump();
    this.particles.burst(p.pos, 0x00f0ff, 10, 6, 0.3, 0.9);
  }

  toggleTimeEra() {
    if (this.sector.mode !== 'chronos') return;
    const ch = this.state.chronos;
    ch.era = ch.era === 'present' ? 'past' : 'present';
    const isPast = ch.era === 'past';
    this.sound.playTimeShift();
    this.particles.ring(this.player.pos, isPast ? 0xffd45a : 0x00f0ff, 6, 0.4);
    this.sceneMgr.setBiomeAtmosphere({
      bg: isPast ? 0x221b06 : 0x061513,
      fogDensity: 0.006,
      ambient: isPast ? 0xffe49e : 0x88bbee,
      particleColor: isPast ? 0xffd45a : 0x00f0ff,
      bloom: 0.48,
    });
    if (this.state.floorMesh) {
      this.state.floorMesh.material.color.setHex(isPast ? 0x5c4c22 : 0x112a24);
      this.state.floorMesh.material.emissive.setHex(isPast ? 0x2a2008 : 0x051412);
    }
    this.state.envController?.setEra(isPast);
    this.cb.onPopup(this.player.pos, isPast ? 'ERA: GOLDEN PAST' : 'ERA: RUINED PRESENT', isPast ? '#ffd45a' : '#00f0ff');
    this._syncChronosVisibility();
    this._syncHud();
  }

  _syncChronosVisibility() {
    const ch = this.state.chronos;
    const isPast = ch.era === 'past';
    ch.seeds.forEach((s) => (s.mesh.visible = isPast && !s.collected));
    ch.pots.forEach((pot) => {
      pot.potMesh.visible = true;
      pot.trapMesh.visible = !isPast && pot.planted;
    });
    if (ch.floodPipe) ch.floodPipe.mesh.visible = isPast && !ch.floodPipe.broken;
    if (ch.syncPast) ch.syncPast.mesh.visible = isPast;
    if (ch.syncPres) ch.syncPres.mesh.visible = !isPast;
    this.enemies.forEach((e) => {
      if (e.type === 'chronoguard') e.mesh.visible = !isPast;
    });
  }

  useTongue() {
    const p = this.player;
    if (p.tongueCd > 0) return;
    p.tongueCd = 0.36;
    this.sound.playTongue();

    const origin = p.pos.clone().add(new THREE.Vector3(0, 0.7, 0));
    let dir = new THREE.Vector3().subVectors(this.aimPoint, p.pos).normalize();
    if (this.touchInput.active && !this.touchInput.aimActive) {
      const smartTarget = this._findBestTongueTarget(p.pos);
      if (smartTarget) {
        dir = new THREE.Vector3().subVectors(smartTarget, p.pos).normalize();
      }
    }
    if (this.sceneMgr.camMode === 'sidescroll' && Math.abs(dir.x) > 0.08) {
      p.facing = dir.x >= 0 ? 1 : -1;
      p.aimFaceTimer = 0.25;
    }
    let bestEnd = origin.clone().addScaledVector(dir, 9.5);
    let hitSomething = false;

    // 1. Finale Phase 3 exposed Council Cores!
    if (this.sector.mode === 'finale' && this.state.finale.phase === 3) {
      for (const c of this.state.finale.cores) {
        if (c.ripped) continue;
        if (c.pos.distanceTo(p.pos) < 12 && this._inAimCone(p.pos, dir, c.pos, 0.55)) {
          c.ripped = true;
          c.mesh.visible = false;
          this.state.finale.coresRipped++;
          this.particles.tongueLine(origin, c.pos, 0xff55aa, 0.22);
          this.particles.burst(c.pos, c.color, 26, 10, 0.6, 1.3);
          this.sound.playCritBreak();
          this.sceneMgr.addShake(0.75, 0.28);
          this.cb.onPopup(c.pos, `${c.name} CORE RIPPED!`, '#ffd45a');
          if (this.state.finale.coresRipped >= 4) {
            this._finishGrandFinale();
          }
          return;
        }
      }
    }

    // 2. Levers / Grapple Hooks / Server Cores / Vault Wheels / Titanium Rods
    for (const lev of this.state.levers) {
      if (lev.pulled) continue;
      const lp = new THREE.Vector3(lev.x, lev.y, lev.z);
      if (lp.distanceTo(p.pos) < 12.5 && this._inAimCone(p.pos, dir, lp, 0.45)) {
        this.particles.tongueLine(origin, lp, 0xff55aa, 0.18);
        if (lev.isHook) {
          // Grapple swing across chasm!
          p.pos.set(lev.x + 2.4, lev.y - 2.0, 0);
          p.vel.set(4, 5, 0);
          p.grounded = false;
          this.cb.onPopup(p.pos, 'GRAPPLE ZIP!', '#00f0ff');
        } else {
          lev.pulled = true;
          lev.mesh.material.color.setHex(0x00ff88);
          lev.mesh.material.emissive.setHex(0x00ff88);
          this.particles.burst(lp, 0x00ff88, 14, 6, 0.4);
          this.sound.playCritBreak();
          this.cb.onPopup(lp, 'PULLED!', '#00ff88');
        }
        hitSomething = true;
        break;
      }
    }

    // 3. Nectar nodes (Chapter 6)
    if (!hitSomething) {
      for (const n of this.state.nectarNodes) {
        if (n.collected) continue;
        const np = new THREE.Vector3(n.x, 0.7, n.z);
        if (np.distanceTo(p.pos) < 10 && this._inAimCone(p.pos, dir, np, 0.45)) {
          n.collected = true;
          n.mesh.visible = false;
          this.state.nectar++;
          this.particles.tongueLine(origin, np, 0xff55aa, 0.16);
          this.particles.burst(np, 0xffcc22, 10, 5, 0.3);
          this.sound.playCollect();
          this.cb.onPopup(np, '+1 NECTAR', '#ffcc22');
          hitSomething = true;
          break;
        }
      }
    }

    // 4. Enclave Mirrors & Weights (Chapter 8)
    if (!hitSomething && this.sector.mode === 'enclave_puzzle') {
      for (const m of this.state.enclave.mirrors) {
        const mp = new THREE.Vector3(m.x, 1.0, m.z);
        if (mp.distanceTo(p.pos) < 12 && this._inAimCone(p.pos, dir, mp, 0.45)) {
          m.angle += Math.PI / 4;
          m.mesh.rotation.y = m.angle;
          this.particles.tongueLine(origin, mp, 0xff55aa, 0.16);
          this.sound.playSwitch();
          const diff = Math.abs(Math.atan2(Math.sin(m.angle - m.targetAngle), Math.cos(m.angle - m.targetAngle)));
          if (diff < 0.45) {
            m.aligned = true;
            m.mesh.material.color.setHex(0xffd45a);
            this.cb.onPopup(mp, 'BEAM LOCKED!', '#ffd45a');
          }
          hitSomething = true;
          break;
        }
      }
      for (const w of this.state.enclave.weights) {
        if (w.placed) continue;
        const wp = new THREE.Vector3(w.x, 0.6, w.z);
        if (wp.distanceTo(p.pos) < 12 && this._inAimCone(p.pos, dir, wp, 0.45)) {
          w.placed = true;
          w.x = w.targetX;
          w.z = w.targetZ;
          w.mesh.position.set(w.targetX, 0.6, w.targetZ);
          this.particles.tongueLine(origin, wp, 0xff55aa, 0.16);
          this.sound.playCritBreak();
          this.cb.onPopup(w.mesh.position, 'WEIGHT BALANCED!', '#ffd45a');
          hitSomething = true;
          break;
        }
      }
    }

    // 5. Enemies (crack armor + tongue slap!)
    if (!hitSomething) {
      for (const e of this.enemies) {
        if (e.ally || e.type === 'chronoguard') continue;
        if (e.pos.distanceTo(p.pos) < 9.5 && this._inAimCone(p.pos, dir, e.pos, 0.45)) {
          this.particles.tongueLine(origin, e.pos.clone().setY(0.8), 0xff55aa, 0.16);
          if (e.armor > 0) {
            e.armor = 0;
            this.cb.onPopup(e.pos, 'ARMOR CRACKED!', '#ffaa22');
            this.sound.playCritBreak();
          }
          e.stunTimer = 0.8;
          this._damageEnemy(e, this.hasUpgrade('overcharge') ? 10 : 7, null, true);
          hitSomething = true;
          break;
        }
      }
    }

    // 6. Slurp distant flies
    if (!hitSomething) {
      for (let i = this.flies.length - 1; i >= 0; i--) {
        const f = this.flies[i];
        if (f.pos.distanceTo(p.pos) < 10 && this._inAimCone(p.pos, dir, f.pos, 0.4)) {
          this.particles.tongueLine(origin, f.pos, 0xff55aa, 0.14);
          this._collectFly(i);
          hitSomething = true;
          break;
        }
      }
    }

    if (!hitSomething) {
      this.particles.tongueLine(origin, bestEnd, 0xff55aa, 0.11);
    }
  }

  _findBestTongueTarget(pos) {
    const pickClosest = (candidates, maxDist) => {
      let best = null;
      let bestD = maxDist;
      for (const c of candidates) {
        const d = c.distanceTo(pos);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      return best;
    };

    if (this.sector.mode === 'finale' && this.state.finale.phase === 3) {
      const cores = this.state.finale.cores.filter((c) => !c.ripped).map((c) => c.pos);
      const t = pickClosest(cores, 12);
      if (t) return t;
    }

    const levers = this.state.levers
      .filter((l) => !l.pulled)
      .map((l) => new THREE.Vector3(l.x, l.y, l.z));
    let t = pickClosest(levers, 12.5);
    if (t) return t;

    const nectars = this.state.nectarNodes
      .filter((n) => !n.collected)
      .map((n) => new THREE.Vector3(n.x, 0.7, n.z));
    t = pickClosest(nectars, 10);
    if (t) return t;

    if (this.sector.mode === 'enclave_puzzle') {
      const enclavePts = [
        ...this.state.enclave.mirrors.map((m) => new THREE.Vector3(m.x, 1.0, m.z)),
        ...this.state.enclave.weights.filter((w) => !w.placed).map((w) => new THREE.Vector3(w.x, 0.6, w.z)),
      ];
      t = pickClosest(enclavePts, 12);
      if (t) return t;
    }

    const enemies = this.enemies
      .filter((e) => !e.ally && e.type !== 'chronoguard')
      .map((e) => e.pos);
    t = pickClosest(enemies, 9.5);
    if (t) return t;

    const flies = this.flies.map((f) => f.pos);
    return pickClosest(flies, 10);
  }

  _inAimCone(origin, dir, target, minDot = 0.45) {
    const to = new THREE.Vector3().subVectors(target, origin);
    to.y = 0;
    if (to.lengthSq() < 0.01) return true;
    to.normalize();
    const d = dir.clone();
    d.y = 0;
    d.normalize();
    return d.dot(to) >= minDot;
  }

  _firePower() {
    const p = this.player;
    if (p.fireCd > 0) return;
    if (this.sector.mode === 'dialogue_story') return;

    const rateMult = this.hasUpgrade('rapid_fire') ? 0.58 : 1.0;
    const dmgMult = this.hasUpgrade('overcharge') ? 1.5 : 1.0;
    const isSide = this.sceneMgr.camMode === 'sidescroll';
    const dir = new THREE.Vector3().subVectors(this.aimPoint, p.pos);
    if (!isSide) dir.y = 0;
    else if (Math.abs(this.aimPoint.x - p.pos.x) > 0.15) {
      p.facing = this.aimPoint.x >= p.pos.x ? 1 : -1;
      p.aimFaceTimer = 0.25;
    }
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
    dir.normalize();

    if (this.sector.params.nonLethal) {
      this.cb.onToast('BAZAAR RULE: Use Tongue [RMB / E] to harvest—no firing!');
      p.fireCd = 0.5;
      return;
    }

    if (p.power === 0) {
      // DAGGERS
      p.fireCd = 0.19 * rateMult;
      this.sound.playDagger();
      const count = this.hasUpgrade('volley') ? 3 : 1;
      const spreadAxis = isSide ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.18;
        const d = dir.clone().applyAxisAngle(spreadAxis, spread);
        this._spawnProjectile(p.pos.clone().setY(0.8), d, 24, 7 * dmgMult, 0, POWER_COLORS[0]);
      }
    } else if (p.power === 1) {
      // LIGHTNING (Instant chain arc!)
      p.fireCd = 0.45 * rateMult;
      this.sound.playLightning();
      const maxChain = this.hasUpgrade('chain_lightning') ? 4 : 2;
      let curPos = p.pos.clone().setY(0.9);
      const hitSet = new Set();
      for (let c = 0; c < maxChain; c++) {
        let best = null;
        let bestDist = 13.5;
        for (const e of this.enemies) {
          if (hitSet.has(e) || e.ally || e.type === 'chronoguard') continue;
          const dist = curPos.distanceTo(e.pos);
          if (dist < bestDist) {
            best = e;
            bestDist = dist;
          }
        }
        if (best) {
          hitSet.add(best);
          this.particles.lightningBeam(curPos, best.pos.clone().setY(0.9), POWER_COLORS[1], 0.2);
          this._damageEnemy(best, 9 * dmgMult, 1);
          curPos = best.pos.clone().setY(0.9);
        } else if (this.boss && !hitSet.has(this.boss) && curPos.distanceTo(this.boss.pos) < 15) {
          hitSet.add(this.boss);
          this.particles.lightningBeam(curPos, this.boss.pos.clone().setY(1.2), POWER_COLORS[1], 0.2);
          this._damageBoss(9 * dmgMult, 1);
          break;
        } else if (c === 0) {
          const end = curPos.clone().addScaledVector(dir, 9);
          this.particles.lightningBeam(curPos, end, POWER_COLORS[1], 0.16);
          break;
        }
      }
    } else if (p.power === 2) {
      // INFERNO / FIRE
      p.fireCd = 0.52 * rateMult;
      this.sound.playFire();
      const radius = this.hasUpgrade('inferno') ? 6.5 : 4.6;
      this.particles.ring(p.pos, POWER_COLORS[2], radius, 0.3);
      this.particles.burst(p.pos.clone().setY(0.6), POWER_COLORS[2], 14, 8, 0.35);
      for (const e of [...this.enemies]) {
        if (e.ally) continue;
        if (e.pos.distanceTo(p.pos) <= radius) {
          this._damageEnemy(e, 11 * dmgMult, 2);
        }
      }
      if (this.boss && this.boss.pos.distanceTo(p.pos) <= radius + 1.5) {
        this._damageBoss(11 * dmgMult, 2);
      }
      // Break walls too!
      for (let i = this.state.breakWalls.length - 1; i >= 0; i--) {
        const w = this.state.breakWalls[i];
        if (Math.hypot(w.x - p.pos.x, w.z - p.pos.z) <= radius + 1.5) {
          this._damageWall(i, 3);
        }
      }
    } else {
      // POISON
      p.fireCd = 0.38 * rateMult;
      this.sound.playPoison();
      const spreadAxis = isSide ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      for (let i = -1; i <= 1; i++) {
        const d = dir.clone().applyAxisAngle(spreadAxis, i * 0.25);
        this._spawnProjectile(p.pos.clone().setY(0.75), d, 16, 6 * dmgMult, 3, POWER_COLORS[3], 1.3);
      }
    }
  }

  _spawnProjectile(pos, dir, speed, dmg, powerType, color, life = 1.4) {
    const mesh = new THREE.Mesh(
      getSharedGeometry('proj-octa', () => new THREE.OctahedronGeometry(0.24, 0)),
      getSharedBasicMaterial(color)
    );
    mesh.position.copy(pos);
    this.sceneMgr.fxGroup.add(mesh);
    this.projectiles.push({
      mesh,
      pos: pos.clone(),
      vel: dir.clone().multiplyScalar(speed),
      dmg,
      powerType,
      life,
    });
  }

  _spawnEnemyBullet(pos, dir, speed = 10, color = 0xff3366) {
    const mesh = new THREE.Mesh(
      getSharedGeometry('bullet-sphere', () => new THREE.SphereGeometry(0.26, 6, 6)),
      getSharedBasicMaterial(color)
    );
    mesh.position.copy(pos);
    this.sceneMgr.fxGroup.add(mesh);
    this.enemyBullets.push({
      mesh,
      pos: pos.clone(),
      vel: dir.clone().multiplyScalar(speed),
      life: 3.5,
    });
  }

  // ==================== UPDATE LOOP ====================
  update(dt) {
    if (this.showcaseHero) {
      this.showcaseHero.rotation.y += dt * 0.45;
      this.showcaseElapsed = (this.showcaseElapsed || 0) + dt;
      this.showcaseEnvCtrl?.update(dt, this.showcaseElapsed);
      this.sceneMgr.updateCamera(dt, this._zero);
      this.sceneMgr.render();
      return;
    }
    if (!this.running) {
      this.sceneMgr.render();
      return;
    }
    if (this.paused) {
      this.sceneMgr.render();
      return;
    }

    const clampedDt = Math.min(dt, 0.05);
    this.state.elapsed += clampedDt;

    this._updateAim();
    this._updatePlayer(clampedDt);
    this._updateWorldMechanics(clampedDt);
    this._updateProjectiles(clampedDt);
    this._updateEnemies(clampedDt);
    this._updateBoss(clampedDt);
    this._updateFlies(clampedDt);
    this.particles.update(clampedDt);
    this.state.envController?.update(clampedDt, this.state.elapsed);

    if (this.state.comboTimer > 0) {
      this.state.comboTimer -= clampedDt;
      if (this.state.comboTimer <= 0) this.state.combo = 1.0;
    }

    const isFinalePhase2 = this.sector.mode === 'finale' && this.state.finale.phase === 2;
    const sideLeadX =
      this.sceneMgr.camMode === 'sidescroll'
        ? isFinalePhase2
          ? 0
          : (this.player.facing || 1) * 2.4
        : 0;
    this.sceneMgr.updateCamera(clampedDt, this.player.pos, sideLeadX);
    this.sceneMgr.render();
    this._syncHud(clampedDt);
  }

  _updateAim() {
    const p = this.player;
    const isSide = this.sceneMgr.camMode === 'sidescroll';

    if (this.touchInput.active) {
      const aimMag = Math.hypot(this.touchInput.aimX, this.touchInput.aimY);
      if (this.touchInput.aimActive && aimMag > 0.12) {
        const ax = this.touchInput.aimX / aimMag;
        const ay = this.touchInput.aimY / aimMag;
        if (isSide) {
          this.aimPoint.set(p.pos.x + ax * 7, Math.max(0.2, p.pos.y + 0.8 - ay * 6), p.pos.z);
        } else {
          this.aimPoint.set(p.pos.x + ax * 7.5, p.pos.y + 0.5, p.pos.z + ay * 7.5);
          this.touchInput.lastDirX = ax;
          this.touchInput.lastDirZ = ay;
        }
      } else if (isSide) {
        this.aimPoint.set(p.pos.x + (p.facing || 1) * 7, p.pos.y + 0.8, p.pos.z);
      } else {
        this.aimPoint.set(
          p.pos.x + this.touchInput.lastDirX * 7.5,
          p.pos.y + 0.5,
          p.pos.z + this.touchInput.lastDirZ * 7.5
        );
      }
    } else {
      this.aimPoint = this.sceneMgr.getAimPoint(this.mouseNdc.x, this.mouseNdc.y, p.pos);
    }

    if (isSide) {
      p.reticle.visible = !(this.sector.mode === 'finale' && this.state.finale.phase === 2);
      p.reticle.rotation.x = 0;
      p.reticle.position.set(this.aimPoint.x, Math.max(0.2, this.aimPoint.y), p.pos.z);
    } else {
      p.reticle.visible = true;
      p.reticle.rotation.x = -Math.PI / 2;
      p.reticle.position.set(this.aimPoint.x, Math.max(0.08, p.pos.y + 0.08), this.aimPoint.z);
    }
    if (this.mouseDown || this.keys['KeyJ'] || this.touchInput.firing) {
      this._firePower();
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.tongueCd = Math.max(0, p.tongueCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.aimFaceTimer = Math.max(0, p.aimFaceTimer - dt);

    const isSide = this.sceneMgr.camMode === 'sidescroll';
    const isHorsefly = this.sector.mode === 'horsefly';

    // Movement input
    const kbX = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const kbZ = (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) - (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0);
    const moveX = THREE.MathUtils.clamp(kbX + this.touchInput.moveX, -1, 1);
    const moveZ = THREE.MathUtils.clamp(kbZ + this.touchInput.moveZ, -1, 1);

    if (isSide && p.aimFaceTimer <= 0) {
      if (Math.abs(moveX) > 0.15) {
        p.facing = moveX > 0 ? 1 : -1;
        this.mouseAimActive = false;
      } else if (this.mouseAimActive && Math.abs(this.aimPoint.x - p.pos.x) > 0.6) {
        p.facing = this.aimPoint.x >= p.pos.x ? 1 : -1;
      }
    }

    let speed = (isHorsefly ? 15.2 : 8.8) * (this.hasUpgrade('wings') ? 1.28 : 1.0);
    if (this.state.glitch.activeMutator === 'HYPER_SPEED') speed *= 1.45;

    // Ash slow zone
    for (const sz of this.state.slowZones) {
      if (p.pos.y < 0.4 && Math.abs(p.pos.x - sz.x) < sz.w / 2 && Math.abs(p.pos.z - sz.z) < sz.d / 2) {
        speed *= 0.5;
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
    } else if (isSide) {
      p.vel.x = moveX * speed;
      p.vel.z = 0;
      if ((this.keys['KeyW'] || this.keys['ArrowUp'] || this.touchInput.moveZ < -0.55) && p.grounded) {
        this.jump();
      }
    } else {
      const mLen = Math.hypot(moveX, moveZ);
      if (mLen > 0.01) {
        const scale = mLen > 1 ? 1 / mLen : 1;
        p.vel.x = moveX * scale * speed;
        p.vel.z = moveZ * scale * speed;
        if (!this.touchInput.aimActive && mLen > 0.15) {
          this.touchInput.lastDirX = moveX / mLen;
          this.touchInput.lastDirZ = moveZ / mLen;
        }
      } else {
        const damp = Math.exp(-18 * dt);
        p.vel.x *= damp;
        p.vel.z *= damp;
      }
    }

    // Conveyors & wind gusts
    for (const c of this.state.conveyors) {
      if (Math.abs(p.pos.x - c.x) < c.w / 2 && Math.abs(p.pos.z - c.z) < c.d / 2) {
        p.pos.x += c.fx * dt;
        p.pos.z += c.fz * dt;
      }
    }
    if (this.sector.params.windGusts) {
      p.pos.x += Math.sin(this.state.elapsed * 1.4) * 3.2 * dt;
    }

    // Gravity
    const grav = this.state.glitch.activeMutator === 'LOW_GRAV' ? 12 : isHorsefly ? 10 : 25;
    p.vel.y -= grav * dt;

    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.pos.z += p.vel.z * dt;
    if (isSide) {
      p.pos.z = 0;
      p.vel.z = 0;
    }

    // Ground & Platform Collision
    let supported = false;
    if (isSide) {
      for (const sp of this.state.sidePlatforms) {
        if (Math.abs(p.pos.x - sp.x) <= sp.w / 2 + 0.35) {
          if (p.pos.y <= sp.y + 0.15 && p.pos.y >= sp.y - 1.1 && p.vel.y <= 0) {
            p.pos.y = sp.y;
            p.vel.y = 0;
            p.grounded = true;
            supported = true;
          }
        }
      }
      if (!supported && p.pos.y < -6) {
        this._respawnFromPit();
      }
      const rx = this.state.bounds?.rx || 18;
      p.pos.x = THREE.MathUtils.clamp(p.pos.x, -rx, rx);
    } else if (isHorsefly) {
      if (p.pos.y < 0.7) {
        p.pos.y = 0.7;
        p.vel.y = 0;
        p.grounded = true;
      }
      this._clampToBounds(p.pos, 1.0);
    } else {
      for (const pl of this.state.platforms) {
        if (pl.fallen || pl.visible === false) continue;
        if (Math.abs(p.pos.x - pl.x) <= pl.w / 2 + 0.35 && Math.abs(p.pos.z - pl.z) <= pl.d / 2 + 0.35) {
          if (p.pos.y <= pl.y + 0.2 && p.pos.y >= pl.y - 1.2 && p.vel.y <= 0) {
            p.pos.y = pl.y;
            p.vel.y = 0;
            p.grounded = true;
            supported = true;
            if (pl.kind === 'sinking' || pl.kind === 'crumble') {
              pl.triggered = true;
            }
          }
        }
      }
      if (!supported && p.pos.y < -3.2) {
        this._respawnFromPit();
      }
      if (this.state.platforms.length <= 2) {
        this._clampToBounds(p.pos, 0.7);
      }
    }

    // Bounce pads
    for (const bp of this.state.bouncePads) {
      if (Math.hypot(p.pos.x - bp.x, p.pos.z - bp.z) < 1.15 && Math.abs(p.pos.y - bp.y) < 0.7) {
        p.vel.y = bp.boost;
        p.grounded = false;
        this.sound.playJump();
      }
    }

    // Obstacle pushout
    for (const ob of this.state.obstacles) {
      const dx = p.pos.x - ob.x;
      const dz = p.pos.z - ob.z;
      const dist = Math.hypot(dx, dz);
      const minD = ob.r + 0.55;
      if (dist < minD && dist > 0.001 && p.pos.y < 2.2) {
        p.pos.x = ob.x + (dx / dist) * minD;
        p.pos.z = ob.z + (dz / dist) * minD;
      }
    }
    if (isSide) {
      p.pos.z = 0;
      p.vel.z = 0;
    }

    // Hazard zones
    for (const hz of this.state.hazardZones) {
      if (p.pos.y < 0.35 && Math.hypot(p.pos.x - hz.x, p.pos.z - hz.z) < hz.r) {
        this._damagePlayer(hz.dps * dt);
      }
    }

    // Poison trail upgrade
    if (this.hasUpgrade('poison_trail') && Math.hypot(p.vel.x, p.vel.z) > 2) {
      p.trailTimer += dt;
      if (p.trailTimer >= 0.25) {
        p.trailTimer = 0;
        this.particles.poisonPuff(p.pos, 0xcc22ff, 1.0);
        for (const e of [...this.enemies]) {
          if (!e.ally && e.pos.distanceTo(p.pos) < 2.5) this._damageEnemy(e, 2.5, 3);
        }
      }
    }

    // Sync mesh & rotation
    p.mesh.position.copy(p.pos);
    if (!isSide) {
      const lookAngle = Math.atan2(this.aimPoint.x - p.pos.x, this.aimPoint.z - p.pos.z);
      p.mesh.rotation.y = lookAngle;
    } else {
      const targetYaw = p.facing >= 0 ? Math.PI / 2 : -Math.PI / 2;
      const cur = Math.atan2(Math.sin(p.mesh.rotation.y), Math.cos(p.mesh.rotation.y));
      const diff =
        Math.abs(cur) <= Math.PI / 2 + 0.05
          ? targetYaw - cur
          : Math.atan2(Math.sin(targetYaw - cur), Math.cos(targetYaw - cur));
      p.mesh.rotation.y = cur + diff * (1 - Math.exp(-22 * dt));
    }

    // Animate wings / horsefly / shield
    const parts = p.mesh.userData.parts;
    if (parts.horsefly && parts.horsefly.visible) {
      const flap = Math.sin(this.state.elapsed * 26) * 0.3;
      parts.horseflyWings[0].rotation.z = flap;
      parts.horseflyWings[1].rotation.z = -flap;
    }
    if (parts.halo) parts.halo.rotation.z += dt * 1.8;
    if (parts.shield) parts.shield.rotation.z -= dt * 1.4;
  }

  _clampToBounds(pos, margin = 0.7) {
    const b = this.state.bounds;
    if (!b) return;
    if (b.shape === 'circle') {
      const maxR = Math.max(2, b.rx - margin);
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > maxR && dist > 0.0001) {
        const s = maxR / dist;
        pos.x *= s;
        pos.z *= s;
      }
    } else {
      const mx = Math.max(2, b.rx - margin);
      const mz = Math.max(2, b.rz - margin);
      pos.x = THREE.MathUtils.clamp(pos.x, -mx, mx);
      pos.z = THREE.MathUtils.clamp(pos.z, -mz, mz);
    }
  }

  _respawnFromPit() {
    if (this.sceneMgr.camMode === 'sidescroll' && this.sector.mode === 'finale') {
      this.player.pos.set(0, 0.5, 0);
    } else {
      this.player.pos.copy(this.state.spawnPos);
    }
    this.player.vel.set(0, 0, 0);
    this._damagePlayer(15);
    this.cb.onPopup(this.player.pos, 'RESPAWNED!', '#ffaa22');
  }

  _updateWorldMechanics(dt) {
    const p = this.player;
    const s = this.state;

    // Moving / sinking / pulsing / crumbling platforms
    for (const pl of s.platforms) {
      if (pl.kind === 'moving') {
        pl.x = pl.baseX + Math.sin(s.elapsed * 1.5 + pl.idx) * 3.5;
        pl.mesh.position.x = pl.x;
      } else if (pl.kind === 'sinking' && pl.triggered && !pl.fallen) {
        pl.timer += dt;
        pl.mesh.position.y = -0.28 - pl.timer * 0.4;
        if (pl.timer > 1.8) {
          pl.fallen = true;
          pl.mesh.visible = false;
          setTimeout(() => {
            pl.fallen = false;
            pl.triggered = false;
            pl.timer = 0;
            pl.mesh.position.y = -0.28;
            pl.mesh.visible = true;
          }, 2600);
        }
      } else if (pl.kind === 'pulsing') {
        const cycle = Math.sin(s.elapsed * 1.6 + pl.idx * 0.8);
        pl.visible = cycle > -0.35;
        pl.mesh.visible = pl.visible;
      } else if (pl.kind === 'crumble' && pl.triggered && !pl.fallen) {
        pl.timer += dt * (this.sector.params.crumbleRate || 1.5);
        pl.mesh.material.color.setHex(0xff5522);
        if (pl.timer > 1.1) {
          pl.fallen = true;
          pl.mesh.visible = false;
        }
      }
    }

    // Terminals
    for (const t of s.terminals) {
      if (t.done) continue;
      if (Math.hypot(p.pos.x - t.x, p.pos.z - t.z) < 2.2) {
        t.progress += dt * 0.7;
        t.mesh.rotation.y += dt * 4;
        if (t.progress >= 1) {
          t.done = true;
          t.mesh.material.color.setHex(0x00ff88);
          t.pillar.material.emissive.setHex(0x00ff88);
          this.sound.playCritBreak();
          this.cb.onPopup(new THREE.Vector3(t.x, 1.5, t.z), 'NODE HACKED!', '#00ff88');
        }
      }
    }

    // Switches
    for (const sw of s.switches) {
      if (sw.active) continue;
      if (Math.hypot(p.pos.x - sw.x, p.pos.z - sw.z) < 1.55) {
        sw.active = true;
        sw.mesh.material.color.setHex(0x00ff88);
        sw.mesh.material.emissive.setHex(0x00ff88);
        this.sound.playSwitch();
        this.cb.onPopup(new THREE.Vector3(sw.x, 1.2, sw.z), 'SWITCH LOCKED!', '#00ff88');
        if (sw.killsPatrol) {
          const alive = this.enemies.find((e) => !e.ally);
          if (alive) this._damageEnemy(alive, 999, null, true);
        }
      }
    }

    // Steam Jets & Searchlights & Crushers
    for (const sj of s.steamJets) {
      const active = Math.sin(s.elapsed * 2.2 + sj.phase) > 0;
      sj.mesh.visible = active;
      if (active && Math.abs(p.pos.x - sj.x) < 0.7 && p.pos.y < 2.6) {
        this._damagePlayer(18 * dt);
      }
    }
    for (const sl of s.searchlights) {
      sl.x = sl.baseX + Math.sin(s.elapsed * 1.4 + sl.phase) * 3.2;
      sl.mesh.position.x = sl.x;
      if (Math.abs(p.pos.x - sl.x) < 1.3 && p.pos.y < 3.2) {
        this._damagePlayer(32 * dt);
      }
    }
    for (const cr of s.crushers) {
      const h = 1.1 + Math.abs(Math.sin(s.elapsed * 1.8 + cr.phase)) * 2.8;
      cr.mesh.position.y = h;
      if (h < 1.3 && Math.hypot(p.pos.x - cr.x, p.pos.z - cr.z) < 1.7) {
        this._damagePlayer(45 * dt);
      }
    }

    // Siren stealth (Sector 2.8)
    if (this.sector.params.sirenStealth) {
      s.stealth.sirenTimer -= dt;
      if (s.stealth.sirenTimer <= 0) {
        s.stealth.sirenActive = !s.stealth.sirenActive;
        s.stealth.sirenTimer = s.stealth.sirenActive ? 4.0 : 3.0;
        this.cb.onToast(s.stealth.sirenActive ? 'SIREN BLARING: MOVE NOW!' : 'SILENT PHASE: FREEZE!');
      }
      if (!s.stealth.sirenActive && Math.hypot(p.vel.x, p.vel.z) > 2.5) {
        this._damagePlayer(20 * dt);
      }
    }

    // Chronos Era Mechanics
    if (this.sector.mode === 'chronos') {
      const ch = s.chronos;
      if (ch.riftMesh) ch.riftMesh.rotation.z += dt * 2;
      if (ch.era === 'past') {
        for (const sd of ch.seeds) {
          if (!sd.collected && Math.hypot(p.pos.x - sd.x, p.pos.z - sd.z) < 1.6) {
            sd.collected = true;
            sd.mesh.visible = false;
            ch.seedsHeld++;
            this.sound.playCollect();
            this.cb.onPopup(p.pos, 'VENUS SEED ACQUIRED!', '#ffd45a');
          }
        }
        for (const pot of ch.pots) {
          if (!pot.planted && Math.hypot(p.pos.x - pot.x, p.pos.z - pot.z) < 1.8) {
            if (ch.seedsHeld > 0 || !this.sector.params.seedCount) {
              if (ch.seedsHeld > 0) ch.seedsHeld--;
              pot.planted = true;
              pot.potMesh.material.emissive.setHex(0x00ff88);
              this.sound.playCritBreak();
              this.cb.onPopup(new THREE.Vector3(pot.x, 1, pot.z), 'SEED PLANTED! SHIFT TO PRESENT [T]', '#00ff88');
            }
          }
        }
        if (ch.floodPipe && !ch.floodPipe.broken && Math.hypot(p.pos.x - ch.floodPipe.x, p.pos.z - ch.floodPipe.z) < 2.4) {
          ch.floodPipe.broken = true;
          ch.floodPipe.mesh.visible = false;
          this.sound.playCritBreak();
          this.cb.onPopup(p.pos, 'PIPE SHATTERED! SHIFT TO PRESENT [T]', '#00f0ff');
        }
        if (ch.syncPast && Math.hypot(p.pos.x - ch.syncPast.x, p.pos.z - ch.syncPast.z) < 1.8) {
          ch.syncPast.hitAt = s.elapsed;
          this.cb.onPopup(p.pos, 'PAST LEVER PULLED! SHIFT TO PRESENT!', '#ffd45a');
        }
      } else {
        // Present Venus Fly Traps devour immune Chrono-Guards!
        for (const pot of ch.pots) {
          if (!pot.planted) continue;
          pot.trapMesh.visible = true;
          for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.type === 'chronoguard' && Math.hypot(e.pos.x - pot.x, e.pos.z - pot.z) < 3.4) {
              this.particles.burst(e.pos, 0xff2266, 20, 8, 0.5);
              this.sound.playCritBreak();
              this.cb.onPopup(e.pos, 'VENUS TRAP DEVOURED GUARD!', '#00ff88');
              this.sceneMgr.entityGroup.remove(e.mesh);
              disposeObject(e.mesh);
              this.enemies.splice(i, 1);
              s.kills++;
            }
          }
        }
        if (ch.syncPres && !ch.syncPres.done && Math.hypot(p.pos.x - ch.syncPres.x, p.pos.z - ch.syncPres.z) < 1.8) {
          if (ch.syncPast && s.elapsed - ch.syncPast.hitAt < 10) {
            ch.syncPres.done = true;
            this.sound.playCritBreak();
            this._completeSector();
          } else {
            this.cb.onToast('Pull Past lever first [T] within 10s!');
          }
        }
      }
    }

    // Market Stalls (6.2, 6.4, 6.8, 11.6)
    for (const n of s.nectarNodes) {
      if (n.collected) continue;
      if (n.speed) {
        n.x += n.speed * dt;
        const wrapX = Math.max(11, this.state.bounds.rx - 3);
        if (n.x > wrapX) n.x = -wrapX;
        n.mesh.position.x = n.x;
      }
      if (Math.hypot(p.pos.x - n.x, p.pos.z - n.z) < 1.45) {
        n.collected = true;
        n.mesh.visible = false;
        s.nectar++;
        this.sound.playCollect();
        this.cb.onPopup(p.pos, '+1 NECTAR', '#ffcc22');
      }
    }
    for (const st of s.stalls) {
      if (st.paid) continue;
      if (Math.hypot(p.pos.x - st.x, p.pos.z - st.z) < 2.2 && s.nectar >= 2) {
        st.paid = true;
        s.nectar -= 2;
        st.mesh.material.color.setHex(0x00ff88);
        this.sound.playCritBreak();
        this.cb.onPopup(st.mesh.position, 'DEAL CLOSED!', '#00ff88');
        if (this.sector.params.bribeAllies) {
          for (let i = 0; i < 2; i++) {
            const ally = this._spawnEnemy('mercenary', st.mesh.position.clone());
            ally.ally = true;
            this.cb.onPopup(st.mesh.position, 'MERCENARY HIRED!', '#00ff88');
          }
        }
      }
    }

    // Zapper Grid (Chapter 7 & 11.5)
    if (this.sector.mode === 'zapper') {
      for (const py of s.zapperPylons) {
        if (!py.active && Math.hypot(p.pos.x - py.x, p.pos.z - py.z) < 1.8) {
          py.active = true;
          py.mesh.material.color.setHex(0x00ffff);
          py.mesh.material.emissive.setHex(0x00ffff);
          this.sound.playCritBreak();
          this.cb.onPopup(py.mesh.position, 'PYLON WIRED!', '#00ffff');
        }
      }
      // Draw & check electric fences between active pylons
      const actives = s.zapperPylons.filter((x) => x.active);
      if (actives.length >= 2) {
        for (let i = 0; i < actives.length; i++) {
          const a = actives[i];
          const b = actives[(i + 1) % actives.length];
          if (Math.random() < 0.25) {
            this.particles.lightningBeam(new THREE.Vector3(a.x, 1.1, a.z), new THREE.Vector3(b.x, 1.1, b.z), 0x00ffff, 0.12);
          }
          // Check enemies near segment a-b
          for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
            const e = this.enemies[ei];
            if (e.ally) continue;
            if (this._distToSegment2D(e.pos.x, e.pos.z, a.x, a.z, b.x, b.z) < 1.1) {
              this.particles.burst(e.pos, 0x00ffff, 14, 7, 0.35);
              this.sound.playLightning();
              this.cb.onPopup(e.pos, 'ZAPPED!', '#00ffff');
              this.sceneMgr.entityGroup.remove(e.mesh);
              disposeObject(e.mesh);
              this.enemies.splice(ei, 1);
              s.zapperKills++;
            }
          }
        }
      }
      // Keep spawning swarm bugs until goal!
      if (this.sector.params.swarmGoal && this.enemies.length < 6 && s.zapperKills < this.sector.params.swarmGoal) {
        this._spawnEnemy('scavenger', this._randomEdgePos(Math.max(12, this.state.bounds.rx - 2.5)));
      }
    }

    // Horsefly Flight Rings
    if (this.sector.mode === 'horsefly') {
      for (const r of s.flightRings) {
        if (!r.passed && Math.hypot(p.pos.x - r.x, p.pos.z - r.z) < 3.4) {
          r.passed = true;
          r.mesh.material.color.setHex(0xffd45a);
          this.sound.playCollect();
          this.cb.onPopup(p.pos, 'CHECKPOINT!', '#00ffaa');
        }
      }
    }

    // Glitch Mutators (Chapter 9)
    if (this.sector.params.glitchCycle) {
      s.glitch.timer -= dt;
      if (s.glitch.timer <= 0) {
        s.glitch.timer = 14;
        const muts = ['LOW_GRAV', 'HYPER_SPEED', 'OVERCLOCK'];
        s.glitch.activeMutator = muts[Math.floor(Math.random() * muts.length)];
        this.sound.playTimeShift();
        this.cb.onToast(`SYSTEM GLITCH: ${s.glitch.activeMutator}`);
      }
      if (this.sector.params.cameraChaos) {
        this.sceneMgr.cameraRollOffset = Math.sin(s.elapsed * 0.9) * 0.08;
      }
    }

    // Upgrade Pickups
    for (const up of s.upgradePickups) {
      if (up.collected) continue;
      up.mesh.rotation.y += dt * 2.5;
      if (Math.hypot(p.pos.x - up.x, p.pos.z - up.z) < 1.6) {
        up.collected = true;
        up.mesh.visible = false;
        this.equippedUpgrades.add(up.id);
        this.sound.playClear();
        const uDef = UPGRADES.find((u) => u.id === up.id);
        this.cb.onPopup(p.pos, `MODULE FOUND: ${uDef ? uDef.name : up.id}`, '#00ffaa');
        this.cb.onUpgradeFound(up.id);
      }
    }

    // Exit Portal Check & Win Condition Check
    this._checkSectorCompletion(dt);
  }

  _distToSegment2D(px, pz, x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const l2 = dx * dx + dz * dz;
    if (l2 === 0) return Math.hypot(px - x1, pz - z1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
    return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
  }

  _checkSectorCompletion(dt = 0.016) {
    if (this.state.cleared || this.classicState.active) return;
    const m = this.sector.mode;
    const p = this.sector.params || {};
    const s = this.state;

    // Unlock exit portal if switches/terminals/levers done
    if (s.exitPortal && s.exitPortal.locked) {
      const swDone = s.switches.length === 0 || s.switches.every((x) => x.active);
      const levDone = s.levers.length === 0 || s.levers.every((x) => x.pulled || x.isHook);
      const pipeDone = !s.chronos.floodPipe || s.chronos.floodPipe.broken;
      if (swDone && levDone && pipeDone) {
        s.exitPortal.locked = false;
        s.exitPortal.ring.material.color.setHex(s.exitPortal.color);
        s.exitPortal.core.material.color.setHex(s.exitPortal.color);
        this.cb.onToast('EXIT PORTAL UNLOCKED!');
      }
    }

    if (s.exitPortal && !s.exitPortal.locked) {
      s.exitPortal.ring.rotation.z += 2.4 * dt;
      const d = Math.hypot(this.player.pos.x - s.exitPortal.x, this.player.pos.z - s.exitPortal.z);
      if (d < 1.8 && Math.abs(this.player.pos.y - s.exitPortal.y) < 2.2) {
        this._completeSector();
        return;
      }
    }

    const hostilesAlive = this.enemies.filter((e) => !e.ally && e.type !== 'chronoguard').length;

    if (m === 'purge' || m === 'glitch_arena') {
      if (hostilesAlive === 0) this._completeSector();
    } else if (m === 'terminal') {
      if (s.terminals.every((t) => t.done) && hostilesAlive === 0) this._completeSector();
    } else if (m === 'switches') {
      if (s.switches.every((sw) => sw.active) && (!s.exitPortal || s.exitPortal.locked === false) && !s.exitPortal) {
        this._completeSector();
      }
    } else if (m === 'tongue_cross') {
      if (s.levers.every((l) => l.pulled) && !s.exitPortal) this._completeSector();
    } else if (m === 'market') {
      const nGoal = p.nectarGoal || p.conveyorSort || 6;
      const stallsOk = s.stalls.length === 0 || s.stalls.every((st) => st.paid);
      if (s.nectar >= nGoal && stallsOk && (!p.bribeAllies || hostilesAlive === 0)) this._completeSector();
    } else if (m === 'zapper') {
      if (p.swarmGoal ? s.zapperKills >= p.swarmGoal : s.zapperPylons.every((py) => py.active)) {
        this._completeSector();
      }
    } else if (m === 'horsefly') {
      const ringsOk = s.flightRings.length === 0 || s.flightRings.every((r) => r.passed);
      const rodsOk = s.levers.length === 0 || s.levers.every((l) => l.pulled);
      const huntOk = !p.huntCount || hostilesAlive === 0;
      if (ringsOk && rodsOk && huntOk) this._completeSector();
    } else if (m === 'enclave_puzzle') {
      const mOk = s.enclave.mirrors.length === 0 || s.enclave.mirrors.every((x) => x.aligned);
      const wOk = s.enclave.weights.length === 0 || s.enclave.weights.every((x) => x.placed);
      if (mOk && wOk) this._completeSector();
    } else if (m === 'chronos') {
      const chronoAlive = this.enemies.filter((e) => e.type === 'chronoguard').length;
      if (p.seedCount && s.chronos.seeds.every((x) => x.collected)) this._completeSector();
      else if (p.pots && chronoAlive === 0 && hostilesAlive === 0 && !p.floodPipe) this._completeSector();
    }
  }

  _completeSector() {
    if (this.state.cleared) return;
    this.state.cleared = true;
    this.running = false;
    this.sound.playClear();

    const finish = () => {
      this.cb.onClear({
        sector: this.sector,
        elapsed: this.state.elapsed,
        deaths: this.state.deaths,
        biomass: this.state.biomass,
        upgradeDrop: this.sector.params.upgradePickup || null,
      });
    };

    if (this.sector.outro) {
      this.cb.onDialogue(this.sector.outro, finish);
    } else {
      finish();
    }
  }

  _finishGrandFinale() {
    if (this.state.cleared) return;
    this.state.cleared = true;
    this.running = false;
    this.sound.playClear();
    this.cb.onEnding();
  }

  // ==================== PROJECTILES, ENEMIES, BOSS ====================
  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);

      let hit = pr.life <= 0;

      // Hit breakable walls
      if (!hit) {
        for (let wi = this.state.breakWalls.length - 1; wi >= 0; wi--) {
          const w = this.state.breakWalls[wi];
          if (Math.abs(pr.pos.x - w.x) < w.w / 2 + 0.3 && Math.abs(pr.pos.z - w.z) < w.d / 2 + 0.3) {
            this._damageWall(wi, 1);
            hit = true;
            break;
          }
        }
      }

      // Hit enemies
      if (!hit) {
        const ppx = pr.pos.x, ppy = pr.pos.y - 0.8, ppz = pr.pos.z;
        for (const e of this.enemies) {
          if (e.ally) continue;
          const dx = ppx - e.pos.x, dz = ppz - e.pos.z;
          if (dx * dx + ppy * ppy + dz * dz < 1.21) {
            this._damageEnemy(e, pr.dmg, pr.powerType);
            hit = true;
            break;
          }
        }
      }

      // Hit boss
      if (!hit && this.boss && !this.boss.burrowed) {
        const bx = pr.pos.x - this.boss.pos.x, by = pr.pos.y - 1.2, bz = pr.pos.z - this.boss.pos.z;
        if (bx * bx + by * by + bz * bz < 4.41) {
          this._damageBoss(pr.dmg, pr.powerType);
          hit = true;
        }
      }

      if (hit) {
        this.sceneMgr.fxGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Enemy bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.life -= dt;
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);

      let hit = b.life <= 0;
      const qx = b.pos.x - this.player.pos.x, qy = b.pos.y - 0.8, qz = b.pos.z - this.player.pos.z;
      if (!hit && qx * qx + qy * qy + qz * qz < 0.7225) {
        this._damagePlayer(12);
        hit = true;
      }
      if (hit) {
        this.sceneMgr.fxGroup.remove(b.mesh);
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  _damageWall(idx, amt) {
    const w = this.state.breakWalls[idx];
    w.hp -= amt;
    this.particles.burst(w.mesh.position, 0xffaa22, 6, 5, 0.25);
    if (w.hp <= 0) {
      this.sceneMgr.worldGroup.remove(w.mesh);
      disposeObject(w.mesh);
      this.state.breakWalls.splice(idx, 1);
      this.sound.playCritBreak();
    }
  }

  _damageEnemy(e, rawDmg, powerType, ignoreShield = false) {
    if (e.type === 'chronoguard') {
      this.cb.onPopup(e.pos, 'IMMUNE! USE VENUS TRAP', '#ffd45a');
      return;
    }

    let mult = 1.0;
    if (e.armor > 0 && !ignoreShield) {
      e.armor--;
      this.particles.burst(e.pos, 0xaaaaaa, 6, 4, 0.2);
      this.cb.onPopup(e.pos, 'ARMOR HIT!', '#d0d8e8');
      return;
    }
    if (!ignoreShield && powerType !== null && e.vuln === powerType) {
      mult = 2.6;
      this.particles.burst(e.pos, POWER_COLORS[powerType], 12, 7, 0.35);
      this.cb.onPopup(e.pos, 'RESONANT!', '#00ffaa');
    } else {
      this.particles.burst(e.pos, 0xffffff, 5, 4, 0.2);
    }

    e.hp -= rawDmg * mult;
    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);
      this.sceneMgr.entityGroup.remove(e.mesh);
      disposeObject(e.mesh);
      this.particles.burst(e.pos, 0x00ff88, 16, 7, 0.45);
      this._spawnFly(e.pos.clone().setY(0.75));
      this.state.kills++;
      this.state.combo = Math.min(5.0, +(this.state.combo + 0.2).toFixed(1));
      this.state.comboTimer = 4.0;
      this.sound.playCritBreak();
    }
  }

  _damageBoss(rawDmg, powerType) {
    const b = this.boss;
    if (!b) return;
    if (this.sector.mode === 'finale' && this.state.finale.phase !== 1) return;

    const isWeak = powerType === b.vuln;
    const dmg = isWeak ? rawDmg * 2.2 : rawDmg * 0.45;
    b.hp -= dmg;
    this.particles.burst(b.pos.clone().setY(1.2), isWeak ? POWER_COLORS[b.vuln] : 0x888888, isWeak ? 12 : 4, 6, 0.3);
    if (isWeak) this.cb.onPopup(b.pos, 'WEAKPOINT!', '#00ffaa');

    // Finale Phase 1 -> Phase 2 transition at 50% HP!
    if (this.sector.mode === 'finale' && this.state.finale.phase === 1 && b.hp <= b.maxHp * 0.5) {
      this._startFinalePhase2();
      return;
    }

    if (b.hp <= 0) {
      if (b.backToBackLeft > 0) {
        b.hp = b.backToBackLeft;
        b.maxHp = b.backToBackLeft;
        b.backToBackLeft = 0;
        b.name = 'MIRROR CLONE BETA';
        this.cb.onToast('SECOND CLONE DEPLOYED!');
        return;
      }
      this.particles.burst(b.pos, 0xffd45a, 34, 12, 0.7, 1.4);
      this.sceneMgr.addShake(0.8, 0.35);
      this.sceneMgr.entityGroup.remove(b.mesh);
      disposeObject(b.mesh);
      this.boss = null;

      if (this.classicState.active) {
        this._handleClassicBossKill();
      } else {
        this._completeSector();
      }
    }
  }

  _handleClassicBossKill() {
    this.classicState.wave++;
    this.classicState.bossSpawned = false;
    this.classicState.biomassGoal += 20;
    this.paused = true;
    const pool = UPGRADES.filter((u) => !this.hasUpgrade(u.id));
    const choices = (pool.length ? pool : UPGRADES).sort(() => Math.random() - 0.5).slice(0, 3);
    this.cb.onDraft(choices, (pickedId) => {
      if (pickedId) this.equippedUpgrades.add(pickedId);
      this.paused = false;
      for (let i = 0; i < 6 + this.classicState.wave * 2; i++) {
        this._spawnEnemy(i % 3 === 0 ? 'armored' : 'frog', this._randomEdgePos(Math.max(13, this.state.bounds.rx - 2.5)));
      }
    });
  }

  _damagePlayer(amount) {
    if (this.player.invulnTimer > 0) return;
    const red = this.hasUpgrade('plating') ? 0.75 : 1.0;
    this.player.hp -= amount * red;
    this.state.damageTaken += amount * red;
    if (amount >= 5) {
      this.player.invulnTimer = 0.45;
      this.sound.playHit();
      this.sceneMgr.addShake(0.4, 0.16);
    }
    if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.state.deaths++;
      this.running = false;
      this.cb.onFail(this.sector, this.classicState.active);
    }
  }

  _updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        continue;
      }

      // Cycling knights (Sector 11.7)
      if (this.sector.params.cyclingEnemies) {
        e.vulnTimer -= dt;
        if (e.vulnTimer <= 0) {
          e.vulnTimer = 7;
          e.vuln = (e.vuln + 1) % 4;
          if (e.mesh.userData.vulnRing) e.mesh.userData.vulnRing.material.color.setHex(POWER_COLORS[e.vuln]);
        }
      }

      if (e.mesh.userData.rotor) e.mesh.userData.rotor.rotation.y += dt * 18;
      if (e.mesh.userData.halo) e.mesh.userData.halo.rotation.z += dt * 3;

      // Ally mercenary targets hostile enemies!
      let targetPos = p.pos;
      if (e.ally) {
        const foe = this.enemies.find((o) => !o.ally);
        if (!foe) continue;
        targetPos = foe.pos;
        if (e.pos.distanceTo(foe.pos) < 1.3) {
          this._damageEnemy(foe, 14 * dt, null, true);
        }
      } else if (e.isPatrol) {
        e.patrolPhase += dt * 1.4;
        const pr = Math.min(7.5, (this.state.bounds?.rx || 16) * 0.25);
        targetPos = this._v2.set(
          e.patrolOrigin.x + Math.cos(e.patrolPhase) * pr,
          0,
          e.patrolOrigin.z + Math.sin(e.patrolPhase) * pr * 0.75
        );
      }

      const dir = this._v1.subVectors(targetPos, e.pos).setY(0);
      if ((this.sector.camera || this.chapter.camera) === 'sidescroll') dir.z = 0;
      const dist = dir.length();
      if (dist > 0.2) {
        dir.normalize();
        e.pos.addScaledVector(dir, e.speed * dt);
        e.mesh.rotation.y = Math.atan2(dir.x, dir.z);
      }
      if ((this.sector.camera || this.chapter.camera) === 'sidescroll') e.pos.z = 0;
      e.mesh.position.copy(e.pos);

      // Ranged clones / elites / windflies shoot
      if (!e.ally && (e.type === 'clone' || e.type === 'elite' || e.type === 'windfly')) {
        e.shootCd -= dt;
        if (e.shootCd <= 0 && dist < 20) {
          e.shootCd = e.type === 'clone' ? 1.8 : 2.3;
          const bDir = this._v3.subVectors(p.pos, e.pos).setY(0).normalize();
          this._spawnEnemyBullet(this._v2.copy(e.pos).setY(0.85), bDir, 11, e.type === 'clone' ? 0x00f0ff : 0xff4488);
        }
      }

      // Contact damage
      if (!e.ally && e.pos.distanceTo(p.pos) < 1.05 && Math.abs(p.pos.y - e.pos.y) < 1.3) {
        this._damagePlayer(14);
      }
    }

    // Classic mode continuous spawns
    if (this.classicState.active && !this.classicState.bossSpawned && this.enemies.length < 10 + this.classicState.wave * 2) {
      if (Math.random() < dt * 1.2) {
        this._spawnEnemy(Math.random() < 0.3 ? 'armored' : 'frog', this._randomEdgePos(Math.max(13, this.state.bounds.rx - 2.5)));
      }
    }
  }

  _updateBoss(dt) {
    const b = this.boss;
    if (!b) return;

    // Finale Phase 2 & 3 special orchestration
    if (this.sector.mode === 'finale') {
      if (this.state.finale.phase === 2) {
        this._updateFinalePhase2(dt);
        return;
      }
      if (this.state.finale.phase === 3) {
        this._updateFinalePhase3(dt);
        return;
      }
    }

    // Vulnerability cycling for cycler / matrix / warden
    if (b.type === 'cycler' || b.type === 'matrix' || b.type === 'overlord') {
      b.vulnTimer -= dt;
      if (b.vulnTimer <= 0) {
        b.vulnTimer = 6.5;
        b.vuln = (b.vuln + 1) % 4;
        if (b.mesh.userData.vulnRing) b.mesh.userData.vulnRing.material.color.setHex(POWER_COLORS[b.vuln]);
        if (b.mesh.userData.crown) b.mesh.userData.crown.material.color.setHex(POWER_COLORS[b.vuln]);
      }
    }

    const dir = new THREE.Vector3().subVectors(this.player.pos, b.pos).setY(0);
    if ((this.sector.camera || this.chapter.camera) === 'sidescroll') dir.z = 0;
    const dist = dir.length();
    if (dist > 0.5) {
      dir.normalize();
      b.pos.addScaledVector(dir, 2.6 * dt);
      b.mesh.rotation.y = Math.atan2(dir.x, dir.z);
    }
    if ((this.sector.camera || this.chapter.camera) === 'sidescroll') b.pos.z = 0;

    // Boss special actions
    b.actionTimer -= dt;
    if (b.actionTimer <= 0) {
      b.actionTimer = 2.6;
      if (b.type === 'jumper' || b.type === 'default' || b.type === 'swatter') {
        b.vy = 11;
        this.particles.ring(b.pos, 0xff3355, 4.5, 0.35);
      } else if (b.type === 'sniper' || b.type === 'matrix' || b.type === 'overlord') {
        for (let k = -2; k <= 2; k++) {
          const bd = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.22);
          this._spawnEnemyBullet(b.pos.clone().setY(1.2), bd, 12, 0xff3355);
        }
      } else if (b.type === 'incinerator') {
        this.particles.ring(b.pos, 0xff5522, 6, 0.4);
        if (b.pos.distanceTo(this.player.pos) < 5.5) this._damagePlayer(18);
      }
    }

    // Spawner boss summons frogs
    if (b.type === 'spawner' && this.enemies.length < 5) {
      b.spawnTimer -= dt;
      if (b.spawnTimer <= 0) {
        b.spawnTimer = 5.0;
        this._spawnEnemy('scavenger', b.pos.clone().add(new THREE.Vector3(2, 0, 2)));
      }
    }

    if (b.vy !== 0 || b.pos.y > 0) {
      b.vy -= 26 * dt;
      b.pos.y += b.vy * dt;
      if (b.pos.y <= 0) {
        b.pos.y = 0;
        b.vy = 0;
        this.particles.ring(b.pos, 0xff4455, 5, 0.3);
        this.sceneMgr.addShake(0.45, 0.18);
        if (b.pos.distanceTo(this.player.pos) < 4.2) this._damagePlayer(16);
      }
    }

    b.mesh.position.copy(b.pos);
    if (b.pos.distanceTo(this.player.pos) < 1.9 && Math.abs(b.pos.y - this.player.pos.y) < 1.6) {
      this._damagePlayer(18);
    }
  }

  _startFinalePhase2() {
    const f = this.state.finale;
    f.phase = 2;
    f.phase2Timer = 14;
    this.boss.mesh.visible = false;
    for (const b of this.enemyBullets) {
      this.sceneMgr.fxGroup.remove(b.mesh);
    }
    this.enemyBullets = [];
    this.sceneMgr.setCameraMode('sidescroll');
    this.sceneMgr.addShake(0.8, 0.4);
    this.cb.onToast('PHASE 2: MATRIX SMASHES THE FLOOR! DODGE THE HYDRAULIC SWATTERS!');
    // Build temporary side platform covering the full arena width for phase 2
    const rx = this.state.bounds?.rx || 17;
    this.state.sidePlatforms = [{ x: 0, y: 0, w: rx * 2 + 2, h: 1.2 }];
    this.player.pos.set(0, 0.5, 0);
    this.player.vel.set(0, 0, 0);
    this.player.dashTimer = 0;
    this.player.aimFaceTimer = 0;
    this.mouseAimActive = false;
  }

  _updateFinalePhase2(dt) {
    const f = this.state.finale;
    f.phase2Timer -= dt;
    f.swatterTimer -= dt;
    if (f.swatterTimer <= 0) {
      f.swatterTimer = 1.35;
      const rx = (this.state.bounds?.rx || 17) - 1.5;
      const sx = THREE.MathUtils.clamp(this.player.pos.x + (Math.random() - 0.5) * 4, -rx, rx);
      const warn = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 10, 2),
        new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.35 })
      );
      warn.position.set(sx, 5, 0);
      this.sceneMgr.fxGroup.add(warn);
      f.swatters.push({ x: sx, timer: 0.75, slammed: false, mesh: warn });
    }
    for (let i = f.swatters.length - 1; i >= 0; i--) {
      const sw = f.swatters[i];
      sw.timer -= dt;
      if (sw.timer <= 0 && !sw.slammed) {
        sw.slammed = true;
        sw.mesh.material.opacity = 0.95;
        this.sceneMgr.addShake(0.55, 0.2);
        this.sound.playHit();
        if (Math.abs(this.player.pos.x - sw.x) < 1.6 && this.player.pos.y < 3) {
          this._damagePlayer(20);
        }
      } else if (sw.timer < -0.25) {
        this.sceneMgr.fxGroup.remove(sw.mesh);
        disposeObject(sw.mesh);
        f.swatters.splice(i, 1);
      }
    }
    if (f.phase2Timer <= 0) {
      f.swatters.forEach((sw) => {
        this.sceneMgr.fxGroup.remove(sw.mesh);
        disposeObject(sw.mesh);
      });
      f.swatters = [];
      this._startFinalePhase3();
    }
  }

  _startFinalePhase3() {
    const f = this.state.finale;
    f.phase = 3;
    this.sceneMgr.setCameraMode('topdown');
    this.player.pos.set(0, 0.5, Math.min((this.state.bounds?.rz || 24) * 0.4, 11));
    this.player.vel.set(0, 0, 0);
    this.player.dashTimer = 0;
    this.player.aimFaceTimer = 0;
    this.boss.mesh.visible = true;
    this.boss.pos.set(0, 0, -2);
    this.boss.mesh.position.copy(this.boss.pos);

    const names = ['VEX', 'KRYLL', 'MORPHO', 'ZUN'];
    const cols = [0x00ffff, 0xff00ff, 0x00ff88, 0xff8800];
    f.cores = names.map((name, i) => {
      const mesh = MeshFactory.createPickupMesh(cols[i]);
      this.sceneMgr.entityGroup.add(mesh);
      return { name, color: cols[i], angle: (i / 4) * Math.PI * 2, pos: new THREE.Vector3(), mesh, ripped: false };
    });
    this.cb.onToast('PHASE 3: USE TONGUE [RMB / E] TO RIP OUT ALL 4 COUNCIL CORES!');
  }

  _updateFinalePhase3(dt) {
    const f = this.state.finale;
    this.boss.actionTimer -= dt;
    if (this.boss.actionTimer <= 0) {
      this.boss.actionTimer = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + this.state.elapsed;
        this._spawnEnemyBullet(this.boss.pos.clone().setY(1.2), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 9, 0xff44aa);
      }
    }
    for (const c of f.cores) {
      if (c.ripped) continue;
      c.angle += dt * 1.1;
      c.pos.set(this.boss.pos.x + Math.cos(c.angle) * 5.2, 1.0, this.boss.pos.z + Math.sin(c.angle) * 5.2);
      c.mesh.position.copy(c.pos);
    }
  }

  _updateFlies(dt) {
    const p = this.player;
    const magnetRange = this.hasUpgrade('magnet') ? 7.5 : 2.1;
    for (let i = this.flies.length - 1; i >= 0; i--) {
      const f = this.flies[i];
      f.phase += dt * 6;
      f.pos.y = f.baseY + Math.sin(f.phase) * 0.18;
      const dist = f.pos.distanceTo(p.pos);
      if (dist < magnetRange) {
        const pull = new THREE.Vector3().subVectors(p.pos, f.pos).normalize();
        f.pos.addScaledVector(pull, 14 * dt);
      }
      f.mesh.position.copy(f.pos);
      if (f.mesh.userData.wings) {
        const flap = Math.sin(f.phase * 4) * 0.5;
        f.mesh.userData.wings[0].rotation.z = flap;
        f.mesh.userData.wings[1].rotation.z = -flap;
      }
      if (dist < 1.3) {
        this._collectFly(i);
      }
    }
  }

  _collectFly(idx) {
    const f = this.flies[idx];
    this.sceneMgr.entityGroup.remove(f.mesh);
    disposeObject(f.mesh);
    this.flies.splice(idx, 1);
    this.state.biomass++;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 7);
    this.sound.playCollect();

    if (this.classicState.active && !this.classicState.bossSpawned && this.state.biomass >= this.classicState.biomassGoal) {
      this.classicState.bossSpawned = true;
      this._spawnBoss('cycler', `OVERLORD WAVE ${this.classicState.wave}`, 35 + this.classicState.wave * 15);
      this.cb.onToast('BIOMASS THRESHOLD REACHED — BOSS SUMMONED!');
    }
  }

  _syncHud(dt = 0.016) {
    if (!this.player) return;
    this.cb.onHud({
      dt,
      chapter: this.chapter,
      sector: this.sector,
      player: this.player,
      state: this.state,
      boss: this.boss,
      classic: this.classicState,
      powerName: POWER_NAMES[this.player.power],
      enemiesRemaining: this.enemies.filter((e) => !e.ally && e.type !== 'chronoguard').length,
    });
  }
}
