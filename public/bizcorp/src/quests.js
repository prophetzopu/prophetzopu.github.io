import { gameState } from './state.js';
import { audio } from './audio.js';
import { GAME_CONFIG } from './config.js';
import { drawPortrait } from './world/renderer.js';
import { openWorkstationModal } from './minigames.js';
import { openCombatModal } from './combat.js';

export function showDialogueModal({ speaker, title, portrait, text, choices }) {
  const s = gameState.data;
  s.activeModal = 'dialogue';
  gameState.emit();

  const root = document.getElementById('modal-root');
  root.classList.remove('hidden');

  root.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <div>
          <div class="modal-title">${speaker}</div>
          <div class="modal-subtitle">${title || 'BizCorp Employee'}</div>
        </div>
        <button class="btn btn-ghost" id="dlg-close">Close <span class="kbd-hint">[Esc]</span></button>
      </div>

      <div class="dialogue-layout">
        <div class="dialogue-speaker">
          <canvas id="dlg-portrait" width="120" height="120" class="portrait-canvas"></canvas>
          <div class="dialogue-role">${title || ''}</div>
        </div>
        <div>
          <div class="dialogue-bubble">${text}</div>
          <div class="dialogue-choices">
            ${choices.map((c, idx) => `
              <button class="choice-btn dlg-choice" data-idx="${idx}" ${c.disabled ? 'disabled' : ''}>
                <span>${c.label}</span>
                ${c.tag ? `<span class="choice-tag">${c.tag}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  drawPortrait(document.getElementById('dlg-portrait'), portrait || {});

  const close = () => {
    s.activeModal = null;
    root.classList.add('hidden');
    root.innerHTML = '';
    gameState.emit();
  };

  document.getElementById('dlg-close').onclick = () => {
    audio.playSfx('click');
    close();
  };

  root.querySelectorAll('.dlg-choice').forEach((btn) => {
    btn.onclick = () => {
      const c = choices[Number(btn.dataset.idx)];
      audio.playSfx('click');
      close();
      if (c && c.action) c.action();
    };
  });
}

export function setQuest(id, title, desc) {
  const s = gameState.data;
  if (s.activeQuest && s.activeQuest.id && !s.completedQuests.includes(s.activeQuest.id)) {
    s.completedQuests.push(s.activeQuest.id);
  }
  s.activeQuest = { id, title, desc };
  gameState.emit();
}

function formatCooldownNote(key) {
  const when = gameState.formatCooldown(key);
  if (!when) return '';
  return when === 'tomorrow' ? 'try again tomorrow' : `ready in ${when}`;
}

function formatCooldownTag(cd, defaultTag) {
  if (!cd) return defaultTag;
  return cd === 'tomorrow' ? 'Tomorrow' : cd;
}

export function interactWithProp(prop, { notify, onTriggerEndDay, onTriggerEnding }) {
  const s = gameState.data;

  // Laid-off coworker desk!
  if (prop.owner && prop.owner !== 'player') {
    const emp = s.roster.find((r) => r.id === prop.owner);
    if (emp && !emp.alive) {
      const notes = [
        `"Cleared out my mug and 4 years of unpaid overtime. Don't trust the pizza." — ${emp.name}`,
        `"They deactivated my Slack while I was in the bathroom. Take my extra tie!" — ${emp.name}`,
        `"Tell SYNERGY-9000 I said 'circle back on this.' Good luck." — ${emp.name}`
      ];
      const note = notes[emp.name.length % notes.length];
      let bonusText = '';
      if (!s.flags['looted_' + emp.id]) {
        s.flags['looted_' + emp.id] = true;
        gameState.adjustStats({ cash: 8, morale: -5 }, '+$8 Desk Scavenge');
        bonusText = ' You found $8 in loose cafeteria change inside their banker’s box.';
      }
      showDialogueModal({
        speaker: `Abandoned Desk (${emp.name})`,
        title: `Restructured on Day ${emp.laidOffDay || '?'}`,
        portrait: { suit: emp.color, hair: emp.hair, glasses: emp.glasses },
        text: `A soggy cardboard banker's box sits atop the monitor. A sticky note reads: ${note}${bonusText}`,
        choices: [{ label: 'Salute a fallen comrade', tag: 'F' }]
      });
      return;
    }
  }

  switch (prop.action) {
    case 'player_desk': {
      if (!s.flags.claimedDesk) {
        s.flags.claimedDesk = true;
        gameState.adjustStats({ morale: 6 }, 'Desk Claimed!');
        notify('Claimed your Cubicle! Now run a Workstation Shift to earn KPIs.', 'info');
      }
      openWorkstationModal({
        notify,
        onShiftComplete: () => {
          if (s.day === 1 && s.flags.talkedBrendaDay1 && s.flags.didWorkstationDay1 && s.activeQuest.id === 'day1_onboard') {
            setQuest('day1_gary', 'Side Quest: Help Gary & Clock Out', 'Check on Gary in the Cubicles, or head to the Elevator when ready for Day 1 Layoffs!');
          }
        }
      });
      break;
    }

    case 'coworker_desk': {
      const stickyKey = `sticky_${prop.id}`;
      const stickyCd = gameState.formatCooldown(stickyKey);
      showDialogueModal({
        speaker: prop.label,
        title: 'Occupied Workstation',
        portrait: { suit: '#475569' },
        text: 'A lukewarm mug, a passive-aggressive "DO NOT TOUCH MY CHAIR" sign, and 47 unread Slack tabs.',
        choices: [
          {
            label: 'Leave a friendly "Hang in there!" sticky note',
            tag: stickyCd ? 'Left Today' : '+Morale',
            disabled: Boolean(stickyCd),
            action: () => {
              gameState.setCooldown(stickyKey, Infinity);
              gameState.adjustStats({ morale: 4 }, '+4 Morale');
            }
          },
          {
            label: 'Borrow their spare Red Swingline Stapler (if not taken)',
            tag: s.inventory.stapler > 0 ? 'Already Have' : 'Item',
            disabled: s.inventory.stapler > 0,
            action: () => {
              gameState.addItem('stapler', 1);
              notify('Snagged a Red Swingline Stapler! Great for Appliance Combat.', 'info');
            }
          },
          { label: 'Step away quietly' }
        ]
      });
      break;
    }

    case 'coffee_machine': {
      if (gameState.isOnCooldown('prop_coffee_machine')) {
        notify(`The espresso boiler is still building pressure (${formatCooldownNote('prop_coffee_machine')}).`, 'warn');
        break;
      }
      const bw = s.traitId === 'coffee_addict' ? 35 : 24;
      const mor = s.traitId === 'coffee_addict' ? 8 : 3;
      gameState.setCooldown('prop_coffee_machine', 75);
      audio.playSfx('coffee');
      gameState.adjustStats({ bandwidth: bw, morale: mor, comfort: -10, stress: -4 }, `+${bw} Bandwidth!`);
      notify('Poured jet-black Breakroom Roast! Watch your Comfort meter.', 'info');
      break;
    }

    case 'pizza_table': {
      if (s.day < 2) {
        notify('An empty table. Brenda hinted "something huge" is coming tomorrow instead of raises.', 'info');
        return;
      }
      if (!s.flags.checkedPizzaDay2) {
        s.flags.checkedPizzaDay2 = true;
        gameState.unlockTie('pizza_grease');
        gameState.addItem('pizza', 2);
        gameState.adjustStats({ morale: -5, stress: 5 }, '+2 Pizza & Tie!');
        setQuest('day2_guillotine', 'Day 2: Investigate "Project Guillotine"', 'Mina in IT/Copy Room whispered something terrifying about the layoffs. Also check the Xerox 9000!');
        showDialogueModal({
          speaker: 'Mandatory Morale Pizza Table',
          title: 'Day 2 "Compensation" Package',
          portrait: { appliance: 'pizza', suit: '#ea580c', tieColor: '#fde047' },
          text: 'Two lukewarm cheese-and-cardboard pies sit beside a banner reading: "RECORD PROFITS! HERE IS 1.5 SLICES EACH!" You grab 2 Pizza Slices and a grease-stained Pepperoni Tie.',
          choices: [
            { label: '"Humbled & grateful for this crust!"', tag: '+Climber', action: () => { gameState.addPathScore('climber', 1); gameState.adjustStats({ reputation: 5 }); } },
            { label: '"This costs $14. Where are our raises?!"', tag: '+Rebel', action: () => { gameState.addPathScore('rebel', 1); gameState.adjustStats({ morale: 6 }); } }
          ]
        });
      } else {
        if (gameState.isOnCooldown('prop_pizza_table')) {
          notify(`You already scavenged the best leftover crusts for now (${formatCooldownNote('prop_pizza_table')}).`, 'info');
          break;
        }
        gameState.setCooldown('prop_pizza_table', 90);
        gameState.adjustStats({ bandwidth: 12, morale: 4 }, '+12 BW (Cold Crust)');
        notify('Nibbled a leftover crust from the Morale Table.', 'info');
      }
      break;
    }

    case 'office_fridge': {
      const milkCd = gameState.formatCooldown('prop_fridge_milk');
      showDialogueModal({
        speaker: 'Shared Office Fridge',
        title: 'Biohazard Zone',
        portrait: { appliance: 'fridge', suit: '#cbd5e1', tieColor: '#38bdf8' },
        text: s.flags.solvedLunchMystery
          ? 'The fridge is blissfully quiet now that the Lunch Thief has been exposed.'
          : 'Derek’s labeled "DO NOT EAT — TURKEY CLUB" container is empty! Crumbs lead toward the Breakroom Microwave and Chad’s Boardroom.',
        choices: [
          {
            label: 'Investigate the Lunch Theft clues',
            tag: 'Side Quest',
            disabled: s.flags.solvedLunchMystery,
            action: () => {
              s.flags.lunchSuspectsAsked = Math.max(s.flags.lunchSuspectsAsked, 1);
              notify('Clue #1: Spicy mayo smudges lead to Chad or Shady Greg. Confront Chad!', 'info');
            }
          },
          {
            label: 'Drink questionable unlabeled oat milk',
            tag: formatCooldownTag(milkCd, 'Risk'),
            disabled: Boolean(milkCd),
            action: () => {
              gameState.setCooldown('prop_fridge_milk', 120);
              gameState.adjustStats({ bandwidth: 15, comfort: -15 }, 'Risky Sip!');
            }
          },
          { label: 'Close the fridge door' }
        ]
      });
      break;
    }

    case 'microwave': {
      showDialogueModal({
        speaker: 'Breakroom Microwave',
        title: 'Smells Like Q3 Desperation',
        portrait: { appliance: 'microwave', suit: '#334155', tieColor: '#f59e0b' },
        text: 'Someone left a Tupperware container of "Mystery Tilapia" inside with 0:01 left on the timer.',
        choices: [
          {
            label: 'Microwave the Fish for 2 Minutes (Chaos!)',
            tag: 'Achievement',
            disabled: s.flags.microwavedFish,
            action: () => {
              s.flags.microwavedFish = true;
              audio.playSfx('alarm');
              gameState.unlockAchievement('microwave_menace');
              gameState.addPathScore('chaos', 2);
              gameState.adjustStats({ stress: -10, reputation: -8, morale: 10 }, '🐟 FISH NUKE!');
              notify('The entire floor smells like low tide! Achievement unlocked: Crime Against Breakroom!', 'achievement');
            }
          },
          { label: 'Step back slowly' }
        ]
      });
      break;
    }

    case 'vending_machine': {
      if (s.flags.defeatedVending) {
        if (gameState.isOnCooldown('prop_vending_snack')) {
          notify(`Snack-Tron 3000 is cooling its coils (${formatCooldownNote('prop_vending_snack')}).`, 'info');
          return;
        }
        if (s.cash >= 5) {
          gameState.setCooldown('prop_vending_snack', 60);
          gameState.adjustStats({ cash: -5, bandwidth: 25, morale: 8 }, '+25 BW Snack!');
          audio.playSfx('ding');
          notify('Snack-Tron 3000 obediently drops chips for $5.', 'info');
        } else {
          notify('You need $5 for snacks.', 'warn');
        }
        return;
      }
      showDialogueModal({
        speaker: 'SNACK-TRON 3000',
        title: 'Passive-Aggressive Vending Unit',
        portrait: { appliance: 'vending', suit: '#2563eb', tieColor: '#fbbf24' },
        text: 'A bag of Nacho Synergy Chips is dangling by one corner of Spiral B4. Behind it glints a dropped **Executive Keycard**!',
        choices: [
          {
            label: 'FIGHT THE VENDING MACHINE!',
            tag: 'Boss Combat',
            action: () => openCombatModal('vending', {
              notify,
              onVictory: () => {
                s.flags.defeatedVending = true;
                notify('Liberated the chips AND the Executive Keycard for the C-Suite!', 'achievement');
              }
            })
          },
          { label: 'Walk away hungry' }
        ]
      });
      break;
    }

    case 'water_cooler': {
      if (gameState.isOnCooldown('prop_water_cooler')) {
        notify(`Nobody is lingering at the water cooler right now (${formatCooldownNote('prop_water_cooler')}).`, 'info');
        break;
      }
      gameState.setCooldown('prop_water_cooler', 90);
      audio.playSfx('bubble');
      const gossip = [
        'Rumor: Karen is feeding employee Slack emojis into SYNERGY-9000.',
        'Rumor: Shady Greg sells contraband Foam Dart Blasters in the east hallway.',
        'Rumor: Chad’s "6 AM grindset" post was photographed at 4 PM in a hotel lobby.',
        'Rumor: The Executive Restroom toilet has a personal vendetta against associates.'
      ];
      const g = gossip[Math.floor(Math.random() * gossip.length)];
      gameState.adjustStats({ morale: 8, stress: -8 }, '+8 Morale');
      notify(`Water Cooler Gossip: ${g}`, 'info');
      break;
    }

    case 'xerox_9000': {
      if (s.flags.defeatedXerox) {
        const tpsCd = gameState.formatCooldown('prop_xerox_tps');
        showDialogueModal({
          speaker: 'Tamed Xerox 9000',
          title: 'Submissive Copier',
          portrait: { appliance: 'xerox', suit: '#e2e8f0', tieColor: '#22c55e' },
          text: 'The Xerox purrs respectfully under your gaze.',
          choices: [
            {
              label: 'Photocopy your butt and leave it in the tray',
              tag: '+Chaos',
              disabled: s.flags.buttScannedXerox,
              action: () => {
                s.flags.buttScannedXerox = true;
                audio.playSfx('stamp');
                gameState.addPathScore('chaos', 2);
                gameState.adjustStats({ morale: 15, stress: -15, reputation: -5 }, '🍑 LEGENDARY SCAN');
                notify('A crisp monochrome masterpiece slides into the output tray!', 'info');
              }
            },
            {
              label: 'Print a real TPS report (+10 KPI)',
              tag: formatCooldownTag(tpsCd, '+10 KPI'),
              disabled: Boolean(tpsCd),
              action: () => {
                gameState.setCooldown('prop_xerox_tps', 180);
                gameState.adjustStats({ kpi: 10 }, '+10 KPI');
              }
            },
            { label: 'Leave it be' }
          ]
        });
        return;
      }
      showDialogueModal({
        speaker: 'XEROX 9000',
        title: 'ERROR: PC LOAD LETTER',
        portrait: { appliance: 'xerox', suit: '#e2e8f0', tieColor: '#ef4444' },
        text: 'The copier rattles violently, spitting red toner sparks across the IT carpet. It refuses to print your TPS reports!',
        choices: [
          {
            label: '⚔️ BATTLE THE XEROX 9000!',
            tag: 'Appliance Combat',
            action: () => openCombatModal('xerox', {
              notify,
              onVictory: () => {
                s.flags.defeatedXerox = true;
                notify('Xerox 9000 tamed! Obtained PC Load Magenta Tie & Swingline Stapler!', 'achievement');
              }
            })
          },
          { label: 'Back away slowly' }
        ]
      });
      break;
    }

    case 'flush_toilet': {
      if (s.flags.defeatedToilet) {
        if (gameState.isOnCooldown('prop_flush_toilet')) {
          notify(`The executive tank is still refilling (${formatCooldownNote('prop_flush_toilet')}).`, 'info');
          return;
        }
        gameState.setCooldown('prop_flush_toilet', 90);
        audio.playSfx('flush');
        gameState.adjustStats({ comfort: 45, stress: -15 }, '+45 Comfort!');
        notify('Sweet executive plumbing relief! +45 Comfort, -15 Stress.', 'info');
        return;
      }
      showDialogueModal({
        speaker: 'FLUSH-O-MATIC STALL #1',
        title: 'Rumbling Plumbing Boss',
        portrait: { appliance: 'toilet', suit: '#f8fafc', tieColor: '#06b6d4' },
        text: 'The industrial flush valve screeches like a banshee and threatens to flood your loafers!',
        choices: [
          {
            label: '⚔️ FIGHT THE CLOGGED TOILET!',
            tag: 'Boss Combat',
            action: () => openCombatModal('toilet', {
              notify,
              onVictory: () => {
                s.flags.defeatedToilet = true;
                gameState.adjustStats({ comfort: 50 }, '+50 Comfort!');
              }
            })
          },
          { label: 'Hold it for now' }
        ]
      });
      break;
    }

    case 'paper_towel': {
      if (s.flags.defeatedDispenser) {
        if (gameState.isOnCooldown('prop_paper_towel')) {
          notify(`WaveMaster refuses to wave back right now (${formatCooldownNote('prop_paper_towel')}).`, 'info');
          return;
        }
        gameState.setCooldown('prop_paper_towel', 90);
        gameState.adjustStats({ comfort: 15, morale: 5 }, 'Crisp Dry Hands!');
        notify('WaveMaster drops a polite sheet on the first wave.', 'info');
        return;
      }
      showDialogueModal({
        speaker: 'WAVEMASTER DISPENSER',
        title: 'Motion-Sensor Menace',
        portrait: { appliance: 'dispenser', suit: '#cbd5e1', tieColor: '#f59e0b' },
        text: 'You wave your wet hands 14 times. Nothing happens. A mocking red LED blinks back at you.',
        choices: [
          {
            label: '⚔️ SHOW THIS DISPENSER WHO IS BOSS!',
            tag: 'Boss Combat',
            action: () => openCombatModal('dispenser', {
              notify,
              onVictory: () => {
                s.flags.defeatedDispenser = true;
              }
            })
          },
          { label: 'Wipe hands on your slacks' }
        ]
      });
      break;
    }

    case 'stall_graffiti': {
      if (gameState.isOnCooldown('prop_stall_graffiti')) {
        notify('You already doomscrolled in Stall #2 today. Back to the grind!', 'info');
        break;
      }
      gameState.setCooldown('prop_stall_graffiti', Infinity);
      gameState.adjustStats({ comfort: 30, stress: -10 }, '+30 Comfort');
      notify('Stall Graffiti: "Boss makes a dollar, I make a dime, that’s why I doomscroll on company time."', 'info');
      break;
    }

    case 'restroom_sink': {
      if (gameState.isOnCooldown('prop_restroom_sink')) {
        notify(`Your face is already thoroughly splashed (${formatCooldownNote('prop_restroom_sink')}).`, 'info');
        break;
      }
      gameState.setCooldown('prop_restroom_sink', 120);
      gameState.adjustStats({ stress: -10, morale: 6 }, 'Pep Talk!');
      notify('You splash cold water on your face and whisper: "I am not my LinkedIn headline."', 'info');
      break;
    }

    case 'supply_cabinet': {
      if (!s.flags.lootedCabinet) {
        s.flags.lootedCabinet = true;
        gameState.addItem('duct_tape', 1);
        gameState.addItem('headphones', 1);
        gameState.unlockTie('crimson_power');
        audio.playSfx('ding');
        notify('Raided the Supply Cabinet! Found Duct Tape, Noise-Cancelling Cans, & Hostile Takeover Red Tie!', 'achievement');
      } else {
        notify('Just empty binder clips and a motivational calendar from 2019.', 'info');
      }
      break;
    }

    case 'greg_shop': {
      interactWithNPC({ id: 'greg', name: 'Shady Greg', title: 'Facilities Liaison' }, { notify });
      break;
    }

    case 'synergy_mainframe': {
      if (s.flags.defeatedSynergy) {
        notify('SYNERGY-9000 hums harmlessly, now running Minesweeper.', 'info');
        return;
      }
      if (s.day < 4 && !s.inventory.exec_keycard) {
        showDialogueModal({
          speaker: 'SYNERGY-9000 MAINFRAME',
          title: 'Biometric Lock Active',
          portrait: { appliance: 'mainframe', suit: '#111827', tieColor: '#ef4444' },
          text: 'ACCESS DENIED. Requires an Executive Keycard (rumored to be stuck behind snacks in the Breakroom Vending Machine) or C-Suite authorization.',
          choices: [{ label: 'I will be back.' }]
        });
        return;
      }
      showDialogueModal({
        speaker: 'SYNERGY-9000 MAINFRAME',
        title: 'Project Guillotine Core',
        portrait: { appliance: 'mainframe', suit: '#111827', tieColor: '#ef4444' },
        text: 'The pulsing crimson AI mainframe displays a real-time spreadsheet ranking every surviving human by "Expendability."',
        choices: [
          {
            label: '⚔️ SMASH & HACK SYNERGY-9000! (Rebel/Chaos Climax)',
            tag: 'FINAL BOSS',
            action: () => openCombatModal('synergy9000', {
              notify,
              onVictory: () => {
                s.flags.defeatedSynergy = true;
                s.flags.day4ClimaxDone = true;
                gameState.addPathScore('rebel', 2);
                setQuest('day5_allhands', 'Day 5: The Final All-Hands!', 'You have the Project Guillotine USB! Survive the Final All-Hands at the Elevator/Boardroom!');
                notify('SYNERGY-9000 CRASHED! You hold the Project Guillotine USB!', 'achievement');
              }
            })
          },
          {
            label: 'Upload your own KPIs to become Karen’s Co-Pilot (Climber)',
            tag: '+Climber',
            action: () => {
              s.flags.day4ClimaxDone = true;
              gameState.addPathScore('climber', 3);
              gameState.adjustStats({ reputation: 25, morale: -10, kpi: 35 }, '+25 Rep (Cold Blooded)');
              setQuest('day5_allhands', 'Day 5: Claim the C-Suite Throne!', 'Karen invited you to tomorrow’s Final All-Hands!');
              notify('SYNERGY-9000 promoted you to Executive Optimizer!', 'warn');
            }
          },
          { label: 'Step away for now' }
        ]
      });
      break;
    }

    case 'elevator': {
      showDialogueModal({
        speaker: 'Lobby Elevator',
        title: `End of Shift — Day ${s.day} of ${GAME_CONFIG.MAX_DAYS}`,
        portrait: { appliance: 'elevator', suit: '#475569', tieColor: '#fbbf24' },
        text: `Daily KPIs: ${s.kpiToday} / ${s.kpiGoal}. Ready to clock out and face tonight's Layoff Roulette?`,
        choices: [
          {
            label: '🚪 Clock Out & Run Daily Review / Layoff Roulette',
            tag: 'Advance Day',
            action: () => {
              if (s.day >= GAME_CONFIG.MAX_DAYS && onTriggerEnding) {
                onTriggerEnding();
              } else if (onTriggerEndDay) {
                onTriggerEndDay();
              }
            }
          },
          { label: 'Stay in the office a bit longer' }
        ]
      });
      break;
    }

    case 'whiteboard':
    case 'conf_table': {
      if (s.day === 3 && !s.flags.allHandsDay3Done) {
        s.flags.allHandsDay3Done = true;
        gameState.adjustStats({ morale: -8, stress: 10, reputation: 8 }, 'Attended All-Hands');
        notify('You sat through an All-Hands where Chad explained why yachts prove "we are all in the same boat."', 'warn');
      } else {
        notify('Whiteboard scrawl: "Q4 NORTH STAR = MORE WITH LESS (ZERO BUDGET)."', 'info');
      }
      break;
    }

    case 'poster_family':
      notify('Poster: "WE ARE A FAMILY" — tiny fine print: "At-will employment, void where inconvenient."', 'info');
      break;

    case 'poster_rto':
      notify('Poster: "SYNERGY HAPPENS IN PERSON!" (Next to an empty desk whose occupant is on Zoom).', 'info');
      break;

    case 'inspect_plant': {
      const plantKey = `plant_${prop.id}`;
      if (gameState.isOnCooldown(plantKey)) {
        notify(`${prop.label} needs quiet time to photosynthesize (${formatCooldownNote(plantKey)}).`, 'info');
        break;
      }
      gameState.setCooldown(plantKey, 120);
      gameState.adjustStats({ morale: 3 }, prop.id === 'plant_conf' ? '+3 Morale (Ficus)' : '+3 Morale (Fern)');
      notify(
        prop.id === 'plant_conf'
          ? 'You dusted off the Plastic Ficus and praised its fake sheen. Still more lifelike than Chad.'
          : 'You whispered encouragement to the office fern. It looks healthier than Derek.',
        'info'
      );
      break;
    }

    case 'ceo_trophy':
      notify('"2026 HUMAN CAPITAL EFFICIENCY AWARD — Saved $4M by eliminating Breakroom Bagels."', 'info');
      break;

    default:
      notify(`Inspected ${prop.label}.`, 'info');
  }
}

export function interactWithNPC(npc, { notify }) {
  const s = gameState.data;
  const emp = s.roster.find((r) => r.id === npc.id) || npc;
  const portrait = { suit: emp.color, hair: emp.hair, glasses: emp.glasses, tieColor: '#dc2626' };

  if (emp.id === 'brenda') {
    if (s.day === 1 && !s.flags.talkedBrendaDay1) {
      s.flags.talkedBrendaDay1 = true;
      showDialogueModal({
        speaker: 'Brenda',
        title: 'VP of People Operations',
        portrait,
        text: '"Welcome to the BizCorp family! We’re thrilled you survived onboarding. Your cubicle is up in the NW Cubicle Farm — go claim your desk and knock out a Workstation shift before the first Layoff Roulette!"',
        choices: [
          {
            label: '"Thrilled & humbled to align my deliverables, Brenda!"',
            tag: '+Climber',
            action: () => {
              gameState.addPathScore('climber', 1);
              gameState.adjustStats({ reputation: 10, kpi: 10 }, '+10 Rep!');
            }
          },
          {
            label: '"Wait... Layoff Roulette on Day 1?!"',
            tag: '+Rebel',
            action: () => {
              gameState.addPathScore('rebel', 1);
              gameState.adjustStats({ morale: 5 }, '+5 Morale');
            }
          }
        ]
      });
      return;
    }

    const brendaCd = gameState.formatCooldown('npc_brenda');
    showDialogueModal({
      speaker: 'Brenda',
      title: 'VP of People Operations',
      portrait,
      text: s.day >= 3
        ? '"Remember: those empty desks aren’t layoffs, they are proactive career graduations! Smile for the cameras!"'
        : '"Have you completed your daily KPIs yet? Remember, family members don’t ask about overtime pay."',
      choices: [
        {
          label: '"Everything is totally fine and synergistic!"',
          tag: formatCooldownTag(brendaCd, '+5 Rep'),
          disabled: Boolean(brendaCd),
          action: () => {
            gameState.setCooldown('npc_brenda', 150);
            gameState.adjustStats({ reputation: 5, stress: 5 }, '+5 Rep');
          }
        },
        {
          label: '"Could we get actual raises instead of pizza?"',
          tag: formatCooldownTag(brendaCd, '+Rebel'),
          disabled: Boolean(brendaCd),
          action: () => {
            gameState.setCooldown('npc_brenda', 150);
            gameState.addPathScore('rebel', 1);
            gameState.adjustStats({ reputation: -6, morale: 10 }, '+10 Morale');
          }
        },
        { label: 'Excuse yourself politely' }
      ]
    });
    return;
  }

  if (emp.id === 'gary') {
    if (!s.flags.helpedGaryPdf) {
      showDialogueModal({
        speaker: 'Gary',
        title: 'Veteran Accountant',
        portrait,
        text: '"Oh thank goodness, a young person! I’ve been clicking ‘Save As’ for 45 minutes and the PDF still won’t go inside the email! Also, did you hear? HR gave me a binder labeled PROJECT GUILLOTINE by mistake..."',
        choices: [
          {
            label: 'Click "Attach File" for Gary & inspect the binder',
            tag: 'Side Quest!',
            action: () => {
              s.flags.helpedGaryPdf = true;
              gameState.adjustStats({ kpi: 15, morale: 12, reputation: 6, cash: 10 }, '+15 KPI, +$10!');
              notify('Helped Gary attach the PDF! He slipped you $10 and whispered that Mina knows more about Project Guillotine.', 'info');
            }
          },
          {
            label: '"Have you tried turning the PDF off and on again?"',
            tag: s.flags.garyChaosQuip ? 'Already Said' : '+Chaos',
            disabled: Boolean(s.flags.garyChaosQuip),
            action: () => {
              s.flags.garyChaosQuip = true;
              gameState.addPathScore('chaos', 1);
            }
          }
        ]
      });
    } else {
      showDialogueModal({
        speaker: 'Gary',
        title: 'Veteran Accountant',
        portrait,
        text: '"You’re a lifesaver! Back in 1998 we had an actual pension and a printer that didn’t hiss at people."',
        choices: [{ label: '"Hang in there, Gary."' }]
      });
    }
    return;
  }

  if (emp.id === 'chad') {
    const lunchPrompt = !s.flags.solvedLunchMystery && s.flags.lunchSuspectsAsked >= 1;
    const chadCd = gameState.formatCooldown('npc_chad_photobomb');
    showDialogueModal({
      speaker: 'Chad',
      title: 'Director of Synergy',
      portrait,
      text: s.day === 3 && !s.flags.day3BranchDone
        ? '"Yo tiger! Big layoff wave tonight, which means HUGE LinkedIn engagement! Stand behind me looking solemn while I film a tearful selfie about how hard it is on ME to fire people!"'
        : '"Bro, my calendar is literally Tetris on Expert mode. Visibility is 90% of survival!"',
      choices: [
        ...(lunchPrompt ? [{
          label: 'Confront Chad about Derek’s stolen Turkey Club!',
          tag: 'Solve Mystery',
          action: () => {
            s.flags.solvedLunchMystery = true;
            gameState.adjustStats({ morale: 15, kpi: 15, cash: 15 }, 'Mystery Solved!');
            notify('Busted! Chad admitted eating Derek’s sandwich "for the protein macro." +15 Morale & $15!', 'info');
          }
        }] : []),
        ...(s.day === 3 && !s.flags.day3BranchDone ? [{
          label: 'Pose in Chad’s LinkedIn Lunatic Selfie (+Climber Path)',
          tag: 'PATH: CLIMBER',
          action: () => {
            s.flags.day3BranchDone = true;
            s.chosenPath = 'climber';
            gameState.addPathScore('climber', 3);
            gameState.adjustStats({ reputation: 20, morale: -10, kpi: 25 }, '+20 Rep!');
            setQuest('day4_csuite', 'Day 4: Climb into the C-Suite', 'Chad vouched for you! Grab the Executive Keycard or meet Karen in the C-Suite!');
            notify('Chad’s post got 4,000 cringe likes. You’re officially on the Climber path!', 'warn');
          }
        }] : []),
        {
          label: 'Photobomb him holding a "LAYOFFS ARE COOL" sign',
          tag: formatCooldownTag(chadCd, '+Chaos'),
          disabled: Boolean(chadCd),
          action: () => {
            gameState.setCooldown('npc_chad_photobomb', 180);
            gameState.addPathScore('chaos', 2);
            gameState.adjustStats({ morale: 14, reputation: -8 }, '+14 Morale!');
          }
        },
        { label: '"Catch you on the next sync, Chad."' }
      ]
    });
    return;
  }

  if (emp.id === 'mina') {
    showDialogueModal({
      speaker: 'Mina',
      title: 'IT Systems Admin',
      portrait,
      text: s.day >= 2
        ? '"Keep your voice down. I found Project Guillotine on the server racks—Karen hooked an AI mainframe called SYNERGY-9000 into HR to fire half the building by Friday. If we get the Executive Keycard from the Breakroom Vending Machine, we can take it down!"'
        : '"Hey! If the Xerox 9000 starts screaming PC LOAD LETTER again, hit it with Percussive Maintenance—don’t call me."',
      choices: [
        ...(s.day >= 2 && !s.flags.day3BranchDone ? [{
          label: 'Pledge to help Mina leak Project Guillotine (+Rebel Path)',
          tag: 'PATH: REBEL',
          action: () => {
            s.flags.day3BranchDone = true;
            s.chosenPath = 'rebel';
            gameState.addPathScore('rebel', 3);
            gameState.adjustStats({ morale: 15, kpi: 15 }, 'Rebel Path!');
            setQuest('day4_csuite', 'Day 4: Breach SYNERGY-9000!', 'Defeat Snack-Tron 3000 in the Breakroom for the Executive Keycard, then crash SYNERGY-9000 in the C-Suite!');
            notify('Rebel Pact forged with Mina! Liberation starts tomorrow.', 'info');
          }
        }] : []),
        { label: '"Thanks for the heads-up, Mina!"' }
      ]
    });
    return;
  }

  if (emp.id === 'derek') {
    showDialogueModal({
      speaker: 'Derek',
      title: 'Exhausted Cubicle Neighbor',
      portrait,
      text: s.day >= 3
        ? '"Half our aisle is just cardboard boxes now... If you have Donuts or an exit strategy, now is the time."'
        : '"Someone stole my Turkey Club out of the breakroom fridge again. My morale is held together by spite and lukewarm coffee."',
      choices: [
        {
          label: 'Share a Coffee / Pep Talk (-1 Coffee -> +15 Morale)',
          tag: 'Solidarity',
          disabled: s.inventory.coffee <= 0,
          action: () => {
            s.inventory.coffee--;
            gameState.addPathScore('rebel', 1);
            gameState.adjustStats({ morale: 15, stress: -10 }, '+15 Morale!');
          }
        },
        { label: '"Stay strong, Derek."' }
      ]
    });
    return;
  }

  if (emp.id === 'karen') {
    const karenCd = gameState.formatCooldown('npc_karen');
    showDialogueModal({
      speaker: 'Karen',
      title: 'Chief People Officer',
      portrait,
      text: '"Look at you wandering into the C-Suite. SYNERGY-9000 tells me your metrics are either promising... or tragically expendable."',
      choices: [
        {
          label: '"I am 120% committed to shareholder velocity, Karen."',
          tag: formatCooldownTag(karenCd, '+Climber'),
          disabled: Boolean(karenCd),
          action: () => {
            gameState.setCooldown('npc_karen', 180);
            gameState.addPathScore('climber', 1);
            gameState.adjustStats({ reputation: 8 }, '+8 Rep');
          }
        },
        {
          label: '"People aren’t rows in a spreadsheet, Karen."',
          tag: formatCooldownTag(karenCd, '+Rebel'),
          disabled: Boolean(karenCd),
          action: () => {
            gameState.setCooldown('npc_karen', 180);
            gameState.addPathScore('rebel', 1);
            gameState.adjustStats({ reputation: -8, morale: 10 }, '+10 Morale');
          }
        },
        { label: 'Back out of the C-Suite' }
      ]
    });
    return;
  }

  if (emp.id === 'greg') {
    showDialogueModal({
      speaker: 'Shady Greg',
      title: 'Facilities & Contraband Dealer',
      portrait,
      text: `"Psst... keep moving like you're holding a clipboard. You got $${s.cash}. What do you need to survive BizCorp?"`,
      choices: [
        {
          label: '🍩 Buy Box of Donuts ($12) — Lure coworkers yelling "OOH DONUTS!"',
          tag: '$12',
          disabled: s.cash < 12,
          action: () => {
            gameState.adjustStats({ cash: -12 });
            gameState.addItem('donuts', 1);
            audio.playSfx('ding');
            notify('Bought Box of Donuts! Open Briefcase [🎒] to deploy them!', 'info');
          }
        },
        {
          label: '🔫 Buy Foam Dart Blaster ($20) — Heavy Combat Weapon',
          tag: s.inventory.nerf_blaster > 0 ? 'Owned' : '$20',
          disabled: s.cash < 20 || s.inventory.nerf_blaster > 0,
          action: () => {
            gameState.adjustStats({ cash: -20 });
            gameState.addItem('nerf_blaster', 1);
            audio.playSfx('ding');
            notify('Bought Foam Dart Blaster! Unstoppable in Appliance Combat!', 'info');
          }
        },
        {
          label: '👔 Buy Reply-All Prism Tie ($18) — Unlocks rare collectible tie',
          tag: '$18',
          disabled: s.cash < 18 || s.unlockedTies.includes('rainbow_chaos'),
          action: () => {
            gameState.adjustStats({ cash: -18 });
            gameState.unlockTie('rainbow_chaos');
            s.equippedTie = 'rainbow_chaos';
            audio.playSfx('fanfare');
            notify('Equipped Reply-All Prism Tie! Check your sprite!', 'achievement');
          }
        },
        { label: 'Keep walking' }
      ]
    });
    return;
  }

  // Ambient coworkers
  const ambientQuips = [
    `"Have you heard? Anyone who loses Layoff Roulette gets 'graduated to external opportunities.'"`,
    `"I’ve been on a 90-minute 'Quick Sync' that could have been a 3-word Slack message."`,
    `"If my green Slack dot turns gray for ten seconds, Brenda appears behind me like a horror villain."`,
    `"I commuted an hour in gridlock just to sit on video calls in a louder room."`
  ];
  const quipKey = `npc_quip_${emp.id}`;
  const quipCd = gameState.formatCooldown(quipKey);
  showDialogueModal({
    speaker: emp.name,
    title: `${emp.title} (${emp.dept})`,
    portrait,
    text: ambientQuips[Math.floor(Math.random() * ambientQuips.length)],
    choices: [
      {
        label: '"Let’s circle back never!"',
        tag: quipCd ? 'Chatted Today' : '+4 Morale',
        disabled: Boolean(quipCd),
        action: () => {
          gameState.setCooldown(quipKey, Infinity);
          gameState.adjustStats({ morale: 4 }, '+4 Morale');
        }
      },
      { label: 'Nod sympathetically' }
    ]
  });
}

export function triggerRandomCorporateEvent(notify) {
  const s = gameState.data;
  if (s.flags.randomEventDay === s.day) return;
  s.flags.randomEventDay = s.day;

  const events = [
    {
      title: '📧 REPLY-ALL APOCALYPSE!',
      text: 'Someone accidentally emailed ALL 4,000 employees asking "Am I on the layoff list?" Now 200 people are replying ALL shouting "REMOVE ME FROM THIS THREAD!"',
      choices: [
        { label: 'Reply-All with a chaotic meme GIF', tag: '+Chaos', action: () => { gameState.addPathScore('chaos', 1); gameState.adjustStats({ morale: 12, reputation: -6 }); } },
        { label: 'Silently mute the thread and keep grinding', tag: '+10 KPI', action: () => gameState.adjustStats({ kpi: 10, stress: 6 }) }
      ]
    },
    {
      title: '💬 SLACK PING: "Can we chat?"',
      text: 'Brenda just sent a message with NO context: "Hey, got 5 minutes to hop on a quick call?" Your heart rate hits 170 BPM.',
      choices: [
        { label: 'Deep breath & reply enthusiastically', tag: '+8 Rep', action: () => gameState.adjustStats({ reputation: 8, stress: 10 }) },
        { label: 'Set status to "In a Deep Dive" and flee to Breakroom', tag: '+Chaos', action: () => { gameState.addPathScore('chaos', 1); gameState.adjustStats({ stress: -5 }); } }
      ]
    },
    {
      title: '📝 SURPRISE 360 FEEDBACK!',
      text: 'Anonymous peer review arrived: "Great synergy, though they sometimes look sad during mandatory 7 AM fun."',
      choices: [
        { label: 'Promise to smile 30% wider', tag: '+5 Rep', action: () => gameState.adjustStats({ reputation: 5, morale: -5 }) },
        { label: 'Rate the 360 system 1 star', tag: '+Rebel', action: () => { gameState.addPathScore('rebel', 1); gameState.adjustStats({ morale: 8 }); } }
      ]
    }
  ];

  const ev = events[Math.floor(Math.random() * events.length)];
  audio.playSfx('alarm');
  showDialogueModal({
    speaker: ev.title,
    title: 'Urgent Corporate Disruption',
    portrait: { suit: '#dc2626', tieColor: '#fbbf24' },
    text: ev.text,
    choices: ev.choices.map((c) => ({
      ...c,
      action: () => {
        c.action();
        notify('Corporate Crisis handled.', 'info');
      }
    }))
  });
}
