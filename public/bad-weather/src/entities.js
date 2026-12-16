import * as THREE from 'three';
import { buildActorModel } from './characterModels.js';

const CIV_QUIPS_IDLE = [
  'What a lovely day!',
  'I love this town.',
  'Anyone see the forecast?',
  'Coffee time!',
  'Wait... why is that cloud staring?'
];
const CIV_QUIPS_RAIN = [
  'I forgot my umbrella!',
  'My hair!!',
  'Soaking wet!',
  '*opens tiny umbrella*',
  'Free car wash!'
];
const CIV_QUIPS_PANIC = [
  'AAAAAHHH!',
  'NOT MY CABBAGES!',
  'WHO ANGERED THE CLOUD?!',
  'RUN FOR IT!',
  'MOMMY!!'
];
const CIV_QUIPS_ZAP = [
  'ZAP!!',
  'MY EYEBROWS!',
  '1.21 GIGAWATTS!',
  'CRISPY!!',
  '*bzzzzzt*'
];
const CIV_QUIPS_TORNADO = [
  'WHEEEEE!!',
  'I CAN SEE MY HOUSE!',
  'NOT AGAIN!',
  'SPIN CYCLE!!'
];

const ENEMY_QUIPS = {
  marcher: ['Charge!!', 'Take the tower!', 'Storm who?'],
  umbrella: ['Can’t rain on me!', 'Mary Poppins style!', 'Dry as a bone!'],
  rodbot: ['BEEP. ZAP ABSORBED.', 'GROUNDED!', 'SOAK ME TO SHORT CIRCUIT? NO!'],
  buggy: ['VROOOOM!', 'Outta the way!', 'Turbo mode!'],
  dozer: ['CRUSH THE STRONGHOLD!', 'UNSTOPPABLE!', 'BRACE FOR IMPACT!']
};

export class EntityManager {
  constructor(scene, world, audio, bubbleLayer, camera) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.bubbleLayer = bubbleLayer;
    this.camera = camera;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.actors = [];
    this.popups = [];
    this.speechBubbles = [];
    this._projVec = new THREE.Vector3();

