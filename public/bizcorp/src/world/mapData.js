import { GAME_CONFIG } from '../config.js';

const COLS = GAME_CONFIG.MAP_COLS; // 48
const ROWS = GAME_CONFIG.MAP_ROWS; // 30
const T = GAME_CONFIG.TILE_SIZE;   // 44

// Tile types: 0 = floor, 1 = wall
export const ZONES = [
  { id: 'cubicles', name: 'CUBICLE FARM', x1: 1, y1: 1, x2: 16, y2: 10, floor: '#283142', floorAlt: '#232b3a' },
  { id: 'conference', name: 'ALL-HANDS ROOM', x1: 18, y1: 1, x2: 30, y2: 10, floor: '#2f3548', floorAlt: '#2a3041' },
  { id: 'csuite', name: 'C-SUITE & MAINFRAME', x1: 32, y1: 1, x2: 46, y2: 10, floor: '#3d2c2e', floorAlt: '#342527' },
  { id: 'lobby', name: 'CENTRAL LOBBY & HALLWAY', x1: 1, y1: 11, x2: 46, y2: 17, floor: '#333d4f', floorAlt: '#2d3647' },
  { id: 'breakroom', name: 'BREAKROOM & CAFETERIA', x1: 1, y1: 19, x2: 17, y2: 28, floor: '#383430', floorAlt: '#302c28' },
  { id: 'it_copy', name: 'IT & COPY CENTER', x1: 19, y1: 19, x2: 32, y2: 28, floor: '#1e2c3a', floorAlt: '#192531' },
  { id: 'restroom', name: 'EXECUTIVE RESTROOMS', x1: 34, y1: 19, x2: 46, y2: 28, floor: '#2a4146', floorAlt: '#24383d' }
];

export function buildTileGrid() {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

  // Outer perimeter walls
  for (let x = 0; x < COLS; x++) {
    grid[0][x] = 1;
    grid[ROWS - 1][x] = 1;
  }
  for (let y = 0; y < ROWS; y++) {
    grid[y][0] = 1;
    grid[y][COLS - 1] = 1;
  }

  // Top zone vertical dividers
  for (let y = 1; y <= 11; y++) {
    grid[y][17] = 1;
    grid[y][31] = 1;
  }
  // Top doorways between rooms
  for (let y = 4; y <= 6; y++) {
    grid[y][17] = 0;
    grid[y][31] = 0;
  }

  // Top horizontal wall (row 11) with wide doorways
  for (let x = 1; x < COLS - 1; x++) {
    grid[11][x] = 1;
  }
  for (let x = 7; x <= 10; x++) grid[11][x] = 0;   // Cubicles <-> Lobby
  for (let x = 23; x <= 26; x++) grid[11][x] = 0;  // Conference <-> Lobby
  for (let x = 38; x <= 40; x++) grid[11][x] = 0;  // C-Suite <-> Lobby

  // Bottom horizontal wall (row 18) with wide doorways
  for (let x = 1; x < COLS - 1; x++) {
    grid[18][x] = 1;
  }
  for (let x = 7; x <= 10; x++) grid[18][x] = 0;   // Lobby <-> Breakroom
  for (let x = 24; x <= 27; x++) grid[18][x] = 0;  // Lobby <-> IT/Copy
  for (let x = 39; x <= 41; x++) grid[18][x] = 0;  // Lobby <-> Restroom

  // Bottom vertical dividers
  for (let y = 18; y <= 28; y++) {
    grid[y][18] = 1;
    grid[y][33] = 1;
  }
  // Bottom doorways between rooms
  for (let y = 22; y <= 24; y++) {
    grid[y][18] = 0;
    grid[y][33] = 0;
  }

  return grid;
}

export const TILE_GRID = buildTileGrid();

