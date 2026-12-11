import * as THREE from '../vendor/three.module.min.js';
import { ITEMS, SKILL_DEFS, computeCombatLevel, levelForXp } from './data.js';
import { sfx } from './audio.js';
import { GameWorld } from './world.js';
import { GameUI } from './ui.js';

const SAVE_KEY = 'lumbridge_vale_save_v1';

export class GameEngine {
  constructor(canvas) {
    this.world = new GameWorld(canvas);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this.cameraYaw = 0.65;
    this.cameraPitch = 0.68;
    this.cameraDist = 16.5;

    this.keysDown = new Set();
    this.isOrbitDragging = false;
    this.rightDownPos = null;
    this.rightMoved = false;
    this.lastDragPos = { x: 0, y: 0 };

    this.selectedUseSlot = null;
    this.pendingAction = null; // { target, type, slotIdx }
    this.activeSkillTask = null; // { type, target, timer, interval }
    this.combatTarget = null;
    this.playerAttackCooldown = 0;
    this.playerSwingTimer = 0;
    this.hpRegenTimer = 0;

    this.player = this._createDefaultPlayer();
    this.quest = {
      state: 'not-started',
      logsCut: 0,
      oreMined: 0,
      goblinsSlain: 0
    };

    this.ui = new GameUI(this);
    this._loadSave();
    this.world.playerRig.root.position.set(this.player.x, 0, this.player.z);
    this.world.updatePlayerGear(
      this.player.equipment.weapon ? ITEMS[this.player.equipment.weapon] : null,
      this.player.equipment.shield ? ITEMS[this.player.equipment.shield] : null
    );

    this._refreshAllUI();
    this._bindInputs();

    this.ui.log('Welcome to Lumbridge Vale 3D! Talk to Sir Cedric near the castle gate to begin.', 'quest');
    this.ui.log('Tip: Right-drag to rotate camera, scroll to zoom, left-click to move or interact.', 'system');

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._loop();
  }

  _createDefaultPlayer() {
    const skills = {};
    SKILL_DEFS.forEach((s) => {
      skills[s.id] = s.startXp;
    });
    return {
      x: -7.5,
      z: -4.5,
      targetX: -7.5,
      targetZ: -4.5,
      yaw: 0,
      hp: 10,
      runEnergy: 100,
      running: false,
      walkPhase: 0,
      inCombatTimer: 0,
      coins: 25,
      inventory: [
        { id: 'bronze_sword' },
        { id: 'cooked_shrimp' },
        { id: 'cooked_shrimp' }
      ],
      equipment: {
        weapon: null,
        shield: null
      },
      skills
    };
  }

