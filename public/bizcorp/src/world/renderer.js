import { GAME_CONFIG } from '../config.js';
import { TILE_GRID, ZONES, PROPS, SECURITY_CAMERAS, getZoneAtPixel } from './mapData.js';

const T = GAME_CONFIG.TILE_SIZE;
const COLS = GAME_CONFIG.MAP_COLS;
const ROWS = GAME_CONFIG.MAP_ROWS;

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camX = 0;
    this.camY = 0;
    const isCompact = window.innerWidth < 768;
    this.zoom = isCompact ? 1.2 : 1.65;
    this.targetZoom = this.zoom;
    this.time = 0;
  }

  adjustZoom(delta) {
    this.targetZoom = Math.max(0.85, Math.min(2.35, this.targetZoom + delta));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  screenToWorld(sx, sy) {
    return { x: sx / this.zoom + this.camX, y: sy / this.zoom + this.camY };
  }

  render(dt, state, npcManager, highlightTarget) {
    this.time += dt;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);
    const { w, h } = this.resize();
    const ctx = this.ctx;

    const worldW = COLS * T;
    const worldH = ROWS * T;
    const viewW = w / this.zoom;
    const viewH = h / this.zoom;
    const lookAheadX = (state.player.facingX || 0) * 26;
    const lookAheadY = (state.player.facingY || 0) * 18;
    const targetCamX = Math.max(0, Math.min(Math.max(0, worldW - viewW), state.player.x + lookAheadX - viewW / 2));
    const targetCamY = Math.max(0, Math.min(Math.max(0, worldH - viewH), state.player.y + lookAheadY - viewH / 2));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);

    ctx.fillStyle = '#0f141e';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    this._drawFloors(ctx, state);
    this._drawZoneLabels(ctx);
    this._drawCameras(ctx);

    // Collect Y-sorted renderables (props + walls + actors + player)
    const renderList = [];

    // Walls (row-by-row chunks for clean 2.5D depth & Stardew occlusion)
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (TILE_GRID[y][x] === 1) {
          renderList.push({
            sortY: (y + 1) * T,
            draw: () => this._drawWallTile(ctx, x, y, state.player)
          });
        }
      }
    }

    // Props
    for (const prop of PROPS) {
      const sortY = (prop.y + prop.h) * T;
      renderList.push({
        sortY,
        draw: () => this._drawProp(ctx, prop, state, highlightTarget && highlightTarget.id === prop.id)
      });
    }

    // Donut drop item on floor
    if (state.donutDrop) {
      renderList.push({
        sortY: state.donutDrop.y,
        draw: () => this._drawDonutBox(ctx, state.donutDrop.x, state.donutDrop.y)
      });
    }

    // NPCs
    npcManager.actors.forEach((actor) => {
      const isHighlighted = highlightTarget && highlightTarget.id === actor.id;
      renderList.push({
        sortY: actor.y + 12,
        draw: () => this._drawCharacter(ctx, actor.x, actor.y, {
          suit: actor.color,
          hair: actor.hair,
          glasses: actor.glasses,
          tieColor: '#1e293b',
          tieStripe: '#94a3b8',
          walkPhase: actor.walkPhase,
          name: actor.name,
          title: actor.title,
          highlight: isHighlighted
        })
      });
    });

    // Player
    const eqTie = GAME_CONFIG.TIES.find((t) => t.id === state.equippedTie) || GAME_CONFIG.TIES[0];
    renderList.push({
      sortY: state.player.y + 12,
      draw: () => this._drawCharacter(ctx, state.player.x, state.player.y, {
        suit: state.player.suit,
        hair: state.player.hair,
        skin: state.player.skin,
        tieColor: eqTie.color,
        tieStripe: eqTie.stripe,
        walkPhase: state.player.walkPhase,
        facingX: state.player.facingX,
        facingY: state.player.facingY,
        stress: state.stats.stress,
        bandwidth: state.stats.bandwidth,
        name: 'YOU',
        isPlayer: true
      })
    });

    renderList.sort((a, b) => a.sortY - b.sortY);
    for (const item of renderList) {
      item.draw();
    }

    // Atmosphere lighting (gets dimmer & eerie on Days 3-5!)
    this._drawLighting(ctx, state, worldW, worldH);

    // Speech Bubbles & Floating Stat Texts (always crisp above lighting)
    npcManager.actors.forEach((actor) => {
      if (actor.speech) {
        this._drawSpeechBubble(ctx, actor.x, actor.y - 38, actor.speech.text, actor.speech.timer);
      }
    });

    if (highlightTarget) {
      this._drawInteractPrompt(ctx, highlightTarget);
    }

    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.font = 'bold 14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    // Minimap in bottom-right above HUD bar
    this._drawMinimap(ctx, w, h, state, npcManager);
  }

  _drawFloors(ctx, state) {
    for (const z of ZONES) {
      for (let y = z.y1; y <= z.y2; y++) {
        for (let x = z.x1; x <= z.x2; x++) {
          if (TILE_GRID[y][x] === 1) continue;
          ctx.fillStyle = (x + y) % 2 === 0 ? z.floor : z.floorAlt;
          ctx.fillRect(x * T, y * T, T, T);

          // Subtle tile seam
          ctx.strokeStyle = 'rgba(255,255,255,0.03)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x * T, y * T, T, T);
        }
      }
    }

    // C-Suite executive rug
    ctx.fillStyle = '#581c2e';
    ctx.fillRect(34 * T, 3.5 * T, 7 * T, 4.5 * T);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(34.2 * T, 3.7 * T, 6.6 * T, 4.1 * T);

    // Day 5 warning tape in lobby
    if (state.day >= 4) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(1 * T, 11 * T, 46 * T, 7 * T);
    }
  }

  _drawZoneLabels(ctx) {
    ctx.save();
    ctx.font = '800 11px Segoe UI, sans-serif';
    ctx.letterSpacing = '1px';
    ctx.textAlign = 'center';
    for (const z of ZONES) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      const cx = ((z.x1 + z.x2 + 1) / 2) * T;
      const cy = z.id === 'lobby' ? (z.y1 + 1.1) * T : ((z.y1 + z.y2 + 1) / 2) * T;
      ctx.fillText(z.name, cx, cy);
    }
    ctx.restore();
  }

  _drawWallTile(ctx, gx, gy, player) {
    const px = gx * T;
    const py = gy * T;
    const ptx = player.x / T;
    const pty = player.y / T;
    // Stardew-style foreground fade if player stands directly behind a horizontal divider wall
    const occluded = Math.abs(ptx - (gx + 0.5)) < 1.1 && pty < gy && pty > gy - 1.5;

    ctx.save();
    if (occluded) ctx.globalAlpha = 0.45;

    // 2.5D top cap + front face
    ctx.fillStyle = '#475569';
    ctx.fillRect(px, py - 10, T, T + 10);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(px, py - 10, T, 14);
    ctx.fillStyle = '#334155';
    ctx.fillRect(px, py + T - 8, T, 8);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py - 10, T, T + 10);
    ctx.restore();
  }

  _drawProp(ctx, prop, state, highlighted) {
    const x = prop.x * T;
    const y = prop.y * T;
    const w = prop.w * T;
    const h = prop.h * T;

    // Check if owner was laid off
    const ownerEmp = prop.owner && prop.owner !== 'player'
      ? state.roster.find((r) => r.id === prop.owner)
      : null;
    const isLaidOffDesk = ownerEmp && !ownerEmp.alive;

    // Stardew-style transparency when player stands just behind tall props
    const occluded = prop.tall &&
      state.player.x > x - 10 && state.player.x < x + w + 10 &&
      state.player.y < y + h && state.player.y > y - 24;

    ctx.save();
    if (occluded) ctx.globalAlpha = 0.48;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(x + 4, y + 6, w, h);

    if (highlighted) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    }

    switch (prop.type) {
      case 'desk':
      case 'exec_desk': {
        ctx.fillStyle = prop.type === 'exec_desk' ? '#78350f' : '#926239';
        ctx.strokeStyle = '#18202c';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        // Cubicle partition top
        ctx.fillStyle = prop.type === 'exec_desk' ? '#b45309' : '#64748b';
        ctx.fillRect(x, y - 6, w, 9);
        ctx.strokeRect(x, y - 6, w, 9);

        if (isLaidOffDesk) {
          // Cardboard banker's box + sticky note!
          ctx.fillStyle = '#d6b382';
          ctx.fillRect(x + w * 0.25, y + 6, w * 0.5, h * 0.65);
          ctx.strokeRect(x + w * 0.25, y + 6, w * 0.5, h * 0.65);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(x + w * 0.62, y + 10, 12, 12);
        } else {
          // Glowing monitor
          const isMine = prop.owner === 'player';
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + w * 0.3, y + 5, w * 0.4, 16);
          ctx.fillStyle = isMine ? '#4ade80' : '#38bdf8';
          ctx.fillRect(x + w * 0.33, y + 7, w * 0.34, 11);
        }
        break;
      }

      case 'coffee': {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 8, y + 6, w - 16, h * 0.5);
        // Steam wisps
        const sy = ((this.time * 22) % 14);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y - 4 - sy, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'vending': {
        ctx.fillStyle = '#1d4ed8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y - 10, w, h + 10);
        ctx.strokeRect(x, y - 10, w, h + 10);
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(x + 8, y - 2, w - 26, h - 10);
        // Snack dots
        ['#f59e0b', '#ef4444', '#22c55e', '#f472b6'].forEach((c, idx) => {
          ctx.fillStyle = c;
          ctx.fillRect(x + 12 + (idx % 2) * 16, y + 4 + Math.floor(idx / 2) * 14, 10, 8);
        });
        break;
      }

      case 'xerox': {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y - 6, w, h + 6);
        ctx.strokeRect(x, y - 6, w, h + 6);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 6, y - 6, w - 12, 12);
        // Angry blinking error LED if not defeated
        const blink = state.flags.defeatedXerox ? '#22c55e' : (Math.sin(this.time * 8) > 0 ? '#ef4444' : '#7f1d1d');
        ctx.fillStyle = blink;
        ctx.beginPath();
        ctx.arc(x + w - 14, y + 12, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'mainframe': {
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.fillRect(x, y - 12, w, h + 12);
        ctx.strokeRect(x, y - 12, w, h + 12);
        // Pulsing AI eye
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 4);
        ctx.fillStyle = state.flags.defeatedSynergy ? '#22c55e' : `rgba(239,68,68,${pulse})`;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2 - 4, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SYNERGY-9000', x + w / 2, y + h - 4);
        break;
      }

      case 'pizza_table': {
        ctx.fillStyle = '#854d0e';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        if (state.day >= 2) {
          // Pizza boxes!
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(x + 18, y + 14, 34, 34);
          ctx.strokeRect(x + 18, y + 14, 34, 34);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(x + 35, y + 31, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(x + 76, y + 18, 34, 34);
          ctx.strokeRect(x + 76, y + 18, 34, 34);
        }
        break;
      }

      case 'toilet': {
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h * 0.56, 15, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'dispenser': {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.fillRect(x + 6, y, w - 12, h - 4);
        ctx.strokeRect(x + 6, y, w - 12, h - 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 14, y + 8, 8, 8);
        break;
      }

      case 'elevator': {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.5;
        ctx.fillRect(x, y - 10, w, h + 10);
        ctx.strokeRect(x, y - 10, w, h + 10);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 10, y, w / 2 - 12, h - 6);
        ctx.fillRect(x + w / 2 + 2, y, w / 2 - 12, h - 6);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EXIT / CLOCK OUT', x + w / 2, y - 14);
        break;
      }

      case 'plant': {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(x + 10, y + 18, w - 20, h - 18);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 14, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'whiteboard': {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 12, y + 10, 44, 4);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(x + 12, y + 20, 72, 4);
        break;
      }

      case 'poster': {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#b91c1c';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OBEY', x + w / 2, y + h * 0.62);
        break;
      }

      default: {
        const colors = {
          conf_table: '#713f12',
          lunch_table: '#9a3412',
          fridge: '#cbd5e1',
          microwave: '#334155',
          water_cooler: '#38bdf8',
          server: '#1e293b',
          cabinet: '#64748b',
          crate: '#78350f',
          sink: '#94a3b8',
          trophy: '#f59e0b'
        };
        ctx.fillStyle = colors[prop.type] || '#64748b';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
      }
    }

    ctx.restore();
  }

  _drawDonutBox(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 14, y - 10, 28, 20);
    ctx.strokeRect(x - 14, y - 10, 28, 20);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x - 5, y, 4, 0, Math.PI * 2);
    ctx.arc(x + 5, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCharacter(ctx, x, y, opts) {
    const bob = Math.sin(opts.walkPhase || 0) * 2.2;
    ctx.save();

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (opts.highlight) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y + 14, 17, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Legs
    const stride = Math.sin(opts.walkPhase || 0) * 3.5;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 7, y + 4 + stride * 0.4, 5, 10);
    ctx.fillRect(x + 2, y + 4 - stride * 0.4, 5, 10);

    // Torso (suit + crisp shirt V)
    ctx.fillStyle = opts.suit || '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 12 + bob * 0.5, 22, 18, 5);
    ctx.fill();
    ctx.stroke();

    // Shirt collar
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12 + bob * 0.5);
    ctx.lineTo(x + 4, y - 12 + bob * 0.5);
    ctx.lineTo(x, y - 3 + bob * 0.5);
    ctx.closePath();
    ctx.fill();

    // Necktie!
    ctx.fillStyle = opts.tieColor || '#dc2626';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 11 + bob * 0.5);
    ctx.lineTo(x + 2, y - 11 + bob * 0.5);
    ctx.lineTo(x + 3, y + 2 + bob * 0.5);
    ctx.lineTo(x, y + 5 + bob * 0.5);
    ctx.lineTo(x - 3, y + 2 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    if (opts.tieStripe) {
      ctx.strokeStyle = opts.tieStripe;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - 1.5, y - 5 + bob * 0.5);
      ctx.lineTo(x + 1.8, y - 3 + bob * 0.5);
      ctx.moveTo(x - 1.8, y + 0 + bob * 0.5);
      ctx.lineTo(x + 1.5, y + 2 + bob * 0.5);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = opts.skin || '#f6c7b6';
    ctx.beginPath();
    ctx.arc(x, y - 20 + bob * 0.6, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair
    ctx.fillStyle = opts.hair || '#3b2516';
    ctx.beginPath();
    ctx.arc(x, y - 23 + bob * 0.6, 10.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // Eyes (directional look + occasional blink)
    const lookX = (opts.facingX || 0) * 1.6;
    const lookY = (opts.facingY || 0) * 0.8;
    const blinking = Math.sin(this.time * 2.1 + x * 0.1) > 0.96;
    ctx.fillStyle = '#0f172a';
    if (blinking) {
      ctx.fillRect(x - 5 + lookX, y - 19 + bob * 0.6 + lookY, 3, 1.2);
      ctx.fillRect(x + 2 + lookX, y - 19 + bob * 0.6 + lookY, 3, 1.2);
    } else {
      const eyeH = opts.isPlayer && opts.bandwidth !== undefined && opts.bandwidth < 25 ? 1.6 : 2.8;
      ctx.fillRect(x - 4.5 + lookX, y - 20 + bob * 0.6 + lookY, 2.3, eyeH);
      ctx.fillRect(x + 2.3 + lookX, y - 20 + bob * 0.6 + lookY, 2.3, eyeH);
    }

    // Player stress sweat drops when stressed
    if (opts.isPlayer && opts.stress >= 60) {
      const dropY = (this.time * 18) % 8;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x + 11, y - 24 + dropY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (opts.glasses) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - 6.5, y - 22 + bob * 0.6, 5.5, 5);
      ctx.strokeRect(x + 1, y - 22 + bob * 0.6, 5.5, 5);
    }

    // Nameplate
    ctx.font = opts.isPlayer ? '800 11px Segoe UI, sans-serif' : '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    const labelW = ctx.measureText(opts.name).width + 10;
    ctx.fillRect(x - labelW / 2, y + 18, labelW, 14);
    ctx.fillStyle = opts.isPlayer ? '#fde047' : '#e2e8f0';
    ctx.fillText(opts.name, x, y + 28.5);

    ctx.restore();
  }

  _drawCameras(ctx) {
    for (const cam of SECURITY_CAMERAS) {
      const ang = cam.baseAngle + Math.sin(this.time * cam.speed) * cam.sweep;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
      ctx.beginPath();
      ctx.moveTo(cam.x, cam.y);
      ctx.arc(cam.x, cam.y, cam.range, ang - 0.28, ang + 0.28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cam.x, cam.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawLighting(ctx, state, worldW, worldH) {
    // Progressive office dimming/flicker on Days 3-5
    if (state.day <= 2) return;
    const baseDark = state.day === 3 ? 0.12 : state.day === 4 ? 0.22 : 0.30;
    const flicker = state.day >= 4 && Math.sin(this.time * 17) > 0.92 ? 0.08 : 0;
    ctx.save();
    ctx.fillStyle = `rgba(8, 13, 28, ${baseDark + flicker})`;
    ctx.fillRect(0, 0, worldW, worldH);

    // Player flashlight / desk glow pool
    const grad = ctx.createRadialGradient(state.player.x, state.player.y, 20, state.player.x, state.player.y, 190);
    grad.addColorStop(0, 'rgba(255, 248, 220, 0.14)');
    grad.addColorStop(1, 'rgba(255, 248, 220, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(state.player.x - 190, state.player.y - 190, 380, 380);
    ctx.restore();
  }

  _drawSpeechBubble(ctx, x, y, text, timer) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, timer * 1.5);
    ctx.font = '700 11.5px Segoe UI, sans-serif';
    const maxW = 185;
    const words = text.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? current + ' ' + word : word;
      if (ctx.measureText(test).width > maxW - 18) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    const bw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18);
    const bh = lines.length * 15 + 12;
    const bx = x - bw / 2;
    const by = y - bh;

    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#18202c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    // Pointer tail
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.moveTo(x - 6, by + bh - 1);
    ctx.lineTo(x + 6, by + bh - 1);
    ctx.lineTo(x, by + bh + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    lines.forEach((line, i) => {
      ctx.fillText(line, x, by + 16 + i * 15);
    });
    ctx.restore();
  }

  _drawInteractPrompt(ctx, target) {
    const cx = target.w !== undefined ? (target.x + target.w / 2) * T : target.x;
    let cy = target.h !== undefined ? target.y * T - 14 : target.y - 42;
    if (target.speech) {
      cy -= 52;
    }
    const isTouch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    const label = `${isTouch ? 'Tap:' : '[E]'} ${target.label || target.name}`;
    ctx.save();
    ctx.font = '800 11px Segoe UI, sans-serif';
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - 18, w, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - 3);
    ctx.restore();
  }

  _drawMinimap(ctx, screenW, screenH, state, npcManager) {
    const isMobile = screenW < 768;
    const mw = isMobile ? 104 : 156;
    const mh = isMobile ? 66 : 98;
    const mx = screenW - mw - (isMobile ? 8 : 12);
    let my = screenH - mh - 56;
    if (isMobile) {
      const hudTop = document.getElementById('hud-top');
      const hudBottom = hudTop && !hudTop.classList.contains('hidden')
        ? hudTop.getBoundingClientRect().bottom
        : 108;
      my = Math.max(96, hudBottom + 8);
    }
    const scaleX = mw / (COLS * T);
    const scaleY = mh / (ROWS * T);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 8);
    ctx.fill();
    ctx.stroke();

    for (const z of ZONES) {
      ctx.fillStyle = z.floor;
      ctx.fillRect(mx + z.x1 * T * scaleX, my + z.y1 * T * scaleY, (z.x2 - z.x1 + 1) * T * scaleX, (z.y2 - z.y1 + 1) * T * scaleY);
    }

    npcManager.actors.forEach((a) => {
      ctx.fillStyle = a.major ? '#38bdf8' : '#94a3b8';
      ctx.fillRect(mx + a.x * scaleX - 1.5, my + a.y * scaleY - 1.5, 3, 3);
    });

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(mx + state.player.x * scaleX, my + state.player.y * scaleY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  getRoomName(state) {
    return getZoneAtPixel(state.player.x, state.player.y).name;
  }
}

export function drawPortrait(canvas, profile) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  // Subtle sunburst
  ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.48, w * 0.42, 0, Math.PI * 2);
  ctx.fill();

  if (profile.appliance) {
    const cx = w / 2;
    const cy = h / 2;
    const accent = profile.tieColor || '#ef4444';
    ctx.fillStyle = profile.suit || '#cbd5e1';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - 32, cy - 30, 64, 62, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 22, cy - 18, 44, 18);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 9, 4, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy - 9, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    const iconMap = {
      xerox: '🖨️',
      toilet: '🚽',
      dispenser: '🧻',
      vending: '🥤',
      mainframe: '🤖',
      fridge: '🧊',
      microwave: '🐟',
      elevator: '🛗',
      pizza: '🍕'
    };
    ctx.fillText(iconMap[profile.appliance] || '⚙️', cx, cy + 24);
    return;
  }

  const cx = w / 2;
  // Suit shoulders
  ctx.fillStyle = profile.suit || profile.color || '#334155';
  ctx.beginPath();
  ctx.roundRect(cx - 34, h * 0.64, 68, 44, 14);
  ctx.fill();

  // Collar
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(cx - 12, h * 0.64);
  ctx.lineTo(cx + 12, h * 0.64);
  ctx.lineTo(cx, h * 0.85);
  ctx.closePath();
  ctx.fill();

  // Tie
  ctx.fillStyle = profile.tieColor || '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cx - 5, h * 0.66);
  ctx.lineTo(cx + 5, h * 0.66);
  ctx.lineTo(cx + 7, h * 0.96);
  ctx.lineTo(cx, h * 1.0);
  ctx.lineTo(cx - 7, h * 0.96);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = profile.skin || '#f6c7b6';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, h * 0.42, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  ctx.fillStyle = profile.hair || '#3b2516';
  ctx.beginPath();
  ctx.arc(cx, h * 0.36, 23, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes & smile
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx - 8, h * 0.42, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + 8, h * 0.42, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, h * 0.47, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  if (profile.glasses) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 15, h * 0.36, 12, 10);
    ctx.strokeRect(cx + 3, h * 0.36, 12, 10);
    ctx.beginPath();
    ctx.moveTo(cx - 3, h * 0.41);
    ctx.lineTo(cx + 3, h * 0.41);
    ctx.stroke();
  }
}
