import * as THREE from 'three';

// Shared unit geometries and static accent materials to keep draw/allocation overhead low.
// Note: Every building and fuel depot creates its OWN unique `bodyMat` because entities.js
// mutates `b.bodyMat.color.setHex(0x334155)` when a building is destroyed.

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const UNIT_WHEEL = new THREE.CylinderGeometry(1, 1, 1, 12);
UNIT_WHEEL.rotateZ(Math.PI / 2);

const MAT = {
  // Architectural trims & glass
  plinth: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }),
  darkStone: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }),
  limestone: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }),
  shingleRoof: new THREE.MeshStandardMaterial({ color: 0x883924, roughness: 0.86 }),
  slateRoof: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 }),
  brickChimney: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 }),
  woodDoor: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
  shutterDark: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.75 }),
  shutterGreen: new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.75 }),
  windowWarm: new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfef08a,
    emissiveIntensity: 0.35,
    roughness: 0.2
  }),
  windowPenthouse: new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.65,
    roughness: 0.18
  }),
  curtainGlass: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    roughness: 0.14,
    metalness: 0.45
  }),
  mullion: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 }),
  woodTank: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }),
  goldBrass: new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.65 }),
  awningRed: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }),
  awningCream: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
  signBoard: new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.4
  }),
  helipadMark: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
  aviationRed: new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9
  }),

  // Lighthouse
  redPaint: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }),
  lighthouseGlow: new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.0,
    roughness: 0.15
  }),
  beamCone: new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  }),

  // Fuel depot
  concretePad: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }),
  hazardYellow: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    roughness: 0.45
  }),
  pipeSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 }),

  // Stronghold
  citadelStone: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.48, metalness: 0.32 }),
  citadelArmor: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.5 }),
  cyanConduit: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    roughness: 0.25
  }),
  crystalCore: new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.2
  }),

  // Trees
  trunkOak: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }),
  trunkPalm: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }),
  trunkBlossom: new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 }),
  coconut: new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }),

  // Cars
  tire: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }),
  hubcap: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.6 }),
  carGlass: new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.18, metalness: 0.35 }),
  bumper: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 }),
  headlight: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  taillight: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  cargoBed: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
};

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, castShadow = false, receiveShadow = false) {
  const m = new THREE.Mesh(UNIT_BOX, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (castShadow) m.castShadow = true;
  if (receiveShadow) m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Adds a framed window with sill (and optional shutters) flush on one of the 4 vertical faces.
 * face: '+z' | '-z' | '+x' | '-x'
 */
function addFramedWindow(parent, face, u, y, surfaceOffset, winW, winH, withShutters = false, shutterMat = MAT.shutterDark) {
  const holder = new THREE.Group();
  if (face === '+z') {
    holder.position.set(u, y, surfaceOffset);
  } else if (face === '-z') {
    holder.position.set(u, y, -surfaceOffset);
    holder.rotation.y = Math.PI;
  } else if (face === '+x') {
    holder.position.set(surfaceOffset, y, u);
    holder.rotation.y = Math.PI / 2;
  } else {
    holder.position.set(-surfaceOffset, y, u);
    holder.rotation.y = -Math.PI / 2;
  }

  // Outer frame & glass
  addBox(holder, winW + 0.1, winH + 0.1, 0.05, MAT.limestone, 0, 0, 0.01);
  addBox(holder, winW, winH, 0.06, MAT.windowWarm, 0, 0, 0.02);
  // Sill
  addBox(holder, winW + 0.18, 0.07, 0.12, MAT.limestone, 0, -winH / 2 - 0.05, 0.04);

  if (withShutters) {
    const sw = winW * 0.34;
    addBox(holder, sw, winH + 0.06, 0.05, shutterMat, -winW / 2 - sw / 2 - 0.06, 0, 0.02);
    addBox(holder, sw, winH + 0.06, 0.05, shutterMat, winW / 2 + sw / 2 + 0.06, 0, 0.02);
  }

  parent.add(holder);
}

/**
 * Creates a pitched gable roof prism running along Z with overhangs.
 */
function createGableRoofMesh(width, depth, roofHeight, overhang, mat) {
  const hw = width / 2 + overhang;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, roofHeight);
  shape.closePath();

  const extrudeLen = depth + overhang * 2;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeLen,
    bevelEnabled: false
  });
  geo.translate(0, 0, -extrudeLen / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildCottage(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const wallH = Math.max(2.2, h);

  // Stone foundation plinth
  addBox(group, w + 0.16, 0.24, d + 0.16, MAT.plinth, 0, 0.12, 0, true, true);
  // Main cottage walls
  addBox(group, w, wallH - 0.2, d, bodyMat, 0, 0.24 + (wallH - 0.2) / 2, 0, true, true);

  // Pitched gable roof with overhangs
  const roofY = 0.24 + (wallH - 0.2);
  const roofH = Math.max(1.25, w * 0.42);
  const overhang = 0.22;
  const roof = createGableRoofMesh(w, d, roofH, overhang, MAT.shingleRoof);
  roof.position.y = roofY;
  group.add(roof);

  // Gable trim fascia on front & back
  addBox(group, w + overhang * 2 + 0.04, 0.08, d + overhang * 2 + 0.04, MAT.limestone, 0, roofY + 0.02, 0);

  // Brick chimney poking through right roof slope
  const chimX = w * 0.26;
  const chimBaseY = roofY + roofH * 0.3;
  const chimH = roofH * 0.85;
  addBox(group, 0.42, chimH, 0.42, MAT.brickChimney, chimX, chimBaseY + chimH / 2, -d * 0.18, true);
  addBox(group, 0.52, 0.1, 0.52, MAT.plinth, chimX, chimBaseY + chimH + 0.04, -d * 0.18);

  // Front door (+Z) + stoop + porch awning
  const doorH = 1.15;
  addBox(group, 0.72, doorH + 0.08, 0.08, MAT.limestone, 0, 0.24 + doorH / 2, d / 2 + 0.02);
  addBox(group, 0.58, doorH, 0.09, MAT.woodDoor, 0, 0.24 + doorH / 2, d / 2 + 0.03);
  addBox(group, 0.08, 0.08, 0.06, MAT.goldBrass, 0.18, 0.24 + doorH * 0.48, d / 2 + 0.08);

  // Porch stoop
  addBox(group, 1.15, 0.16, 0.55, MAT.plinth, 0, 0.08, d / 2 + 0.27, false, true);
  // Porch awning over front door
  const awning = new THREE.Mesh(UNIT_BOX, MAT.shingleRoof);
  awning.scale.set(1.18, 0.09, 0.62);
  awning.position.set(0, 0.24 + doorH + 0.18, d / 2 + 0.28);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  group.add(awning);

  // Framed windows with shutters
  const winY = Math.min(roofY - 0.55, 1.35);
  const shutterMat = Math.random() < 0.5 ? MAT.shutterDark : MAT.shutterGreen;
  if (w >= 2.7) {
    addFramedWindow(group, '+z', -w * 0.3, winY, d / 2, 0.44, 0.52, true, shutterMat);
    addFramedWindow(group, '+z', w * 0.3, winY, d / 2, 0.44, 0.52, true, shutterMat);
  }
  addFramedWindow(group, '-z', -w * 0.24, winY, d / 2, 0.46, 0.52, true, shutterMat);
  addFramedWindow(group, '-z', w * 0.24, winY, d / 2, 0.46, 0.52, true, shutterMat);
  addFramedWindow(group, '+x', 0, winY, w / 2, 0.52, 0.54, true, shutterMat);
  addFramedWindow(group, '-x', 0, winY, w / 2, 0.52, 0.54, true, shutterMat);

  return { group, bodyMat };
}

function buildShop(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const totalH = Math.max(3.1, h);

  // Sidewalk plinth
  addBox(group, w + 0.16, 0.18, d + 0.16, MAT.plinth, 0, 0.09, 0, true, true);
  // Main building box
  addBox(group, w, totalH - 0.18, d, bodyMat, 0, 0.18 + (totalH - 0.18) / 2, 0, true, true);

  // Ground-floor storefront (+Z): large display window & recessed glass door
  const displayW = w * 0.52;
  addBox(group, displayW + 0.14, 1.18, 0.08, MAT.mullion, -w * 0.14, 0.88, d / 2 + 0.02);
  addBox(group, displayW, 1.04, 0.1, MAT.windowWarm, -w * 0.14, 0.88, d / 2 + 0.03);
  // Cafe entrance door on right side
  addBox(group, 0.66, 1.28, 0.08, MAT.mullion, w * 0.28, 0.82, d / 2 + 0.02);
  addBox(group, 0.5, 1.16, 0.1, MAT.windowWarm, w * 0.28, 0.82, d / 2 + 0.03);

  // Striped ground-floor awning
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 1.66, d / 2 + 0.34);
  awningGroup.rotation.x = 0.28;
  const stripeCount = 7;
  const stripeW = (w * 0.92) / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -((stripeCount - 1) * stripeW) / 2 + i * stripeW;
    addBox(awningGroup, stripeW, 0.08, 0.72, i % 2 === 0 ? MAT.awningRed : MAT.awningCream, sx, 0, 0, true);
  }
  group.add(awningGroup);

  // Upper-story apartment windows
  const floors = Math.max(1, Math.floor((totalH - 1.9) / 1.45));
  for (let f = 0; f < floors; f++) {
    const wy = 2.35 + f * 1.4;
    if (wy > totalH - 0.5) break;
    addFramedWindow(group, '+z', -w * 0.26, wy, d / 2, 0.52, 0.58, false);
    addFramedWindow(group, '+z', w * 0.26, wy, d / 2, 0.52, 0.58, false);
    addFramedWindow(group, '-z', -w * 0.24, wy, d / 2, 0.5, 0.56, false);
    addFramedWindow(group, '-z', w * 0.24, wy, d / 2, 0.5, 0.56, false);
    addFramedWindow(group, '+x', 0, wy, w / 2, 0.56, 0.56, false);
    addFramedWindow(group, '-x', 0, wy, w / 2, 0.56, 0.56, false);
  }

  // Parapet roof rim + dark roof slab
  addBox(group, w + 0.12, 0.22, d + 0.12, MAT.limestone, 0, totalH + 0.06, 0, true);
  addBox(group, w - 0.26, 0.12, d - 0.26, MAT.slateRoof, 0, totalH + 0.08, 0, false, true);

  // Rooftop sign / billboard facing +Z
  addBox(group, 0.08, 0.45, 0.08, MAT.iron, -w * 0.25, totalH + 0.34, d * 0.28);
  addBox(group, 0.08, 0.45, 0.08, MAT.iron, w * 0.25, totalH + 0.34, d * 0.28);
  addBox(group, w * 0.68, 0.52, 0.1, MAT.limestone, 0, totalH + 0.62, d * 0.28, true);
  addBox(group, w * 0.6, 0.4, 0.12, MAT.signBoard, 0, totalH + 0.62, d * 0.29);

  // Rooftop AC unit
  addBox(group, 0.72, 0.42, 0.62, MAT.pipeSteel, -w * 0.2, totalH + 0.32, -d * 0.2, true);
  addBox(group, 0.42, 0.06, 0.42, MAT.darkStone, -w * 0.2, totalH + 0.55, -d * 0.2);

  return { group, bodyMat };
}

