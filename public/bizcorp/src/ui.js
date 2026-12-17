import { GAME_CONFIG } from './config.js';
import { gameState } from './state.js';
import { audio } from './audio.js';
import { drawPortrait } from './world/renderer.js';
import { getHandedness, setHandedness } from './ui/uiTheme.js';

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'warn' ? 'toast-warn' : type === 'danger' ? 'toast-danger' : type === 'achievement' ? 'toast-achievement' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 4200);
}

export function formatTime(minutes) {
  const hrs24 = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  const ampm = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = ((hrs24 + 11) % 12) + 1;
  return `${hrs12}:${mins < 10 ? '0' : ''}${mins} ${ampm}`;
}

export function updateHUD(roomName) {
  const s = gameState.data;
  const top = document.getElementById('hud-top');
  const quest = document.getElementById('hud-quest');
  const bottom = document.getElementById('hud-bottom');

  const show = s.started && s.mode === 'overworld';
  top.classList.toggle('hidden', !show);
  quest.classList.toggle('hidden', !show);
  bottom.classList.toggle('hidden', !show);
  if (!show) return;

  document.getElementById('hud-day').textContent = `DAY ${s.day} / ${GAME_CONFIG.MAX_DAYS}`;
  document.getElementById('hud-clock').textContent = formatTime(s.timeMinutes);
  document.getElementById('hud-room').textContent = roomName || 'BIZCORP';

  const buffEl = document.getElementById('hud-buff');
  if (s.morningBuff && GAME_CONFIG.MORNING_BUFFS[s.morningBuff]) {
    buffEl.textContent = `✨ ${GAME_CONFIG.MORNING_BUFFS[s.morningBuff].name}`;
    buffEl.classList.remove('hidden');
  } else {
    buffEl.classList.add('hidden');
  }

  const bw = Math.round(s.stats.bandwidth);
  const mor = Math.round(s.stats.morale);
  const str = Math.round(s.stats.stress);
  const comf = Math.round(s.stats.comfort);

  const maxBw = s.morningBuff === 'well_rested' ? 120 : 100;
  document.getElementById('bar-bandwidth').style.width = `${Math.min(100, (bw / maxBw) * 100)}%`;
  document.getElementById('val-bandwidth').textContent = String(bw);

  document.getElementById('bar-morale').style.width = `${mor}%`;
  document.getElementById('val-morale').textContent = String(mor);

  document.getElementById('bar-stress').style.width = `${str}%`;
  document.getElementById('val-stress').textContent = String(str);

  document.getElementById('bar-comfort').style.width = `${comf}%`;
  document.getElementById('val-comfort').textContent = String(comf);

  document.getElementById('bar-kpi').style.width = `${Math.min(100, (s.kpiToday / s.kpiGoal) * 100)}%`;
  document.getElementById('val-kpi').textContent = `${s.kpiToday}/${s.kpiGoal}`;

  document.getElementById('hud-title').textContent = GAME_CONFIG.CAREER_TIERS[s.careerIndex] || GAME_CONFIG.CAREER_TIERS[0];
  document.getElementById('hud-rep').textContent = `REP: ${s.stats.reputation}`;
  document.getElementById('hud-cash').textContent = `$${s.cash}`;

  const aliveCount = s.roster.filter((r) => r.alive).length;
  document.getElementById('hud-headcount').textContent = `STAFF: ${aliveCount}/${s.roster.length}`;

  document.getElementById('quest-title').textContent = s.activeQuest.title;
  document.getElementById('quest-desc').textContent = s.activeQuest.desc;

  document.getElementById('btn-mute').innerHTML = audio.muted ? '🔇 <span class="btn-label">Muted</span>' : '🔊 <span class="btn-label">Audio</span>';
}

