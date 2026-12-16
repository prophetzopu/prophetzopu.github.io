import * as THREE from 'three';

// Shared material cache & geometry pool for 60fps rendering with 50+ actors.
const _matCache = new Map();
const _geoPool = {};

function mat(color, opts = {}) {
  const r = opts.roughness ?? 0.65;
  const m = opts.metalness ?? 0.1;
  const e = opts.emissive ?? 0x000000;
  const ei = opts.emissiveIntensity ?? 0;
  const flat = opts.flatShading ? 1 : 0;
  const side = opts.side ?? THREE.FrontSide;
  const key = `${color}_${r}_${m}_${e}_${ei}_${flat}_${side}`;
  let cached = _matCache.get(key);
  if (!cached) {
    cached = new THREE.MeshStandardMaterial({
      color,
      roughness: r,
      metalness: m,
      emissive: e,
      emissiveIntensity: ei,
      flatShading: Boolean(flat),
      side
    });
    _matCache.set(key, cached);
  }
  return cached;
}

function geo(key, factory) {
  if (!_geoPool[key]) {
    _geoPool[key] = factory();
  }
  return _geoPool[key];
}

function addMesh(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, castShadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  if (x || y || z) mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  if (castShadow) mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

const SKIN_TONES = [0xfde68a, 0xf5cba7, 0xd99b66, 0xa66e46, 0x6f4328, 0xfad7c4];
const HAIR_COLORS = [0x1f2937, 0x451a03, 0x92400e, 0xd97706, 0xfbbf24, 0x7c2d12, 0x9ca3af];
const PANT_COLORS = [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x57534e];
const UMBRELLA_PAIRS = [
  [0xf43f5e, 0xfef2f2],
  [0x0ea5e9, 0xfef08a],
  [0x10b981, 0xffffff],
  [0xf97316, 0xfff7ed],
  [0xa855f7, 0xfde047]
];

function createPopUpUmbrella(primaryColor, stripeColor, isStormGuard = false, goldTrim = false) {
  const uGroup = new THREE.Group();
  const radius = isStormGuard ? 0.80 : 0.68;
  const canopyH = isStormGuard ? 0.30 : 0.25;

  // Metallic shaft & J-hook handle
  const shaftMat = mat(isStormGuard ? 0xcbd5e1 : 0x94a3b8, { roughness: 0.3, metalness: 0.75 });
  const gripMat = mat(goldTrim ? 0xfacc15 : 0x1e293b, { roughness: 0.45, metalness: 0.3 });
  const shaftH = isStormGuard ? 1.12 : 0.80;
  addMesh(
    uGroup,
    geo(`uShaft_${shaftH}`, () => new THREE.CylinderGeometry(0.022, 0.022, shaftH, 6)),
    shaftMat,
    0,
    -shaftH * 0.5 + 0.14,
    0,
    0,
    0,
    0,
    false
  );
  addMesh(
    uGroup,
    geo('uGrip', () => new THREE.CylinderGeometry(0.036, 0.036, 0.14, 8)),
    gripMat,
    0,
    -shaftH + 0.12,
    0,
    0,
    0,
    0,
    false
  );

  // Ribbed 8-segment canopy (alternating primary & stripe wedge sectors)
  const baseCanopyGeo = geo(`uDome_${radius}_${canopyH}`, () => new THREE.ConeGeometry(radius, canopyH, 8));
  const baseMat = mat(primaryColor, { roughness: 0.5, metalness: isStormGuard ? 0.15 : 0.05, side: THREE.DoubleSide });
  addMesh(uGroup, baseCanopyGeo, baseMat, 0, 0.04, 0, 0, 0, 0, true);

  // 4 alternating stripe wedge panels overlaid slightly above
  const stripeWedgeGeo = geo(`uStripe_${radius}_${canopyH}`, () => {
    const theta = Math.PI / 4;
    const shape = new THREE.BufferGeometry();
    const h = canopyH + 0.008;
    const r = radius + 0.008;
    const verts = [];
    for (let s = 0; s < 4; s++) {
      const a0 = s * (Math.PI / 2);
      const a1 = a0 + theta;
      verts.push(0, h * 0.5 + 0.04, 0);
      verts.push(Math.cos(a0) * r, -canopyH * 0.5 + 0.04, Math.sin(a0) * r);
      verts.push(Math.cos(a1) * r, -canopyH * 0.5 + 0.04, Math.sin(a1) * r);
    }
    shape.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    shape.computeVertexNormals();
    return shape;
  });
  const stripeMat = mat(stripeColor, { roughness: 0.45, metalness: goldTrim ? 0.55 : 0.05, side: THREE.DoubleSide });
  addMesh(uGroup, stripeWedgeGeo, stripeMat, 0, 0, 0, 0, 0, 0, false);

  // 8 visible rib struts along canopy ridges
  const ribMat = mat(goldTrim ? 0xfacc15 : 0x1e293b, { roughness: 0.4, metalness: 0.6 });
  const ribLen = Math.hypot(radius, canopyH);
  const ribPitch = Math.atan2(canopyH, radius);
  const ribGeo = geo(`uRib_${radius}`, () => new THREE.BoxGeometry(ribLen, 0.018, 0.018));
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.set(Math.cos(ang) * radius * 0.5, 0.04, Math.sin(ang) * radius * 0.5);
    rib.rotation.y = -ang;
    rib.rotation.z = -ribPitch;
    uGroup.add(rib);
  }

  // Finial tip (glowing for Storm Umbrella, metallic spike for civilian)
  if (isStormGuard) {
    const finialMat = mat(goldTrim ? 0xfacc15 : 0x38bdf8, {
      roughness: 0.2,
      metalness: 0.5,
      emissive: goldTrim ? 0xf59e0b : 0x0ea5e9,
      emissiveIntensity: 0.9
    });
    addMesh(uGroup, geo('uFinialOrb', () => new THREE.OctahedronGeometry(0.075, 0)), finialMat, 0, canopyH * 0.5 + 0.10, 0, 0, 0, 0, false);
    addMesh(uGroup, geo('uFinialCollar', () => new THREE.CylinderGeometry(0.05, 0.07, 0.05, 8)), ribMat, 0, canopyH * 0.5 + 0.04, 0, 0, 0, 0, false);
  } else {
    addMesh(uGroup, geo('uTip', () => new THREE.ConeGeometry(0.032, 0.11, 6)), shaftMat, 0, canopyH * 0.5 + 0.09, 0, 0, 0, 0, false);
  }

  return uGroup;
}

function createBipedLimb(upperGeo, upperMat, endGeo, endMat, endX, endY, endZ) {
  const pivot = new THREE.Group();
  addMesh(pivot, upperGeo, upperMat, 0, -0.18, 0, 0, 0, 0, true);
  if (endGeo && endMat) {
    addMesh(pivot, endGeo, endMat, endX, endY, endZ, 0, 0, 0, true);
  }
  return pivot;
}