function buildApartment(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const totalH = Math.max(3.8, h);

  // Stone base plinth
  addBox(group, w + 0.14, 0.32, d + 0.14, MAT.darkStone, 0, 0.16, 0, true, true);
  // Warm brick/terracotta mid-rise shaft
  addBox(group, w, totalH - 0.32, d, bodyMat, 0, 0.32 + (totalH - 0.32) / 2, 0, true, true);

  // Cornice lip at roofline
  addBox(group, w + 0.28, 0.24, d + 0.28, MAT.limestone, 0, totalH - 0.04, 0, true);
  addBox(group, w - 0.24, 0.1, d - 0.24, MAT.slateRoof, 0, totalH + 0.08, 0);

  // Lobby door on +Z
  addBox(group, 0.84, 1.05, 0.1, MAT.mullion, 0, 0.84, d / 2 + 0.02);
  addBox(group, 0.68, 0.94, 0.11, MAT.windowWarm, 0, 0.84, d / 2 + 0.03);
  addBox(group, 1.15, 0.1, 0.48, MAT.darkStone, 0, 1.44, d / 2 + 0.24, true);

  // Recessed window grid & side balcony ledges
  const floors = Math.max(2, Math.floor((totalH - 0.9) / 1.45));
  const colsZ = w >= 3.3 ? [-w * 0.28, 0, w * 0.28] : [-w * 0.24, w * 0.24];
  const colsX = d >= 3.3 ? [-d * 0.26, d * 0.26] : [0];

  for (let f = 0; f < floors; f++) {
    const wy = 1.15 + f * 1.42;
    if (wy > totalH - 0.55) break;

    for (const cx of colsZ) {
      if (f === 0 && Math.abs(cx) < 0.35) continue; // keep lobby door clear
      addFramedWindow(group, '+z', cx, wy, d / 2, 0.46, 0.62, false);
      addFramedWindow(group, '-z', cx, wy, d / 2, 0.46, 0.62, false);
    }
    for (const cz of colsX) {
      addFramedWindow(group, '+x', cz, wy, w / 2, 0.46, 0.62, false);
      addFramedWindow(group, '-x', cz, wy, w / 2, 0.46, 0.62, false);
    }

    // Side balcony ledges on upper floors
    if (f >= 1) {
      for (const side of [-1, 1]) {
        const bx = side * (w / 2 + 0.22);
        addBox(group, 0.44, 0.09, 1.1, MAT.limestone, bx, wy - 0.34, 0, true);
        addBox(group, 0.05, 0.28, 1.1, MAT.iron, side * (w / 2 + 0.42), wy - 0.16, 0);
        addBox(group, 0.44, 0.05, 0.05, MAT.iron, bx, wy - 0.05, -0.52);
        addBox(group, 0.44, 0.05, 0.05, MAT.iron, bx, wy - 0.05, 0.52);
      }
    }
  }

  // Rooftop stair bulkhead
  addBox(group, w * 0.32, 0.62, d * 0.28, MAT.darkStone, -w * 0.22, totalH + 0.35, -d * 0.18, true);

  // Rooftop wooden water tank on stilts
  const tankX = w * 0.22;
  const tankZ = d * 0.16;
  const stiltH = 0.65;
  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.24, 0.24]) {
      addBox(group, 0.07, stiltH, 0.07, MAT.iron, tankX + sx, totalH + 0.1 + stiltH / 2, tankZ + sz);
    }
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.78, 12), MAT.woodTank);
  barrel.position.set(tankX, totalH + 0.1 + stiltH + 0.39, tankZ);
  barrel.castShadow = true;
  group.add(barrel);

  // Iron barrel hoops
  for (const hy of [-0.2, 0.2]) {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 12), MAT.iron);
    hoop.position.set(tankX, totalH + 0.1 + stiltH + 0.39 + hy, tankZ);
    group.add(hoop);
  }
  const tankCap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.34, 12), MAT.pipeSteel);
  tankCap.position.set(tankX, totalH + 0.1 + stiltH + 0.95, tankZ);
  tankCap.castShadow = true;
  group.add(tankCap);

  return { group, bodyMat };
}

