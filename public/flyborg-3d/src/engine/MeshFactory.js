import * as THREE from 'three';
import { cgeo } from './Resources.js';

export const POWER_COLORS = [
  0xd0d8e8, // 0: Daggers (Silver)
  0x00f0ff, // 1: Lightning (Cyan)
  0xff5522, // 2: Fire (Orange-Red)
  0xe033ff, // 3: Poison (Magenta)
];

function matStd(color, emissive = 0x000000, emissiveIntensity = 0, roughness = 0.45, metalness = 0.35) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness,
    metalness,
  });
}

function matGlow(color, intensity = 1.6, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.1,
    transparent: opacity < 1,
    opacity,
  });
}

export class MeshFactory {
  static createPlayerMesh(form = 'robed') {
    const root = new THREE.Group();
    const parts = {};

    if (form === 'robed' || form === 'resonant') {
      const isRes = form === 'resonant';
      const bodyColor = isRes ? 0x5c0a1e : 0x101824;
      const trimColor = isRes ? 0xffd45a : 0x00f0ff;
      const accentColor = isRes ? 0xb444ff : 0x00ffaa;

      // Cloak / chassis
      const cloak = new THREE.Mesh(
        cgeo(THREE.ConeGeometry, 0.65, 1.45, 7),
        matStd(bodyColor, bodyColor, 0.15, 0.35, 0.65)
      );
      cloak.position.y = 0.72;
      cloak.castShadow = true;
      root.add(cloak);

      // Shoulders
      const shoulder = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 1.15, 0.26, 0.65),
        matStd(isRes ? 0x8a1428 : 0x1b2838, trimColor, 0.15, 0.3, 0.75)
      );
      shoulder.position.y = 1.25;
      shoulder.castShadow = true;
      root.add(shoulder);

      // Hood / Helmet
      const head = new THREE.Mesh(
        cgeo(THREE.OctahedronGeometry, 0.42, 1),
        matStd(isRes ? 0x450615 : 0x0b1018, 0x000000, 0, 0.3, 0.8)
      );
      head.position.y = 1.56;
      head.castShadow = true;
      root.add(head);

