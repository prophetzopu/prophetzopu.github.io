import * as THREE from 'three';
import { cgeo } from './Resources.js';

function stdMat(color, emissive = 0x000000, emissiveIntensity = 0, roughness = 0.72, metalness = 0.2) {
  return new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness, metalness });
}

function glowMat(color, intensity = 1.4, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.3,
    metalness: 0.1,
    transparent: opacity < 1,
    opacity,
  });
}

function basicMat(color, opacity = 1, wireframe = false) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    wireframe,
  });
}

// Deterministic pseudo-random helper so each sector layout is reproducible
function mulberry32(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isSouthCorridor(x, z, rx, rz) {
  return z > rz * 0.85 && Math.abs(x) < rx * 0.8;
}

function addInstanced(parent, geo, mat, transforms) {
  if (!transforms.length) return null;
  const inst = new THREE.InstancedMesh(geo, mat, transforms.length);
  inst.castShadow = false;
  inst.receiveShadow = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < transforms.length; i++) {
    const tr = transforms[i];
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(tr.rx || 0, tr.ry || 0, tr.rz || 0);
    dummy.scale.set(tr.sx ?? tr.s ?? 1, tr.sy ?? tr.s ?? 1, tr.sz ?? tr.s ?? 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
  return inst;
}

export class EnvironmentBuilder {
  static build(worldGroup, chapter, sector, state, options = {}) {
    const pal = chapter.palette;
    const p = sector.params || {};
    const envType = sector.envType || chapter.envType || 'marsh_planet';
    const hasAbyss = !!options.hasAbyss;
    const rng = mulberry32((sector.id || 1) * 977 + 13);

    const anims = [];
    const eraHooks = [];

    const rx = state.bounds.rx;
    const rz = state.bounds.rz;
    const isCircle = state.bounds.shape === 'circle';

    // 1. Playable Floor (when not floating pads / crumbling void)
    if (!hasAbyss) {
      EnvironmentBuilder._buildPlayableFloor(worldGroup, pal, envType, state);
      EnvironmentBuilder._buildSoftPerimeter(worldGroup, pal, state, envType);
    }

    // 2. Contextual Horizon & Outer Scenery
    if (envType === 'marsh_planet') {
      EnvironmentBuilder._buildMarshPlanet(worldGroup, pal, state, rng, anims);
    } else if (envType === 'industrial_hive') {
      EnvironmentBuilder._buildIndustrialHive(worldGroup, pal, state, rng, anims);
    } else if (envType === 'sky_docks') {
      EnvironmentBuilder._buildSkyDocks(worldGroup, pal, state, rng, anims);
    } else if (envType === 'scrap_planet') {
      EnvironmentBuilder._buildScrapPlanet(worldGroup, pal, state, rng, anims);
    } else if (envType === 'neon_swamp') {
      EnvironmentBuilder._buildNeonSwamp(worldGroup, pal, state, rng, anims);
    } else if (envType === 'chronos_ruins') {
      EnvironmentBuilder._buildChronosRuins(worldGroup, pal, state, rng, eraHooks);
    } else if (envType === 'biomass_market') {
      EnvironmentBuilder._buildBiomassMarket(worldGroup, pal, state, rng, anims);
    } else if (envType === 'desert_moon') {
      EnvironmentBuilder._buildDesertMoon(worldGroup, pal, state, rng, anims);
    } else if (envType === 'jade_enclave') {
      EnvironmentBuilder._buildJadeEnclave(worldGroup, pal, state, rng, anims);
    } else if (envType === 'glitch_void') {
      EnvironmentBuilder._buildGlitchVoid(worldGroup, pal, state, rng, anims);
    } else if (envType === 'citadel_interior') {
      EnvironmentBuilder._buildCitadelInterior(worldGroup, pal, state, rng, anims);
    } else if (envType === 'orbital_palace') {
      EnvironmentBuilder._buildOrbitalPalace(worldGroup, pal, state, rng, anims);
    }

    // Also render soft boundary ring around sky_docks / abyss combat islands if needed
    if (hasAbyss && !isCircle && !p.crumbleRate) {
      // Nothing extra needed; abyss fluid is handled by LevelBuilder
    }

    const controller = {
      update(dt, elapsed) {
        for (let i = 0; i < anims.length; i++) {
          anims[i](dt, elapsed);
        }
      },
      setEra(isPast) {
        for (let i = 0; i < eraHooks.length; i++) {
          eraHooks[i](isPast);
        }
      },
    };
    state.envController = controller;
    return controller;
  }

  static _buildPlayableFloor(worldGroup, pal, envType, state) {
    const { shape, rx, rz } = state.bounds;
    const isOrganic = shape === 'circle';
    let floorGeo;
    if (isOrganic) {
      floorGeo = cgeo(THREE.CylinderGeometry, rx + 0.6, rx + 1.4, 0.8, 48);
    } else {
      floorGeo = cgeo(THREE.BoxGeometry, rx * 2, 0.8, rz * 2);
    }

    const floorMat = stdMat(pal.floor, pal.floor, 0.08, 0.78, envType === 'industrial_hive' || envType === 'citadel_interior' ? 0.55 : 0.14);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -0.4, 0);
    floor.receiveShadow = true;
    worldGroup.add(floor);
    state.floorMesh = floor;

    // Subtle grid only for tech/cyber settings; organic rings / courtyard frames for other worlds
    if (envType === 'industrial_hive' || envType === 'citadel_interior' || envType === 'glitch_void' || envType === 'chronos_ruins' || envType === 'orbital_palace') {
      const grid = new THREE.GridHelper(Math.max(rx, rz) * 2, Math.round(rx), pal.accent, pal.wall);
      grid.position.y = 0.02;
      grid.material.opacity = 0.22;
      grid.material.transparent = true;
      worldGroup.add(grid);
    } else if (isOrganic) {
      const ringMat = basicMat(pal.accent, 0.16);
      [0.44, 0.76].forEach((f) => {
        const innerR = Math.round((rx * f - 0.09) * 10) / 10;
        const outerR = Math.round((rx * f + 0.09) * 10) / 10;
        const ring = new THREE.Mesh(cgeo(THREE.RingGeometry, innerR, outerR, 48), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.02;
        worldGroup.add(ring);
      });
    } else if (envType === 'biomass_market' || envType === 'jade_enclave') {
      const frameMat = basicMat(pal.accent, 0.18);
      const irx = Math.round(rx * 0.55 * 10) / 10;
      const irz = Math.round(rz * 0.55 * 10) / 10;
      const t = 0.16;
      [
        [0, 0.02, -irz, irx * 2, t],
        [0, 0.02, irz, irx * 2, t],
        [-irx, 0.02, 0, t, irz * 2],
        [irx, 0.02, 0, t, irz * 2],
      ].forEach(([sx, sy, sz, sw, sd]) => {
        const m = new THREE.Mesh(cgeo(THREE.PlaneGeometry, sw, sd), frameMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(sx, sy, sz);
        worldGroup.add(m);
      });
    }
  }

  static _buildSoftPerimeter(worldGroup, pal, state, envType) {
    const { shape, rx, rz } = state.bounds;

    if (shape === 'circle') {
      // Glowing ground boundary ring + survey beacons around the clearing
      const ring = new THREE.Mesh(
        cgeo(THREE.RingGeometry, rx - 0.12, rx + 0.12, 64),
        basicMat(pal.accent, 0.35)
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      worldGroup.add(ring);

      const beaconCount = Math.max(12, Math.round(rx * 0.7));
      const posts = [];
      const caps = [];
      for (let i = 0; i < beaconCount; i++) {
        const a = (i / beaconCount) * Math.PI * 2;
        const bx = Math.cos(a) * (rx + 0.6);
        const bz = Math.sin(a) * (rx + 0.6);
        if (isSouthCorridor(bx, bz, rx, rz)) continue;
        posts.push({ x: bx, y: 0.45, z: bz });
        caps.push({ x: bx, y: 0.95, z: bz });
      }
      addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.12, 0.18, 0.9, 6), stdMat(pal.wall, 0, 0, 0.5, 0.6), posts);
      addInstanced(worldGroup, cgeo(THREE.OctahedronGeometry, 0.2, 0), glowMat(pal.accent, 1.8), caps);
    } else {
      // Subtle floor perimeter trim + low corner & edge bollards (never giant walls blocking view!)
      const trimMat = basicMat(pal.accent, 0.42);
      const t = 0.16;
      const strips = [
        [0, 0.03, -rz, rx * 2, t],
        [0, 0.03, rz, rx * 2, t],
        [-rx, 0.03, 0, t, rz * 2],
        [rx, 0.03, 0, t, rz * 2],
      ];
      strips.forEach(([sx, sy, sz, sw, sd]) => {
        const m = new THREE.Mesh(cgeo(THREE.PlaneGeometry, sw, sd), trimMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(sx, sy, sz);
        worldGroup.add(m);
      });

      const bollards = [
        { x: -rx, y: 0.6, z: -rz },
        { x: rx, y: 0.6, z: -rz },
        { x: -rx, y: 0.6, z: rz },
        { x: rx, y: 0.6, z: rz },
      ];
      const stepX = Math.max(1, Math.floor((rx * 2) / 16));
      for (let i = 1; i < stepX; i++) {
        const bx = -rx + (i / stepX) * (rx * 2);
        bollards.push({ x: bx, y: 0.6, z: -rz });
      }
      const stepZ = Math.max(1, Math.floor((rz * 2) / 16));
      for (let i = 1; i < stepZ; i++) {
        const bz = -rz + (i / stepZ) * (rz * 2);
        bollards.push({ x: -rx, y: 0.6, z: bz });
        bollards.push({ x: rx, y: 0.6, z: bz });
      }
      addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 0.45, 1.2, 0.45), stdMat(pal.wall, pal.accent, 0.35), bollards);
    }
  }

  // ==================== 1. MARSH PLANET (Living Bioluminescent World) ====================
  static _buildMarshPlanet(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    // Vast horizon ground & swamp water sheet
    const horizonGround = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x07170e, 0x031008, 0.2, 0.9, 0.05)
    );
    horizonGround.rotation.x = -Math.PI / 2;
    horizonGround.position.y = -0.55;
    worldGroup.add(horizonGround);

    const water = new THREE.Mesh(
      cgeo(THREE.RingGeometry, rx + 0.5, 225, 48),
      glowMat(0x0b3a2c, 0.35, 0.72)
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.32;
    worldGroup.add(water);

    // Outer gnarled cyber-trees + glowing reed clusters
    const trunks = [];
    const crowns = [];
    const reeds = [];
    for (let i = 0; i < 96; i++) {
      const a = rng() * Math.PI * 2;
      const dist = rx + 6 + rng() * 62;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      if (isSouthCorridor(tx, tz, rx, rz)) {
        reeds.push({ x: tx, y: 0.35, z: tz, s: 0.8 + rng() * 0.5 });
        continue;
      }
      const scale = 0.85 + rng() * 1.1;
      trunks.push({ x: tx, y: 1.8 * scale - 0.3, z: tz, sx: scale, sy: scale, sz: scale, ry: rng() * Math.PI });
      crowns.push({ x: tx, y: 3.9 * scale - 0.3, z: tz, sx: scale * 1.1, sy: scale * 0.8, sz: scale * 1.1, ry: rng() * Math.PI });
      if (i % 2 === 0) {
        reeds.push({ x: tx + (rng() - 0.5) * 2.5, y: 0.5, z: tz + (rng() - 0.5) * 2.5, s: 0.7 + rng() * 0.8 });
      }
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.28, 0.52, 3.6, 6), stdMat(0x1f1914, 0, 0, 0.9, 0.1), trunks);
    addInstanced(worldGroup, cgeo(THREE.DodecahedronGeometry, 1.45, 0), stdMat(0x114f31, 0x00ff88, 0.22, 0.65, 0.1), crowns);
    addInstanced(worldGroup, cgeo(THREE.ConeGeometry, 0.22, 1.6, 5), glowMat(0x00ffaa, 1.1), reeds);

    // Distant Sky-Hive silhouette spires on northern horizon
    const spires = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.1 - (i / 8) * Math.PI * 0.8;
      const d = rx + 42 + rng() * 38;
      spires.push({ x: Math.cos(a) * d, y: 16 + rng() * 14, z: Math.sin(a) * d, sx: 2.5 + rng() * 2, sy: 1 + rng() * 0.8, sz: 2.5 + rng() * 2 });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.8, 2.2, 34, 6), stdMat(0x0c1c18, 0x00f0ff, 0.35), spires);

    // Subtle swamp mist ring pulse
    anims.push((_, elapsed) => {
      water.material.emissiveIntensity = 0.3 + Math.sin(elapsed * 1.2) * 0.08;
    });
  }

  // ==================== 2. INDUSTRIAL HIVE (Elevated Deck Over Reactor Abyss) ====================
  static _buildIndustrialHive(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    // Deep reactor abyss below deck
    const abyss = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      glowMat(0x280d05, 0.7)
    );
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.y = -9;
    worldGroup.add(abyss);

    // Support columns & outer girders descending into abyss
    const cols = [];
    const pipes = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const d = Math.max(rx, rz) + 6 + (i % 3) * 8;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      cols.push({ x, y: -1, z, sx: 1.2, sy: 1.5, sz: 1.2 });
    }
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      pipes.push({ x: side * (rx + 7), y: 2.2 + (i % 3) * 2.1, z: -28 + i * 7, rz: Math.PI / 2, sx: 0.7, sy: 4.5, sz: 0.7 });
    }
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.6, 18, 1.6), stdMat(0x16221c, 0x00ff88, 0.12, 0.35, 0.75), cols);
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.45, 0.45, 8, 8), stdMat(0x3a261a, 0xff6622, 0.25, 0.35, 0.8), pipes);

    anims.push((_, elapsed) => {
      abyss.material.emissiveIntensity = 0.62 + Math.sin(elapsed * 2.0) * 0.14;
    });
  }

  // ==================== 3. SKY DOCKS (Floating Cloud Sea + Distant Sky-Hives) ====================
  static _buildSkyDocks(worldGroup, pal, state, rng, anims) {
    const { rx } = state.bounds;
    const cloudDeck = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x0b1a24, 0x072430, 0.45, 0.9, 0.05)
    );
    cloudDeck.rotation.x = -Math.PI / 2;
    cloudDeck.position.y = -7.5;
    worldGroup.add(cloudDeck);

    const clouds = [];
    for (let i = 0; i < 72; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.max(rx * 0.6, 18) + rng() * 95;
      clouds.push({ x: Math.cos(a) * d, y: -4.2 - rng() * 2.5, z: Math.sin(a) * d, sx: 4 + rng() * 6, sy: 1.1, sz: 3 + rng() * 5 });
    }
    const cloudInst = addInstanced(worldGroup, cgeo(THREE.DodecahedronGeometry, 1.0, 0), stdMat(0x1c3a44, 0x00f0ff, 0.15, 0.9, 0), clouds);

    // Distant floating hive citadels
    const hives = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.15 - (i / 5) * Math.PI * 0.7;
      const d = rx + 42 + rng() * 32;
      hives.push({ x: Math.cos(a) * d, y: 8 + rng() * 10, z: Math.sin(a) * d, sx: 3.5, sy: 2.2, sz: 3.5 });
    }
    addInstanced(worldGroup, cgeo(THREE.OctahedronGeometry, 3.2, 0), stdMat(0x222c38, 0xffaa22, 0.3), hives);

    if (cloudInst) {
      anims.push((dt) => {
        cloudInst.rotation.y += dt * 0.015;
      });
    }
  }

  // ==================== 4. SCRAP PLANET (Barren Wasteland & Derelict Hulks) ====================
  static _buildScrapPlanet(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const wasteland = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x1f1309, 0x100803, 0.15, 0.92, 0.15)
    );
    wasteland.rotation.x = -Math.PI / 2;
    wasteland.position.y = -0.45;
    worldGroup.add(wasteland);

    const heaps = [];
    const girders = [];
    for (let i = 0; i < 88; i++) {
      const a = rng() * Math.PI * 2;
      const d = rx + 6 + rng() * 65;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      heaps.push({ x, y: 0.4 + rng() * 1.4, z, sx: 1.4 + rng() * 2.2, sy: 0.8 + rng() * 1.6, sz: 1.4 + rng() * 2.2, ry: rng() * Math.PI });
      if (i % 2 === 0) {
        girders.push({ x: x + (rng() - 0.5) * 2, y: 2.2 + rng() * 2, z: z + (rng() - 0.5) * 2, rx: (rng() - 0.5) * 0.6, rz: (rng() - 0.5) * 0.8, sx: 0.3, sy: 3 + rng() * 3, sz: 0.3 });
      }
    }
    addInstanced(worldGroup, cgeo(THREE.DodecahedronGeometry, 1.2, 0), stdMat(0x3a2515, 0x220c02, 0.1, 0.8, 0.4), heaps);
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 0.6, 2.0, 0.6), stdMat(0x4f3a28, 0xff6600, 0.15, 0.45, 0.75), girders);

    // Distant tilted derelict ship hulls on northern skyline
    const hulls = [];
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.2 - (i / 3) * Math.PI * 0.6;
      const d = rx + 44 + rng() * 28;
      hulls.push({ x: Math.cos(a) * d, y: 5.5, z: Math.sin(a) * d, rx: 0.25, ry: rng() * 2, rz: 0.35, sx: 4, sy: 2.5, sz: 10 });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 1.5, 2.4, 2.5, 7), stdMat(0x2d1e14, 0xff4400, 0.12, 0.6, 0.65), hulls);
  }

  // ==================== 5. NEON SWAMP (Bioluminescent Electric Waterways) ====================
  static _buildNeonSwamp(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const sea = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      glowMat(0x061a3a, 0.55, 0.9)
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -2.25;
    worldGroup.add(sea);

    const stems = [];
    const caps = [];
    for (let i = 0; i < 72; i++) {
      const a = rng() * Math.PI * 2;
      const d = rx + 6 + rng() * 60;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      const h = 1.6 + rng() * 2.5;
      stems.push({ x, y: -2.2 + h, z, sy: h });
      caps.push({ x, y: -2.2 + h * 2, z, sx: 1.2 + rng(), sy: 0.5, sz: 1.2 + rng() });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.18, 0.28, 2.0, 6), stdMat(0x0e2248, 0x00f0ff, 0.35), stems);
    addInstanced(worldGroup, cgeo(THREE.ConeGeometry, 1.2, 0.9, 8), glowMat(0xff33cc, 1.3), caps);

    anims.push((_, elapsed) => {
      sea.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 2.2) * 0.1;
    });
  }

  // ==================== 6. CHRONOS RUINS (Past/Present Temporal Temple) ====================
  static _buildChronosRuins(worldGroup, pal, state, rng, eraHooks) {
    const { rx, rz } = state.bounds;
    const outerFloorMat = stdMat(0x091c18, 0x041210, 0.2, 0.85, 0.15);
    const outerGround = new THREE.Mesh(cgeo(THREE.PlaneGeometry, 460, 460), outerFloorMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.5;
    worldGroup.add(outerGround);

    const colMat = stdMat(0x214a40, 0x00f0ff, 0.18, 0.5, 0.3);
    const trimMat = glowMat(0x00f0ff, 1.2);
    const cols = [];
    const caps = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const d = rx + 6 + (i % 3) * 10;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      const brokenH = 0.7 + rng() * 0.9;
      cols.push({ x, y: 2.2 * brokenH, z, sy: brokenH });
      caps.push({ x, y: 4.4 * brokenH, z });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.55, 0.65, 4.4, 8), colMat, cols);
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.4, 0.35, 1.4), trimMat, caps);

    eraHooks.push((isPast) => {
      outerFloorMat.color.setHex(isPast ? 0x3b3114 : 0x091c18);
      outerFloorMat.emissive.setHex(isPast ? 0x1e1806 : 0x041210);
      colMat.color.setHex(isPast ? 0xe8dec0 : 0x214a40);
      colMat.emissive.setHex(isPast ? 0x554411 : 0x00f0ff);
      trimMat.color.setHex(isPast ? 0xffd45a : 0x00f0ff);
      trimMat.emissive.setHex(isPast ? 0xffd45a : 0x00f0ff);
    });
  }

  // ==================== 7. BIOMASS MARKET (Subterranean Neon Bazaar) ====================
  static _buildBiomassMarket(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const cavernFloor = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x120616, 0x09030c, 0.25, 0.85, 0.2)
    );
    cavernFloor.rotation.x = -Math.PI / 2;
    cavernFloor.position.y = -0.5;
    worldGroup.add(cavernFloor);

    const stalls = [];
    const vats = [];
    const lanterns = [];
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * Math.PI * 2;
      const d = rx + 6 + (i % 3) * 9;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      stalls.push({ x, y: 1.5 + (i % 2) * 1.2, z, sx: 2.4, sy: 1.5 + (i % 3) * 0.6, sz: 2.4, ry: -a });
      if (i % 3 === 0) {
        vats.push({ x: x * 1.15, y: 2.2, z: z * 1.15 });
      }
      lanterns.push({ x, y: 4.5 + (i % 2) * 1.5, z });
    }
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.6, 2.2, 1.6), stdMat(0x2e123a, 0xe033ff, 0.2), stalls);
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 1.1, 1.1, 4.2, 10), glowMat(0xffaa22, 1.1, 0.85), vats);
    const lInst = addInstanced(worldGroup, cgeo(THREE.OctahedronGeometry, 0.42, 0), glowMat(0xff44cc, 1.8), lanterns);

    if (lInst) {
      anims.push((_, elapsed) => {
        lInst.position.y = Math.sin(elapsed * 1.5) * 0.22;
      });
    }
  }

  // ==================== 8. DESERT MOON (Mesas, Craters & Ringed Gas Giant) ====================
  static _buildDesertMoon(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const desert = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x2b1b0a, 0x150c04, 0.15, 0.94, 0.05)
    );
    desert.rotation.x = -Math.PI / 2;
    desert.position.y = -0.45;
    worldGroup.add(desert);

    const mesas = [];
    for (let i = 0; i < 68; i++) {
      const a = rng() * Math.PI * 2;
      const d = rx + 8 + rng() * 80;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      const h = 2.5 + rng() * 7;
      mesas.push({ x, y: h * 0.5 - 0.5, z, sx: 2.5 + rng() * 3.5, sy: h, sz: 2.5 + rng() * 3.5, ry: rng() * Math.PI });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.65, 1.1, 1.0, 7), stdMat(0x5a3418, 0xff7722, 0.08, 0.88, 0.1), mesas);

    // Colossal Ringed Gas Giant on the northern horizon
    const planetGroup = new THREE.Group();
    planetGroup.position.set(22, 32, -(rx + 85));
    const planet = new THREE.Mesh(
      cgeo(THREE.SphereGeometry, 20, 24, 18),
      stdMat(0xd47a32, 0x552208, 0.35, 0.7, 0.1)
    );
    const ring = new THREE.Mesh(
      cgeo(THREE.RingGeometry, 26, 36, 36),
      basicMat(0xffcc77, 0.55)
    );
    ring.rotation.x = Math.PI / 2.4;
    ring.rotation.y = 0.25;
    planetGroup.add(planet, ring);
    worldGroup.add(planetGroup);

    anims.push((dt) => {
      planet.rotation.y += dt * 0.03;
    });
  }

  // ==================== 9. JADE ENCLAVE (Aztec-Frog Pyramids & Waterfalls) ====================
  static _buildJadeEnclave(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const jungle = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x041812, 0x02100a, 0.25, 0.85, 0.1)
    );
    jungle.rotation.x = -Math.PI / 2;
    jungle.position.y = -6.5;
    worldGroup.add(jungle);

    const pyramids = [];
    const caps = [];
    const falls = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const d = rx + 10 + (i % 3) * 14;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      const sc = 1.8 + rng() * 2.2;
      pyramids.push({ x, y: -6.5 + 2.5 * sc, z, sx: sc, sy: sc, sz: sc });
      caps.push({ x, y: -6.5 + 5.1 * sc, z, sx: sc * 0.4, sy: sc * 0.4, sz: sc * 0.4 });
    }
    // Holographic waterfall curtains along north/east/west terrace drops
    [-rx - 0.5, rx + 0.5].forEach((fx) => {
      falls.push({ x: fx, y: -3.2, z: 0, sx: 0.4, sy: 6.4, sz: rz * 1.4 });
    });
    falls.push({ x: 0, y: -3.2, z: -rz - 0.5, sx: rx * 1.4, sy: 6.4, sz: 0.4 });

    addInstanced(worldGroup, cgeo(THREE.ConeGeometry, 2.6, 5.0, 4), stdMat(0x114d3d, 0x00ffaa, 0.18, 0.4, 0.5), pyramids);
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.4, 1.4, 1.4), glowMat(0xffd45a, 1.4), caps);
    const fallInst = addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1, 1, 1), glowMat(0x00ffdd, 1.2, 0.48), falls);

    if (fallInst) {
      anims.push((_, elapsed) => {
        fallInst.material.emissiveIntensity = 1.0 + Math.sin(elapsed * 3.0) * 0.25;
      });
    }
  }

  // ==================== 10. GLITCH VOID (Matrix Code Pillars & Fractured Chunks) ====================
  static _buildGlitchVoid(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const voidGrid = new THREE.GridHelper(360, 90, 0x00ff44, 0x082a12);
    voidGrid.position.y = -4.5;
    voidGrid.material.opacity = 0.3;
    voidGrid.material.transparent = true;
    worldGroup.add(voidGrid);

    const monoliths = [];
    const errors = [];
    for (let i = 0; i < 60; i++) {
      const a = rng() * Math.PI * 2;
      const d = rx + 6 + rng() * 64;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      monoliths.push({ x, y: (rng() - 0.3) * 6, z, sx: 0.7, sy: 2 + rng() * 5, sz: 0.7 });
      if (i % 3 === 0) {
        errors.push({ x: x + (rng() - 0.5) * 4, y: 2 + rng() * 6, z: z + (rng() - 0.5) * 4, s: 0.8 + rng() * 0.9 });
      }
    }
    const mInst = addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.2, 3.0, 1.2), glowMat(0x00ff44, 1.1, 0.7), monoliths);
    const eInst = addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.0, 1.0, 1.0), basicMat(0xff00ff, 0.75, true), errors);

    anims.push((dt, elapsed) => {
      if (mInst) mInst.position.y = Math.sin(elapsed * 1.4) * 0.5;
      if (eInst) eInst.rotation.y += dt * 0.08;
    });
  }

  // ==================== 11. CITADEL INTERIOR (Sterile White & Orange Megastructure) ====================
  static _buildCitadelInterior(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;
    const lowerDeck = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, 460, 460),
      stdMat(0x0d1118, 0x06080d, 0.2, 0.5, 0.6)
    );
    lowerDeck.rotation.x = -Math.PI / 2;
    lowerDeck.position.y = -6.5;
    worldGroup.add(lowerDeck);

    const racks = [];
    const lights = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      const d = Math.max(rx, rz) + 6 + (i % 3) * 9;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      racks.push({ x, y: 2.5, z, sx: 1.8, sy: 3.5, sz: 1.4, ry: -a });
      lights.push({ x, y: 4.5, z, ry: -a });
    }
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.4, 3.2, 1.0), stdMat(0xd4dde8, 0x1a2230, 0.15, 0.3, 0.65), racks);
    addInstanced(worldGroup, cgeo(THREE.BoxGeometry, 1.5, 0.28, 1.1), glowMat(0xff6600, 1.9), lights);
  }

  // ==================== 12. ORBITAL PALACE & FINALE (Overlooking Curved Home Planet) ====================
  static _buildOrbitalPalace(worldGroup, pal, state, rng, anims) {
    const { rx, rz } = state.bounds;

    // Giant curved amphibian homeworld glowing below the orbital sanctum!
    const homeworld = new THREE.Mesh(
      cgeo(THREE.SphereGeometry, 78, 32, 24),
      stdMat(0x0c4a38, 0x052822, 0.55, 0.65, 0.1)
    );
    homeworld.position.set(0, -90, -18);
    worldGroup.add(homeworld);

    const atmoRing = new THREE.Mesh(
      cgeo(THREE.TorusGeometry, 81, 0.55, 8, 64),
      glowMat(0x00f0ff, 1.3, 0.65)
    );
    atmoRing.position.set(0, -90, -18);
    atmoRing.rotation.x = Math.PI / 2.2;
    worldGroup.add(atmoRing);

    // Floating shattered royal gold & purple colonnade ruins
    const pillars = [];
    const gems = [];
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const d = Math.max(rx, rz) + 6 + (i % 3) * 10;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (isSouthCorridor(x, z, rx, rz)) continue;
      pillars.push({ x, y: (i % 3) * 1.4, z, sx: 1.0, sy: 1.5 + rng(), sz: 1.0 });
      gems.push({ x, y: 4.5 + (i % 3) * 1.4, z });
    }
    addInstanced(worldGroup, cgeo(THREE.CylinderGeometry, 0.5, 0.7, 5.2, 6), stdMat(0x3b1a54, 0xffd45a, 0.2, 0.35, 0.7), pillars);
    addInstanced(worldGroup, cgeo(THREE.OctahedronGeometry, 0.55, 0), glowMat(0xffd45a, 2.0), gems);

    anims.push((dt) => {
      homeworld.rotation.y += dt * 0.025;
      atmoRing.rotation.z += dt * 0.04;
    });
  }

  // ==================== 2.5D SIDE-SCROLLING SPACESHIP / CITADEL BACKDROP ====================
  static buildSideScrollBackdrop(worldGroup, chapter, sector, len, state) {
    const pal = chapter.palette;
    const envType = sector.envType || chapter.envType || 'cargo_ship';
    const isCitadel = envType === 'citadel_interior';

    // Deep outer space starfield + planet beyond viewport windows
    const spaceBack = new THREE.Mesh(
      cgeo(THREE.PlaneGeometry, len + 100, 62),
      basicMat(isCitadel ? 0x080c12 : 0x050208)
    );
    spaceBack.position.set(0, 8, -18);
    worldGroup.add(spaceBack);

    const planet = new THREE.Mesh(
      cgeo(THREE.SphereGeometry, 14, 24, 18),
      stdMat(isCitadel ? 0x226688 : 0x992233, isCitadel ? 0x00f0ff : 0xff3344, 0.35)
    );
    planet.position.set(12, 10, -16);
    worldGroup.add(planet);

    // Lower hull / deck structure extending far horizontally
    const lowerDeck = new THREE.Mesh(
      cgeo(THREE.BoxGeometry, len + 60, 7, 10),
      stdMat(isCitadel ? 0x1a202b : 0x1a090c, pal.accent, 0.08, 0.5, 0.6)
    );
    lowerDeck.position.set(0, -4.9, -1);
    worldGroup.add(lowerDeck);

    // Structural bulkhead ribs + overhead girders + viewport frame bars
    const ribs = [];
    const pipes = [];
    const ribCount = Math.ceil((len + 32) / 8);
    const startX = -(ribCount * 8) / 2;
    for (let i = 0; i < ribCount; i++) {
      const rx = startX + i * 8;
      ribs.push({ x: rx, y: 5.8, z: -4.8 });
      if (i % 2 === 0) {
        pipes.push({ x: rx + 4, y: 9.2, z: -4.2, rz: Math.PI / 2 });
      }
    }
    addInstanced(
      worldGroup,
      cgeo(THREE.BoxGeometry, 1.1, 16, 1.2),
      stdMat(isCitadel ? 0xd4dde8 : 0x3b151d, pal.accent, 0.14, 0.35, 0.75),
      ribs
    );
    addInstanced(
      worldGroup,
      cgeo(THREE.CylinderGeometry, 0.28, 0.28, 8.2, 8),
      stdMat(isCitadel ? 0xff6600 : 0x883322, pal.accent, 0.25, 0.4, 0.8),
      pipes
    );

    // Upper ceiling lintel with recessed space viewports below it
    const ceiling = new THREE.Mesh(
      cgeo(THREE.BoxGeometry, len + 60, 2.4, 4.5),
      stdMat(isCitadel ? 0x222933 : 0x260c12, pal.accent, 0.1)
    );
    ceiling.position.set(0, 12.8, -3.2);
    worldGroup.add(ceiling);

    state.envController = {
      update(dt) {
        planet.rotation.y += dt * 0.04;
      },
      setEra() {},
    };
    return state.envController;
  }
}