export function showIntroModal({ onStart, onContinue, onQuitImmediately }) {
  const s = gameState.data;
  s.activeModal = 'intro';
  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  let selectedTrait = s.traitId;
  let selectedTie = s.equippedTie;

  function render() {
    const tie = GAME_CONFIG.TIES.find((t) => t.id === selectedTie) || GAME_CONFIG.TIES[0];
    const hasSave = gameState.hasSave();

    root.innerHTML = `
      <div class="modal-card paper-theme">
        <div class="modal-header" style="border-color:#b8a789;">
          <div>
            <div class="modal-title" style="color:#991b1b;">🏢 BIZCORP: ROULAYOFF</div>
            <div class="modal-subtitle">Official At-Will Onboarding Offer Letter &amp; Necktie Assignment</div>
          </div>
          ${hasSave ? '<button class="btn btn-primary" id="btn-load-save">📂 Resume Saved Career</button>' : ''}
        </div>

        <p style="font-size:0.93rem;line-height:1.45;margin-bottom:10px;">
          Congratulations on joining <strong>BizCorp Global Synergy Solutions</strong> during our historic <em>"Agile Right-Sizing Quarter"</em>!
          Survive 5 brutal workdays, battle sentient office appliances, endure surreal REM-cycle nightmares, and dodge nightly <strong>Layoff Roulette</strong>.
        </p>

        <div class="intro-grid">
          <div class="portrait-box">
            <canvas id="intro-portrait" width="126" height="126" class="portrait-canvas"></canvas>
            <div style="font-weight:900;font-size:0.9rem;">${tie.name}</div>
            <div style="font-size:0.75rem;color:#475569;margin-bottom:8px;">${tie.desc}</div>
            <button class="btn btn-paper" id="btn-random-tie" style="width:100%;font-size:0.78rem;">🎲 Roll Random Tie</button>
          </div>

          <div>
            <div style="font-weight:900;font-size:0.9rem;margin-bottom:4px;">SELECT YOUR CORPORATE TRAIT:</div>
            <div class="trait-grid">
              ${GAME_CONFIG.TRAITS.map((t) => `
                <button class="trait-card ${selectedTrait === t.id ? 'selected' : ''}" data-trait="${t.id}">
                  <div style="font-weight:900;">${t.name}</div>
                  <div style="font-size:0.77rem;color:#475569;margin-top:3px;">${t.desc}</div>
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="modal-footer-actions">
          <button class="btn btn-danger" id="btn-quit-now">⚠️ Reject Offer &amp; Quit Immediately</button>
          <button class="btn btn-success" id="btn-accept-offer">✍️ Sign NDA &amp; Start Day 1</button>
        </div>
      </div>
    `;

    drawPortrait(document.getElementById('intro-portrait'), {
      suit: s.player.suit,
      hair: s.player.hair,
      skin: s.player.skin,
      tieColor: tie.color
    });

    const loadBtn = document.getElementById('btn-load-save');
    if (loadBtn) {
      loadBtn.onclick = () => {
        audio.init();
        audio.playSfx('ding');
        root.classList.add('hidden');
        root.innerHTML = '';
        onContinue();
      };
    }

    document.getElementById('btn-random-tie').onclick = () => {
      audio.init();
      audio.playSfx('click');
      const starters = GAME_CONFIG.TIES.slice(0, 4);
      selectedTie = starters[Math.floor(Math.random() * starters.length)].id;
      render();
    };

    root.querySelectorAll('.trait-card').forEach((btn) => {
      btn.onclick = () => {
        audio.init();
        audio.playSfx('click');
        selectedTrait = btn.dataset.trait;
        render();
      };
    });

    document.getElementById('btn-quit-now').onclick = () => {
      audio.init();
      audio.playSfx('fanfare');
      root.classList.add('hidden');
      root.innerHTML = '';
      onQuitImmediately();
    };

    document.getElementById('btn-accept-offer').onclick = () => {
      audio.init();
      audio.playSfx('stamp');
      root.classList.add('hidden');
      root.innerHTML = '';
      onStart(selectedTrait, selectedTie);
    };
  }

  render();
}

export function showBriefcaseModal(npcManager) {
  const s = gameState.data;
  s.activeModal = 'briefcase';
  gameState.emit();
  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  function close() {
    s.activeModal = null;
    root.classList.add('hidden');
    root.innerHTML = '';
    gameState.emit();
  }

  const owned = Object.entries(s.inventory).filter(([, qty]) => qty > 0);
  root.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <div>
          <div class="modal-title">🎒 CORPORATE BRIEFCASE</div>
          <div class="modal-subtitle">Use items in the office or save weapons for Appliance Combat!</div>
        </div>
        <button class="btn btn-ghost" id="bc-close">Close</button>
      </div>
      <div class="list-grid">
        ${owned.length === 0 ? '<div class="info-card">Empty! Visit the Breakroom, Supply Cabinet, or Shady Greg.</div>' : owned.map(([id, qty]) => {
          const item = GAME_CONFIG.ITEMS[id];
          const usable = ['coffee', 'pizza', 'donuts', 'headphones'].includes(id);
          const donutActive = id === 'donuts' && Boolean(s.donutDrop);
          return `
            <div class="info-card">
              <div style="font-weight:900;">${item.icon} ${item.name} &times;${qty}</div>
              <div style="font-size:0.78rem;color:#94a3b8;margin:6px 0;">${item.desc}</div>
              ${usable ? `<button class="btn btn-primary use-item-btn" data-id="${id}" ${donutActive ? 'disabled' : ''} style="width:100%;padding:6px;">${donutActive ? 'Swarm Active' : 'Use Now'}</button>` : '<div style="font-size:0.72rem;color:#fde047;">Auto-available in Combat / C-Suite</div>'}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.getElementById('bc-close').onclick = close;
  root.querySelectorAll('.use-item-btn').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      if (s.inventory[id] <= 0) return;
      if (id === 'donuts' && s.donutDrop) return;
      s.inventory[id]--;
      if (id === 'coffee') {
        audio.playSfx('coffee');
        gameState.adjustStats({ bandwidth: 30, comfort: -5, stress: 5 }, '+30 Bandwidth!');
      } else if (id === 'pizza') {
        audio.playSfx('ding');
        gameState.adjustStats({ bandwidth: 25, morale: 12 }, '+25 BW, +12 Morale');
      } else if (id === 'headphones') {
        audio.playSfx('ding');
        gameState.adjustStats({ morale: 25, stress: -22 }, 'Blocked Office Noise!');
      } else if (id === 'donuts') {
        audio.playSfx('fanfare');
        s.donutDrop = { x: s.player.x, y: s.player.y, timer: 9 };
        s.flags.donutDistractionCount++;
        gameState.unlockAchievement('donut_riot');
        gameState.adjustStats({ morale: 20, reputation: 6 }, 'OOH DONUTS!');
        showToast('Dropped a Box of Donuts! Nearby coworkers are swarming!', 'achievement');
        if (npcManager) {
          npcManager.actors.forEach((a) => {
            if (!a.major && Math.hypot(a.x - s.player.x, a.y - s.player.y) < 420) {
              npcManager.say(a.id, 'OOH DONUTS!!', 3.5);
            }
          });
        }
      }
      close();
    };
  });
}

