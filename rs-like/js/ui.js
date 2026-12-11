import * as THREE from '../vendor/three.module.min.js';
import { ITEMS, SHOP_STOCK, SKILL_DEFS, computeCombatLevel, levelForXp, xpForLevel } from './data.js';

export class GameUI {
  constructor(game) {
    this.game = game;
    this.el = {
      hoverTooltip: document.getElementById('hover-tooltip'),
      worldOverlays: document.getElementById('world-overlays'),
      orbHpVal: document.getElementById('orb-hp-val'),
      orbHpFill: document.getElementById('orb-hp-fill'),
      orbPrayerVal: document.getElementById('orb-prayer-val'),
      orbPrayerFill: document.getElementById('orb-prayer-fill'),
      orbRunBtn: document.getElementById('orb-run'),
      orbRunVal: document.getElementById('orb-run-val'),
      orbRunFill: document.getElementById('orb-run-fill'),
      minimapCanvas: document.getElementById('minimap-canvas'),
      minimapCoords: document.getElementById('minimap-coords'),
      compassBtn: document.getElementById('compass-btn'),
      panelTitle: document.getElementById('panel-title'),
      coinsBadge: document.getElementById('coins-badge'),
      useBanner: document.getElementById('use-banner'),
      useItemName: document.getElementById('use-item-name'),
      cancelUseBtn: document.getElementById('cancel-use-btn'),
      inventoryGrid: document.getElementById('inventory-grid'),
      skillsGrid: document.getElementById('skills-grid'),
      totalLevel: document.getElementById('total-level'),
      combatLevel: document.getElementById('combat-level'),
      skillDetailBox: document.getElementById('skill-detail-box'),
      equipWeaponBox: document.getElementById('equip-weapon-box'),
      equipShieldBox: document.getElementById('equip-shield-box'),
      statAtkBonus: document.getElementById('stat-atk-bonus'),
      statStrBonus: document.getElementById('stat-str-bonus'),
      statDefBonus: document.getElementById('stat-def-bonus'),
      statMaxHit: document.getElementById('stat-max-hit'),
      questStatusBadge: document.getElementById('quest-status-badge'),
      questDesc: document.getElementById('quest-desc'),
      questChecklist: document.getElementById('quest-checklist'),
      chatMessages: document.getElementById('chat-messages'),
      chatInput: document.getElementById('chat-input'),
      dialogueBox: document.getElementById('dialogue-box'),
      dialogueSpeaker: document.getElementById('dialogue-speaker'),
      dialogueText: document.getElementById('dialogue-text'),
      dialogueActions: document.getElementById('dialogue-actions'),
      shopModal: document.getElementById('shop-modal'),
      shopGrid: document.getElementById('shop-grid'),
      shopCloseBtn: document.getElementById('shop-close-btn'),
      helpModal: document.getElementById('help-modal'),
      helpCloseBtn: document.getElementById('help-close-btn'),
      btnHelp: document.getElementById('btn-help'),
      btnSound: document.getElementById('btn-sound'),
      btnReset: document.getElementById('btn-reset'),
      contextMenu: document.getElementById('context-menu')
    };

    this.mmCtx = this.el.minimapCanvas.getContext('2d');
    this.hpBarEls = new Map();
    this._bindEvents();
  }

