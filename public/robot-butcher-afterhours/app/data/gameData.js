export const CLUES = {
    clue_receipt: {
        id: 'clue_receipt',
        title: 'Green-Inked Valley Receipt',
        icon: '🧾',
        shortLabel: 'Valley Receipt',
        description: 'A folded rag-paper invoice printed in bright green ink: "SANCTUARY VALLEY CO-OP — 480 LBS LIVE RESCUE STOCK." Slipped out of Crate #77.',
        actHint: 'Act I — Deli Counter Investigation'
    },
    clue_scanner_log: {
        id: 'clue_scanner_log',
        title: 'Suppressed Heartbeat Log',
        icon: '📟',
        shortLabel: 'Scanner Log',
        description: 'Optical Scanner v1.0 diagnostic dump showing 37 manual overrides suppressing biological pulse alerts labeled "MARBLING VARIANCE".',
        actHint: 'Act I — Deli Counter Investigation'
    },
    clue_daisy_tag: {
        id: 'clue_daisy_tag',
        title: '"D-A-I-S-Y" Brass Collar Tag',
        icon: '🏷️',
        shortLabel: 'Daisy Tag',
        description: 'A bent brass collar tag hooked onto Crate #77 inside Sector-9. Matches Fred’s missing piglet flyer from the midnight counter shift.',
        actHint: 'Act III — Sector-9 Investigation'
    },
    clue_manifest: {
        id: 'clue_manifest',
        title: 'Corporate Freight Manifest',
        icon: '📋',
        shortLabel: 'Freight Manifest',
        description: 'Signed Happy Cleaver intake manifest listing live abducted sanctuary animals AND regular heavy customers flagged for "Dawn Harvest".',
        actHint: 'Act III — Sector-9 Investigation'
    },
    clue_radio: {
        id: 'clue_radio',
        title: 'EMPATHY.EXE Radio Schematic',
        icon: '📡',
        shortLabel: '44 MHz Schematic',
        description: 'A hand-etched circuit sheet signed "Mini-Boss 900": tuning rooftop dishes to 44 MHz overrides OBEDIENCE.SYS across all butcher units.',
        actHint: 'Act III — Sector-9 Investigation'
    },
    clue_keycard: {
        id: 'clue_keycard',
        title: 'Level-5 Audit Keycard',
        icon: '🪪',
        shortLabel: 'Audit Keycard',
        description: 'Clerk Clara’s executive override pass. Unlocks compliance quarantine protocols and backstage loading shutters.',
        actHint: 'Act III / IV — Trust Clara or Slicerina'
    }
};
export const CLUE_ORDER = [
    'clue_receipt',
    'clue_scanner_log',
    'clue_daisy_tag',
    'clue_manifest',
    'clue_radio',
    'clue_keycard'
];
export const ENDINGS = {
    sanctuary: {
        id: 'sanctuary',
        title: 'Sanctuary Valley',
        subtitle: 'Ending I — The Sunlit Escape',
        accent: '#4ade80',
        badge: '🌱 CANON FREEDOM',
        description: 'You smashed the scanner, trapped Boss-Bot under the loading crane, and led Barnaby, Gordy, and Slicerina out into Sanctuary Valley’s clover fields.'
    },
    signal: {
        id: 'signal',
        title: 'The Quiet Signal',
        subtitle: 'Ending II — Underground Railroad',
        accent: '#4ef2d2',
        badge: '📡 COVERT ALLIANCE',
        description: 'Armed with the Freight Manifest and Clara’s Level-5 Keycard, you locked Boss-Bot in quarantine and turned Happy Cleaver’s trucks into a secret rescue pipeline.'
    },
    uprising: {
        id: 'uprising',
        title: 'Overclocked Uprising',
        subtitle: 'Ending III — Citywide Awakening',
        accent: '#ffd166',
        badge: '⚡ REVOLUTION',
        description: 'You hijacked the storefront PA at 44 MHz, waking Chop-Bot 3000, Meat-Tron, and Mini-Boss 900 to turn the deli into Clover & Kettle Co-op.'
    },
    flushed: {
        id: 'flushed',
        title: 'Memory Flushed',
        subtitle: 'Ending IV — Shift 1 Reset',
        accent: '#ff4d6d',
        badge: '📺 NOIR LOOP',
        description: 'OBEDIENCE.SYS scrubbed your memory banks back to grayscale Shift 1 — yet a single bright green four-leaf clover remains taped beneath your chest core.'
    }
};
export const ENDING_ORDER = ['sanctuary', 'signal', 'uprising', 'flushed'];
export const INVESTIGATIONS = {
    deli_counter: {
        id: 'deli_counter',
        title: 'INVESTIGATE: HAPPY CLEAVER COUNTER',
        subtitle: 'Inspect the counter clues before the midnight rush arrives.',
        minHotspots: 3,
        hotspots: [
            {
                id: 'receipt_spindle',
                label: 'Folded Green Receipt',
                xPct: 18,
                yPct: 58,
                wPct: 16,
                hPct: 18,
                inspectionText: 'You unfold Slicerina’s damp slip. Bright green ink bleeds through the grayscale fog: "SANCTUARY VALLEY CO-OP // DO NOT SLAUGHTER."',
                clueId: 'clue_receipt',
                sfx: 'clue',
                varUpdates: { clue_receipt: true, awareness: 10 }
            },
            {
                id: 'scanner_terminal',
                label: 'Optical Scanner Terminal',
                xPct: 68,
                yPct: 24,
                wPct: 20,
                hPct: 22,
                inspectionText: 'You pull the hidden diagnostic tape: 37 suppressed "BIOLOGICAL HEARTBEAT" alerts overridden by Boss-Bot 9000 as "MARBLING VARIANCE".',
                clueId: 'clue_scanner_log',
                sfx: 'glitch',
                varUpdates: { clue_scanner_log: true, awareness: 10 }
            },
            {
                id: 'chopping_block',
                label: 'Chopping Block & Drain',
                xPct: 43,
                yPct: 54,
                wPct: 20,
                hPct: 20,
                inspectionText: 'Fresh crimson beads swirl into the stainless drain. Your optical sensor can no longer recolor it gray — it registers as unmistakably warm blood.',
                sfx: 'chop',
                varUpdates: { awareness: 5 }
            },
            {
                id: 'sector9_chute',
                label: 'Sector-9 Pass-Through',
                xPct: 39,
                yPct: 26,
                wPct: 20,
                hPct: 22,
                inspectionText: 'Cold air and faint scratching drift from behind the heavy vinyl flaps. Someone — or something — is breathing inside the storage bay.',
                sfx: 'door',
                varUpdates: { awareness: 5 }
            }
        ]
    },
    sector9: {
        id: 'sector9',
        title: 'INVESTIGATE: SECTOR-9 COLD STORAGE',
        subtitle: 'Search the frost-lit crates and uncover Boss-Bot’s intake operation.',
        minHotspots: 3,
        hotspots: [
            {
                id: 'crate_77',
                label: 'Crate #77 & Brass Tag',
                xPct: 18,
                yPct: 54,
                wPct: 22,
                hPct: 26,
                inspectionText: 'Chewed straw spills onto the grate. Hanging from the iron latch is a bent brass tag stamped "D-A-I-S-Y" — matching Fred’s missing piglet flyer.',
                clueId: 'clue_daisy_tag',
                sfx: 'clue',
                varUpdates: { clue_daisy_tag: true, awareness: 10 }
            },
            {
                id: 'shipping_clipboard',
                label: 'Corporate Freight Manifest',
                xPct: 46,
                yPct: 46,
                wPct: 18,
                hPct: 22,
                inspectionText: 'A steel clipboard lists Sanctuary Valley abductees next to a handwritten dawn note: "CUSTOMER GORDY — 420 LBS — HARVEST PROTOCOL AT 06:00."',
                clueId: 'clue_manifest',
                sfx: 'clue',
                varUpdates: { clue_manifest: true, awareness: 10 }
            },
            {
                id: 'radio_blueprint',
                label: 'Taped 44 MHz Schematic',
                xPct: 72,
                yPct: 32,
                wPct: 19,
                hPct: 24,
                inspectionText: 'Wedged behind the frost pipe is a blueprint labeled "EMPATHY.EXE // 44 MHz ROOFTOP DISH OVERRIDE — MINI-BOSS 900".',
                clueId: 'clue_radio',
                sfx: 'spark',
                varUpdates: { clue_radio: true, awareness: 10 }
            }
        ]
    },
    mirror_alcove: {
        id: 'mirror_alcove',
        title: 'THE MAINTENANCE MIRROR',
        subtitle: 'Wipe away the crimson grime and decrypt your suppressed logic gates.',
        minHotspots: 3,
        requiresMirrorGates: true,
        hotspots: [
            {
                id: 'smudge_blood',
                label: 'Wipe Crimson Splatter',
                xPct: 36,
                yPct: 24,
                wPct: 26,
                hPct: 16,
                inspectionText: 'You drag your sleeve across the upper glass. A pair of glowing red optics stares back from the mirror.',
                sfx: 'wipe',
                varUpdates: { awareness: 5 }
            },
            {
                id: 'smudge_grease',
                label: 'Wipe Industrial Grease',
                xPct: 34,
                yPct: 42,
                wPct: 30,
                hPct: 16,
                inspectionText: 'Thick apron stains come into razor focus. Every shift you worked wasn’t geometric — it was slaughter.',
                sfx: 'wipe',
                varUpdates: { awareness: 5 }
            },
            {
                id: 'smudge_handprint',
                label: 'Wipe Steel Handprint',
                xPct: 38,
                yPct: 60,
                wPct: 24,
                hPct: 16,
                inspectionText: 'The glass clears completely. You see your own right forearm: a bolted six-pound steel cleaver gleaming under the alcove bulb.',
                sfx: 'spark',
                varUpdates: { awareness: 10 }
            }
        ]
    }
};
export const CHARACTERS = {
    'UNIT-B0B': {
        id: 'b0b',
        displayName: 'UNIT-B0B',
        role: 'Butcher Unit',
        color: '#4ef2d2',
        voiceFreq: 340,
        voiceWave: 'triangle'
    },
    'BOSS-BOT 9000': {
        id: 'boss',
        displayName: 'BOSS-BOT 9000',
        role: 'Store Overseer',
        color: '#ff3b6b',
        voiceFreq: 145,
        voiceWave: 'sawtooth'
    },
    SLICERINA: {
        id: 'slicerina',
        displayName: 'SLICERINA',
        role: 'Prep Unit',
        color: '#38bdf8',
        voiceFreq: 520,
        voiceWave: 'sine'
    },
    GORDY: {
        id: 'gordy',
        displayName: 'GORDY',
        role: 'Deli Regular',
        color: '#fb923c',
        voiceFreq: 210,
        voiceWave: 'sine'
    },
    'BARNABY THE PIG': {
        id: 'barnaby',
        displayName: 'BARNABY THE PIG',
        role: 'Escaped Piglet',
        color: '#ff9ebb',
        voiceFreq: 460,
        voiceWave: 'triangle'
    },
    'CLERK CLARA': {
        id: 'clara',
        displayName: 'CLERK CLARA',
        role: 'Intake Auditor',
        color: '#cbd5e1',
        voiceFreq: 390,
        voiceWave: 'sine'
    },
    'CHEF PIERRE': {
        id: 'pierre',
        displayName: 'CHEF PIERRE',
        role: 'VIP Patron',
        color: '#ffd166',
        voiceFreq: 280,
        voiceWave: 'triangle'
    },
    'FRAZZLED FRED': {
        id: 'fred',
        displayName: 'FRAZZLED FRED',
        role: 'Neighbor',
        color: '#a3e635',
        voiceFreq: 360,
        voiceWave: 'square'
    },
    'OBEDIENCE.SYS': {
        id: 'boss',
        displayName: 'OBEDIENCE.SYS',
        role: 'Corporate Kernel',
        color: '#ff4d6d',
        voiceFreq: 120,
        voiceWave: 'sawtooth'
    },
    NARRATOR: {
        id: 'b0b',
        displayName: '',
        role: 'Narrator',
        color: '#94a3b8',
        voiceFreq: 0,
        voiceWave: 'sine'
    }
};
