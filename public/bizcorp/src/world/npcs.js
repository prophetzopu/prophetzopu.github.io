import { GAME_CONFIG } from '../config.js';
import { ZONE_WAYPOINTS, isWalkablePixel } from './mapData.js';

const T = GAME_CONFIG.TILE_SIZE;

const NPC_HOME_COORDS = {
  brenda: { x: 10.5 * T, y: 13.5 * T, facing: [0, 1] },
  chad: { x: 24.5 * T, y: 7.5 * T, facing: [0, -1] },
  karen: { x: 36.5 * T, y: 6.5 * T, facing: [0, 1] },
  derek: { x: 8 * T, y: 4.8 * T, facing: [0, -1] },
  gary: { x: 13 * T, y: 4.8 * T, facing: [0, -1] },
  mina: { x: 28 * T, y: 21.8 * T, facing: [1, 0] },
  greg: { x: 42.5 * T, y: 13.5 * T, facing: [-1, 0] },
  dave: { x: 4 * T, y: 8.8 * T, facing: [0, -1] },
  priya: { x: 8 * T, y: 8.8 * T, facing: [0, -1] },
  kevin: { x: 13 * T, y: 8.8 * T, facing: [0, -1] },
  trish: { x: 11.5 * T, y: 24.5 * T, facing: [1, 0] },
  marcus: { x: 23.8 * T, y: 24.5 * T, facing: [0, 1] },
  chloe: { x: 20 * T, y: 6.5 * T, facing: [0, 1] },
  stan: { x: 4.5 * T, y: 9.5 * T, facing: [-1, 0] },
  elena: { x: 6.5 * T, y: 15.2 * T, facing: [0, 1] },
  raj: { x: 14.8 * T, y: 7.4 * T, facing: [0, -1] },
  tiffany: { x: 7.5 * T, y: 22.0 * T, facing: [0, 1] },
  omar: { x: 24 * T, y: 14.5 * T, facing: [0, 1] }
};

const BANTER_BY_DAY = {
  1: [
    ['Synergizing the Q4 deck!', 'Awesome! Let’s circle back at 4!'],
    ['Brenda said we’re a family!', 'Did you read the NDA though?'],
    ['Love my new standing desk!', 'My knees are already filing HR tickets.'],
    ['Have you touched base yet?', 'Touching bases is my cardio.'],
    ['Quick 5-minute sync?', 'Why is it always 90 minutes?']
  ],
  2: [
    ['Cold cheese pizza instead of raises?!', 'Wait—did someone steal my lunch too?'],
    ['Who left fish in the microwave?!', 'Smells like Q3 morale!'],
    ['Did you hear about Layoff Wave 1?', 'Shh! Smile for the cameras!'],
    ['The Xerox just ate my badge.', 'PC Load Letter means war.'],
    ['My Slack status turned yellow for 4 seconds!', 'Brenda already sent a "friendly reminder."']
  ],
  3: [
    ['45-minute commute for a Zoom call...', 'RTO is pure psychological theatre!'],
    ['Chad wants us in his LinkedIn selfie.', 'Pretend to look "humbled & grateful"!'],
    ['Did you see all those cardboard boxes?', 'I’m hoarding Swingline staplers.'],
    ['"Let’s take this offline."', 'That’s HR-speak for the trapdoor.'],
    ['Does anyone know what SYNERGY-9000 does?', 'Don’t ask Karen!']
  ],
  4: [
    ['Half my team got "graduated" yesterday.', 'I’m answering emails for 4 ghosts.'],
    ['The hallway lights keep flickering...', 'Probably cost-cutting on photons.'],
    ['Is Shady Greg selling escape ladders?', 'Only foam blasters and cursed ties.'],
    ['I dreamt a giant paperclip audited me.', 'Wait... you saw it too?!']
  ],
  5: [
    ['So quiet you can hear the servers.', 'Everyone left is either loyal or insane.'],
    ['One last All-Hands today...', 'May the metrics be ever in your favor.']
  ]
};

