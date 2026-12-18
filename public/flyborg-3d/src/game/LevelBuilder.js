import * as THREE from 'three';
import { cgeo } from '../engine/Resources.js';
import { MeshFactory } from '../engine/MeshFactory.js';
import { EnvironmentBuilder } from '../engine/EnvironmentBuilder.js';

function makeStd(color, emissive = 0x000000, emissiveIntensity = 0, roughness = 0.65, metalness = 0.25) {
  return new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness, metalness });
}

function makeGlow(color, intensity = 1.6, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    transparent: opacity < 1,
    opacity,
  });
}

function r1(v) {
  return Math.round(v * 10) / 10;
}

export class LevelBuilder {
  static buildSectorWorld(worldGroup, chapter, sector, state) {
    const pal = chapter.palette;
    const p = sector.params || {};
    const isSide = (sector.camera || chapter.camera) === 'sidescroll';

    if (isSide) {
      return LevelBuilder._buildSideScrollWorld(worldGroup, chapter, pal, sector, p, state);
    }
    return LevelBuilder._buildArenaWorld(worldGroup, chapter, pal, sector, p, state);
  }

  static _buildArenaWorld(worldGroup, chapter, pal, sector, p, state) {
    const size = p.arena || 48;
    const half = size / 2;
    const envType = sector.envType || chapter.envType || 'marsh_planet';
    const shape = sector.boundShape || chapter.boundShape || 'rect';
    const hasAbyss = !!(p.skyDrop || p.pipeCourse || p.movingPads || p.sinkingPads || p.pulsingPads || p.crumbleRate);

    state.bounds = {
      shape: hasAbyss ? 'rect' : shape,
      rx: half,
      rz: half,
    };

    // Build contextual outer world, sky/horizon scenery, floor, and soft perimeter
    EnvironmentBuilder.build(worldGroup, chapter, sector, state, { hasAbyss });

    if (sector.mode === 'boss' || sector.mode === 'finale') {
      state.spawnPos.set(0, 0.5, Math.min(half * 0.45, 13));
    } else if (sector.mode === 'horsefly') {
      state.spawnPos.set(0, 1.5, p.rings ? half * 0.78 : half * 0.42);
    } else if (sector.mode === 'zapper') {
      state.spawnPos.set(0, 0.5, Math.min(half * 0.22, 6));
    } else if (
      sector.mode === 'dialogue_story' ||
      sector.mode === 'stealth' ||
      sector.mode === 'switches' ||
      p.ashSlow ||
      p.tiers
    ) {
      state.spawnPos.set(0, 0.5, half - 4.5);
    } else {
      state.spawnPos.set(0, 0.5, Math.min(half * 0.5, 14));
    }

    if (!hasAbyss) {
      state.platforms.push({ x: 0, z: 0, w: size, d: size, y: 0, kind: 'solid' });
    } else if (p.crumbleRate) {
      // Grid of crumbling tiles over void / orbital sky
      const cols = Math.max(7, Math.min(11, Math.floor((size - 2) / 4.6) | 1));
      const rows = cols;
      const mid = Math.floor(cols / 2);
      const tileW = r1((size - 2) / cols);
      const start = -(cols - 1) * tileW * 0.5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tx = start + c * tileW;
          const tz = start + r * tileW;
          const isSafeStart = r >= rows - 2 && Math.abs(c - mid) <= 1;
          const isExitTile = r === 0 && c === mid;
          const tileMesh = new THREE.Mesh(
            cgeo(THREE.BoxGeometry, r1(tileW - 0.25), 0.6, r1(tileW - 0.25)),
            makeStd(isExitTile ? pal.accent : pal.floor, pal.accent, isExitTile ? 0.5 : 0.12)
          );
          tileMesh.position.set(tx, -0.3, tz);
          tileMesh.receiveShadow = true;
          worldGroup.add(tileMesh);
          state.platforms.push({
            x: tx,
            z: tz,
            w: tileW - 0.2,
            d: tileW - 0.2,
            y: 0,
            kind: isSafeStart || isExitTile ? 'solid' : 'crumble',
            mesh: tileMesh,
            timer: 0,
            triggered: false,
            fallen: false,
          });
        }
      }
      state.spawnPos.set(0, 0.5, start + (rows - 1) * tileW);
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, start, state);
    } else {
      // Floating pads / Lily pads / Sky docks over glowing fluid or cloud abyss
      const fluidSize = Math.max(360, size * 4);
      const fluid = new THREE.Mesh(
        cgeo(THREE.PlaneGeometry, fluidSize, fluidSize),
        makeGlow(pal.hazard, 0.75, envType === 'sky_docks' ? 0.32 : 0.58)
      );
      fluid.rotation.x = -Math.PI / 2;
      fluid.position.y = -2.2;
      worldGroup.add(fluid);

      const startZ = half - 4;
      const endZ = -half + 4;
      LevelBuilder._addPad(worldGroup, pal, state, 0, startZ, 9.5, 6, 0, 'solid');
      state.spawnPos.set(0, 0.5, startZ);

      const spanZ = (startZ - 3) - (endZ + 3);
      const rows = Math.max(5, Math.round(spanZ / 5.2));
      const stepZ = spanZ / (rows + 1);
      const padW = p.pipeCourse ? 3.0 : 4.8;
      const padD = p.pipeCourse ? 3.5 : 3.7;
      const xOff = p.pipeCourse ? 3.8 : Math.min(half * 0.28, 6.2);

      for (let i = 0; i < rows; i++) {
        const z = (startZ - 3) - (i + 1) * stepZ;
        let kind = 'solid';
        if (p.movingPads) kind = 'moving';
        else if (p.sinkingPads) kind = 'sinking';
        else if (p.pulsingPads) kind = 'pulsing';

        if (i % 2 === 0) {
          LevelBuilder._addPad(worldGroup, pal, state, -xOff, z, padW, padD, 0, kind, i * 2);
          LevelBuilder._addPad(worldGroup, pal, state, xOff, z, padW, padD, 0, kind, i * 2 + 1);
        } else {
          LevelBuilder._addPad(worldGroup, pal, state, 0, z, r1(padW + 0.6), padD, 0, kind, i * 2);
          if (!p.pipeCourse && !p.movingPads && size >= 46) {
            const outerX = xOff * 1.95;
            LevelBuilder._addPad(worldGroup, pal, state, -outerX, z, padW, padD, 0, kind, i * 2 + 1);
            LevelBuilder._addPad(worldGroup, pal, state, outerX, z, padW, padD, 0, kind, i * 2 + 2);
          }
        }
      }

      if (sector.mode === 'platform' || sector.mode === 'tongue_cross') {
        LevelBuilder._addPad(worldGroup, pal, state, 0, endZ, 10, 6, 0, 'solid');
        LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, endZ, state);
      } else {
        const island = r1(size * 0.65);
        LevelBuilder._addPad(worldGroup, pal, state, 0, 0, island, island, 0, 'solid');
        state.spawnPos.set(0, 0.5, size * 0.2);
      }
    }

    // Multi-tier Spire (Sector 1.5)
    if (p.tiers) {
      const tierW = r1(Math.min(18, size * 0.36));
      const tierD = 7.5;
      const stepZ = 8.5;
      const baseZ = half * 0.28;
      for (let t = 1; t <= p.tiers; t++) {
        const ty = t * 1.4;
        const tz = baseZ - (t - 1) * stepZ;
        LevelBuilder._addPad(worldGroup, pal, state, 0, tz, tierW, tierD, ty, 'solid');
        const bz = t === 1
          ? tz + tierD / 2 + 1.8
          : (baseZ - (t - 2) * stepZ) - tierD / 2 + 1.1;
        const by = (t - 1) * 1.4 + 0.05;
        const bx = t % 2 === 0 ? -3.5 : 3.5;
        const bPos = new THREE.Vector3(bx, by, bz);
        const bMesh = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.9, 1.0, 0.2, 12), makeGlow(0x00ffaa, 1.8));
        bMesh.position.copy(bPos);
        worldGroup.add(bMesh);
        state.bouncePads.push({ x: bPos.x, y: bPos.y, z: bPos.z, boost: 12.5 });
      }
      LevelBuilder._addExitPortal(worldGroup, 0xffd45a, 0, baseZ - (p.tiers - 1) * stepZ - 1.0, state, p.tiers * 1.4);
    }

    // Contextual inner cover props (never blocking spawn center, always safely inside bounds)
    if (!hasAbyss && !p.tiers && sector.mode !== 'horsefly') {
      const propCount = p.propTheme === 'shellvault' ? 16 : Math.min(18, Math.max(10, Math.round(size * 0.3)));
      for (let i = 0; i < propCount; i++) {
        const ang = (i / propCount) * Math.PI * 2 + 0.25;
        const rad = half * (i % 2 === 0 ? 0.42 : 0.72);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        if (
          Math.hypot(px - state.spawnPos.x, pz - state.spawnPos.z) < 5.5 ||
          Math.hypot(px, pz) < 5.5 ||
          Math.hypot(px, pz - (-half + 4.5)) < 5.5
        ) {
          continue;
        }
        if (p.propTheme === 'shellvault') {
          const shell = MeshFactory.createPlayerMesh('robed');
          shell.position.set(px, 0, pz);
          shell.rotation.z = (Math.random() - 0.5) * 0.4;
          shell.rotation.y = Math.random() * Math.PI * 2;
          if (shell.userData.parts.visor) shell.userData.parts.visor.material.emissiveIntensity = 0.15;
          worldGroup.add(shell);
        } else {
          LevelBuilder._addCoverProp(worldGroup, pal, envType, px, pz, i, state);
        }
      }
    }

    // Breakable walls (Sector 1.6)
    if (p.breakWalls) {
      for (let i = 0; i < p.breakWalls; i++) {
        const frac = p.breakWalls === 1 ? 0 : (i / (p.breakWalls - 1)) * 2 - 1;
        const wx = frac * (half * 0.55);
        const wz = i % 2 === 0 ? -half * 0.25 : half * 0.18;
        const wall = new THREE.Mesh(
          cgeo(THREE.BoxGeometry, 3.4, 2.0, 1.0),
          makeStd(0x664422, 0xffaa22, 0.45, 0.5, 0.3)
        );
        wall.position.set(wx, 1.0, wz);
        wall.castShadow = true;
        worldGroup.add(wall);
        state.breakWalls.push({ x: wx, z: wz, w: 3.4, d: 1.0, hp: 3, mesh: wall });
      }
    }

    // Conveyors (Sector 1.2)
    if (p.conveyors) {
      const cLen = r1(size * 0.58);
      const cOff = half * 0.36;
      [-cOff, cOff].forEach((cx, idx) => {
        const belt = new THREE.Mesh(
          cgeo(THREE.BoxGeometry, 3.8, 0.12, cLen),
          makeGlow(0xffaa22, 0.65, 0.85)
        );
        belt.position.set(cx, 0.06, 0);
        worldGroup.add(belt);
        state.conveyors.push({ x: cx, z: 0, w: 3.8, d: cLen, fx: 0, fz: idx === 0 ? -7 : 7 });
      });
    }

    // Toxic pools (Sector 1.4)
    if (p.toxicPools) {
      for (let i = 0; i < p.toxicPools; i++) {
        const ang = (i / p.toxicPools) * Math.PI * 2 + 0.4;
        const rad = half * (0.44 + (i % 2) * 0.16);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        const pool = new THREE.Mesh(
          cgeo(THREE.CircleGeometry, 3.0, 18),
          makeGlow(0xff5500, 1.1, 0.75)
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(px, 0.04, pz);
        worldGroup.add(pool);
        state.hazardZones.push({ x: px, z: pz, r: 2.9, dps: 16 });
      }
    }

    // Ash slow zones (Sector 2.3)
    if (p.ashSlow) {
      const stripCount = Math.max(4, Math.floor((size - 14) / 6.2));
      const stripW = r1(size - 8);
      for (let i = 0; i < stripCount; i++) {
        const t = stripCount === 1 ? 0.5 : i / (stripCount - 1);
        const pz = (half - 8) - t * ((half - 8) * 2);
        const pool = new THREE.Mesh(
          cgeo(THREE.BoxGeometry, stripW, 0.08, 3.2),
          makeStd(0x3a2a18, 0x553311, 0.2)
        );
        pool.position.set(0, 0.04, pz);
        worldGroup.add(pool);
        state.slowZones.push({ x: 0, z: pz, w: stripW, d: 3.2 });
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 4, state);
    }

    // Terminals (1.3, 10.3, 10.7)
    if (p.terminalCount) {
      for (let i = 0; i < p.terminalCount; i++) {
        const tx = p.terminalCount === 1 ? 0 : ((i / (p.terminalCount - 1)) * 2 - 1) * (half * 0.5);
        const tz = p.terminalCount === 1 ? -half * 0.22 : -half * 0.28 + (i % 2) * (half * 0.44);
        const base = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 1.1, 1.3, 0.3, 16), makeGlow(0x00f0ff, 1.2, 0.55));
        base.position.set(tx, 0.15, tz);
        const pillar = new THREE.Mesh(cgeo(THREE.BoxGeometry, 0.8, 1.8, 0.5), makeStd(0x112233, 0x00f0ff, 0.9));
        pillar.position.set(tx, 0.9, tz);
        worldGroup.add(base, pillar);
        state.terminals.push({ x: tx, z: tz, progress: 0, done: false, mesh: base, pillar });
      }
    }

    // Switches / Containment buttons / Valves / Blast doors
    if (p.switchCount) {
      for (let i = 0; i < p.switchCount; i++) {
        const ang = -Math.PI / 2 + (i / p.switchCount) * Math.PI * 2;
        const rad = half * 0.56;
        const sx = Math.cos(ang) * rad;
        const sz = Math.sin(ang) * rad;
        const sw = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.8, 0.95, 0.35, 12), makeGlow(0xffaa22, 1.6));
        sw.position.set(sx, 0.18, sz);
        worldGroup.add(sw);
        state.switches.push({ x: sx, z: sz, active: false, mesh: sw });
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 4, state, 0, true);
    }

    // Tongue Cross Levers / Server Cores / Vault Wheels
    if (p.leverCount) {
      const xOff = Math.min(half * 0.28, 6.2);
      for (let i = 0; i < p.leverCount; i++) {
        const frac = p.leverCount === 1 ? 0 : (i / (p.leverCount - 1)) * 2 - 1;
        let lx, lz;
        if (hasAbyss) {
          lx = (i % 2 === 0 ? -1 : 1) * (xOff + 4.4);
          lz = -frac * (half * 0.48);
          const lev = new THREE.Mesh(cgeo(THREE.OctahedronGeometry, 0.65, 0), makeGlow(0xff44aa, 2.0));
          lev.position.set(lx, 1.2, lz);
          const ped = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.55, 0.75, 3.6, 8), makeStd(0x2a2a38));
          ped.position.set(lx, -0.6, lz);
          worldGroup.add(lev, ped);
          state.levers.push({ x: lx, y: 1.2, z: lz, pulled: false, mesh: lev });
        } else {
          lx = frac * (half * 0.56);
          lz = -half * 0.12 - (i % 2) * (half * 0.34);
          const lev = new THREE.Mesh(cgeo(THREE.OctahedronGeometry, 0.65, 0), makeGlow(0xff44aa, 2.0));
          lev.position.set(lx, 1.2, lz);
          const ped = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.5, 0.7, 1.0, 8), makeStd(0x2a2a38));
          ped.position.set(lx, 0.5, lz);
          worldGroup.add(lev, ped);
          state.levers.push({ x: lx, y: 1.2, z: lz, pulled: false, mesh: lev });
        }
      }
    }

    // Chronos Era (Chapter 5)
    if (sector.mode === 'chronos') {
      const rift = new THREE.Mesh(cgeo(THREE.TorusGeometry, 1.3, 0.14, 8, 24), makeGlow(0x00f0ff, 2.2));
      rift.rotation.x = Math.PI / 2;
      rift.position.set(0, 0.15, half * 0.22);
      worldGroup.add(rift);
      state.chronos.riftMesh = rift;

      if (p.seedCount) {
        for (let i = 0; i < p.seedCount; i++) {
          const frac = p.seedCount === 1 ? 0 : (i / (p.seedCount - 1)) * 2 - 1;
          const sx = frac * (half * 0.48);
          const sz = -half * 0.28 + (i % 2) * 3.5;
          const seedMesh = MeshFactory.createVenusTrapMesh(false);
          seedMesh.position.set(sx, 0, sz);
          worldGroup.add(seedMesh);
          state.chronos.seeds.push({ x: sx, z: sz, collected: false, mesh: seedMesh });
        }
      }
      if (p.pots) {
        for (let i = 0; i < p.pots; i++) {
          const frac = p.pots === 1 ? 0 : (i / (p.pots - 1)) * 2 - 1;
          const px = frac * (half * 0.46);
          const pz = -half * 0.12;
          const pot = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.9, 0.7, 0.5, 10), makeStd(0x7a5522, 0xffd45a, 0.25));
          pot.position.set(px, 0.25, pz);
          const trap = MeshFactory.createVenusTrapMesh(true);
          trap.position.set(px, 0, pz);
          trap.visible = false;
          worldGroup.add(pot, trap);
          state.chronos.pots.push({ x: px, z: pz, planted: false, potMesh: pot, trapMesh: trap });
        }
      }
      if (p.floodPipe) {
        const fx = -half * 0.45;
        const pipe = new THREE.Mesh(cgeo(THREE.BoxGeometry, 2.5, 1.6, 1.6), makeGlow(0x00aaff, 1.4));
        pipe.position.set(fx, 0.8, 0);
        worldGroup.add(pipe);
        state.chronos.floodPipe = { x: fx, z: 0, broken: false, mesh: pipe };
        LevelBuilder._addExitPortal(worldGroup, 0xffd45a, 0, -half + 4, state, 0, true);
      }
      if (p.syncSwitch) {
        const sx = half * 0.42;
        const sz = -half * 0.22;
        const sPast = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.2, 1.2, 1.2), makeGlow(0xffd45a, 1.8));
        sPast.position.set(-sx, 0.6, sz);
        const sPres = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.2, 1.2, 1.2), makeGlow(0x00f0ff, 1.8));
        sPres.position.set(sx, 0.6, sz);
        worldGroup.add(sPast, sPres);
        state.chronos.syncPast = { x: -sx, z: sz, hitAt: -99, mesh: sPast };
        state.chronos.syncPres = { x: sx, z: sz, done: false, mesh: sPres };
      }
    }

    // Market (Chapter 6 & 11.6)
    if (sector.mode === 'market') {
      const nCount = p.nectarGoal || p.conveyorSort || 6;
      for (let i = 0; i < nCount; i++) {
        let nx, nz;
        if (p.conveyorSort) {
          nz = -half * 0.48 + (i / Math.max(1, nCount - 1)) * (half * 0.96);
          nx = (i % 2 === 0 ? -1 : 1) * (half * 0.35);
        } else {
          const ang = (i / nCount) * Math.PI * 2;
          const rad = half * (0.52 + (i % 2) * 0.22);
          nx = Math.cos(ang) * rad;
          nz = Math.sin(ang) * rad;
        }
        const orb = MeshFactory.createPickupMesh(0xffcc22);
        orb.position.set(nx, 0, nz);
        worldGroup.add(orb);
        state.nectarNodes.push({ x: nx, z: nz, collected: false, mesh: orb, speed: p.conveyorSort ? 2.5 : 0 });
      }
      if (p.stallCount) {
        const span = Math.min(12, half * 0.54);
        for (let i = 0; i < p.stallCount; i++) {
          const sx = p.stallCount === 1 ? 0 : ((i / (p.stallCount - 1)) * 2 - 1) * span;
          const sz = -half + 5.5;
          const stall = new THREE.Mesh(cgeo(THREE.BoxGeometry, 2.6, 1.6, 1.8), makeGlow(0xe033ff, 1.2));
          stall.position.set(sx, 0.8, sz);
          worldGroup.add(stall);
          state.stalls.push({ x: sx, z: sz, paid: false, mesh: stall });
        }
      }
    }

    // Zapper Bug-Trap Pylons (Chapter 7 & 11.5)
    if (sector.mode === 'zapper') {
      const count = p.pylonCount || 4;
      const rad = half * 0.44;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.PI / 4;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        const active = !!p.activeZapper;
        const pylon = new THREE.Mesh(
          cgeo(THREE.CylinderGeometry, 0.45, 0.65, 2.4, 8),
          makeGlow(active ? 0x00ffff : 0xffaa22, active ? 2.0 : 0.8)
        );
        pylon.position.set(px, 1.2, pz);
        worldGroup.add(pylon);
        state.zapperPylons.push({ x: px, z: pz, active, mesh: pylon });
      }
    }

    // Horsefly Rings & Rods (Chapter 7 & 11.4)
    if (sector.mode === 'horsefly') {
      if (p.rings) {
        const zStart = half * 0.58;
        const zEnd = -half * 0.58;
        for (let i = 0; i < p.rings; i++) {
          const t = p.rings === 1 ? 0.5 : i / (p.rings - 1);
          const rx = Math.sin(i * 1.35) * (half * 0.38);
          const rz = zStart - t * (zStart - zEnd);
          const ry = 1.8 + (i % 2) * 1.1;
          const ring = new THREE.Mesh(cgeo(THREE.TorusGeometry, 2.8, 0.22, 8, 24), makeGlow(0x00ffaa, 2.0));
          ring.position.set(rx, ry, rz);
          worldGroup.add(ring);
          state.flightRings.push({ x: rx, y: ry, z: rz, passed: false, mesh: ring });
        }
      }
      if (p.rods || p.beaconCount) {
        const cnt = p.rods || p.beaconCount;
        for (let i = 0; i < cnt; i++) {
          const ang = (i / cnt) * Math.PI * 2;
          const rad = half * (0.48 + (i % 2) * 0.2);
          const rx = Math.cos(ang) * rad;
          const rz = Math.sin(ang) * rad;
          const rod = MeshFactory.createPickupMesh(0xffaa22);
          rod.position.set(rx, 0.5, rz);
          worldGroup.add(rod);
          state.levers.push({ x: rx, y: 1.2, z: rz, pulled: false, mesh: rod });
        }
      }
      if (p.pillars) {
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2 + 0.3;
          const rad = half * (0.24 + (i % 4) * 0.16);
          const px = Math.cos(ang) * rad;
          const pz = Math.sin(ang) * rad;
          if (Math.hypot(px - state.spawnPos.x, pz - state.spawnPos.z) < 5.5) continue;
          if (state.flightRings.some((r) => Math.hypot(px - r.x, pz - r.z) < 5.5)) continue;
          const ph = 11 + (i % 3) * 2.5;
          const pil = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 1.0, 1.45, ph, 7), makeStd(pal.wall, 0xff5522, 0.2));
          pil.position.set(px, ph / 2, pz);
          worldGroup.add(pil);
          state.obstacles.push({ x: px, z: pz, r: 1.2, mesh: pil });
        }
      }
    }

    // Enclave Puzzles (Chapter 8.4 Mirrors & 8.5 Weights)
    if (sector.mode === 'enclave_puzzle') {
      if (p.mirrorCount) {
        const sun = new THREE.Mesh(cgeo(THREE.OctahedronGeometry, 1.0, 0), makeGlow(0xffd45a, 2.5));
        sun.position.set(0, 1.6, 0);
        worldGroup.add(sun);
        state.enclave.sunMesh = sun;
        const mRad = half * 0.46;
        for (let i = 0; i < p.mirrorCount; i++) {
          const ang = (i / p.mirrorCount) * Math.PI * 2;
          const mx = Math.cos(ang) * mRad;
          const mz = Math.sin(ang) * mRad;
          const pillar = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.1, 2.2, 0.35), makeGlow(0x00ffaa, 1.5));
          pillar.position.set(mx, 1.1, mz);
          pillar.rotation.y = ang + 1.1;
          worldGroup.add(pillar);
          const targetAngle = Math.atan2(-mz, -mx);
          state.enclave.mirrors.push({ x: mx, z: mz, angle: pillar.rotation.y, targetAngle, aligned: false, mesh: pillar });
        }
      }
      if (p.weightCount) {
        for (let i = 0; i < p.weightCount; i++) {
          const wx = (i - (p.weightCount - 1) / 2) * (half * 0.46);
          const tz = -half * 0.36;
          const sz = half * 0.28;
          const plate = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 1.2, 1.4, 0.25, 16), makeGlow(0x00ffaa, 1.1));
          plate.position.set(wx, 0.13, tz);
          const gold = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.0, 0.9, 1.0), makeGlow(0xffd45a, 1.8));
          gold.position.set(wx, 0.45, sz);
          worldGroup.add(plate, gold);
          state.enclave.weights.push({ x: wx, z: sz, targetX: wx, targetZ: tz, placed: false, mesh: gold, plateMesh: plate });
        }
      }
    }

    // Glitch Grounding Pylons (9.3)
    if (p.groundingPylons) {
      const gRad = half * 0.46;
      for (let i = 0; i < p.groundingPylons; i++) {
        const ang = (i / p.groundingPylons) * Math.PI * 2;
        const gx = Math.cos(ang) * gRad;
        const gz = Math.sin(ang) * gRad;
        const g = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.45, 0.6, 2.6, 8), makeGlow(0x00ff44, 1.8));
        g.position.set(gx, 1.3, gz);
        worldGroup.add(g);
        state.obstacles.push({ x: gx, z: gz, r: 0.7, mesh: g });
      }
    }

    // Stealth searchlights / Gas valves / Crushers / Dialogue exit
    if (p.crushers) {
      for (let i = 0; i < p.crushers; i++) {
        const frac = p.crushers === 1 ? 0 : (i / (p.crushers - 1)) * 2 - 1;
        const cx = frac * (half * 0.52);
        const cz = (i % 2 === 0 ? -1 : 1) * (half * 0.22);
        const crusher = new THREE.Mesh(cgeo(THREE.BoxGeometry, 3.0, 2.4, 3.0), makeGlow(0xff5522, 1.2));
        crusher.position.set(cx, 3.0, cz);
        worldGroup.add(crusher);
        state.crushers.push({ x: cx, z: cz, phase: i * 1.4, mesh: crusher });
      }
    }
    if (p.gasValves) {
      for (let i = 0; i < p.gasValves; i++) {
        const frac = p.gasValves === 1 ? 0 : (i / (p.gasValves - 1)) * 2 - 1;
        const vx = frac * (half * 0.5);
        const vz = half * 0.12 - (i % 2) * (half * 0.34);
        const valve = new THREE.Mesh(cgeo(THREE.TorusGeometry, 0.6, 0.15, 8, 16), makeGlow(0x00ff88, 1.8));
        valve.position.set(vx, 1.1, vz);
        worldGroup.add(valve);
        state.switches.push({ x: vx, z: vz, active: false, mesh: valve, killsPatrol: true });
      }
    }
    if (sector.mode === 'stealth' || sector.mode === 'dialogue_story') {
      if (sector.mode === 'dialogue_story') {
        state.spawnPos.set(0, 0.5, half - 4.5);
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 4.5, state, 0, sector.mode === 'stealth' && !!(p.switchCount || p.gasValves));
    }

    // Upgrade pickup placed safely inside circular OR rectangular bounds
    if (p.upgradePickup && sector.mode !== 'boss') {
      const safeR = half * 0.62;
      const ux = state.bounds.shape === 'circle' ? -safeR * 0.7 : -half * 0.58;
      const uz = state.bounds.shape === 'circle' ? -safeR * 0.7 : -half * 0.58;
      const uMesh = MeshFactory.createPickupMesh(0x00ffaa);
      uMesh.position.set(ux, 0, uz);
      worldGroup.add(uMesh);
      state.upgradePickups.push({ id: p.upgradePickup, x: ux, z: uz, collected: false, mesh: uMesh });
    }
  }

  static _addCoverProp(worldGroup, pal, envType, px, pz, i, state) {
    if (envType === 'marsh_planet') {
      // Mossy rock cluster with glowing cyber-node
      const rock = new THREE.Mesh(
        cgeo(THREE.DodecahedronGeometry, 0.85, 0),
        makeStd(0x1b3b28, 0x00ff88, 0.15, 0.8, 0.15)
      );
      rock.scale.set(1.2, 0.75, 1.0);
      rock.position.set(px, 0.5, pz);
      rock.castShadow = true;
      worldGroup.add(rock);
      state.obstacles.push({ x: px, z: pz, r: 0.9, mesh: rock });
    } else if (envType === 'scrap_planet' || envType === 'desert_moon') {
      const crate = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 1.5, 1.3, 1.5),
        makeStd(0x4a2c16, 0xff6600, 0.18, 0.65, 0.55)
      );
      crate.position.set(px, 0.65, pz);
      crate.rotation.y = i * 0.7;
      crate.castShadow = true;
      worldGroup.add(crate);
      state.obstacles.push({ x: px, z: pz, r: 0.9, mesh: crate });
    } else if (envType === 'jade_enclave') {
      const pyr = new THREE.Mesh(
        cgeo(THREE.ConeGeometry, 1.1, 2.8, 4),
        makeStd(0x166b52, 0x00ffaa, 0.2, 0.3, 0.6)
      );
      pyr.position.set(px, 1.4, pz);
      pyr.rotation.y = Math.PI / 4;
      pyr.castShadow = true;
      worldGroup.add(pyr);
      state.obstacles.push({ x: px, z: pz, r: 1.0, mesh: pyr });
    } else if (envType === 'citadel_interior') {
      const pod = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 1.2, 2.2, 1.2),
        makeStd(0xd4dde8, 0xff6600, 0.35, 0.3, 0.75)
      );
      pod.position.set(px, 1.1, pz);
      pod.castShadow = true;
      worldGroup.add(pod);
      state.obstacles.push({ x: px, z: pz, r: 0.85, mesh: pod });
    } else {
      const h = 1.8 + (i % 3) * 0.8;
      const pylon = new THREE.Mesh(
        cgeo(THREE.CylinderGeometry, 0.55, 0.72, h, 6),
        makeStd(pal.wall, pal.accent, 0.25, 0.4, 0.65)
      );
      pylon.position.set(px, h / 2, pz);
      pylon.castShadow = true;
      worldGroup.add(pylon);
      state.obstacles.push({ x: px, z: pz, r: 0.75, mesh: pylon });
    }
  }

  static _buildSideScrollWorld(worldGroup, chapter, pal, sector, p, state) {
    const len = p.length || 64;
    const halfLen = len / 2;

    state.bounds = { shape: 'rect', rx: halfLen - 1.5, rz: 2 };

    // Contextual spaceship / citadel interior with deep space windows & ribs
    EnvironmentBuilder.buildSideScrollBackdrop(worldGroup, chapter, sector, len, state);

    const hasGaps = !!(p.grappleHooks || p.searchlights);
    let lastSegY = 0;
    if (!hasGaps) {
      const floor = new THREE.Mesh(cgeo(THREE.BoxGeometry, len, 1.4, 5), makeStd(pal.floor, pal.accent, 0.1));
      floor.position.set(0, -0.7, 0);
      floor.receiveShadow = true;
      worldGroup.add(floor);
      state.sidePlatforms.push({ x: 0, y: 0, w: len, h: 1.4 });
    } else {
      const gap = 3.2;
      const segs = Math.max(4, Math.round(len / 14));
      const segW = r1((len - gap * (segs - 1)) / segs);
      lastSegY = ((segs - 1) % 2) * 1.4;
      for (let i = 0; i < segs; i++) {
        const sx = -halfLen + segW / 2 + i * (segW + gap);
        const sy = (i % 2) * 1.4;
        const seg = new THREE.Mesh(cgeo(THREE.BoxGeometry, segW, 1.2, 5), makeStd(pal.floor, pal.accent, 0.18));
        seg.position.set(sx, sy - 0.6, 0);
        worldGroup.add(seg);
        state.sidePlatforms.push({ x: sx, y: sy, w: segW, h: 1.2 });

        if (i < segs - 1) {
          const hx = sx + segW / 2 + gap / 2;
          const hy = Math.max(sy, ((i + 1) % 2) * 1.4) + 4.2;
          const hook = new THREE.Mesh(cgeo(THREE.TorusGeometry, 0.45, 0.1, 8, 14), makeGlow(0x00f0ff, 2.0));
          hook.position.set(hx, hy, 0);
          worldGroup.add(hook);
          state.levers.push({ x: hx, y: hy, z: 0, pulled: false, isHook: true, mesh: hook });
        }
      }
    }

    const platCount = Math.max(4, Math.floor((len - 16) / 11));
    for (let i = 0; i < platCount; i++) {
      const t = platCount === 1 ? 0.5 : i / (platCount - 1);
      const px = (-halfLen + 11) + t * (len - 22);
      const py = 2.6 + (i % 2) * 1.3;
      const plat = new THREE.Mesh(cgeo(THREE.BoxGeometry, 5.2, 0.45, 3.6), makeStd(pal.wall, pal.accent, 0.25));
      plat.position.set(px, py - 0.22, 0);
      worldGroup.add(plat);
      state.sidePlatforms.push({ x: px, y: py, w: 5.2, h: 0.45 });
    }

    if (p.steamJets) {
      for (let i = 0; i < p.steamJets; i++) {
        const t = p.steamJets === 1 ? 0.5 : i / (p.steamJets - 1);
        const jx = (-halfLen + 12) + t * (len - 24);
        const jet = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.45, 0.55, 3.2, 8), makeGlow(0xff6622, 1.5, 0.65));
        jet.position.set(jx, 1.6, 0);
        worldGroup.add(jet);
        state.steamJets.push({ x: jx, phase: i * 1.3, active: true, mesh: jet });
      }
    }

    if (p.ceilingSwitches) {
      for (let i = 0; i < p.ceilingSwitches; i++) {
        const t = p.ceilingSwitches === 1 ? 0.5 : i / (p.ceilingSwitches - 1);
        const cx = (-halfLen + 12) + t * (len - 24);
        const sw = new THREE.Mesh(cgeo(THREE.OctahedronGeometry, 0.55, 0), makeGlow(0x00ffaa, 2.0));
        sw.position.set(cx, 5.2, 0);
        worldGroup.add(sw);
        state.levers.push({ x: cx, y: 5.2, z: 0, pulled: false, mesh: sw });
      }
    }

    if (p.searchlights) {
      for (let i = 0; i < p.searchlights; i++) {
        const t = p.searchlights === 1 ? 0.5 : i / (p.searchlights - 1);
        const lx = (-halfLen + 12) + t * (len - 24);
        const beam = new THREE.Mesh(
          cgeo(THREE.ConeGeometry, 1.8, 6.5, 12),
          makeGlow(0xff2233, 1.3, 0.32)
        );
        beam.position.set(lx, 3.2, 0);
        worldGroup.add(beam);
        state.searchlights.push({ baseX: lx, x: lx, phase: i * 1.5, mesh: beam });
      }
    }

    if (p.switchCount) {
      for (let i = 0; i < p.switchCount; i++) {
        const t = p.switchCount === 1 ? 0.5 : i / (p.switchCount - 1);
        const sx = (-halfLen + 12) + t * (len - 24);
        const sw = new THREE.Mesh(cgeo(THREE.CylinderGeometry, 0.7, 0.85, 0.4, 12), makeGlow(0xffaa22, 1.8));
        sw.position.set(sx, 0.2, 0);
        worldGroup.add(sw);
        state.switches.push({ x: sx, z: 0, active: false, mesh: sw });
      }
    }

    if (sector.mode === 'boss') {
      state.spawnPos.set(-halfLen * 0.38, 0.6, 0);
    } else {
      state.spawnPos.set(-halfLen + 3.5, 0.6, 0);
    }
    LevelBuilder._addExitPortal(worldGroup, pal.accent, halfLen - 3.5, 0, state, lastSegY, !!(p.ceilingSwitches || p.switchCount));
    return true;
  }

  static _addPad(worldGroup, pal, state, x, z, w, d, y = 0, kind = 'solid', idx = 0) {
    const color = kind === 'sinking' ? 0x2266aa : kind === 'pulsing' ? 0xbb22cc : pal.floor;
    const mesh = new THREE.Mesh(
      cgeo(THREE.BoxGeometry, w, 0.55, d),
      makeStd(color, pal.accent, 0.22, 0.4, 0.35)
    );
    mesh.position.set(x, y - 0.28, z);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    state.platforms.push({
      x, z, w, d, y,
      baseX: x,
      kind,
      idx,
      mesh,
      timer: 0,
      triggered: false,
      fallen: false,
      visible: true,
    });
  }

  static _addExitPortal(worldGroup, color, x, z, state, y = 0, locked = false) {
    const ring = new THREE.Mesh(
      cgeo(THREE.TorusGeometry, 1.15, 0.14, 10, 24),
      makeGlow(locked ? 0xff4455 : color, 2.2)
    );
    ring.position.set(x, y + 1.25, z);
    const core = new THREE.Mesh(
      cgeo(THREE.CircleGeometry, 1.0, 20),
      makeGlow(locked ? 0xff2233 : color, 1.2, 0.45)
    );
    core.position.set(x, y + 1.25, z);
    worldGroup.add(ring, core);
    state.exitPortal = { x, y, z, locked, ring, core, color };
  }
}
