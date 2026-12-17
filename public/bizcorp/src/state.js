import { GAME_CONFIG } from './config.js';

const SAVE_KEY = 'bizcorp_roulayoff_v1';

export function createInitialRoster() {
  return [
    // Major Story NPCs
    { id: 'brenda', name: 'Brenda', title: 'VP of People Ops', dept: 'HR', major: true, alive: true, laidOffDay: null, room: 'lobby', deskId: null, color: '#ec4899', hair: '#fde047', glasses: true },
    { id: 'chad', name: 'Chad', title: 'Director of Synergy', dept: 'Growth', major: true, alive: true, laidOffDay: null, room: 'conference', deskId: null, color: '#0284c7', hair: '#92400e', glasses: false },
    { id: 'karen', name: 'Karen', title: 'Chief People Officer', dept: 'C-Suite', major: true, alive: true, laidOffDay: null, room: 'csuite', deskId: 'desk_karen', color: '#7c3aed', hair: '#e2e8f0', glasses: true },
    { id: 'derek', name: 'Derek', title: 'Senior Analyst', dept: 'Ops', major: true, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_derek', color: '#16a34a', hair: '#1e293b', glasses: true },
    { id: 'gary', name: 'Gary', title: 'Veteran Accountant', dept: 'Finance', major: true, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_gary', color: '#ca8a04', hair: '#cbd5e1', glasses: true },
    { id: 'mina', name: 'Mina', title: 'IT Systems Admin', dept: 'IT', major: true, alive: true, laidOffDay: null, room: 'it_copy', deskId: 'desk_mina', color: '#0d9488', hair: '#111827', glasses: false },
    { id: 'greg', name: 'Shady Greg', title: 'Facilities Liaison', dept: 'Facilities', major: true, alive: true, laidOffDay: null, room: 'lobby', deskId: null, color: '#475569', hair: '#334155', glasses: true },

    // Ambient Coworkers (thinned across layoff waves)
    { id: 'dave', name: 'Dave', title: 'Account Rep', dept: 'Sales', major: false, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_dave', color: '#3b82f6', hair: '#78350f', glasses: false },
    { id: 'priya', name: 'Priya', title: 'Product Designer', dept: 'UX', major: false, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_priya', color: '#e11d48', hair: '#0f172a', glasses: true },
    { id: 'kevin', name: 'Kevin', title: 'QA Associate', dept: 'Eng', major: false, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_kevin', color: '#ea580c', hair: '#a16207', glasses: false },
    { id: 'trish', name: 'Trish', title: 'Brand Evangelist', dept: 'Marketing', major: false, alive: true, laidOffDay: null, room: 'breakroom', deskId: 'desk_trish', color: '#9333ea', hair: '#f59e0b', glasses: false },
    { id: 'marcus', name: 'Marcus', title: 'Cloud Strategist', dept: 'Eng', major: false, alive: true, laidOffDay: null, room: 'it_copy', deskId: 'desk_marcus', color: '#059669', hair: '#1c1917', glasses: true },
    { id: 'chloe', name: 'Chloe', title: 'Scrum Cheerleader', dept: 'Agile', major: false, alive: true, laidOffDay: null, room: 'conference', deskId: 'desk_chloe', color: '#db2777', hair: '#7c2d12', glasses: false },
    { id: 'stan', name: 'Stan', title: 'Legacy Cobol Dev', dept: 'Eng', major: false, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_stan', color: '#64748b', hair: '#e2e8f0', glasses: true },
    { id: 'elena', name: 'Elena', title: 'Success Manager', dept: 'CS', major: false, alive: true, laidOffDay: null, room: 'lobby', deskId: 'desk_elena', color: '#0891b2', hair: '#451a03', glasses: false },
    { id: 'raj', name: 'Raj', title: 'Data Wrangler', dept: 'BI', major: false, alive: true, laidOffDay: null, room: 'cubicles', deskId: 'desk_raj', color: '#4f46e5', hair: '#09090b', glasses: true },
    { id: 'tiffany', name: 'Tiffany', title: 'Culture Coordinator', dept: 'HR', major: false, alive: true, laidOffDay: null, room: 'breakroom', deskId: null, color: '#f43f5e', hair: '#fef08a', glasses: false },
    { id: 'omar', name: 'Omar', title: 'Security Auditor', dept: 'SecOps', major: false, alive: true, laidOffDay: null, room: 'lobby', deskId: null, color: '#15803d', hair: '#1e293b', glasses: false }
  ];
}

export function loadUnlockedTies() {
  try {
    const raw = localStorage.getItem(SAVE_KEY + '_meta');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.unlockedTies)) return parsed.unlockedTies;
    }
  } catch (e) {}
  return ['corporate_blue'];
}

export function loadUnlockedAchievements() {
  try {
    const raw = localStorage.getItem(SAVE_KEY + '_meta');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.achievements)) return parsed.achievements;
    }
  } catch (e) {}
  return [];
}