  _bindEvents() {
    // Tabs
    const tabTitleMap = {
      inventory: 'Backpack',
      skills: 'Skills',
      equipment: 'Worn Equipment',
      quests: 'Quest Log'
    };
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.toggle('active', c.id === `tab-${tab}`));
        this.el.panelTitle.textContent = tabTitleMap[tab] || 'Panel';
      });
    });

    this.el.orbRunBtn.addEventListener('click', () => this.game.toggleRun());
    this.el.compassBtn.addEventListener('click', () => this.game.resetCameraNorth());
    this.el.cancelUseBtn.addEventListener('click', () => this.game.setSelectedUseSlot(null));

    this.el.shopCloseBtn.addEventListener('click', () => this.closeShop());
    this.el.helpCloseBtn.addEventListener('click', () => this.el.helpModal.classList.add('hidden'));
    this.el.btnHelp.addEventListener('click', () => this.el.helpModal.classList.remove('hidden'));

    this.el.btnSound.addEventListener('click', () => {
      const on = this.game.toggleSound();
      this.el.btnSound.textContent = `SFX: ${on ? 'On' : 'Off'}`;
    });

    this.el.btnReset.addEventListener('click', () => {
      this.game.resetSave();
    });

    // Chat input
    this.el.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const text = this.el.chatInput.value.trim();
        this.el.chatInput.value = '';
        if (text) this.game.handleChatCommand(text);
        this.el.chatInput.blur();
      }
    });

    // Minimap click-to-walk
    this.el.minimapCanvas.addEventListener('click', (e) => {
      const rect = this.el.minimapCanvas.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = e.clientX - rect.left - cx;
      const dy = e.clientY - rect.top - cy;
      // Rotate delta by camera yaw so minimap click matches world orientation
      const scale = 0.24; // world units per minimap px
      const yaw = this.game.cameraYaw;
      const wx = this.game.player.x + (dx * Math.cos(yaw) + dy * Math.sin(yaw)) * scale;
      const wz = this.game.player.z + (-dx * Math.sin(yaw) + dy * Math.cos(yaw)) * scale;
      this.game.walkTo(wx, wz, true);
    });

    // Close context menu on outside click
    window.addEventListener('mousedown', (e) => {
      if (!this.el.contextMenu.contains(e.target)) {
        this.hideContextMenu();
      }
    });
  }

  setHoverText(actionText, targetName, colorClass = '') {
    if (!targetName) {
      this.el.hoverTooltip.innerHTML = actionText || 'Walk here';
      return;
    }
    const color = colorClass === 'enemy' ? '#ffff00' : colorClass === 'npc' ? '#ffff40' : '#00ffff';
    this.el.hoverTooltip.innerHTML = `${actionText} <span style="color:${color}">${targetName}</span>`;
  }

  log(message, cls = 'system') {
    const line = document.createElement('div');
    line.className = `chat-line ${cls}`;
    line.textContent = message;
    this.el.chatMessages.appendChild(line);
    while (this.el.chatMessages.children.length > 80) {
      this.el.chatMessages.removeChild(this.el.chatMessages.firstChild);
    }
    this.el.chatMessages.scrollTop = this.el.chatMessages.scrollHeight;
  }

  updateOrbs() {
    const p = this.game.player;
    const maxHp = levelForXp(p.skills.hitpoints);
    const maxPray = levelForXp(p.skills.prayer);

    this.el.orbHpVal.textContent = p.hp;
    this.el.orbHpFill.style.height = `${Math.max(0, Math.min(100, (p.hp / maxHp) * 100))}%`;

    this.el.orbPrayerVal.textContent = maxPray;
    this.el.orbPrayerFill.style.height = '100%';

    this.el.orbRunVal.textContent = Math.floor(p.runEnergy);
    this.el.orbRunFill.style.height = `${Math.max(0, Math.min(100, p.runEnergy))}%`;
    this.el.orbRunBtn.classList.toggle('active', p.running);
  }

  renderInventory() {
    const p = this.game.player;
    this.el.coinsBadge.textContent = `${p.coins.toLocaleString()} gp`;

    if (this.game.selectedUseSlot !== null && p.inventory[this.game.selectedUseSlot]) {
      const def = ITEMS[p.inventory[this.game.selectedUseSlot].id];
      this.el.useBanner.classList.remove('hidden');
      this.el.useItemName.textContent = def.name;
    } else {
      this.el.useBanner.classList.add('hidden');
    }

    this.el.inventoryGrid.innerHTML = '';
    for (let i = 0; i < 28; i++) {
      const slot = p.inventory[i];
      const cell = document.createElement('div');
      cell.className = 'inv-slot' + (slot ? '' : ' empty') + (this.game.selectedUseSlot === i ? ' selected-use' : '');
      if (slot) {
        const def = ITEMS[slot.id];
        cell.title = `${def.name} — ${def.examine}`;
        cell.innerHTML = def.svg;
        if (def.type === 'food') {
          const tag = document.createElement('span');
          tag.className = 'inv-tag';
          tag.textContent = `+${def.heal}`;
          cell.appendChild(tag);
        }
        cell.addEventListener('click', () => this.game.onInventoryLeftClick(i));
        cell.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.showInventoryContextMenu(e.clientX, e.clientY, i);
        });
      }
      this.el.inventoryGrid.appendChild(cell);
    }
  }

  renderSkills() {
    const p = this.game.player;
    this.el.skillsGrid.innerHTML = '';
    let total = 0;

    SKILL_DEFS.forEach((sk) => {
      const xp = p.skills[sk.id] || 0;
      const lvl = levelForXp(xp);
      total += lvl;
      const tile = document.createElement('div');
      tile.className = 'skill-tile';
      tile.innerHTML = `<span class="skill-name">${sk.name}</span><span class="skill-lvl">${lvl}</span>`;
      tile.addEventListener('mouseenter', () => {
        const nextLvl = Math.min(99, lvl + 1);
        const nextXp = xpForLevel(nextLvl);
        const rem = Math.max(0, nextXp - xp);
        this.el.skillDetailBox.innerHTML = `<strong>${sk.name}</strong> (Lv ${lvl})<br/>Current XP: <strong>${xp}</strong> &bull; Next level: <strong>${rem}</strong> XP left`;
      });
      this.el.skillsGrid.appendChild(tile);
    });

    this.el.totalLevel.textContent = total;
    this.el.combatLevel.textContent = computeCombatLevel(p.skills);
  }

  renderEquipment() {
    const eq = this.game.player.equipment;
    const weapon = eq.weapon ? ITEMS[eq.weapon] : null;
    const shield = eq.shield ? ITEMS[eq.shield] : null;

    this.el.equipWeaponBox.innerHTML = weapon ? `${weapon.svg}<span>${weapon.name}</span>` : 'None (Fists)';
    this.el.equipShieldBox.innerHTML = shield ? `${shield.svg}<span>${shield.name}</span>` : 'None';

    const atkBonus = weapon ? weapon.atkBonus : 0;
    const strBonus = weapon ? weapon.strBonus : 0;
    const defBonus = shield ? shield.defBonus : 0;
    const maxHit = this.game.getPlayerMaxHit();

    this.el.statAtkBonus.textContent = `+${atkBonus}`;
    this.el.statStrBonus.textContent = `+${strBonus}`;
    this.el.statDefBonus.textContent = `+${defBonus}`;
    this.el.statMaxHit.textContent = maxHit;
  }

  renderQuests() {
    const q = this.game.quest;
    this.el.questStatusBadge.className = `quest-badge ${q.state}`;
    if (q.state === 'not-started') {
      this.el.questStatusBadge.textContent = 'Not Started';
      this.el.questDesc.textContent = 'Speak with Sir Cedric near the Lumbridge Gatehouse (northwest courtyard) to begin.';
      this.el.questChecklist.innerHTML = '<li>Talk to Sir Cedric</li>';
    } else if (q.state === 'in-progress') {
      this.el.questStatusBadge.textContent = 'In Progress';
      this.el.questDesc.textContent = 'Sir Cedric asked you to prove your readiness and clear out the Goblin Ruins to the southeast.';
      const items = [
        { label: `Chop Logs (${Math.min(3, q.logsCut)}/3)`, done: q.logsCut >= 3 },
        { label: `Mine Copper Ore (${Math.min(2, q.oreMined)}/2)`, done: q.oreMined >= 2 },
        { label: `Defeat Goblins (${Math.min(3, q.goblinsSlain)}/3)`, done: q.goblinsSlain >= 3 },
        { label: 'Return to Sir Cedric for your reward', done: false }
      ];
      this.el.questChecklist.innerHTML = items
        .map((it) => `<li class="${it.done ? 'done' : ''}">${it.done ? '✓ ' : '• '}${it.label}</li>`)
        .join('');
    } else {
      this.el.questStatusBadge.textContent = 'Completed!';
      this.el.questDesc.textContent = 'You helped Sir Cedric secure Lumbridge Vale and earned 150 Coins + XP rewards!';
      this.el.questChecklist.innerHTML = '<li class="done">✓ Quest Complete</li>';
    }
  }

  openDialogue(speaker, text, buttons) {
    this.el.dialogueSpeaker.textContent = speaker;
    this.el.dialogueText.textContent = text;
    this.el.dialogueActions.innerHTML = '';
    buttons.forEach((btn) => {
      const b = document.createElement('button');
      b.className = 'dialogue-btn';
      b.textContent = btn.label;
      b.addEventListener('click', btn.onClick);
      this.el.dialogueActions.appendChild(b);
    });
    this.el.dialogueBox.classList.remove('hidden');
  }

  closeDialogue() {
    this.el.dialogueBox.classList.add('hidden');
  }

  openShop() {
    this.el.shopGrid.innerHTML = '';
    SHOP_STOCK.forEach((entry) => {
      const def = ITEMS[entry.itemId];
      const card = document.createElement('div');
      card.className = 'shop-item-card';
      card.innerHTML = `
        ${def.svg}
        <div class="shop-item-info">
          <div class="shop-item-name">${def.name}</div>
          <div class="shop-item-price">${entry.price} gp</div>
          <div class="shop-item-desc">${def.examine}</div>
        </div>
      `;
      card.addEventListener('click', () => this.game.buyFromShop(entry.itemId, entry.price));
      this.el.shopGrid.appendChild(card);
    });
    this.el.shopModal.classList.remove('hidden');
  }

  closeShop() {
    this.el.shopModal.classList.add('hidden');
  }

  isShopOpen() {
    return !this.el.shopModal.classList.contains('hidden');
  }

  showContextMenu(x, y, title, options) {
    const menu = this.el.contextMenu;
    menu.innerHTML = `<div class="ctx-header">${title}</div>`;
    options.forEach((opt) => {
      const row = document.createElement('div');
      row.className = 'ctx-option';
      row.innerHTML = opt.html;
      row.addEventListener('click', () => {
        this.hideContextMenu();
        opt.onClick();
      });
      menu.appendChild(row);
    });
    menu.classList.remove('hidden');
    const maxX = window.innerWidth - 190;
    const maxY = window.innerHeight - 160;
    menu.style.left = `${Math.min(x, maxX)}px`;
    menu.style.top = `${Math.min(y, maxY)}px`;
  }

  showInventoryContextMenu(x, y, slotIdx) {
    const slot = this.game.player.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS[slot.id];
    const options = [];

    if (this.isShopOpen()) {
      options.push({
        html: `Sell <span class="ctx-target">${def.name}</span> (${def.value} gp)`,
        onClick: () => this.game.sellInventoryItem(slotIdx)
      });
    } else if (def.type === 'food') {
      options.push({
        html: `Eat <span class="ctx-target">${def.name}</span>`,
        onClick: () => this.game.onInventoryLeftClick(slotIdx)
      });
    } else if (def.type === 'prayer') {
      options.push({
        html: `Bury <span class="ctx-target">${def.name}</span>`,
        onClick: () => this.game.onInventoryLeftClick(slotIdx)
      });
    } else if (def.type === 'weapon' || def.type === 'shield') {
      options.push({
        html: `Wield <span class="ctx-target">${def.name}</span>`,
        onClick: () => this.game.onInventoryLeftClick(slotIdx)
      });
    } else if (def.type === 'raw_food') {
      options.push({
        html: `Use <span class="ctx-target">${def.name}</span>`,
        onClick: () => this.game.setSelectedUseSlot(slotIdx)
      });
    }

    options.push({
      html: `Drop <span class="ctx-target">${def.name}</span>`,
      onClick: () => this.game.dropInventoryItem(slotIdx)
    });
    options.push({
      html: `Examine <span class="ctx-target">${def.name}</span>`,
      onClick: () => this.log(def.examine, 'system')
    });
    options.push({ html: 'Cancel', onClick: () => {} });

    this.showContextMenu(x, y, 'Choose Option', options);
  }

  hideContextMenu() {
    this.el.contextMenu.classList.add('hidden');
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.game.world.camera);
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight
    };
  }

  spawnHitsplat(worldPos, amount, type = 'hit') {
    const pos = this.projectToScreen(worldPos);
    if (!pos) return;
    const el = document.createElement('div');
    el.className = `hitsplat ${type}`;
    el.textContent = amount;
    el.style.left = `${pos.x + (Math.random() - 0.5) * 14}px`;
    el.style.top = `${pos.y}px`;
    this.el.worldOverlays.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }

  spawnXpDrop(skillName, amount) {
    const p = this.game.player;
    const pos = this.projectToScreen(new THREE.Vector3(p.x, 2.35, p.z));
    if (!pos) return;
    const el = document.createElement('div');
    el.className = 'xp-drop';
    el.textContent = `+${amount} ${skillName}`;
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    this.el.worldOverlays.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  updateWorldHpBars() {
    const p = this.game.player;
    const maxPlayerHp = levelForXp(p.skills.hitpoints);
    const activeIds = new Set();

    const updateBar = (id, x, z, hp, maxHp) => {
      activeIds.add(id);
      const screen = this.projectToScreen(new THREE.Vector3(x, 2.25, z));
      let bar = this.hpBarEls.get(id);
      if (!screen) {
        if (bar) bar.style.display = 'none';
        return;
      }
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'world-hp-bar';
        bar.innerHTML = '<div class="world-hp-fill"></div>';
        this.el.worldOverlays.appendChild(bar);
        this.hpBarEls.set(id, bar);
      }
      bar.style.display = 'block';
      bar.style.left = `${screen.x}px`;
      bar.style.top = `${screen.y}px`;
      bar.firstElementChild.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
    };

    if (p.inCombatTimer > 0 || p.hp < maxPlayerHp) {
      updateBar('player', p.x, p.z, p.hp, maxPlayerHp);
    }

    for (const g of this.game.world.goblins) {
      if (g.alive && (g.hp < g.maxHp || this.game.combatTarget === g)) {
        updateBar(g.id, g.x, g.z, g.hp, g.maxHp);
      }
    }

    for (const [id, bar] of this.hpBarEls.entries()) {
      if (!activeIds.has(id)) {
        bar.remove();
        this.hpBarEls.delete(id);
      }
    }
  }

  renderMinimap() {
    const ctx = this.mmCtx;
    const w = this.el.minimapCanvas.width;
    const h = this.el.minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const pxPerUnit = 4.1;
    const p = this.game.player;
    const yaw = this.game.cameraYaw;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 1, 0, Math.PI * 2);
    ctx.clip();

    // Base grass
    ctx.fillStyle = '#385e24';
    ctx.fillRect(0, 0, w, h);

    ctx.translate(cx, cy);
    ctx.rotate(-yaw);

    const drawRectWorld = (wx, wz, rw, rd, color) => {
      ctx.fillStyle = color;
      ctx.fillRect((wx - p.x - rw / 2) * pxPerUnit, (wz - p.z - rd / 2) * pxPerUnit, rw * pxPerUnit, rd * pxPerUnit);
    };

    // River & paths
    drawRectWorld(26, 0, 16, 64, '#2468a3');
    drawRectWorld(-11, -7, 10, 9, '#736d63');
    drawRectWorld(-2, -3, 18, 3.2, '#736d63');
    drawRectWorld(2, 5, 3.2, 16, '#736d63');
    drawRectWorld(9.5, -1.5, 13, 2.8, '#736d63');
    drawRectWorld(-18.5, -11, 6, 5.5, '#a09a90');

    // Trees
    for (const t of this.game.world.trees) {
      if (t.depleted) continue;
      ctx.fillStyle = t.treeType === 'oak' ? '#1c4d17' : '#2a7a22';
      ctx.beginPath();
      ctx.arc((t.x - p.x) * pxPerUnit, (t.z - p.z) * pxPerUnit, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rocks
    for (const r of this.game.world.rocks) {
      ctx.fillStyle = r.depleted ? '#4a4744' : '#b8703b';
      ctx.beginPath();
      ctx.arc((r.x - p.x) * pxPerUnit, (r.z - p.z) * pxPerUnit, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactables & NPCs
    for (const obj of this.game.world.interactables) {
      if (obj.kind === 'npc') {
        ctx.fillStyle = '#ffff2e';
        ctx.fillRect((obj.x - p.x) * pxPerUnit - 2.5, (obj.z - p.z) * pxPerUnit - 2.5, 5, 5);
      } else if (obj.kind === 'enemy' && obj.alive) {
        ctx.fillStyle = '#ff3838';
        ctx.fillRect((obj.x - p.x) * pxPerUnit - 2.5, (obj.z - p.z) * pxPerUnit - 2.5, 5, 5);
      } else if (obj.kind === 'fire') {
        ctx.fillStyle = '#ff8c1a';
        ctx.beginPath();
        ctx.arc((obj.x - p.x) * pxPerUnit, (obj.z - p.z) * pxPerUnit, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (obj.kind === 'fishing') {
        ctx.fillStyle = '#5ee6ff';
        ctx.beginPath();
        ctx.arc((obj.x - p.x) * pxPerUnit, (obj.z - p.z) * pxPerUnit, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player dot (white center)
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Update region label
    let region = 'Lumbridge Vale';
    if (p.x < -5 && p.z < -2) region = 'Lumbridge Gatehouse';
    else if (p.x < -2 && p.z > 3) region = 'Market Square';
    else if (p.x > 13) region = 'River Lum Dock';
    else if (p.x > 3 && p.z < -6) region = 'Copper & Iron Mine';
    else if (p.x > 3 && p.z > 9) region = 'Goblin Ruins';
    this.el.minimapCoords.textContent = region;
  }
}
