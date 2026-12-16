import { gameState } from './state.js';
import { audio } from './audio.js';

const NIGHTMARE_THEMES = {
  1: {
    title: 'REM CYCLE 1: THE REPLY-ALL VOID',
    sub: 'Collect 5 Zzz Orbs, dodge "PER MY LAST EMAIL" missiles & the Giant Paperclip, then hit the Alarm Clock!',
    enemyLabel: '📎 CLIPPY',
    projLabel: 'PER MY LAST EMAIL'
  },
  2: {
    title: 'REM CYCLE 2: THE INFINITE SYNC',
    sub: 'Collect 5 Zzz Orbs while evading "Quick 5-Min Sync" ghosts before time runs out!',
    enemyLabel: '📅 5-MIN SYNC',
    projLabel: 'CIRCLE BACK'
  },
  3: {
    title: 'REM CYCLE 3: THE CHOPPING CAROUSEL',
    sub: 'Survive the swirling pink-slip hazards and grab 5 Zzz Orbs to wake up!',
    enemyLabel: '✂️ RIGHT-SIZER',
    projLabel: 'PIP NOTICE'
  },
  4: {
    title: 'REM CYCLE 4: THE MAINFRAME ABYSS',
    sub: 'SYNERGY-9000 stalks your dreams! Collect 5 Zzz Orbs and reach the Alarm Clock!',
    enemyLabel: '👁️ SYNERGY',
    projLabel: 'LAYOFF BEAM'
  }
};

export class NightmareRunner {
  constructor(canvas, day, onFinish) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.day = day;
    this.theme = NIGHTMARE_THEMES[day] || NIGHTMARE_THEMES[1];
    this.onFinish = onFinish;

    this.w = 860;
    this.h = 540;
    this.player = { x: 120, y: 270, speed: 235, invuln: 0 };
    this.hp = 100;
    this.timeLeft = 26;
    this.orbs = [];
    this.collected = 0;
    this.enemies = [];
    this.projectiles = [];
    this.clockPos = { x: 760, y: 270, active: false };
    this.keys = new Set();
    this.clickTarget = null;
    this.joyX = 0;
    this.joyY = 0;
    this.finished = false;
    this.pulse = 0;

    for (let i = 0; i < 5; i++) {
      this.orbs.push({
        x: 180 + Math.random() * 580,
        y: 70 + Math.random() * 400,
        taken: false
      });
    }

    const enemyCount = 2 + Math.min(3, day);
    for (let i = 0; i < enemyCount; i++) {
      this.enemies.push({
        x: 420 + Math.random() * 340,
        y: 80 + Math.random() * 380,
        vx: (Math.random() - 0.5) * 140,
        vy: (Math.random() - 0.5) * 140,
        chaser: i === 0
      });
    }
    this.projTimer = 1.1;