function buildArtDeco(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const totalH = Math.max(7.2, h);

  // 3 stepped tiers: wide base, mid-shaft, crown
  const h1 = totalH * 0.36;
  const h2 = totalH * 0.40;
  const h3 = totalH * 0.24;

  const w1 = w;
  const d1 = d;
  const w2 = w * 0.78;
  const d2 = d * 0.78;
  const w3 = w * 0.54;
  const d3 = d * 0.54;

  // Base podium
  addBox(group, w1, h1, d1, bodyMat, 0, h1 / 2, 0, true, true);
  addBox(group, w1 + 0.18, 0.18, d1 + 0.18, MAT.limestone, 0, h1, 0);

  // Mid-shaft
  const y2 = h1 + h2 / 2;
  addBox(group, w2, h2, d2, bodyMat, 0, y2, 0, true, true);
  addBox(group, w2 + 0.16, 0.16, d2 + 0.16, MAT.limestone, 0, h1 + h2, 0);

  // Crown tier
  const y3 = h1 + h2 + h3 / 2;
  addBox(group, w3, h3, d3, bodyMat, 0, y3, 0, true, true);
  addBox(group, w3 + 0.14, 0.16, d3 + 0.14, MAT.goldBrass, 0, totalH, 0);

  // Vertical Art-Deco pilasters along tier 1 & tier 2 corners + mid-ribs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 0.2, h1, 0.2, MAT.limestone, sx * (w1 / 2 - 0.04), h1 / 2, sz * (d1 / 2 - 0.04));
      addBox(group, 0.18, h2, 0.18, MAT.limestone, sx * (w2 / 2 - 0.04), y2, sz * (d2 / 2 - 0.04));
    }
  }
  // Center vertical flutes on base & mid-shaft
  addBox(group, 0.16, h1, d1 + 0.1, MAT.limestone, 0, h1 / 2, 0);
  addBox(group, w1 + 0.1, h1, 0.16, MAT.limestone, 0, h1 / 2, 0);
  addBox(group, 0.14, h2, d2 + 0.08, MAT.limestone, 0, y2, 0);
  addBox(group, w2 + 0.08, h2, 0.14, MAT.limestone, 0, y2, 0);

  // Horizontal window bands on tier 1 & tier 2
  const addWindowBands = (tierBottom, tierH, tw, td) => {
    const count = Math.max(1, Math.floor(tierH / 1.35));
    for (let i = 0; i < count; i++) {
      const wy = tierBottom + 0.75 + i * 1.3;
      if (wy > tierBottom + tierH - 0.45) break;
      addBox(group, tw + 0.05, 0.45, td + 0.05, MAT.windowWarm, 0, wy, 0);
    }
  };
  addWindowBands(0.2, h1 - 0.2, w1, d1);
  addWindowBands(h1, h2, w2, d2);

  // Lit penthouse wrap-around window band near crown top
  addBox(group, w3 + 0.06, Math.min(0.75, h3 * 0.45), d3 + 0.06, MAT.windowPenthouse, 0, totalH - h3 * 0.35, 0);

  // Grand Art-Deco spire & stepped finial mast
  const spireBaseH = 0.65;
  addBox(group, w3 * 0.52, spireBaseH, d3 * 0.52, MAT.limestone, 0, totalH + spireBaseH / 2, 0, true);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(w3 * 0.22, 1.3, 8), MAT.goldBrass);
  spire.position.y = totalH + spireBaseH + 0.65;
  spire.castShadow = true;
  group.add(spire);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.9, 6), MAT.pipeSteel);
  mast.position.y = totalH + spireBaseH + 1.9;
  group.add(mast);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), MAT.windowPenthouse);
  tip.position.y = totalH + spireBaseH + 2.88;
  group.add(tip);

  return { group, bodyMat };
}