// Furniture & Interactables (coordinates in tiles)
export const PROPS = [
  // --- CUBICLE FARM ---
  { id: 'desk_player', type: 'desk', x: 3, y: 3, w: 2, h: 1.2, solid: true, tall: true, owner: 'player', label: 'Your Cubicle Desk', action: 'player_desk' },
  { id: 'desk_derek', type: 'desk', x: 7, y: 3, w: 2, h: 1.2, solid: true, tall: true, owner: 'derek', label: "Derek's Desk", action: 'coworker_desk' },
  { id: 'desk_gary', type: 'desk', x: 12, y: 3, w: 2, h: 1.2, solid: true, tall: true, owner: 'gary', label: "Gary's Desk", action: 'coworker_desk' },

  { id: 'desk_dave', type: 'desk', x: 3, y: 7, w: 2, h: 1.2, solid: true, tall: true, owner: 'dave', label: "Dave's Desk", action: 'coworker_desk' },
  { id: 'desk_priya', type: 'desk', x: 7, y: 7, w: 2, h: 1.2, solid: true, tall: true, owner: 'priya', label: "Priya's Desk", action: 'coworker_desk' },
  { id: 'desk_kevin', type: 'desk', x: 12, y: 7, w: 2, h: 1.2, solid: true, tall: true, owner: 'kevin', label: "Kevin's Desk", action: 'coworker_desk' },
  { id: 'desk_raj', type: 'desk', x: 14, y: 5, w: 1.8, h: 1.2, solid: true, tall: true, owner: 'raj', label: "Raj's Desk", action: 'coworker_desk' },
  { id: 'desk_stan', type: 'desk', x: 1, y: 9, w: 2, h: 1.2, solid: true, tall: true, owner: 'stan', label: "Stan's Desk", action: 'coworker_desk' },
  { id: 'plant_cube', type: 'plant', x: 15, y: 2, w: 1, h: 1, solid: true, tall: true, label: 'Sad Office Fern', action: 'inspect_plant' },

  // --- CONFERENCE ROOM ---
  { id: 'conf_table', type: 'conf_table', x: 21, y: 4, w: 6, h: 2.5, solid: true, tall: false, label: 'Synergy Boardroom Table', action: 'conf_table' },
  { id: 'whiteboard', type: 'whiteboard', x: 22, y: 1.1, w: 4, h: 0.9, solid: true, tall: true, label: 'Buzzword Whiteboard', action: 'whiteboard' },
  { id: 'desk_chloe', type: 'desk', x: 19, y: 8, w: 2, h: 1.2, solid: true, tall: true, owner: 'chloe', label: "Chloe's Agile Station", action: 'coworker_desk' },
  { id: 'plant_conf', type: 'plant', x: 29, y: 2, w: 1, h: 1, solid: true, tall: true, label: 'Plastic Ficus', action: 'inspect_plant' },

  // --- C-SUITE & SYNERGY-9000 ---
  { id: 'desk_karen', type: 'exec_desk', x: 35, y: 4, w: 3, h: 1.5, solid: true, tall: true, owner: 'karen', label: "Karen's Mahogany Desk", action: 'karen_desk' },
  { id: 'synergy_mainframe', type: 'mainframe', x: 42, y: 2.5, w: 3, h: 2.5, solid: true, tall: true, label: 'SYNERGY-9000 Mainframe', action: 'synergy_mainframe' },
  { id: 'ceo_trophy', type: 'trophy', x: 33, y: 2, w: 1.2, h: 1.2, solid: true, tall: true, label: '"Cost Cutting" Award', action: 'ceo_trophy' },

  // --- CENTRAL LOBBY & HALLWAY ---
  { id: 'elevator', type: 'elevator', x: 1.2, y: 12.2, w: 2.2, h: 1.4, solid: true, tall: true, label: 'Elevator (Clock Out)', action: 'elevator' },
  { id: 'reception_desk', type: 'desk', x: 5, y: 13, w: 3, h: 1.2, solid: true, tall: true, owner: 'elena', label: 'Front Reception', action: 'reception' },
  { id: 'poster_family', type: 'poster', x: 15, y: 11.2, w: 2, h: 0.7, solid: false, tall: false, label: '"We Are Family" Poster', action: 'poster_family' },
  { id: 'poster_rto', type: 'poster', x: 28, y: 11.2, w: 2, h: 0.7, solid: false, tall: false, label: '"RTO = Collaboration" Poster', action: 'poster_rto' },
  { id: 'greg_crate', type: 'crate', x: 44, y: 12.5, w: 1.6, h: 1.4, solid: true, tall: true, label: "Shady Greg's Supply Stash", action: 'greg_shop' },

  // --- BREAKROOM & CAFETERIA ---
  { id: 'coffee_machine', type: 'coffee', x: 2.5, y: 19.3, w: 1.6, h: 1.2, solid: true, tall: true, label: 'Industrial Espresso Unit', action: 'coffee_machine' },
  { id: 'office_fridge', type: 'fridge', x: 5, y: 19.2, w: 1.4, h: 1.3, solid: true, tall: true, label: 'Shared Office Fridge', action: 'office_fridge' },
  { id: 'microwave', type: 'microwave', x: 12, y: 19.3, w: 1.5, h: 1.1, solid: true, tall: true, label: 'Breakroom Microwave', action: 'microwave' },
  { id: 'vending_machine', type: 'vending', x: 15.2, y: 19.3, w: 1.8, h: 1.4, solid: true, tall: true, label: 'Snack-Tron 3000 Vending', action: 'vending_machine' },
  { id: 'water_cooler', type: 'water_cooler', x: 2.5, y: 24, w: 1.1, h: 1.1, solid: true, tall: true, label: 'Gossip Water Cooler', action: 'water_cooler' },
  { id: 'pizza_table', type: 'pizza_table', x: 8, y: 23.5, w: 3.4, h: 2, solid: true, tall: false, label: 'Breakroom Morale Table', action: 'pizza_table' },
  { id: 'desk_trish', type: 'lunch_table', x: 13.5, y: 24.5, w: 2.5, h: 1.6, solid: true, tall: false, owner: 'trish', label: 'Cafeteria Booth', action: 'lunch_booth' },

  // --- IT & COPY ROOM ---
  { id: 'xerox_9000', type: 'xerox', x: 20.5, y: 20, w: 2.2, h: 1.6, solid: true, tall: true, label: 'Xerox 9000 Copier', action: 'xerox_9000' },
  { id: 'desk_mina', type: 'desk', x: 29, y: 20, w: 2.2, h: 1.3, solid: true, tall: true, owner: 'mina', label: "Mina's Terminal", action: 'mina_terminal' },
  { id: 'desk_marcus', type: 'desk', x: 20.5, y: 25.5, w: 2, h: 1.2, solid: true, tall: true, owner: 'marcus', label: "Marcus's Dev Rig", action: 'coworker_desk' },
  { id: 'server_rack_1', type: 'server', x: 28, y: 25.2, w: 1.5, h: 2, solid: true, tall: true, label: 'HR Analytics Rack', action: 'server_rack' },
  { id: 'server_rack_2', type: 'server', x: 30.2, y: 25.2, w: 1.5, h: 2, solid: true, tall: true, label: 'Keystroke Monitor Rack', action: 'server_rack' },
  { id: 'supply_cabinet', type: 'cabinet', x: 24, y: 19.3, w: 1.8, h: 1.1, solid: true, tall: true, label: 'Unlocked Supply Cabinet', action: 'supply_cabinet' },

  // --- EXECUTIVE RESTROOMS ---
  { id: 'flush_toilet', type: 'toilet', x: 43, y: 20, w: 1.5, h: 1.5, solid: true, tall: true, label: 'Flush-O-Matic Stall #1', action: 'flush_toilet' },
  { id: 'stall_2', type: 'toilet', x: 43, y: 23, w: 1.5, h: 1.5, solid: true, tall: true, label: 'Stall #2 (Graffiti)', action: 'stall_graffiti' },
  { id: 'paper_towel', type: 'dispenser', x: 35.5, y: 19.3, w: 1.4, h: 1.0, solid: true, tall: true, label: 'WaveMaster Paper Towels', action: 'paper_towel' },
  { id: 'restroom_sink', type: 'sink', x: 35.5, y: 25.8, w: 2.8, h: 1.2, solid: true, tall: false, label: 'Mirror & Sink', action: 'restroom_sink' }
];