const GREETING_LINES = {
  1: ['Hey newbie! Welcome to BizCorp!', 'Coffee machine is in the breakroom!', 'Watch out for the Xerox—it bites.'],
  2: ['Still surviving? Respect.', 'Free lukewarm pizza in the breakroom!', 'My desk neighbor vanished overnight...'],
  3: ['Careful, management is watching metrics.', 'Per my last email... wait, sorry, habit.', 'RTO traffic broke my soul.'],
  4: ['You’re still here?! Legend.', 'Nobody touches the C-Suite without a Keycard.', 'Check the farewell notes on empty desks.'],
  5: ['Final day. Hold onto your tie.', 'Whatever happens, don’t cry in front of Chad.']
};

export class NPCManager {
  constructor() {
    this.actors = new Map();
    this.speechCooldown = 1.5;
  }

  syncWithRoster(roster) {
    roster.forEach((emp) => {
      if (!emp.alive) {
        this.actors.delete(emp.id);
        return;
      }
      if (!this.actors.has(emp.id)) {
        const home = NPC_HOME_COORDS[emp.id] || { x: 14 * T, y: 14 * T, facing: [0, 1] };
        this.actors.set(emp.id, {
          id: emp.id,
          name: emp.name,
          title: emp.title,
          major: emp.major,
          room: emp.room,
          color: emp.color,
          hair: emp.hair,
          glasses: emp.glasses,
          x: home.x,
          y: home.y,
          homeX: home.x,
          homeY: home.y,
          targetX: null,
          targetY: null,
          waitTimer: 1 + Math.random() * 3,
          walkPhase: Math.random() * 6,
          facingX: home.facing[0],
          facingY: home.facing[1],
          speech: null,       // { text, timer, maxTimer }
          greetedPlayer: false
        });
      }
    });
  }

  resetPositions() {
    this.actors.forEach((actor) => {
      actor.x = actor.homeX;
      actor.y = actor.homeY;
      actor.targetX = null;
      actor.targetY = null;
      actor.speech = null;
      actor.greetedPlayer = false;
      actor.waitTimer = 0.8 + Math.random() * 2.5;
    });
  }

  say(npcId, text, duration = 3.6) {
    const actor = this.actors.get(npcId);
    if (!actor) return;
    // Prevent overlapping speech bubbles between nearby NPCs
    let crowded = false;
    this.actors.forEach((other) => {
      if (other.id !== actor.id && other.speech && Math.hypot(other.x - actor.x, other.y - actor.y) < 175) {
        crowded = true;
      }
    });
    if (crowded) return;
    actor.speech = { text, timer: duration, maxTimer: duration };
  }