function buildModern(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const totalH = Math.max(7.0, h);

  // Lobby base plinth
  addBox(group, w + 0.16, 0.25, d + 0.16, MAT.darkStone, 0, 0.125, 0, true, true);

  // Structural core using unique bodyMat (so destruction darkens it cleanly)
  addBox(group, w * 0.94, totalH - 0.25, d * 0.94, bodyMat, 0, 0.25 + (totalH - 0.25) / 2, 0, true, true);

  // Curtain-wall glass sleeves on faces
  addBox(group, w * 0.84, totalH - 0.9, d + 0.04, MAT.curtainGlass, 0, 0.5 + (totalH - 0.9) / 2, 0);
  addBox(group, w + 0.04, totalH - 0.9, d * 0.84, MAT.curtainGlass, 0, 0.5 + (totalH - 0.9) / 2, 0);

  // Corner mullions (dark steel vertical columns)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 0.26, totalH, 0.26, MAT.mullion, sx * (w / 2 - 0.04), totalH / 2, sz * (d / 2 - 0.04), true);
    }
  }

  // Horizontal spandrel mullions per floor
  const floors = Math.max(3, Math.floor((totalH - 1.0) / 1.5));
  for (let f = 1; f <= floors; f++) {
    const sy = 0.4 + f * ((totalH - 0.6) / floors);
    addBox(group, w + 0.09, 0.14, d + 0.09, bodyMat, 0, sy, 0);
  }

  // Sleek lobby entrance canopy (+Z)
  addBox(group, w * 0.52, 1.15, 0.12, MAT.windowPenthouse, 0, 0.82, d / 2 + 0.02);
  addBox(group, w * 0.68, 0.14, 0.82, MAT.mullion, 0, 1.48, d / 2 + 0.41, true);
  addBox(group, 0.08, 1.3, 0.08, MAT.pipeSteel, -w * 0.26, 0.8, d / 2 + 0.72);
  addBox(group, 0.08, 1.3, 0.08, MAT.pipeSteel, w * 0.26, 0.8, d / 2 + 0.72);

  // Rooftop parapet & helipad + HVAC + aviation beacon
  addBox(group, w + 0.14, 0.24, d + 0.14, MAT.mullion, 0, totalH + 0.06, 0, true);
  addBox(group, w - 0.25, 0.08, d - 0.25, MAT.darkStone, 0, totalH + 0.12, 0, false, true);

  // Helipad circle + H marking
  const padR = Math.min(w, d) * 0.34;
  const padRing = new THREE.Mesh(new THREE.RingGeometry(padR * 0.78, padR, 20), MAT.helipadMark);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(-w * 0.12, totalH + 0.18, 0);
  group.add(padRing);
  const hScale = padR * 0.9;
  addBox(group, hScale * 0.18, 0.03, hScale, MAT.helipadMark, -w * 0.12 - hScale * 0.28, totalH + 0.18, 0);
  addBox(group, hScale * 0.18, 0.03, hScale, MAT.helipadMark, -w * 0.12 + hScale * 0.28, totalH + 0.18, 0);
  addBox(group, hScale * 0.56, 0.03, hScale * 0.16, MAT.helipadMark, -w * 0.12, totalH + 0.18, 0);

  // HVAC box & blinking red aviation beacon mast
  addBox(group, w * 0.28, 0.44, d * 0.42, MAT.pipeSteel, w * 0.28, totalH + 0.34, -d * 0.14, true);
  const beaconMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 6), MAT.mullion);
  beaconMast.position.set(w * 0.34, totalH + 0.62, d * 0.32);
  group.add(beaconMast);
  const avLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), MAT.aviationRed);
  avLight.position.set(w * 0.34, totalH + 1.14, d * 0.32);
  group.add(avLight);

  return { group, bodyMat };
}

