import * as THREE from '../vendor/three.module.min.js';
import { ITEMS } from './data.js';

function makeTileGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const cells = 16;
  const cellPx = canvas.width / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const shade = ((x + y) % 2 === 0) ? '#4f7d32' : '#4a762e';
      ctx.fillStyle = shade;
      ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
      // Subtle tile seam
      ctx.strokeStyle = 'rgba(22, 40, 14, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x * cellPx + 0.5, y * cellPx + 0.5, cellPx - 1, cellPx - 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 4;
  return tex;
}

function makeCobbleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6f6a60';
  ctx.fillRect(0, 0, 256, 256);

  const colors = ['#7d776d', '#686259', '#8a8378', '#5e5850'];
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      ctx.fillStyle = colors[(row * 5 + col * 3 + 16) % colors.length];
      ctx.beginPath();
      ctx.roundRect(col * 32 + offset + 2, row * 32 + 2, 28, 28, 5);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCharacterMesh({
  skinColor = 0xe8be94,
  shirtColor = 0x3b66a8,
  pantsColor = 0x4b3b2b,
  hairColor = 0x4b2f17,
  scale = 1,
  isGoblin = false
}) {
  const root = new THREE.Group();
  const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.85, flatShading: true });
  const matShirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8, flatShading: true });
  const matPants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.9, flatShading: true });
  const matHair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85, flatShading: true });
  const matBoot = new THREE.MeshStandardMaterial({ color: 0x2b1e14, roughness: 0.9, flatShading: true });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), matShirt);
  torso.position.y = 1.06;
  torso.castShadow = true;
  root.add(torso);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), matSkin);
  head.castShadow = true;
  headGroup.add(head);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: isGoblin ? 0xffe44d : 0x161616 });
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  leftEye.position.set(-0.1, 0.04, 0.22);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.1;
  headGroup.add(leftEye, rightEye);

  if (isGoblin) {
    // Pointy Goblin ears & nose
    const earGeo = new THREE.ConeGeometry(0.08, 0.26, 4);
    const earL = new THREE.Mesh(earGeo, matSkin);
    earL.rotation.z = Math.PI * 0.45;
    earL.position.set(-0.3, 0.04, 0);
    const earR = new THREE.Mesh(earGeo, matSkin);
    earR.rotation.z = -Math.PI * 0.45;
    earR.position.set(0.3, 0.04, 0);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), matSkin);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.04, 0.27);
    headGroup.add(earL, earR, nose);
  } else {
    // Hair cap
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.16, 0.47), matHair);
    hair.position.set(0, 0.18, -0.01);
    headGroup.add(hair);
  }
  root.add(headGroup);

  // Arms (pivoted at shoulder)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.42, 1.36, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.22), matShirt);
  leftArm.position.y = -0.26;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), matSkin);
  leftHand.position.y = -0.58;
  leftArmPivot.add(leftArm, leftHand);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.42, 1.36, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.22), matShirt);
  rightArm.position.y = -0.26;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), matSkin);
  rightHand.position.y = -0.58;
  rightArmPivot.add(rightArm, rightHand);
  root.add(rightArmPivot);

  const weaponSlot = new THREE.Group();
  weaponSlot.position.set(0, -0.56, 0.08);
  rightArmPivot.add(weaponSlot);

  const shieldSlot = new THREE.Group();
  shieldSlot.position.set(-0.1, -0.45, 0.14);
  leftArmPivot.add(shieldSlot);

  // Legs (pivoted at hip)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.16, 0.7, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.26), matPants);
  leftLeg.position.y = -0.28;
  leftLeg.castShadow = true;
  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.32), matBoot);
  leftBoot.position.set(0, -0.62, 0.03);
  leftLegPivot.add(leftLeg, leftBoot);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.16, 0.7, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.26), matPants);
  rightLeg.position.y = -0.28;
  rightLeg.castShadow = true;
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.32), matBoot);
  rightBoot.position.set(0, -0.62, 0.03);
  rightLegPivot.add(rightLeg, rightBoot);
  root.add(rightLegPivot);

  root.scale.setScalar(scale);

  return {
    root,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponSlot,
    shieldSlot
  };
}