      // Visor slit
      const visor = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 0.56, 0.13, 0.28),
        matGlow(trimColor, 2.2)
      );
      visor.position.set(0, 1.56, 0.28);
      root.add(visor);
      parts.visor = visor;

      // Resonant halo
      if (isRes) {
        const halo = new THREE.Mesh(
          cgeo(THREE.TorusGeometry, 0.7, 0.045, 8, 24),
          matGlow(accentColor, 2.0)
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 1.85;
        root.add(halo);
        parts.halo = halo;
      }

      // Wings (toggleable via upgrade or Resonant)
      const wingsGroup = new THREE.Group();
      const wingGeo = cgeo(THREE.BoxGeometry, 0.85, 0.08, 0.42);
      const wingMat = matGlow(trimColor, 1.4, 0.85);
      const leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.set(-0.78, 1.25, -0.2);
      leftWing.rotation.z = 0.25;
      const rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.set(0.78, 1.25, -0.2);
      rightWing.rotation.z = -0.25;
      wingsGroup.add(leftWing, rightWing);
      wingsGroup.visible = isRes;
      root.add(wingsGroup);
      parts.wings = wingsGroup;
    } else {
      // Unrobed organic frog + exposed copper wires!
      const skinMat = matStd(0x2eb85c, 0x0a3818, 0.2, 0.55, 0.1);
      const bellyMat = matStd(0x88e898, 0x000000, 0, 0.6, 0.05);

      const torso = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.52, 12, 10), skinMat);
      torso.scale.set(1.05, 0.85, 1.15);
      torso.position.y = 0.55;
      torso.castShadow = true;
      root.add(torso);

      const belly = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.38, 10, 8), bellyMat);
      belly.position.set(0, 0.46, 0.18);
      root.add(belly);

      // Cybernetic copper wire collar
      const collar = new THREE.Mesh(
        cgeo(THREE.TorusGeometry, 0.42, 0.055, 6, 16),
        matStd(0xd87a2c, 0xff6600, 0.35, 0.3, 0.85)
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.82;
      root.add(collar);

      // Big expressive frog eyes
      const eyeMat = matGlow(0xffdd44, 1.3);
      const pupilMat = matStd(0x05080a);
      [-0.24, 0.24].forEach((ex) => {
        const eye = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.16, 8, 8), eyeMat);
        eye.position.set(ex, 0.96, 0.28);
        const pupil = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.08, 6, 6), pupilMat);
        pupil.position.set(ex, 0.97, 0.4);
        root.add(eye, pupil);
      });

      // Hind legs
      const legGeo = cgeo(THREE.BoxGeometry, 0.22, 0.42, 0.36);
      const legL = new THREE.Mesh(legGeo, skinMat);
      legL.position.set(-0.46, 0.24, -0.15);
      const legR = new THREE.Mesh(legGeo, skinMat);
      legR.position.set(0.46, 0.24, -0.15);
      root.add(legL, legR);
      parts.legL = legL;
      parts.legR = legR;

      // Wings slot if unlocked via upgrade
      const wingsGroup = new THREE.Group();
      const wingMat = matGlow(0x00ffaa, 1.1, 0.75);
      const lw = new THREE.Mesh(cgeo(THREE.BoxGeometry, 0.65, 0.06, 0.3), wingMat);
      lw.position.set(-0.62, 0.85, -0.2);
      const rw = new THREE.Mesh(cgeo(THREE.BoxGeometry, 0.65, 0.06, 0.3), wingMat);
      rw.position.set(0.62, 0.85, -0.2);
      wingsGroup.add(lw, rw);
      wingsGroup.visible = false;
      root.add(wingsGroup);
      parts.wings = wingsGroup;
    }

    // Horsefly mount attachment (hidden unless riding)
    const mountGroup = new THREE.Group();
    const mBody = new THREE.Mesh(
      cgeo(THREE.CapsuleGeometry, 0.55, 1.1, 6, 10),
      matStd(0x3a2c22, 0xffaa22, 0.2, 0.35, 0.7)
    );
    mBody.rotation.x = Math.PI / 2;
    mBody.position.y = 0.25;
    mountGroup.add(mBody);
    const wingMat = matGlow(0xffcc55, 1.3, 0.6);
    const mwL = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.4, 0.05, 0.55), wingMat);
    mwL.position.set(-0.9, 0.6, 0);
    const mwR = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.4, 0.05, 0.55), wingMat);
    mwR.position.set(0.9, 0.6, 0);
    mountGroup.add(mwL, mwR);
    mountGroup.visible = false;
    mountGroup.position.y = -0.15;
    root.add(mountGroup);
    parts.horsefly = mountGroup;
    parts.horseflyWings = [mwL, mwR];

    // Plating orbital shield visual
    const shieldRing = new THREE.Mesh(
      cgeo(THREE.TorusGeometry, 0.95, 0.04, 6, 24),
      matGlow(0x44ccff, 1.4, 0.65)
    );
    shieldRing.rotation.x = Math.PI / 2;
    shieldRing.position.y = 0.65;
    shieldRing.visible = false;
    root.add(shieldRing);
    parts.shield = shieldRing;

    root.userData.parts = parts;
    return root;
  }

  static createEnemyMesh(type, vulnPower = 0) {
    const root = new THREE.Group();
    const vulnColor = POWER_COLORS[vulnPower] ?? 0x00ff88;

    if (type === 'frog' || type === 'jumper' || type === 'burrower') {
      const body = new THREE.Mesh(
        cgeo(THREE.SphereGeometry, 0.55, 10, 8),
        matStd(0x287842, 0x092410, 0.25, 0.5, 0.25)
      );
      body.scale.set(1.1, 0.78, 1.15);
      body.position.y = 0.45;
      body.castShadow = true;
      root.add(body);

      // Cybernetic back-node showing vulnerability color
      const core = new THREE.Mesh(
        cgeo(THREE.OctahedronGeometry, 0.24, 0),
        matGlow(vulnColor, 1.9)
      );
      core.position.set(0, 0.88, -0.08);
      root.add(core);

      const eyeMat = matGlow(0xff3344, 1.5);
      [-0.22, 0.22].forEach((x) => {
        const e = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.11, 6, 6), eyeMat);
        e.position.set(x, 0.76, 0.38);
        root.add(e);
      });
    } else if (type === 'armored') {
      const shell = new THREE.Mesh(
        cgeo(THREE.DodecahedronGeometry, 0.68, 0),
        matStd(0x485264, 0x111822, 0.2, 0.25, 0.85)
      );
      shell.scale.set(1.1, 0.8, 1.1);
      shell.position.y = 0.58;
      shell.castShadow = true;
      root.add(shell);

      const seam = new THREE.Mesh(
        cgeo(THREE.TorusGeometry, 0.55, 0.06, 6, 12),
        matGlow(0xffaa22, 1.6)
      );
      seam.rotation.x = Math.PI / 2;
      seam.position.y = 0.58;
      root.add(seam);
    } else if (type === 'scavenger' || type === 'windfly') {
      const isWind = type === 'windfly';
      const body = new THREE.Mesh(
        cgeo(THREE.ConeGeometry, 0.38, 1.0, 6),
        matStd(isWind ? 0x185566 : 0x5c4228, isWind ? 0x00ffff : 0xff6600, 0.3, 0.35, 0.65)
      );
      body.rotation.x = Math.PI / 2;
      body.position.y = 0.95;
      body.castShadow = true;
      root.add(body);

      const wMat = matGlow(isWind ? 0x44ffff : 0xffaa44, 1.4, 0.65);
      const w1 = new THREE.Mesh(cgeo(THREE.BoxGeometry, 1.4, 0.04, 0.32), wMat);
      w1.position.y = 1.2;
      root.add(w1);
      root.userData.rotor = w1;
    } else if (type === 'chronoguard') {
      const body = new THREE.Mesh(
        cgeo(THREE.CylinderGeometry, 0.32, 0.45, 1.3, 8),
        matStd(0xd8e0ee, 0xffe066, 0.35, 0.15, 0.95)
      );
      body.position.y = 0.85;
      body.castShadow = true;
      root.add(body);

      const halo = new THREE.Mesh(
        cgeo(THREE.TorusGeometry, 0.58, 0.05, 6, 18),
        matGlow(0xffd45a, 2.2)
      );
      halo.position.y = 1.4;
      root.add(halo);
      root.userData.halo = halo;
    } else if (type === 'clone' || type === 'elite') {
      const isElite = type === 'elite';
      const cColor = isElite ? 0xaa8822 : 0x00f0ff;
      const body = new THREE.Mesh(
        cgeo(THREE.ConeGeometry, 0.58, 1.4, 6),
        matStd(isElite ? 0x2b1640 : 0x0b1a24, cColor, 0.55, 0.25, 0.8)
      );
      body.position.y = 0.72;
      body.castShadow = true;
      root.add(body);

      const visor = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 0.55, 0.14, 0.28),
        matGlow(isElite ? 0xffd45a : 0xff00ff, 2.2)
      );
      visor.position.set(0, 1.28, 0.25);
      root.add(visor);
    } else if (type === 'mercenary') {
      const body = new THREE.Mesh(
        cgeo(THREE.OctahedronGeometry, 0.52, 0),
        matStd(0x243428, 0x00ff88, 0.4, 0.3, 0.7)
      );
      body.position.y = 0.8;
      root.add(body);
    }

    // Vulnerability ring on floor
    if (vulnPower !== null && vulnPower !== undefined) {
      const ring = new THREE.Mesh(
        cgeo(THREE.RingGeometry, 0.62, 0.78, 20),
        new THREE.MeshBasicMaterial({
          color: vulnColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      root.add(ring);
      root.userData.vulnRing = ring;
    }

    return root;
  }

  static createBossMesh(bossType = 'default', vulnPower = 0) {
    const root = new THREE.Group();
    const vulnColor = POWER_COLORS[vulnPower] ?? 0xff3355;

    if (bossType === 'matrix') {
      // Colossal 4-lobed merged Fly Council Matrix!
      const coreColors = [0x00ffff, 0xff00ff, 0x00ff88, 0xff8800];
      const hub = new THREE.Mesh(
        cgeo(THREE.IcosahedronGeometry, 1.7, 1),
        matStd(0x160a22, 0xff2266, 0.45, 0.2, 0.85)
      );
      hub.position.y = 2.2;
      hub.castShadow = true;
      root.add(hub);

      const nodes = [];
      coreColors.forEach((col, i) => {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const orb = new THREE.Mesh(
          cgeo(THREE.OctahedronGeometry, 0.65, 0),
          matGlow(col, 2.3)
        );
        orb.position.set(Math.cos(ang) * 2.5, 2.2, Math.sin(ang) * 2.5);
        root.add(orb);
        nodes.push(orb);
      });
      root.userData.matrixNodes = nodes;
      root.userData.hub = hub;
    } else if (bossType === 'swatter') {
      // Towering white-and-steel Swatter Mech!
      const chassis = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 2.0, 2.4, 1.6),
        matStd(0xdce6f2, 0xff2244, 0.2, 0.25, 0.85)
      );
      chassis.position.y = 1.6;
      chassis.castShadow = true;
      root.add(chassis);

      const visor = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 1.4, 0.3, 0.3),
        matGlow(0xff2244, 2.5)
      );
      visor.position.set(0, 2.1, 0.75);
      root.add(visor);

      const arm = new THREE.Mesh(
        cgeo(THREE.BoxGeometry, 0.45, 2.6, 1.2),
        matStd(0x8899aa, 0xff8800, 0.3, 0.2, 0.9)
      );
      arm.position.set(1.5, 2.0, 0.5);
      root.add(arm);
      root.userData.swatterArm = arm;
    } else {
      // Giant Biomechanical Boss Frog
      const body = new THREE.Mesh(
        cgeo(THREE.SphereGeometry, 1.35, 14, 10),
        matStd(0x1f4f2b, 0x0a2210, 0.25, 0.4, 0.45)
      );
      body.scale.set(1.2, 0.85, 1.2);
      body.position.y = 1.15;
      body.castShadow = true;
      root.add(body);

      const crown = new THREE.Mesh(
        cgeo(THREE.TorusGeometry, 0.95, 0.14, 8, 16),
        matGlow(vulnColor, 1.8)
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 2.05;
      root.add(crown);
      root.userData.crown = crown;

      [-0.55, 0.55].forEach((x) => {
        const eye = new THREE.Mesh(cgeo(THREE.SphereGeometry, 0.28, 8, 8), matGlow(0xff2244, 2.0));
        eye.position.set(x, 1.85, 0.95);
        root.add(eye);
      });
    }

    const ring = new THREE.Mesh(
      cgeo(THREE.RingGeometry, 1.7, 2.05, 32),
      new THREE.MeshBasicMaterial({
        color: vulnColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);
    root.userData.vulnRing = ring;
    return root;
  }

  static createFlyMesh(color = 0x88ff44) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      cgeo(THREE.SphereGeometry, 0.22, 6, 6),
      matGlow(color, 2.1)
    );
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });
    const wl = new THREE.Mesh(cgeo(THREE.PlaneGeometry, 0.35, 0.16), wingMat);
    wl.position.set(-0.22, 0.1, 0);
    wl.rotation.x = -Math.PI / 2;
    const wr = wl.clone();
    wr.position.x = 0.22;
    g.add(core, wl, wr);
    g.userData.wings = [wl, wr];
    return g;
  }

  static createPickupMesh(labelColor = 0x00ffaa) {
    const g = new THREE.Group();
    const gem = new THREE.Mesh(
      cgeo(THREE.OctahedronGeometry, 0.45, 0),
      matGlow(labelColor, 2.2)
    );
    gem.position.y = 0.8;
    const ring = new THREE.Mesh(
      cgeo(THREE.TorusGeometry, 0.62, 0.05, 6, 20),
      matGlow(labelColor, 1.5)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    g.add(gem, ring);
    g.userData.gem = gem;
    return g;
  }

  static createVenusTrapMesh(grown = false) {
    const g = new THREE.Group();
    if (!grown) {
      const pod = new THREE.Mesh(
        cgeo(THREE.ConeGeometry, 0.32, 0.45, 6),
        matGlow(0x44ff77, 1.3)
      );
      pod.position.y = 0.25;
      g.add(pod);
    } else {
      const stem = new THREE.Mesh(
        cgeo(THREE.CylinderGeometry, 0.18, 0.28, 1.1, 8),
        matStd(0x1b7a38, 0x00ff66, 0.25)
      );
      stem.position.y = 0.55;
      const jawTop = new THREE.Mesh(
        cgeo(THREE.SphereGeometry, 0.85, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        matStd(0xcc2255, 0xff2266, 0.45)
      );
      jawTop.position.y = 1.15;
      jawTop.rotation.x = -0.35;
      const jawBot = jawTop.clone();
      jawBot.rotation.x = Math.PI + 0.35;
      g.add(stem, jawTop, jawBot);
      g.userData.jawTop = jawTop;
      g.userData.jawBot = jawBot;
    }
    return g;
  }
}