    document.getElementById('nm-title').textContent = this.theme.title;
    document.getElementById('nm-sub').textContent = this.theme.sub;
    document.getElementById('nightmare-hud').classList.remove('hidden');
  }

  handleKey(code, down) {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  setJoystick(jx, jy) {
    this.joyX = jx;
    this.joyY = jy;
  }

  _getTransform(sw, sh) {
    const hud = document.getElementById('nightmare-hud');
    const hudBottom = hud && !hud.classList.contains('hidden')
      ? hud.getBoundingClientRect().bottom
      : 88;
    const padX = sw < 640 ? 8 : 24;
    const topPad = hudBottom + 10;
    const bottomPad = sw < 900 ? 18 : 24;
    const availW = Math.max(180, sw - padX * 2);
    const availH = Math.max(160, sh - topPad - bottomPad);
    const scale = Math.min(1, availW / this.w, availH / this.h);
    const offX = (sw - this.w * scale) / 2;
    const offY = topPad + (availH - this.h * scale) / 2;
    return { scale, offX, offY };
  }

  handleClick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const { scale, offX, offY } = this._getTransform(rect.width, rect.height);
    const x = Math.max(0, Math.min(this.w, (clientX - rect.left - offX) / scale));
    const y = Math.max(0, Math.min(this.h, (clientY - rect.top - offY) / scale));
    this.clickTarget = { x, y };
  }

  update(dt) {
    if (this.finished) return;
    this.pulse += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.player.invuln > 0) this.player.invuln -= dt;

    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (dx === 0 && dy === 0 && Math.hypot(this.joyX, this.joyY) > 0.1) {
      dx = this.joyX;
      dy = this.joyY;
    }

    if (dx !== 0 || dy !== 0) {
      this.clickTarget = null;
      const len = Math.hypot(dx, dy);
      const norm = len > 1 ? 1 / len : 1;
      this.player.x += dx * norm * this.player.speed * dt;
      this.player.y += dy * norm * this.player.speed * dt;
    } else if (this.clickTarget) {
      const tx = this.clickTarget.x - this.player.x;
      const ty = this.clickTarget.y - this.player.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 8) {
        this.player.x += (tx / dist) * this.player.speed * dt;
        this.player.y += (ty / dist) * this.player.speed * dt;
      } else {
        this.clickTarget = null;
      }
    }

    this.player.x = Math.max(24, Math.min(this.w - 24, this.player.x));
    this.player.y = Math.max(24, Math.min(this.h - 24, this.player.y));

    // Orbs
    for (const orb of this.orbs) {
      if (!orb.taken && Math.hypot(orb.x - this.player.x, orb.y - this.player.y) < 26) {
        orb.taken = true;
        this.collected++;
        audio.playSfx('ding');
        if (this.collected >= 5) {
          this.clockPos.active = true;
          audio.playSfx('fanfare');
        }
      }
    }

    // Alarm clock exit
    if (this.clockPos.active && Math.hypot(this.clockPos.x - this.player.x, this.clockPos.y - this.player.y) < 30) {
      this._complete(true);
      return;
    }

    // Enemies
    for (const e of this.enemies) {
      if (e.chaser) {
        const ex = this.player.x - e.x;
        const ey = this.player.y - e.y;
        const d = Math.hypot(ex, ey) || 1;
        const spd = 82 + this.day * 12;
        e.x += (ex / d) * spd * dt;
        e.y += (ey / d) * spd * dt;
      } else {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x < 30 || e.x > this.w - 30) e.vx *= -1;
        if (e.y < 30 || e.y > this.h - 30) e.vy *= -1;
      }

      if (this.player.invuln <= 0 && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 26) {
        this.hp = Math.max(0, this.hp - 18);
        this.player.invuln = 0.9;
        audio.playSfx('hit');
      }
    }

    // Projectiles
    this.projTimer -= dt;
    if (this.projTimer <= 0) {
      this.projTimer = Math.max(0.55, 1.35 - this.day * 0.16);
      const fromTop = Math.random() < 0.5;
      this.projectiles.push({
        x: fromTop ? Math.random() * this.w : this.w + 20,
        y: fromTop ? -20 : Math.random() * this.h,
        vx: fromTop ? (Math.random() - 0.5) * 90 : -(165 + this.day * 22),
        vy: fromTop ? (155 + this.day * 22) : (Math.random() - 0.5) * 90
      });
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (this.player.invuln <= 0 && Math.hypot(p.x - this.player.x, p.y - this.player.y) < 22) {
        this.hp = Math.max(0, this.hp - 12);
        this.player.invuln = 0.7;
        audio.playSfx('error');
      }
      if (p.x < -60 || p.x > this.w + 60 || p.y < -60 || p.y > this.h + 60) {
        this.projectiles.splice(i, 1);
      }
    }

    document.getElementById('nm-hp').textContent = String(this.hp);
    document.getElementById('nm-orbs').textContent = `${this.collected} / 5`;
    document.getElementById('nm-time').textContent = `${Math.ceil(this.timeLeft)}s`;

    if (this.hp <= 0 || this.timeLeft <= 0) {
      this._complete(this.hp > 0 && this.collected >= 3);
    }
  }

  _complete(goodWakeup) {
    if (this.finished) return;
    this.finished = true;
    document.getElementById('nightmare-hud').classList.add('hidden');
    showDreamChoiceModal(goodWakeup, this.day, this.onFinish);
  }

  render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    if (this.canvas.width !== Math.floor(sw * dpr) || this.canvas.height !== Math.floor(sh * dpr)) {
      this.canvas.width = Math.floor(sw * dpr);
      this.canvas.height = Math.floor(sh * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Surreal void background
    const grad = ctx.createRadialGradient(sw / 2, sh / 2, 40, sw / 2, sh / 2, Math.max(sw, sh) * 0.7);
    grad.addColorStop(0, '#2e1065');
    grad.addColorStop(1, '#090514');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sw, sh);

    const { scale, offX, offY } = this._getTransform(sw, sh);

    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    // Surreal floating spreadsheet grid
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.w; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.h);
      ctx.stroke();
    }
    for (let y = 0; y <= this.h; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, this.w, this.h);

    // Orbs
    for (const orb of this.orbs) {
      if (orb.taken) continue;
      const r = 13 + Math.sin(this.pulse * 5) * 2;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Zzz', orb.x, orb.y + 4);
    }

    // Alarm Clock
    if (this.clockPos.active) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(this.clockPos.x, this.clockPos.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏰', this.clockPos.x, this.clockPos.y + 8);
    }

    // Enemies
    for (const e of this.enemies) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.theme.enemyLabel, e.x, e.y + 4);
    }

    // Projectiles
    for (const p of this.projectiles) {
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.5;
      ctx.fillRect(p.x - 42, p.y - 11, 84, 22);
      ctx.strokeRect(p.x - 42, p.y - 11, 84, 22);
      ctx.fillStyle = '#fef2f2';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.theme.projLabel, p.x, p.y + 3);
    }

    // Player (pajama silhouette + tie)
    ctx.save();
    if (this.player.invuln > 0 && Math.floor(this.pulse * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.fillStyle = '#60a5fa';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', this.player.x, this.player.y + 4);
    ctx.restore();

    ctx.restore();
  }
}

