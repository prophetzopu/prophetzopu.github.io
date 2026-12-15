export const SKILL_DEFS = [
  { id: 'attack', name: 'Attack', startXp: 0 },
  { id: 'strength', name: 'Strength', startXp: 0 },
  { id: 'hitpoints', name: 'Hitpoints', startXp: 1154 },
  { id: 'prayer', name: 'Prayer', startXp: 0 },
  { id: 'woodcutting', name: 'Woodcutting', startXp: 0 },
  { id: 'mining', name: 'Mining', startXp: 0 },
  { id: 'fishing', name: 'Fishing', startXp: 0 },
  { id: 'cooking', name: 'Cooking', startXp: 0 }
];

export function xpForLevel(level) {
  if (level <= 1) return 0;
  let points = 0;
  for (let lvl = 1; lvl < level; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
  }
  return Math.floor(points / 4);
}

export function levelForXp(xp) {
  for (let lvl = 1; lvl <= 99; lvl++) {
    if (xp < xpForLevel(lvl + 1)) return lvl;
  }
  return 99;
}

export function computeCombatLevel(skills) {
  const atk = levelForXp(skills.attack);
  const str = levelForXp(skills.strength);
  const hp = levelForXp(skills.hitpoints);
  const pray = levelForXp(skills.prayer);
  const base = 0.25 * (1 + hp + Math.floor(pray / 2));
  const melee = 0.325 * (atk + str);
  return Math.max(3, Math.floor(base + melee));
}

