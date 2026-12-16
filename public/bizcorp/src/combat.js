import { gameState } from './state.js';
import { audio } from './audio.js';

export const BOSS_DEFINITIONS = {
  xerox: {
    id: 'xerox',
    name: 'XEROX 9000 ("PC LOAD LETTER")',
    subtitle: 'Possessed Multifunction Nightmare',
    maxHp: 95,
    atk: [11, 17],
    color: '#e2e8f0',
    accent: '#ef4444',
    rewardTie: 'magenta_toner',
    rewardItem: 'stapler',
    rewardAch: 'pc_load_demolished',
    attacks: [
      'blasts you with a Cyan Toner Cloud!',
      'slams the Paper Tray onto your knuckles!',
      'screeches ERROR 404: YOUR WILL TO LIVE NOT FOUND!'
    ]
  },
  toilet: {
    id: 'toilet',
    name: 'FLUSH-O-MATIC INDUSTRIAL TOILET',
    subtitle: 'Sentient Executive Plumbing Hazard',
    maxHp: 105,
    atk: [12, 18],
    color: '#f8fafc',
    accent: '#06b6d4',
    rewardTie: 'mint_plumber',
    rewardItem: 'duct_tape',
    rewardAch: 'plumbing_hero',
    attacks: [
      'erupts in a swirling Category-3 Geyser!',
      'unleashes Deafening Auto-Flush Echoes!',
      'splashes Suspicious Breakroom Coffee Backwash!'
    ]
  },
  dispenser: {
    id: 'dispenser',
    name: 'WAVEMASTER PAPER TOWEL DISPENSER',
    subtitle: 'Motion-Sensor Gatekeeper',
    maxHp: 80,
    atk: [9, 15],
    color: '#cbd5e1',
    accent: '#f59e0b',
    rewardTie: 'mint_plumber',
    rewardItem: 'duct_tape',
    rewardAch: 'plumbing_hero',
    attacks: [
      'refuses to recognize your wet hands (Emotional Damage)!',
      'spits out a 1-millimeter shred of wet pulp!',
      'flashes a mocking RED BATTERY LIGHT!'
    ]
  },
  vending: {
    id: 'vending',
    name: 'SNACK-TRON 3000',
    subtitle: 'Hostage-Taker of Dangling Doritos',
    maxHp: 115,
    atk: [13, 20],
    color: '#2563eb',
    accent: '#fbbf24',
    rewardTie: 'golden_kpi',
    rewardItem: 'exec_keycard',
    rewardAch: 'snack_liberator',
    attacks: [
      'eats your dollar bill and spits back a rusty washer!',
      'spins Coil B4 one millimeter and stops out of spite!',
      'buzzes with 4000-decibel Compressor Rage!'
    ]
  },
  synergy9000: {
    id: 'synergy9000',
    name: 'SYNERGY-9000 MAINFRAME',
    subtitle: 'Autonomous AI Layoff Engine',
    maxHp: 165,
    atk: [15, 24],
    color: '#111827',
    accent: '#ef4444',
    rewardTie: 'midnight_black',
    rewardItem: 'blackmail_drive',
    rewardAch: 'synergy_slayer',
    attacks: [
      'fires a "RIGHT-SIZING" Laser Beam!',
      'emails your entire department a Calendar Invite titled "Quick Chat"!',
      'calculates your KPIs to be 0.02% below Optimal Shareholder Velocity!'
    ]
  }
};

