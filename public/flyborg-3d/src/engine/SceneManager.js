import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b10);
    this.scene.fog = new THREE.FogExp2(0x060b10, 0.016);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      260
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Post-processing with half-res UnrealBloom (75% less GPU fragment work) + direct fast-path toggle
    this.bloomEnabled = true;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5))),
      0.42, // strength
      0.45, // radius
      0.72  // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // World layer containers
    this.worldGroup = new THREE.Group();
    this.entityGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.entityGroup, this.fxGroup);

    // Core lighting
    this.ambientLight = new THREE.AmbientLight(0x88bbee, 0.85);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xdff6ff, 1.55);
    this.dirLight.position.set(16, 32, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(512, 512);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 90;
    const d = 28;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.playerLight = new THREE.PointLight(0x00f0ff, 2.2, 16);
    this.playerLight.position.set(0, 3, 0);
    this.scene.add(this.playerLight);

    // Starfield / atmospheric dust backdrop
    this.backdropParticles = this._createBackdrop();
    this.scene.add(this.backdropParticles);

    // Camera state
    this.camMode = 'topdown'; // 'topdown' | 'sidescroll' | 'isometric' | 'flight'
    this.camTarget = new THREE.Vector3(0, 0, 0);
    this.camCurrentPos = new THREE.Vector3(0, 22, 15);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.cameraRollOffset = 0;

    // Aim raycasting
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.sidePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    // Reusable scratch vectors (avoid per-frame GC allocations)
    this._desiredPos = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._ndcVec = new THREE.Vector2();
    this._aimHit = new THREE.Vector3();
    this._projVec = new THREE.Vector3();

    window.addEventListener('resize', () => this.onResize());
  }

  _createBackdrop() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = Math.random() * 45 - 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.25,
      transparent: true,
      opacity: 0.55,
    });
    return new THREE.Points(geo, mat);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  toggleBloom() {
    this.bloomEnabled = !this.bloomEnabled;
    return this.bloomEnabled;
  }

  setBiomeAtmosphere({ bg = 0x060b10, fogDensity = 0.015, ambient = 0x88bbee, particleColor = 0x00f0ff, bloom = 0.42 }) {
    this.scene.background.setHex(bg);
    this.scene.fog.color.setHex(bg);
    this.scene.fog.density = fogDensity;
    this.ambientLight.color.setHex(ambient);
    this.backdropParticles.material.color.setHex(particleColor);
    this.bloomPass.strength = bloom;
  }

  setCameraMode(mode) {
    this.camMode = mode;
  }

  addShake(intensity = 0.45, duration = 0.18) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  clearDynamicGroups() {
    const clearGroup = (g) => {
      while (g.children.length > 0) {
        const obj = g.children.pop();
        g.remove(obj);
      }
    };
    clearGroup(this.worldGroup);
    clearGroup(this.entityGroup);
    clearGroup(this.fxGroup);
  }

  updateCamera(dt, targetPos) {
    const desiredPos = this._desiredPos;
    const lookTarget = this._lookTarget.set(targetPos.x, targetPos.y + 0.8, targetPos.z);

    if (this.camMode === 'sidescroll') {
      desiredPos.set(targetPos.x + 2.5, targetPos.y + 4.8, targetPos.z + 20);
      lookTarget.set(targetPos.x + 1.5, targetPos.y + 2.2, targetPos.z);
    } else if (this.camMode === 'isometric') {
      desiredPos.set(targetPos.x + 16, targetPos.y + 18, targetPos.z + 16);
    } else if (this.camMode === 'flight') {
      desiredPos.set(targetPos.x, targetPos.y + 24, targetPos.z + 19);
    } else {
      // Action 3/4 Top-Down
      desiredPos.set(targetPos.x, targetPos.y + 21, targetPos.z + 14.5);
    }

    const lerpRate = 1 - Math.exp(-8 * dt);
    this.camCurrentPos.lerp(desiredPos, lerpRate);
    this.camTarget.lerp(lookTarget, lerpRate);

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      if (this.shakeTime <= 0) this.shakeIntensity = 0;
    }

    this.camera.position.set(
      this.camCurrentPos.x + sx,
      this.camCurrentPos.y + sy,
      this.camCurrentPos.z
    );
    this.camera.lookAt(this.camTarget);
    if (this.cameraRollOffset !== 0) {
      this.camera.rotation.z += this.cameraRollOffset;
    }

    // Keep shadow camera & player light tracking player
    this.dirLight.position.set(targetPos.x + 14, targetPos.y + 28, targetPos.z + 12);
    this.dirLight.target.position.copy(targetPos);
    this.playerLight.position.set(targetPos.x, targetPos.y + 3.2, targetPos.z);

    // Drift atmospheric particles gently
    this.backdropParticles.position.x = targetPos.x * 0.35;
    this.backdropParticles.position.z = targetPos.z * 0.35;
    this.backdropParticles.rotation.y += dt * 0.02;
  }

  getAimPoint(ndcX, ndcY, playerPos) {
    this._ndcVec.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndcVec, this.camera);
    const hit = this._aimHit;
    if (this.camMode === 'sidescroll') {
      this.sidePlane.constant = -playerPos.z;
      if (this.raycaster.ray.intersectPlane(this.sidePlane, hit)) {
        return hit;
      }
    } else {
      this.groundPlane.constant = -(playerPos.y + 0.5);
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
        return hit;
      }
    }
    return hit.set(playerPos.x, playerPos.y, playerPos.z - 5);
  }

  projectToScreen(worldPos) {
    const v = this._projVec.copy(worldPos).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z < 1,
    };
  }

  render() {
    if (this.bloomEnabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