    this.onActorKilled = null;
    this.onBuildingDestroyed = null;
    this.onStrongholdHit = null;
  }

  clear() {
    for (const a of this.actors) {
      this.root.remove(a.group);
    }
    this.actors = [];
    this.bubbleLayer.innerHTML = '';
    this.speechBubbles = [];
    this.popups = [];
  }

  spawnCivilians(count = 44) {
    const shirtColors = [0xf87171, 0x60a5fa, 0xfbbf24, 0x34d399, 0xc084fc, 0xf472b6, 0xfb923c];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 70;
      const z = (Math.random() - 0.5) * 52;
      this._createActor('civilian', x, z, shirtColors[i % shirtColors.length]);
    }
  }

  spawnEnemy(type, x, z, waveScale = 1) {
    const actor = this._createActor(type, x, z);
    actor.hp *= waveScale;
    actor.maxHp = actor.hp;
    return actor;
  }

  _createActor(type, x, z, customColor = null) {
    let speed = 3.2;
    let hp = 20;
    let points = 50;
    let scale = 1;

    if (type === 'civilian') {
      speed = 2.6 + Math.random() * 1.3;
      hp = 18;
      points = 40;
    } else if (type === 'marcher') {
      speed = 3.5 + Math.random() * 0.7;
      hp = 22;
      points = 75;
    } else if (type === 'umbrella') {
      speed = 3.2;
      hp = 35;
      points = 100;
    } else if (type === 'rodbot') {
      speed = 2.7;
      hp = 55;
      points = 150;
      scale = 1.15;
    } else if (type === 'buggy') {
      speed = 6.8;
      hp = 32;
      points = 120;
    } else if (type === 'dozer') {
      speed = 1.9;
      hp = 150;
      points = 300;
      scale = 1.55;
    }

    const { group, umbrellaMesh, animParts } = buildActorModel(type, scale, customColor);
    group.position.set(x, 0, z);

    this.root.add(group);
    const actor = {
      id: Math.random().toString(36).slice(2),
      type,
      isEnemy: type !== 'civilian',
      group,
      umbrellaMesh,
      animParts,
      pos: new THREE.Vector3(x, 0, z),
      vel: new THREE.Vector3(),
      wanderTarget: new THREE.Vector3(x + (Math.random() - 0.5) * 16, 0, z + (Math.random() - 0.5) * 16),
      speed,
      hp,
      maxHp: hp,
      points,
      wet: 0,
      burning: 0,
      panicTimer: 0,
      airborne: false,
      tornadoCaptured: null,
      alive: true,
      fled: false,
      quipCooldown: 1 + Math.random() * 6,
      walkPhase: Math.random() * Math.PI * 2
    };
    this.actors.push(actor);
    return actor;
  }

  say(actor, text, style = 'normal', duration = 2.0) {
    if (!actor || !actor.alive) return;
    // Cap visible bubbles so DOM stays fast
    if (this.speechBubbles.length > 18) {
      const oldest = this.speechBubbles.shift();
      oldest.el.remove();
    }
    const existing = this.speechBubbles.find((b) => b.actor === actor);
    if (existing) {
      existing.el.textContent = text;
      existing.el.className = `speech-bubble ${style}`;
      existing.life = duration;
      return;
    }

    const el = document.createElement('div');
    el.className = `speech-bubble ${style}`;
    el.style.display = 'none';
    el.textContent = text;
    this.bubbleLayer.appendChild(el);
    this.speechBubbles.push({ actor, el, life: duration, offsetY: 2.1 });
  }

  spawnPopup(worldPos, text, color = '#facc15', big = false) {
    if (this.popups.length > 26) {
      const oldest = this.popups.shift();
      oldest.el.remove();
    }
    const el = document.createElement('div');
    el.className = `score-popup${big ? ' big' : ''}`;
    el.style.color = color;
    el.style.display = 'none';
    el.textContent = text;
    this.bubbleLayer.appendChild(el);
    this.popups.push({
      pos: worldPos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      el,
      life: 1.05,
      maxLife: 1.05
    });
  }

  damageActor(actor, amount, source = 'zap', knockback = null) {
    if (!actor.alive) return false;

    // Special enemy mechanics!
    if (actor.type === 'rodbot' && source === 'lightning' && actor.wet <= 0) {
      // RodBot absorbs dry lightning!
      this.say(actor, 'ZAP ABSORBED! SOAK ME FIRST!', 'alert', 2.0);
      this.spawnPopup(actor.pos, 'ABSORBED!', '#38bdf8');
      return false;
    }
    if (actor.type === 'rodbot' && source === 'lightning' && actor.wet > 0) {
      amount *= 2.5;
      this.say(actor, 'SHORT CIRCUIT!!', 'zap', 1.8);
    }

    if (actor.type === 'umbrella' && source === 'rain') {
      return false;
    }

    actor.hp -= amount;
    actor.panicTimer = 4.5;

    if (knockback) {
      actor.vel.add(knockback);
      if (knockback.y > 4) actor.airborne = true;
    }

    if (source === 'lightning') {
      this.say(actor, CIV_QUIPS_ZAP[Math.floor(Math.random() * CIV_QUIPS_ZAP.length)], 'zap', 1.7);
    } else if (source === 'fire') {
      actor.burning = Math.max(actor.burning, 4.0);
      this.say(actor, 'HOT HOT HOT!', 'fire', 1.6);
    }

    if (actor.hp <= 0) {
      this.killActor(actor, source);
      return true;
    }
    return false;
  }

  killActor(actor, source = 'zap') {
    if (!actor.alive) return;
    actor.alive = false;
    this.root.remove(actor.group);
    if (this.onActorKilled) {
      this.onActorKilled(actor, source);
    }
  }

  damageBuilding(b, amount, source = 'impact') {
    if (b.destroyed) return;
    b.hp -= amount;
    b.shake = 0.8;

    if (source === 'fire' || (source === 'lightning' && b.wet <= 0 && Math.random() < 0.72)) {
      if (b.wet <= 0) b.burning = Math.max(b.burning, 6.5);
    }

    if (b.hp <= 0) {
      b.destroyed = true;
      b.burning = 0;
      // Flatten building into smoking rubble visually
      b.group.scale.set(1.08, 0.16, 1.08);
      if (b.bodyMat) b.bodyMat.color.setHex(0x334155);
      this.world.addScorchMark(b.pos.x, b.pos.z, Math.max(b.w, b.d) * 0.75);
      if (this.onBuildingDestroyed) {
        this.onBuildingDestroyed(b, source);
      }
    }
  }

  update(dt, elapsed, mode) {
    const stronghold = this.world.stronghold;

    for (let i = this.actors.length - 1; i >= 0; i--) {
      const a = this.actors[i];
      if (!a.alive) {
        this.actors.splice(i, 1);
        continue;
      }

      if (a.wet > 0) a.wet = Math.max(0, a.wet - dt);
      if (a.burning > 0) {
        a.burning -= dt;
        a.hp -= 12 * dt;
        if (a.wet > 0) a.burning = 0;
        if (a.hp <= 0) {
          this.killActor(a, 'fire');
          continue;
        }
      }

      if (a.umbrellaMesh && a.type === 'civilian') {
        a.umbrellaMesh.visible = a.wet > 0.2 && !a.airborne && !a.tornadoCaptured;
      }

      // Tornado capture handled by powers.js
      if (a.tornadoCaptured) {
        continue;
      }

      // Airborne physics
      if (a.airborne) {
        a.vel.y -= 26 * dt;
        a.pos.addScaledVector(a.vel, dt);
        a.group.rotation.x += dt * 7;
        a.group.rotation.z += dt * 5;
        if (a.pos.y <= 0) {
          a.pos.y = 0;
          a.group.rotation.set(0, a.group.rotation.y, 0);
          if (Math.abs(a.vel.y) > 13) {
            this.killActor(a, 'fall');
            continue;
          }
          a.airborne = false;
          a.vel.set(0, 0, 0);
        }
        a.group.position.copy(a.pos);
        continue;
      }

      // Wind push
      if (this.world.windTimer > 0) {
        const resistance = a.type === 'dozer' ? 0.25 : a.type === 'umbrella' ? 1.65 : 1.0;
        a.pos.x += this.world.windVector.x * 10 * resistance * dt;
        a.pos.z += this.world.windVector.y * 10 * resistance * dt;
      }

      // Check ocean ring-out!
      if (a.pos.x > 43 || a.pos.x < -45 || Math.abs(a.pos.z) > 34) {
        this.spawnPopup(a.pos, 'SPLASH!', '#38bdf8');
        this.killActor(a, 'ocean');
        continue;
      }

      // Movement AI
      if (a.isEnemy && stronghold) {
        const toGoal = new THREE.Vector3().subVectors(stronghold.pos, a.pos);
        const dist = toGoal.length();
        if (dist < 6.4) {
          // Attack stronghold!
          const dmg = a.type === 'dozer' ? 18 : a.type === 'buggy' ? 10 : 6;
          if (this.onStrongholdHit) this.onStrongholdHit(dmg, a);
          this.killActor(a, 'stronghold_hit');
          continue;
        }
        toGoal.normalize();
        const wetSlow = a.wet > 0 && a.type !== 'umbrella' ? 0.68 : 1.0;
        a.pos.addScaledVector(toGoal, a.speed * wetSlow * dt);
        a.group.rotation.y = Math.atan2(toGoal.x, toGoal.z);
      } else {
        // Civilian wandering / panicking
        if (a.panicTimer > 0) a.panicTimer -= dt;
        const moveSpeed = a.panicTimer > 0 ? a.speed * 1.85 : a.speed;
        const toTarget = new THREE.Vector3().subVectors(a.wanderTarget, a.pos);
        if (toTarget.lengthSq() < 2.2) {
          a.wanderTarget.set(
            THREE.MathUtils.clamp(a.pos.x + (Math.random() - 0.5) * 24, -38, 38),
            0,
            THREE.MathUtils.clamp(a.pos.z + (Math.random() - 0.5) * 22, -28, 28)
          );
        } else {
          toTarget.normalize();
          a.pos.addScaledVector(toTarget, moveSpeed * dt);
          a.group.rotation.y = Math.atan2(toTarget.x, toTarget.z);
        }
      }

      // Walk bounce & part animations
      a.walkPhase += dt * (a.panicTimer > 0 ? 15 : 9);
      const bounce = a.type === 'buggy' || a.type === 'dozer' ? 0 : Math.abs(Math.sin(a.walkPhase)) * 0.16;
      a.group.position.set(a.pos.x, bounce, a.pos.z);

      const parts = a.animParts;
      if (parts) {
        const panicking = a.panicTimer > 0;
        const legSwing = Math.sin(a.walkPhase) * (panicking ? 0.9 : 0.62);
        if (parts.leftLeg) parts.leftLeg.rotation.x = legSwing;
        if (parts.rightLeg) parts.rightLeg.rotation.x = -legSwing;

        if (parts.leftArm || parts.rightArm) {
          if (panicking) {
            if (parts.leftArm) {
              parts.leftArm.rotation.x = -2.45 + Math.sin(a.walkPhase * 1.4) * 0.35;
              parts.leftArm.rotation.z = 0.38 + Math.sin(a.walkPhase * 1.1) * 0.28;
            }
            if (parts.rightArm) {
              parts.rightArm.rotation.x = -2.45 + Math.cos(a.walkPhase * 1.4) * 0.35;
              parts.rightArm.rotation.z = -0.38 - Math.cos(a.walkPhase * 1.1) * 0.28;
            }
          } else {
            const leftBase = parts.leftArmRestX || 0;
            const rightBase = parts.rightArmRestX || 0;
            if (parts.leftArm) {
              parts.leftArm.rotation.x = leftBase - legSwing * 0.8;
              parts.leftArm.rotation.z = 0;
            }
            if (parts.rightArm) {
              parts.rightArm.rotation.x = rightBase + legSwing * (parts.rightArmRestX ? 0.3 : 0.8);
              parts.rightArm.rotation.z = 0;
            }
          }
        }

        if (parts.wheels) {
          const wetSlow = a.wet > 0 ? 0.68 : 1.0;
          const wheelSpin = dt * a.speed * wetSlow * 2.4;
          for (const w of parts.wheels) {
            w.rotation.x += wheelSpin;
          }
        }

        if (parts.rodOrb) {
          parts.rodOrb.rotation.y += dt * 3.2;
          const orbPulse = 1 + Math.sin(elapsed * 7 + a.walkPhase) * 0.18;
          parts.rodOrb.scale.setScalar(orbPulse);
        }

        if (parts.beacon) {
          parts.beacon.rotation.y += dt * 7.5;
          const beaconPulse = 0.9 + Math.abs(Math.sin(elapsed * 8)) * 0.32;
          parts.beacon.scale.setScalar(beaconPulse);
        }
      }

      // Ambient speech bubbles
      a.quipCooldown -= dt;
      if (a.quipCooldown <= 0) {
        a.quipCooldown = 6 + Math.random() * 10;
        if (Math.random() < 0.35) {
          if (a.isEnemy) {
            const list = ENEMY_QUIPS[a.type] || ENEMY_QUIPS.marcher;
            this.say(a, list[Math.floor(Math.random() * list.length)], 'enemy', 1.8);
          } else if (a.panicTimer > 0) {
            this.say(a, CIV_QUIPS_PANIC[Math.floor(Math.random() * CIV_QUIPS_PANIC.length)], 'alert', 1.8);
          } else if (a.wet > 0) {
            this.say(a, CIV_QUIPS_RAIN[Math.floor(Math.random() * CIV_QUIPS_RAIN.length)], 'rain', 1.8);
          } else if (mode === 'rampage' || mode === 'sandbox') {
            this.say(a, CIV_QUIPS_IDLE[Math.floor(Math.random() * CIV_QUIPS_IDLE.length)], 'normal', 1.8);
          }
        }
      }
    }

    this._updateDOMOverlays(dt);
  }

  _updateDOMOverlays(dt) {
    const w = window.innerWidth;
    const h = window.innerHeight;

    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      const b = this.speechBubbles[i];
      b.life -= dt;
      if (b.life <= 0 || !b.actor.alive) {
        b.el.remove();
        this.speechBubbles.splice(i, 1);
        continue;
      }
      this._projVec.copy(b.actor.group.position);
      this._projVec.y += b.offsetY;
      this._projVec.project(this.camera);
      if (this._projVec.z > 1) {
        b.el.style.display = 'none';
      } else {
        b.el.style.display = 'block';
        const sx = (this._projVec.x * 0.5 + 0.5) * w;
        const sy = (-this._projVec.y * 0.5 + 0.5) * h;
        b.el.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        b.el.style.opacity = Math.min(1, b.life * 2.5);
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.pos.y += dt * 3.5;
      if (p.life <= 0) {
        p.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      this._projVec.copy(p.pos).project(this.camera);
      if (this._projVec.z > 1) {
        p.el.style.display = 'none';
      } else {
        p.el.style.display = 'block';
        const sx = (this._projVec.x * 0.5 + 0.5) * w;
        const sy = (-this._projVec.y * 0.5 + 0.5) * h;
        p.el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        p.el.style.opacity = Math.min(1, (p.life / p.maxLife) * 1.4);
      }
    }
  }
}
