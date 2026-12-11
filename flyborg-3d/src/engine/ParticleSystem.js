import * as THREE from 'three';

export class ParticleSystem {
  constructor(fxGroup) {
    this.fxGroup = fxGroup;
    this.particles = [];
    this.beams = [];
    this.rings = [];
    this.sharedBox = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.sharedSphere = new THREE.SphereGeometry(0.25, 6, 6);
    this.sharedRing = new THREE.RingGeometry(0.4, 0.75, 20);
  }

  clear() {
    this.particles.forEach((p) => this.fxGroup.remove(p.mesh));
    this.beams.forEach((b) => this.fxGroup.remove(b.mesh));
    this.rings.forEach((r) => this.fxGroup.remove(r.mesh));
    this.particles = [];
    this.beams = [];
    this.rings = [];
  }

  burst(pos, color = 0x00f0ff, count = 12, speed = 7, life = 0.45, scale = 1) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sharedBox, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(scale * (0.6 + Math.random() * 0.7));
      this.fxGroup.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        mesh,
        vx: Math.cos(theta) * spd,
        vy: 2 + Math.random() * speed * 0.7,
        vz: Math.sin(theta) * spd,
        life,
        maxLife: life,
        gravity: 16,
      });
    }
  }

  ring(pos, color = 0x00f0ff, maxRadius = 4, duration = 0.35) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(this.sharedRing, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, Math.max(0.08, pos.y + 0.08), pos.z);
    this.fxGroup.add(mesh);
    this.rings.push({ mesh, maxRadius, life: duration, maxLife: duration });
  }

  lightningBeam(start, end, color = 0x00f0ff, duration = 0.16) {
    const points = [];
    const segs = 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(start, end, t);
      if (i > 0 && i < segs) {
        p.x += (Math.random() - 0.5) * 0.85;
        p.y += (Math.random() - 0.5) * 0.5;
        p.z += (Math.random() - 0.5) * 0.85;
      }
      points.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
    const mesh = new THREE.Line(geo, mat);
    this.fxGroup.add(mesh);
    this.beams.push({ mesh, life: duration, maxLife: duration });
  }

  tongueLine(start, end, color = 0xff5599, duration = 0.12) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
    const mesh = new THREE.Line(geo, mat);
    this.fxGroup.add(mesh);
    this.beams.push({ mesh, life: duration, maxLife: duration });
  }

  poisonPuff(pos, color = 0xcc22ff, life = 1.6) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.45,
    });
    const mesh = new THREE.Mesh(this.sharedSphere, mat);
    mesh.position.set(pos.x, Math.max(0.3, pos.y + 0.3), pos.z);
    mesh.scale.setScalar(1.8);
    this.fxGroup.add(mesh);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.8,
      vy: 0.45,
      vz: (Math.random() - 0.5) * 0.8,
      life,
      maxLife: life,
      gravity: 0,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 4;
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.fxGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mesh.material.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      b.mesh.material.opacity = b.life / b.maxLife;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.fxGroup.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      const s = 0.5 + prog * r.maxRadius;
      r.mesh.scale.set(s, s, 1);
      r.mesh.material.opacity = (1 - prog) * 0.9;
    }
  }
}