function buildCivilian(customColor) {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 5); // 0: tee, 1: jacket, 2: suit, 3: sundress, 4: hoodie vest
  const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const hairColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];
  const pantColor = PANT_COLORS[Math.floor(Math.random() * PANT_COLORS.length)];
  const mainColor = customColor ?? 0x3b82f6;

  const skinMat = mat(skinColor, { roughness: 0.72, metalness: 0.02 });
  const darkEyeMat = mat(0x111827, { roughness: 0.3, metalness: 0.1 });
  const shoeMat = mat(variant === 3 ? mainColor : 0x1e293b, { roughness: 0.55 });
  const pantMat = mat(variant === 3 ? skinColor : pantColor, { roughness: 0.75 });
  const mainMat = mat(mainColor, { roughness: 0.68 });
  const whiteMat = mat(0xf8fafc, { roughness: 0.6 });

  // Legs pivoted at hip (y = 0.44)
  const legGeo = geo('civLeg', () => new THREE.CylinderGeometry(0.082, 0.070, 0.36, 8));
  const shoeGeo = geo('civShoe', () => new THREE.BoxGeometry(0.125, 0.095, 0.20));
  const leftLeg = createBipedLimb(legGeo, pantMat, shoeGeo, shoeMat, 0, -0.39, 0.035);
  leftLeg.position.set(0.12, 0.44, 0);
  group.add(leftLeg);

  const rightLeg = createBipedLimb(legGeo, pantMat, shoeGeo, shoeMat, 0, -0.39, 0.035);
  rightLeg.position.set(-0.12, 0.44, 0);
  group.add(rightLeg);

  // Torso (5 outfit variants)
  let sleeveMat = mainMat;
  const torsoGeo = geo('civTorso', () => new THREE.CylinderGeometry(0.22, 0.24, 0.54, 10));
  if (variant === 0) {
    // Casual Tee
    addMesh(group, torsoGeo, mainMat, 0, 0.73, 0);
    addMesh(group, geo('civCollar', () => new THREE.TorusGeometry(0.11, 0.028, 6, 10)), whiteMat, 0, 1.00, 0, Math.PI / 2, 0, 0, false);
    addMesh(group, geo('civBelt', () => new THREE.CylinderGeometry(0.245, 0.245, 0.08, 10)), pantMat, 0, 0.48, 0, 0, 0, 0, false);
  } else if (variant === 1) {
    // Open Jacket over light inner tee
    addMesh(group, geo('civInnerTee', () => new THREE.CylinderGeometry(0.20, 0.22, 0.54, 10)), whiteMat, 0, 0.73, 0);
    const flapGeo = geo('civJacketFlap', () => new THREE.BoxGeometry(0.16, 0.52, 0.34));
    addMesh(group, flapGeo, mainMat, 0.14, 0.73, 0);
    addMesh(group, flapGeo, mainMat, -0.14, 0.73, 0);
    addMesh(group, geo('civJacketBack', () => new THREE.BoxGeometry(0.44, 0.52, 0.18)), mainMat, 0, 0.73, -0.09);
  } else if (variant === 2) {
    // Business Suit with Tie
    const suitMat = mat(0x1e293b, { roughness: 0.6 });
    const tieMat = mat(mainColor, { roughness: 0.5 });
    sleeveMat = suitMat;
    addMesh(group, geo('civSuit', () => new THREE.BoxGeometry(0.48, 0.55, 0.34)), suitMat, 0, 0.73, 0);
    addMesh(group, geo('civShirtV', () => new THREE.BoxGeometry(0.14, 0.34, 0.04)), whiteMat, 0, 0.82, 0.16, 0, 0, 0, false);
    addMesh(group, geo('civTie', () => new THREE.BoxGeometry(0.055, 0.30, 0.03)), tieMat, 0, 0.77, 0.185, 0, 0, 0, false);
  } else if (variant === 3) {
    // Sundress
    sleeveMat = skinMat;
    addMesh(group, geo('civBodice', () => new THREE.CylinderGeometry(0.20, 0.18, 0.28, 10)), mainMat, 0, 0.87, 0);
    addMesh(group, geo('civSkirt', () => new THREE.ConeGeometry(0.35, 0.44, 12)), mainMat, 0, 0.57, 0);
    addMesh(group, geo('civSash', () => new THREE.CylinderGeometry(0.195, 0.21, 0.06, 10)), whiteMat, 0, 0.73, 0, 0, 0, 0, false);
  } else {
    // Hoodie / Puffer Vest
    const vestMat = mat(0x334155, { roughness: 0.7 });
    addMesh(group, torsoGeo, vestMat, 0, 0.73, 0);
    addMesh(group, geo('civVestFront', () => new THREE.BoxGeometry(0.46, 0.46, 0.38)), mainMat, 0, 0.75, 0);
    addMesh(group, geo('civHood', () => new THREE.TorusGeometry(0.15, 0.055, 6, 10)), mainMat, 0, 1.00, -0.06, Math.PI / 2 - 0.35, 0, 0, false);
  }

  // Arms pivoted at shoulder (y = 0.96)
  const armGeo = geo('civArm', () => new THREE.CylinderGeometry(0.065, 0.055, 0.36, 8));
  const handGeo = geo('civHand', () => new THREE.SphereGeometry(0.065, 8, 8));
  const leftArm = createBipedLimb(armGeo, sleeveMat, handGeo, skinMat, 0, -0.37, 0);
  leftArm.position.set(0.30, 0.96, 0);
  group.add(leftArm);

  const rightArm = createBipedLimb(armGeo, sleeveMat, handGeo, skinMat, 0, -0.37, 0);
  rightArm.position.set(-0.30, 0.96, 0);
  group.add(rightArm);

  // Head + Two dark dot eyes facing +Z
  addMesh(group, geo('civHead', () => new THREE.SphereGeometry(0.22, 12, 10)), skinMat, 0, 1.24, 0);
  const eyeGeo = geo('civEye', () => new THREE.SphereGeometry(0.028, 6, 6));
  addMesh(group, eyeGeo, darkEyeMat, 0.075, 1.25, 0.205, 0, 0, 0, false);
  addMesh(group, eyeGeo, darkEyeMat, -0.075, 1.25, 0.205, 0, 0, 0, false);

  // Randomized Hair / Hat (5 styles)
  const headStyle = Math.floor(Math.random() * 5);
  const hairMat = mat(hairColor, { roughness: 0.8 });
  const hatColor = UMBRELLA_PAIRS[Math.floor(Math.random() * UMBRELLA_PAIRS.length)][0];
  const hatMat = mat(hatColor, { roughness: 0.6 });

  if (headStyle === 0) {
    // Baseball Cap (+Z brim)
    addMesh(group, geo('capDome', () => new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)), hatMat, 0, 1.27, 0);
    addMesh(group, geo('capBrim', () => new THREE.BoxGeometry(0.28, 0.032, 0.20)), hatMat, 0, 1.30, 0.19, 0.12, 0, 0, false);
  } else if (headStyle === 1) {
    // Sunhat
    const strawMat = mat(0xfde047, { roughness: 0.85 });
    addMesh(group, geo('sunBrim', () => new THREE.CylinderGeometry(0.42, 0.44, 0.032, 14)), strawMat, 0, 1.36, 0);
    addMesh(group, geo('sunCrown', () => new THREE.CylinderGeometry(0.20, 0.22, 0.13, 12)), strawMat, 0, 1.43, 0);
    addMesh(group, geo('sunRibbon', () => new THREE.CylinderGeometry(0.215, 0.22, 0.04, 12)), hatMat, 0, 1.385, 0, 0, 0, 0, false);
  } else if (headStyle === 2) {
    // Beanie
    addMesh(group, geo('beanieCuff', () => new THREE.TorusGeometry(0.215, 0.042, 6, 12)), hatMat, 0, 1.31, 0, Math.PI / 2, 0, 0, false);
    addMesh(group, geo('beanieDome', () => new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)), hatMat, 0, 1.30, 0);
    addMesh(group, geo('beaniePom', () => new THREE.SphereGeometry(0.06, 8, 8)), whiteMat, 0, 1.52, 0, 0, 0, 0, false);
  } else if (headStyle === 3) {
    // Hairstyle Bun / Twin Puffs
    addMesh(group, geo('hairCap', () => new THREE.SphereGeometry(0.232, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat, 0, 1.25, -0.01, -0.25, 0, 0);
    if (Math.random() < 0.5) {
      addMesh(group, geo('hairBun', () => new THREE.SphereGeometry(0.10, 8, 8)), hairMat, 0, 1.48, -0.06);
    } else {
      const puffGeo = geo('hairPuff', () => new THREE.SphereGeometry(0.09, 8, 8));
      addMesh(group, puffGeo, hairMat, 0.20, 1.39, -0.05);
      addMesh(group, puffGeo, hairMat, -0.20, 1.39, -0.05);
    }
  } else {
    // Short / Quiff Hair
    addMesh(group, geo('hairCap', () => new THREE.SphereGeometry(0.232, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat, 0, 1.25, -0.01, -0.25, 0, 0);
    addMesh(group, geo('hairQuiff', () => new THREE.BoxGeometry(0.20, 0.08, 0.14)), hairMat, 0, 1.43, 0.07, -0.15, 0, 0, false);
  }

  // Randomized Accessories (backpack, briefcase, sunglasses)
  const accRoll = Math.random();
  if (accRoll < 0.34) {
    // Backpack (-Z)
    const packMat = mat(hatColor, { roughness: 0.7 });
    addMesh(group, geo('backpack', () => new THREE.BoxGeometry(0.30, 0.34, 0.15)), packMat, 0, 0.77, -0.23);
    addMesh(group, geo('packPocket', () => new THREE.BoxGeometry(0.22, 0.15, 0.06)), mat(0x1e293b), 0, 0.69, -0.32, 0, 0, 0, false);
  } else if (accRoll < 0.62 || variant === 2) {
    // Briefcase in rightArm hand
    const caseMat = mat(variant === 2 ? 0x451a03 : 0x78350f, { roughness: 0.5 });
    addMesh(rightArm, geo('briefcase', () => new THREE.BoxGeometry(0.09, 0.24, 0.32)), caseMat, -0.03, -0.49, 0.02);
    addMesh(rightArm, geo('caseHandle', () => new THREE.BoxGeometry(0.04, 0.06, 0.12)), darkEyeMat, -0.03, -0.36, 0.02, 0, 0, 0, false);
  }
  if (Math.random() < 0.35) {
    // Sunglasses (+Z)
    const lensGeo = geo('shadesLens', () => new THREE.BoxGeometry(0.095, 0.055, 0.035));
    addMesh(group, lensGeo, darkEyeMat, 0.075, 1.255, 0.215, 0, 0, 0, false);
    addMesh(group, lensGeo, darkEyeMat, -0.075, 1.255, 0.215, 0, 0, 0, false);
    addMesh(group, geo('shadesBridge', () => new THREE.BoxGeometry(0.06, 0.02, 0.03)), darkEyeMat, 0, 1.265, 0.215, 0, 0, 0, false);
  }

  // Upgraded pop-up umbrellaMesh (initially hidden)
  const uColors = UMBRELLA_PAIRS[Math.floor(Math.random() * UMBRELLA_PAIRS.length)];
  const umbrellaMesh = createPopUpUmbrella(uColors[0], uColors[1], false, false);
  umbrellaMesh.position.set(0, 1.66, 0.02);
  umbrellaMesh.visible = false;
  group.add(umbrellaMesh);

  return {
    group,
    umbrellaMesh,
    animParts: { leftLeg, rightLeg, leftArm, rightArm }
  };
}

function buildMarcher() {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 3); // 0: Trooper, 1: Shielded Grunt, 2: Standard-Bearer

  const armorMat = mat(0xdc2626, { roughness: 0.42, metalness: 0.35 });
  const darkSuitMat = mat(0x1e293b, { roughness: 0.65, metalness: 0.15 });
  const steelMat = mat(0x94a3b8, { roughness: 0.35, metalness: 0.7 });
  const visorMat = mat(0x0f172a, { roughness: 0.15, metalness: 0.85, emissive: 0x38bdf8, emissiveIntensity: 0.2 });
  const goldMat = mat(0xfacc15, { roughness: 0.3, metalness: 0.75 });

  // Dark legs + heavy combat boots
  const legGeo = geo('mLeg', () => new THREE.CylinderGeometry(0.095, 0.085, 0.36, 8));
  const bootGeo = geo('mBoot', () => new THREE.BoxGeometry(0.15, 0.14, 0.23));
  const leftLeg = createBipedLimb(legGeo, darkSuitMat, bootGeo, darkSuitMat, 0, -0.39, 0.035);
  leftLeg.position.set(0.13, 0.46, 0);
  group.add(leftLeg);

  const rightLeg = createBipedLimb(legGeo, darkSuitMat, bootGeo, darkSuitMat, 0, -0.39, 0.035);
  rightLeg.position.set(-0.13, 0.46, 0);
  group.add(rightLeg);

  // Armored chest vest over dark undersuit
  addMesh(group, geo('mUnder', () => new THREE.CylinderGeometry(0.23, 0.24, 0.56, 10)), darkSuitMat, 0, 0.76, 0);
  addMesh(group, geo('mVest', () => new THREE.BoxGeometry(0.50, 0.42, 0.36)), armorMat, 0, 0.80, 0);
  addMesh(group, geo('mChestPlate', () => new THREE.BoxGeometry(0.36, 0.26, 0.08)), armorMat, 0, 0.84, 0.18);
  addMesh(group, geo('mBelt', () => new THREE.BoxGeometry(0.52, 0.09, 0.38)), darkSuitMat, 0, 0.54, 0, 0, 0, 0, false);
  addMesh(group, geo('mBuckle', () => new THREE.BoxGeometry(0.12, 0.07, 0.05)), goldMat, 0, 0.54, 0.19, 0, 0, 0, false);

  // Arms + shoulder pauldrons
  const armGeo = geo('mArm', () => new THREE.CylinderGeometry(0.075, 0.065, 0.35, 8));
  const gloveGeo = geo('mGlove', () => new THREE.BoxGeometry(0.115, 0.115, 0.115));
  const pauldronGeo = geo('mPauldron', () => new THREE.BoxGeometry(0.18, 0.15, 0.24));

  const leftArm = createBipedLimb(armGeo, darkSuitMat, gloveGeo, darkSuitMat, 0, -0.38, 0);
  leftArm.position.set(0.34, 0.99, 0);
  addMesh(leftArm, pauldronGeo, armorMat, 0.02, -0.02, 0);
  group.add(leftArm);

  const rightArm = createBipedLimb(armGeo, darkSuitMat, gloveGeo, darkSuitMat, 0, -0.38, 0);
  rightArm.position.set(-0.34, 0.99, 0);
  addMesh(rightArm, pauldronGeo, armorMat, -0.02, -0.02, 0);
  group.add(rightArm);

  // Armored helmet + dark visor facing +Z
  addMesh(group, geo('mHelmet', () => new THREE.SphereGeometry(0.25, 12, 10)), armorMat, 0, 1.27, 0);
  addMesh(group, geo('mHelmetRim', () => new THREE.CylinderGeometry(0.255, 0.27, 0.12, 10)), armorMat, 0, 1.21, -0.02);
  addMesh(group, geo('mVisor', () => new THREE.BoxGeometry(0.34, 0.11, 0.14)), visorMat, 0, 1.27, 0.17, 0, 0, 0, false);
  addMesh(group, geo('mCrest', () => new THREE.BoxGeometry(0.08, 0.08, 0.34)), goldMat, 0, 1.50, -0.02, 0, 0, 0, false);

  // Baton in right hand (all variants carry a baton/weapon)
  const batonMat = mat(0x38bdf8, { roughness: 0.25, metalness: 0.4, emissive: 0x0ea5e9, emissiveIntensity: 0.55 });
  addMesh(rightArm, geo('mBatonHandle', () => new THREE.CylinderGeometry(0.03, 0.03, 0.16, 6)), darkSuitMat, 0, -0.39, 0.06, Math.PI / 2, 0, 0, false);
  addMesh(rightArm, geo('mBatonTip', () => new THREE.CylinderGeometry(0.028, 0.034, 0.36, 6)), batonMat, 0, -0.39, 0.30, Math.PI / 2, 0, 0, false);

  if (variant === 1) {
    // Shielded Grunt: Riot Shield on leftArm facing +Z
    const shieldMat = mat(0x334155, { roughness: 0.4, metalness: 0.6 });
    const shieldViewMat = mat(0x38bdf8, { roughness: 0.15, metalness: 0.7, emissive: 0x0284c7, emissiveIntensity: 0.35 });
    addMesh(leftArm, geo('mShieldBody', () => new THREE.BoxGeometry(0.46, 0.76, 0.06)), shieldMat, 0.06, -0.22, 0.26);
    addMesh(leftArm, geo('mShieldView', () => new THREE.BoxGeometry(0.32, 0.14, 0.075)), shieldViewMat, 0.06, -0.02, 0.265, 0, 0, 0, false);
    addMesh(leftArm, geo('mShieldStripe', () => new THREE.BoxGeometry(0.38, 0.10, 0.075)), armorMat, 0.06, -0.32, 0.265, 0, 0, 0, false);
  } else if (variant === 2) {
    // Standard-Bearer: Tiny red back-pennant (-Z)
    addMesh(group, geo('mPole', () => new THREE.CylinderGeometry(0.024, 0.024, 1.32, 6)), steelMat, 0, 1.32, -0.25);
    addMesh(group, geo('mPoleTip', () => new THREE.ConeGeometry(0.05, 0.14, 6)), goldMat, 0, 2.02, -0.25, 0, 0, 0, false);
    addMesh(group, geo('mPennant', () => new THREE.BoxGeometry(0.03, 0.34, 0.50)), armorMat, 0, 1.76, -0.50, 0, 0, 0);
    addMesh(group, geo('mPennantTrim', () => new THREE.BoxGeometry(0.035, 0.06, 0.52)), goldMat, 0, 1.91, -0.50, 0, 0, 0, false);
  }

  return {
    group,
    umbrellaMesh: null,
    animParts: { leftLeg, rightLeg, leftArm, rightArm }
  };
}

function buildUmbrellaTrooper() {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 2); // 0: Storm-Guard, 1: Gold-Trimmed Tactician
  const goldTrim = variant === 1;

  const coatMat = mat(goldTrim ? 0x5b21b6 : 0x7c3aed, { roughness: 0.45, metalness: 0.12 });
  const accentMat = mat(goldTrim ? 0xfacc15 : 0x2dd4bf, { roughness: 0.35, metalness: goldTrim ? 0.7 : 0.2 });
  const bootMat = mat(goldTrim ? 0x1e293b : 0xfacc15, { roughness: 0.3, metalness: 0.15 });
  const skinMat = mat(0xfde68a, { roughness: 0.7 });
  const darkMat = mat(0x111827, { roughness: 0.4 });

  // Legs + rain boots
  const legGeo = geo('uLeg', () => new THREE.CylinderGeometry(0.085, 0.080, 0.34, 8));
  const bootGeo = geo('uBoot', () => new THREE.BoxGeometry(0.14, 0.18, 0.22));
  const leftLeg = createBipedLimb(legGeo, darkMat, bootGeo, bootMat, 0, -0.37, 0.035);
  leftLeg.position.set(0.12, 0.46, 0);
  group.add(leftLeg);

  const rightLeg = createBipedLimb(legGeo, darkMat, bootGeo, bootMat, 0, -0.37, 0.035);
  rightLeg.position.set(-0.12, 0.46, 0);
  group.add(rightLeg);

  // Flared raincoat/poncho torso
  addMesh(group, geo('uPoncho', () => new THREE.ConeGeometry(0.42, 0.68, 12)), coatMat, 0, 0.74, 0);
  addMesh(group, geo('uShoulders', () => new THREE.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), coatMat, 0, 0.94, 0);
  addMesh(group, geo('uHemTrim', () => new THREE.CylinderGeometry(0.415, 0.43, 0.055, 12)), accentMat, 0, 0.42, 0, 0, 0, 0, false);
  addMesh(group, geo('uClasp', () => new THREE.BoxGeometry(0.10, 0.14, 0.05)), accentMat, 0, 0.92, 0.22, 0, 0, 0, false);

  if (goldTrim) {
    const epGeo = geo('uEpaulette', () => new THREE.BoxGeometry(0.16, 0.06, 0.20));
    addMesh(group, epGeo, accentMat, 0.28, 1.03, 0);
    addMesh(group, epGeo, accentMat, -0.28, 1.03, 0);
  }

  // Arms
  const armGeo = geo('uArm', () => new THREE.CylinderGeometry(0.072, 0.082, 0.34, 8));
  const gloveGeo = geo('uGlove', () => new THREE.SphereGeometry(0.07, 8, 8));
  const leftArm = createBipedLimb(armGeo, coatMat, gloveGeo, darkMat, 0, -0.36, 0);
  leftArm.position.set(0.32, 0.96, 0);
  group.add(leftArm);

  const rightArm = createBipedLimb(armGeo, coatMat, gloveGeo, darkMat, 0, -0.36, 0);
  rightArm.position.set(-0.32, 0.96, 0);
  rightArm.rotation.x = -0.55;
  group.add(rightArm);

  // Head + eyes (+Z) + wide-brimmed rain hat
  addMesh(group, geo('uHead', () => new THREE.SphereGeometry(0.21, 12, 10)), skinMat, 0, 1.24, 0);
  const eyeGeo = geo('civEye', () => new THREE.SphereGeometry(0.028, 6, 6));
  addMesh(group, eyeGeo, darkMat, 0.07, 1.24, 0.195, 0, 0, 0, false);
  addMesh(group, eyeGeo, darkMat, -0.07, 1.24, 0.195, 0, 0, 0, false);

  addMesh(group, geo('uHatBrim', () => new THREE.CylinderGeometry(0.23, 0.44, 0.08, 14)), coatMat, 0, 1.36, 0);
  addMesh(group, geo('uHatCrown', () => new THREE.CylinderGeometry(0.18, 0.22, 0.15, 12)), coatMat, 0, 1.46, 0);
  addMesh(group, geo('uHatBand', () => new THREE.CylinderGeometry(0.225, 0.232, 0.045, 12)), accentMat, 0, 1.40, 0, 0, 0, 0, false);

  // Reinforced storm umbrella (visible = true) aligned with right hand & centered slightly overhead
  const umbrellaMesh = createPopUpUmbrella(
    goldTrim ? 0x6d28d9 : 0x8b5cf6,
    goldTrim ? 0xfacc15 : 0x38bdf8,
    true,
    goldTrim
  );
  umbrellaMesh.position.set(-0.31, 1.66, 0.19);
  umbrellaMesh.visible = true;
  group.add(umbrellaMesh);

  return {
    group,
    umbrellaMesh,
    animParts: {
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      rightArmRestX: -0.55
    }
  };
}

function buildRodBot() {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 2); // 0: Classic Tesla Coil, 1: Twin-Antenna Capacitor

  const chassisMat = mat(0x94a3b8, { roughness: 0.35, metalness: 0.72 });
  const darkMetalMat = mat(0x334155, { roughness: 0.45, metalness: 0.7 });
  const copperMat = mat(0xd97706, { roughness: 0.28, metalness: 0.82 });
  const ceramicMat = mat(0x1e293b, { roughness: 0.5, metalness: 0.25 });
  const cyanGlowMat = mat(0x38bdf8, {
    roughness: 0.2,
    metalness: 0.3,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.0
  });
  const orbGlowMat = mat(0xfef08a, {
    roughness: 0.15,
    metalness: 0.3,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2
  });

  // Stout robo-legs
  const legGeo = geo('rbLeg', () => new THREE.CylinderGeometry(0.095, 0.085, 0.30, 8));
  const footGeo = geo('rbFoot', () => new THREE.BoxGeometry(0.18, 0.14, 0.28));
  const leftLeg = createBipedLimb(legGeo, darkMetalMat, footGeo, chassisMat, 0, -0.35, 0.03);
  leftLeg.position.set(0.16, 0.42, 0);
  group.add(leftLeg);

  const rightLeg = createBipedLimb(legGeo, darkMetalMat, footGeo, chassisMat, 0, -0.35, 0.03);
  rightLeg.position.set(-0.16, 0.42, 0);
  group.add(rightLeg);

  // Chunky metallic torso + glowing chest core + vents
  addMesh(group, geo('rbTorso', () => new THREE.BoxGeometry(0.60, 0.54, 0.44)), chassisMat, 0, 0.74, 0);
  addMesh(group, geo('rbChestArmor', () => new THREE.BoxGeometry(0.64, 0.24, 0.48)), darkMetalMat, 0, 0.88, 0);
  addMesh(group, geo('rbCoreBezel', () => new THREE.TorusGeometry(0.125, 0.028, 6, 12)), darkMetalMat, 0, 0.74, 0.225, 0, 0, 0, false);
  addMesh(group, geo('rbCoreGlow', () => new THREE.CylinderGeometry(0.105, 0.105, 0.04, 12)), cyanGlowMat, 0, 0.74, 0.225, Math.PI / 2, 0, 0, false);
  addMesh(group, geo('rbBackPack', () => new THREE.BoxGeometry(0.42, 0.40, 0.16)), darkMetalMat, 0, 0.76, -0.28);

  // Side vents
  const ventGeo = geo('rbVent', () => new THREE.BoxGeometry(0.04, 0.045, 0.24));
  for (let v = 0; v < 3; v++) {
    addMesh(group, ventGeo, darkMetalMat, 0.31, 0.62 + v * 0.08, 0, 0, 0, 0, false);
    addMesh(group, ventGeo, darkMetalMat, -0.31, 0.62 + v * 0.08, 0, 0, 0, 0, false);
  }

  // Articulated claw arms
  function makeClawArm(sideX) {
    const arm = new THREE.Group();
    arm.position.set(sideX, 0.94, 0);
    addMesh(arm, geo('rbShoulder', () => new THREE.SphereGeometry(0.105, 8, 8)), copperMat, 0, 0, 0);
    addMesh(arm, geo('rbArmBar', () => new THREE.CylinderGeometry(0.068, 0.078, 0.34, 8)), darkMetalMat, 0, -0.20, 0);
    const prongGeo = geo('rbClaw', () => new THREE.BoxGeometry(0.04, 0.13, 0.11));
    addMesh(arm, prongGeo, chassisMat, 0.05, -0.42, 0.03, 0.25, 0, 0, false);
    addMesh(arm, prongGeo, chassisMat, -0.05, -0.42, 0.03, 0.25, 0, 0, false);
    return arm;
  }
  const leftArm = makeClawArm(0.40);
  group.add(leftArm);
  const rightArm = makeClawArm(-0.40);
  group.add(rightArm);

  // Robot head + glowing cyan visor strip (+Z)
  if (variant === 0) {
    // Classic Tesla Coil: domed head
    addMesh(group, geo('rbHeadCyl', () => new THREE.CylinderGeometry(0.20, 0.24, 0.20, 10)), chassisMat, 0, 1.18, 0);
    addMesh(group, geo('rbHeadDome', () => new THREE.SphereGeometry(0.20, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)), chassisMat, 0, 1.28, 0);
    addMesh(group, geo('rbVisorWide', () => new THREE.BoxGeometry(0.32, 0.085, 0.10)), cyanGlowMat, 0, 1.21, 0.19, 0, 0, 0, false);
  } else {
    // Twin-Antenna Capacitor: boxy armored head
    addMesh(group, geo('rbHeadBox', () => new THREE.BoxGeometry(0.46, 0.28, 0.36)), chassisMat, 0, 1.22, 0);
    addMesh(group, geo('rbVisorBox', () => new THREE.BoxGeometry(0.38, 0.08, 0.06)), cyanGlowMat, 0, 1.23, 0.18, 0, 0, 0, false);
  }

  // Prominent copper/gold lightning-rod spire with insulator rings
  addMesh(group, geo('rbSpire', () => new THREE.CylinderGeometry(0.04, 0.072, 0.66, 8)), copperMat, 0, 1.72, 0);
  const ringGeo = geo('rbInsulator', () => new THREE.TorusGeometry(0.11, 0.03, 6, 12));
  addMesh(group, ringGeo, ceramicMat, 0, 1.54, 0, Math.PI / 2, 0, 0, false);
  addMesh(group, ringGeo, ceramicMat, 0, 1.68, 0, Math.PI / 2, 0, 0, false);
  addMesh(group, ringGeo, ceramicMat, 0, 1.82, 0, Math.PI / 2, 0, 0, false);

  // Glowing tip orb (animParts.rodOrb)
  const rodOrb = new THREE.Group();
  rodOrb.position.set(0, 2.12, 0);
  addMesh(rodOrb, geo('rbOrbCore', () => new THREE.OctahedronGeometry(0.135, 0)), orbGlowMat, 0, 0, 0, 0, 0, 0, false);
  addMesh(rodOrb, geo('rbOrbRing', () => new THREE.TorusGeometry(0.185, 0.02, 6, 12)), cyanGlowMat, 0, 0, 0, Math.PI / 3, 0, 0, false);
  group.add(rodOrb);

  if (variant === 1) {
    // Twin shoulder capacitor antennae
    const antGeo = geo('rbSideAnt', () => new THREE.CylinderGeometry(0.025, 0.04, 0.42, 6));
    const tipGeo = geo('rbSideTip', () => new THREE.SphereGeometry(0.06, 8, 8));
    for (const sx of [1, -1]) {
      const antGroup = new THREE.Group();
      antGroup.position.set(sx * 0.30, 1.04, -0.06);
      antGroup.rotation.z = -sx * 0.30;
      addMesh(antGroup, antGeo, copperMat, 0, 0.20, 0);
      addMesh(antGroup, ringGeo, ceramicMat, 0, 0.16, 0, Math.PI / 2, 0, 0, false);
      addMesh(antGroup, tipGeo, cyanGlowMat, 0, 0.43, 0, 0, 0, 0, false);
      group.add(antGroup);
    }
  }

  return {
    group,
    umbrellaMesh: null,
    animParts: { leftLeg, rightLeg, leftArm, rightArm, rodOrb }
  };
}