function showDreamChoiceModal(goodWakeup, day, onDone) {
  const s = gameState.data;
  s.activeModal = 'dream_choice';
  gameState.emit();

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  if (goodWakeup) {
    gameState.unlockTie('neon_dream');
  }

  const options = goodWakeup
    ? [
        { buff: 'well_rested', tag: 'BUFF', label: 'Hit Snooze & Manifest Boundaries', desc: 'Wake up Well-Rested (+20 Max Bandwidth, -15 Stress).' },
        { buff: 'existential_clarity', tag: 'BUFF', label: 'Write Down Your Nightmare as a LinkedIn Post', desc: 'Wake up with Existential Clarity (+15 Morale, +Rep).' },
        { buff: 'spreadsheet_trance', tag: 'BUFF', label: 'Memorize the Dream Pivot Table', desc: 'Wake up in a Spreadsheet Trance (+25% KPI gain).' }
      ]
    : [
        { buff: 'caffeine_jitters', tag: 'MIXED', label: 'Chug Cold Nightstand Espresso', desc: 'Caffeine Jitters (+18% Move Speed & Crit, +10 Stress).' },
        { buff: 'sleep_deprived', tag: 'DEBUFF', label: 'Stare at the Ceiling Until 8:45 AM', desc: 'Sleep-Deprived (-15 Bandwidth, +15 Stress).' }
      ];

  root.innerHTML = `
    <div class="modal-card" style="border-color:#c084fc;">
      <div class="modal-header">
        <div>
          <div class="modal-title" style="color:#f0abfc;">${goodWakeup ? '⏰ LUCID WAKE-UP!' : '😵 JOLTED AWAKE BY SLACK PHANTOMS'}</div>
          <div class="modal-subtitle">End of Night ${day} — Choose how you face the commute:</div>
        </div>
      </div>
      <div class="dialogue-bubble">
        ${goodWakeup
          ? 'You smashed the giant glowing Alarm Clock before the Paperclip could audit your soul! You even manifested a surreal REM-Cycle Violet Tie.'
          : 'You woke up tangled in your bedsheets muttering "Per my last email." At least the alarm eventually worked.'}
      </div>
      <div class="dialogue-choices">
        ${options.map((opt, idx) => `
          <button class="choice-btn dream-opt" data-idx="${idx}">
            <div>
              <div>${opt.label}</div>
              <div style="font-size:0.78rem;color:#94a3b8;font-weight:500;">${opt.desc}</div>
            </div>
            <span class="choice-tag" style="${opt.tag === 'DEBUFF' ? 'background:#7f1d1d;color:#fecaca;' : ''}">${opt.tag}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  root.querySelectorAll('.dream-opt').forEach((btn) => {
    btn.onclick = () => {
      const pick = options[Number(btn.dataset.idx)];
      audio.playSfx('ding');
      s.activeModal = null;
      root.classList.add('hidden');
      root.innerHTML = '';
      onDone(pick.buff);
    };
  });
}
