export const GAME_CONFIG = {
  TILE_SIZE: 44,
  MAP_COLS: 48,
  MAP_ROWS: 30,
  WORKDAY_START_MIN: 9 * 60,   // 9:00 AM
  WORKDAY_END_MIN: 17 * 60,    // 5:00 PM
  DAY_DURATION_SEC: 135,       // 2m15s real-time per full 8-hour shift (pauses in modals)
  MAX_DAYS: 5,

  CAREER_TIERS: [
    'Entry-Level Grinder',
    'Senior Synergy Associate',
    'Middle Manager of Vibes',
    'Director of Bandwidth',
    'VP of Alignment',
    'Chief Executive Overlord'
  ],

  TRAITS: [
    {
      id: 'coffee_addict',
      name: 'Coffee Addict',
      desc: 'Breakroom coffee gives +35 Bandwidth & +8 Morale, and you move 12% faster.',
      startCash: 25
    },
    {
      id: 'quiet_quitter',
      name: 'Quiet Quitter',
      desc: 'Stress rises 35% slower and you start with a secret Chaos edge.',
      startCash: 25
    },
    {
      id: 'suck_up',
      name: 'Suck-Up Prodigy',
      desc: 'Start with +15 Reputation and earn extra Reputation from corporate buzzwords.',
      startCash: 30
    },
    {
      id: 'chaos_gremlin',
      name: 'Chaos Gremlin',
      desc: 'Deal +25% damage in Appliance Combat and start with $40 for shady deals.',
      startCash: 40
    }
  ],

  TIES: [
    { id: 'corporate_blue', name: 'Synergy Navy', color: '#2563eb', stripe: '#93c5fd', desc: 'Standard-issue onboarding polyester.' },
    { id: 'crimson_power', name: 'Hostile Takeover Red', color: '#dc2626', stripe: '#fca5a5', desc: 'Screams "I scheduled this 7 AM meeting."' },
    { id: 'golden_kpi', name: 'Q4 Bonus Gold', color: '#d97706', stripe: '#fef08a', desc: 'Reflects fluorescent lights like a coin.' },
    { id: 'pizza_grease', name: 'Breakroom Pepperoni', color: '#ea580c', stripe: '#fde047', desc: 'Earned via mandatory morale pizza.' },
    { id: 'magenta_toner', name: 'PC Load Magenta', color: '#db2777', stripe: '#f9a8d4', desc: 'Torn from the conquered Xerox 9000.' },
    { id: 'mint_plumber', name: 'Emergency Flush Teal', color: '#0d9488', stripe: '#99f6e4', desc: 'Victory trophy of the Executive Restroom.' },
    { id: 'midnight_black', name: 'Guillotine Noir', color: '#111827', stripe: '#94a3b8', desc: 'Worn when restructuring whole divisions.' },
    { id: 'neon_dream', name: 'REM-Cycle Violet', color: '#9333ea', stripe: '#f0abfc', desc: 'Pulsates softly after surviving a nightmare.' },
    { id: 'union_stripe', name: 'Solidarity Emerald', color: '#16a34a', stripe: '#bbf7d0', desc: 'Mina & Derek swear it boosts backbone.' },
    { id: 'rainbow_chaos', name: 'Reply-All Prism', color: '#ec4899', stripe: '#22d3ee', desc: 'Shady Greg says it voids your NDA.' }
  ],

  MORNING_BUFFS: {
    well_rested: { id: 'well_rested', name: 'Well-Rested', desc: '+20 Max Bandwidth today & -15 starting Stress', stressDelta: -15, bwDelta: 20, moveBonus: 0 },
    caffeine_jitters: { id: 'caffeine_jitters', name: 'Caffeine Jitters', desc: '+18% Move Speed & +15% Combat Crit, +10 Stress', stressDelta: 10, bwDelta: 10, moveBonus: 0.18 },
    existential_clarity: { id: 'existential_clarity', name: 'Existential Clarity', desc: '+15 Morale & +10 Reputation resistance', stressDelta: -5, bwDelta: 5, moveBonus: 0.05 },
    sleep_deprived: { id: 'sleep_deprived', name: 'Sleep-Deprived', desc: '-15 Bandwidth & +15 Stress (nightmares hit hard)', stressDelta: 15, bwDelta: -15, moveBonus: -0.05 },
    spreadsheet_trance: { id: 'spreadsheet_trance', name: 'Spreadsheet Trance', desc: '+25% KPI gain from Workstation tasks', stressDelta: 5, bwDelta: 0, moveBonus: 0 }
  },

  ITEMS: {
    coffee: { id: 'coffee', name: 'Breakroom Coffee', icon: '☕', desc: '+30 Bandwidth, -5 Comfort, +5 Stress (in combat: +20 HP).' },
    pizza: { id: 'pizza', name: 'Lukewarm Pizza Slice', icon: '🍕', desc: '+25 Bandwidth, +12 Morale (in combat: heals 30 Sanity).' },
    donuts: { id: 'donuts', name: 'Box of Donuts', icon: '🍩', desc: 'Distracts nearby coworkers yelling "OOH DONUTS!" or restores +25 Morale.' },
    stapler: { id: 'stapler', name: 'Red Swingline Stapler', icon: '📎', desc: 'Weapon! Deals heavy melee damage in Appliance Combat.' },
    nerf_blaster: { id: 'nerf_blaster', name: 'Foam Dart Blaster', icon: '🔫', desc: 'Shady Greg special! Rapid 3-dart burst in Appliance Combat.' },
    duct_tape: { id: 'duct_tape', name: 'Industrial Duct Tape', icon: '🩹', desc: 'Stuns / jams an angry appliance for 1 full turn!' },
    headphones: { id: 'headphones', name: 'Noise-Cancelling Cans', icon: '🎧', desc: 'Blocks stress spikes and grants +25 Morale.' },
    blackmail_drive: { id: 'blackmail_drive', name: 'Project Guillotine USB', icon: '💾', desc: 'Proof of SYNERGY-9000 mass layoff plans.' },
    exec_keycard: { id: 'exec_keycard', name: 'Executive Keycard', icon: '🪪', desc: 'Unlocks the C-Suite SYNERGY-9000 Mainframe.' }
  },

  GLOSSARY: [
    { term: 'Right-Sizing', def: 'Corporate speak for firing 30% of the building while keeping the snacks.' },
    { term: 'OKRs & KPIs', def: 'Arbitrary numbers invented on Monday so you feel guilty by Friday.' },
    { term: 'Per My Last Email', def: 'Weaponized politeness meaning "Did you even read the words I sent you?"' },
    { term: 'Pizza Party', def: 'A $14 cheese pie offered in lieu of a living wage or surviving coworkers.' },
    { term: 'Quiet Quitting', def: 'Doing the exact job you are paid to do, which executives treat as treason.' },
    { term: 'Coffee Badging', def: 'Swiping into the lobby, grabbing an espresso, and fleeing back home.' },
    { term: 'RTO Mandate', def: 'Forcing you to commute 45 minutes to sit on a video call in a louder room.' },
    { term: 'We Are a Family', def: 'Expect unpaid overtime today and an abrupt Slack deactivation tomorrow.' },
    { term: 'PIP (Improvement Plan)', def: 'A 30-day countdown timer disguised as mentorship.' },
    { term: 'Circle Back', def: 'Polite code for "I am never going to look at this again."' },
    { term: 'Bandwidth', def: 'How much soul you have left before your brain starts buffering.' },
    { term: '360 Feedback', def: 'Anonymous peer roasting packaged as personal growth.' }
  ],

  ACHIEVEMENTS: [
    { id: 'quit_day_1', name: 'Immediate Exit', desc: 'Rejected the job offer before even sitting down.' },
    { id: 'pc_load_demolished', name: 'PC Load Demolished', desc: 'Defeated the Xerox 9000 Copier.' },
    { id: 'plumbing_hero', name: 'Facilities Champion', desc: 'Conquered the Flush-O-Matic or Paper Towel Dispenser.' },
    { id: 'snack_liberator', name: 'Snack Liberator', desc: 'Prized victory from the Snack-Tron 3000.' },
    { id: 'badge_zero', name: 'Inbox Zero Hero', desc: 'Cleared a Badge Hero shift with high combos.' },
    { id: 'bug_exterminator', name: 'Ship It Anyway', desc: 'Squashed every bug in the Sprint Box.' },
    { id: 'tie_collector', name: 'Dressed to Layoff', desc: 'Unlocked 5 or more collectible neckties.' },
    { id: 'microwave_menace', name: 'Crime Against Breakroom', desc: 'Microwaved questionable leftovers.' },
    { id: 'donut_riot', name: 'Ooh, Donuts!', desc: 'Lured coworkers with a Box of Donuts.' },
    { id: 'synergy_slayer', name: 'Mainframe Down', desc: 'Toppled SYNERGY-9000 or mastered the C-Suite.' }
  ],

  JARGON_NOTIFICATIONS: [
    'Stakeholder alignment achieved!',
    'Synergy needle successfully nudged.',
    'Low-hanging fruit aggressively harvested.',
    'Bandwidth check: still breathing.',
    'Cross-functional optics optimized!',
    'Circling back on yesterday’s circle-back.',
    'Value proposition monetized (theoretically).'
  ]
};
