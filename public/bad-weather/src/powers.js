import * as THREE from 'three';
import { createTidalWaveMaterial } from './shaders.js';

// Weather powers, particle effects, and elemental synergies
export const POWERS = [
  { id: 1, key: '1', icon: '⚡', shortName: 'Zap', name: 'Lightning', cooldown: 0.55, color: '#facc15', desc: 'Strike & ignite. Chains on wet targets!' },
  { id: 2, key: '2', icon: '🌧️', shortName: 'Rain', name: 'Rain Storm', cooldown: 0.0, color: '#38bdf8', desc: 'Soak & puddle streets. Supercharges Lightning!' },
  { id: 3, key: '3', icon: '🌪️', shortName: 'Twister', name: 'Tornado', cooldown: 5.5, color: '#a78bfa', desc: 'Sucks & flings all! Touch fire = FIRENADO!' },
  { id: 4, key: '4', icon: '🌋', shortName: 'Quake', name: 'Earthquake', cooldown: 8.0, color: '#f97316', desc: 'Massive ground tremor & building shatter!' },
  { id: 5, key: '5', icon: '💨', shortName: 'Wind', name: 'Gale Wind', cooldown: 2.8, color: '#2dd4bf', desc: 'Sweeps foes/cars away & spreads fire!' },
  { id: 6, key: '6', icon: '🌊', shortName: 'Wave', name: 'Tidal Wave', cooldown: 13.0, color: '#06b6d4', desc: 'Tsunami surges from coast, soaking all!' }
];