function buildLighthouse(w, h, d, bodyMat) {
  const group = new THREE.Group();
  const towerH = Math.max(8.5, h);
  const baseR = Math.min(1.55, Math.max(1.2, Math.min(w, d) * 0.42));

  // Rocky/stone octagonal coastal base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.18, baseR * 1.32, 0.9, 8), MAT.darkStone);
  plinth.position.y = 0.45;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Red & white striped cylindrical tapered shaft
  const shaftH = towerH - 2.1;
  const bands = 5;
  const bandH = shaftH / bands;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    const rBot = THREE.MathUtils.lerp(baseR, baseR * 0.58, t0);
    const rTop = THREE.MathUtils.lerp(baseR, baseR * 0.58, t1);
    const bandMat = i % 2 === 0 ? bodyMat : MAT.redPaint;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, bandH + 0.02, 16), bandMat);
    seg.position.y = 0.9 + (i + 0.5) * bandH;
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Coastal keeper door at base (+Z)
  addBox(group, 0.52, 0.95, 0.24, MAT.woodDoor, 0, 1.38, baseR * 0.88);

  // Gallery walkway deck & railing
  const galleryY = 0.9 + shaftH;
  const galR = baseR * 0.88;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(galR, galR * 0.92, 0.24, 16), MAT.darkStone);
  deck.position.y = galleryY + 0.12;
  deck.castShadow = true;
  group.add(deck);

  // Railing posts + top ring
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(galR * 0.92, 0.045, 6, 20), MAT.iron);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = galleryY + 0.56;
  group.add(railRing);
  for (let p = 0; p < 8; p++) {
    const ang = (p / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 5), MAT.iron);
    post.position.set(Math.cos(ang) * galR * 0.92, galleryY + 0.4, Math.sin(ang) * galR * 0.92);
    group.add(post);
  }

  // Glass lantern room + glowing warm beacon core
  const lanternR = baseR * 0.52;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(lanternR, lanternR, 1.05, 12), MAT.lighthouseGlow);
  lantern.position.y = galleryY + 0.76;
  group.add(lantern);

  // Subtle twin light beams projecting out from the lantern
  const beamGeo = new THREE.ConeGeometry(0.85, 5.2, 12, 1, true);
  beamGeo.translate(0, -2.6, 0);
  const beam1 = new THREE.Mesh(beamGeo, MAT.beamCone);
  beam1.position.y = galleryY + 0.82;
  beam1.rotation.z = Math.PI / 2;
  group.add(beam1);
  const beam2 = new THREE.Mesh(beamGeo, MAT.beamCone);
  beam2.position.y = galleryY + 0.82;
  beam2.rotation.z = -Math.PI / 2;
  group.add(beam2);

  // Red cupola dome + finial
  const cupola = new THREE.Mesh(new THREE.ConeGeometry(lanternR * 1.24, 0.88, 14), MAT.redPaint);
  cupola.position.y = galleryY + 1.72;
  cupola.castShadow = true;
  group.add(cupola);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), MAT.goldBrass);
  finial.position.y = galleryY + 2.22;
  group.add(finial);

  return { group, bodyMat };
}

/**
 * Builds one of 6 distinct architectural building models.
 * Returns { group, bodyMat } where `bodyMat` is unique to this building instance.
 */
export function buildBuildingModel(w, h, d, color, style = 'cottage') {
  const matColor = style === 'lighthouse' ? 0xf8fafc : color;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: matColor,
    roughness: style === 'modern' ? 0.52 : 0.76,
    metalness: style === 'modern' ? 0.15 : 0.04
  });

  if (style === 'shop') return buildShop(w, h, d, bodyMat);
  if (style === 'apartment') return buildApartment(w, h, d, bodyMat);
  if (style === 'artdeco') return buildArtDeco(w, h, d, bodyMat);
  if (style === 'modern') return buildModern(w, h, d, bodyMat);
  if (style === 'lighthouse') return buildLighthouse(w, h, d, bodyMat);
  return buildCottage(w, h, d, bodyMat);
}

/**
 * Builds the explosive Fuel Depot with hazard-curbed pad, twin pressurized ribbed tanks
 * with hemispherical dome caps, overhead connecting pipe bridge, hazard bollards, and vent stack.
 */