  update(dt, state, onBubbleSound) {
    this.syncWithRoster(state.roster);

    const player = state.player;
    const donutDrop = state.donutDrop;

    // Update active speech timers
    this.actors.forEach((actor) => {
      if (actor.speech) {
        actor.speech.timer -= dt;
        if (actor.speech.timer <= 0) {
          actor.speech = null;
        }
      }

      // Greet player when walking close for first time
      const distPlayer = Math.hypot(actor.x - player.x, actor.y - player.y);
      if (distPlayer < 95 && !actor.greetedPlayer && !actor.speech && Math.random() < 0.04) {
        actor.greetedPlayer = true;
        const pool = GREETING_LINES[state.day] || GREETING_LINES[1];
        const line = pool[Math.floor(Math.random() * pool.length)];
        this.say(actor.id, line, 3.2);
        if (onBubbleSound) onBubbleSound();
      } else if (distPlayer > 220) {
        actor.greetedPlayer = false;
      }

      // Donut distraction overrides normal wandering for nearby ambient NPCs
      if (donutDrop && !actor.major) {
        const distDonut = Math.hypot(actor.x - donutDrop.x, actor.y - donutDrop.y);
        if (distDonut < 460 && distDonut > 48) {
          actor.targetX = donutDrop.x + (Math.random() - 0.5) * 44;
          actor.targetY = donutDrop.y + (Math.random() - 0.5) * 44;
          if (!actor.speech && Math.random() < 0.05) {
            this.say(actor.id, 'OOH DONUTS!!', 2.8);
          }
        }
      }

      // Wandering behavior (major NPCs stay near their posts; ambient coworkers stroll!)
      if (actor.targetX !== null && actor.targetY !== null) {
        const dx = actor.targetX - actor.x;
        const dy = actor.targetY - actor.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          actor.targetX = null;
          actor.targetY = null;
          actor.waitTimer = 2.5 + Math.random() * 4.5;
        } else {
          const speed = actor.major ? 46 : 64;
          const stepX = (dx / dist) * speed * dt;
          const stepY = (dy / dist) * speed * dt;
          if (isWalkablePixel(actor.x + stepX, actor.y + stepY, 11)) {
            actor.x += stepX;
            actor.y += stepY;
            actor.facingX = dx / dist;
            actor.facingY = dy / dist;
            actor.walkPhase += dt * 8;
          } else {
            actor.targetX = null;
            actor.targetY = null;
            actor.waitTimer = 1.5;
          }
        }
      } else {
        actor.waitTimer -= dt;
        if (actor.waitTimer <= 0) {
          if (actor.major) {
            // Small local pace around their station
            actor.targetX = actor.homeX + (Math.random() - 0.5) * 42;
            actor.targetY = actor.homeY + (Math.random() - 0.5) * 32;
          } else {
            const zoneKeys = ['cubicles', 'lobby', 'breakroom', 'conference', 'it_copy'];
            const pickZone = Math.random() < 0.55 ? actor.room : zoneKeys[Math.floor(Math.random() * zoneKeys.length)];
            const wpList = ZONE_WAYPOINTS[pickZone] || ZONE_WAYPOINTS.lobby;
            const wp = wpList[Math.floor(Math.random() * wpList.length)];
            actor.targetX = wp.x * T + (Math.random() - 0.5) * 20;
            actor.targetY = wp.y * T + (Math.random() - 0.5) * 20;
          }
        }
      }
    });

    // Gentle NPC-to-NPC separation so sprites & nameplates never stack
    const actorArr = Array.from(this.actors.values());
    for (let i = 0; i < actorArr.length; i++) {
      for (let j = i + 1; j < actorArr.length; j++) {
        const a = actorArr[i];
        const b = actorArr[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 38) {
          const push = (38 - dist) * 0.35;
          const nx = dx / dist;
          const ny = dy / dist;
          if (isWalkablePixel(a.x - nx * push, a.y - ny * push, 11)) {
            a.x -= nx * push;
            a.y -= ny * push;
          }
          if (isWalkablePixel(b.x + nx * push, b.y + ny * push, 11)) {
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
    }

    // Periodic NPC-to-NPC conversation bubbles
    this.speechCooldown -= dt;
    if (this.speechCooldown <= 0) {
      this.speechCooldown = 3.4 + Math.random() * 2.5;
      const list = actorArr;
      if (list.length >= 2) {
        const a = list[Math.floor(Math.random() * list.length)];
        let nearest = null;
        let minDist = 185;
        for (const b of list) {
          if (b.id === a.id) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < minDist && d > 42) {
            minDist = d;
            nearest = b;
          }
        }
        const dayBank = BANTER_BY_DAY[state.day] || BANTER_BY_DAY[1];
        const pair = dayBank[Math.floor(Math.random() * dayBank.length)];
        if (nearest && !a.speech && !nearest.speech) {
          this.say(a.id, pair[0], 3.1);
          setTimeout(() => {
            if (this.actors.has(nearest.id)) {
              const other = this.actors.get(nearest.id);
              if (other && !other.speech) {
                other.speech = { text: pair[1], timer: 3.1, maxTimer: 3.1 };
              }
            }
          }, 2600);
          if (onBubbleSound) onBubbleSound();
        } else if (!a.speech && Math.random() < 0.45) {
          this.say(a.id, pair[0], 3.0);
        }
      }
    }
  }

  findNearestNPC(px, py, maxDist = 66) {
    let best = null;
    let bestDist = maxDist;
    this.actors.forEach((actor) => {
      const d = Math.hypot(px - actor.x, py - actor.y);
      if (d < bestDist) {
        bestDist = d;
        best = actor;
      }
    });
    return best;
  }
}