export const SECURITY_CAMERAS = [
  { id: 'cam1', x: 11 * T, y: 11.4 * T, baseAngle: Math.PI * 0.5, sweep: 0.65, speed: 0.9, range: 165 },
  { id: 'cam2', x: 35 * T, y: 11.4 * T, baseAngle: Math.PI * 0.5, sweep: 0.7, speed: 1.15, range: 175 }
];

export const ZONE_WAYPOINTS = {
  cubicles: [
    { x: 5.5, y: 5 }, { x: 10.5, y: 5 }, { x: 8.5, y: 9 }, { x: 15.5, y: 8.5 }, { x: 5, y: 2 }
  ],
  conference: [
    { x: 19.5, y: 5 }, { x: 24, y: 8 }, { x: 28.5, y: 5.5 }, { x: 24, y: 2.8 }
  ],
  csuite: [
    { x: 34, y: 7 }, { x: 39, y: 8 }, { x: 41, y: 6 }
  ],
  lobby: [
    { x: 9, y: 14.5 }, { x: 16, y: 14.5 }, { x: 24, y: 14.5 }, { x: 32, y: 14.5 }, { x: 40, y: 14.5 }
  ],
  breakroom: [
    { x: 5, y: 22.5 }, { x: 9.5, y: 21.5 }, { x: 6, y: 26.5 }, { x: 14, y: 22 }
  ],
  it_copy: [
    { x: 22, y: 23 }, { x: 26, y: 22.5 }, { x: 26, y: 26 }, { x: 31, y: 23 }
  ],
  restroom: [
    { x: 38.5, y: 21.5 }, { x: 39.5, y: 24 }
  ]
};