export function buildFuelDepotModel() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.38,
    metalness: 0.35
  });

  // Concrete pad + yellow hazard curb strips
  addBox(group, 5.5, 0.28, 4.5, MAT.concretePad, 0, 0.14, 0, true, true);
  addBox(group, 5.66, 0.12, 0.16, MAT.hazardYellow, 0, 0.24, 2.24);
  addBox(group, 5.66, 0.12, 0.16, MAT.hazardYellow, 0, 0.24, -2.24);
  addBox(group, 0.16, 0.12, 4.64, MAT.hazardYellow, 2.75, 0.24, 0);
  addBox(group, 0.16, 0.12, 4.64, MAT.hazardYellow, -2.75, 0.24, 0);

  // Twin vertical pressurized ribbed tanks with hemispherical dome caps
  const tankGeo = new THREE.CylinderGeometry(1.06, 1.06, 2.25, 16);
  const domeGeo = new THREE.SphereGeometry(1.06, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const ribGeo = new THREE.TorusGeometry(1.08, 0.055, 8, 20);
  ribGeo.rotateX(Math.PI / 2);

  for (const tx of [-1.35, 1.35]) {
    // Support ring base
    const baseSkirt = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.36, 16), MAT.darkStone);
    baseSkirt.position.set(tx, 0.44, 0);
    baseSkirt.castShadow = true;
    group.add(baseSkirt);

    // Main tank cylinder
    const tank = new THREE.Mesh(tankGeo, bodyMat);
    tank.position.set(tx, 1.74, 0);
    tank.castShadow = true;
    tank.receiveShadow = true;
    group.add(tank);

    // Hemispherical top dome cap
    const dome = new THREE.Mesh(domeGeo, bodyMat);
    dome.position.set(tx, 2.865, 0);
    dome.castShadow = true;
    group.add(dome);

    // Warning stripe & structural ribs
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, 0.38, 16), MAT.hazardYellow);
    stripe.position.set(tx, 2.15, 0);
    group.add(stripe);

    for (const ry of [1.15, 1.72, 2.68]) {
      const rib = new THREE.Mesh(ribGeo, MAT.pipeSteel);
      rib.position.set(tx, ry, 0);
      group.add(rib);
    }
  }

  // Overhead connecting pipe bridge + risers + valve wheel
  for (const tx of [-1.35, 1.35]) {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10), MAT.pipeSteel);
    riser.position.set(tx, 3.85, 0);
    riser.castShadow = true;
    group.add(riser);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.85, 10), MAT.pipeSteel);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 4.18, 0);
  bridge.castShadow = true;
  group.add(bridge);

  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12), MAT.redPaint);
  valve.position.set(0, 4.44, 0.12);
  group.add(valve);

  // Corner hazard bollards
  for (const bx of [-2.42, 2.42]) {
    for (const bz of [-1.92, 1.92]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 8), MAT.hazardYellow);
      post.position.set(bx, 0.56, bz);
      post.castShadow = true;
      group.add(post);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 8), MAT.darkStone);
      cap.position.set(bx, 0.8, bz);
      group.add(cap);
    }
  }

  // Tall vent stack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.6, 10), MAT.pipeSteel);
  stack.position.set(-2.1, 2.08, -1.5);
  stack.castShadow = true;
  group.add(stack);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.28, 10), MAT.hazardYellow);
  stackTip.position.set(-2.1, 3.92, -1.5);
  group.add(stackTip);

  return { group, bodyMat };
}

/**
 * Builds the fortified Storm Defense Stronghold citadel with 4 corner buttress towers,
 * east-facing (+X) armored gate, glowing cyan conduits, floating crystal beacon, and ground defense ring.
 */
export function buildStrongholdModel() {
  const group = new THREE.Group();

  // Heavy lower bastion
  addBox(group, 7.0, 2.2, 7.8, MAT.citadelStone, 0, 1.1, 0, true, true);
  addBox(group, 7.3, 0.35, 8.1, MAT.citadelArmor, 0, 2.25, 0, true);

  // Mid keep
  addBox(group, 4.9, 4.9, 5.4, MAT.citadelStone, 0, 4.75, 0, true, true);
  addBox(group, 5.2, 0.34, 5.7, MAT.citadelArmor, 0, 7.25, 0, true);

  // Upper turret pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.75, 1.75, 8), MAT.citadelArmor);
  ped.position.y = 8.2;
  ped.castShadow = true;
  group.add(ped);

  const coreCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 1.1, 8), MAT.cyanConduit);
  coreCol.position.y = 9.25;
  group.add(coreCol);

  // 4 corner buttress towers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bx = sx * 3.15;
      const bz = sz * 3.45;
      addBox(group, 1.45, 5.4, 1.45, MAT.citadelArmor, bx, 2.7, bz, true, true);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.15, 4), MAT.citadelStone);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(bx, 5.95, bz);
      cap.castShadow = true;
      group.add(cap);

      // Glowing cyan conduit on outer corner face
      addBox(group, 0.16, 4.6, 0.16, MAT.cyanConduit, bx + sx * 0.68, 2.7, bz + sz * 0.68);
    }
  }

  // East-facing (+X) armored gate & energy portal
  addBox(group, 0.85, 2.6, 3.0, MAT.citadelArmor, 3.55, 1.3, 0, true);
  addBox(group, 0.92, 1.85, 1.8, MAT.darkStone, 3.58, 0.95, 0);
  addBox(group, 0.96, 1.6, 0.24, MAT.cyanConduit, 3.6, 0.95, -0.95);
  addBox(group, 0.96, 1.6, 0.24, MAT.cyanConduit, 3.6, 0.95, 0.95);
  addBox(group, 0.98, 0.24, 2.15, MAT.cyanConduit, 3.6, 1.85, 0);

  // Vertical glowing cyan energy conduits on main keep
  addBox(group, 0.22, 4.8, 5.56, MAT.cyanConduit, 0, 4.75, 0);
  addBox(group, 5.06, 4.8, 0.22, MAT.cyanConduit, 0, 4.75, 0);

  // Floating crystal beacon (world.js animates beacon.position.y around 10.6)
  const beacon = new THREE.Group();
  beacon.position.y = 10.6;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), MAT.crystalCore);
  crystal.scale.set(0.85, 1.25, 0.85);
  beacon.add(crystal);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.07, 8, 24), MAT.cyanConduit);
  halo.rotation.x = Math.PI / 2.6;
  beacon.add(halo);
  group.add(beacon);

  // Ground defense ring: rotated -90° around X so `ring.rotation.z` in world.js spins it flat on XZ!
  const ring = new THREE.Group();
  ring.position.y = 0.14;
  ring.rotation.x = -Math.PI / 2;

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.1, 40), outerRingMat);
  ring.add(outerRing);

  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(4.85, 5.05, 32), innerRingMat);
  ring.add(innerRing);

  // 4 cardinal chevron nodes on the rotating ground ring
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const marker = new THREE.Mesh(UNIT_BOX, outerRingMat);
    marker.scale.set(0.45, 0.9, 0.04);
    marker.position.set(Math.cos(ang) * 5.85, Math.sin(ang) * 5.85, 0.01);
    marker.rotation.z = ang - Math.PI / 2;
    ring.add(marker);
  }
  group.add(ring);

  return { group, beacon, ring };
}