function createWheel(radius, width, tireMat, rimMat) {
  const wGroup = new THREE.Group();
  addMesh(wGroup, geo(`wTire_${radius}_${width}`, () => new THREE.CylinderGeometry(radius, radius, width, 12)), tireMat, 0, 0, 0, 0, 0, Math.PI / 2);
  addMesh(wGroup, geo(`wRim_${radius}_${width}`, () => new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10)), rimMat, 0, 0, 0, 0, 0, Math.PI / 2, false);
  addMesh(wGroup, geo(`wSpoke_${radius}_${width}`, () => new THREE.BoxGeometry(width + 0.03, radius * 0.18, radius * 0.9)), tireMat, 0, 0, 0, 0, 0, 0, false);
  addMesh(wGroup, geo(`wSpoke_${radius}_${width}`), tireMat, 0, 0, 0, Math.PI / 2, 0, 0, false);
  return wGroup;
}

function buildBuggy() {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 3); // 0: Amber Hazard, 1: Crimson Rally, 2: Storm Teal

  const palette = [
    { body: 0xf59e0b, trim: 0x1e293b, cage: 0xfacc15, stripe: 0x1e293b },
    { body: 0xef4444, trim: 0x111827, cage: 0x334155, stripe: 0xf8fafc },
    { body: 0x06b6d4, trim: 0x1e293b, cage: 0xf97316, stripe: 0xf97316 }
  ][variant];

  const bodyMat = mat(palette.body, { roughness: 0.38, metalness: 0.35 });
  const trimMat = mat(palette.trim, { roughness: 0.5, metalness: 0.45 });
  const cageMat = mat(palette.cage, { roughness: 0.4, metalness: 0.6 });
  const stripeMat = mat(palette.stripe, { roughness: 0.4 });
  const tireMat = mat(0x111827, { roughness: 0.85, metalness: 0.05 });
  const rimMat = mat(0xcbd5e1, { roughness: 0.3, metalness: 0.8 });
  const headlightMat = mat(0xfef08a, { roughness: 0.2, emissive: 0xfacc15, emissiveIntensity: 1.1 });
  const taillightMat = mat(0xef4444, { roughness: 0.25, emissive: 0xdc2626, emissiveIntensity: 0.9 });

  // +Z IS FORWARD!
  // Lower chassis tub
  addMesh(group, geo('bugTub', () => new THREE.BoxGeometry(1.04, 0.32, 2.04)), trimMat, 0, 0.34, 0);
  addMesh(group, geo('bugSideBody', () => new THREE.BoxGeometry(1.08, 0.24, 1.24)), bodyMat, 0, 0.46, -0.26);

  // Wedge hood sloping forward toward +Z
  addMesh(group, geo('bugHood', () => new THREE.BoxGeometry(0.96, 0.22, 0.88)), bodyMat, 0, 0.49, 0.56, 0.24, 0, 0);
  addMesh(group, geo('bugStripe', () => new THREE.BoxGeometry(0.28, 0.23, 0.86)), stripeMat, 0, 0.50, 0.56, 0.24, 0, 0, false);

  // Front bullbar bumper (+Z)
  addMesh(group, geo('bugBumper', () => new THREE.BoxGeometry(1.12, 0.14, 0.14)), trimMat, 0, 0.30, 1.06);
  addMesh(group, geo('bugGrill', () => new THREE.BoxGeometry(0.54, 0.16, 0.06)), trimMat, 0, 0.42, 1.02, 0, 0, 0, false);

  // Headlights (+Z) & Taillights (-Z)
  const hlGeo = geo('bugHL', () => new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8));
  addMesh(group, hlGeo, headlightMat, 0.34, 0.42, 1.02, Math.PI / 2, 0, 0, false);
  addMesh(group, hlGeo, headlightMat, -0.34, 0.42, 1.02, Math.PI / 2, 0, 0, false);

  const tlGeo = geo('bugTL', () => new THREE.BoxGeometry(0.22, 0.085, 0.06));
  addMesh(group, tlGeo, taillightMat, 0.34, 0.50, -1.03, 0, 0, 0, false);
  addMesh(group, tlGeo, taillightMat, -0.34, 0.50, -1.03, 0, 0, 0, false);

  // 4 Fenders
  const fenderGeo = geo('bugFender', () => new THREE.BoxGeometry(0.28, 0.08, 0.54));
  addMesh(group, fenderGeo, bodyMat, 0.62, 0.65, 0.72);
  addMesh(group, fenderGeo, bodyMat, -0.62, 0.65, 0.72);
  addMesh(group, fenderGeo, bodyMat, 0.62, 0.65, -0.72);
  addMesh(group, fenderGeo, bodyMat, -0.62, 0.65, -0.72);

  // 4 Chunky rotating wheels
  const wheels = [];
  const wheelCoords = [
    [0.64, 0.32, 0.72],
    [-0.64, 0.32, 0.72],
    [0.64, 0.32, -0.72],
    [-0.64, 0.32, -0.72]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const w = createWheel(0.32, 0.24, tireMat, rimMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  }

  // Tubular roll-cage
  const pillarFrontGeo = geo('bugPillarF', () => new THREE.CylinderGeometry(0.032, 0.032, 0.64, 6));
  const pillarBackGeo = geo('bugPillarB', () => new THREE.CylinderGeometry(0.032, 0.032, 0.68, 6));
  const roofSideGeo = geo('bugRoofSide', () => new THREE.CylinderGeometry(0.032, 0.032, 0.58, 6));
  const roofCrossGeo = geo('bugRoofCross', () => new THREE.CylinderGeometry(0.032, 0.032, 0.88, 6));
  for (const sx of [1, -1]) {
    addMesh(group, pillarFrontGeo, cageMat, sx * 0.44, 0.82, 0.24, -0.42, 0, 0, false);
    addMesh(group, pillarBackGeo, cageMat, sx * 0.44, 0.82, -0.46, 0.52, 0, 0, false);
    addMesh(group, roofSideGeo, cageMat, sx * 0.44, 1.07, -0.08, Math.PI / 2, 0, 0, false);
  }
  addMesh(group, roofCrossGeo, cageMat, 0, 1.07, 0.12, 0, 0, Math.PI / 2, false);
  addMesh(group, roofCrossGeo, cageMat, 0, 1.07, -0.28, 0, 0, Math.PI / 2, false);

  // Visible helmeted driver inside roll-cage
  const driverSuitMat = mat(0xf8fafc, { roughness: 0.6 });
  const visorMat = mat(0x0f172a, { roughness: 0.15, metalness: 0.8 });
  addMesh(group, geo('bugDriverTorso', () => new THREE.BoxGeometry(0.34, 0.30, 0.24)), driverSuitMat, 0, 0.64, -0.06);
  addMesh(group, geo('bugDriverHead', () => new THREE.SphereGeometry(0.17, 10, 8)), bodyMat, 0, 0.89, -0.04);
  addMesh(group, geo('bugDriverVisor', () => new THREE.BoxGeometry(0.24, 0.085, 0.10)), visorMat, 0, 0.90, 0.09, 0, 0, 0, false);
  addMesh(group, geo('bugSteer', () => new THREE.TorusGeometry(0.11, 0.02, 6, 10)), trimMat, 0, 0.70, 0.18, -0.45, 0, 0, false);

  // Rear spoiler & twin exhausts (-Z)
  const strutGeo = geo('bugWingStrut', () => new THREE.BoxGeometry(0.05, 0.24, 0.14));
  addMesh(group, strutGeo, trimMat, 0.34, 0.72, -0.88, 0, 0, 0, false);
  addMesh(group, strutGeo, trimMat, -0.34, 0.72, -0.88, 0, 0, 0, false);
  addMesh(group, geo('bugWing', () => new THREE.BoxGeometry(1.16, 0.055, 0.26)), bodyMat, 0, 0.86, -0.92, -0.15, 0, 0);

  const exGeo = geo('bugExhaust', () => new THREE.CylinderGeometry(0.045, 0.052, 0.30, 8));
  addMesh(group, exGeo, rimMat, 0.22, 0.34, -1.08, Math.PI / 2 - 0.25, 0, 0, false);
  addMesh(group, exGeo, rimMat, -0.22, 0.34, -1.08, Math.PI / 2 - 0.25, 0, 0, false);

  return {
    group,
    umbrellaMesh: null,
    animParts: { wheels }
  };
}

