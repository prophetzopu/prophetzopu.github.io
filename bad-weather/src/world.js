import * as THREE from 'three';

// Builds and manages the 3D coastal city diorama, ocean waves, destructible buildings, trees, cars, and Stronghold
export class CityWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.buildings = [];
    this.trees = [];
    this.cars = [];
    this.puddles = [];
    this.scorchMarks = [];
    this.stronghold = null;

    this.windVector = new THREE.Vector2(0, 0);
    this.windTimer = 0;

    this._buildTerrainAndOcean();
  }

  _buildTerrainAndOcean() {
    // Ocean base plane
    const oceanGeo = new THREE.PlaneGeometry(240, 200, 48, 40);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanBasePositions = oceanGeo.attributes.position.array.slice();
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.15,
      flatShading: true
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.set(15, -1.1, 0);
    this.oceanMesh.receiveShadow = true;
    this.root.add(this.oceanMesh);

    // Sandy coastal rim
    const beachGeo = new THREE.BoxGeometry(92, 1.4, 72);
    const beachMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 });
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.position.set(-2, -0.75, 0);
    beach.receiveShadow = true;
    this.root.add(beach);

    // Main grassy city landmass
    const groundGeo = new THREE.BoxGeometry(84, 1.2, 64);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.88 });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.position.set(-2, -0.55, 0);
    this.groundMesh.receiveShadow = true;
    this.root.add(this.groundMesh);

    // Road grid (horizontal at z = -18, 0, 18; vertical at x = -22, 0, 22)
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.92 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    this.hRoads = [-18, 0, 18];
    this.vRoads = [-22, 0, 22];

    for (const z of this.hRoads) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(82, 0.08, 5.4), roadMat);
      r.position.set(-2, 0.05, z);
      r.receiveShadow = true;
      this.root.add(r);

      for (let x = -38; x <= 34; x += 6) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.26), stripeMat);
        dash.position.set(x, 0.06, z);
        this.root.add(dash);
      }
    }

    for (const x of this.vRoads) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 62), roadMat);
      r.position.set(x, 0.052, 0);
      r.receiveShadow = true;
      this.root.add(r);

      for (let z = -27; z <= 27; z += 6) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 2.6), stripeMat);
        dash.position.set(x, 0.062, z);
        this.root.add(dash);
      }
    }

    // Coastal boardwalk & pier on the East beach
    const pierMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const pier = new THREE.Mesh(new THREE.BoxGeometry(14, 0.35, 4.2), pierMat);
    pier.position.set(45, 0.1, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    this.root.add(pier);
  }

  clearDynamicEntities() {
    for (const b of this.buildings) this.root.remove(b.group);
    for (const t of this.trees) this.root.remove(t.group);
    for (const c of this.cars) this.root.remove(c.group);
    for (const p of this.puddles) this.root.remove(p.mesh);
    for (const s of this.scorchMarks) this.root.remove(s.mesh);
    if (this.stronghold) {
      this.root.remove(this.stronghold.group);
      this.stronghold = null;
    }
    this.buildings = [];
    this.trees = [];
    this.cars = [];
    this.puddles = [];
    this.scorchMarks = [];
  }

  populateCity(mode) {
    this.clearDynamicEntities();

    // City block centers between the roads:
    // X columns: [-33, -11, +11, +31]
    // Z rows: [-26, -9, +9, +26]
    const xCols = [-32, -11, 11, 31];
    const zRows = [-25.5, -9, 9, 25.5];

    const palette = [0xf87171, 0xfb923c, 0xfacc15, 0x60a5fa, 0xa78bfa, 0xf472b6, 0xe2e8f0];

    for (let xi = 0; xi < xCols.length; xi++) {
      for (let zi = 0; zi < zRows.length; zi++) {
        const bx = xCols[xi];
        const bz = zRows[zi];

        // In Storm Defense mode, reserve (-32, -9/+9? No, Stronghold sits at (-33, 0) on the west road end)
        // Wait: Stronghold is at (-34, 0), which is on the center-west block edge. Keep (-32, -9) and (-32, 9) lighter.
        if (mode === 'defense' && xi === 0 && (zi === 1 || zi === 2)) {
          this._spawnTree(bx + 2, bz);
          this._spawnTree(bx - 3, bz + 2);
          continue;
        }

        // Park block in Rampage/Defense
        if (xi === 1 && zi === 1) {
          // Central Park plaza with pond & trees!
          this._spawnPark(bx, bz);
          continue;
        }

        // Explosive Fuel / Power Station on two blocks for chain-reaction fun!
        if ((xi === 2 && zi === 2) || (xi === 0 && zi === 3)) {
          this._spawnFuelDepot(bx, bz);
          this._spawnTree(bx - 5.5, bz - 4);
          continue;
        }

        // Spawn 2-3 varied buildings per block
        const offsets = [
          [-3.2, -2.5],
          [3.2, -2.2],
          [0.2, 2.8]
        ];
        for (let k = 0; k < offsets.length; k++) {
          if (Math.random() < 0.22) {
            this._spawnTree(bx + offsets[k][0], bz + offsets[k][1]);
            continue;
          }
          const px = bx + offsets[k][0] + (Math.random() - 0.5) * 0.8;
          const pz = bz + offsets[k][1] + (Math.random() - 0.5) * 0.8;
          const isTower = (xi === 1 || xi === 2) && Math.random() < 0.45;
          const w = isTower ? 3.2 + Math.random() * 1.3 : 2.8 + Math.random() * 1.4;
          const d = isTower ? 3.2 + Math.random() * 1.3 : 2.8 + Math.random() * 1.4;
          const h = isTower ? 6.5 + Math.random() * 5.5 : 2.6 + Math.random() * 2.6;
          const color = palette[(xi * 3 + zi + k) % palette.length];
          this._spawnBuilding(px, pz, w, h, d, color, isTower ? 'tower' : 'house');
        }
      }
    }

    // Coastal palm/pine trees along the east beach edge
    for (let z = -26; z <= 26; z += 6.5) {
      if (Math.abs(z) > 4) this._spawnTree(38.5, z + (Math.random() - 0.5) * 2);
    }

    // Spawn Stronghold HQ in Storm Defense mode
    if (mode === 'defense') {
      this._spawnStronghold(-34.5, 0);
    }

    // Spawn driving cars on roads
    const carColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0xf8fafc];
    for (let i = 0; i < 12; i++) {
      const horiz = i % 2 === 0;
      const roadCoord = horiz ? this.hRoads[i % this.hRoads.length] : this.vRoads[i % this.vRoads.length];
      const dir = Math.random() < 0.5 ? 1 : -1;
      const laneOffset = dir * 1.15;
      const posAlong = (Math.random() - 0.5) * 56;
      const x = horiz ? posAlong : roadCoord + laneOffset;
      const z = horiz ? roadCoord - laneOffset : posAlong;
      this._spawnCar(x, z, horiz, dir, carColors[i % carColors.length]);
    }
  }

  _spawnPark(cx, cz) {
    // Decorative pond (conductive water!)
    const pondGeo = new THREE.CylinderGeometry(3.5, 3.5, 0.12, 20);
    const pondMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.15,
      metalness: 0.25
    });
    const pond = new THREE.Mesh(pondGeo, pondMat);
    pond.position.set(cx, 0.08, cz);
    this.root.add(pond);
    this.puddles.push({ mesh: pond, pos: new THREE.Vector3(cx, 0, cz), radius: 3.8, permanent: true, life: 9999 });

    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      this._spawnTree(cx + Math.cos(ang) * 5.2, cz + Math.sin(ang) * 4.6);
    }
  }

  _spawnFuelDepot(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.3, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
    );
    base.position.y = 0.15;
    group.add(base);

    const tankMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4, metalness: 0.3 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xb45309, emissiveIntensity: 0.35 });

    for (const tx of [-1.4, 1.4]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.0, 14), tankMat);
      tank.position.set(tx, 1.65, 0);
      tank.castShadow = true;
      group.add(tank);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.45, 14), capMat);
      stripe.position.set(tx, 2.2, 0);
      group.add(stripe);
    }

    this.root.add(group);
    this.buildings.push({
      id: Math.random().toString(36).slice(2),
      kind: 'fuel',
      group,
      pos: new THREE.Vector3(cx, 0, cz),
      w: 5.5,
      h: 3.2,
      d: 4.5,
      hp: 45,
      maxHp: 45,
      burning: 0,
      wet: 0,
      destroyed: false,
      baseY: 0,
      shake: 0
    });
  }

  _spawnBuilding(x, z, w, h, d, color, kind) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Windows / Roof details
    const winMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0xfef08a,
      emissiveIntensity: 0.25,
      roughness: 0.2
    });

    const floors = Math.max(1, Math.floor(h / 1.8));
    for (let f = 0; f < floors; f++) {
      const wy = 1.0 + f * 1.65;
      if (wy > h - 0.6) break;
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.55, d + 0.08), winMat);
      band.position.y = wy;
      group.add(band);
    }

    if (kind === 'house') {
      const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.6, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 });
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = h + 0.8;
      roof.castShadow = true;
      group.add(roof);
    } else {
      // Skyscraper rooftop AC / antenna
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.6, 0.6, d * 0.6),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      top.position.y = h + 0.3;
      group.add(top);
    }

    this.root.add(group);
    const maxHp = Math.round(40 + h * 8);
    this.buildings.push({
      id: Math.random().toString(36).slice(2),
      kind,
      group,
      bodyMat,
      pos: new THREE.Vector3(x, 0, z),
      w,
      h,
      d,
      hp: maxHp,
      maxHp,
      burning: 0,
      wet: 0,
      destroyed: false,
      baseY: 0,
      shake: 0
    });
  }

  _spawnStronghold(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 7.6), towerMat);
    base.position.y = 1.1;
    base.castShadow = true;
    group.add(base);

    const mid = new THREE.Mesh(new THREE.BoxGeometry(5.0, 5.5, 5.4), towerMat);
    mid.position.y = 4.95;
    mid.castShadow = true;
    group.add(mid);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.4, 12), trimMat);
    core.position.y = 8.9;
    group.add(core);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 14), trimMat);
    beacon.position.y = 10.6;
    group.add(beacon);

    // Defensive ring on ground
    const ringGeo = new THREE.RingGeometry(5.6, 6.1, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
    );
    ring.position.y = 0.14;
    group.add(ring);

    this.root.add(group);
    this.stronghold = {
      group,
      beacon,
      ring,
      pos: new THREE.Vector3(x, 0, z),
      hp: 100,
      maxHp: 100,
      flashTimer: 0
    };
  }

  _spawnTree(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.34, 1.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.7;
    trunk.castShadow = true;
    group.add(trunk);

    const foliagePivot = new THREE.Group();
    foliagePivot.position.y = 1.2;
    const crownMat = new THREE.MeshStandardMaterial({
      color: Math.random() < 0.5 ? 0x16a34a : 0x22c55e,
      roughness: 0.85
    });
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 7), crownMat);
    crown.position.y = 1.2;
    crown.castShadow = true;
    foliagePivot.add(crown);
    group.add(foliagePivot);

    this.root.add(group);
    this.trees.push({
      group,
      foliagePivot,
      crownMat,
      pos: new THREE.Vector3(x, 0, z),
      burning: 0,
      wet: 0,
      destroyed: false,
      swayPhase: Math.random() * Math.PI * 2
    });
  }

  _spawnCar(x, z, horiz, dir, color) {
    const group = new THREE.Group();
    group.position.set(x, 0.42, z);
    group.rotation.y = horiz ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.52, 2.1),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
    );
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.42, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 })
    );
    cabin.position.set(0, 0.42, -0.1);
    group.add(cabin);

    this.root.add(group);
    this.cars.push({
      group,
      pos: new THREE.Vector3(x, 0.42, z),
      vel: new THREE.Vector3(),
      horiz,
      dir,
      speed: 5.5 + Math.random() * 3.5,
      airborne: false,
      tornadoCaptured: null,
      burning: 0,
      destroyed: false
    });
  }

  addPuddle(x, z, radius = 2.6) {
    // Merge or limit puddles for performance
    for (const p of this.puddles) {
      if (!p.permanent && p.pos.distanceToSquared(new THREE.Vector3(x, 0, z)) < 5.5) {
        p.life = 14;
        p.radius = Math.min(4.2, p.radius + 0.35);
        p.mesh.scale.setScalar(p.radius / 2.6);
        return;
      }
    }
    if (this.puddles.length > 38) {
      const idx = this.puddles.findIndex((p) => !p.permanent);
      if (idx >= 0) {
        this.root.remove(this.puddles[idx].mesh);
        this.puddles.splice(idx, 1);
      }
    }
    const geo = new THREE.CircleGeometry(radius, 18);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.11, z);
    this.root.add(mesh);
    this.puddles.push({ mesh, mat, pos: new THREE.Vector3(x, 0, z), radius, permanent: false, life: 14 });
  }

  addScorchMark(x, z, radius = 2.4) {
    if (this.scorchMarks.length > 35) {
      const old = this.scorchMarks.shift();
      this.root.remove(old.mesh);
    }
    const geo = new THREE.CircleGeometry(radius, 16);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x111827,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.12, z);
    this.root.add(mesh);
    this.scorchMarks.push({ mesh, mat, life: 18 });
  }

  applyWindImpulse(dirX, dirZ) {
    this.windVector.set(dirX, dirZ);
    this.windTimer = 2.4;
  }

  update(dt, elapsed) {
    // Animate ocean waves
    const posAttr = this.oceanMesh.geometry.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = this.oceanBasePositions[i];
      const bz = this.oceanBasePositions[i + 2];
      arr[i + 1] = Math.sin(bx * 0.18 + elapsed * 2.2) * 0.25 + Math.cos(bz * 0.22 + elapsed * 1.7) * 0.2;
    }
    posAttr.needsUpdate = true;

    // Wind decay
    if (this.windTimer > 0) {
      this.windTimer -= dt;
      if (this.windTimer <= 0) this.windVector.set(0, 0);
    }

    // Sway trees
    const windStrength = this.windTimer > 0 ? 0.55 : 0.08;
    for (const t of this.trees) {
      if (t.destroyed) continue;
      if (t.wet > 0) t.wet = Math.max(0, t.wet - dt);
      const sway = Math.sin(elapsed * (this.windTimer > 0 ? 7.5 : 2.1) + t.swayPhase) * windStrength;
      t.foliagePivot.rotation.z = -this.windVector.x * 0.45 + sway;
      t.foliagePivot.rotation.x = this.windVector.y * 0.45 + sway * 0.5;
    }

    // Buildings shake/damage visuals
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      if (b.wet > 0) b.wet = Math.max(0, b.wet - dt);
      if (b.shake > 0) {
        b.shake = Math.max(0, b.shake - dt * 3);
        b.group.position.x = b.pos.x + (Math.random() - 0.5) * b.shake * 0.6;
        b.group.position.z = b.pos.z + (Math.random() - 0.5) * b.shake * 0.6;
      } else {
        b.group.position.x = b.pos.x;
        b.group.position.z = b.pos.z;
      }
    }

    // Stronghold beacon animation
    if (this.stronghold) {
      this.stronghold.beacon.position.y = 10.6 + Math.sin(elapsed * 3.5) * 0.25;
      this.stronghold.ring.rotation.z = elapsed * 0.6;
      if (this.stronghold.flashTimer > 0) {
        this.stronghold.flashTimer -= dt;
      }
    }

    // Update cars (driving or flying through the air!)
    for (const c of this.cars) {
      if (c.destroyed) continue;
      if (c.tornadoCaptured) continue;

      if (c.airborne) {
        c.vel.y -= 28 * dt;
        c.pos.addScaledVector(c.vel, dt);
        c.group.rotation.x += dt * 4.5;
        c.group.rotation.z += dt * 3.2;
        if (c.pos.y <= 0.42) {
          c.pos.y = 0.42;
          if (Math.abs(c.vel.y) > 9) {
            c.destroyed = true;
            c.group.scale.set(1.15, 0.45, 1.15);
            c.group.rotation.set(0.1, c.group.rotation.y, 0.15);
          } else {
            c.airborne = false;
            c.vel.set(0, 0, 0);
            c.group.rotation.x = 0;
            c.group.rotation.z = 0;
          }
        }
        c.group.position.copy(c.pos);
        continue;
      }

      // Apply wind push to cars
      if (this.windTimer > 0) {
        c.pos.x += this.windVector.x * 11 * dt;
        c.pos.z += this.windVector.y * 11 * dt;
      }

      // Normal lane driving
      if (c.horiz) {
        c.pos.x += c.dir * c.speed * dt;
        if (c.pos.x > 39) c.pos.x = -41;
        if (c.pos.x < -41) c.pos.x = 39;
      } else {
        c.pos.z += c.dir * c.speed * dt;
        if (c.pos.z > 30) c.pos.z = -30;
        if (c.pos.z < -30) c.pos.z = 30;
      }
      c.group.position.copy(c.pos);
    }

    // Puddles fade
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      if (p.permanent) continue;
      p.life -= dt;
      p.mat.opacity = Math.min(0.52, p.life * 0.12);
      if (p.life <= 0) {
        this.root.remove(p.mesh);
        this.puddles.splice(i, 1);
      }
    }

    // Scorch marks fade
    for (let i = this.scorchMarks.length - 1; i >= 0; i--) {
      const s = this.scorchMarks[i];
      s.life -= dt;
      s.mat.opacity = Math.min(0.65, s.life * 0.08);
      if (s.life <= 0) {
        this.root.remove(s.mesh);
        this.scorchMarks.splice(i, 1);
      }
    }
  }
}