function buildWeaponMesh(itemDef) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: itemDef.color || 0xc4ccd4,
    metalness: 0.45,
    roughness: 0.35,
    flatShading: true
  });
  const hiltMat = new THREE.MeshStandardMaterial({ color: 0x4d3218, roughness: 0.8 });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), hiltMat);
  grip.rotation.x = Math.PI / 2;
  g.add(grip);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.08), hiltMat);
  guard.position.z = 0.14;
  g.add(guard);

  const bladeLen = itemDef.scimitar ? 0.92 : 0.78;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, bladeLen), metal);
  blade.position.set(0, itemDef.scimitar ? 0.04 : 0, 0.18 + bladeLen / 2);
  if (itemDef.scimitar) blade.rotation.x = -0.1;
  blade.castShadow = true;
  g.add(blade);
  return g;
}

function buildShieldMesh(itemDef) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: itemDef.color || 0x8a5a2b,
    roughness: 0.65,
    metalness: itemDef.id === 'iron_shield' ? 0.45 : 0.05,
    flatShading: true
  });
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.44), mat);
  shield.castShadow = true;
  g.add(shield);
  return g;
}

export class GameWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8bbad9);
    this.scene.fog = new THREE.Fog(0x8bbad9, 36, 78);

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 160);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.interactables = [];
    this.pickableMeshes = [];
    this.obstacles = [];
    this.trees = [];
    this.rocks = [];
    this.goblins = [];
    this.groundDrops = [];
    this.fireFlames = [];
    this.fishingRings = [];
    this.particles = [];
    this.groundWalkMesh = null;

    this._setupLights();
    this._buildTerrain();
    this._buildCastleGatehouse();
    this._buildMarketStall();
    this._buildCampfire();
    this._buildGoblinRuins();
    this._populateTrees();
    this._populateRocks();
    this._populateFishingSpots();
    this._populateNPCs();
    this._populateGoblins();
    this._buildPlayer();
    this._buildClickMarker();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xdfeeff, 0x45592b, 0.78);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.15);
    sun.position.set(22, 34, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 90;
    const d = 32;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
  }

  _registerObstacle(x, z, radius) {
    this.obstacles.push({ x, z, radius });
  }

  _registerInteractable(meshGroup, meta) {
    meshGroup.userData.interactable = meta;
    meshGroup.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactable = meta;
      }
    });
    this.interactables.push(meta);
    this.pickableMeshes.push(meshGroup);
  }

  _buildTerrain() {
    // Grass Ground
    const groundGeo = new THREE.PlaneGeometry(64, 64);
    const groundMat = new THREE.MeshStandardMaterial({
      map: makeTileGroundTexture(),
      roughness: 0.95
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isGround = true;
    this.scene.add(ground);
    this.groundWalkMesh = ground;

    // Cobblestone Crossroads & Castle Courtyard
    const cobbleTex = makeCobbleTexture();
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.92 });

    const addPath = (x, z, w, d) => {
      const tex = cobbleTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, w / 4), Math.max(1, d / 4));
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mat);
      m.position.set(x, 0.02, z);
      m.receiveShadow = true;
      m.userData.isGround = true;
      this.scene.add(m);
    };

    // Courtyard in front of gatehouse & paths
    addPath(-11, -7, 10, 9);
    addPath(-2, -3, 18, 3.2);
    addPath(2, 5, 3.2, 16);
    addPath(9.5, -1.5, 13, 2.8);

    // Sandy riverbank (east side x = 16.5..19.5)
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xc9b47b, roughness: 0.95 });
    const sand = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 64), sandMat);
    sand.position.set(17.5, 0.01, 0);
    sand.receiveShadow = true;
    sand.userData.isGround = true;
    this.scene.add(sand);

    // River Water (x = 18.5 .. 32)
    const waterGeo = new THREE.PlaneGeometry(16, 64, 16, 32);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x287ab8,
      roughness: 0.22,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(26, 0.05, 0);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Wooden Fishing Dock jutting over water at z = 1.5
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x734b26, roughness: 0.9, flatShading: true });
    const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.8), woodMat);
    dockDeck.position.set(17.2, 0.24, 1.5);
    dockDeck.castShadow = true;
    dockDeck.receiveShadow = true;
    dockDeck.userData.isGround = true;
    this.scene.add(dockDeck);

    // Dock pilings
    [[-2, -1.1], [-2, 1.1], [2.2, -1.1], [2.2, 1.1]].forEach(([dx, dz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 6), woodMat);
      post.position.set(17.2 + dx, 0.25, 1.5 + dz);
      post.castShadow = true;
      this.scene.add(post);
    });
  }

  _buildCastleGatehouse() {
    const g = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8b867e, roughness: 0.9, flatShading: true });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x615d57, roughness: 0.95, flatShading: true });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x523118, roughness: 0.85, flatShading: true });

    // Main wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 4.2, 5.5), stoneMat);
    wall.position.set(-18.5, 2.1, -11);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    // Twin Flanking Towers
    const buildTower = (tx, tz) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 6.2, 8), stoneMat);
      tower.position.set(tx, 3.1, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      g.add(tower);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.8, 8), darkStoneMat);
      cap.position.set(tx, 7.1, tz);
      cap.castShadow = true;
      g.add(cap);
    };

    buildTower(-15.8, -13.6);
    buildTower(-15.8, -8.4);

    // Arched Wooden Gate
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 2.2), doorMat);
    gate.position.set(-15.4, 1.3, -11);
    g.add(gate);

    // Gatehouse Warm Torches
    const torchLight = new THREE.PointLight(0xff9238, 1.2, 11);
    torchLight.position.set(-14.6, 2.8, -11);
    g.add(torchLight);

    [-12.6, -9.4].forEach((tz) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.6, 5), doorMat);
      stick.position.set(-15.2, 2.3, tz);
      stick.rotation.z = -0.35;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.34, 5),
        new THREE.MeshBasicMaterial({ color: 0xffa726 })
      );
      flame.position.set(-15.05, 2.65, tz);
      g.add(stick, flame);
      this.fireFlames.push({ mesh: flame, baseScale: 1, phase: tz });
    });

    this.scene.add(g);
    this._registerObstacle(-18.2, -11, 4.3);
    this._registerObstacle(-15.8, -13.6, 1.8);
    this._registerObstacle(-15.8, -8.4, 1.8);
  }

  _buildMarketStall() {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x704824, roughness: 0.9, flatShading: true });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb02e26, roughness: 0.8, flatShading: true });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.85, flatShading: true });

    // Counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.3), woodMat);
    counter.position.set(-6.5, 0.5, 8.2);
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    // Posts
    [[-8, 7.6], [-5, 7.6], [-8, 8.8], [-5, 8.8]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), woodMat);
      post.position.set(px, 1.3, pz);
      post.castShadow = true;
      g.add(post);
    });

    // Striped Awning
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.12, 1.8),
        i % 2 === 0 ? redMat : creamMat
      );
      stripe.position.set(-7.82 + i * 0.88, 2.65, 8.2);
      stripe.rotation.x = 0.2;
      stripe.castShadow = true;
      g.add(stripe);
    }

    // Crates & Barrels
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), woodMat);
    crate.position.set(-9.0, 0.425, 8.1);
    crate.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.95, 8), woodMat);
    barrel.position.set(-4.2, 0.475, 8.2);
    barrel.castShadow = true;
    g.add(crate, barrel);

    this.scene.add(g);
    this._registerObstacle(-6.5, 8.2, 2.1);
    this._registerObstacle(-9.0, 8.1, 0.7);
    this._registerObstacle(-4.2, 8.2, 0.6);
  }

  _buildCampfire() {
    const cx = 1.5;
    const cz = 3.5;
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x73706a, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      rock.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
      rock.castShadow = true;
      group.add(rock);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x4d2f17, roughness: 0.95, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.1, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i * Math.PI) / 3;
      log.position.y = 0.14;
      group.add(log);
    }

    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.95, 6),
      new THREE.MeshBasicMaterial({ color: 0xff6e1a })
    );
    flameOuter.position.y = 0.56;
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.65, 5),
      new THREE.MeshBasicMaterial({ color: 0xffdf40 })
    );
    flameInner.position.y = 0.45;

    const fireLight = new THREE.PointLight(0xff8424, 1.5, 10);
    fireLight.position.y = 1.1;
    group.add(flameOuter, flameInner, fireLight);

    this.fireFlames.push({ mesh: flameOuter, baseScale: 1, phase: 0.3, light: fireLight });
    this.fireFlames.push({ mesh: flameInner, baseScale: 1, phase: 1.9 });

    this.scene.add(group);
    this._registerObstacle(cx, cz, 0.9);
    this._registerInteractable(group, {
      id: 'campfire_main',
      kind: 'fire',
      name: 'Campfire',
      action: 'Cook-at',
      examine: 'A crackling fire, ideal for cooking raw fish.',
      x: cx,
      z: cz,
      interactRange: 2.0,
      mesh: group
    });
  }

  _buildGoblinRuins() {
    const g = new THREE.Group();
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x69655c, roughness: 0.95, flatShading: true });
    const pillars = [
      { x: 5.5, z: 12.5, h: 2.4 },
      { x: 12.2, z: 12.8, h: 1.7 },
      { x: 6.2, z: 20.5, h: 2.0 },
      { x: 12.8, z: 19.6, h: 2.7 }
    ];
    pillars.forEach((p) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, p.h, 0.95), ruinMat);
      col.position.set(p.x, p.h / 2, p.z);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
      this._registerObstacle(p.x, p.z, 0.75);
    });

    // Broken low wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.7), ruinMat);
    wall.position.set(9.2, 0.55, 11.4);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
    this._registerObstacle(9.2, 11.4, 1.6);

    this.scene.add(g);
  }

  _populateTrees() {
    const treePositions = [
      { x: -16, z: 4, oak: false },
      { x: -14, z: 11, oak: true },
      { x: -19, z: 15, oak: false },
      { x: -11, z: 17, oak: true },
      { x: -5, z: 19, oak: false },
      { x: -18, z: -2, oak: false },
      { x: -7, z: -15, oak: false },
      { x: -2, z: -18, oak: true },
      { x: 2, z: -12, oak: false },
      { x: 12, z: -19, oak: true }
    ];

    treePositions.forEach((pos, idx) => {
      const group = new THREE.Group();
      group.position.set(pos.x, 0, pos.z);

      const trunkMat = new THREE.MeshStandardMaterial({
        color: pos.oak ? 0x57371b : 0x6f4724,
        roughness: 0.92,
        flatShading: true
      });
      const leafMat = new THREE.MeshStandardMaterial({
        color: pos.oak ? 0x265c20 : 0x357a2a,
        roughness: 0.85,
        flatShading: true
      });

      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.55, 7), trunkMat);
      stump.position.y = 0.275;
      stump.castShadow = true;
      stump.receiveShadow = true;
      group.add(stump);

      const canopyGroup = new THREE.Group();
      const trunkTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, pos.oak ? 1.8 : 1.5, 7), trunkMat);
      trunkTop.position.y = pos.oak ? 1.4 : 1.25;
      trunkTop.castShadow = true;
      canopyGroup.add(trunkTop);

      if (pos.oak) {
        const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), leafMat);
        crown1.position.y = 2.9;
        crown1.castShadow = true;
        const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), leafMat);
        crown2.position.set(0.65, 2.5, 0.45);
        crown2.castShadow = true;
        canopyGroup.add(crown1, crown2);
      } else {
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.9, 7), leafMat);
        c1.position.y = 2.4;
        c1.castShadow = true;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.5, 7), leafMat);
        c2.position.y = 3.4;
        c2.castShadow = true;
        canopyGroup.add(c1, c2);
      }

      group.add(canopyGroup);
      this.scene.add(group);
      this._registerObstacle(pos.x, pos.z, 0.65);

      const meta = {
        id: `tree_${idx}`,
        kind: 'tree',
        treeType: pos.oak ? 'oak' : 'normal',
        name: pos.oak ? 'Oak tree' : 'Tree',
        action: 'Chop down',
        reqLevel: pos.oak ? 3 : 1,
        xp: pos.oak ? 45 : 25,
        rewardItem: pos.oak ? 'oak_logs' : 'logs',
        examine: pos.oak ? 'A sturdy, ancient oak tree.' : 'One of Lumbridge Vale\'s many trees.',
        x: pos.x,
        z: pos.z,
        interactRange: 2.0,
        depleted: false,
        respawnTimer: 0,
        canopyGroup,
        mesh: group
      };
      this.trees.push(meta);
      this._registerInteractable(group, meta);
    });
  }

  _populateRocks() {
    const rockDefs = [
      { x: 6.5, z: -10.5, type: 'copper' },
      { x: 9.2, z: -12.0, type: 'copper' },
      { x: 12.0, z: -10.2, type: 'copper' },
      { x: 8.2, z: -15.4, type: 'iron' },
      { x: 11.4, z: -15.2, type: 'iron' }
    ];

    rockDefs.forEach((def, idx) => {
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);

      const baseMat = new THREE.MeshStandardMaterial({
        color: def.type === 'iron' ? 0x524c4a : 0x736c66,
        roughness: 0.92,
        flatShading: true
      });
      const veinMat = new THREE.MeshStandardMaterial({
        color: def.type === 'iron' ? 0x9b482e : 0xdc7732,
        roughness: 0.5,
        metalness: 0.25,
        flatShading: true
      });

      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), baseMat);
      boulder.scale.set(1.15, 0.85, 1.05);
      boulder.position.y = 0.55;
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      group.add(boulder);

      const veinsGroup = new THREE.Group();
      [[0.38, 0.72, 0.45], [-0.45, 0.6, 0.28], [0.1, 0.95, -0.3]].forEach(([vx, vy, vz]) => {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), veinMat);
        gem.position.set(vx, vy, vz);
        gem.rotation.set(vx, vy, vz);
        veinsGroup.add(gem);
      });
      group.add(veinsGroup);

      this.scene.add(group);
      this._registerObstacle(def.x, def.z, 0.9);

      const meta = {
        id: `rock_${idx}`,
        kind: 'rock',
        oreType: def.type,
        name: def.type === 'iron' ? 'Iron rock' : 'Copper rock',
        action: 'Mine',
        reqLevel: def.type === 'iron' ? 3 : 1,
        xp: def.type === 'iron' ? 45 : 25,
        rewardItem: def.type === 'iron' ? 'iron_ore' : 'copper_ore',
        examine: def.type === 'iron' ? 'A rock containing veins of iron.' : 'A rock containing veins of copper.',
        x: def.x,
        z: def.z,
        interactRange: 2.0,
        depleted: false,
        respawnTimer: 0,
        veinsGroup,
        boulder,
        baseColor: def.type === 'iron' ? 0x524c4a : 0x736c66,
        mesh: group
      };
      this.rocks.push(meta);
      this._registerInteractable(group, meta);
    });
  }

  _populateFishingSpots() {
    const spots = [
      { x: 19.6, z: 1.5, name: 'Fishing spot (Net/Rod)', examine: 'Bubbling water teeming with shrimp and trout.' },
      { x: 18.8, z: -4.2, name: 'Fishing spot (Net/Rod)', examine: 'Ripples suggest fish swimming below.' }
    ];

    spots.forEach((sp, idx) => {
      const group = new THREE.Group();
      group.position.set(sp.x, 0.08, sp.z);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide
      });
      const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 18), ringMat);
      ring1.rotation.x = -Math.PI / 2;
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 18), ringMat.clone());
      ring2.rotation.x = -Math.PI / 2;
      group.add(ring1, ring2);

      // Invisible click target sphere so it's easy to click
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.6, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      group.add(hitMesh);

      this.fishingRings.push({ ring1, ring2, phase: idx * 1.4 });
      this.scene.add(group);

      this._registerInteractable(group, {
        id: `fish_${idx}`,
        kind: 'fishing',
        name: sp.name,
        action: 'Catch',
        examine: sp.examine,
        x: sp.x,
        z: sp.z,
        interactRange: 3.1,
        mesh: group
      });
    });
  }

  _populateNPCs() {
    // Sir Cedric (Quest Guide)
    const cedricRig = createCharacterMesh({
      shirtColor: 0x2f599e,
      pantsColor: 0x3b3f47,
      hairColor: 0x7d7d7d,
      scale: 1.04
    });
    cedricRig.root.position.set(-12.2, 0, -7.8);
    cedricRig.root.rotation.y = Math.PI * 0.35;
    // Give Cedric a steel sword visually
    cedricRig.weaponSlot.add(buildWeaponMesh(ITEMS.steel_sword));
    cedricRig.shieldSlot.add(buildShieldMesh(ITEMS.iron_shield));
    this.scene.add(cedricRig.root);
    this._registerObstacle(-12.2, -7.8, 0.55);

    this._registerInteractable(cedricRig.root, {
      id: 'npc_cedric',
      kind: 'npc',
      npcId: 'cedric',
      name: 'Sir Cedric',
      action: 'Talk-to',
      examine: 'Captain of the Lumbridge Gatehouse watch.',
      x: -12.2,
      z: -7.8,
      interactRange: 2.3,
      mesh: cedricRig.root
    });

    // Trader Barnaby (Merchant)
    const barnabyRig = createCharacterMesh({
      shirtColor: 0x8f4c24,
      pantsColor: 0x3b2c1d,
      hairColor: 0x452d17,
      scale: 1.0
    });
    barnabyRig.root.position.set(-6.5, 0, 6.7);
    barnabyRig.root.rotation.y = Math.PI;
    this.scene.add(barnabyRig.root);
    this._registerObstacle(-6.5, 6.7, 0.55);

    this._registerInteractable(barnabyRig.root, {
      id: 'npc_barnaby',
      kind: 'npc',
      npcId: 'barnaby',
      name: 'Trader Barnaby',
      action: 'Trade',
      examine: 'A friendly arms and provisions merchant.',
      x: -6.5,
      z: 6.7,
      interactRange: 2.4,
      mesh: barnabyRig.root
    });
  }

  _populateGoblins() {
    const spawns = [
      { x: 7.5, z: 14.0, level: 2, maxHp: 7, maxHit: 2, name: 'Goblin (level-2)', scale: 0.85, armor: 0x6b4b2a },
      { x: 11.2, z: 15.8, level: 2, maxHp: 7, maxHit: 2, name: 'Goblin (level-2)', scale: 0.85, armor: 0x5c5338 },
      { x: 8.2, z: 18.8, level: 2, maxHp: 8, maxHit: 2, name: 'Goblin (level-2)', scale: 0.87, armor: 0x6b4b2a },
      { x: 11.5, z: 18.2, level: 5, maxHp: 14, maxHit: 3, name: 'Goblin Brute (level-5)', scale: 1.02, armor: 0x7d2922 }
    ];

    spawns.forEach((sp, idx) => {
      const rig = createCharacterMesh({
        skinColor: 0x5f9c42,
        shirtColor: sp.armor,
        pantsColor: 0x3b2c1a,
        scale: sp.scale,
        isGoblin: true
      });
      rig.root.position.set(sp.x, 0, sp.z);
      // Goblin club
      const club = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.04, 0.72, 6),
        new THREE.MeshStandardMaterial({ color: 0x59391b, roughness: 0.9 })
      );
      club.rotation.x = Math.PI / 2;
      club.position.z = 0.28;
      rig.weaponSlot.add(club);

      this.scene.add(rig.root);

      const goblin = {
        id: `goblin_${idx}`,
        kind: 'enemy',
        name: sp.name,
        action: 'Attack',
        examine: sp.level >= 5 ? 'A hulking goblin war-brute.' : 'An ugly green creature.',
        level: sp.level,
        maxHp: sp.maxHp,
        hp: sp.maxHp,
        maxHit: sp.maxHit,
        spawnX: sp.x,
        spawnZ: sp.z,
        x: sp.x,
        z: sp.z,
        targetX: sp.x,
        targetZ: sp.z,
        wanderTimer: 1 + Math.random() * 3,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0,
        swingTimer: 0,
        walkPhase: Math.random() * 6,
        interactRange: 1.9,
        rig,
        mesh: rig.root
      };
      this.goblins.push(goblin);
      this._registerInteractable(rig.root, goblin);
    });
  }

  _buildPlayer() {
    this.playerRig = createCharacterMesh({
      skinColor: 0xedc49c,
      shirtColor: 0x2e6e40,
      pantsColor: 0x3b352e,
      hairColor: 0x4b2e16,
      scale: 1.0
    });
    this.playerRig.root.position.set(-7.5, 0, -4.5);
    this.scene.add(this.playerRig.root);
  }

  _buildClickMarker() {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffff00, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const bar1 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.11), mat);
    bar1.rotation.x = -Math.PI / 2;
    bar1.rotation.z = Math.PI / 4;
    const bar2 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.11), mat);
    bar2.rotation.x = -Math.PI / 2;
    bar2.rotation.z = -Math.PI / 4;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 20), mat);
    ring.rotation.x = -Math.PI / 2;
    group.add(bar1, bar2, ring);
    group.position.y = 0.06;
    group.visible = false;
    this.scene.add(group);
    this.clickMarker = { group, mat, timer: 0 };
  }

  showClickMarker(x, z, isInteract = false) {
    this.clickMarker.group.position.set(x, 0.06, z);
    this.clickMarker.mat.color.setHex(isInteract ? 0xff3b30 : 0xffff00);
    this.clickMarker.timer = 0.65;
    this.clickMarker.group.visible = true;
    this.clickMarker.group.scale.setScalar(1);
  }

  updatePlayerGear(weaponItem, shieldItem) {
    while (this.playerRig.weaponSlot.children.length > 0) {
      this.playerRig.weaponSlot.remove(this.playerRig.weaponSlot.children[0]);
    }
    while (this.playerRig.shieldSlot.children.length > 0) {
      this.playerRig.shieldSlot.remove(this.playerRig.shieldSlot.children[0]);
    }
    if (weaponItem) {
      this.playerRig.weaponSlot.add(buildWeaponMesh(weaponItem));
    }
    if (shieldItem) {
      this.playerRig.shieldSlot.add(buildShieldMesh(shieldItem));
    }
  }

  spawnGroundDrop(itemId, qty, x, z) {
    const group = new THREE.Group();
    const ox = x + (Math.random() - 0.5) * 0.7;
    const oz = z + (Math.random() - 0.5) * 0.7;
    group.position.set(ox, 0.15, oz);

    if (itemId === 'coins') {
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd738, metalness: 0.6, roughness: 0.25 });
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 10), coinMat);
      stack.castShadow = true;
      group.add(stack);
    } else {
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xeee8d9, roughness: 0.8 });
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 6), boneMat);
      bone.rotation.z = Math.PI / 2;
      bone.rotation.y = 0.4;
      group.add(bone);
    }

    // Invisible pickup helper cylinder
    const clickBox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.5, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    group.add(clickBox);

    this.scene.add(group);

    const drop = {
      id: `drop_${Date.now()}_${Math.random()}`,
      kind: 'drop',
      itemId,
      qty,
      name: itemId === 'coins' ? `Coins (${qty})` : ITEMS[itemId].name,
      action: 'Take',
      examine: itemId === 'coins' ? 'Shiny gold coins.' : 'Dropped goblin bones.',
      x: ox,
      z: oz,
      interactRange: 1.6,
      ttl: 60,
      mesh: group
    };
    this.groundDrops.push(drop);
    this._registerInteractable(group, drop);
  }

  removeGroundDrop(drop) {
    this.scene.remove(drop.mesh);
    this.groundDrops = this.groundDrops.filter((d) => d.id !== drop.id);
    this.interactables = this.interactables.filter((i) => i.id !== drop.id);
    this.pickableMeshes = this.pickableMeshes.filter((m) => m !== drop.mesh);
  }

  spawnLevelUpFireworks(x, z) {
    const colors = [0xffdf38, 0x45e8ff, 0xff5438, 0x7eff5b];
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mat);
      p.position.set(x, 1.8, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 2.5;
      this.scene.add(p);
      this.particles.push({
        mesh: p,
        vx: Math.cos(angle) * speed,
        vy: 3.2 + Math.random() * 3.0,
        vz: Math.sin(angle) * speed,
        life: 1.25
      });
    }
  }

  animateRig(rig, { moving, speedRatio = 1, walkPhase = 0, actionSwing = 0 }) {
    if (moving) {
      const amp = 0.65 * speedRatio;
      rig.leftLegPivot.rotation.x = Math.sin(walkPhase) * amp;
      rig.rightLegPivot.rotation.x = -Math.sin(walkPhase) * amp;
      rig.leftArmPivot.rotation.x = -Math.sin(walkPhase) * amp * 0.7;
      rig.rightArmPivot.rotation.x = Math.sin(walkPhase) * amp * 0.7;
    } else {
      rig.leftLegPivot.rotation.x *= 0.8;
      rig.rightLegPivot.rotation.x *= 0.8;
      rig.leftArmPivot.rotation.x *= 0.8;
      rig.rightArmPivot.rotation.x *= 0.8;
    }

    if (actionSwing > 0) {
      rig.rightArmPivot.rotation.x = -Math.sin(actionSwing * Math.PI) * 1.65;
    }
  }

  updateVisuals(dt, elapsed) {
    // Animate flames
    for (const f of this.fireFlames) {
      const pulse = 0.88 + Math.sin(elapsed * 12 + f.phase) * 0.18;
      f.mesh.scale.set(pulse, 0.85 + Math.cos(elapsed * 15 + f.phase) * 0.22, pulse);
      if (f.light) {
        f.light.intensity = 1.25 + Math.sin(elapsed * 14) * 0.3;
      }
    }

    // Animate fishing rings
    for (const r of this.fishingRings) {
      const t = (elapsed * 0.85 + r.phase) % 1;
      r.ring1.scale.setScalar(0.6 + t * 0.9);
      r.ring1.material.opacity = 0.75 * (1 - t);
      const t2 = (elapsed * 0.85 + r.phase + 0.5) % 1;
      r.ring2.scale.setScalar(0.6 + t2 * 0.9);
      r.ring2.material.opacity = 0.65 * (1 - t2);
    }

    // Animate click marker
    if (this.clickMarker.timer > 0) {
      this.clickMarker.timer -= dt;
      const ratio = Math.max(0, this.clickMarker.timer / 0.65);
      this.clickMarker.group.scale.setScalar(0.65 + (1 - ratio) * 0.55);
      this.clickMarker.mat.opacity = ratio;
      if (this.clickMarker.timer <= 0) {
        this.clickMarker.group.visible = false;
      }
    }

    // Animate ground drops gentle bob & spin
    for (const d of this.groundDrops) {
      d.mesh.rotation.y += dt * 1.8;
      d.mesh.position.y = 0.16 + Math.sin(elapsed * 3 + d.x) * 0.05;
    }

    // Animate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 4;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