export function showHandbookModal(initialTab = 'quests') {
  const s = gameState.data;
  s.activeModal = 'handbook';
  gameState.emit();
  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  let tab = initialTab;

  function close() {
    s.activeModal = null;
    root.classList.add('hidden');
    root.innerHTML = '';
    gameState.emit();
  }

  function render() {
    let body = '';
    if (tab === 'quests') {
      body = `
        <div class="info-card" style="border-color:#f59e0b;margin-bottom:12px;">
          <div style="font-size:0.72rem;color:#fbbf24;font-weight:800;">CURRENT OBJECTIVE</div>
          <div style="font-size:1.05rem;font-weight:900;margin:4px 0;">${s.activeQuest.title}</div>
          <div style="color:#cbd5e1;">${s.activeQuest.desc}</div>
        </div>
        <div class="info-card" style="margin-bottom:12px;">
          <div style="font-weight:900;margin-bottom:6px;">Path Affinities (Crystallizes on Day 3)</div>
          <div>💼 Corporate Climber: <strong>${s.paths.climber}</strong> &bull; ✊ Union Rebel: <strong>${s.paths.rebel}</strong> &bull; 🤪 Chaos Gremlin: <strong>${s.paths.chaos}</strong></div>
          <div style="margin-top:6px;color:#38bdf8;">Trait: ${GAME_CONFIG.TRAITS.find((t) => t.id === s.traitId).name}</div>
        </div>
        <div class="info-card" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:800;">📱 Thumb Controls Layout</div>
            <div style="font-size:0.78rem;color:var(--ui-text-muted);">Mirrors virtual stick &amp; primary interact button</div>
          </div>
          <button class="btn btn-ghost" id="btn-toggle-handedness">
            ${getHandedness() === 'left' ? '🤚 Left-Handed' : '✋ Right-Handed'}
          </button>
        </div>
      `;
    } else if (tab === 'ties') {
      body = `
        <div class="list-grid">
          ${GAME_CONFIG.TIES.map((tie) => {
            const unlocked = s.unlockedTies.includes(tie.id);
            const equipped = s.equippedTie === tie.id;
            return `
              <div class="info-card" style="opacity:${unlocked ? 1 : 0.45};border-color:${equipped ? '#fbbf24' : '#334155'};">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="display:inline-block;width:16px;height:24px;background:${tie.color};border:2px solid ${tie.stripe};border-radius:3px;"></span>
                  <strong>${unlocked ? tie.name : '??? Locked Tie'}</strong>
                </div>
                <div style="font-size:0.78rem;color:#94a3b8;margin:6px 0;">${unlocked ? tie.desc : 'Earn via bosses, nightmares, or Shady Greg.'}</div>
                ${unlocked ? `<button class="btn ${equipped ? 'btn-gold' : 'btn-primary'} equip-tie-btn" data-id="${tie.id}" style="width:100%;padding:5px;">${equipped ? 'Equipped ✓' : 'Equip Tie'}</button>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (tab === 'org') {
      body = `
        <div style="margin-bottom:8px;font-size:0.84rem;color:#cbd5e1;">Surviving Headcount: <strong>${s.roster.filter((r) => r.alive).length} / ${s.roster.length}</strong></div>
        <div class="list-grid">
          ${s.roster.map((emp) => `
            <div class="info-card" style="opacity:${emp.alive ? 1 : 0.65};">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${emp.name}</strong>
                ${emp.alive ? '<span class="stamp-active">ACTIVE</span>' : `<span class="stamp-fired">CUT DAY ${emp.laidOffDay}</span>`}
              </div>
              <div style="font-size:0.77rem;color:#94a3b8;">${emp.title} &bull; ${emp.dept}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (tab === 'glossary') {
      body = `
        <div class="list-grid">
          ${GAME_CONFIG.GLOSSARY.map((g) => `
            <div class="info-card">
              <strong style="color:#2dd4bf;">${g.term}</strong>
              <div style="font-size:0.8rem;color:#cbd5e1;margin-top:4px;">${g.def}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (tab === 'ach') {
      body = `
        <div class="list-grid">
          ${GAME_CONFIG.ACHIEVEMENTS.map((a) => {
            const got = s.achievements.includes(a.id);
            return `
              <div class="info-card" style="opacity:${got ? 1 : 0.45};border-color:${got ? '#c084fc' : '#334155'};">
                <strong>${got ? '🏆' : '🔒'} ${a.name}</strong>
                <div style="font-size:0.78rem;color:#cbd5e1;margin-top:4px;">${a.desc}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-title">📋 BIZCORP EMPLOYEE HANDBOOK</div>
            <div class="modal-subtitle">Career Tier: ${GAME_CONFIG.CAREER_TIERS[s.careerIndex]} &bull; Total KPIs: ${s.totalKpi}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-success" id="hb-save">💾 Save Game</button>
            <button class="btn btn-ghost" id="hb-close">Close <span class="kbd-hint">[Tab/Esc]</span></button>
          </div>
        </div>
        <div class="tab-bar">
          <button class="tab-btn ${tab === 'quests' ? 'active' : ''}" data-tab="quests">Quests &amp; Path</button>
          <button class="tab-btn ${tab === 'ties' ? 'active' : ''}" data-tab="ties">Ties (${s.unlockedTies.length}/10)</button>
          <button class="tab-btn ${tab === 'org' ? 'active' : ''}" data-tab="org">Org Chart</button>
          <button class="tab-btn ${tab === 'glossary' ? 'active' : ''}" data-tab="glossary">Corporate Glossary</button>
          <button class="tab-btn ${tab === 'ach' ? 'active' : ''}" data-tab="ach">Achievements (${s.achievements.length}/10)</button>
        </div>
        ${body}
      </div>
    `;

    document.getElementById('hb-close').onclick = close;
    document.getElementById('hb-save').onclick = () => {
      gameState.saveToDisk();
      audio.playSfx('ding');
      showToast('Career saved to local storage!', 'info');
    };
    const handBtn = document.getElementById('btn-toggle-handedness');
    if (handBtn) {
      handBtn.onclick = () => {
        const next = getHandedness() === 'left' ? 'right' : 'left';
        setHandedness(next);
        audio.playSfx('click');
        render();
      };
    }
    root.querySelectorAll('.tab-btn').forEach((b) => {
      b.onclick = () => {
        audio.playSfx('click');
        tab = b.dataset.tab;
        render();
      };
    });
    root.querySelectorAll('.equip-tie-btn').forEach((b) => {
      b.onclick = () => {
        s.equippedTie = b.dataset.id;
        audio.playSfx('ding');
        render();
        gameState.emit();
      };
    });
  }

  render();
}

export function showLayoffRouletteModal({ onSurvived, onTerminated }) {
  const s = gameState.data;
  s.activeModal = 'roulette';
  audio.setMusicMode('roulette');
  gameState.emit();

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  // Ambient NPCs eligible for layoff wave
  const expendable = s.roster.filter((r) => r.alive && !r.major);
  const victimsCount = Math.min(expendable.length, s.day >= 3 ? 3 : 2);
  const shuffled = [...expendable].sort(() => Math.random() - 0.5);
  const victims = shuffled.slice(0, victimsCount);

  const survivalScore = Math.max(
    25,
    Math.min(
      98,
      55 + (s.kpiToday >= s.kpiGoal ? 20 : -12) + s.stats.reputation * 0.28 + (s.stats.morale - 50) * 0.15 - s.stats.stress * 0.15
    )
  );
  // Protect player on Days 1-2 unless catastrophic, real chance on Days 3-4
  const playerSurvives = s.day === 1 ? true : Math.random() * 100 < survivalScore;

  const displayPool = ['YOU', ...shuffled.slice(0, 7).map((e) => e.name)];
  let spotIdx = 0;
  let ticks = 0;
  const maxTicks = 28;
  let phase = 'spinning'; // 'spinning' | 'result'

  function draw() {
    const grade = s.kpiToday >= s.kpiGoal + 20 ? 'S (EXPLOITABLE STAR)' : s.kpiToday >= s.kpiGoal ? 'A (MEETS SYNERGY)' : s.kpiToday >= s.kpiGoal * 0.5 ? 'C (ON THIN ICE)' : 'F (PIP CANDIDATE)';

    root.innerHTML = `
      <div class="modal-card" style="border-color:#ef4444;text-align:center;">
        <div class="modal-title" style="color:#f87171;font-size:1.7rem;letter-spacing:0.08em;">🎡 END OF DAY ${s.day}: THE CHOPPING BLOCK</div>
        <div style="margin:6px 0 12px;color:#cbd5e1;">Daily Performance Grade: <strong style="color:#fde047;">${grade}</strong> &bull; Survival Odds: <strong>${Math.round(survivalScore)}%</strong></div>

        <div class="roulette-grid">
          ${displayPool.map((name, i) => {
            const isElim = phase === 'result' && ((name === 'YOU' && !playerSurvives) || victims.some((v) => v.name === name));
            const isSpot = phase === 'spinning' && spotIdx === i;
            return `<div class="roulette-slot ${name === 'YOU' ? 'you-slot' : ''} ${isSpot ? 'active-spot' : ''} ${isElim ? 'eliminated' : ''}">${name}</div>`;
          }).join('')}
        </div>

        ${phase === 'result' ? `
          <div class="dialogue-bubble" style="margin-top:14px;">
            ${playerSurvives
              ? `<strong style="color:#4ade80;font-size:1.2rem;">YOU SURVIVED LAYOFF WAVE ${s.day}!</strong><br/>Restructured tonight: <strong>${victims.map((v) => v.name).join(', ')}</strong>. Their desks will have cardboard boxes tomorrow.`
              : `<strong style="color:#ef4444;font-size:1.2rem;">TERMINATED BY LAYOFF ROULETTE!</strong><br/>Your Slack access evaporated mid-sentence.`}
          </div>
          <button class="btn ${playerSurvives ? 'btn-primary' : 'btn-danger'}" id="btn-roulette-next">
            ${playerSurvives ? '😴 Go Home & Try to Sleep (Nightmare)' : '📦 View Severance Ending'}
          </button>
        ` : `<div style="color:#fde047;font-family:var(--font-mono);">Spinning HR Probability Wheel...</div>`}
      </div>
    `;

    const nextBtn = document.getElementById('btn-roulette-next');
    if (nextBtn) {
      nextBtn.onclick = () => {
        audio.playSfx('click');
        s.activeModal = null;
        root.classList.add('hidden');
        root.innerHTML = '';
        if (playerSurvives) {
          victims.forEach((v) => {
            v.alive = false;
            v.laidOffDay = s.day;
          });
          s.laidOffLog.push({ day: s.day, names: victims.map((v) => v.name) });
          onSurvived();
        } else {
          onTerminated();
        }
      };
    }
  }

  const timer = setInterval(() => {
    ticks++;
    spotIdx = (spotIdx + 1) % displayPool.length;
    audio.playSfx('click');
    if (ticks >= maxTicks) {
      clearInterval(timer);
      phase = 'result';
      audio.playSfx(playerSurvives ? 'stamp' : 'alarm');
    }
    draw();
  }, 95);

  draw();
}

export function showEndingModal(endingType, onRestart) {
  const s = gameState.data;
  s.mode = 'ended';
  s.activeModal = 'ending';
  audio.setMusicMode('silent');
  audio.playSfx('fanfare');
  gameState.emit();

  const ENDINGS = {
    quit_day1: {
      title: '🏃 ENDING 1: THE GOLDEN NOPES',
      subtitle: 'Zero Seconds Employed — Maximum Dignity Preserved',
      desc: 'You read the Offer Letter, smelled the fluorescent despair, and walked straight back into the sunshine before Brenda could even hand you a lanyard. Historians call it the smartest move in corporate history.',
      boxIdx: 8
    },
    terminated: {
      title: '📦 ENDING 2: GRADUATED TO EXTERNAL OPPORTUNITIES',
      subtitle: 'Laid Off by Algorithmic Roulette',
      desc: 'Your badge stopped beeping at the turnstile. Chad posted a tearful selfie about how brave HE felt letting you go, while you walked away clutching a lukewarm mug and half a stapler.',
      boxIdx: 6
    },
    climber_ceo: {
      title: '👑 ENDING 3: SUPREME SYNERGY OVERLORD',
      subtitle: 'Climber Path — You Became What You Feared',
      desc: 'Side-by-side with Karen and SYNERGY-9000, you automated 80% of the floor and replaced the Breakroom with a motivational hologram. Your salary tripled. Your soul is stored in a Q4 spreadsheet.',
      boxIdx: 2
    },
    rebel_hero: {
      title: '✊ ENDING 4: PROJECT GUILLOTINE EXPOSED!',
      subtitle: 'Rebel Path — Whistleblower & Union Legend',
      desc: 'You & Mina broadcast SYNERGY-9000’s layoff algorithms straight onto the All-Hands projector and local news! Karen fled by fire escape, and the surviving staff unionized with mandatory 4-day weeks.',
      boxIdx: 0
    },
    chaos_legend: {
      title: '🔥 ENDING 5: REPLY-ALL FOLK HERO',
      subtitle: 'Chaos Path — Glorious Corporate Meltdown',
      desc: 'Between microwaving tilapia, photocopying your butt in HD, and releasing 14 boxes of Donuts during the Final All-Hands, BizCorp’s stock briefly turned into a meme coin before you vanished on a skateboard.',
      boxIdx: 3
    },
    survivor_grind: {
      title: '💼 ENDING 6: LAST CUBICLE STANDING',
      subtitle: 'True Survivor — Outlasted the Quarter',
      desc: 'The floor is eerily quiet and cardboard boxes line every aisle, yet your badge still turns green. Brenda calls you "resilient." You immediately start updating your resume.',
      boxIdx: 4
    }
  };

  const info = ENDINGS[endingType] || ENDINGS.survivor_grind;
  const gridLabels = [
    'Rogue Genius', 'Rising Star', 'C-Suite Cyborg',
    'Chaos Legend', 'Reliable Cog', 'Suck-Up Pro',
    'PIP Victim', 'Quiet Quitter', 'Free Human'
  ];

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="modal-card paper-theme">
      <div class="modal-header" style="border-color:#b8a789;">
        <div>
          <div class="modal-title" style="color:#991b1b;">${info.title}</div>
          <div class="modal-subtitle">${info.subtitle}</div>
        </div>
      </div>

      <p style="font-size:0.98rem;line-height:1.5;margin-bottom:14px;">${info.desc}</p>

      <div style="font-weight:900;font-size:0.86rem;">9-BOX TALENT GRID CALIBRATION REPORT:</div>
      <div class="nine-box">
        ${gridLabels.map((lbl, i) => `
          <div class="nine-cell ${i === info.boxIdx ? 'highlighted' : ''}" style="color:${i === info.boxIdx ? '#fef08a' : '#e2e8f0'};">
            ${i === info.boxIdx ? '⭐ YOU: ' : ''}${lbl}
          </div>
        `).join('')}
      </div>

      <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.86rem;margin:10px 0 16px;">
        <span><strong>Days Survived:</strong> ${s.day}</span>
        <span><strong>Total KPIs:</strong> ${s.totalKpi}</span>
        <span><strong>Ties Unlocked:</strong> ${s.unlockedTies.length}/10</span>
        <span><strong>Achievements:</strong> ${s.achievements.length}/10</span>
      </div>

      <button class="btn btn-primary" id="btn-new-career" style="width:100%;">🔄 Start New Career (Keep Unlocked Ties &amp; Achievements)</button>
    </div>
  `;

  document.getElementById('btn-new-career').onclick = () => {
    audio.playSfx('click');
    root.classList.add('hidden');
    root.innerHTML = '';
    onRestart();
  };
}