function saveMeta(unlockedTies, achievements) {
  try {
    localStorage.setItem(SAVE_KEY + '_meta', JSON.stringify({ unlockedTies, achievements }));
  } catch (e) {}
}

class GameStateStore {
  constructor() {
    this.listeners = new Set();
    this.reset('coffee_addict', 'corporate_blue', false);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.listeners.forEach((fn) => fn(this.data));
  }

  reset(traitId = 'coffee_addict', starterTie = 'corporate_blue', started = false) {
    const trait = GAME_CONFIG.TRAITS.find((t) => t.id === traitId) || GAME_CONFIG.TRAITS[0];
    const metaTies = loadUnlockedTies();
    if (!metaTies.includes(starterTie)) metaTies.push(starterTie);
    const metaAch = loadUnlockedAchievements();

    this.data = {
      started,
      mode: started ? 'overworld' : 'intro', // 'intro' | 'overworld' | 'nightmare' | 'ended'
      day: 1,
      timeMinutes: GAME_CONFIG.WORKDAY_START_MIN,
      activeModal: null, // null | 'dialogue' | 'workstation' | 'combat' | 'roulette' | 'handbook' | 'ending' | 'event' | 'briefing'
      traitId: trait.id,
      equippedTie: starterTie,
      unlockedTies: metaTies,
      achievements: metaAch,
      morningBuff: null,

      player: {
        x: 6 * GAME_CONFIG.TILE_SIZE + 22,
        y: 15 * GAME_CONFIG.TILE_SIZE + 22,
        vx: 0,
        vy: 0,
        facingX: 0,
        facingY: 1,
        targetX: null,
        targetY: null,
        walkPhase: 0,
        skin: '#f6c7b6',
        hair: '#3b2516',
        suit: '#334155'
      },

      stats: {
        bandwidth: 100,
        morale: 85,
        stress: 10,
        comfort: 95,
        reputation: trait.id === 'suck_up' ? 15 : 0
      },

      kpiToday: 0,
      kpiGoal: 60,
      totalKpi: 0,
      careerIndex: 0,
      cash: trait.startCash,

      paths: {
        climber: trait.id === 'suck_up' ? 1 : 0,
        rebel: 0,
        chaos: trait.id === 'quiet_quitter' || trait.id === 'chaos_gremlin' ? 1 : 0
      },
      chosenPath: null, // 'climber' | 'rebel' | 'chaos'

      inventory: {
        coffee: 1,
        pizza: 0,
        donuts: 0,
        stapler: 0,
        nerf_blaster: 0,
        duct_tape: 0,
        headphones: 0,
        blackmail_drive: 0,
        exec_keycard: 0
      },

      roster: createInitialRoster(),
      laidOffLog: [], // { day, names: [] }
      activeQuest: {
        id: 'day1_onboard',
        title: 'Day 1: Speak with Brenda & Claim Your Cube',
        desc: 'Meet Brenda in the Lobby/Hallway, then locate your Cubicle Desk (NW) and clear a Workstation shift.'
      },
      completedQuests: [],
      flags: {
        talkedBrendaDay1: false,
        claimedDesk: false,
        didWorkstationDay1: false,
        helpedGaryPdf: false,
        checkedPizzaDay2: false,
        lunchSuspectsAsked: 0,
        solvedLunchMystery: false,
        defeatedXerox: false,
        defeatedToilet: false,
        defeatedDispenser: false,
        defeatedVending: false,
        defeatedSynergy: false,
        buttScannedXerox: false,
        microwavedFish: false,
        donutDistractionCount: 0,
        day3BranchDone: false,
        day4ClimaxDone: false,
        randomEventDay: 0,
        allHandsDay3Done: false
      },
      cooldowns: {},
      floatingTexts: [], // { x, y, text, color, life }
      donutDrop: null    // { x, y, timer }
    };

    saveMeta(this.data.unlockedTies, this.data.achievements);
    this.emit();
  }

  saveToDisk() {
    try {
      const payload = JSON.stringify(this.data);
      localStorage.setItem(SAVE_KEY, payload);
      return true;
    } catch (e) {
      return false;
    }
  }