  _saveState() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          player: {
            coins: this.player.coins,
            inventory: this.player.inventory,
            equipment: this.player.equipment,
            skills: this.player.skills,
            hp: this.player.hp
          },
          quest: this.quest
        })
      );
    } catch (_) {}
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.player) {
        this.player.coins = data.player.coins ?? 25;
        this.player.inventory = Array.isArray(data.player.inventory) ? data.player.inventory.slice(0, 28) : [];
        this.player.equipment = data.player.equipment || { weapon: null, shield: null };
        if (data.player.skills) {
          Object.assign(this.player.skills, data.player.skills);
        }
        const maxHp = levelForXp(this.player.skills.hitpoints);
        this.player.hp = Math.min(maxHp, Math.max(1, data.player.hp ?? maxHp));
      }
      if (data.quest) {
        Object.assign(this.quest, data.quest);
      }
    } catch (_) {}
  }

  resetSave() {
    localStorage.removeItem(SAVE_KEY);
    this.player = this._createDefaultPlayer();
    this.quest = { state: 'not-started', logsCut: 0, oreMined: 0, goblinsSlain: 0 };
    this.combatTarget = null;
    this.activeSkillTask = null;
    this.pendingAction = null;
    this.selectedUseSlot = null;
    this.world.playerRig.root.position.set(this.player.x, 0, this.player.z);
    this.world.updatePlayerGear(null, null);
    this._refreshAllUI();
    this.ui.closeDialogue();
    this.ui.closeShop();
    this.ui.log('Save reset! Fresh adventurer spawned in Lumbridge Vale.', 'quest');
  }

  _refreshAllUI() {
    this.ui.updateOrbs();
    this.ui.renderInventory();
    this.ui.renderSkills();
    this.ui.renderEquipment();
    this.ui.renderQuests();
  }

  _bindInputs() {
    const canvas = this.world.canvas;

    window.addEventListener('resize', () => this.world.resize());

    window.addEventListener('keydown', (e) => {
      if (document.activeElement === this.ui.el.chatInput) return;
      this.keysDown.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === 'r') {
        this.toggleRun();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.key.toLowerCase());
    });

    canvas.addEventListener('mousemove', (e) => {
      if (this.isOrbitDragging) {
        const dx = e.clientX - this.lastDragPos.x;
        const dy = e.clientY - this.lastDragPos.y;
        if (this.rightDownPos && Math.hypot(e.clientX - this.rightDownPos.x, e.clientY - this.rightDownPos.y) > 5) {
          this.rightMoved = true;
        }
        this.cameraYaw -= dx * 0.008;
        this.cameraPitch = Math.max(0.28, Math.min(1.22, this.cameraPitch + dy * 0.006));
        this.lastDragPos = { x: e.clientX, y: e.clientY };
        return;
      }

      const hit = this._pickWorld(e.clientX, e.clientY);
      if (hit && hit.interactable) {
        const obj = hit.interactable;
        if (this.selectedUseSlot !== null && this.player.inventory[this.selectedUseSlot]) {
          const itemDef = ITEMS[this.player.inventory[this.selectedUseSlot].id];
          this.ui.setHoverText(`Use ${itemDef.name} ->`, obj.name, obj.kind === 'enemy' ? 'enemy' : 'obj');
        } else {
          const action = this._getDefaultActionText(obj);
          this.ui.setHoverText(action, obj.name, obj.kind === 'enemy' ? 'enemy' : obj.kind === 'npc' ? 'npc' : 'obj');
        }
      } else {
        this.ui.setHoverText('Walk here');
      }
    });

    canvas.addEventListener('mousedown', (e) => {
      this.ui.hideContextMenu();
      if (e.button === 1 || e.button === 2) {
        this.isOrbitDragging = true;
        this.rightDownPos = { x: e.clientX, y: e.clientY };
        this.rightMoved = false;
        this.lastDragPos = { x: e.clientX, y: e.clientY };
        return;
      }

      if (e.button === 0) {
        const hit = this._pickWorld(e.clientX, e.clientY);
        if (hit && hit.interactable) {
          this._handleInteractableLeftClick(hit.interactable);
        } else if (hit && hit.groundPoint) {
          this.setSelectedUseSlot(null);
          this.walkTo(hit.groundPoint.x, hit.groundPoint.z, true);
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2 && this.isOrbitDragging && !this.rightMoved) {
        const hit = this._pickWorld(e.clientX, e.clientY);
        this._openWorldContextMenu(e.clientX, e.clientY, hit);
      }
      if (e.button === 1 || e.button === 2) {
        this.isOrbitDragging = false;
        this.rightDownPos = null;
      }
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.cameraDist = Math.max(8, Math.min(26, this.cameraDist + e.deltaY * 0.012));
      },
      { passive: false }
    );
  }

  _pickWorld(clientX, clientY) {
    const rect = this.world.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.world.camera);

    const hits = this.raycaster.intersectObjects(this.world.pickableMeshes, true);
    for (const h of hits) {
      const meta = h.object.userData.interactable;
      if (!meta) continue;
      if (meta.kind === 'enemy' && !meta.alive) continue;
      if ((meta.kind === 'tree' || meta.kind === 'rock') && meta.depleted) continue;
      return { interactable: meta, point: h.point };
    }

    const groundHits = this.raycaster.intersectObjects(
      this.world.scene.children.filter((c) => c.userData && c.userData.isGround),
      false
    );
    if (groundHits.length > 0) {
      return { groundPoint: groundHits[0].point };
    }
    return null;
  }

  _getDefaultActionText(obj) {
    if (obj.kind === 'tree') return 'Chop down';
    if (obj.kind === 'rock') return 'Mine';
    if (obj.kind === 'fishing') return 'Catch';
    if (obj.kind === 'fire') return 'Cook-at';
    if (obj.kind === 'npc') return obj.action;
    if (obj.kind === 'enemy') return 'Attack';
    if (obj.kind === 'drop') return 'Take';
    return 'Use';
  }

  _openWorldContextMenu(x, y, hit) {
    const options = [];
    if (hit && hit.interactable) {
      const obj = hit.interactable;
      const cls = obj.kind === 'enemy' ? 'ctx-enemy' : 'ctx-target';
      options.push({
        html: `${this._getDefaultActionText(obj)} <span class="${cls}">${obj.name}</span>`,
        onClick: () => this._handleInteractableLeftClick(obj)
      });
      options.push({
        html: `Examine <span class="${cls}">${obj.name}</span>`,
        onClick: () => this.ui.log(obj.examine, 'system')
      });
    }
    if (hit && (hit.groundPoint || hit.point)) {
      const pt = hit.groundPoint || hit.point;
      options.push({
        html: 'Walk here',
        onClick: () => this.walkTo(pt.x, pt.z, true)
      });
    }
    options.push({ html: 'Cancel', onClick: () => {} });
    this.ui.showContextMenu(x, y, 'Choose Option', options);
  }

  _handleInteractableLeftClick(obj) {
    this.ui.closeDialogue();
    this.combatTarget = null;
    this.activeSkillTask = null;

    if (this.selectedUseSlot !== null) {
      const slotIdx = this.selectedUseSlot;
      this.setSelectedUseSlot(null);
      if (obj.kind === 'fire') {
        this.pendingAction = { target: obj, type: 'cook_slot', slotIdx };
        this.walkTo(obj.x, obj.z, false, true);
        return;
      }
      this.ui.log("Nothing interesting happens.", 'system');
      return;
    }

    this.pendingAction = { target: obj, type: obj.kind };
    this.walkTo(obj.x, obj.z, false, true);
  }

  walkTo(x, z, showYellowMarker = false, isInteract = false) {
    // Keep out of deep river unless heading onto dock
    let clampedX = Math.max(-26, Math.min(18.1, x));
    if (z >= 0.2 && z <= 2.8 && x > 18.1) {
      clampedX = Math.min(19.0, x);
    }
    const clampedZ = Math.max(-26, Math.min(26, z));

    if (showYellowMarker) {
      this.pendingAction = null;
      this.combatTarget = null;
      this.activeSkillTask = null;
      this.ui.closeDialogue();
      this.world.showClickMarker(clampedX, clampedZ, false);
    } else if (isInteract) {
      this.world.showClickMarker(clampedX, clampedZ, true);
    }

    this.player.targetX = clampedX;
    this.player.targetZ = clampedZ;
  }

  toggleRun() {
    if (this.player.runEnergy < 2 && !this.player.running) {
      this.ui.log('You are out of run energy!', 'system');
      return;
    }
    this.player.running = !this.player.running;
    this.ui.updateOrbs();
  }

  resetCameraNorth() {
    this.cameraYaw = 0;
    this.cameraPitch = 0.68;
  }

  toggleSound() {
    sfx.enabled = !sfx.enabled;
    return sfx.enabled;
  }

  setSelectedUseSlot(slotIdx) {
    this.selectedUseSlot = slotIdx;
    this.ui.renderInventory();
  }

  getPlayerMaxHit() {
    const strLvl = levelForXp(this.player.skills.strength);
    const w = this.player.equipment.weapon ? ITEMS[this.player.equipment.weapon] : null;
    const strBonus = w ? w.strBonus : 0;
    return Math.max(1, Math.floor(1 + strLvl * 0.45 + strBonus * 0.42));
  }

  addXp(skillId, amount) {
    const oldLvl = levelForXp(this.player.skills[skillId]);
    this.player.skills[skillId] += amount;
    const newLvl = levelForXp(this.player.skills[skillId]);
    const def = SKILL_DEFS.find((s) => s.id === skillId);
    this.ui.spawnXpDrop(def ? def.name : skillId, amount);

    if (newLvl > oldLvl) {
      sfx.levelUp();
      this.world.spawnLevelUpFireworks(this.player.x, this.player.z);
      this.ui.log(`Congratulations, you just advanced a ${def.name} level! Your ${def.name} level is now ${newLvl}.`, 'level');
      if (skillId === 'hitpoints') {
        this.player.hp = Math.min(newLvl, this.player.hp + (newLvl - oldLvl));
      }
      this.ui.updateOrbs();
    }
    this.ui.renderSkills();
    this.ui.renderEquipment();
    this._saveState();
  }

  addItem(itemId) {
    if (itemId === 'coins') {
      return true;
    }
    if (this.player.inventory.length >= 28) {
      this.ui.log('Your backpack is full!', 'combat');
      return false;
    }
    this.player.inventory.push({ id: itemId });
    this.ui.renderInventory();
    this._saveState();
    return true;
  }

  onInventoryLeftClick(slotIdx) {
    const slot = this.player.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS[slot.id];

    if (this.ui.isShopOpen()) {
      this.sellInventoryItem(slotIdx);
      return;
    }

    if (def.type === 'food') {
      const maxHp = levelForXp(this.player.skills.hitpoints);
      if (this.player.hp >= maxHp) {
        this.ui.log('Your hitpoints are already full.', 'system');
        return;
      }
      this.player.inventory.splice(slotIdx, 1);
      const healed = Math.min(def.heal, maxHp - this.player.hp);
      this.player.hp += healed;
      sfx.eat();
      this.ui.spawnHitsplat(new THREE.Vector3(this.player.x, 1.9, this.player.z), `+${healed}`, 'heal');
      this.ui.log(`You eat the ${def.name.toLowerCase()}. It heals some health.`, 'system');
      this.ui.updateOrbs();
      this.ui.renderInventory();
      this._saveState();
      return;
    }

    if (def.type === 'prayer') {
      this.player.inventory.splice(slotIdx, 1);
      sfx.bury();
      this.ui.log('You dig a hole in the ground and bury the bones.', 'system');
      this.addXp('prayer', def.prayerXp);
      this.ui.renderInventory();
      return;
    }

    if (def.type === 'weapon' || def.type === 'shield') {
      const equipSlot = def.slot;
      const prev = this.player.equipment[equipSlot];
      this.player.inventory.splice(slotIdx, 1);
      if (prev) this.player.inventory.push({ id: prev });
      this.player.equipment[equipSlot] = def.id;
      this.world.updatePlayerGear(
        this.player.equipment.weapon ? ITEMS[this.player.equipment.weapon] : null,
        this.player.equipment.shield ? ITEMS[this.player.equipment.shield] : null
      );
      sfx.coin();
      this.ui.log(`You wield the ${def.name}.`, 'system');
      this.ui.renderInventory();
      this.ui.renderEquipment();
      this._saveState();
      return;
    }

    if (def.type === 'raw_food') {
      this.setSelectedUseSlot(this.selectedUseSlot === slotIdx ? null : slotIdx);
    }
  }

  dropInventoryItem(slotIdx) {
    const slot = this.player.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS[slot.id];
    this.player.inventory.splice(slotIdx, 1);
    this.world.spawnGroundDrop(slot.id, 1, this.player.x, this.player.z);
    this.ui.log(`Dropped ${def.name}.`, 'system');
    this.ui.renderInventory();
    this._saveState();
  }

  buyFromShop(itemId, price) {
    if (this.player.coins < price) {
      this.ui.log("You don't have enough coins.", 'combat');
      return;
    }
    if (this.player.inventory.length >= 28) {
      this.ui.log('Your backpack is too full to buy that.', 'combat');
      return;
    }
    this.player.coins -= price;
    this.player.inventory.push({ id: itemId });
    sfx.coin();
    this.ui.log(`Bought ${ITEMS[itemId].name} for ${price} coins.`, 'loot');
    this.ui.renderInventory();
    this._saveState();
  }

  sellInventoryItem(slotIdx) {
    const slot = this.player.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS[slot.id];
    const sellPrice = Math.max(1, def.value || 1);
    this.player.inventory.splice(slotIdx, 1);
    this.player.coins += sellPrice;
    sfx.coin();
    this.ui.log(`Sold ${def.name} for ${sellPrice} coins.`, 'loot');
    this.ui.renderInventory();
    this._saveState();
  }

  handleChatCommand(text) {
    this.ui.log(`Adventurer: ${text}`, 'player');
    if (text === '/help') {
      this.ui.log('Commands: /help, /stats, /heal (at castle), /reset', 'system');
    } else if (text === '/stats') {
      this.ui.log(`Combat Level: ${computeCombatLevel(this.player.skills)} | Coins: ${this.player.coins} gp`, 'system');
    } else if (text === '/reset') {
      this.resetSave();
    }
  }

  _arriveAtAction(action) {
    const obj = action.target;
    // Face target
    this.player.yaw = Math.atan2(obj.x - this.player.x, obj.z - this.player.z);

    if (action.type === 'drop') {
      if (!this.world.groundDrops.includes(obj)) return;
      if (obj.itemId === 'coins') {
        this.player.coins += obj.qty;
        sfx.coin();
        this.ui.log(`You pick up ${obj.qty} coins.`, 'loot');
        this.world.removeGroundDrop(obj);
        this.ui.renderInventory();
        this._saveState();
      } else if (this.addItem(obj.itemId)) {
        sfx.coin();
        this.ui.log(`You pick up ${ITEMS[obj.itemId].name}.`, 'loot');
        this.world.removeGroundDrop(obj);
      }
      return;
    }

    if (action.type === 'npc') {
      if (obj.npcId === 'cedric') this._talkToCedric();
      else if (obj.npcId === 'barnaby') this._talkToBarnaby();
      return;
    }

    if (action.type === 'tree') {
      const wcLvl = levelForXp(this.player.skills.woodcutting);
      if (wcLvl < obj.reqLevel) {
        this.ui.log(`You need a Woodcutting level of ${obj.reqLevel} to chop this ${obj.name.toLowerCase()}.`, 'combat');
        return;
      }
      this.ui.log(`You swing your axe at the ${obj.name.toLowerCase()}.`, 'system');
      this.activeSkillTask = { type: 'woodcutting', target: obj, timer: 0.7, interval: 1.15 };
      return;
    }

    if (action.type === 'rock') {
      const minLvl = levelForXp(this.player.skills.mining);
      if (minLvl < obj.reqLevel) {
        this.ui.log(`You need a Mining level of ${obj.reqLevel} to mine this rock.`, 'combat');
        return;
      }
      this.ui.log(`You swing your pickaxe at the ${obj.name.toLowerCase()}.`, 'system');
      this.activeSkillTask = { type: 'mining', target: obj, timer: 0.8, interval: 1.25 };
      return;
    }

    if (action.type === 'fishing') {
      this.ui.log('You cast your net into the River Lum...', 'system');
      this.activeSkillTask = { type: 'fishing', target: obj, timer: 1.0, interval: 1.6 };
      return;
    }

    if (action.type === 'cook_slot') {
      this._cookSlotOnFire(action.slotIdx);
      return;
    }

    if (action.type === 'fire') {
      const rawIdx = this.player.inventory.findIndex((s) => ITEMS[s.id].type === 'raw_food');
      if (rawIdx === -1) {
        this.ui.log('You have no raw fish in your backpack to cook. Catch some in the river east!', 'system');
      } else {
        this._cookSlotOnFire(rawIdx);
      }
      return;
    }

    if (action.type === 'enemy') {
      if (obj.alive) {
        this.combatTarget = obj;
        this.ui.log(`You engage ${obj.name}!`, 'combat');
      }
    }
  }

  _cookSlotOnFire(slotIdx) {
    const slot = this.player.inventory[slotIdx];
    if (!slot) return;
    const def = ITEMS[slot.id];
    if (def.type !== 'raw_food') {
      this.ui.log("You can't cook that on the campfire.", 'system');
      return;
    }
    const cookLvl = levelForXp(this.player.skills.cooking);
    if (cookLvl < def.cookLevel) {
      this.ui.log(`You need Cooking level ${def.cookLevel} to cook ${def.name}.`, 'combat');
      return;
    }
    this.player.inventory[slotIdx] = { id: def.cookInto };
    this.playerSwingTimer = 0.45;
    sfx.cook();
    this.ui.log(`You successfully cook the ${ITEMS[def.cookInto].name.toLowerCase()}!`, 'loot');
    this.addXp('cooking', def.cookXp);
    this.ui.renderInventory();
  }

  _talkToCedric() {
    const q = this.quest;
    if (q.state === 'not-started') {
      this.ui.openDialogue(
        'Sir Cedric',
        'Hail, adventurer! Goblins have overrun the southern ruins, and our garrison is stretched thin. Will you gather supplies and drive them back?',
        [
          {
            label: 'Accept Quest: Goblin Troubles',
            onClick: () => {
              q.state = 'in-progress';
              this.ui.renderQuests();
              this._saveState();
              this.ui.log('Quest Started: Goblin Troubles!', 'quest');
              this.ui.openDialogue(
                'Sir Cedric',
                'Splendid! Chop 3 Logs from nearby trees, mine 2 Copper Ore from the northeast outcrop, and defeat 3 Goblins in the southern ruins. Return to me when done!',
                [{ label: 'I am on it!', onClick: () => this.ui.closeDialogue() }]
              );
            }
          },
          { label: 'Maybe later', onClick: () => this.ui.closeDialogue() }
        ]
      );
    } else if (q.state === 'in-progress') {
      const done = q.logsCut >= 3 && q.oreMined >= 2 && q.goblinsSlain >= 3;
      if (done) {
        this.ui.openDialogue(
          'Sir Cedric',
          'By Saradomin, you did it! The Vale is safer thanks to your courage. Take these 150 gold coins and combat training as your reward!',
          [
            {
              label: 'Claim Reward (150 gp + XP)',
              onClick: () => {
                q.state = 'complete';
                this.player.coins += 150;
                sfx.levelUp();
                this.addXp('attack', 120);
                this.addXp('strength', 120);
                this.ui.renderInventory();
                this.ui.renderQuests();
                this._saveState();
                this.ui.log('Quest Complete: Goblin Troubles! You received 150 Coins, 120 Attack XP, and 120 Strength XP!', 'quest');
                this.ui.closeDialogue();
              }
            }
          ]
        );
      } else {
        this.ui.openDialogue(
          'Sir Cedric',
          `How fares the mission? Progress so far — Logs: ${Math.min(3, q.logsCut)}/3, Copper Ore: ${Math.min(2, q.oreMined)}/2, Goblins slain: ${Math.min(3, q.goblinsSlain)}/3.`,
          [{ label: 'Continue', onClick: () => this.ui.closeDialogue() }]
        );
      }
    } else {
      this.ui.openDialogue(
        'Sir Cedric',
        'Welcome back, hero of Lumbridge Vale! Feel free to keep honing your skills or buying stronger gear from Barnaby.',
        [{ label: 'Farewell', onClick: () => this.ui.closeDialogue() }]
      );
    }
  }

  _talkToBarnaby() {
    this.ui.openDialogue(
      'Trader Barnaby',
      'Fresh fish, sturdy shields, and fine blades! Care to browse my wares or sell your loot?',
      [
        {
          label: 'Open Shop',
          onClick: () => {
            this.ui.closeDialogue();
            this.ui.openShop();
          }
        },
        { label: 'No thanks', onClick: () => this.ui.closeDialogue() }
      ]
    );
  }

  _updateSkillTask(dt) {
    if (!this.activeSkillTask) return;
    const task = this.activeSkillTask;

    // Cancel if player started walking away
    if (Math.hypot(this.player.targetX - this.player.x, this.player.targetZ - this.player.z) > 0.25) {
      this.activeSkillTask = null;
      return;
    }

    task.timer -= dt;
    if (task.timer > 0) return;

    task.timer = task.interval;
    this.playerSwingTimer = 0.45;

    if (task.type === 'woodcutting') {
      const tree = task.target;
      if (tree.depleted) {
        this.activeSkillTask = null;
        return;
      }
      sfx.chop();
      if (this.player.inventory.length >= 28) {
        this.ui.log('Your backpack is full!', 'combat');
        this.activeSkillTask = null;
        return;
      }
      const chance = Math.min(0.88, 0.45 + levelForXp(this.player.skills.woodcutting) * 0.04);
      if (Math.random() < chance) {
        this.addItem(tree.rewardItem);
        this.ui.log(`You get some ${ITEMS[tree.rewardItem].name.toLowerCase()}.`, 'loot');
        this.addXp('woodcutting', tree.xp);
        if (this.quest.state === 'in-progress' && tree.rewardItem === 'logs') {
          this.quest.logsCut += 1;
          this.ui.renderQuests();
          this._saveState();
        }
        // Deplete tree
        tree.depleted = true;
        tree.respawnTimer = 11;
        tree.canopyGroup.visible = false;
        this.activeSkillTask = null;
      }
    } else if (task.type === 'mining') {
      const rock = task.target;
      if (rock.depleted) {
        this.activeSkillTask = null;
        return;
      }
      sfx.mine();
      if (this.player.inventory.length >= 28) {
        this.ui.log('Your backpack is full!', 'combat');
        this.activeSkillTask = null;
        return;
      }
      const chance = Math.min(0.88, 0.42 + levelForXp(this.player.skills.mining) * 0.045);
      if (Math.random() < chance) {
        this.addItem(rock.rewardItem);
        this.ui.log(`You manage to mine some ${ITEMS[rock.rewardItem].name.toLowerCase()}.`, 'loot');
        this.addXp('mining', rock.xp);
        if (this.quest.state === 'in-progress' && rock.rewardItem === 'copper_ore') {
          this.quest.oreMined += 1;
          this.ui.renderQuests();
          this._saveState();
        }
        rock.depleted = true;
        rock.respawnTimer = 11;
        rock.veinsGroup.visible = false;
        rock.boulder.material.color.setHex(0x45423f);
        this.activeSkillTask = null;
      }
    } else if (task.type === 'fishing') {
      sfx.splash();
      if (this.player.inventory.length >= 28) {
        this.ui.log('Your backpack is full!', 'combat');
        this.activeSkillTask = null;
        return;
      }
      const fishLvl = levelForXp(this.player.skills.fishing);
      if (Math.random() < 0.65) {
        const catchTrout = fishLvl >= 3 && Math.random() < 0.45;
        const item = catchTrout ? 'raw_trout' : 'raw_shrimp';
        this.addItem(item);
        this.ui.log(`You catch a ${ITEMS[item].name.toLowerCase()}.`, 'loot');
        this.addXp('fishing', catchTrout ? 35 : 20);
      }
    }
  }

  _updateCombat(dt) {
    if (this.player.inCombatTimer > 0) {
      this.player.inCombatTimer -= dt;
    }
    if (this.playerAttackCooldown > 0) {
      this.playerAttackCooldown -= dt;
    }

    const target = this.combatTarget;
    if (!target || !target.alive) {
      if (target && !target.alive) this.combatTarget = null;
      return;
    }

    const dist = Math.hypot(target.x - this.player.x, target.z - this.player.z);
    if (dist > target.interactRange + 0.35) {
      this.player.targetX = target.x;
      this.player.targetZ = target.z;
      return;
    }

    // In melee range: face enemy and stop moving
    this.player.targetX = this.player.x;
    this.player.targetZ = this.player.z;
    this.player.yaw = Math.atan2(target.x - this.player.x, target.z - this.player.z);
    target.rig.root.rotation.y = Math.atan2(this.player.x - target.x, this.player.z - target.z);

    if (this.playerAttackCooldown <= 0) {
      this.playerAttackCooldown = 1.5;
      this.playerSwingTimer = 0.45;
      this.player.inCombatTimer = 5;

      const atkLvl = levelForXp(this.player.skills.attack);
      const weapon = this.player.equipment.weapon ? ITEMS[this.player.equipment.weapon] : null;
      const atkBonus = weapon ? weapon.atkBonus : 0;
      const hitChance = Math.min(0.92, 0.52 + (atkLvl + atkBonus) * 0.025 - target.level * 0.02);

      let dmg = 0;
      if (Math.random() < hitChance) {
        dmg = 1 + Math.floor(Math.random() * this.getPlayerMaxHit());
      }

      target.hp = Math.max(0, target.hp - dmg);
      if (dmg > 0) {
        sfx.hit();
        this.ui.spawnHitsplat(new THREE.Vector3(target.x, 1.55, target.z), dmg, 'hit');
        this.addXp('attack', dmg * 2);
        this.addXp('strength', dmg * 2);
        this.addXp('hitpoints', Math.max(1, dmg));
      } else {
        sfx.miss();
        this.ui.spawnHitsplat(new THREE.Vector3(target.x, 1.55, target.z), 0, 'miss');
      }

      if (target.hp <= 0) {
        target.alive = false;
        target.respawnTimer = 15;
        target.rig.root.visible = false;
        this.combatTarget = null;
        this.ui.log(`You defeated the ${target.name}!`, 'combat');

        const coinDrop = target.level >= 5 ? 14 + Math.floor(Math.random() * 14) : 5 + Math.floor(Math.random() * 10);
        this.world.spawnGroundDrop('coins', coinDrop, target.x, target.z);
        this.world.spawnGroundDrop('bones', 1, target.x, target.z);

        if (this.quest.state === 'in-progress') {
          this.quest.goblinsSlain += 1;
          this.ui.renderQuests();
          this._saveState();
        }
      }
    }
  }

  _updateGoblins(dt) {
    for (const g of this.world.goblins) {
      if (!g.alive) {
        g.respawnTimer -= dt;
        if (g.respawnTimer <= 0) {
          g.alive = true;
          g.hp = g.maxHp;
          g.x = g.spawnX;
          g.z = g.spawnZ;
          g.targetX = g.spawnX;
          g.targetZ = g.spawnZ;
          g.rig.root.position.set(g.x, 0, g.z);
          g.rig.root.visible = true;
        }
        continue;
      }

      if (g.attackCooldown > 0) g.attackCooldown -= dt;
      if (g.swingTimer > 0) g.swingTimer -= dt;

      const fightingPlayer = this.combatTarget === g;
      const distToPlayer = Math.hypot(this.player.x - g.x, this.player.z - g.z);

      if (fightingPlayer && distToPlayer <= g.interactRange + 0.45) {
        if (g.attackCooldown <= 0) {
          g.attackCooldown = 1.85;
          g.swingTimer = 0.45;
          this.player.inCombatTimer = 5;

          const shield = this.player.equipment.shield ? ITEMS[this.player.equipment.shield] : null;
          const defBonus = shield ? shield.defBonus : 0;
          const enemyHitChance = Math.max(0.18, 0.58 - defBonus * 0.03);
          let dmg = 0;
          if (Math.random() < enemyHitChance) {
            dmg = 1 + Math.floor(Math.random() * g.maxHit);
          }

          if (dmg > 0) {
            sfx.hit();
            this.player.hp = Math.max(0, this.player.hp - dmg);
            this.ui.spawnHitsplat(new THREE.Vector3(this.player.x, 1.65, this.player.z), dmg, 'hit');
            this.ui.updateOrbs();
            if (this.player.hp <= 0) {
              this._onPlayerDeath();
              return;
            }
          } else {
            sfx.miss();
            this.ui.spawnHitsplat(new THREE.Vector3(this.player.x, 1.65, this.player.z), 0, 'miss');
          }
        }
        this.world.animateRig(g.rig, { moving: false, actionSwing: g.swingTimer > 0 ? g.swingTimer / 0.45 : 0 });
        continue;
      }

      // Casual wandering around spawn
      g.wanderTimer -= dt;
      if (g.wanderTimer <= 0) {
        g.wanderTimer = 2.5 + Math.random() * 4;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 2.5;
        g.targetX = g.spawnX + Math.cos(a) * r;
        g.targetZ = g.spawnZ + Math.sin(a) * r;
      }

      const dx = g.targetX - g.x;
      const dz = g.targetZ - g.z;
      const d = Math.hypot(dx, dz);
      let moving = false;
      if (d > 0.12) {
        moving = true;
        const step = Math.min(d, 1.55 * dt);
        g.x += (dx / d) * step;
        g.z += (dz / d) * step;
        g.rig.root.position.set(g.x, 0, g.z);
        g.rig.root.rotation.y = Math.atan2(dx, dz);
        g.walkPhase += dt * 7;
      }
      this.world.animateRig(g.rig, { moving, walkPhase: g.walkPhase, actionSwing: g.swingTimer > 0 ? g.swingTimer / 0.45 : 0 });
    }
  }

  _onPlayerDeath() {
    this.combatTarget = null;
    this.activeSkillTask = null;
    this.pendingAction = null;
    const maxHp = levelForXp(this.player.skills.hitpoints);
    this.player.hp = maxHp;
    this.player.x = -9.0;
    this.player.z = -6.0;
    this.player.targetX = -9.0;
    this.player.targetZ = -6.0;
    this.world.playerRig.root.position.set(this.player.x, 0, this.player.z);
    this.ui.updateOrbs();
    this.ui.log('Oh dear, you are dead! You wake up safely back at Lumbridge Gatehouse.', 'combat');
    this._saveState();
  }

  _updateResources(dt) {
    for (const t of this.world.trees) {
      if (t.depleted) {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) {
          t.depleted = false;
          t.canopyGroup.visible = true;
        }
      }
    }
    for (const r of this.world.rocks) {
      if (r.depleted) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.depleted = false;
          r.veinsGroup.visible = true;
          r.boulder.material.color.setHex(r.baseColor);
        }
      }
    }
    for (let i = this.world.groundDrops.length - 1; i >= 0; i--) {
      const d = this.world.groundDrops[i];
      d.ttl -= dt;
      if (d.ttl <= 0) {
        this.world.removeGroundDrop(d);
      }
    }
  }

  _updatePlayerMovement(dt) {
    const p = this.player;
    const dx = p.targetX - p.x;
    const dz = p.targetZ - p.z;
    const dist = Math.hypot(dx, dz);

    let moving = false;
    if (dist > 0.1) {
      moving = true;
      const isRunning = p.running && p.runEnergy > 0;
      const speed = isRunning ? 6.6 : 3.6;
      const step = Math.min(dist, speed * dt);

      let nx = p.x + (dx / dist) * step;
      let nz = p.z + (dz / dist) * step;

      // Soft circle collision resolution against world obstacles
      for (const obs of this.world.obstacles) {
        const ox = nx - obs.x;
        const oz = nz - obs.z;
        const od = Math.hypot(ox, oz);
        const minD = obs.radius + 0.35;
        if (od < minD && od > 0.001) {
          nx = obs.x + (ox / od) * minD;
          nz = obs.z + (oz / od) * minD;
        }
      }

      p.x = nx;
      p.z = nz;
      p.yaw = Math.atan2(dx, dz);
      p.walkPhase += dt * (isRunning ? 14 : 8.5);

      if (isRunning) {
        p.runEnergy = Math.max(0, p.runEnergy - dt * 6.5);
        if (p.runEnergy <= 0) p.running = false;
        this.ui.updateOrbs();
      }
    } else if (p.runEnergy < 100) {
      p.runEnergy = Math.min(100, p.runEnergy + dt * 4.5);
      this.ui.updateOrbs();
    }

    // Check if pending interaction reached
    if (this.pendingAction) {
      const obj = this.pendingAction.target;
      const dToObj = Math.hypot(obj.x - p.x, obj.z - p.z);
      if (dToObj <= obj.interactRange) {
        const act = this.pendingAction;
        this.pendingAction = null;
        p.targetX = p.x;
        p.targetZ = p.z;
        this._arriveAtAction(act);
      }
    }

    if (this.playerSwingTimer > 0) this.playerSwingTimer -= dt;

    this.world.playerRig.root.position.set(p.x, 0, p.z);
    this.world.playerRig.root.rotation.y = p.yaw;
    this.world.animateRig(this.world.playerRig, {
      moving,
      speedRatio: p.running ? 1.25 : 1,
      walkPhase: p.walkPhase,
      actionSwing: this.playerSwingTimer > 0 ? this.playerSwingTimer / 0.45 : 0
    });
  }

  _updateCamera(dt) {
    if (this.keysDown.has('arrowleft') || this.keysDown.has('a')) this.cameraYaw += dt * 1.8;
    if (this.keysDown.has('arrowright') || this.keysDown.has('d')) this.cameraYaw -= dt * 1.8;
    if (this.keysDown.has('arrowup') || this.keysDown.has('w')) {
      this.cameraPitch = Math.min(1.22, this.cameraPitch + dt * 1.1);
    }
    if (this.keysDown.has('arrowdown') || this.keysDown.has('s')) {
      this.cameraPitch = Math.max(0.28, this.cameraPitch - dt * 1.1);
    }

    const p = this.player;
    const horizDist = Math.cos(this.cameraPitch) * this.cameraDist;
    const height = Math.sin(this.cameraPitch) * this.cameraDist + 1.2;

    this.world.camera.position.set(
      p.x + Math.sin(this.cameraYaw) * horizDist,
      height,
      p.z + Math.cos(this.cameraYaw) * horizDist
    );
    this.world.camera.lookAt(p.x, 1.1, p.z);
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    // Passive HP regen out of combat
    const maxHp = levelForXp(this.player.skills.hitpoints);
    if (this.player.hp < maxHp && this.player.inCombatTimer <= 0) {
      this.hpRegenTimer += dt;
      if (this.hpRegenTimer >= 8) {
        this.hpRegenTimer = 0;
        this.player.hp += 1;
        this.ui.updateOrbs();
      }
    }

    this._updatePlayerMovement(dt);
    this._updateSkillTask(dt);
    this._updateCombat(dt);
    this._updateGoblins(dt);
    this._updateResources(dt);
    this._updateCamera(dt);
    this.world.updateVisuals(dt, this.elapsed);

    this.world.renderer.render(this.world.scene, this.world.camera);
    this.ui.updateWorldHpBars();
    this.ui.renderMinimap();
  }
}
