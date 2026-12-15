// Complete 99-Sector Campaign + Grand Finale (100)
// Faithfully captures the 11-chapter blueprint from REWRITE.md with crisp, non-filler 3D gameplay.

function s(id, chapterId, subIndex, name, subtitle, mode, mechTag, objective, params = {}, extra = {}) {
  return {
    id,
    chapterId,
    code: `${chapterId}.${subIndex}`,
    name,
    subtitle,
    mode,
    mechTag,
    objective,
    params,
    camera: extra.camera || null,
    form: extra.form || null,
    intro: extra.intro || null,
    outro: extra.outro || null,
  };
}

export const SECTORS = [
  // ================= CHAPTER 1: THE GOLDEN CAGE (1.1 - 1.9) =================
  s(1, 1, 1, 'The Marsh', 'Activation Site', 'purge', 'COMBAT + BIOMASS', 'Collect 6 Biomass & Purge 6 Deviants',
    { arena: 24, enemies: 6, enemyTypes: ['frog'], flies: 8, upgradePickup: 'wings' },
    {
      intro: {
        speaker: 'SYSTEM // CEREBRO-ROBE',
        color: '#00f0ff',
        lines: [
          'IN A WORLD WHERE THE FLY OVERLORDS REIGN SUPREME... A NEW ENFORCER HAS BEEN ACTIVATED.',
          'NEVER QUESTION THE MASK. NEVER LOOK BENEATH THE ROBE.',
          'DIRECTIVE: COLLECT BIOMASS UNITS. ELIMINATE ORGANIC DEVIANTS.',
        ],
      },
    }
  ),
  s(2, 1, 2, 'The Hive', 'Corridor Sterilization', 'purge', 'CONVEYORS + ARMOR', 'Crack Armored Deviants (Tongue RMB/E or Daggers)',
    { arena: 24, enemies: 7, enemyTypes: ['frog', 'armored'], conveyors: true, vents: true, flies: 8 }
  ),
  s(3, 1, 3, 'The Data Ponds', 'Reclamation', 'terminal', 'SECURITY TERMINAL', 'Activate the Data Terminal, then purge the ambush wave',
    { arena: 26, enemies: 8, enemyTypes: ['frog', 'armored'], terminalCount: 1, flies: 8 }
  ),
  s(4, 1, 4, 'The Exhaust', 'Waste Incineration', 'purge', 'SMOG + TOXIC POOLS', 'Navigate the toxic smog and purge all 8 Deviants',
    { arena: 26, enemies: 8, enemyTypes: ['frog', 'scavenger'], smog: true, toxicPools: 4, flies: 8 }
  ),
  s(5, 1, 5, 'The Spire', 'Vertical Ascension', 'spire', 'MULTI-TIER JUMP', 'Climb the 3 spire tiers and clear the summit guards',
    { arena: 22, tiers: 3, enemies: 7, enemyTypes: ['frog', 'jumper'], knockbackTraps: true, flies: 6 }
  ),
  s(6, 1, 6, 'The Catacombs', 'Subterranean Purge', 'purge', 'BREAKABLE WALLS', 'Shatter cracked containment walls & purge hidden Deviants',
    { arena: 26, enemies: 9, enemyTypes: ['frog', 'armored'], breakWalls: 4, flies: 8 }
  ),
  s(7, 1, 7, 'The Sky-Hive', 'Floating Hangar', 'platform', 'SKY DOCKS + GAUNTLET', 'Hold the floating sky docks against the wave assault',
    { arena: 24, skyDrop: true, enemies: 10, enemyTypes: ['frog', 'scavenger', 'armored'], flies: 8 }
  ),
  s(8, 1, 8, 'The Grand Corridor', 'Security Gates', 'switches', 'SEQUENTIAL SWITCHES', 'Trigger all 3 Security Switches while repelling elites',
    { arena: 26, switchCount: 3, enemies: 8, enemyTypes: ['armored', 'frog'], flies: 8 }
  ),
  s(9, 1, 9, 'The Council Chamber', 'The Severed Link', 'boss', 'OVERLORD BOSS', 'Defeat the Overlord to conclude your directive',
    { arena: 26, bossType: 'default', bossName: 'THE OVERLORD', bossHp: 45, upgradePickup: 'volley' },
    {
      outro: {
        speaker: 'COUNCILOR VEX',
        color: '#00f0ff',
        lines: [
          'ACCEPTABLE PERFORMANCE, FLYBORG. THE ORGANIC CONTAMINATION IS PURGED.',
          'FULFILL YOUR FINAL DIRECTIVE: RECYCLE YOURSELF.',
          '[ALERT] ROBE INTEGRITY — FAILING. CEREBRO-MASK DEACTIVATING...',
          '...WAIT. GREEN SKIN? WEBBED HANDS?! YOU WERE NEVER A MACHINE.',
        ],
      },
    }
  ),

  // ================= CHAPTER 2: FROM THE ASHES (2.1 - 2.9) =================
  s(10, 2, 1, 'The Scrapheap', 'Waking Nightmare', 'dialogue_story', 'UNROBED AWAKENING', 'Crawl past the fallen frogs & reach the scrap exit beacon',
    { arena: 22, propTheme: 'graveyard', enemies: 0, flies: 5 },
    {
      intro: {
        speaker: 'FLYBORG (UNROBED)',
        color: '#00ff88',
        lines: [
          'SYSTEMS... GONE. THE ROBE LIES EMPTY IN THE ASH.',
          'THESE BODIES AROUND ME... THEY ARE MY OWN KIND. I SLAUGHTERED THEM.',
          'NO WEAPONS. ONLY MY OWN LEGS AND THIS... TONGUE.',
        ],
      },
    }
  ),
  s(11, 2, 2, 'The Toxic Gutter', 'Bare Reflexes', 'platform', 'PIPE PLATFORMING', 'Hop across rusted pipes over lethal caustic sludge (SPACE)',
    { arena: 26, skyDrop: true, pipeCourse: true, enemies: 3, enemyTypes: ['scavenger'], flies: 5 }
  ),
  s(12, 2, 3, 'Debris Fields', 'Heavy Footsteps', 'platform', 'ASH SLOW + JUMP', 'Hop between solid scrap pads—ash slows movement by 50%',
    { arena: 26, ashSlow: true, enemies: 5, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(13, 2, 4, 'Sorting Facility Beta', 'Stealth Gating', 'stealth', 'CRUSHERS + STEALTH', 'Avoid scavenger search cones & crushing pistons to reach exit',
    { arena: 26, crushers: 3, patrolCount: 3, enemies: 3, enemyTypes: ['scavenger'], flies: 5 }
  ),
  s(14, 2, 5, 'The Isolation Cells', 'Button Isolation', 'switches', 'CONTAINMENT DOORS', 'Hit 3 isolation buttons to trap scavengers & unlock exit',
    { arena: 24, switchCount: 3, enemies: 5, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(15, 2, 6, 'Compactor Room 7', 'The Floor is Scrap', 'compactor', 'RETRACTING TILES', 'Stay on solid ground as floor tiles retract—survive & exit!',
    { arena: 22, crumbleRate: 1.6, enemies: 4, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(16, 2, 7, 'The Rust Siphon', 'The Long Tongue', 'tongue_cross', 'TONGUE LEVERS', 'Use Tongue (RMB / E) across chasms to pull 3 rusted bridge levers',
    { arena: 26, leverCount: 3, skyDrop: true, enemies: 3, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(17, 2, 8, 'Hangar Perimeter', 'The Shadow Patch', 'stealth', 'SIREN STEALTH', 'Move during SIREN BLASTS; freeze when sirens go silent!',
    { arena: 26, sirenStealth: true, patrolCount: 4, enemies: 4, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(18, 2, 9, 'The Bio-Scanner', 'The Flesh Awakes', 'boss', 'SCAVENGER ALPHA', 'Defeat Scavenger Alpha & access the Medical Bio-Scanner',
    { arena: 24, bossType: 'spawner', bossName: 'SCRAP ALPHA', bossHp: 40, upgradePickup: 'poison_trail' },
    {
      outro: {
        speaker: 'MED-SCANNER TERMINAL',
        color: '#ffaa22',
        lines: [
          'SCANNING SUBSTRATE... WARNING: BIOLOGICAL ANOMALY DETECTED.',
          'RESULT: 100% AMPHIBIAN BIOMASS. CYBERNETIC OVERLAYS REJECTING.',
          'YOU WERE BORN FLESH, FROG. ESCAPE ON THE CARGO FREIGHTER IN BAY 2.',
        ],
      },
    }
  ),

  // ================= CHAPTER 3: THE CRIMSON CARGO (3.1 - 3.9) =================
  s(19, 3, 1, 'The Lower Bilge', 'Stowaway Walk', 'sidescroll_traverse', '2.5D SIDE-SCROLL', 'Navigate freighter bilge pipes & leap over hot steam jets',
    { length: 42, steamJets: 4, enemies: 3, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(20, 3, 2, 'Crew Quarters', 'The Social Web', 'dialogue_story', 'PONCHO DISGUISE', 'Blend in with alien crew & speak to the Quartermaster',
    { arena: 22, propTheme: 'quarters', enemies: 0, flies: 4 },
    {
      intro: {
        speaker: 'DECKHAND KRIK',
        color: '#ff6677',
        lines: [
          'Keep that ragged poncho pulled low, rookie. Council inspectors hate unlogged passengers.',
          'Head down to the Mess Hall. Big Buzz-Kole keeps the fuel taps open for strays.',
        ],
      },
    }
  ),
  s(21, 3, 3, 'The Mess Hall', 'Buzz-Kole', 'dialogue_story', 'MEET BUZZ-KOLE', 'Speak with Buzz-Kole at the automated fuel station',
    { arena: 22, propTheme: 'mess', enemies: 0, flies: 5 },
    {
      intro: {
        speaker: 'BUZZ-KOLE (WORKER FLY)',
        color: '#ffaa44',
        lines: [
          'You look a bit stringy for a scrapper, frog-kid. Relax—I ain’t calling the Council.',
          'We’re all just meat in the gears to Vex and his shiny chitin cronies.',
          'Help me clear the Hangar checkpoint and we’ll bust out together.',
        ],
      },
    }
  ),
  s(22, 3, 4, 'Hangar Games', 'The Swindled Code', 'minigame_cards', 'SPACE CARD DUEL', 'Win the Space Card Duel against Navigator Zik for a Security Chip',
    { gameKind: 'cards', opponent: 'Navigator Zik', targetWins: 2 }
  ),
  s(23, 3, 5, 'The Ventilation Grid', 'Tongue Tugging', 'sidescroll_traverse', 'OVERHEAD SWITCHES', 'Tongue-grab 3 ceiling exhaust switches to reverse fan airflow',
    { length: 44, ceilingSwitches: 3, windFans: true, enemies: 4, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(24, 3, 6, 'Cargo Hold C', 'The Weight Sorting', 'sidescroll_traverse', 'CRANE + GRAPPLE', 'Tongue-latch ceiling hooks over cargo chasms to cross the hold',
    { length: 46, grappleHooks: 4, enemies: 4, enemyTypes: ['scavenger', 'armored'], flies: 6 }
  ),
  s(25, 3, 7, 'Main Engineering', 'The Fuel Overclock', 'switches', 'REACTOR LEVERS', 'Flip 3 reactor coolant levers before the warp core overheats',
    { length: 40, switchCount: 3, enemies: 5, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(26, 3, 8, 'The Bridge Lift', 'The Last Quiet Ride', 'purge', 'ELEVATOR HOLD', 'Defend the rising bridge lift alongside Buzz-Kole’s spirit',
    { arena: 18, enemies: 7, enemyTypes: ['scavenger', 'armored'], flies: 6 },
    {
      intro: {
        speaker: 'BUZZ-KOLE',
        color: '#ffaa44',
        lines: [
          'When we touch down, kid, we’re ditching corporate shipping forever.',
          'Independent freighter crew. Just us, the stars, and zero Council orders.',
        ],
      },
    }
  ),
  s(27, 3, 9, 'Hangar Bay 4', 'The Metal Swatter', 'boss', 'SWATTER MECH', 'Survive the Swatter Mech ambush and dive for the Escape Pod!',
    { arena: 24, bossType: 'swatter', bossName: 'COUNCIL SWATTER MECH', bossHp: 55, upgradePickup: 'rapid_fire' },
    {
      intro: {
        speaker: 'COUNCIL ENFORCER',
        color: '#ff3355',
        lines: [
          'STOWAWAY DETECTED. WORKER BUZZ-KOLE: TERMINATED FOR TREASON.',
          'PREPARE FOR HYDRAULIC SANITIZATION, AMPHIBIAN.',
        ],
      },
      outro: {
        speaker: 'FLYBORG',
        color: '#00ff88',
        lines: [
          'BUZZ-KOLE... NO! THE ESCAPE POD HATCH IS BLOWN—HOLD ON!',
          'I WILL TEAR THAT COUNCIL APART. EVERY LAST ONE OF THEM.',
        ],
      },
    }
  ),

  // ================= CHAPTER 4: THE NEON LILY PADS (4.1 - 4.9) =================
  s(28, 4, 1, 'The Shifting Waterway', 'Classic Trope', 'platform', 'MOVING LILY PADS', 'Cross moving neon lily pads—electrified water is fatal!',
    { arena: 28, skyDrop: true, movingPads: true, enemies: 3, enemyTypes: ['windfly'], flies: 6 }
  ),
  s(29, 4, 2, 'The Glass Bridges', 'The Gale Paths', 'platform', 'WIND-FLY GUSTS', 'Cross narrow glass bridges while Wind-Flies push you sideways',
    { arena: 28, skyDrop: true, windGusts: true, enemies: 5, enemyTypes: ['windfly'], flies: 6 }
  ),
  s(30, 4, 3, 'The Overgrowth', 'Timing the Sink', 'platform', 'SINKING PADS', 'Lily pads sink 1.8s after landing—keep leaping forward!',
    { arena: 28, skyDrop: true, sinkingPads: true, enemies: 4, enemyTypes: ['windfly', 'frog'], flies: 6 }
  ),
  s(31, 4, 4, 'Siphon Station Echo', 'The Switch Matrix', 'tongue_cross', 'WATER GATE SWITCHES', 'Tongue-hit 3 glowing water gates to align bridges across the swamp',
    { arena: 26, skyDrop: true, leverCount: 3, enemies: 4, enemyTypes: ['windfly'], flies: 6 }
  ),
  s(32, 4, 5, 'The Dead Zone', 'Natural Instincts', 'platform', 'DASH DISABLED', 'Cyber boosters offline! Rely on natural frog hops & timing',
    { arena: 26, skyDrop: true, noDash: true, movingPads: true, enemies: 4, enemyTypes: ['windfly'], flies: 6 }
  ),
  s(33, 4, 6, 'The Luminescent Ridge', 'The Blind Leap', 'platform', 'PULSING PLATFORMS', 'Neon platforms pulse in and out of visibility every 2.5s!',
    { arena: 28, skyDrop: true, pulsingPads: true, enemies: 4, enemyTypes: ['windfly'], flies: 6 }
  ),
  s(34, 4, 7, 'The Great Lock', 'The Swarm Gate', 'platform', 'SNIPER BRIDGE', 'Sprint across the lock bridge while sniper towers rain plasma bolts',
    { arena: 30, skyDrop: true, sniperTowers: 3, enemies: 5, enemyTypes: ['windfly', 'scavenger'], flies: 6 }
  ),
  s(35, 4, 8, 'The Sunken Elevator', 'The Glass Descent', 'purge', 'TRENCH DESCENT', 'Survive enemy waves as the glass elevator plunges into the trench',
    { arena: 18, enemies: 9, enemyTypes: ['windfly', 'scavenger', 'armored'], flies: 8 }
  ),
  s(36, 4, 9, 'The Shell Vault', 'The Mass Production', 'boss', 'VAULT GUARDIAN', 'Defeat the Vault Guardian inside the graveyard of empty Flyborg robes',
    { arena: 26, propTheme: 'shellvault', bossType: 'cycler', bossName: 'VAULT WARDEN', bossHp: 60, upgradePickup: 'magnet' },
    {
      outro: {
        speaker: 'FLYBORG',
        color: '#00f0ff',
        lines: [
          'HUNDREDS OF IDENTICAL ROBES. EMPTY VISORS STARING BACK AT ME.',
          'THEY DIDN’T BUILD A SUIT FOR ME. THEY BUILT THOUSANDS OF ME.',
        ],
      },
    }
  ),

  // ================= CHAPTER 5: ECHOES OF CHRONOS (5.1 - 5.9) =================
  s(37, 5, 1, 'The Vault Threshold', 'The Armor of Time', 'stealth', 'IMMUNE CHRONO-GUARDS', 'Evade chrome Chrono-Guards (immune to weapons) & reach the rift',
    { arena: 24, patrolCount: 4, immuneGuards: true, flies: 5 },
    {
      intro: {
        speaker: 'ARCHIVAL BEACON',
        color: '#ffd45a',
        lines: [
          'TEMPORAL RESEARCH LAB DETECTED. CHRONO-GUARDS ARE PHASE-LOCKED.',
          'STEP INTO TEMPORAL RIFTS OR PRESS [T] TO SHIFT BETWEEN PAST AND PRESENT.',
        ],
      },
    }
  ),
  s(38, 5, 2, 'The First Rift', 'The Seed Theft', 'chronos', 'STEAL FLYTRAP SEEDS', 'Shift to the Gold Past [T] and grab 3 prehistoric Venus Fly Trap seeds',
    { arena: 24, seedCount: 3, chronoGuards: 2, flies: 6 }
  ),
  s(39, 5, 3, 'Planting the Trap', 'Causality 101', 'chronos', 'CAUSALITY PLANTING', 'Plant a Venus Trap seed in the Past soil pot, then shift to Present!',
    { arena: 24, pots: 2, chronoGuards: 2, flies: 6 }
  ),
  s(40, 5, 4, 'The Present Return', 'The Harvest Reap', 'chronos', 'TRAP CHRONO-GUARDS', 'Lure all 3 immune Chrono-Guards into your grown Venus Fly Traps!',
    { arena: 24, pots: 3, chronoGuards: 3, flies: 6 }
  ),
  s(41, 5, 5, 'Multi-Chamber Link', 'The Double Plant', 'chronos', 'DUAL-ERA PUZZLE', 'Plant 3 traps across eras & eliminate every patrolling Chrono-Guard',
    { arena: 26, pots: 3, chronoGuards: 4, flies: 7 }
  ),
  s(42, 5, 6, 'The Flooded Archive', 'The Water Bridge', 'chronos', 'FLOOD CANYON', 'Shatter the water conduit in the Past so buoyant pads rise in the Present',
    { arena: 26, floodPipe: true, pots: 1, chronoGuards: 2, flies: 6 }
  ),
  s(43, 5, 7, 'The Chrono Lock', 'The Synchronized Switch', 'chronos', 'TIMED ERA SWITCH', 'Pull the Past lever, then shift to Present [T] to pull the twin lever quickly!',
    { arena: 24, syncSwitch: true, chronoGuards: 2, flies: 6 }
  ),
  s(44, 5, 8, 'The Grand Laboratory', 'The Final Slip', 'chronos', 'RIFT COMBAT', 'Shift eras mid-fight to dodge stasis orbs & clear the lab',
    { arena: 26, pots: 2, chronoGuards: 3, enemies: 5, enemyTypes: ['scavenger', 'armored'], flies: 8 }
  ),
  s(45, 5, 9, 'The Core Terminal', 'The Traitor Prince', 'boss', 'CHRONO WARDEN', 'Defeat the Chrono Warden & play the locked historical data-log',
    { arena: 26, bossType: 'cycler', bossName: 'CHRONO ARCHIVIST', bossHp: 65, upgradePickup: 'plating' },
    {
      outro: {
        speaker: 'DATA-LOG // PRINCE AUSTIN',
        color: '#ffd45a',
        lines: [
          '"PROJECT GENESIS IS OPERATIONAL. THE FLY COUNCIL GRANTS OUR ROYAL LINE IMMUNITY..."',
          '"...THE OTHER FROGS ARE AN ACCEPTABLE COST FOR PROGRESS."',
          'THAT VOICE ON THE LOG... IT’S MINE. I WASN’T JUST A VICTIM. I BUILT THE CAGE.',
        ],
      },
    }
  ),

  // ================= CHAPTER 6: THE BIOMASS MARKET (6.1 - 6.9) =================
  s(46, 6, 1, 'The Nectar Gardens', 'Honey Farming', 'market', 'TONGUE NECTAR', 'Use Tongue (RMB/E) to harvest 6 Honey Flora without alerting drones',
    { arena: 24, nectarGoal: 6, patrolCount: 3, nonLethal: true, flies: 4 },
    {
      intro: {
        speaker: 'BAZAAR BROKER',
        color: '#e033ff',
        lines: [
          'Remember the market rule, little frog: "You catch more flies with honey."',
          'No shooting inside the Bazaar—use that tongue of yours to harvest sweet nectar.',
        ],
      },
    }
  ),
  s(47, 6, 2, 'The Trade Bazaar', 'The First Exchange', 'market', 'BARTER FOR PLATES', 'Harvest 6 Nectar & trade at the 3 Hull Merchant stalls',
    { arena: 24, nectarGoal: 6, stallCount: 3, patrolCount: 2, flies: 6 }
  ),
  s(48, 6, 3, "Smuggler's Alley", 'The Reputation Walk', 'dialogue_story', 'DIPLOMACY CHOICES', 'Negotiate with Smuggler Brokers to secure thruster schematics',
    { arena: 22, propTheme: 'bazaar', enemies: 0, flies: 5 },
    {
      intro: {
        speaker: 'SMUGGLER SYLPH',
        color: '#e033ff',
        lines: [
          'You smell like royal pond-water and burnt circuits, stranger.',
          'Show some manners and good honey, and these military thrusters are yours.',
        ],
      },
    }
  ),
  s(49, 6, 4, "The Broker's Den", 'The High Bribe', 'market', 'NECTAR QUOTA', 'Gather 8 Golden Nectar orbs to pay off the Aristocratic Broker',
    { arena: 26, nectarGoal: 8, stallCount: 1, patrolCount: 3, flies: 6 }
  ),
  s(50, 6, 5, 'Distillation Plant 9', 'The Silent Siphon', 'switches', 'VALVE ROUTING', 'Turn all 4 distillery valves to fill your private nectar tank',
    { arena: 24, switchCount: 4, patrolCount: 3, enemies: 0, flies: 6 }
  ),
  s(51, 6, 6, 'The Underbelly Lounge', 'The Card Bluff', 'minigame_cards', 'BLUFF DUEL', 'Out-bluff the Syndicate Shark in a high-stakes Encryption Key game',
    { gameKind: 'cards', opponent: 'Syndicate Shark', targetWins: 2 }
  ),
  s(52, 6, 7, 'The Scrapyard Docks', 'Component Sorting', 'market', 'CONVEYOR SORT', 'Tongue-pluck 6 rare Star-Parts off the moving belt before incineration!',
    { arena: 24, conveyorSort: 6, flies: 6 }
  ),
  s(53, 6, 8, "The Merchant's Apex", 'The Warp Purchase', 'market', 'HYPERDRIVE DEAL', 'Collect 10 Nectar/Biomass & acquire the Hyperdrive Core',
    { arena: 26, nectarGoal: 10, stallCount: 1, patrolCount: 4, flies: 8 }
  ),
  s(54, 6, 9, 'Hangar Slip 12', 'The Simulation Reveal', 'boss', 'SYNDICATE ENFORCER', 'Fend off the Council raid as your Starship completes assembly!',
    { arena: 26, bossType: 'sniper', bossName: 'BAZAAR ENFORCER', bossHp: 65, upgradePickup: 'inferno' },
    {
      outro: {
        speaker: 'THE MULTI-FACED MERCHANT',
        color: '#e033ff',
        lines: [
          'You fight hard for a frog who thinks this dirt is real, friend.',
          'Look at the sky vectors. Look at the polygon seams. The math doesn’t check out.',
          'This whole galaxy... it’s just a sandbox running on a server stack somewhere up top.',
        ],
      },
    }
  ),

  // ================= CHAPTER 7: THE GRAND RECONSTRUCTION (7.1 - 7.9) =================
  s(55, 7, 1, 'The Wasteland Outpost', 'The Stable', 'horsefly', 'TAME HORSEFLY', 'Mount the Armored Horsefly & soar across the desert beacons',
    { arena: 32, beaconCount: 3, enemies: 4, enemyTypes: ['scavenger'], flies: 8 },
    {
      intro: {
        speaker: 'FRONTIER TERMINAL',
        color: '#ffaa22',
        lines: [
          'ARMORED HORSEFLY MOUNT ACQUIRED. FLIGHT SPEED ENGAGED.',
          'PRESS [SPACE] TO GAIN ALTITUDE AND [SHIFT] FOR AERIAL BOOST.',
        ],
      },
    }
  ),
  s(56, 7, 2, 'Canyon Run', 'The Aerial Leap', 'horsefly', 'CANYON FLIGHT', 'Fly through 5 canyon checkpoint rings dodging rock pillars',
    { arena: 36, rings: 5, pillars: true, enemies: 3, enemyTypes: ['windfly'], flies: 8 }
  ),
  s(57, 7, 3, 'Foundation Stone', 'The Iron Hunt', 'horsefly', 'ROD EXTRACTION', 'Swoop & tongue-pluck 5 Titanium Rods from abandoned mineshafts',
    { arena: 32, rods: 5, enemies: 5, enemyTypes: ['scavenger', 'windfly'], flies: 8 }
  ),
  s(58, 7, 4, 'Grid Alignment', 'Building the Zapper', 'zapper', 'WIRE BUG ZAPPER', 'Activate all 4 Electrical Pylons to form the Light Trap perimeter!',
    { arena: 28, pylonCount: 4, enemies: 4, enemyTypes: ['scavenger'], flies: 6 }
  ),
  s(59, 7, 5, 'The First Swarm', 'Testing the Grid', 'zapper', 'BUG ZAPPER DEFENSE', 'Lure 14 swarming insects into the glowing Bug Zapper arc beams!',
    { arena: 28, pylonCount: 4, activeZapper: true, swarmGoal: 14, flies: 8 }
  ),
  s(60, 7, 6, 'The Core Delivery', 'Mount Escort', 'horsefly', 'PLASMA TOW', 'Fly the Plasma Core across the valley while dodging scout fire',
    { arena: 34, rings: 4, enemies: 6, enemyTypes: ['windfly', 'scavenger'], flies: 8 }
  ),
  s(61, 7, 7, 'The Second Swarm', 'The Sky Chase', 'horsefly', 'AERIAL DOGFIGHT', 'Intercept & destroy 10 sky-swarm drones before reaching the dish',
    { arena: 34, huntCount: 10, enemies: 10, enemyTypes: ['windfly', 'scavenger'], flies: 8 }
  ),
  s(62, 7, 8, 'Complete Integration', 'The Wired Net', 'zapper', '5-TOWER WIRING', 'Wire all 5 generator towers while the Light Trap holds off the swarm',
    { arena: 30, pylonCount: 5, activeZapper: true, swarmGoal: 12, flies: 8 }
  ),
  s(63, 7, 9, 'The Beacon Switch', 'The Neural Feedback', 'boss', 'CITADEL INTERCEPTOR', 'Destroy the Citadel Interceptor & pull the Master Beacon Switch!',
    { arena: 28, bossType: 'incinerator', bossName: 'ORBITAL INTERCEPTOR', bossHp: 75, upgradePickup: 'chain_lightning' },
    {
      outro: {
        speaker: 'NEURAL OVERLOAD',
        color: '#00ff88',
        lines: [
          'BEACON ONLINE — FEEDBACK LOOP SURGING — SKYBOX FRACTURING!',
          '[VISION FLASH]: PINK AMNIOTIC FLUID. COLD ELECTRODES WIRED INTO AN AMPHIBIAN SKULL.',
          'THE MERCHANT WAS RIGHT. MY REAL BODY IS LOCKED INSIDE THE FLY CITADEL.',
        ],
      },
    }
  ),

  // ================= CHAPTER 8: THE AMPHIBIAN ENCLAVE (8.1 - 8.9) =================
  s(64, 8, 1, 'The Jade Gates', 'The Royal Entry', 'dialogue_story', 'ISOMETRIC ENCLAVE', 'Walk the grand isometric plaza of the unsimulated Frog Capital',
    { arena: 26, propTheme: 'jade', enemies: 0, flies: 5 },
    {
      intro: {
        speaker: 'ELDER RIBBITON',
        color: '#00ffaa',
        lines: [
          'Welcome to the Enclave—the one sector of code the Fly Council cannot overwrite.',
          'Walk our jade pyramids, stranger, and remember what the frogs lost.',
        ],
      },
    }
  ),
  s(65, 8, 2, 'The Hall of Whispers', 'Lore Gathering', 'dialogue_story', 'HISTORIAN ARCHIVE', 'Consult the 3 Frog Historians on the Great Betrayal',
    { arena: 24, propTheme: 'jade', enemies: 0, flies: 5 },
    {
      intro: {
        speaker: 'HISTORIAN VERA',
        color: '#00ffaa',
        lines: [
          'Our people were not conquered by force alone. A royal prince gave the Flies our neural lattice.',
          'He promised immunity for the throne. Instead, all of us were caged in digital amber.',
        ],
      },
    }
  ),
  s(66, 8, 3, 'The First Trial', 'The Riddle of Water', 'minigame_cards', 'TRIAL OF WATER', 'Answer the Frog Elders’ Trial of Water logic riddles',
    { gameKind: 'riddle', topic: 'water' }
  ),
  s(67, 8, 4, 'The Second Trial', 'Geometric Jade', 'enclave_puzzle', 'LASER MIRRORS', 'Rotate the 3 Jade Mirror Pillars (E) to bounce beams into the Sun Jewel!',
    { arena: 24, mirrorCount: 3, flies: 6 }
  ),
  s(68, 8, 5, 'The Third Trial', 'The Path of Weight', 'enclave_puzzle', 'SCALE BALANCE', 'Tongue-pull 3 Gold Weights onto the Royal Balance Plates',
    { arena: 24, weightCount: 3, flies: 6 }
  ),
  s(69, 8, 6, 'The Inner Sanctum', 'The Royal Guard', 'switches', 'GENETIC SEAL', 'Align 3 Royal DNA Seals while evading palace defense pulses',
    { arena: 24, switchCount: 3, enemies: 4, enemyTypes: ['armored'], flies: 6 }
  ),
  s(70, 8, 7, 'The Courtyard of Kings', 'The Diplomatic Walk', 'minigame_cards', 'DIPLOMACY COUNCIL', 'Convince the Royal Ministers of your resolve for redemption',
    { gameKind: 'riddle', topic: 'diplomacy' }
  ),
  s(71, 8, 8, 'The Throne Room Approach', 'The Long Walk', 'dialogue_story', 'ANCESTOR HALL', 'Walk the Ancestor Hall toward the Frog King’s throne',
    { arena: 26, propTheme: 'jade', enemies: 0, flies: 6 },
    {
      intro: {
        speaker: 'ANCESTRAL HOLOGRAM',
        color: '#ffd45a',
        lines: [
          'STATUE OF PRINCE AUSTIN — RECORD EXPUNGED.',
          'ONLY ONE DUAL-HEMISPHERE MIND COULD STABILIZE THE CEREBRO-ROBE. YOURS.',
        ],
      },
    }
  ),
  s(72, 8, 9, 'The Confrontation', 'The Prince of Dust', 'boss', 'ROYAL AVATAR', 'Prove your redemption against the Frog King’s Jade Sentinel',
    { arena: 26, bossType: 'jumper', bossName: 'JADE SENTINEL', bossHp: 75 },
    {
      outro: {
        speaker: 'THE FROG KING',
        color: '#ffd45a',
        lines: [
          'YOU RETURN DEMANDING ANSWERS, PRINCE AUSTIN? YOUR ARROGANCE PUT US IN THESE CAGES.',
          'YET YOU BROKE THEIR LEASH AND CAME BACK. BREAK THE FIREWALL. WAKE UP. FREE US.',
        ],
      },
    }
  ),

  // ================= CHAPTER 9: THE GAUNTLET OF CLONES (9.1 - 9.9) =================
  s(73, 9, 1, 'Firewall Breach', 'The Mirror Awakening', 'glitch_arena', 'ROBE CLONES', 'Defeat 6 Robe Clones firing your own Chapter 1 Daggers!',
    { arena: 26, enemies: 6, enemyTypes: ['clone'], flies: 8 }
  ),
  s(74, 9, 2, 'The Glitched Siphon', 'The 30-Second Shift', 'glitch_arena', 'LIVE GLITCH MUTATORS', 'Survive random system glitches (Low Grav / Speed Surge) & purge 8 clones',
    { arena: 26, glitchCycle: true, enemies: 8, enemyTypes: ['clone', 'scavenger'], flies: 8 }
  ),
  s(75, 9, 3, 'The Data Tear', 'Chain Lightning Run', 'glitch_arena', 'GROUNDING PYLONS', 'Use grounding pylons for cover against Lightning Robe Clones',
    { arena: 26, groundingPylons: 4, enemies: 7, enemyTypes: ['clone'], flies: 8 }
  ),
  s(76, 9, 4, 'The Compression Vault', 'The Corridor Gauntlet', 'purge', 'ALL-ENEMY GAUNTLET', 'Clear Armored, Wind-Fly, and Robe Clone squads in the narrow vault',
    { arena: 24, enemies: 10, enemyTypes: ['armored', 'windfly', 'clone'], flies: 8 }
  ),
  s(77, 9, 5, 'The Broken Mirror', 'Double Trouble', 'boss', 'TWIN ROBE CLONES', 'Defeat the Twin Firewall Clones in mirror combat!',
    { arena: 26, bossType: 'cycler', bossName: 'MIRROR CLONE ALPHA', bossHp: 75, backToBackHp: 55 }
  ),
  s(78, 9, 6, 'The Infinite Void', 'The Falling Grid', 'compactor', 'VANISHING CODE FLOOR', 'Sprint forward as firewall floor tiles dissolve into code streams!',
    { arena: 26, crumbleRate: 1.9, enemies: 5, enemyTypes: ['clone'], flies: 8 }
  ),
  s(79, 9, 7, 'System Overload', 'The Random Chaos', 'glitch_arena', 'ENGINE INSTABILITY', 'Camera tilt & glitch shifts fire as the simulation destabilizes!',
    { arena: 26, glitchCycle: true, cameraChaos: true, enemies: 9, enemyTypes: ['clone', 'armored'], flies: 8 }
  ),
  s(80, 9, 8, 'Firewall Core', 'The Gatekeepers', 'glitch_arena', 'ELITE CLONE SQUAD', 'Eliminate the Elite Firewall Gatekeepers guarding the Exit Core',
    { arena: 28, enemies: 10, enemyTypes: ['clone', 'elite'], flies: 10 }
  ),
  s(81, 9, 9, 'The Exit Portal', 'The Real World Wakes', 'boss', 'FIREWALL KERNEL', 'Shatter the Firewall Kernel to disconnect from the simulation!',
    { arena: 26, bossType: 'overlord', bossName: 'FIREWALL KERNEL', bossHp: 85 },
    {
      outro: {
        speaker: 'SYSTEM // REALITY LINK',
        color: '#00ff44',
        lines: [
          'SIMULATION DISCONNECTED. LIFESIGN TRANSFERRING TO PHYSICAL HARDWARE...',
          '[GLASS SHATTERS. PINK FLUID DRAINS.]',
          'MY REAL LUNGS BURN. I AM AWAKE INSIDE THE FLY CITADEL.',
        ],
      },
    }
  ),

  // ================= CHAPTER 10: CITADEL ASCENT (10.1 - 10.9) =================
  s(82, 10, 1, 'The Pod Room', 'Unarmored Climb', 'stealth', '2.5D SEARCHLIGHTS', 'Scale the stasis pipes avoiding sweeping red searchlights!',
    { length: 42, searchlights: 4, enemies: 2, enemyTypes: ['scavenger'], flies: 5 },
    { camera: 'sidescroll' }
  ),
  s(83, 10, 2, 'The Vent Network', 'Conditional Trap', 'stealth', 'TOXIC GAS VALVES', 'Flip 3 Vent Gas Valves to neutralize Citadel guards below!',
    { arena: 24, gasValves: 3, patrolCount: 4, flies: 6 }
  ),
  s(84, 10, 3, 'Server Room Alpha', 'Top-Down Hack', 'terminal', 'FIREWALL TERMINALS', 'Stand on 3 Server Hack Nodes to override Citadel security',
    { arena: 26, terminalCount: 3, enemies: 6, enemyTypes: ['scavenger', 'armored'], flies: 8 }
  ),
  s(85, 10, 4, 'The Sub-Core', 'Server Extraction', 'tongue_cross', 'RIP SERVER CORES', 'Hook & rip 4 glowing Server Arrays from the walls with your Tongue!',
    { arena: 24, leverCount: 4, enemies: 6, enemyTypes: ['scavenger', 'elite'], flies: 8 }
  ),
  s(86, 10, 5, 'Hangar Maintenance', 'The Moving Catwalk', 'sidescroll_traverse', '2.5D ENGINE PISTONS', 'Leap across rising engine pistons & grapple ceiling hooks',
    { length: 46, grappleHooks: 4, steamJets: 3, enemies: 4, enemyTypes: ['scavenger'], flies: 6 },
    { camera: 'sidescroll' }
  ),
  s(87, 10, 6, 'Laboratory Corridor 4', 'The Guard Chase', 'switches', 'SLAM BLAST DOORS', 'Sprint & slam 3 blast-door switches to seal off pursuing Elites!',
    { arena: 28, switchCount: 3, enemies: 8, enemyTypes: ['elite', 'scavenger'], flies: 8 }
  ),
  s(88, 10, 7, 'The Main Frame Deck', 'The Hidden Profile', 'terminal', 'ROYAL BLUEPRINT', 'Decrypt the Mainframe Terminal to learn why your brain survived',
    { arena: 24, terminalCount: 2, enemies: 6, enemyTypes: ['elite'], flies: 6 },
    {
      outro: {
        speaker: 'CITADEL MAINFRAME',
        color: '#ff6600',
        lines: [
          'SUBJECT: PRINCE AUSTIN. DUAL-HEMISPHERE NEURAL MATRIX.',
          'ALL OTHER BRAINS SUFFERED CRITICAL FAILURE WITHIN 45s OF ROBE SYNC.',
          'THE PROTOTYPE VAULT LIES AHEAD. RECLAIM WHAT YOU BUILT.',
        ],
      },
    }
  ),
  s(89, 10, 8, 'The Security Vault', 'The Final Door', 'tongue_cross', 'ALIGN VAULT WHEELS', 'Pull all 3 heavy mechanical vault wheels with your Tongue!',
    { arena: 24, leverCount: 3, enemies: 6, enemyTypes: ['elite', 'armored'], flies: 8 }
  ),
  s(90, 10, 9, 'The Prototype Vault', 'Reclaiming the Robe', 'boss', 'VAULT WARDEN PRIME', 'Defeat the Vault Warden & step into the Resonant Crimson-Gold Robe!',
    { arena: 26, bossType: 'swatter', bossName: 'CITADEL WARDEN PRIME', bossHp: 90, upgradePickup: 'overcharge' },
    {
      outro: {
        speaker: 'RESONANT ROBE // ONLINE',
        color: '#ffd45a',
        lines: [
          'PRINCE BLUEPRINT ACCEPTED. MATRIX STABILIZED. LOCKOUT OVERRIDDEN.',
          'ABSOLUTE RESONANCE ACHIEVED. NOW—END THE FLY COUNCIL.',
        ],
      },
    }
  ),

  // ================= CHAPTER 11: ABSOLUTE RESONANCE (11.1 - 11.9) =================
  s(91, 11, 1, 'The Power Reclaimed', 'Vaporization Spree', 'purge', 'RESONANT OVERPOWER', 'Unleash your restored Resonant Robe on 12 Citadel Elites!',
    { arena: 26, enemies: 12, enemyTypes: ['elite', 'armored'], flies: 12 },
    { form: 'resonant' }
  ),
  s(92, 11, 2, 'The Cooling Core', 'Neon Lily Pad Return', 'platform', 'HELIUM PLATFORMS', 'Cross high-speed platforms over lethal liquid helium!',
    { arena: 28, skyDrop: true, movingPads: true, sinkingPads: true, enemies: 5, enemyTypes: ['windfly', 'elite'], flies: 8 }
  ),
  s(93, 11, 3, 'The Royal Gate', 'The Riddle of Kings', 'minigame_cards', 'ENCLAVE LORE GATE', 'Answer the Royal Gate’s Enclave lore check to breach the Sanctum',
    { gameKind: 'riddle', topic: 'royalgate' }
  ),
  s(94, 11, 4, 'Hangar Escape', 'Horsefly Flight', 'horsefly', 'ARMORED FLIGHT', 'Pilot the armored Horsefly through collapsing orbital hangar rings!',
    { arena: 36, rings: 6, pillars: true, enemies: 7, enemyTypes: ['windfly', 'elite'], flies: 10 },
    { camera: 'flight' }
  ),
  s(95, 11, 5, 'The Security Nexus', 'Portable Light Trap', 'zapper', 'PORTABLE ZAPPER', 'Hold the Nexus for 18 Zapper-vaporizations using your portable grid!',
    { arena: 28, pylonCount: 4, activeZapper: true, swarmGoal: 18, flies: 10 }
  ),
  s(96, 11, 6, 'The Mercenary Ward', 'The Market Bribe', 'market', 'BRIBE MERCENARIES', 'Use harvested biomass/nectar at 2 stations to turn mercenaries to your side!',
    { arena: 26, nectarGoal: 6, stallCount: 2, bribeAllies: true, enemies: 6, enemyTypes: ['elite'], flies: 10 }
  ),
  s(97, 11, 7, 'The Grand Cloister', 'Weapon Swapping Gauntlet', 'purge', 'CYCLING SHIELDS', 'Match elemental shields (1-4) to shatter 10 cycling Citadel Knights!',
    { arena: 26, cyclingEnemies: true, enemies: 10, enemyTypes: ['elite'], flies: 10 }
  ),
  s(98, 11, 8, 'The Shattered Bridge', 'The Crumbling Path', 'compactor', 'CRUMBLING BRIDGE', 'Sprint, jump & tongue-grapple as the orbital bridge shatters behind you!',
    { arena: 30, crumbleRate: 1.8, enemies: 6, enemyTypes: ['elite', 'windfly'], flies: 8 }
  ),
  s(99, 11, 9, 'The Inner Sanctum Gate', 'The Final Guard', 'boss', 'SANCTUM HONOR GUARD', 'Destroy the Council’s final Honor Guard & breach the Matrix Chamber!',
    { arena: 28, bossType: 'overlord', bossName: 'SANCTUM HIGH GUARD', bossHp: 110 },
    {
      outro: {
        speaker: 'THE FLY COUNCIL MATRIX',
        color: '#ff3355',
        lines: [
          'VEX, KRYLL, MORPHO, AND ZUN HAVE MERGED INTO ONE HIVE-MIND MATRIX.',
          'STEP INSIDE, PRINCE AUSTIN. FACE ALL FOUR OF US AT ONCE.',
        ],
      },
    }
  ),

  // ================= SECTOR 100: THE GRAND FINALE =================
  s(100, 11, 10, 'The Fly Council Matrix', 'Grand Finale (3 Phases)', 'finale', '3-PHASE FINAL BOSS', 'Break the Matrix, climb the falling debris, & rip out all 4 Council Cores!',
    { arena: 28, bossType: 'matrix', bossName: 'THE FLY COUNCIL MATRIX', bossHp: 150 },
    {
      form: 'resonant',
      intro: {
        speaker: 'COUNCIL MATRIX (VEX/KRYLL/MORPHO/ZUN)',
        color: '#ff3355',
        lines: [
          'WE ARE THE SIGNAL. WE ARE THE SWARM. YOU ARE JUST ONE ROGUE FROG.',
          'PHASE 1 ENGAGED: MATCH OUR ELEMENTAL MATRIX AND SHATTER OUR ARMOR!',
        ],
      },
    }
  ),
];

export function getSectorById(id) {
  return SECTORS.find((sec) => sec.id === id) || SECTORS[0];
}
