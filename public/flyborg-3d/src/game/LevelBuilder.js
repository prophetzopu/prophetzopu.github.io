import * as THREE from 'three';
import { MeshFactory } from '../engine/MeshFactory.js';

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

export class LevelBuilder {
  static buildSectorWorld(worldGroup, chapter, sector, state) {
    const pal = chapter.palette;
    const p = sector.params || {};
    const isSide = (sector.camera || chapter.camera) === 'sidescroll';

    if (isSide) {
      return LevelBuilder._buildSideScrollWorld(worldGroup, pal, sector, p, state);
    }
    return LevelBuilder._buildArenaWorld(worldGroup, pal, sector, p, state);
  }

  static _buildArenaWorld(worldGroup, pal, sector, p, state) {
    const size = p.arena || 26;
    const half = size / 2;

    // Floor or Void
    const hasAbyss = !!(p.skyDrop || p.pipeCourse || p.movingPads || p.sinkingPads || p.pulsingPads || p.crumbleRate);
    if (!hasAbyss) {
      const floorGeo = new THREE.BoxGeometry(size, 0.8, size);
      const floorMat = makeStd(pal.floor, pal.floor, 0.1, 0.75, 0.15);
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(0, -0.4, 0);
      floor.receiveShadow = true;
      worldGroup.add(floor);
      state.floorMesh = floor;

      // Grid lines
      const grid = new THREE.GridHelper(size, Math.round(size / 2), pal.accent, pal.wall);
      grid.position.y = 0.02;
      grid.material.opacity = 0.26;
      grid.material.transparent = true;
      worldGroup.add(grid);

      // Perimeter cyber walls
      const wallMat = makeStd(pal.wall, pal.accent, 0.08, 0.4, 0.6);
      const wallThickness = 1.2;
      const wallHeight = 2.4;
      const borders = [
        [0, wallHeight / 2, -half - 0.5, size + 2, wallHeight, wallThickness],
        [0, wallHeight / 2, half + 0.5, size + 2, wallHeight, wallThickness],
        [-half - 0.5, wallHeight / 2, 0, wallThickness, wallHeight, size + 2],
        [half + 0.5, wallHeight / 2, 0, wallThickness, wallHeight, size + 2],
      ];
      for (const [x, y, z, w, h, d] of borders) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        worldGroup.add(m);
      }
      state.platforms.push({ x: 0, z: 0, w: size, d: size, y: 0, kind: 'solid' });
    } else if (p.crumbleRate) {
      // Grid of crumbling tiles!
      const cols = 7;
      const rows = 7;
      const tileW = (size - 2) / cols;
      const start = -(cols - 1) * tileW * 0.5;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tx = start + c * tileW;
          const tz = start + r * tileW;
          const isSafeStart = r >= rows - 2 && Math.abs(c - 3) <= 1;
          const isExitTile = r === 0 && c === 3;
          const tileMesh = new THREE.Mesh(
            new THREE.BoxGeometry(tileW - 0.25, 0.6, tileW - 0.25),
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
      state.spawnPos.set(0, 0.5, half - 3);
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 3, state);
    } else {
      // Floating pads / Lily pads / Sky docks over glowing hazard fluid!
      const fluid = new THREE.Mesh(
        new THREE.PlaneGeometry(size + 18, size + 18),
        makeGlow(pal.hazard, 0.85, 0.65)
      );
      fluid.rotation.x = -Math.PI / 2;
      fluid.position.y = -2.2;
      worldGroup.add(fluid);

      // Start dock
      LevelBuilder._addPad(worldGroup, pal, state, 0, half - 3.5, 6.5, 5, 0, 'solid');
      state.spawnPos.set(0, 0.5, half - 3.5);

      // Stepping course
      const rows = 5;
      for (let i = 0; i < rows; i++) {
        const z = half - 8 - i * 3.8;
        const xOff = (i % 2 === 0 ? -1 : 1) * (p.pipeCourse ? 2.5 : 3.4);
        let kind = 'solid';
        if (p.movingPads) kind = 'moving';
        else if (p.sinkingPads) kind = 'sinking';
        else if (p.pulsingPads) kind = 'pulsing';

        const padW = p.pipeCourse ? 2.4 : 4.2;
        const padD = p.pipeCourse ? 3.2 : 3.2;
        LevelBuilder._addPad(worldGroup, pal, state, xOff, z, padW, padD, 0, kind, i);
        if (i % 2 === 1) {
          LevelBuilder._addPad(worldGroup, pal, state, -xOff, z, padW, padD, 0, kind, i + 1);
        }
      }

      // End dock + Exit Portal (unless pure combat platform like 1.7)
      if (sector.mode === 'platform' || sector.mode === 'tongue_cross') {
        LevelBuilder._addPad(worldGroup, pal, state, 0, -half + 3.5, 7, 5.5, 0, 'solid');
        LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 3.5, state);
      } else {
        // Combat arena floating island
        LevelBuilder._addPad(worldGroup, pal, state, 0, 0, 18, 18, 0, 'solid');
        state.spawnPos.set(0, 0.5, 5);
      }
    }

    // Multi-tier Spire (Sector 1.5)
    if (p.tiers) {
      for (let t = 1; t <= p.tiers; t++) {
        const ty = t * 1.4;
        const tz = 6 - t * 5.5;
        LevelBuilder._addPad(worldGroup, pal, state, 0, tz, 9, 4.5, ty, 'solid');
        // Bounce pad leading up
        const bPos = new THREE.Vector3(t % 2 === 0 ? -2.5 : 2.5, ty - 1.35, tz + 3.4);
        const bMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.2, 12), makeGlow(0x00ffaa, 1.8));
        bMesh.position.copy(bPos);
        worldGroup.add(bMesh);
        state.bouncePads.push({ x: bPos.x, y: bPos.y, z: bPos.z, boost: 12.5 });
      }
      LevelBuilder._addExitPortal(worldGroup, 0xffd45a, 0, 6 - p.tiers * 5.5, state, p.tiers * 1.4);
    }

    // Decorative biome pillars & obstacles (never blocking spawn center)
    if (!hasAbyss && !p.tiers) {
      const propCount = p.propTheme === 'jade' ? 8 : 10;
      for (let i = 0; i < propCount; i++) {
        const ang = (i / propCount) * Math.PI * 2;
        const rad = half * (0.55 + (i % 3) * 0.14);
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        if (Math.hypot(px - state.spawnPos.x, pz - state.spawnPos.z) < 4) continue;

        if (p.propTheme === 'jade') {
          const pyr = new THREE.Mesh(
            new THREE.ConeGeometry(1.1, 2.8, 4),
            makeStd(0x166b52, 0x00ffaa, 0.2, 0.3, 0.6)
          );
          pyr.position.set(px, 1.4, pz);
          pyr.rotation.y = Math.PI / 4;
          pyr.castShadow = true;
          worldGroup.add(pyr);
          state.obstacles.push({ x: px, z: pz, r: 1.0, mesh: pyr });
        } else if (p.propTheme === 'shellvault') {
          // Empty Flyborg cyber-shells!
          const shell = MeshFactory.createPlayerMesh('robed');
          shell.position.set(px, 0, pz);
          shell.rotation.z = (Math.random() - 0.5) * 0.4;
          shell.rotation.y = Math.random() * Math.PI * 2;
          if (shell.userData.parts.visor) shell.userData.parts.visor.material.emissiveIntensity = 0.15;
          worldGroup.add(shell);
        } else {
          const h = 2.0 + (i % 3) * 1.1;
          const pylon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.72, h, 6),
            makeStd(pal.wall, pal.accent, 0.25, 0.4, 0.65)
          );
          pylon.position.set(px, h / 2, pz);
          pylon.castShadow = true;
          worldGroup.add(pylon);
          state.obstacles.push({ x: px, z: pz, r: 0.75, mesh: pylon });
        }
      }
    }

    // Breakable walls (Sector 1.6)
    if (p.breakWalls) {
      for (let i = 0; i < p.breakWalls; i++) {
        const wx = (i - 1.5) * 5;
        const wz = -3 + (i % 2) * 6;
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.8, 0.9),
          makeStd(0x664422, 0xffaa22, 0.45, 0.5, 0.3)
        );
        wall.position.set(wx, 0.9, wz);
        wall.castShadow = true;
        worldGroup.add(wall);
        state.breakWalls.push({ x: wx, z: wz, w: 2.6, d: 0.9, hp: 3, mesh: wall });
      }
    }

    // Conveyors (Sector 1.2)
    if (p.conveyors) {
      [-5, 5].forEach((cx, idx) => {
        const belt = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.12, 14),
          makeGlow(0xffaa22, 0.65, 0.85)
        );
        belt.position.set(cx, 0.06, 0);
        worldGroup.add(belt);
        state.conveyors.push({ x: cx, z: 0, w: 3.2, d: 14, fx: 0, fz: idx === 0 ? -7 : 7 });
      });
    }

    // Toxic pools (Sector 1.4)
    if (p.toxicPools) {
      for (let i = 0; i < p.toxicPools; i++) {
        const ang = (i / p.toxicPools) * Math.PI * 2 + 0.4;
        const px = Math.cos(ang) * 6.5;
        const pz = Math.sin(ang) * 6.5;
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(2.3, 18),
          makeGlow(0xff5500, 1.1, 0.75)
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(px, 0.04, pz);
        worldGroup.add(pool);
        state.hazardZones.push({ x: px, z: pz, r: 2.2, dps: 16 });
      }
    }

    // Ash slow zones (Sector 2.3)
    if (p.ashSlow) {
      for (let i = 0; i < 4; i++) {
        const pz = 5 - i * 4.5;
        const pool = new THREE.Mesh(
          new THREE.BoxGeometry(size - 4, 0.08, 2.8),
          makeStd(0x3a2a18, 0x553311, 0.2)
        );
        pool.position.set(0, 0.04, pz);
        worldGroup.add(pool);
        state.slowZones.push({ x: 0, z: pz, w: size - 4, d: 2.8 });
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 3, state);
    }

    // Terminals (1.3, 10.3, 10.7)
    if (p.terminalCount) {
      for (let i = 0; i < p.terminalCount; i++) {
        const tx = p.terminalCount === 1 ? 0 : (i - (p.terminalCount - 1) / 2) * 8;
        const tz = -4 + (i % 2) * 5;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 16), makeGlow(0x00f0ff, 1.2, 0.55));
        base.position.set(tx, 0.15, tz);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.5), makeStd(0x112233, 0x00f0ff, 0.9));
        pillar.position.set(tx, 0.9, tz);
        worldGroup.add(base, pillar);
        state.terminals.push({ x: tx, z: tz, progress: 0, done: false, mesh: base, pillar });
      }
    }

    // Switches / Containment buttons / Valves / Blast doors
    if (p.switchCount) {
      for (let i = 0; i < p.switchCount; i++) {
        const ang = (i / p.switchCount) * Math.PI * 2;
        const sx = Math.cos(ang) * 7.5;
        const sz = Math.sin(ang) * 7.5;
        const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.35, 12), makeGlow(0xffaa22, 1.6));
        sw.position.set(sx, 0.18, sz);
        worldGroup.add(sw);
        state.switches.push({ x: sx, z: sz, active: false, mesh: sw });
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 3, state, 0, true);
    }

    // Tongue Cross Levers / Server Cores / Vault Wheels
    if (p.leverCount) {
      for (let i = 0; i < p.leverCount; i++) {
        const lx = (i - (p.leverCount - 1) / 2) * 7;
        const lz = -2 - (i % 2) * 5;
        const lev = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), makeGlow(0xff44aa, 2.0));
        lev.position.set(lx, 1.2, lz);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.0, 8), makeStd(0x2a2a38));
        ped.position.set(lx, 0.5, lz);
        worldGroup.add(lev, ped);
        state.levers.push({ x: lx, y: 1.2, z: lz, pulled: false, mesh: lev });
      }
    }

    // Chronos Era (Chapter 5)
    if (sector.mode === 'chronos') {
      // Rift Pad in center
      const rift = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 8, 24), makeGlow(0x00f0ff, 2.2));
      rift.rotation.x = Math.PI / 2;
      rift.position.set(0, 0.15, 3);
      worldGroup.add(rift);
      state.chronos.riftMesh = rift;

      if (p.seedCount) {
        for (let i = 0; i < p.seedCount; i++) {
          const sx = (i - 1) * 6;
          const sz = -4;
          const seedMesh = MeshFactory.createVenusTrapMesh(false);
          seedMesh.position.set(sx, 0, sz);
          worldGroup.add(seedMesh);
          state.chronos.seeds.push({ x: sx, z: sz, collected: false, mesh: seedMesh });
        }
      }
      if (p.pots) {
        for (let i = 0; i < p.pots; i++) {
          const px = (i - (p.pots - 1) / 2) * 7;
          const pz = -2;
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 0.5, 10), makeStd(0x7a5522, 0xffd45a, 0.25));
          pot.position.set(px, 0.25, pz);
          const trap = MeshFactory.createVenusTrapMesh(true);
          trap.position.set(px, 0, pz);
          trap.visible = false;
          worldGroup.add(pot, trap);
          state.chronos.pots.push({ x: px, z: pz, planted: false, potMesh: pot, trapMesh: trap });
        }
      }
      if (p.floodPipe) {
        const pipe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.6, 1.6), makeGlow(0x00aaff, 1.4));
        pipe.position.set(-6, 0.8, 0);
        worldGroup.add(pipe);
        state.chronos.floodPipe = { x: -6, z: 0, broken: false, mesh: pipe };
        LevelBuilder._addExitPortal(worldGroup, 0xffd45a, 0, -half + 3, state, 0, true);
      }
      if (p.syncSwitch) {
        const sPast = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), makeGlow(0xffd45a, 1.8));
        sPast.position.set(-7, 0.6, -4);
        const sPres = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), makeGlow(0x00f0ff, 1.8));
        sPres.position.set(7, 0.6, -4);
        worldGroup.add(sPast, sPres);
        state.chronos.syncPast = { x: -7, z: -4, hitAt: -99, mesh: sPast };
        state.chronos.syncPres = { x: 7, z: -4, done: false, mesh: sPres };
      }
    }

    // Market (Chapter 6 & 11.6)
    if (sector.mode === 'market') {
      const nCount = p.nectarGoal || p.conveyorSort || 6;
      for (let i = 0; i < nCount; i++) {
        const ang = (i / nCount) * Math.PI * 2;
        const nx = Math.cos(ang) * (half - 4);
        const nz = Math.sin(ang) * (half - 4);
        const orb = MeshFactory.createPickupMesh(0xffcc22);
        orb.position.set(nx, 0, nz);
        worldGroup.add(orb);
        state.nectarNodes.push({ x: nx, z: nz, collected: false, mesh: orb, speed: p.conveyorSort ? 2.5 : 0 });
      }
      if (p.stallCount) {
        for (let i = 0; i < p.stallCount; i++) {
          const sx = (i - (p.stallCount - 1) / 2) * 8;
          const sz = -half + 4;
          const stall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.8), makeGlow(0xe033ff, 1.2));
          stall.position.set(sx, 0.8, sz);
          worldGroup.add(stall);
          state.stalls.push({ x: sx, z: sz, paid: false, mesh: stall });
        }
      }
    }

    // Zapper Bug-Trap Pylons (Chapter 7 & 11.5)
    if (sector.mode === 'zapper') {
      const count = p.pylonCount || 4;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.PI / 4;
        const px = Math.cos(ang) * 7.5;
        const pz = Math.sin(ang) * 7.5;
        const active = !!p.activeZapper;
        const pylon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.65, 2.4, 8),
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
        for (let i = 0; i < p.rings; i++) {
          const rx = Math.sin(i * 1.4) * 8;
          const rz = 8 - i * 5.2;
          const ry = 1.6 + (i % 2) * 0.9;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.18, 8, 24), makeGlow(0x00ffaa, 2.0));
          ring.position.set(rx, ry, rz);
          worldGroup.add(ring);
          state.flightRings.push({ x: rx, y: ry, z: rz, passed: false, mesh: ring });
        }
      }
      if (p.rods || p.beaconCount) {
        const cnt = p.rods || p.beaconCount;
        for (let i = 0; i < cnt; i++) {
          const ang = (i / cnt) * Math.PI * 2;
          const rx = Math.cos(ang) * 10;
          const rz = Math.sin(ang) * 10;
          const rod = MeshFactory.createPickupMesh(0xffaa22);
          rod.position.set(rx, 0.5, rz);
          worldGroup.add(rod);
          state.levers.push({ x: rx, y: 1.2, z: rz, pulled: false, mesh: rod });
        }
      }
      if (p.pillars) {
        for (let i = 0; i < 8; i++) {
          const px = (Math.random() - 0.5) * 20;
          const pz = (Math.random() - 0.5) * 20;
          if (Math.hypot(px, pz) < 4) continue;
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 8, 7), makeStd(pal.wall, 0xff5522, 0.2));
          pil.position.set(px, 4, pz);
          worldGroup.add(pil);
          state.obstacles.push({ x: px, z: pz, r: 1.1, mesh: pil });
        }
      }
    }

    // Enclave Puzzles (Chapter 8.4 Mirrors & 8.5 Weights)
    if (sector.mode === 'enclave_puzzle') {
      if (p.mirrorCount) {
        const sun = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), makeGlow(0xffd45a, 2.5));
        sun.position.set(0, 1.6, 0);
        worldGroup.add(sun);
        state.enclave.sunMesh = sun;
        for (let i = 0; i < p.mirrorCount; i++) {
          const ang = (i / p.mirrorCount) * Math.PI * 2;
          const mx = Math.cos(ang) * 7;
          const mz = Math.sin(ang) * 7;
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.35), makeGlow(0x00ffaa, 1.5));
          pillar.position.set(mx, 1.1, mz);
          pillar.rotation.y = ang + 1.1; // start misaligned
          worldGroup.add(pillar);
          const targetAngle = Math.atan2(-mz, -mx);
          state.enclave.mirrors.push({ x: mx, z: mz, angle: pillar.rotation.y, targetAngle, aligned: false, mesh: pillar });
        }
      }
      if (p.weightCount) {
        for (let i = 0; i < p.weightCount; i++) {
          const wx = (i - 1) * 6;
          const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.25, 16), makeGlow(0x00ffaa, 1.1));
          plate.position.set(wx, 0.13, -5);
          const gold = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.0), makeGlow(0xffd45a, 1.8));
          gold.position.set(wx, 0.45, 4);
          worldGroup.add(plate, gold);
          state.enclave.weights.push({ x: wx, z: 4, targetX: wx, targetZ: -5, placed: false, mesh: gold, plateMesh: plate });
        }
      }
    }

    // Glitch Grounding Pylons (9.3)
    if (p.groundingPylons) {
      for (let i = 0; i < p.groundingPylons; i++) {
        const ang = (i / p.groundingPylons) * Math.PI * 2;
        const gx = Math.cos(ang) * 6.5;
        const gz = Math.sin(ang) * 6.5;
        const g = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.6, 8), makeGlow(0x00ff44, 1.8));
        g.position.set(gx, 1.3, gz);
        worldGroup.add(g);
        state.obstacles.push({ x: gx, z: gz, r: 0.7, mesh: g });
      }
    }

    // Stealth searchlights / Gas valves / Crushers / Dialogue exit
    if (p.crushers) {
      for (let i = 0; i < p.crushers; i++) {
        const cx = (i - 1) * 6;
        const crusher = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), makeGlow(0xff5522, 1.2));
        crusher.position.set(cx, 3.0, 0);
        worldGroup.add(crusher);
        state.crushers.push({ x: cx, z: 0, phase: i * 1.4, mesh: crusher });
      }
    }
    if (p.gasValves) {
      for (let i = 0; i < p.gasValves; i++) {
        const vx = (i - 1) * 6.5;
        const valve = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.15, 8, 16), makeGlow(0x00ff88, 1.8));
        valve.position.set(vx, 1.1, 3);
        worldGroup.add(valve);
        state.switches.push({ x: vx, z: 3, active: false, mesh: valve, killsPatrol: true });
      }
    }
    if (sector.mode === 'stealth' || sector.mode === 'dialogue_story') {
      if (sector.mode === 'dialogue_story') {
        state.spawnPos.set(0, 0.5, half - 3.5);
      }
      LevelBuilder._addExitPortal(worldGroup, pal.accent, 0, -half + 3, state, 0, sector.mode === 'stealth' && !!(p.switchCount || p.gasValves));
    }

    // Upgrade pickup hidden in corner
    if (p.upgradePickup && sector.mode !== 'boss') {
      const ux = -half + 3;
      const uz = -half + 3;
      const uMesh = MeshFactory.createPickupMesh(0x00ffaa);
      uMesh.position.set(ux, 0, uz);
      worldGroup.add(uMesh);
      state.upgradePickups.push({ id: p.upgradePickup, x: ux, z: uz, collected: false, mesh: uMesh });
    }
  }

  static _buildSideScrollWorld(worldGroup, pal, sector, p, state) {
    const len = p.length || 42;
    const halfLen = len / 2;

    // Back wall for rich 2.5D depth
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(len + 8, 14, 1),
      makeStd(pal.wall, pal.accent, 0.12, 0.55, 0.45)
    );
    backWall.position.set(0, 5, -3.2);
    backWall.receiveShadow = true;
    worldGroup.add(backWall);

    // Main runway segments with gaps if grappleHooks or steamJets
    const hasGaps = !!(p.grappleHooks || p.searchlights);
    if (!hasGaps) {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(len, 1.4, 5), makeStd(pal.floor, pal.accent, 0.1));
      floor.position.set(0, -0.7, 0);
      floor.receiveShadow = true;
      worldGroup.add(floor);
      state.sidePlatforms.push({ x: 0, y: 0, w: len, h: 1.4 });
    } else {
      // Segmented platforms with chasms!
      const segs = 4;
      const segW = (len - 9) / segs;
      for (let i = 0; i < segs; i++) {
        const sx = -halfLen + segW / 2 + i * (segW + 3);
        const sy = (i % 2) * 1.4;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, 1.2, 5), makeStd(pal.floor, pal.accent, 0.18));
        seg.position.set(sx, sy - 0.6, 0);
        worldGroup.add(seg);
        state.sidePlatforms.push({ x: sx, y: sy, w: segW, h: 1.2 });

        // Ceiling Grapple Hook over gap!
        if (i < segs - 1) {
          const hx = sx + segW / 2 + 1.5;
          const hy = sy + 4.4;
          const hook = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 14), makeGlow(0x00f0ff, 2.0));
          hook.position.set(hx, hy, 0);
          worldGroup.add(hook);
          state.levers.push({ x: hx, y: hy, z: 0, pulled: false, isHook: true, mesh: hook });
        }
      }
    }

    // Upper catwalks / pistons
    for (let i = 0; i < 3; i++) {
      const px = -halfLen + 9 + i * 11;
      const py = 2.6 + (i % 2) * 1.2;
      const plat = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.45, 3.6), makeStd(pal.wall, pal.accent, 0.25));
      plat.position.set(px, py - 0.22, 0);
      worldGroup.add(plat);
      state.sidePlatforms.push({ x: px, y: py, w: 4.5, h: 0.45 });
    }

    // Steam Jets
    if (p.steamJets) {
      for (let i = 0; i < p.steamJets; i++) {
        const jx = -halfLen + 8 + i * 8;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 3.2, 8), makeGlow(0xff6622, 1.5, 0.65));
        jet.position.set(jx, 1.6, 0);
        worldGroup.add(jet);
        state.steamJets.push({ x: jx, phase: i * 1.3, active: true, mesh: jet });
      }
    }

    // Ceiling switches (Sector 3.5)
    if (p.ceilingSwitches) {
      for (let i = 0; i < p.ceilingSwitches; i++) {
        const cx = -halfLen + 10 + i * 11;
        const sw = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), makeGlow(0x00ffaa, 2.0));
        sw.position.set(cx, 5.2, 0);
        worldGroup.add(sw);
        state.levers.push({ x: cx, y: 5.2, z: 0, pulled: false, mesh: sw });
      }
    }

    // Searchlights (Sector 10.1)
    if (p.searchlights) {
      for (let i = 0; i < p.searchlights; i++) {
        const lx = -halfLen + 9 + i * 9;
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(1.8, 6.5, 12),
          makeGlow(0xff2233, 1.3, 0.32)
        );
        beam.position.set(lx, 3.2, 0);
        worldGroup.add(beam);
        state.searchlights.push({ baseX: lx, x: lx, phase: i * 1.5, mesh: beam });
      }
    }

    // Switches along 2.5D corridor (Sector 3.7)
    if (p.switchCount) {
      for (let i = 0; i < p.switchCount; i++) {
        const sx = -halfLen + 9 + i * 11;
        const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.4, 12), makeGlow(0xffaa22, 1.8));
        sw.position.set(sx, 0.2, 0);
        worldGroup.add(sw);
        state.switches.push({ x: sx, z: 0, active: false, mesh: sw });
      }
    }

    state.spawnPos.set(-halfLen + 2.5, 0.6, 0);
    LevelBuilder._addExitPortal(worldGroup, pal.accent, halfLen - 2.5, 0, state, 0, !!(p.ceilingSwitches || p.switchCount));
    return true;
  }

  static _addPad(worldGroup, pal, state, x, z, w, d, y = 0, kind = 'solid', idx = 0) {
    const color = kind === 'sinking' ? 0x2266aa : kind === 'pulsing' ? 0xbb22cc : pal.floor;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.55, d),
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
      new THREE.TorusGeometry(1.15, 0.14, 10, 24),
      makeGlow(locked ? 0xff4455 : color, 2.2)
    );
    ring.position.set(x, y + 1.25, z);
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 20),
      makeGlow(locked ? 0xff2233 : color, 1.2, 0.45)
    );
    core.position.set(x, y + 1.25, z);
    worldGroup.add(ring, core);
    state.exitPortal = { x, y, z, locked, ring, core, color };
  }
}
