import { gameState } from './state.js';
import { audio } from './audio.js';
import { GAME_CONFIG } from './config.js';

export function openWorkstationModal({ onShiftComplete, notify }) {
  const s = gameState.data;
  s.activeModal = 'workstation';
  gameState.emit();

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  let activeTimers = [];
  function clearAllTimers() {
    activeTimers.forEach((id) => clearInterval(id));
    activeTimers = [];
  }

  function closeWorkstation() {
    clearAllTimers();
    s.activeModal = null;
    root.classList.add('hidden');
    root.innerHTML = '';
    gameState.emit();
  }

  function renderDesktop() {
    clearAllTimers();
    const slackCd = gameState.formatCooldown('workstation_slack');
    root.innerHTML = `
      <div class="modal-card os-desktop">
        <div class="modal-header">
          <div>
            <div class="modal-title">💻 BIZCORP WORKSTATION OS v4.2</div>
            <div class="modal-subtitle">Keystroke surveillance is active. Choose a productivity portal!</div>
          </div>
          <button class="btn btn-danger" id="os-close">Log Off <span class="kbd-hint">[Esc]</span></button>
        </div>

        <div class="os-apps">
          <button class="os-app-card" id="app-badge-hero">
            <div style="font-size:1.7rem;">🔔</div>
            <div style="font-weight:900;margin:4px 0;">Badge Hero (Notify Clicker)</div>
            <div style="font-size:0.8rem;color:#cbd5e1;">Clear red notification badges across 6 cursed apps before Anxiety hits 100%!</div>
            <div style="margin-top:8px;font-size:0.75rem;color:#4ade80;">Reward: +22–38 KPI, +$10</div>
          </button>

          <button class="os-app-card" id="app-squash-bugs">
            <div style="font-size:1.7rem;">🪲</div>
            <div style="font-weight:900;margin:4px 0;">Squash Bugs (Sprint Box)</div>
            <div style="font-size:0.8rem;color:#cbd5e1;">Cram features like Stapler &amp; AI Wrapper into the Ship Box, then squash every bug they spawn!</div>
            <div style="margin-top:8px;font-size:0.75rem;color:#4ade80;">Reward: +25–40 KPI, +$12</div>
          </button>

          <button class="os-app-card" id="app-email-triage">
            <div style="font-size:1.7rem;">📧</div>
            <div style="font-weight:900;margin:4px 0;">Passive-Aggressive Email Triage</div>
            <div style="font-size:0.8rem;color:#cbd5e1;">Reply to corporate emergencies using weapons-grade politeness &amp; buzzwords.</div>
            <div style="margin-top:8px;font-size:0.75rem;color:#4ade80;">Reward: +20 KPI, +Reputation</div>
          </button>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.18);">
          <button class="btn btn-gold" id="btn-slack-break" ${slackCd ? 'disabled' : ''}>🛋️ Pretend to Work (${slackCd ? `Cooldown: ${slackCd === 'tomorrow' ? 'Next Shift' : slackCd}` : 'Slack Off: +12 Morale, -12 Stress'})</button>
        </div>
      </div>
    `;

    document.getElementById('os-close').onclick = closeWorkstation;
    document.getElementById('app-badge-hero').onclick = startBadgeHero;
    document.getElementById('app-squash-bugs').onclick = startSquashBugs;
    document.getElementById('app-email-triage').onclick = startEmailTriage;
    document.getElementById('btn-slack-break').onclick = () => {
      if (gameState.isOnCooldown('workstation_slack')) return;
      gameState.setCooldown('workstation_slack', 120);
      audio.playSfx('click');
      gameState.adjustStats({ morale: 12, stress: -12, bandwidth: 8 }, 'Coffee Badging...');
      gameState.addPathScore('chaos', 1);
      if (notify) notify('You moved your mouse every 4 minutes while staring at memes.', 'info');
      closeWorkstation();
    };
  }

  // --- MINIGAME 1: BADGE HERO / NOTIFY CLICKER ---
  function startBadgeHero() {
    clearAllTimers();
    const apps = [
      { id: 'slacker', name: 'Slacker', icon: '💬', count: 1, boss: false },
      { id: 'teems', name: 'Teems', icon: '📹', count: 0, boss: false },
      { id: 'outlock', name: 'Outlock', icon: '📨', count: 2, boss: false },
      { id: 'jiro', name: 'Jiro Tickets', icon: '🎫', count: 0, boss: false },
      { id: 'cal', name: 'Calender', icon: '📅', count: 1, boss: false },
      { id: 'hr', name: 'HR Portal', icon: '🚨', count: 0, boss: false }
    ];

    let timeLeft = 22;
    let cleared = 0;
    let anxiety = 15;
    let ended = false;

    function finish(won) {
      if (ended) return;
      ended = true;
      clearAllTimers();
      s.flags.didWorkstationDay1 = true;
      if (won) {
        const kpi = Math.min(40, 18 + Math.floor(cleared * 1.1));
        gameState.adjustStats({ kpi, bandwidth: -14, stress: 8, cash: 10 }, `+${kpi} KPI!`);
        if (cleared >= 18) gameState.unlockAchievement('badge_zero');
        audio.playSfx('ding');
        if (notify) notify(`Badge Hero complete! Cleared ${cleared} pings (+${kpi} KPI, +$10).`, 'info');
      } else {
        gameState.adjustStats({ kpi: 10, bandwidth: -16, stress: 18 }, 'Anxiety Spike!');
        audio.playSfx('error');
        if (notify) notify('Notification overload! You still salvaged +10 KPI.', 'warn');
      }
      if (onShiftComplete) onShiftComplete();
      closeWorkstation();
    }

    function draw() {
      root.innerHTML = `
        <div class="modal-card os-desktop">
          <div class="modal-header">
            <div>
              <div class="modal-title">🔔 BADGE HERO: ANXIETY CITY</div>
              <div class="modal-subtitle">Click glowing apps to purge red badges! Watch for "Can we chat?" boss pings!</div>
            </div>
            <button class="btn btn-ghost" id="bh-back">Abort</button>
          </div>

          <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-weight:800;margin-bottom:8px;">
            <span>CLEARED: <span style="color:#4ade80;">${cleared}</span></span>
            <span>ANXIETY: <span style="color:${anxiety > 70 ? '#ef4444' : '#fde047'};">${Math.round(anxiety)}%</span></span>
            <span>SHIFT: ${timeLeft}s</span>
          </div>

          <div class="badge-grid">
            ${apps.map((a, idx) => `
              <button class="app-tile ${a.count > 0 ? 'has-ping' : ''} ${a.boss ? 'boss-ping' : ''}" data-idx="${idx}">
                ${a.count > 0 ? `<span class="notif-pip">${a.count}</span>` : ''}
                <div style="font-size:1.9rem;">${a.icon}</div>
                <div>${a.name}</div>
                <div style="font-size:0.7rem;color:#fca5a5;min-height:14px;">${a.boss ? '"Can we chat?"' : (a.count > 0 ? 'URGENT!' : 'Inbox Zero')}</div>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      document.getElementById('bh-back').onclick = renderDesktop;
      root.querySelectorAll('.app-tile').forEach((btn) => {
        btn.onpointerdown = (e) => {
          e.preventDefault();
          const idx = Number(btn.dataset.idx);
          const app = apps[idx];
          if (app.count > 0) {
            cleared += app.count;
            anxiety = Math.max(0, anxiety - (app.boss ? 10 : 4));
            app.count = 0;
            app.boss = false;
            audio.playSfx('click');
          } else {
            anxiety = Math.min(100, anxiety + 3);
          }
          draw();
        };
      });
    }

    const spawnTimer = setInterval(() => {
      const target = apps[Math.floor(Math.random() * apps.length)];
      target.count += 1;
      if (Math.random() < 0.25) target.boss = true;
      const totalUnread = apps.reduce((sum, a) => sum + a.count, 0);
      anxiety = Math.min(100, anxiety + totalUnread * 1.15);
      if (anxiety >= 100) {
        finish(false);
        return;
      }
      draw();
    }, 650);

    const clockTimer = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 0) {
        finish(true);
      } else {
        draw();
      }
    }, 1000);

    activeTimers.push(spawnTimer, clockTimer);
    draw();
  }

  // --- MINIGAME 2: SQUASH BUGS ---
  function startSquashBugs() {
    clearAllTimers();
    const features = [
      { name: '📎 Stapler Module', bugs: 3, value: 10 },
      { name: '🤖 AI Buzzword Wrapper', bugs: 4, value: 14 },
      { name: '🌙 Forced Dark Mode', bugs: 2, value: 8 }
    ];
    let bugs = [];
    let shippedScore = 0;
    let squashed = 0;
    let timeLeft = 22;
    let ended = false;

    function spawnBugBatch(count) {
      for (let i = 0; i < count; i++) {
        bugs.push({
          id: Math.random().toString(36).slice(2),
          x: 10 + Math.random() * 80,
          y: 14 + Math.random() * 74,
          vx: (Math.random() - 0.5) * 3.5,
          vy: (Math.random() - 0.5) * 3.5,
          emoji: Math.random() < 0.5 ? '🪲' : '🐛'
        });
      }
    }
    spawnBugBatch(4);

    function finish() {
      if (ended) return;
      ended = true;
      clearAllTimers();
      s.flags.didWorkstationDay1 = true;
      const cleanBonus = bugs.length === 0 ? 12 : 0;
      const kpi = Math.min(42, 16 + Math.floor((shippedScore + squashed * 2 + cleanBonus) * 0.5));
      if (bugs.length === 0 && squashed >= 6) gameState.unlockAchievement('bug_exterminator');
      gameState.adjustStats({ kpi, bandwidth: -14, stress: 7, cash: 12 }, `+${kpi} KPI!`);
      audio.playSfx('fanfare');
      if (notify) notify(`Shipped Sprint! Squashed ${squashed} bugs (+${kpi} KPI, +$12).`, 'info');
      if (onShiftComplete) onShiftComplete();
      closeWorkstation();
    }

    function draw() {
      root.innerHTML = `
        <div class="modal-card os-desktop">
          <div class="modal-header">
            <div>
              <div class="modal-title">🪲 SQUASH BUGS: CRAM &amp; SHIP</div>
              <div class="modal-subtitle">Cram features into the Ship Box for Points, then click scurrying bugs to squash them!</div>
            </div>
            <button class="btn btn-ghost" id="sb-back">Abort</button>
          </div>

          <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-weight:800;margin-bottom:8px;">
            <span>FEATURE VALUE: <span style="color:#38bdf8;">${shippedScore}</span></span>
            <span>BUGS LEFT: <span style="color:${bugs.length > 0 ? '#ef4444' : '#4ade80'};">${bugs.length}</span></span>
            <span>TIME: <span id="sb-time">${timeLeft}s</span></span>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            ${features.map((f, idx) => `<button class="btn btn-primary cram-btn" data-idx="${idx}">+ Cram ${f.name}</button>`).join('')}
            <button class="btn btn-success" id="btn-ship-now">🚀 Ship Build Now!</button>
          </div>

          <div class="squash-arena" id="squash-arena">
            ${bugs.map((b) => `<div class="bug-sprite" data-id="${b.id}" style="left:${b.x}%;top:${b.y}%;">${b.emoji}</div>`).join('')}
            ${bugs.length === 0 ? '<div style="text-align:center;padding-top:105px;color:#4ade80;font-weight:900;">ZERO BUGS! READY TO SHIP OR CRAM MORE!</div>' : ''}
          </div>
        </div>
      `;

      document.getElementById('sb-back').onclick = renderDesktop;
      document.getElementById('btn-ship-now').onclick = finish;
      root.querySelectorAll('.cram-btn').forEach((btn) => {
        btn.onclick = () => {
          const f = features[Number(btn.dataset.idx)];
          shippedScore += f.value;
          spawnBugBatch(f.bugs);
          audio.playSfx('stamp');
          draw();
        };
      });
      root.querySelectorAll('.bug-sprite').forEach((el) => {
        el.onpointerdown = (e) => {
          e.preventDefault();
          const id = el.dataset.id;
          bugs = bugs.filter((b) => b.id !== id);
          squashed++;
          // Squashing a bug occasionally spawns 1 regression bug!
          if (Math.random() < 0.22) spawnBugBatch(1);
          audio.playSfx('hit');
          draw();
        };
      });
    }

    const moveTimer = setInterval(() => {
      bugs.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < 6 || b.x > 94) b.vx *= -1;
        if (b.y < 10 || b.y > 90) b.vy *= -1;
      });
      const arena = document.getElementById('squash-arena');
      if (arena) {
        arena.querySelectorAll('.bug-sprite').forEach((el) => {
          const b = bugs.find((item) => item.id === el.dataset.id);
          if (b) {
            el.style.left = b.x + '%';
            el.style.top = b.y + '%';
          }
        });
      }
    }, 90);

    const clockTimer = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) finish();
      else {
        const timeEl = document.getElementById('sb-time');
        if (timeEl) timeEl.textContent = `${timeLeft}s`;
      }
    }, 1000);

    activeTimers.push(moveTimer, clockTimer);
    draw();
  }

  // --- MINIGAME 3: EMAIL JARGON TRIAGE ---
  function startEmailTriage() {
    clearAllTimers();
    const prompts = [
      {
        from: 'Chad (Director of Synergy)',
        subject: 'URGENT: Need 40-slide deck in 12 mins',
        choices: [
          { text: '"Per my last email, the deck is already in the shared drive. Best,"', rep: 6, kpi: 10, path: 'climber' },
          { text: '"Let’s take this offline and circle back post-Q4!"', rep: 4, kpi: 8, path: 'rebel' },
          { text: 'Reply-All with just a blurry photo of a thumbs-up.', rep: -3, kpi: 6, path: 'chaos' }
        ]
      },
      {
        from: 'Brenda (People Ops)',
        subject: 'Mandatory 6:30 AM Culture Survey',
        choices: [
          { text: '"Humbled & grateful for this family! 10/10!"', rep: 8, kpi: 8, path: 'climber' },
          { text: '"Sharing constructive bandwidth feedback regarding pizza vs. rent."', rep: 2, kpi: 10, path: 'rebel' },
          { text: 'Attach a 90MB PDF of lasagna recipes.', rep: -4, kpi: 7, path: 'chaos' }
        ]
      },
      {
        from: 'Client (MegaCorp)',
        subject: 'Did anyone even read our requirements?',
        choices: [
          { text: '"Great alignment! Let’s schedule a deep dive to unpack your learnings."', rep: 7, kpi: 10, path: 'climber' },
          { text: '"Correct me if I’m wrong, please see bullet #2 attached twice."', rep: 3, kpi: 10, path: 'rebel' },
          { text: '"New phone who dis (sent from BizCorp iPad)"', rep: -5, kpi: 8, path: 'chaos' }
        ]
      }
    ];

    let idx = 0;
    let totalKpi = 0;
    let totalRep = 0;

    function draw() {
      if (idx >= prompts.length) {
        s.flags.didWorkstationDay1 = true;
        gameState.adjustStats({ kpi: totalKpi, reputation: totalRep, bandwidth: -10, cash: 8 }, `+${totalKpi} KPI!`);
        audio.playSfx('ding');
        const msg = GAME_CONFIG.JARGON_NOTIFICATIONS[Math.floor(Math.random() * GAME_CONFIG.JARGON_NOTIFICATIONS.length)];
        if (notify) notify(`Inbox Cleared! ${msg}`, 'info');
        if (onShiftComplete) onShiftComplete();
        closeWorkstation();
        return;
      }

      const p = prompts[idx];
      root.innerHTML = `
        <div class="modal-card os-desktop">
          <div class="modal-header">
            <div>
              <div class="modal-title">📧 OUTLOCK TRIAGE (${idx + 1}/${prompts.length})</div>
              <div class="modal-subtitle">From: ${p.from}</div>
            </div>
            <button class="btn btn-ghost" id="em-back">Abort</button>
          </div>
          <div class="dialogue-bubble">
            <strong>Subject:</strong> ${p.subject}
          </div>
          <div class="dialogue-choices">
            ${p.choices.map((c, ci) => `
              <button class="choice-btn email-choice" data-ci="${ci}">
                <span>${c.text}</span>
                <span class="choice-tag">${c.path.toUpperCase()}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
      document.getElementById('em-back').onclick = renderDesktop;
      root.querySelectorAll('.email-choice').forEach((btn) => {
        btn.onclick = () => {
          const c = p.choices[Number(btn.dataset.ci)];
          totalKpi += c.kpi;
          totalRep += c.rep;
          gameState.addPathScore(c.path, 1);
          audio.playSfx('click');
          idx++;
          draw();
        };
      });
    }

    draw();
  }

  renderDesktop();
}
