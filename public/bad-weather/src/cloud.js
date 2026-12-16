import * as THREE from 'three';
import { createCloudShaderMaterial } from './shaders.js';

// Expressive 3D Storm Cloud Avatar ("You are the bad weather")
export class StormCloud {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.position = new THREE.Vector3(0, 14.5, 0);
    this.velocity = new THREE.Vector3();
    this.targetPos = new THREE.Vector3(0, 0, 0);
    this.aimDir = new THREE.Vector3(1, 0, 0);

    this.puffs = [];
    this.baseColor = new THREE.Color(0x4a5568);
    this.rainColor = new THREE.Color(0x2b4c7e);
    this.zapColor = new THREE.Color(0xfbbf24);
    this.windColor = new THREE.Color(0x38bdf8);
    this.currentColor = this.baseColor.clone();

    this.moodTimer = 0;
    this.mood = 'mischief'; // mischief | zap | rain | swirl
    this.chargeGlow = 0;
    this.sparkAngle = 0;

    this._buildMesh();
    this._buildReticle();
    scene.add(this.group);
    scene.add(this.reticleGroup);
  }

  _buildMesh() {
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this.cloudMat = createCloudShaderMaterial();

    // Sculpted billowing silhouette with clean front (+Z) face pocket (z <= 1.97 in face region)
    const puffSpecs = [
      // Central body (pulled back slightly in Z to carve a clean face pocket)
      [0, 0.25, -0.48, 2.12],
      // Symmetrical lower/mid side cheeks
      [-1.95, 0.05, -0.05, 1.62],
      [1.95, 0.05, -0.05, 1.62],
      [-3.0, -0.32, -0.35, 1.22],
      [3.0, -0.32, -0.35, 1.22],
      [-1.35, -0.75, 0.15, 1.18],
      [1.35, -0.75, 0.15, 1.18],
      // Upper crown tufts
      [-1.25, 1.22, -0.35, 1.45],
      [1.25, 1.22, -0.35, 1.45],
      [0, 1.45, -0.45, 1.52],
      // Small stylized crown tuft on top
      [0.12, 2.42, -0.35, 0.80],
      // Rear depth puffs
      [-1.05, 0.20, -1.55, 1.50],
      [1.05, 0.20, -1.55, 1.50],
      [0, 0.72, -1.70, 1.40]
    ];

    const geo = new THREE.IcosahedronGeometry(1, 2);
    for (const [x, y, z, r] of puffSpecs) {
      const mesh = new THREE.Mesh(geo, this.cloudMat);
      mesh.position.set(x, y, z);
      mesh.scale.set(r * 1.12, r * 0.85, r * 1.05);
      mesh.castShadow = true;
      this.bodyGroup.add(mesh);
      this.puffs.push({ mesh, basePos: new THREE.Vector3(x, y, z), baseScale: r, phase: Math.random() * Math.PI * 2 });
    }

    // Internal storm-core glow light
    this.coreLight = new THREE.PointLight(0x60a5fa, 1.5, 28);
    this.coreLight.position.set(0, -0.5, 0);
    this.bodyGroup.add(this.coreLight);

    // Expressive cartoon face on front (+Z) tilted slightly upward toward elevated camera
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, 0.25, 2.52);
    eyeGroup.rotation.x = -0.24;
    this.bodyGroup.add(eyeGroup);
    this.eyeGroup = eyeGroup;

    const socketMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

    const socketGeo = new THREE.SphereGeometry(0.41, 14, 14);
    const eyeGeo = new THREE.SphereGeometry(0.35, 14, 14);
    const pupilGeo = new THREE.SphereGeometry(0.185, 12, 12);
    const glintGeo = new THREE.SphereGeometry(0.068, 8, 8);
    const browGeo = new THREE.CapsuleGeometry(0.085, 0.60, 6, 10);
    browGeo.rotateZ(Math.PI / 2);

    this.leftSocket = new THREE.Mesh(socketGeo, socketMat);
    this.leftSocket.position.set(-0.66, 0, -0.02);
    this.leftSocket.scale.set(1.06, 1.20, 0.28);

    this.rightSocket = new THREE.Mesh(socketGeo, socketMat);
    this.rightSocket.position.set(0.66, 0, -0.02);
    this.rightSocket.scale.set(1.06, 1.20, 0.28);

    this.leftEye = new THREE.Mesh(eyeGeo, scleraMat);
    this.leftEye.position.set(-0.66, 0, 0.03);
    this.leftEye.scale.set(1, 1.16, 0.48);

    this.rightEye = new THREE.Mesh(eyeGeo, scleraMat);
    this.rightEye.position.set(0.66, 0, 0.03);
    this.rightEye.scale.set(1, 1.16, 0.48);

    this.leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    this.leftPupil.position.set(-0.66, -0.02, 0.17);
    this.leftPupil.scale.set(1, 1.08, 0.52);

    this.rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    this.rightPupil.position.set(0.66, -0.02, 0.17);
    this.rightPupil.scale.set(1, 1.08, 0.52);

    this.leftGlint = new THREE.Mesh(glintGeo, glintMat);
    this.leftGlint.position.set(-0.58, 0.06, 0.255);

    this.rightGlint = new THREE.Mesh(glintGeo, glintMat);
    this.rightGlint.position.set(0.74, 0.06, 0.255);

    this.leftBrow = new THREE.Mesh(browGeo, browMat);
    this.leftBrow.position.set(-0.66, 0.46, 0.15);
    this.leftBrow.rotation.z = -0.34;

    this.rightBrow = new THREE.Mesh(browGeo, browMat);
    this.rightBrow.position.set(0.66, 0.46, 0.15);
    this.rightBrow.rotation.z = 0.20;

    // Expressive mood-driven mouth below the eyes
    this.mouthGroup = new THREE.Group();
    this.mouthGroup.position.set(0, -0.46, 0.10);
    this.mouthMesh = this.mouthGroup;

    const mouthDarkMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const mouthVoidMat = new THREE.MeshBasicMaterial({ color: 0x020617 });
    const zapTeethMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // 1) Mischief: mischievous smirk
    this.smirkMouth = new THREE.Group();
    const smirkArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.30, 0.068, 8, 20, Math.PI * 0.72),
      mouthDarkMat
    );
    smirkArc.position.set(0.03, 0.22, 0.02);
    smirkArc.rotation.z = -Math.PI * 0.86 + 0.18;
    const smirkTooth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.075, 0.06), scleraMat);
    smirkTooth.position.set(0.18, -0.01, 0.045);
    smirkTooth.rotation.z = 0.24;
    this.smirkMouth.add(smirkArc, smirkTooth);

    // 2) Zap: wide crackling/jagged grin
    this.zapMouth = new THREE.Group();
    const zapBackGeo = new THREE.CapsuleGeometry(0.14, 0.60, 6, 10);
    zapBackGeo.rotateZ(Math.PI / 2);
    const zapBack = new THREE.Mesh(zapBackGeo, mouthVoidMat);
    zapBack.position.set(0, 0, 0.01);
    this.zapMouth.add(zapBack);
    const zigGeo = new THREE.BoxGeometry(0.24, 0.072, 0.075);
    const zigSpecs = [
      [-0.26, 0, 0.55],
      [-0.085, 0, -0.55],
      [0.085, 0, 0.55],
      [0.26, 0, -0.55]
    ];
    for (const [zx, zy, zrot] of zigSpecs) {
      const seg = new THREE.Mesh(zigGeo, zapTeethMat);
      seg.position.set(zx, zy, 0.055);
      seg.rotation.z = zrot;
      this.zapMouth.add(seg);
    }

    // 3) Swirl: puckered "O"
    this.swirlMouth = new THREE.Group();
    const swirlRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.066, 10, 20), mouthDarkMat);
    swirlRing.position.set(0, 0, 0.03);
    const swirlHole = new THREE.Mesh(new THREE.CircleGeometry(0.135, 16), mouthVoidMat);
    swirlHole.position.set(0, 0, 0.015);
    this.swirlMouth.add(swirlRing, swirlHole);

    // 4) Rain: cheeky pout/grin
    this.rainMouth = new THREE.Group();
    const rainArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.066, 8, 18, Math.PI * 0.78),
      mouthDarkMat
    );
    rainArc.position.set(0, 0.18, 0.02);
    rainArc.rotation.z = -Math.PI * 0.89 - 0.14;
    const rainPoutGeo = new THREE.CapsuleGeometry(0.045, 0.13, 4, 8);
    rainPoutGeo.rotateZ(Math.PI / 2);
    const rainPout = new THREE.Mesh(rainPoutGeo, mouthDarkMat);
    rainPout.position.set(-0.04, -0.14, 0.035);
    rainPout.rotation.z = -0.12;
    this.rainMouth.add(rainArc, rainPout);

    this.mouthGroup.add(this.smirkMouth, this.zapMouth, this.swirlMouth, this.rainMouth);
    this.zapMouth.visible = false;
    this.swirlMouth.visible = false;
    this.rainMouth.visible = false;

    eyeGroup.add(
      this.leftSocket,
      this.rightSocket,
      this.leftEye,
      this.rightEye,
      this.leftPupil,
      this.rightPupil,
      this.leftGlint,
      this.rightGlint,
      this.leftBrow,
      this.rightBrow,
      this.mouthGroup
    );

    // 4 tiny glowing orbiting static sparks
    this.sparks = [];
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const sparkGeo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(sparkGeo, this.sparkMat);
      mesh.scale.set(0.85, 1.35, 0.85);
      this.bodyGroup.add(mesh);
      this.sparks.push({
        mesh,
        angleOffset: (i * Math.PI) / 2,
        radius: 4.5 + (i % 2) * 0.35,
        yBase: 0.35 + (i % 2 === 0 ? 0.35 : -0.25),
        bobPhase: i * 1.6
      });
    }
  }

  _buildReticle() {
    this.reticleGroup = new THREE.Group();

    // Soft ground shadow directly beneath cloud
    const shadowGeo = new THREE.CircleGeometry(3.6, 28);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.06;
    this.reticleGroup.add(this.shadowMesh);

    // Outer tactical aim ring
    const ringGeo = new THREE.RingGeometry(2.1, 2.45, 36);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    this.ringMesh = new THREE.Mesh(ringGeo, this.ringMat);
    this.ringMesh.position.y = 0.12;
    this.reticleGroup.add(this.ringMesh);

    // Inner cross dot
    const dotGeo = new THREE.CircleGeometry(0.42, 16);
    dotGeo.rotateX(-Math.PI / 2);
    this.dotMesh = new THREE.Mesh(dotGeo, this.ringMat);
    this.dotMesh.position.y = 0.13;
    this.reticleGroup.add(this.dotMesh);
  }

  triggerMood(mood, duration = 0.65) {
    this.mood = mood;
    this.moodTimer = duration;
    if (mood === 'zap') {
      this.chargeGlow = 1.0;
    }
  }

  setPowerColor(powerId) {
    const palette = {
      1: 0xfacc15, // Lightning gold
      2: 0x38bdf8, // Rain cyan
      3: 0xa78bfa, // Tornado violet
      4: 0xf97316, // Earthquake orange
      5: 0x2dd4bf, // Wind teal
      6: 0x06b6d4  // Tsunami aqua
    };
    this.ringMat.color.setHex(palette[powerId] || 0xfacc15);
  }

  update(dt, elapsed, targetGroundPos, isRaining, moveInput) {
    // Move cloud smoothly toward target ground point or keyboard input
    if (moveInput.lengthSq() > 0.01) {
      const speed = 34;
      this.targetPos.x += moveInput.x * speed * dt;
      this.targetPos.z += moveInput.z * speed * dt;
    } else if (targetGroundPos) {
      this.targetPos.lerp(targetGroundPos, Math.min(1, dt * 11));
    }

    // Clamp to island + coastal range
    this.targetPos.x = THREE.MathUtils.clamp(this.targetPos.x, -44, 46);
    this.targetPos.z = THREE.MathUtils.clamp(this.targetPos.z, -34, 34);

    const prevX = this.position.x;
    const prevZ = this.position.z;
    this.position.x = THREE.MathUtils.lerp(this.position.x, this.targetPos.x, Math.min(1, dt * 10));
    this.position.z = THREE.MathUtils.lerp(this.position.z, this.targetPos.z, Math.min(1, dt * 10));

    const vx = (this.position.x - prevX) / Math.max(dt, 0.001);
    const vz = (this.position.z - prevZ) / Math.max(dt, 0.001);
    this.velocity.set(vx, 0, vz);
    if (this.velocity.lengthSq() > 1.5) {
      this.aimDir.copy(this.velocity).normalize();
    }

    // Bobbing height
    const bob = Math.sin(elapsed * 2.6) * 0.42;
    this.group.position.set(this.position.x, this.position.y + bob, this.position.z);

    // Tilt slightly into movement
    this.bodyGroup.rotation.z = THREE.MathUtils.clamp(-vx * 0.012, -0.24, 0.24);
    this.bodyGroup.rotation.x = THREE.MathUtils.clamp(vz * 0.012, -0.2, 0.2);

    // Billowing puffs
    for (const p of this.puffs) {
      const pulse = 1 + Math.sin(elapsed * 3.1 + p.phase) * 0.06;
      const r = p.baseScale * pulse;
      p.mesh.scale.set(r * 1.12, r * 0.85, r * 1.05);
    }

    // Color & mood
    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0) this.mood = 'mischief';
    }
    this.chargeGlow = Math.max(0, this.chargeGlow - dt * 2.8);

    const desiredColor = isRaining ? this.rainColor : this.baseColor;
    this.currentColor.lerp(desiredColor, Math.min(1, dt * 6));
    this.cloudMat.uniforms.uTime.value = elapsed;
    this.cloudMat.uniforms.uZapGlow.value = this.chargeGlow;
    if (this.chargeGlow > 0.01) {
      this.cloudMat.uniforms.uBaseColor.value.copy(this.currentColor).lerp(this.zapColor, this.chargeGlow * 0.55);
      this.cloudMat.uniforms.uRimColor.value.setHex(0xfde047);
      this.coreLight.color.setHex(0xfde047);
      this.coreLight.intensity = 2.0 + this.chargeGlow * 8.0;
    } else {
      this.cloudMat.uniforms.uBaseColor.value.copy(this.currentColor);
      this.cloudMat.uniforms.uRimColor.value.setHex(isRaining ? 0x38bdf8 : 0x93c5fd);
      this.coreLight.color.setHex(isRaining ? 0x38bdf8 : 0x60a5fa);
      this.coreLight.intensity = isRaining ? 2.4 : 1.2;
    }

    // Face animations
    const activeMood = this.moodTimer > 0 ? this.mood : isRaining ? 'rain' : this.mood;

    if (activeMood === 'zap') {
      this.leftBrow.rotation.z = -0.52;
      this.rightBrow.rotation.z = 0.52;
      this.leftBrow.position.y = 0.43;
      this.rightBrow.position.y = 0.43;
    } else if (activeMood === 'swirl') {
      this.leftBrow.rotation.z = 0.22;
      this.rightBrow.rotation.z = -0.22;
      this.leftBrow.position.y = 0.52;
      this.rightBrow.position.y = 0.52;
    } else if (activeMood === 'rain') {
      this.leftBrow.rotation.z = -0.18;
      this.rightBrow.rotation.z = 0.18;
      this.leftBrow.position.y = 0.44;
      this.rightBrow.position.y = 0.44;
    } else {
      // mischief: cocked asymmetric brow
      this.leftBrow.rotation.z = -0.34;
      this.rightBrow.rotation.z = 0.18;
      this.leftBrow.position.y = 0.45;
      this.rightBrow.position.y = 0.49;
    }

    const eyeScaleY = activeMood === 'zap' ? 1.35 : activeMood === 'swirl' ? 1.24 : activeMood === 'rain' ? 1.06 : 1.16;
    const socketScaleY = eyeScaleY + 0.05;
    this.leftEye.scale.y = eyeScaleY;
    this.rightEye.scale.y = eyeScaleY;
    this.leftSocket.scale.y = socketScaleY;
    this.rightSocket.scale.y = socketScaleY;

    // Subtle pupil gaze shift toward motion
    const lookX = THREE.MathUtils.clamp(this.velocity.x * 0.0022, -0.045, 0.045);
    const lookY = THREE.MathUtils.clamp(-this.velocity.z * 0.0018, -0.03, 0.03);
    this.leftPupil.position.set(-0.66 + lookX, -0.02 + lookY, 0.17);
    this.rightPupil.position.set(0.66 + lookX, -0.02 + lookY, 0.17);
    this.leftGlint.position.set(-0.58 + lookX, 0.06 + lookY, 0.255);
    this.rightGlint.position.set(0.74 + lookX, 0.06 + lookY, 0.255);

    // Mood-driven mouth swap & micro-animation
    this.smirkMouth.visible = activeMood === 'mischief';
    this.zapMouth.visible = activeMood === 'zap';
    this.swirlMouth.visible = activeMood === 'swirl';
    this.rainMouth.visible = activeMood === 'rain';

    if (activeMood === 'zap') {
      const chatter = 1 + Math.sin(elapsed * 38) * 0.12;
      this.zapMouth.scale.set(1.05 + this.chargeGlow * 0.12, chatter, 1);
    } else if (activeMood === 'swirl') {
      const pucker = 0.92 + Math.sin(elapsed * 11) * 0.14;
      this.swirlMouth.scale.set(pucker, pucker, 1);
      this.swirlMouth.position.x = Math.cos(elapsed * 9) * 0.03;
    } else if (activeMood === 'rain') {
      this.rainMouth.rotation.z = Math.sin(elapsed * 4.5) * 0.06;
    } else {
      this.smirkMouth.rotation.z = Math.sin(elapsed * 2.8) * 0.04;
    }

    // Orbiting static sparks (slow idle, faster & brighter when zapping or raining)
    const sparkSpeed = 1.2 + (isRaining ? 1.6 : 0) + this.chargeGlow * 6.5;
    this.sparkAngle += dt * sparkSpeed;
    const sparkColorHex = this.chargeGlow > 0.2 ? 0xffffff : isRaining ? 0x7dd3fc : 0xfde047;
    this.sparkMat.color.setHex(sparkColorHex);

    const sparkFlare = 0.85 + (isRaining ? 0.3 : 0) + this.chargeGlow * 0.95;
    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      const a = this.sparkAngle + sp.angleOffset;
      const rOrbit = sp.radius + this.chargeGlow * 0.35 + Math.sin(elapsed * 4.0 + sp.bobPhase) * 0.18;
      sp.mesh.position.set(
        Math.cos(a) * rOrbit,
        sp.yBase + Math.sin(elapsed * 3.4 + sp.bobPhase) * 0.42,
        Math.sin(a) * rOrbit * 0.78
      );
      sp.mesh.rotation.y = elapsed * (2.5 + this.chargeGlow * 6.0) + i;
      sp.mesh.rotation.x = elapsed * 1.8 + i;
      const s = sparkFlare * (1 + Math.sin(elapsed * (isRaining || this.chargeGlow > 0.05 ? 16 : 5) + sp.bobPhase) * 0.18);
      sp.mesh.scale.set(0.85 * s, 1.35 * s, 0.85 * s);
    }

    // Reticle position on ground
    this.reticleGroup.position.set(this.position.x, 0, this.position.z);
    const ringPulse = 1 + Math.sin(elapsed * 5.0) * 0.08;
    this.ringMesh.scale.set(ringPulse, 1, ringPulse);
    this.ringMesh.rotation.y = elapsed * 0.9;
  }
}
