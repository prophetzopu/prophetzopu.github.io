import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { disposeObject } from './Resources.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b10);
    this.scene.fog = new THREE.FogExp2(0x060b10, 0.016);

    this.isMobile =
      typeof window !== 'undefined' &&
      ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(
      54,
      aspect,
      0.1,
      520
    );
    this._updateCameraFov(aspect);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      // Desktop renders through the composer (MSAA is applied on its render targets), so the
      // default framebuffer AA would be wasted. Mobile uses the direct path and needs it.
      antialias: this.isMobile,
      powerPreference: 'high-performance',
    });
    this._applyPixelRatio();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Post-processing with half-res UnrealBloom (75% less GPU fragment work) + direct fast-path toggle
    this.bloomEnabled = !this.isMobile;
    this.composer = new EffectComposer(this.renderer);
    this.composer.renderTarget1.samples = 4;
    this.composer.renderTarget2.samples = 4;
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
    this.dirLight.shadow.camera.far = 110;
    const d = 34;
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
    this.qualityLevel = 0;
    this.autoQuality = true;
    this._prScale = 1;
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

    this._onResizeBound = () => this.onResize();
    window.addEventListener('resize', this._onResizeBound);
    window.addEventListener('orientationchange', this._onResizeBound);
    window.visualViewport?.addEventListener('resize', this._onResizeBound);
  }

  // Cap pixel ratio by device class and total pixel budget (keeps 4K/HiDPI displays playable).
  _applyPixelRatio() {
    const cap = (this.isMobile ? 1.25 : 1.5) * (this._prScale || 1);
    const dpr = window.devicePixelRatio || 1;
    const budget = (this.isMobile ? 1.6e6 : 3.2e6) * (this._prScale || 1) * (this._prScale || 1);
    const area = Math.max(1, window.innerWidth * window.innerHeight);
    const pr = Math.max(0.75, Math.min(dpr, cap, Math.sqrt(budget / area)));
    if (Math.abs(pr - (this._pr || 0)) > 0.01) {
      this._pr = pr;
      this.renderer.setPixelRatio(pr);
      this.composer?.setPixelRatio(pr);
    }
  }

  _updateCameraFov(aspect) {
    this.camera.fov = aspect < 1 ? Math.min(74, 54 + (1 - aspect) * 32) : 54;
    this.camera.updateProjectionMatrix();
  }

  _createBackdrop() {
    const count = 540;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 260;
      positions[i * 3 + 1] = Math.random() * 65 - 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 260;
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
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this._updateCameraFov(aspect);
    this._applyPixelRatio();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  // ---- Adaptive quality: 0 = full, 1 = no bloom, 2 = no shadows, 3 = reduced resolution ----
  setQualityLevel(level) {
    level = Math.max(0, Math.min(3, level | 0));
    this.qualityLevel = level;
    this.bloomEnabled = !this.isMobile && level < 1;
    this.dirLight.castShadow = !this.isMobile && level < 2;
    this._prScale = level >= 3 ? 0.75 : 1;
    this._pr = 0;
    this._applyPixelRatio();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    return level;
  }

  /** Feed real frame times (ms) while playing; steps quality down/up with hysteresis. */
  updateAdaptiveQuality(frameMs, nowMs) {
    if (!this.autoQuality) return;
    this._emaMs = this._emaMs ? this._emaMs * 0.95 + frameMs * 0.05 : frameMs;
    if (!this._aqSince) this._aqSince = nowMs;
    if (nowMs - this._aqSince < 2500) return; // warm-up / settle after each change

    const maxLevel = this.isMobile ? 3 : 3;
    if (this._emaMs > 25 && this.qualityLevel < maxLevel) {
      // A drop shortly after raising quality means the higher tier is too heavy: stop trying.
      if (this._lastUp && nowMs - this._lastUp < 20000) this._upLocked = true;
      this.setQualityLevel(this.qualityLevel + 1);
      this._aqSince = nowMs;
      this._emaMs = 0;
      this._goodSince = 0;
    } else if (this._emaMs < 17.5 && this.qualityLevel > this._minLevel() && !this._upLocked) {
      if (!this._goodSince) this._goodSince = nowMs;
      if (nowMs - this._goodSince > 10000) {
        this.setQualityLevel(this.qualityLevel - 1);
        this._lastUp = nowMs;
        this._aqSince = nowMs;
        this._emaMs = 0;
        this._goodSince = 0;
      }
    } else {
      this._goodSince = 0;
    }
  }

  _minLevel() {
    return this.isMobile ? 2 : 0;
  }

  toggleBloom() {
    this.autoQuality = false; // manual choice overrides auto quality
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
        const obj = g.children[g.children.length - 1];
        g.remove(obj);
        disposeObject(obj);
      }
    };
    clearGroup(this.worldGroup);
    clearGroup(this.entityGroup);
    clearGroup(this.fxGroup);
  }

  updateCamera(dt, targetPos, sideLeadX = 0) {
    const desiredPos = this._desiredPos;
    const lookTarget = this._lookTarget.set(targetPos.x, targetPos.y + 0.8, targetPos.z);

    if (this.camMode === 'sidescroll') {
      desiredPos.set(targetPos.x + sideLeadX, targetPos.y + 5.2, targetPos.z + 21);
      lookTarget.set(targetPos.x + sideLeadX * 0.65, targetPos.y + 2.4, targetPos.z);
    } else if (this.camMode === 'isometric') {
      desiredPos.set(targetPos.x + 17, targetPos.y + 18.5, targetPos.z + 17);
    } else if (this.camMode === 'flight') {
      desiredPos.set(targetPos.x, targetPos.y + 25, targetPos.z + 24);
    } else {
      // Action 3/4 Top-Down with open horizon sightline
      desiredPos.set(targetPos.x, targetPos.y + 19.2, targetPos.z + 18.5);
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