function buildDozer() {
  const group = new THREE.Group();
  const variant = Math.floor(Math.random() * 2); // 0: Hazard Siege Dozer, 1: Iron Ram Dozer
  const isRam = variant === 1;

  const hullMat = mat(isRam ? 0x475569 : 0xeab308, { roughness: 0.45, metalness: isRam ? 0.55 : 0.35 });
  const darkArmorMat = mat(0x1e293b, { roughness: 0.55, metalness: 0.5 });
  const accentMat = mat(isRam ? 0xdc2626 : 0xfacc15, { roughness: 0.4, metalness: 0.35 });
  const yellowMat = mat(0xfacc15, { roughness: 0.45, metalness: 0.25 });
  const blackMat = mat(0x111827, { roughness: 0.65 });
  const steelMat = mat(0x94a3b8, { roughness: 0.32, metalness: 0.8 });
  const viewportMat = mat(isRam ? 0xf97316 : 0x38bdf8, {
    roughness: 0.15,
    emissive: isRam ? 0xea580c : 0x0284c7,
    emissiveIntensity: 0.9
  });
  const beaconMat = mat(0xfbbf24, {
    roughness: 0.15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.3
  });

  // +Z IS FORWARD!
  // Left & Right Armored Tread Pods
  const treadPodGeo = geo('dzTread', () => new THREE.BoxGeometry(0.38, 0.46, 1.72));
  const skirtGeo = geo('dzSkirt', () => new THREE.BoxGeometry(0.42, 0.22, 1.58));
  addMesh(group, treadPodGeo, blackMat, 0.66, 0.25, -0.10);
  addMesh(group, treadPodGeo, blackMat, -0.66, 0.25, -0.10);
  addMesh(group, skirtGeo, darkArmorMat, 0.66, 0.38, -0.10);
  addMesh(group, skirtGeo, darkArmorMat, -0.66, 0.38, -0.10);

  // Rotating bogie/sprocket wheels inside tread pods
  const wheels = [];
  for (const sx of [1, -1]) {
    for (const wz of [0.68, -0.84]) {
      const sprocket = createWheel(0.22, 0.40, blackMat, steelMat);
      sprocket.position.set(sx * 0.66, 0.24, wz);
      group.add(sprocket);
      wheels.push(sprocket);
    }
  }

  // Heavy Main Hull + Armored Cab + Glowing Viewport (+Z)
  addMesh(group, geo('dzHull', () => new THREE.BoxGeometry(1.06, 0.50, 1.62)), hullMat, 0, 0.44, -0.12);
  addMesh(group, geo('dzEngineHood', () => new THREE.BoxGeometry(0.92, 0.34, 0.54)), darkArmorMat, 0, 0.68, 0.36);
  addMesh(group, geo('dzCab', () => new THREE.BoxGeometry(0.98, 0.48, 0.90)), hullMat, 0, 0.92, -0.16);
  addMesh(group, geo('dzCabRoof', () => new THREE.BoxGeometry(1.04, 0.08, 0.96)), darkArmorMat, 0, 1.18, -0.16);
  addMesh(group, geo('dzViewportFrame', () => new THREE.BoxGeometry(0.76, 0.20, 0.08)), darkArmorMat, 0, 0.96, 0.29, 0, 0, 0, false);
  addMesh(group, geo('dzViewportGlow', () => new THREE.BoxGeometry(0.66, 0.12, 0.05)), viewportMat, 0, 0.96, 0.32, 0, 0, 0, false);

  // Twin Smokestack Exhausts (-Z)
  const stackGeo = geo('dzStack', () => new THREE.CylinderGeometry(0.062, 0.072, 0.68, 8));
  const stackCapGeo = geo('dzStackCap', () => new THREE.CylinderGeometry(0.085, 0.065, 0.07, 8));
  for (const sx of [1, -1]) {
    addMesh(group, stackGeo, darkArmorMat, sx * 0.38, 0.98, -0.78);
    addMesh(group, stackCapGeo, steelMat, sx * 0.38, 1.33, -0.78, 0, 0, 0, false);
  }

  // Angled Yellow/Black Hazard-Striped Front Plow Blade (+Z) with Hydraulic Arms
  const pushArmGeo = geo('dzPushArm', () => new THREE.BoxGeometry(0.14, 0.16, 0.62));
  const pistonGeo = geo('dzPiston', () => new THREE.CylinderGeometry(0.05, 0.05, 0.54, 8));
  for (const sx of [1, -1]) {
    addMesh(group, pushArmGeo, darkArmorMat, sx * 0.52, 0.24, 0.78);
    addMesh(group, pistonGeo, steelMat, sx * 0.52, 0.44, 0.80, Math.PI / 2 - 0.35, 0, 0, false);
  }

  const plowGroup = new THREE.Group();
  plowGroup.position.set(0, 0.33, 1.10);
  plowGroup.rotation.x = -0.16;
  addMesh(plowGroup, geo('dzBladeBase', () => new THREE.BoxGeometry(1.76, 0.60, 0.14)), darkArmorMat, 0, 0, 0);

  // 5 bold Yellow/Black hazard stripes across the front face (+Z)
  const stripeGeo = geo('dzHazardStripe', () => new THREE.BoxGeometry(0.28, 0.56, 0.04));
  for (let i = -2; i <= 2; i++) {
    const sMat = Math.abs(i) % 2 === 0 ? yellowMat : blackMat;
    addMesh(plowGroup, stripeGeo, sMat, i * 0.33, 0, 0.08, 0, 0, 0, false);
  }

  // Angled side wings on plow
  const wingGeo = geo('dzPlowWing', () => new THREE.BoxGeometry(0.28, 0.60, 0.14));
  addMesh(plowGroup, wingGeo, accentMat, 0.95, 0, 0.06, 0, -0.45, 0);
  addMesh(plowGroup, wingGeo, accentMat, -0.95, 0, 0.06, 0, 0.45, 0);

  if (isRam) {
    // Iron Ram Dozer: spiky ramming teeth along blade + protective cab roll-bars
    const spikeGeo = geo('dzSpike', () => new THREE.ConeGeometry(0.065, 0.22, 6));
    for (let i = -2; i <= 2; i++) {
      addMesh(plowGroup, spikeGeo, steelMat, i * 0.34, -0.20, 0.18, Math.PI / 2, 0, 0, false);
    }
    addMesh(group, geo('dzRamBar', () => new THREE.BoxGeometry(1.06, 0.08, 0.08)), accentMat, 0, 0.72, 0.65, 0, 0, 0, false);
    const barGeo = geo('dzCageBar', () => new THREE.CylinderGeometry(0.03, 0.03, 0.54, 6));
    addMesh(group, barGeo, accentMat, 0.52, 0.94, 0.28, 0, 0, 0, false);
    addMesh(group, barGeo, accentMat, -0.52, 0.94, 0.28, 0, 0, 0, false);
  }
  group.add(plowGroup);

  // Pulsing/rotating amber roof beacon (animParts.beacon)
  addMesh(group, geo('dzBeaconBase', () => new THREE.CylinderGeometry(0.14, 0.16, 0.06, 10)), darkArmorMat, 0, 1.24, -0.10, 0, 0, 0, false);
  const beacon = new THREE.Group();
  beacon.position.set(0, 1.34, -0.10);
  addMesh(beacon, geo('dzBeaconCore', () => new THREE.CylinderGeometry(0.10, 0.115, 0.16, 8)), beaconMat, 0, 0, 0, 0, 0, 0, false);
  addMesh(beacon, geo('dzBeaconCap', () => new THREE.BoxGeometry(0.24, 0.04, 0.06)), darkArmorMat, 0, 0.09, 0, 0, 0, 0, false);
  group.add(beacon);

  return {
    group,
    umbrellaMesh: null,
    animParts: { wheels, beacon }
  };
}

/**
 * Build a stylized, forward-facing (+Z) actor model.
 * @param {'civilian'|'marcher'|'umbrella'|'rodbot'|'buggy'|'dozer'} type
 * @param {number} [scale=1]
 * @param {number|null} [customColor=null]
 * @returns {{ group: THREE.Group, umbrellaMesh: THREE.Object3D|null, animParts: Object }}
 */
export function buildActorModel(type, scale = 1, customColor = null) {
  let result;
  if (type === 'civilian') {
    result = buildCivilian(customColor);
  } else if (type === 'marcher') {
    result = buildMarcher();
  } else if (type === 'umbrella') {
    result = buildUmbrellaTrooper();
  } else if (type === 'rodbot') {
    result = buildRodBot();
  } else if (type === 'buggy') {
    result = buildBuggy();
  } else if (type === 'dozer') {
    result = buildDozer();
  } else {
    result = buildCivilian(customColor);
  }

  if (scale !== 1) {
    result.group.scale.setScalar(scale);
  }

  return result;
}
