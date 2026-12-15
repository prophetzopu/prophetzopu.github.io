import * as THREE from 'three';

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

    this._buildMesh();
    this._buildReticle();
    scene.add(this.group);
    scene.add(this.reticleGroup);
  }

  _buildMesh() {
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this.cloudMat = new THREE.MeshStandardMaterial({
      color: this.baseColor,
      roughness: 0.85,
      metalness: 0.05,
      emissive: new THREE.Color(0x111827),
      emissiveIntensity: 0.35
    });

    const puffSpecs = [
      [0, 0.3, 0, 2.35],
      [-2.0, 0.0, 0.3, 1.75],
      [2.0, 0.05, -0.2, 1.8],
      [-1.1, 1.15, -0.5, 1.55],
      [1.15, 1.1, 0.45, 1.6],
      [0.1, 1.45, 0.1, 1.7],
      [-0.8, -0.2, -1.35, 1.4],
      [0.9, -0.15, 1.35, 1.45],
      [-2.8, -0.35, -0.4, 1.15],
      [2.85, -0.3, 0.4, 1.2]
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

    // Expressive cartoon eyes + angry brows on front-bottom (+Z)
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, 0.15, 2.22);
    this.bodyGroup.add(eyeGroup);
    this.eyeGroup = eyeGroup;

    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

    const eyeGeo = new THREE.SphereGeometry(0.34, 12, 12);
    const pupilGeo = new THREE.SphereGeometry(0.18, 10, 10);
    const browGeo = new THREE.BoxGeometry(0.75, 0.16, 0.16);

    this.leftEye = new THREE.Mesh(eyeGeo, scleraMat);
    this.leftEye.position.set(-0.68, 0, 0);
    this.leftEye.scale.set(1, 1.15, 0.55);

    this.rightEye = new THREE.Mesh(eyeGeo, scleraMat);
    this.rightEye.position.set(0.68, 0, 0);
    this.rightEye.scale.set(1, 1.15, 0.55);

    this.leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    this.leftPupil.position.set(-0.68, -0.04, 0.14);
    this.rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    this.rightPupil.position.set(0.68, -0.04, 0.14);

    this.leftBrow = new THREE.Mesh(browGeo, browMat);
    this.leftBrow.position.set(-0.68, 0.42, 0.16);
    this.leftBrow.rotation.z = -0.28;

    this.rightBrow = new THREE.Mesh(browGeo, browMat);
    this.rightBrow.position.set(0.68, 0.42, 0.16);
    this.rightBrow.rotation.z = 0.28;

    eyeGroup.add(this.leftEye, this.rightEye, this.leftPupil, this.rightPupil, this.leftBrow, this.rightBrow);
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
    if (this.chargeGlow > 0.01) {
      this.cloudMat.color.copy(this.currentColor).lerp(this.zapColor, this.chargeGlow * 0.65);
      this.cloudMat.emissive.setHex(0xf59e0b);
      this.cloudMat.emissiveIntensity = 0.25 + this.chargeGlow * 1.1;
      this.coreLight.color.setHex(0xfde047);
      this.coreLight.intensity = 2.0 + this.chargeGlow * 8.0;
    } else {
      this.cloudMat.color.copy(this.currentColor);
      this.cloudMat.emissive.setHex(isRaining ? 0x1e3a8a : 0x0f172a);
      this.cloudMat.emissiveIntensity = isRaining ? 0.45 : 0.25;
      this.coreLight.color.setHex(isRaining ? 0x38bdf8 : 0x60a5fa);
      this.coreLight.intensity = isRaining ? 2.4 : 1.2;
    }

    // Face animations
    const browAngle = this.mood === 'zap' ? -0.5 : isRaining ? -0.15 : -0.3;
    this.leftBrow.rotation.z = browAngle;
    this.rightBrow.rotation.z = -browAngle;
    const eyeScaleY = this.mood === 'zap' ? 1.35 : 1.15;
    this.leftEye.scale.y = eyeScaleY;
    this.rightEye.scale.y = eyeScaleY;

    // Reticle position on ground
    this.reticleGroup.position.set(this.position.x, 0, this.position.z);
    const ringPulse = 1 + Math.sin(elapsed * 5.0) * 0.08;
    this.ringMesh.scale.set(ringPulse, 1, ringPulse);
    this.ringMesh.rotation.y = elapsed * 0.9;
  }
}