export function openCombatModal(bossId, { onVictory, onDefeat, notify }) {
  const boss = BOSS_DEFINITIONS[bossId];
  if (!boss) return;

  const s = gameState.data;
  s.activeModal = 'combat';
  gameState.emit();
  audio.setMusicMode('combat');

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  let bossHp = boss.maxHp;
  let playerHp = Math.max(40, Math.round(50 + s.stats.bandwidth * 0.55));
  const playerMaxHp = playerHp;
  let bossStunned = false;
  let bossDefDown = false;
  let busy = false;
  let timingRaf = null;
  let timingPos = 0;
  let timingDir = 1;
  let timingActive = false;
  let pendingTimingResolve = null;

  const logLines = [`⚠️ A wild ${boss.name} blocks your path!`];
  const dmgMult = s.traitId === 'chaos_gremlin' ? 1.25 : 1.0;

  function renderBossSprite(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Boss shape
    ctx.fillStyle = boss.color;
    ctx.strokeStyle = boss.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.22, h * 0.16, w * 0.56, h * 0.68, 12);
    ctx.fill();
    ctx.stroke();

    // Angry eyes
    ctx.fillStyle = boss.accent;
    ctx.beginPath();
    ctx.arc(w * 0.41, h * 0.42, 8, 0, Math.PI * 2);
    ctx.arc(w * 0.59, h * 0.42, 8, 0, Math.PI * 2);
    ctx.fill();

    // Angry brows
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.33, h * 0.32);
    ctx.lineTo(w * 0.47, h * 0.37);
    ctx.moveTo(w * 0.67, h * 0.32);
    ctx.lineTo(w * 0.53, h * 0.37);
    ctx.stroke();

    // Jagged mouth
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.62);
    ctx.lineTo(w * 0.44, h * 0.56);
    ctx.lineTo(w * 0.50, h * 0.63);
    ctx.lineTo(w * 0.57, h * 0.56);
    ctx.lineTo(w * 0.64, h * 0.62);
    ctx.stroke();
  }

  function startTimingChallenge() {
    return new Promise((resolve) => {
      timingActive = true;
      timingPos = 5;
      timingDir = 1;
      pendingTimingResolve = resolve;
      render();

      const step = () => {
        if (!timingActive) return;
        const speedBonus = s.morningBuff === 'caffeine_jitters' ? 1.25 : 1.55;
        timingPos += timingDir * speedBonus;
        if (timingPos >= 96) {
          timingPos = 96;
          timingDir = -1;
        } else if (timingPos <= 4) {
          timingPos = 4;
          timingDir = 1;
        }
        const cursor = document.getElementById('timing-cursor');
        if (cursor) cursor.style.left = `calc(${timingPos}% - 4px)`;
        timingRaf = requestAnimationFrame(step);
      };
      timingRaf = requestAnimationFrame(step);
    });
  }

  function stopTimingChallenge() {
    if (!timingActive || !pendingTimingResolve) return;
    timingActive = false;
    if (timingRaf) cancelAnimationFrame(timingRaf);
    let mult = 1.0;
    let label = 'Solid Hit';
    if (timingPos >= 45 && timingPos <= 55) {
      mult = 2.0;
      label = 'GOLDEN CRIT!!';
    } else if (timingPos >= 37 && timingPos <= 63) {
      mult = 1.45;
      label = 'Direct Hit!';
    } else {
      mult = 0.8;
      label = 'Glancing Bonk';
    }
    const res = pendingTimingResolve;
    pendingTimingResolve = null;
    res({ mult, label });
  }

  const keyHandler = (e) => {
    if (timingActive && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      stopTimingChallenge();
    }
  };
  window.addEventListener('keydown', keyHandler);

  function closeCombat() {
    window.removeEventListener('keydown', keyHandler);
    if (timingRaf) cancelAnimationFrame(timingRaf);
    s.activeModal = null;
    root.classList.add('hidden');
    root.innerHTML = '';
    audio.setMusicMode(s.day >= 4 ? 'office_tense' : 'office');
    gameState.emit();
  }

  function enemyTurn() {
    if (bossHp <= 0) {
      finishVictory();
      return;
    }
    if (bossStunned) {
      bossStunned = false;
      logLines.push(`🩹 ${boss.name} is wrapped in Duct Tape and skips its turn!`);
      busy = false;
      render();
      return;
    }
    setTimeout(() => {
      const atkMsg = boss.attacks[Math.floor(Math.random() * boss.attacks.length)];
      const raw = boss.atk[0] + Math.floor(Math.random() * (boss.atk[1] - boss.atk[0] + 1));
      playerHp = Math.max(0, playerHp - raw);
      audio.playSfx('error');
      logLines.push(`💥 ${boss.name} ${atkMsg} (-${raw} Sanity)`);
      busy = false;
      if (playerHp <= 0) {
        finishDefeat();
      } else {
        render();
      }
    }, 520);
  }

  function finishVictory() {
    audio.playSfx('fanfare');
    if (boss.rewardTie) gameState.unlockTie(boss.rewardTie);
    if (boss.rewardItem) gameState.addItem(boss.rewardItem, 1);
    if (boss.rewardAch) gameState.unlockAchievement(boss.rewardAch);
    gameState.adjustStats({ kpi: 30, morale: 15, stress: -12, cash: 15 }, '+30 KPI VICTORY!');
    if (notify) notify(`Defeated ${boss.name}! Unlocked collectible tie & item!`, 'achievement');
    closeCombat();
    if (onVictory) onVictory();
  }

  function finishDefeat() {
    audio.playSfx('alarm');
    gameState.adjustStats({ bandwidth: -20, stress: 18, morale: -12 }, 'Overwhelmed!');
    if (notify) notify(`${boss.name} sent you stumbling back! Drink coffee & try again.`, 'warn');
    closeCombat();
    if (onDefeat) onDefeat();
  }

  async function doAttack(baseMin, baseMax, flavor) {
    if (busy) return;
    busy = true;
    const timing = await startTimingChallenge();
    const base = baseMin + Math.floor(Math.random() * (baseMax - baseMin + 1));
    const defBonus = bossDefDown ? 1.3 : 1.0;
    const finalDmg = Math.round(base * timing.mult * dmgMult * defBonus);
    bossHp = Math.max(0, bossHp - finalDmg);
    audio.playSfx(timing.mult >= 1.9 ? 'crit' : 'hit');
    logLines.push(`⚡ ${flavor} [${timing.label}] -> ${finalDmg} DMG!`);
    render();
    enemyTurn();
  }

  function render() {
    const bossPct = Math.round((bossHp / boss.maxHp) * 100);
    const pPct = Math.round((playerHp / playerMaxHp) * 100);
    const inv = s.inventory;

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-title" style="color:#f87171;">⚔️ APPLIANCE SHOWDOWN</div>
            <div class="modal-subtitle">${boss.subtitle}</div>
          </div>
          <button class="btn btn-ghost" id="btn-flee">🏃 Retreat</button>
        </div>

        <div class="combat-stage">
          <div class="combat-unit">
            <canvas id="boss-canvas" width="160" height="120" style="border-radius:10px;border:2px solid #475569;"></canvas>
            <div style="font-weight:900;margin-top:6px;">${boss.name}</div>
            <div class="combat-hp-bar"><div class="combat-hp-fill" style="width:${bossPct}%;background:#ef4444;"></div></div>
            <div style="font-family:var(--font-mono);font-size:0.8rem;">HP: ${bossHp} / ${boss.maxHp}</div>
          </div>

          <div class="combat-unit">
            <div style="font-size:2.6rem;margin:14px 0;">🧑‍💼</div>
            <div style="font-weight:900;">YOU (Corporate Survivor)</div>
            <div class="combat-hp-bar"><div class="combat-hp-fill" style="width:${pPct}%;background:#38bdf8;"></div></div>
            <div style="font-family:var(--font-mono);font-size:0.8rem;">SANITY: ${playerHp} / ${playerMaxHp}</div>
            <div style="font-size:0.75rem;color:#94a3b8;margin-top:4px;">${bossDefDown ? '📌 Defenses Broken!' : ''} ${bossStunned ? '🩹 Stunned!' : ''}</div>
          </div>
        </div>

        ${timingActive ? `
          <div style="background:#1e293b;padding:10px 14px;border-radius:10px;border:2px solid #fbbf24;margin-bottom:10px;text-align:center;">
            <div style="font-weight:900;color:#fde047;margin-bottom:4px;">TIMING STRIKE! Tap STRIKE (or press Space) in the Gold Zone!</div>
            <div class="timing-track" id="timing-track" style="cursor:pointer;">
              <div class="timing-sweet"></div>
              <div class="timing-crit"></div>
              <div class="timing-cursor" id="timing-cursor" style="left:${timingPos}%"></div>
            </div>
            <button class="btn btn-gold" id="btn-timing-hit">💥 STRIKE NOW!</button>
          </div>
        ` : ''}

        <div class="combat-log" id="combat-log">
          ${logLines.slice(-6).map((l) => `<div>${l}</div>`).join('')}
        </div>

        <div class="combat-actions">
          <button class="btn btn-primary" id="act-bonk" ${busy ? 'disabled' : ''}>🔧 Percussive Maintenance</button>
          <button class="btn btn-ghost" id="act-note" ${busy ? 'disabled' : ''}>📝 Passive-Aggressive Note</button>
          <button class="btn btn-gold" id="act-unplug" ${busy ? 'disabled' : ''}>🔌 Unplug &amp; Replug (-12 BW)</button>
          <button class="btn btn-success" id="act-breathe" ${busy ? 'disabled' : ''}>🧘 Corporate Deep Breath</button>
          ${inv.stapler > 0 ? `<button class="btn btn-danger" id="act-stapler" ${busy ? 'disabled' : ''}>📎 Swingline Stapler (${inv.stapler})</button>` : ''}
          ${inv.nerf_blaster > 0 ? `<button class="btn btn-danger" id="act-nerf" ${busy ? 'disabled' : ''}>🔫 Foam Dart Burst (${inv.nerf_blaster})</button>` : ''}
          ${inv.duct_tape > 0 ? `<button class="btn btn-ghost" id="act-tape" ${busy ? 'disabled' : ''}>🩹 Duct Tape Jam (${inv.duct_tape})</button>` : ''}
          ${inv.coffee > 0 ? `<button class="btn btn-success" id="act-coffee" ${busy ? 'disabled' : ''}>☕ Drink Coffee (${inv.coffee})</button>` : ''}
        </div>
      </div>
    `;

    renderBossSprite(document.getElementById('boss-canvas'));
    const logEl = document.getElementById('combat-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;

    document.getElementById('btn-flee').onclick = () => {
      audio.playSfx('click');
      closeCombat();
    };
    const hitBtn = document.getElementById('btn-timing-hit');
    if (hitBtn) {
      hitBtn.onpointerdown = (e) => {
        e.preventDefault();
        stopTimingChallenge();
      };
    }
    const timingTrack = document.getElementById('timing-track');
    if (timingTrack) {
      timingTrack.onpointerdown = (e) => {
        e.preventDefault();
        stopTimingChallenge();
      };
    }

    document.getElementById('act-bonk').onclick = () => doAttack(15, 22, 'Percussive Maintenance');
    document.getElementById('act-note').onclick = () => {
      if (busy) return;
      busy = true;
      bossDefDown = true;
      const dmg = Math.round(11 * dmgMult);
      bossHp = Math.max(0, bossHp - dmg);
      audio.playSfx('stamp');
      logLines.push(`📝 Slapped "PER MY LAST EMAIL" onto ${boss.name}! Defenses shattered (-${dmg} HP).`);
      render();
      enemyTurn();
    };
    document.getElementById('act-unplug').onclick = () => {
      if (busy) return;
      if (s.stats.bandwidth < 12) {
        logLines.push('❌ Not enough Bandwidth for Unplug & Replug!');
        render();
        return;
      }
      gameState.adjustStats({ bandwidth: -12 });
      doAttack(26, 36, 'Violent Cord Yank');
    };
    document.getElementById('act-breathe').onclick = () => {
      if (busy) return;
      busy = true;
      playerHp = Math.min(playerMaxHp, playerHp + 24);
      audio.playSfx('ding');
      logLines.push('🧘 You whispered "I am merely a cog" and recovered +24 Sanity.');
      render();
      enemyTurn();
    };

    const stBtn = document.getElementById('act-stapler');
    if (stBtn) stBtn.onclick = () => doAttack(22, 30, 'Red Swingline Smash');

    const nfBtn = document.getElementById('act-nerf');
    if (nfBtn) nfBtn.onclick = () => doAttack(25, 34, '3-Dart Foam Barrage');

    const tpBtn = document.getElementById('act-tape');
    if (tpBtn) tpBtn.onclick = () => {
      if (busy) return;
      busy = true;
      s.inventory.duct_tape--;
      bossStunned = true;
      audio.playSfx('stamp');
      logLines.push('🩹 Taped every vent and sensor shut! Boss is STUNNED!');
      render();
      enemyTurn();
    };

    const cfBtn = document.getElementById('act-coffee');
    if (cfBtn) cfBtn.onclick = () => {
      if (busy) return;
      busy = true;
      s.inventory.coffee--;
      playerHp = Math.min(playerMaxHp, playerHp + 28);
      audio.playSfx('coffee');
      logLines.push('☕ Chugged lukewarm espresso! +28 Sanity!');
      render();
      enemyTurn();
    };
  }

  render();
}