export class WeatherPowers {
  constructor(scene, world, cloud, entities, audio, gameHooks) {
    this.scene = scene;
    this.world = world;
    this.cloud = cloud;
    this.entities = entities;
    this.audio = audio;
    this.game = gameHooks;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.cooldowns = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    this.upgrades = {
      chainBonus: 0,
      cooldownMult: 1.0,
      tornadoScale: 1.0,
      quakeRadiusBonus: 0,
      hailstones: false
    };

    this.bolts = [];
    this.tornadoes = [];
    this.shockwaves = [];
    this.windRibbons = [];
    this.waves = [];
    this.rainDrops = [];
    this.particles = []; // fire, smoke, debris, splashes

    this.isRaining = false;
    this.skyFlash = 0;
    this.cameraShake = 0;
    this.rainTick = 0;

    // Reusable geometries & materials
    this.rainGeo = new THREE.BoxGeometry(0.08, 1.35, 0.08);
    this.rainMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 });
    this.fireGeo = new THREE.DodecahedronGeometry(0.45, 0);
    this.debrisGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  }

  reset() {
    for (const k of Object.keys(this.cooldowns)) this.cooldowns[k] = 0;
    for (const t of this.tornadoes) this.root.remove(t.group);
    for (const b of this.bolts) this.root.remove(b.group);
    for (const s of this.shockwaves) this.root.remove(s.mesh);
    for (const r of this.windRibbons) this.root.remove(r.mesh);
    for (const w of this.waves) this.root.remove(w.group);
    for (const p of this.particles) this.root.remove(p.mesh);
    for (const d of this.rainDrops) this.root.remove(d.mesh);

    this.tornadoes = [];
    this.bolts = [];
    this.shockwaves = [];
    this.windRibbons = [];
    this.waves = [];
    this.particles = [];
    this.rainDrops = [];
    this.isRaining = false;
    this.audio.setRainActive(false);
    this.upgrades = { chainBonus: 0, cooldownMult: 1.0, tornadoScale: 1.0, quakeRadiusBonus: 0, hailstones: false };
  }

  canCast(id, sandboxFree = false) {
    if (sandboxFree) return true;
    return this.cooldowns[id] <= 0;
  }

  cast(powerId, targetPos, sandboxFree = false) {
    if (powerId === 2) {
      // Rain is toggled or held externally; clicking casts a quick rainburst too
      this.triggerRainBurst(targetPos);
      return true;
    }
    if (!this.canCast(powerId, sandboxFree)) return false;

    const def = POWERS.find((p) => p.id === powerId);
    if (!sandboxFree) {
      this.cooldowns[powerId] = def.cooldown * this.upgrades.cooldownMult;
    }

    if (powerId === 1) this.castLightning(targetPos);
    else if (powerId === 3) this.castTornado(targetPos);
    else if (powerId === 4) this.castEarthquake(targetPos);
    else if (powerId === 5) this.castWind(targetPos);
    else if (powerId === 6) this.castTidalWave();

    return true;
  }

  // 1. LIGHTNING STRIKE + WET CHAIN LIGHTNING + IGNITION
  castLightning(targetPos) {
    const start = this.cloud.group.position.clone().add(new THREE.Vector3(0, -1.0, 0));
    const end = new THREE.Vector3(targetPos.x, 0.1, targetPos.z);

    this.cloud.triggerMood('zap', 0.45);
    this.skyFlash = 1.0; // Darken sky then flash! (authentic to CS 485 report!)
    this.cameraShake = Math.max(this.cameraShake, 0.42);
    this.world.addScorchMark(end.x, end.z, 2.2);

    this._spawnBoltMesh(start, end, 0xfef08a, 0.24);
    this.spawnBurst(end, 12, 0xfde047, 8);

    const strikeRadius = 5.0;
    let chainCount = 0;
    const hitSet = new Set();

    // Damage actors in primary strike zone
    for (const a of this.entities.actors) {
      if (!a.alive) continue;
      if (a.pos.distanceTo(end) <= strikeRadius) {
        hitSet.add(a);
        const kb = a.pos.clone().sub(end).setY(0).normalize().multiplyScalar(8);
        kb.y = 7.5;
        this.entities.damageActor(a, 50, 'lightning', kb);
      }
    }

    // Damage buildings & ignite fuel depots!
    for (const b of this.world.buildings) {
      if (b.destroyed) continue;
      if (b.pos.distanceTo(end) <= strikeRadius + 1.5) {
        this.entities.damageBuilding(b, 34, 'lightning');
        if (b.kind === 'fuel' && b.destroyed) {
          this.triggerExplosion(b.pos);
        }
      }
    }

    // Ignite dry trees
    for (const t of this.world.trees) {
      if (!t.destroyed && t.pos.distanceTo(end) <= strikeRadius && t.wet <= 0) {
        t.burning = 7.0;
      }
    }

    // Launch nearby cars
    for (const c of this.world.cars) {
      if (!c.destroyed && c.pos.distanceTo(end) <= strikeRadius) {
        c.airborne = true;
        c.vel.set((Math.random() - 0.5) * 14, 13, (Math.random() - 0.5) * 14);
      }
    }

    // ELEMENTAL SYNERGY: Check if strike hits a puddle or wet target -> CHAIN LIGHTNING!
    const nearPuddle = this.world.puddles.some((p) => p.pos.distanceTo(end) <= p.radius + 2.5);
    const anyWetHit = Array.from(hitSet).some((a) => a.wet > 0);
    if (nearPuddle || anyWetHit) {
      const maxChains = 4 + this.upgrades.chainBonus;
      let chainOrigin = end.clone();
      const candidates = this.entities.actors.filter(
        (a) => a.alive && !hitSet.has(a) && a.pos.distanceTo(end) <= 18
      );
      candidates.sort((a, b) => a.pos.distanceTo(end) - b.pos.distanceTo(end));

      for (let i = 0; i < Math.min(maxChains, candidates.length); i++) {
        const target = candidates[i];
        hitSet.add(target);
        chainCount++;
        const arcEnd = target.pos.clone().add(new THREE.Vector3(0, 1.0, 0));
        this._spawnBoltMesh(chainOrigin.clone().setY(1.2), arcEnd, 0x38bdf8, 0.14);
        this.entities.damageActor(target, 45, 'lightning', new THREE.Vector3(0, 6, 0));
        this.audio.playChainArc();
        chainOrigin = arcEnd;
      }

      if (chainCount > 0) {
        this.entities.spawnPopup(end, `CHAIN ZAP x${chainCount + 1}!`, '#38bdf8', true);
        if (this.game.onComboEvent) this.game.onComboEvent('chain', chainCount + 1);
      }
    }

    this.audio.playLightning(chainCount);
  }

  _spawnBoltMesh(start, end, colorHex, thickness = 0.22) {
    const group = new THREE.Group();
    const segments = 7;
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = new THREE.Vector3().lerpVectors(start, end, t);
      if (i > 0 && i < segments) {
        p.x += (Math.random() - 0.5) * 2.2;
        p.z += (Math.random() - 0.5) * 2.2;
      }
      pts.push(p);
    }

    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dist = a.distanceTo(b);
      const geo = new THREE.CylinderGeometry(thickness, thickness * 0.85, dist, 5);
      const seg = new THREE.Mesh(geo, mat);
      seg.position.copy(a).lerp(b, 0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      group.add(seg);
    }

    const flashLight = new THREE.PointLight(colorHex, 6, 24);
    flashLight.position.copy(end).add(new THREE.Vector3(0, 2, 0));
    group.add(flashLight);

    this.root.add(group);
    this.bolts.push({ group, life: 0.22 });
  }

  triggerExplosion(pos) {
    this.audio.playExplosion();
    this.cameraShake = Math.max(this.cameraShake, 0.9);
    this.spawnBurst(pos, 26, 0xf97316, 15);
    this.entities.spawnPopup(pos, 'BOOM!!', '#f97316', true);
    const radius = 9.5;
    for (const a of this.entities.actors) {
      if (a.alive && a.pos.distanceTo(pos) <= radius) {
        const kb = a.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(14);
        kb.y = 14;
        this.entities.damageActor(a, 95, 'fire', kb);
      }
    }
    for (const b of this.world.buildings) {
      if (!b.destroyed && b.pos.distanceTo(pos) <= radius) {
        this.entities.damageBuilding(b, 70, 'fire');
      }
    }
  }

  // 2. RAIN STORM (continuous soak + puddle creator + extinguishes fire)
  setRaining(active) {
    this.isRaining = active;
    this.audio.setRainActive(active);
  }

  triggerRainBurst(pos) {
    this.world.addPuddle(pos.x, pos.z, 3.0);
    for (let i = 0; i < 10; i++) {
      this._spawnRainDrop(pos);
    }
  }

  _spawnRainDrop(center) {
    const mesh = new THREE.Mesh(this.rainGeo, this.rainMat);
    const x = center.x + (Math.random() - 0.5) * 9.5;
    const z = center.z + (Math.random() - 0.5) * 9.5;
    const y = this.cloud.group.position.y - 1.0 - Math.random() * 2;
    mesh.position.set(x, y, z);
    this.root.add(mesh);
    this.rainDrops.push({ mesh, vy: -32 - Math.random() * 8 });
  }

  // 3. TORNADO TWISTER (+ FIRENADO & WATERSPOUT synergies!)
  castTornado(targetPos) {
    this.cloud.triggerMood('swirl', 1.0);
    this.audio.playTornado(false);

    const group = new THREE.Group();
    group.position.set(targetPos.x, 0, targetPos.z);

    const rings = [];
    const ringCount = 9;
    const scale = this.upgrades.tornadoScale;
    for (let i = 0; i < ringCount; i++) {
      const t = i / (ringCount - 1);
      const r = (0.85 + t * 3.1) * scale;
      const geo = new THREE.TorusGeometry(r, 0.24 + t * 0.14, 6, 16);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.68,
        roughness: 0.7
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = 0.6 + t * 11.5;
      group.add(mesh);
      rings.push({ mesh, mat, baseY: mesh.position.y, offset: i * 0.7 });
    }

    this.root.add(group);
    this.tornadoes.push({
      group,
      rings,
      pos: new THREE.Vector3(targetPos.x, 0, targetPos.z),
      life: 5.2,
      radius: 6.8 * scale,
      kind: 'normal', // normal | firenado | waterspout
      capturedActors: [],
      capturedCars: [],
      tickTimer: 0
    });
  }

  // 4. EARTHQUAKE
  castEarthquake(targetPos) {
    this.audio.playEarthquake();
    this.cameraShake = 1.15;
    this.cloud.triggerMood('zap', 0.65);

    const center = new THREE.Vector3(targetPos.x, 0, targetPos.z);
    const radius = 15 + this.upgrades.quakeRadiusBonus;

    // Expanding 3D shockwave rings
    for (let r = 0; r < 2; r++) {
      const geo = new THREE.RingGeometry(1.0, 2.1, 32);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: r === 0 ? 0xf97316 : 0xfacc15,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(center.x, 0.18, center.z);
      this.root.add(mesh);
      this.shockwaves.push({ mesh, mat, scale: 1, maxScale: radius * 0.9, speed: 24 - r * 5, life: 0.85 });
    }

    this.spawnBurst(center, 22, 0x92400e, 12);

    let kills = 0;
    for (const a of this.entities.actors) {
      if (!a.alive) continue;
      const d = a.pos.distanceTo(center);
      if (d <= radius) {
        const kb = a.pos.clone().sub(center).setY(0).normalize().multiplyScalar(6);
        kb.y = 10 + Math.random() * 5;
        if (this.entities.damageActor(a, 52, 'earthquake', kb)) kills++;
      }
    }

    for (const b of this.world.buildings) {
      if (b.destroyed) continue;
      if (b.pos.distanceTo(center) <= radius) {
        this.entities.damageBuilding(b, 55, 'earthquake');
        if (b.kind === 'fuel' && b.destroyed) this.triggerExplosion(b.pos);
      }
    }

    for (const c of this.world.cars) {
      if (!c.destroyed && c.pos.distanceTo(center) <= radius) {
        c.airborne = true;
        c.vel.set((Math.random() - 0.5) * 10, 11 + Math.random() * 4, (Math.random() - 0.5) * 10);
      }
    }

    if (kills >= 3 && this.game.onComboEvent) {
      this.game.onComboEvent('quake', kills);
    }
  }

  // 5. HURRICANE GALE WIND (+ spreads fire!)
  castWind(targetPos) {
    this.audio.playWindGust();
    this.cloud.triggerMood('swirl', 0.6);

    const dir = new THREE.Vector3(this.cloud.aimDir.x, 0, this.cloud.aimDir.z);
    if (dir.lengthSq() < 0.05) dir.set(1, 0, 0);
    dir.normalize();

    this.world.applyWindImpulse(dir.x, dir.z);

    // Spawn 14 sweeping wind ribbon arcs
    for (let i = 0; i < 14; i++) {
      const geo = new THREE.BoxGeometry(3.2, 0.14, 0.25);
      const mat = new THREE.MeshBasicMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.78 });
      const mesh = new THREE.Mesh(geo, mat);
      const spread = (Math.random() - 0.5) * 20;
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      mesh.position
        .set(targetPos.x, 1.2 + Math.random() * 4.5, targetPos.z)
        .addScaledVector(perp, spread)
        .addScaledVector(dir, -8 + Math.random() * 4);
      mesh.rotation.y = Math.atan2(-dir.z, dir.x);
      this.root.add(mesh);
      this.windRibbons.push({ mesh, mat, dir: dir.clone(), speed: 34 + Math.random() * 14, life: 0.9 });
    }

    // Push actors in wide cone & spread fire!
    const origin = new THREE.Vector3(targetPos.x, 0, targetPos.z);
    for (const a of this.entities.actors) {
      if (!a.alive) continue;
      if (a.pos.distanceTo(origin) <= 19) {
        const push = dir.clone().multiplyScalar(17);
        push.y = a.type === 'umbrella' ? 12 : 5.5;
        this.entities.damageActor(a, a.type === 'umbrella' ? 40 : 14, 'wind', push);
      }
    }

    for (const c of this.world.cars) {
      if (!c.destroyed && c.pos.distanceTo(origin) <= 19) {
        c.airborne = true;
        c.vel.copy(dir).multiplyScalar(16);
        c.vel.y = 8;
      }
    }

    // ELEMENTAL SYNERGY: Spread fire downwind!
    let spreadCount = 0;
    for (const b of this.world.buildings) {
      if (b.burning > 0 && !b.destroyed) {
        const downwindPos = b.pos.clone().addScaledVector(dir, 10);
        for (const other of this.world.buildings) {
          if (other !== b && !other.destroyed && other.burning <= 0 && other.wet <= 0) {
            if (other.pos.distanceTo(downwindPos) <= 11) {
              other.burning = 7.5;
              spreadCount++;
            }
          }
        }
      }
    }
    if (spreadCount > 0) {
      this.entities.spawnPopup(origin, `WILDFIRE SPREAD!`, '#fb923c', true);
    }
  }

  // 6. TIDAL WAVE (TSUNAMI)
  castTidalWave() {
    this.audio.playTidalWave();
    this.cameraShake = 0.8;
    this.cloud.triggerMood('zap', 0.9);

    const group = new THREE.Group();
    const crestMat = createTidalWaveMaterial();
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 });

    const wall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.2, 68, 4, 8, 20), crestMat);
    wall.position.y = 3.1;
    group.add(wall);

    const foam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 68, 12), foamMat);
    foam.rotation.x = Math.PI / 2;
    foam.position.set(-1.6, 6.1, 0);
    group.add(foam);

    group.position.set(46, 0, 0);
    this.root.add(group);
    this.waves.push({ group, crestMat, x: 46, speed: 24, hitSet: new Set() });
    this.entities.spawnPopup(new THREE.Vector3(24, 3, 0), 'TIDAL WAVE!!', '#06b6d4', true);
  }

  spawnBurst(pos, count, colorHex, speed = 10) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.copy(pos).add(new THREE.Vector3(0, 0.8, 0));
      mesh.scale.setScalar(0.5 + Math.random() * 0.9);
      this.root.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 1.4,
          3 + Math.random() * speed,
          (Math.random() - 0.5) * speed * 1.4
        ),
        gravity: 24,
        life: 0.65 + Math.random() * 0.5
      });
    }
  }

  _spawnFireParticle(pos) {
    if (this.particles.length > 140) return;
    const isSmoke = Math.random() < 0.35;
    const mat = new THREE.MeshBasicMaterial({
      color: isSmoke ? 0x334155 : (Math.random() < 0.5 ? 0xf97316 : 0xfacc15),
      transparent: true,
      opacity: isSmoke ? 0.55 : 0.9
    });
    const mesh = new THREE.Mesh(this.fireGeo, mat);
    mesh.position.set(pos.x + (Math.random() - 0.5) * 2.2, 1.2 + Math.random() * 1.6, pos.z + (Math.random() - 0.5) * 2.2);
    mesh.scale.setScalar(0.6 + Math.random() * 0.8);
    this.root.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 4.5 + Math.random() * 3.5, (Math.random() - 0.5) * 1.5),
      gravity: -1.5,
      life: 0.5 + Math.random() * 0.45
    });
  }

  update(dt, elapsed, targetPos) {
    // Cooldowns
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
    }

    if (this.skyFlash > 0) this.skyFlash = Math.max(0, this.skyFlash - dt * 3.5);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);

    // Rain active loop
    if (this.isRaining) {
      const cPos = this.cloud.position;
      for (let i = 0; i < 4; i++) this._spawnRainDrop(cPos);

      this.rainTick += dt;
      if (this.rainTick >= 0.14) {
        this.rainTick = 0;
        const rainRadius = 6.8;
        this.world.addPuddle(cPos.x + (Math.random() - 0.5) * 4, cPos.z + (Math.random() - 0.5) * 4, 2.7);

        for (const a of this.entities.actors) {
          if (a.alive && a.pos.distanceTo(cPos.clone().setY(0)) <= rainRadius) {
            a.wet = 6.5;
            a.burning = 0;
          }
        }
        for (const b of this.world.buildings) {
          if (!b.destroyed && b.pos.distanceTo(cPos.clone().setY(0)) <= rainRadius + 1.5) {
            b.wet = 6.5;
            b.burning = 0;
          }
        }
        for (const t of this.world.trees) {
          if (!t.destroyed && t.pos.distanceTo(cPos.clone().setY(0)) <= rainRadius) {
            t.wet = 6.5;
            t.burning = 0;
          }
        }
      }

      // Optional upgrade: Hailstones during rain!
      if (this.upgrades.hailstones && Math.random() < dt * 4.5) {
        const hx = cPos.x + (Math.random() - 0.5) * 9;
        const hz = cPos.z + (Math.random() - 0.5) * 9;
        const hitPos = new THREE.Vector3(hx, 0, hz);
        this.spawnBurst(hitPos, 3, 0xe0f2fe, 5);
        for (const a of this.entities.actors) {
          if (a.alive && a.pos.distanceTo(hitPos) <= 2.4) {
            this.entities.damageActor(a, 14, 'hail');
          }
        }
      }
    }

    // Raindrops fall
    for (let i = this.rainDrops.length - 1; i >= 0; i--) {
      const d = this.rainDrops[i];
      d.mesh.position.y += d.vy * dt;
      if (d.mesh.position.y <= 0.1) {
        this.root.remove(d.mesh);
        this.rainDrops.splice(i, 1);
      }
    }

    // Bolts fade
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.root.remove(b.group);
        this.bolts.splice(i, 1);
      }
    }

    // Shockwaves expand
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      s.scale += s.speed * dt;
      s.mesh.scale.set(s.scale, s.scale, 1);
      s.mat.opacity = Math.max(0, s.life * 1.1);
      if (s.life <= 0) {
        this.root.remove(s.mesh);
        this.shockwaves.splice(i, 1);
      }
    }

    // Wind ribbons fly
    for (let i = this.windRibbons.length - 1; i >= 0; i--) {
      const r = this.windRibbons[i];
      r.life -= dt;
      r.mesh.position.addScaledVector(r.dir, r.speed * dt);
      r.mat.opacity = Math.max(0, r.life * 0.9);
      if (r.life <= 0) {
        this.root.remove(r.mesh);
        this.windRibbons.splice(i, 1);
      }
    }

    // Tornadoes swirl & capture!
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const t = this.tornadoes[i];
      t.life -= dt;

      // Gently steer toward cursor/cloud
      const goal = targetPos || this.cloud.position;
      const toGoal = new THREE.Vector3(goal.x - t.pos.x, 0, goal.z - t.pos.z);
      if (toGoal.length() > 1.2) {
        toGoal.normalize();
        t.pos.addScaledVector(toGoal, 7.5 * dt);
      }
      t.group.position.copy(t.pos);

      // Animate rings & check elemental transformation (FIRENADO / WATERSPOUT)
      for (const r of t.rings) {
        r.mesh.rotation.z += dt * 9;
        r.mesh.position.x = Math.sin(elapsed * 8 + r.offset) * 0.45;
        r.mesh.position.z = Math.cos(elapsed * 8 + r.offset) * 0.45;
        if (t.kind === 'firenado') {
          r.mat.color.setHex(Math.random() < 0.5 ? 0xf97316 : 0xfacc15);
        } else if (t.kind === 'waterspout') {
          r.mat.color.setHex(0x38bdf8);
        }
      }

      if (t.kind === 'firenado' && Math.random() < dt * 16) {
        this._spawnFireParticle(t.pos);
      }

      // Check buildings for firenado transformation & damage
      t.tickTimer += dt;
      if (t.tickTimer >= 0.2) {
        t.tickTimer = 0;
        for (const b of this.world.buildings) {
          if (!b.destroyed && b.pos.distanceTo(t.pos) <= t.radius + 1.5) {
            if (b.burning > 0 && t.kind !== 'firenado') {
              t.kind = 'firenado';
              t.life += 1.5;
              this.audio.playTornado(true);
              this.entities.spawnPopup(t.pos, 'FIRENADO!!', '#f97316', true);
              if (this.game.onComboEvent) this.game.onComboEvent('firenado', 1);
            }
            this.entities.damageBuilding(b, t.kind === 'firenado' ? 18 : 11, t.kind === 'firenado' ? 'fire' : 'tornado');
            if (b.kind === 'fuel' && b.destroyed) this.triggerExplosion(b.pos);
          }
        }
        if (t.kind === 'normal') {
          const hitPuddle = this.world.puddles.some((p) => p.pos.distanceTo(t.pos) <= p.radius + 2.5);
          if (hitPuddle) {
            t.kind = 'waterspout';
            t.radius *= 1.3;
            this.entities.spawnPopup(t.pos, 'WATERSPOUT!', '#38bdf8', true);
          }
        }
      }

      // Capture actors
      for (const a of this.entities.actors) {
        if (!a.alive || a.tornadoCaptured || a.type === 'dozer') continue;
        if (a.pos.distanceTo(t.pos) <= t.radius) {
          a.tornadoCaptured = t;
          a.orbitAngle = Math.random() * Math.PI * 2;
          a.orbitHeight = 1.5 + Math.random() * 7.5;
          a.orbitRadius = 1.4 + Math.random() * 2.4;
          t.capturedActors.push(a);
          this.audio.playScream();
          this.entities.say(a, 'WHEEEEE!!', 'alert', 2.0);
        }
      }

      // Capture cars
      for (const c of this.world.cars) {
        if (!c.destroyed && !c.tornadoCaptured && c.pos.distanceTo(t.pos) <= t.radius) {
          c.tornadoCaptured = t;
          c.orbitAngle = Math.random() * Math.PI * 2;
          c.orbitHeight = 2.5 + Math.random() * 6;
          c.orbitRadius = 2.2 + Math.random() * 2;
          t.capturedCars.push(c);
        }
      }

      // Spin captured actors & cars
      for (const a of t.capturedActors) {
        if (!a.alive) continue;
        a.orbitAngle += dt * 7.5;
        a.pos.set(
          t.pos.x + Math.cos(a.orbitAngle) * a.orbitRadius,
          a.orbitHeight,
          t.pos.z + Math.sin(a.orbitAngle) * a.orbitRadius
        );
        a.group.position.copy(a.pos);
        a.group.rotation.y += dt * 10;
        a.group.rotation.x += dt * 6;
        if (t.kind === 'firenado') {
          this.entities.damageActor(a, 34 * dt, 'fire');
        }
      }

      for (const c of t.capturedCars) {
        c.orbitAngle += dt * 6.5;
        c.pos.set(
          t.pos.x + Math.cos(c.orbitAngle) * c.orbitRadius,
          c.orbitHeight,
          t.pos.z + Math.sin(c.orbitAngle) * c.orbitRadius
        );
        c.group.position.copy(c.pos);
        c.group.rotation.y += dt * 7;
        c.group.rotation.z += dt * 5;
      }

      // Fling everything sky-high when tornado ends!
      if (t.life <= 0) {
        for (const a of t.capturedActors) {
          if (!a.alive) continue;
          a.tornadoCaptured = null;
          a.airborne = true;
          const out = a.pos.clone().sub(t.pos).setY(0).normalize().multiplyScalar(12 + Math.random() * 8);
          a.vel.set(out.x, 15 + Math.random() * 6, out.z);
        }
        for (const c of t.capturedCars) {
          c.tornadoCaptured = null;
          c.airborne = true;
          c.vel.set((Math.random() - 0.5) * 20, 14 + Math.random() * 6, (Math.random() - 0.5) * 20);
        }
        this.root.remove(t.group);
        this.tornadoes.splice(i, 1);
      }
    }

    // Tidal Waves surge across the map (East -> West)
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.x -= w.speed * dt;
      w.group.position.x = w.x;
      if (w.crestMat) w.crestMat.uniforms.uTime.value = elapsed;

      if (Math.random() < dt * 18) {
        this.world.addPuddle(w.x, (Math.random() - 0.5) * 48, 3.6);
      }

      for (const a of this.entities.actors) {
        if (a.alive && !w.hitSet.has(a) && Math.abs(a.pos.x - w.x) < 3.4) {
          w.hitSet.add(a);
          a.wet = 10;
          a.burning = 0;
          this.entities.damageActor(a, 42, 'wave', new THREE.Vector3(-18, 9, (Math.random() - 0.5) * 8));
        }
      }

      for (const b of this.world.buildings) {
        if (!b.destroyed && !w.hitSet.has(b) && Math.abs(b.pos.x - w.x) < 3.5) {
          w.hitSet.add(b);
          b.wet = 10;
          b.burning = 0;
          this.entities.damageBuilding(b, 28, 'wave');
        }
      }

      for (const c of this.world.cars) {
        if (!c.destroyed && !w.hitSet.has(c) && Math.abs(c.pos.x - w.x) < 3.5) {
          w.hitSet.add(c);
          c.airborne = true;
          c.vel.set(-16, 10, (Math.random() - 0.5) * 8);
        }
      }

      if (w.x < -48) {
        this.root.remove(w.group);
        this.waves.splice(i, 1);
      }
    }

    // Ongoing fires on buildings & trees
    for (const b of this.world.buildings) {
      if (b.destroyed || b.burning <= 0) continue;
      b.burning -= dt;
      if (Math.random() < dt * 9) this._spawnFireParticle(b.pos);
      this.entities.damageBuilding(b, 7.5 * dt, 'fire');
      if (b.kind === 'fuel' && b.destroyed) this.triggerExplosion(b.pos);
    }

    for (const t of this.world.trees) {
      if (t.destroyed || t.burning <= 0) continue;
      t.burning -= dt;
      if (Math.random() < dt * 6) this._spawnFireParticle(t.pos);
      if (t.burning <= 0) {
        t.destroyed = true;
        t.foliagePivot.visible = false;
      }
    }

    // Update generic particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 4;
      if (p.mesh.position.y < 0.15 && p.vel.y < 0) {
        p.mesh.position.y = 0.15;
        p.vel.y *= -0.4;
      }
      if (p.life <= 0) {
        this.root.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
