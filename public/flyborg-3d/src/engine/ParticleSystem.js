import * as THREE from 'three';
import { getSharedGeometry } from './Resources.js';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Fixed-capacity pool of particles drawn with a single InstancedMesh (1 draw call).
 * Fading is done by shrinking, so no per-particle material is needed.
 */
class InstancedParticlePool {
  constructor(geometry, material, max, spin = true) {
    this.max = max;
    this.spin = spin;
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.frustumCulled = false;
    this.mesh.userData.shared = true; // never disposed by scene clears (re-attached in ParticleSystem.clear)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, _color.set(0xffffff)); // allocate instanceColor
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);

    this.alive = new Uint8Array(max);
    this.px = new Float32Array(max);
    this.py = new Float32Array(max);
    this.pz = new Float32Array(max);
    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.vz = new Float32Array(max);
    this.rx = new Float32Array(max);
    this.ry = new Float32Array(max);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.scale0 = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.cursor = 0;
    this.active = 0;
    this.reset();
  }

  reset() {
    this.alive.fill(0);
    this.active = 0;
    this.cursor = 0;
    _dummy.position.set(0, -999, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(0);
    _dummy.updateMatrix();
    for (let i = 0; i < this.max; i++) this.mesh.setMatrixAt(i, _dummy.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  spawn(x, y, z, vx, vy, vz, life, scale, gravity, color) {
    let i = -1;
    for (let k = 0; k < this.max; k++) {
      const c = (this.cursor + k) % this.max;
      if (!this.alive[c]) {
        i = c;
        break;
      }
    }
    if (i === -1) i = this.cursor; // pool full: recycle oldest-ish slot
    this.cursor = (i + 1) % this.max;
    if (!this.alive[i]) this.active++;
    this.alive[i] = 1;
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.rx[i] = 0;
    this.ry[i] = 0;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.scale0[i] = scale;
    this.gravity[i] = gravity;
    this.mesh.setColorAt(i, _color.set(color));
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    if (this.active === 0) return;
    for (let i = 0; i < this.max; i++) {
      if (!this.alive[i]) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.alive[i] = 0;
        this.active--;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      this.vy[i] -= this.gravity[i] * dt;
      this.px[i] += this.vx[i] * dt;
      this.py[i] = Math.max(0.05, this.py[i] + this.vy[i] * dt);
      this.pz[i] += this.vz[i] * dt;
      const f = this.life[i] / this.maxLife[i];
      _dummy.position.set(this.px[i], this.py[i], this.pz[i]);
      if (this.spin) {
        this.rx[i] += dt * 5;
        this.ry[i] += dt * 4;
        _dummy.rotation.set(this.rx[i], this.ry[i], 0);
      }
      _dummy.scale.setScalar(this.scale0[i] * (0.25 + 0.75 * f));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const MAX_RINGS = 16;
const MAX_BEAMS = 24;
const BEAM_PTS = 7;

export class ParticleSystem {
  constructor(fxGroup) {
    this.fxGroup = fxGroup;

    const box = getSharedGeometry('fx-box', () => new THREE.BoxGeometry(0.22, 0.22, 0.22));
    const sphere = getSharedGeometry('fx-sphere', () => new THREE.SphereGeometry(0.25, 6, 6));
    this.sharedRing = getSharedGeometry('fx-ring', () => new THREE.RingGeometry(0.4, 0.75, 20));

    const boxMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    boxMat.userData.shared = true;
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
    puffMat.userData.shared = true;
    this.sparks = new InstancedParticlePool(box, boxMat, 640, true);
    this.puffs = new InstancedParticlePool(sphere, puffMat, 96, false);

    // Pooled rings (one mesh + material each, reused)
    this.rings = [];
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0 });
      mat.userData.shared = true;
      const mesh = new THREE.Mesh(this.sharedRing, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.userData.shared = true;
      this.rings.push({ mesh, active: false, maxRadius: 1, life: 0, maxLife: 1 });
    }

    // Pooled beams (preallocated line geometry, updated in place)
    this.beams = [];
    for (let i = 0; i < MAX_BEAMS; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BEAM_PTS * 3), 3));
      geo.userData.shared = true;
      const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      mat.userData.shared = true;
      const mesh = new THREE.Line(geo, mat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.beams.push({ mesh, active: false, life: 0, maxLife: 1 });
    }
    this._beamCursor = 0;
    this._ringCursor = 0;

    this._attach();
  }

  _attach() {
    const add = (o) => {
      if (o.parent !== this.fxGroup) this.fxGroup.add(o);
    };
    add(this.sparks.mesh);
    add(this.puffs.mesh);
    this.rings.forEach((r) => add(r.mesh));
    this.beams.forEach((b) => add(b.mesh));
  }

  /** Reset all effects. Re-attaches pooled objects (scene clears detach them). */
  clear() {
    this.sparks.reset();
    this.puffs.reset();
    this.rings.forEach((r) => {
      r.active = false;
      r.mesh.visible = false;
    });
    this.beams.forEach((b) => {
      b.active = false;
      b.mesh.visible = false;
    });
    this._attach();
  }

  burst(pos, color = 0x00f0ff, count = 12, speed = 7, life = 0.45, scale = 1) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.sparks.spawn(
        pos.x, pos.y, pos.z,
        Math.cos(theta) * spd,
        2 + Math.random() * speed * 0.7,
        Math.sin(theta) * spd,
        life,
        scale * (0.6 + Math.random() * 0.7),
        16,
        color
      );
    }
  }

  ring(pos, color = 0x00f0ff, maxRadius = 4, duration = 0.35) {
    let r = this.rings.find((x) => !x.active);
    if (!r) {
      r = this.rings[this._ringCursor];
      this._ringCursor = (this._ringCursor + 1) % MAX_RINGS;
    }
    r.active = true;
    r.maxRadius = maxRadius;
    r.life = duration;
    r.maxLife = duration;
    r.mesh.material.color.set(color);
    r.mesh.material.opacity = 0.9;
    r.mesh.position.set(pos.x, Math.max(0.08, pos.y + 0.08), pos.z);
    r.mesh.scale.set(0.5, 0.5, 1);
    r.mesh.visible = true;
  }

  _acquireBeam(color, duration) {
    let b = this.beams.find((x) => !x.active);
    if (!b) {
      b = this.beams[this._beamCursor];
      this._beamCursor = (this._beamCursor + 1) % MAX_BEAMS;
    }
    b.active = true;
    b.life = duration;
    b.maxLife = duration;
    b.mesh.material.color.set(color);
    b.mesh.material.opacity = 1;
    b.mesh.visible = true;
    return b;
  }

  lightningBeam(start, end, color = 0x00f0ff, duration = 0.16) {
    const b = this._acquireBeam(color, duration);
    const pos = b.mesh.geometry.attributes.position;
    const arr = pos.array;
    const segs = BEAM_PTS - 1;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      let x = start.x + (end.x - start.x) * t;
      let y = start.y + (end.y - start.y) * t;
      let z = start.z + (end.z - start.z) * t;
      if (i > 0 && i < segs) {
        x += (Math.random() - 0.5) * 0.85;
        y += (Math.random() - 0.5) * 0.5;
        z += (Math.random() - 0.5) * 0.85;
      }
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    pos.needsUpdate = true;
    b.mesh.geometry.setDrawRange(0, BEAM_PTS);
  }

  tongueLine(start, end, color = 0xff5599, duration = 0.12) {
    const b = this._acquireBeam(color, duration);
    const pos = b.mesh.geometry.attributes.position;
    const arr = pos.array;
    arr[0] = start.x; arr[1] = start.y; arr[2] = start.z;
    arr[3] = end.x; arr[4] = end.y; arr[5] = end.z;
    pos.needsUpdate = true;
    b.mesh.geometry.setDrawRange(0, 2);
  }

  poisonPuff(pos, color = 0xcc22ff, life = 1.6) {
    this.puffs.spawn(
      pos.x, Math.max(0.3, pos.y + 0.3), pos.z,
      (Math.random() - 0.5) * 0.8,
      0.45,
      (Math.random() - 0.5) * 0.8,
      life,
      1.8,
      0,
      color
    );
  }

  update(dt) {
    this.sparks.update(dt);
    this.puffs.update(dt);

    for (const b of this.beams) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      b.mesh.material.opacity = b.life / b.maxLife;
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      const s = 0.5 + prog * r.maxRadius;
      r.mesh.scale.set(s, s, 1);
      r.mesh.material.opacity = (1 - prog) * 0.9;
    }
  }
}