/**
 * Builds a stylized tree model (`'pine'`, `'oak'`, `'palm'`, or `'blossom'`).
 * Returns { group, foliagePivot, crownMat }.
 */
export function buildTreeModel(variant = 'oak') {
  const group = new THREE.Group();
  const foliagePivot = new THREE.Group();

  let crownMat;

  if (variant === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.25, 7), MAT.trunkOak);
    trunk.position.y = 0.62;
    trunk.castShadow = true;
    group.add(trunk);

    foliagePivot.position.y = 1.05;
    crownMat = new THREE.MeshStandardMaterial({
      color: Math.random() < 0.5 ? 0x15803d : 0x166534,
      roughness: 0.88
    });

    const tiers = [
      { r: 1.18, h: 1.45, y: 0.68 },
      { r: 0.92, h: 1.35, y: 1.48 },
      { r: 0.62, h: 1.2, y: 2.22 }
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), crownMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      foliagePivot.add(cone);
    }
  } else if (variant === 'palm') {
    // Curved segmented trunk
    const segments = 5;
    const curveDir = Math.random() * Math.PI * 2;
    const dx = Math.cos(curveDir);
    const dz = Math.sin(curveDir);
    let topX = 0;
    let topY = 0;
    let topZ = 0;

    for (let i = 0; i < segments; i++) {
      const segH = 0.62;
      const rBot = 0.24 - i * 0.025;
      const rTop = 0.21 - i * 0.025;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.04, 7), MAT.trunkPalm);
      const lean = i * 0.14;
      const sx = dx * lean;
      const sz = dz * lean;
      const sy = i * segH + segH * 0.5;
      seg.position.set(sx, sy, sz);
      seg.rotation.z = -dx * 0.14;
      seg.rotation.x = dz * 0.14;
      seg.castShadow = true;
      group.add(seg);
      topX = sx + dx * 0.08;
      topY = (i + 1) * segH;
      topZ = sz + dz * 0.08;
    }

    foliagePivot.position.set(topX, topY, topZ);
    crownMat = new THREE.MeshStandardMaterial({
      color: Math.random() < 0.5 ? 0x22c55e : 0x4ade80,
      roughness: 0.78
    });

    // Coconuts tucked under the frond crown
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2 + 0.4;
      const coco = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), MAT.coconut);
      coco.position.set(Math.cos(ang) * 0.2, -0.1, Math.sin(ang) * 0.2);
      foliagePivot.add(coco);
    }

    // Radiating angled palm fronds
    const frondCount = 7;
    for (let f = 0; f < frondCount; f++) {
      const ang = (f / frondCount) * Math.PI * 2;
      const frondHolder = new THREE.Group();
      frondHolder.rotation.y = ang;

      const inner = new THREE.Mesh(UNIT_BOX, crownMat);
      inner.scale.set(0.32, 0.07, 0.95);
      inner.position.set(0, 0.12, 0.45);
      inner.rotation.x = -0.25;
      inner.castShadow = true;
      frondHolder.add(inner);

      const outer = new THREE.Mesh(UNIT_BOX, crownMat);
      outer.scale.set(0.24, 0.06, 0.85);
      outer.position.set(0, 0.02, 1.18);
      outer.rotation.x = 0.38;
      outer.castShadow = true;
      frondHolder.add(outer);

      foliagePivot.add(frondHolder);
    }
  } else if (variant === 'blossom') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 7), MAT.trunkBlossom);
    trunk.position.y = 0.67;
    trunk.castShadow = true;
    group.add(trunk);

    foliagePivot.position.y = 1.25;
    const blossomPalette = [0xf472b6, 0xf9a8d4, 0xfb7185];
    crownMat = new THREE.MeshStandardMaterial({
      color: blossomPalette[Math.floor(Math.random() * blossomPalette.length)],
      roughness: 0.82
    });

    const puffs = [
      { x: 0, y: 0.95, z: 0, r: 0.92 },
      { x: -0.62, y: 0.62, z: 0.28, r: 0.68 },
      { x: 0.64, y: 0.58, z: -0.24, r: 0.66 },
      { x: 0.15, y: 0.65, z: 0.62, r: 0.62 },
      { x: -0.22, y: 0.7, z: -0.58, r: 0.6 }
    ];
    for (const p of puffs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 0), crownMat);
      puff.position.set(p.x, p.y, p.z);
      puff.scale.y = 0.82;
      puff.castShadow = true;
      foliagePivot.add(puff);
    }
  } else {
    // 'oak'
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.45, 7), MAT.trunkOak);
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    group.add(trunk);

    foliagePivot.position.y = 1.3;
    crownMat = new THREE.MeshStandardMaterial({
      color: Math.random() < 0.5 ? 0x22c55e : 0x16a34a,
      roughness: 0.85
    });

    const puffs = [
      { x: 0, y: 0.98, z: 0, r: 0.96 },
      { x: -0.65, y: 0.65, z: 0.25, r: 0.7 },
      { x: 0.68, y: 0.62, z: -0.22, r: 0.68 },
      { x: 0.18, y: 0.68, z: 0.64, r: 0.64 },
      { x: -0.2, y: 0.72, z: -0.6, r: 0.62 }
    ];
    for (const p of puffs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 0), crownMat);
      puff.position.set(p.x, p.y, p.z);
      puff.scale.y = 0.88;
      puff.castShadow = true;
      foliagePivot.add(puff);
    }
  }

  group.add(foliagePivot);
  return { group, foliagePivot, crownMat };
}