export function getZoneAtPixel(px, py) {
  const tx = px / T;
  const ty = py / T;
  for (const z of ZONES) {
    if (tx >= z.x1 - 0.5 && tx <= z.x2 + 0.5 && ty >= z.y1 - 0.5 && ty <= z.y2 + 0.5) {
      return z;
    }
  }
  return ZONES[3];
}

export function isWalkablePixel(px, py, radius = 13) {
  const corners = [
    { x: px - radius, y: py - radius * 0.6 },
    { x: px + radius, y: py - radius * 0.6 },
    { x: px - radius, y: py + radius * 0.7 },
    { x: px + radius, y: py + radius * 0.7 }
  ];

  for (const c of corners) {
    const tx = Math.floor(c.x / T);
    const ty = Math.floor(c.y / T);
    if (ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return false;
    if (TILE_GRID[ty][tx] === 1) return false;
  }

  for (const prop of PROPS) {
    if (!prop.solid) continue;
    const x1 = prop.x * T;
    const y1 = prop.y * T;
    const x2 = (prop.x + prop.w) * T;
    const y2 = (prop.y + prop.h) * T;
    if (px + radius > x1 && px - radius < x2 && py + radius * 0.7 > y1 && py - radius * 0.5 < y2) {
      return false;
    }
  }
  return true;
}

export function findNearestInteractable(px, py, maxDist = 74) {
  let best = null;
  let bestDist = maxDist;
  for (const prop of PROPS) {
    const cx = (prop.x + prop.w / 2) * T;
    const cy = (prop.y + prop.h / 2) * T;
    const d = Math.hypot(px - cx, py - cy);
    if (d < bestDist) {
      bestDist = d;
      best = prop;
    }
  }
  return best;
}