export const ITEMS = {
  logs: {
    id: 'logs',
    name: 'Logs',
    type: 'resource',
    value: 4,
    examine: 'A number of wooden logs.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><rect x="4" y="13" width="22" height="7" rx="3" fill="#7c4e24" stroke="#2d1807" stroke-width="1.5"/><ellipse cx="25" cy="16.5" rx="2.5" ry="3.5" fill="#c7955b" stroke="#2d1807" stroke-width="1.2"/><rect x="7" y="7" width="19" height="6" rx="2.5" fill="#6b411c" stroke="#2d1807" stroke-width="1.5"/><ellipse cx="25" cy="10" rx="2" ry="3" fill="#c7955b" stroke="#2d1807" stroke-width="1.2"/></svg>`
  },
  oak_logs: {
    id: 'oak_logs',
    name: 'Oak logs',
    type: 'resource',
    value: 12,
    examine: 'Logs cut from a sturdy oak tree.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><rect x="3" y="13" width="24" height="8" rx="3" fill="#593616" stroke="#211003" stroke-width="1.5"/><ellipse cx="26" cy="17" rx="2.6" ry="4" fill="#b47e45" stroke="#211003" stroke-width="1.2"/><rect x="6" y="7" width="20" height="7" rx="2.5" fill="#4b2c10" stroke="#211003" stroke-width="1.5"/><ellipse cx="25" cy="10.5" rx="2.2" ry="3.5" fill="#b47e45" stroke="#211003" stroke-width="1.2"/></svg>`
  },
  copper_ore: {
    id: 'copper_ore',
    name: 'Copper ore',
    type: 'resource',
    value: 8,
    examine: 'This needs refining.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><polygon points="6,23 8,10 17,6 26,12 24,24 14,26" fill="#6d6864" stroke="#211f1d" stroke-width="1.6"/><polygon points="11,13 17,11 19,17 13,18" fill="#d97736"/><polygon points="19,18 23,16 22,22 18,22" fill="#e88d4f"/></svg>`
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron ore',
    type: 'resource',
    value: 18,
    examine: 'Dense iron-rich stone.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><polygon points="5,23 9,9 18,6 27,13 24,25 13,26" fill="#524b4a" stroke="#1b1817" stroke-width="1.6"/><polygon points="10,13 17,10 20,16 14,19" fill="#8b422d"/><polygon points="18,18 24,16 22,22 17,23" fill="#a25138"/></svg>`
  },
  raw_shrimp: {
    id: 'raw_shrimp',
    name: 'Raw shrimp',
    type: 'raw_food',
    cookInto: 'cooked_shrimp',
    cookLevel: 1,
    cookXp: 30,
    examine: 'I should cook this on a campfire first.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M8,19 C7,11 16,7 23,12 C25,14 24,19 20,19 C17,19 16,16 13,17 C11,18 11,22 14,23 L9,24 Z" fill="#e29d9c" stroke="#4a2222" stroke-width="1.5"/><circle cx="20" cy="13" r="1.2" fill="#1f1010"/></svg>`
  },
  cooked_shrimp: {
    id: 'cooked_shrimp',
    name: 'Shrimps',
    type: 'food',
    heal: 3,
    value: 6,
    examine: 'Some nicely cooked shrimps. Heals 3 HP.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M8,19 C7,11 16,7 23,12 C25,14 24,19 20,19 C17,19 16,16 13,17 C11,18 11,22 14,23 L9,24 Z" fill="#f0722b" stroke="#471d06" stroke-width="1.5"/><circle cx="20" cy="13" r="1.2" fill="#1f1010"/></svg>`
  },
  raw_trout: {
    id: 'raw_trout',
    name: 'Raw trout',
    type: 'raw_food',
    cookInto: 'cooked_trout',
    cookLevel: 3,
    cookXp: 50,
    examine: 'A fresh river trout. Cook it on a fire.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M5,16 C9,10 18,10 24,15 L28,11 L27,21 L24,17 C18,22 9,22 5,16 Z" fill="#88a6b5" stroke="#1e2d36" stroke-width="1.5"/><circle cx="10" cy="15" r="1.2" fill="#10181d"/></svg>`
  },
  cooked_trout: {
    id: 'cooked_trout',
    name: 'Trout',
    type: 'food',
    heal: 7,
    value: 15,
    examine: 'A sizzling cooked trout. Heals 7 HP.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M5,16 C9,10 18,10 24,15 L28,11 L27,21 L24,17 C18,22 9,22 5,16 Z" fill="#cc7d43" stroke="#3d1e07" stroke-width="1.5"/><circle cx="10" cy="15" r="1.2" fill="#10181d"/></svg>`
  },
  bones: {
    id: 'bones',
    name: 'Bones',
    type: 'prayer',
    prayerXp: 15,
    value: 2,
    examine: 'Bones are for burying!',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M9,11 C7,9 10,6 13,8 L22,17 C25,16 27,19 24,21 C26,23 23,26 20,24 L11,15 C8,16 6,13 9,11 Z" fill="#ece6d8" stroke="#423d34" stroke-width="1.5"/></svg>`
  },
  bronze_sword: {
    id: 'bronze_sword',
    name: 'Bronze sword',
    type: 'weapon',
    slot: 'weapon',
    atkBonus: 4,
    strBonus: 3,
    color: 0xb67638,
    value: 25,
    examine: 'A razor-edged bronze shortsword.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><polygon points="24,5 27,8 14,21 11,18" fill="#c78342" stroke="#2c1705" stroke-width="1.4"/><rect x="8" y="18" width="8" height="3" transform="rotate(45 12 19.5)" fill="#593c1f" stroke="#241508" stroke-width="1.2"/><rect x="6" y="21" width="5" height="3" transform="rotate(45 8.5 22.5)" fill="#704a25"/></svg>`
  },
  steel_sword: {
    id: 'steel_sword',
    name: 'Steel sword',
    type: 'weapon',
    slot: 'weapon',
    atkBonus: 10,
    strBonus: 9,
    color: 0xc4ccd4,
    value: 80,
    examine: 'A finely forged steel blade.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><polygon points="25,4 28,7 14,21 11,18" fill="#d3dce4" stroke="#1e242b" stroke-width="1.4"/><rect x="8" y="18" width="8" height="3" transform="rotate(45 12 19.5)" fill="#72603c" stroke="#211b0f" stroke-width="1.2"/><rect x="6" y="21" width="5" height="3" transform="rotate(45 8.5 22.5)" fill="#4d3a24"/></svg>`
  },
  rune_scimitar: {
    id: 'rune_scimitar',
    name: 'Rune scimitar',
    type: 'weapon',
    slot: 'weapon',
    atkBonus: 19,
    strBonus: 18,
    color: 0x3eb8c9,
    scimitar: true,
    value: 220,
    examine: 'A legendary cyan runite scimitar!',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M24,4 C28,9 24,16 15,21 L12,18 C19,14 22,9 24,4 Z" fill="#46cadb" stroke="#0d353b" stroke-width="1.5"/><rect x="8" y="18" width="8" height="3" transform="rotate(45 12 19.5)" fill="#d4aa37" stroke="#2b1e06" stroke-width="1.2"/><rect x="6" y="21" width="5" height="3" transform="rotate(45 8.5 22.5)" fill="#5c3618"/></svg>`
  },
  wooden_shield: {
    id: 'wooden_shield',
    name: 'Wooden shield',
    type: 'shield',
    slot: 'shield',
    defBonus: 4,
    color: 0x8a5a2b,
    value: 20,
    examine: 'A sturdy round wooden shield.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><circle cx="16" cy="16" r="10" fill="#8f5c2d" stroke="#2e1a08" stroke-width="1.8"/><circle cx="16" cy="16" r="3.5" fill="#9ea6ad" stroke="#262a2e" stroke-width="1.2"/></svg>`
  },
  iron_shield: {
    id: 'iron_shield',
    name: 'Iron kiteshield',
    type: 'shield',
    slot: 'shield',
    defBonus: 10,
    color: 0x8f98a0,
    value: 95,
    examine: 'A solid iron kiteshield.',
    svg: `<svg viewBox="0 0 32 32" width="26" height="26"><path d="M8,7 L24,7 L23,19 L16,26 L9,19 Z" fill="#8b949c" stroke="#1e2226" stroke-width="1.8"/><path d="M16,9 L16,23 M10,14 L22,14" stroke="#b9c2c9" stroke-width="1.6"/></svg>`
  }
};

export const SHOP_STOCK = [
  { itemId: 'bronze_sword', price: 35 },
  { itemId: 'wooden_shield', price: 30 },
  { itemId: 'steel_sword', price: 110 },
  { itemId: 'iron_shield', price: 125 },
  { itemId: 'rune_scimitar', price: 280 },
  { itemId: 'cooked_trout', price: 22 }
];

export const WORLD_BOUNDS = { minX: -28, maxX: 28, minZ: -28, maxZ: 28 };