function addCarWheels(group, xOffset, zPositions, radius = 0.18, width = 0.14, yPos = -0.15) {
  for (const wx of [-xOffset, xOffset]) {
    for (const wz of zPositions) {
      const tire = new THREE.Mesh(UNIT_WHEEL, MAT.tire);
      tire.scale.set(width, radius, radius);
      tire.position.set(wx, yPos, wz);
      tire.castShadow = true;
      group.add(tire);

      const hub = new THREE.Mesh(UNIT_WHEEL, MAT.hubcap);
      hub.scale.set(width + 0.02, radius * 0.54, radius * 0.54);
      hub.position.set(wx, yPos, wz);
      group.add(hub);
    }
  }
}

function addCarLights(group, halfW, frontZ, rearZ, y = 0.0) {
  for (const sx of [-1, 1]) {
    const lx = sx * (halfW - 0.18);
    addBox(group, 0.2, 0.1, 0.06, MAT.headlight, lx, y, frontZ);
    addBox(group, 0.2, 0.1, 0.06, MAT.taillight, lx, y, rearZ);
  }
}

/**
 * Builds a vehicle model facing +Z cleanly.
 * Variants: 'sedan' | 'pickup' | 'bus' | 'sports'
 */
export function buildCarModel(variant = 'sedan', color = 0xef4444) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 });

  if (variant === 'pickup') {
    // Lower chassis & front hood (+Z)
    addBox(group, 1.24, 0.42, 2.38, bodyMat, 0, 0.06, 0, true);
    // Cab forward
    addBox(group, 1.12, 0.48, 0.92, bodyMat, 0, 0.48, 0.26, true);
    // Front windshield & rear cab glass
    addBox(group, 0.98, 0.34, 0.96, MAT.carGlass, 0, 0.49, 0.26);
    // Open cargo bed walls (-Z)
    addBox(group, 1.14, 0.08, 1.0, MAT.cargoBed, 0, 0.28, -0.68);
    addBox(group, 0.1, 0.28, 1.0, bodyMat, -0.57, 0.36, -0.68);
    addBox(group, 0.1, 0.28, 1.0, bodyMat, 0.57, 0.36, -0.68);
    addBox(group, 1.24, 0.28, 0.1, bodyMat, 0, 0.36, -1.14);
    // Bumpers
    addBox(group, 1.28, 0.12, 0.1, MAT.bumper, 0, -0.06, 1.22);
    addBox(group, 1.28, 0.12, 0.1, MAT.bumper, 0, -0.06, -1.22);

    addCarWheels(group, 0.6, [0.74, -0.74], 0.2, 0.16, -0.14);
    addCarLights(group, 0.62, 1.2, -1.2, 0.08);
  } else if (variant === 'bus') {
    // Tall, longer city transit bus
    addBox(group, 1.32, 0.94, 3.25, bodyMat, 0, 0.34, 0, true);
    // White roof cap + AC pod
    addBox(group, 1.24, 0.1, 3.12, MAT.limestone, 0, 0.84, 0);
    addBox(group, 0.72, 0.14, 0.85, MAT.pipeSteel, 0, 0.95, -0.35);
    // Wrap-around front windshield (+Z) + side passenger windows
    addBox(group, 1.18, 0.44, 0.08, MAT.carGlass, 0, 0.46, 1.62);
    addBox(group, 1.36, 0.36, 2.55, MAT.carGlass, 0, 0.48, -0.08);
    // Bumpers
    addBox(group, 1.36, 0.14, 0.1, MAT.bumper, 0, -0.06, 1.65);
    addBox(group, 1.36, 0.14, 0.1, MAT.bumper, 0, -0.06, -1.65);

    addCarWheels(group, 0.64, [0.98, -0.98], 0.2, 0.16, -0.14);
    addCarLights(group, 0.66, 1.64, -1.64, 0.04);
  } else if (variant === 'sports') {
    // Low wide wedge body
    addBox(group, 1.26, 0.34, 2.28, bodyMat, 0, 0.0, 0, true);
    // Racing stripe along hood & roof
    addBox(group, 0.26, 0.36, 2.24, MAT.limestone, 0, 0.01, 0);
    // Sleek swept-back cabin
    addBox(group, 0.98, 0.3, 1.02, MAT.carGlass, 0, 0.3, -0.08, true);
    addBox(group, 0.9, 0.08, 0.72, bodyMat, 0, 0.45, -0.12);
    // Rear spoiler wing (-Z)
    addBox(group, 0.08, 0.18, 0.08, MAT.mullion, -0.4, 0.24, -1.0);
    addBox(group, 0.08, 0.18, 0.08, MAT.mullion, 0.4, 0.24, -1.0);
    addBox(group, 1.24, 0.06, 0.24, bodyMat, 0, 0.35, -1.02, true);

    addCarWheels(group, 0.62, [0.7, -0.7], 0.18, 0.16, -0.15);
    addCarLights(group, 0.63, 1.15, -1.15, 0.02);
  } else {
    // 'sedan'
    addBox(group, 1.16, 0.42, 2.18, bodyMat, 0, 0.04, 0, true);
    // Cabin & windows
    addBox(group, 0.96, 0.38, 1.06, bodyMat, 0, 0.42, -0.1, true);
    addBox(group, 0.88, 0.28, 1.1, MAT.carGlass, 0, 0.41, -0.1);
    addBox(group, 1.0, 0.26, 0.82, MAT.carGlass, 0, 0.41, -0.12);
    // Bumpers
    addBox(group, 1.2, 0.1, 0.08, MAT.bumper, 0, -0.08, 1.11);
    addBox(group, 1.2, 0.1, 0.08, MAT.bumper, 0, -0.08, -1.11);

    addCarWheels(group, 0.57, [0.68, -0.68], 0.18, 0.14, -0.15);
    addCarLights(group, 0.58, 1.1, -1.1, 0.05);
  }

  return { group };
}