  loadFromDisk() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.player || !parsed.roster) return false;
      parsed.activeModal = null;
      parsed.mode = 'overworld';
      if (!parsed.cooldowns || typeof parsed.cooldowns !== 'object') {
        parsed.cooldowns = {};
      }
      this.data = parsed;
      this.emit();
      return true;
    } catch (e) {
      return false;
    }
  }

  hasSave() {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch (e) {
      return false;
    }
  }

  adjustStats(deltas = {}, floatLabel = null) {
    const s = this.data.stats;
    if (deltas.bandwidth !== undefined) {
      const maxBw = this.data.morningBuff === 'well_rested' ? 120 : 100;
      s.bandwidth = Math.max(0, Math.min(maxBw, Math.round(s.bandwidth + deltas.bandwidth)));
    }
    if (deltas.morale !== undefined) {
      s.morale = Math.max(0, Math.min(100, Math.round(s.morale + deltas.morale)));
    }
    if (deltas.stress !== undefined) {
      let dStress = deltas.stress;
      if (dStress > 0 && this.data.traitId === 'quiet_quitter') dStress = Math.round(dStress * 0.65);
      s.stress = Math.max(0, Math.min(100, Math.round(s.stress + dStress)));
    }
    if (deltas.comfort !== undefined) {
      s.comfort = Math.max(0, Math.min(100, Math.round(s.comfort + deltas.comfort)));
    }
    if (deltas.reputation !== undefined) {
      let dRep = deltas.reputation;
      if (dRep > 0 && this.data.traitId === 'suck_up') dRep = Math.round(dRep * 1.25);
      s.reputation = Math.max(-100, Math.min(100, Math.round(s.reputation + dRep)));
    }
    if (deltas.kpi !== undefined) {
      let dKpi = deltas.kpi;
      if (dKpi > 0 && this.data.morningBuff === 'spreadsheet_trance') dKpi = Math.round(dKpi * 1.25);
      this.data.kpiToday += dKpi;
      this.data.totalKpi += dKpi;
    }
    if (deltas.cash !== undefined) {
      this.data.cash = Math.max(0, this.data.cash + deltas.cash);
    }

    if (floatLabel) {
      this.addFloatingText(this.data.player.x, this.data.player.y - 36, floatLabel, '#fde047');
    }

    this.checkCareerPromotion();
    this.emit();
  }

  checkCareerPromotion() {
    const rep = this.data.stats.reputation;
    const total = this.data.totalKpi;
    let tier = 0;
    if (total >= 60 && rep >= 5) tier = 1;
    if (total >= 130 && rep >= 18) tier = 2;
    if (total >= 210 && rep >= 35) tier = 3;
    if (total >= 300 && rep >= 55) tier = 4;
    if (tier > this.data.careerIndex) {
      this.data.careerIndex = tier;
    }
  }

  addFloatingText(x, y, text, color = '#fde047') {
    this.data.floatingTexts.push({ x, y, text, color, life: 1.5 });
  }

  addItem(itemId, count = 1) {
    this.data.inventory[itemId] = (this.data.inventory[itemId] || 0) + count;
    this.emit();
  }

  unlockTie(tieId) {
    if (!this.data.unlockedTies.includes(tieId)) {
      this.data.unlockedTies.push(tieId);
      saveMeta(this.data.unlockedTies, this.data.achievements);
      if (this.data.unlockedTies.length >= 5) {
        this.unlockAchievement('tie_collector');
      }
      this.emit();
      return true;
    }
    return false;
  }

  unlockAchievement(achId) {
    if (!this.data.achievements.includes(achId)) {
      this.data.achievements.push(achId);
      saveMeta(this.data.unlockedTies, this.data.achievements);
      this.emit();
      return true;
    }
    return false;
  }

  addPathScore(path, amount = 1) {
    if (this.data.paths[path] !== undefined) {
      this.data.paths[path] += amount;
      this.emit();
    }
  }

  getCooldownRemaining(key) {
    const map = this.data.cooldowns;
    if (!map) return 0;
    const entry = map[key];
    if (!entry || entry.day !== this.data.day) return 0;
    if (entry.untilMin === Infinity || entry.untilMin === null) return Infinity;
    const remaining = entry.untilMin - this.data.timeMinutes;
    return remaining > 0 ? remaining : 0;
  }

  isOnCooldown(key) {
    return this.getCooldownRemaining(key) > 0;
  }

  setCooldown(key, durationMinutes) {
    if (!this.data.cooldowns) this.data.cooldowns = {};
    this.data.cooldowns[key] = {
      day: this.data.day,
      untilMin: durationMinutes === Infinity
        ? GAME_CONFIG.WORKDAY_END_MIN + 1
        : this.data.timeMinutes + durationMinutes
    };
  }

  formatCooldown(key) {
    const rem = this.getCooldownRemaining(key);
    if (rem <= 0) return '';
    if (!Number.isFinite(rem) || this.data.timeMinutes + rem >= GAME_CONFIG.WORKDAY_END_MIN) {
      return 'tomorrow';
    }
    const minsTotal = Math.ceil(rem);
    const hrs = Math.floor(minsTotal / 60);
    const mins = minsTotal % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}m`;
  }
}

export const gameState = new GameStateStore();
