// Willowmere — game controller: input, tools, interactions, clock, weather, saving and rendering.
import { TILE, VIEW_W, VIEW_H, clamp, mulberry32 } from './util.js';
import * as WC from './world_const.js';
import { World } from './world.js';
import { Player } from './player.js';
import { UI } from './ui.js';
import { AudioKit } from './audio.js';
import { SLOTS, ITEMS, SHOPS, GOALS, SEASONS, FOOD_ORDER } from './data.js';

const SAVE_KEY = 'willowmere.save.v1';
const DAY_START = 6 * 60;          // 6:00 AM
const DAY_END = 26 * 60;           // 2:00 AM next day (collapse)
const SEASON_DAYS = 28;
const MIN_PER_SEC = 1.15;          // game minutes per real second
const SPAWN = { x: 298, y: 524, dir: 'down' };

const PROP_PROMPTS = {
  shipping: 'Sell goods',
  mailbox: 'Read mail',
  notice: 'Read the notices',
  signpost: 'Read signpost',
  well: 'Refill watering can'
};
const TOOL_ICON = { hoe: 'hoe', can: 'can', axe: 'axe', pick: 'pick', sickle: 'sickle' };
const TARGET_CATS = ['weed', 'rock', 'tree', 'bush', 'stump'];

export function makeDefaultState() {
  return {
    minutes: DAY_START,
    day: 1,
    season: 0,
    weather: 'sunny',
    gold: 320,
    energy: 100,
    maxEnergy: 100,
    slot: 0,
    seeds: { turnip: 8, radish: 0 },
    items: {},
    hasRod: false,
    canWater: 20,
    canMax: 20,
    upgradedCan: false,
    stats: {
      debris: 0, tilled: 0, planted: 0, watered: 0, harvested: 0,
      earned: 0, built: 0, treesChopped: 0, rocksBroken: 0, fishCaught: 0
    },
    fountainDay: 0
  };
}

function mergeState(saved) {
  const base = makeDefaultState();
  if (!saved || typeof saved !== 'object') return base;
  const st = { ...base, ...saved };
  st.seeds = { ...base.seeds, ...(saved.seeds || {}) };
  st.items = { ...(saved.items || {}) };
  st.stats = { ...base.stats, ...(saved.stats || {}) };
  st.minutes = Number.isFinite(st.minutes) ? st.minutes : DAY_START;
  st.day = Math.max(1, st.day | 0);
  st.season = clamp(st.season | 0, 0, SEASONS.length - 1);
  st.weather = st.weather === 'rain' ? 'rain' : 'sunny';
  st.slot = clamp(st.slot | 0, 0, SLOTS.length - 1);
  st.energy = clamp(Number(st.energy) || 0, 0, Number(st.maxEnergy) || 100);
  st.canWater = clamp(Number(st.canWater) || 0, 0, Number(st.canMax) || 20);
  return st;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;

    this.world = new World().build();
    this.icons = this.world.icons;
    this.sheets = this.world.sheets;
    this.player = new Player(SPAWN.x, SPAWN.y);
    this.audio = new AudioKit();
    this.ui = new UI(this);
    this.startOverlay = document.getElementById('start-overlay');

    this.mode = 'title';
    this.state = makeDefaultState();
    this.keys = {};
    this.time = 0;
    this.lastDt = 0.016;
    this.last = 0;

    // camera
    this.cam = { x: 860, y: 560 };
    this.camX = 860;
    this.camY = 560;
    this.titleCamX = null;
    this.titleCamY = null;

    // derived lighting
    this.night = 0;
    this.ambient = 0;

    // per-frame context
    this.prompt = null;
    this.target = null;
    this.preview = null;
    this.lateWarnStage = 0;
    this.pendingLate = false;

    // debug / automation hooks
    this.demo = false;
  }

  // ===================================================================== boot
  start() {
    this.bindInput();
    this.fit();
    window.addEventListener('resize', () => this.fit());
    document.addEventListener('fullscreenchange', () => this.fit());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clearKeys(); });
    this.snapCamera();
    this.updateLighting();
    this.updateStartOverlay();
    this.last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  fit() {
    const w = Math.max(240, window.innerWidth || 720);
    const h = Math.max(150, window.innerHeight || 450);
    const scale = Math.max(0.2, Math.min(w / VIEW_W, h / VIEW_H));
    const stage = this.canvas.parentElement;
    if (stage) {
      stage.style.width = Math.round(VIEW_W * scale) + 'px';
      stage.style.height = Math.round(VIEW_H * scale) + 'px';
    }
  }

  updateStartOverlay() {
    const ov = this.startOverlay;
    if (!ov) return;
    const show = this.mode === 'title' && !this.hasSave();
    if (show) ov.removeAttribute('hidden');
    else ov.setAttribute('hidden', '');
  }

  bindInput() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => this.clearKeys());

    const canvas = this.canvas;
    canvas.addEventListener('pointermove', (e) => {
      const p = this.toCanvas(e);
      this.ui.mouse.x = p.x; this.ui.mouse.y = p.y;
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.audio.resume();
      const p = this.toCanvas(e);
      this.ui.mouse.x = p.x; this.ui.mouse.y = p.y;
      if (e.button === 0) {
        this.ui.handleClick(p.x, p.y);
        this.updateContext();
      }
    });
    canvas.addEventListener('pointerleave', () => { this.ui.mouse.x = -999; this.ui.mouse.y = -999; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      if (this.mode !== 'play') return;
      e.preventDefault();
      this.cycleSlot(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    if (this.startOverlay) {
      this.startOverlay.addEventListener('click', (e) => {
        e.preventDefault();
        this.audio.resume();
        if (this.mode !== 'title') return;
        if (this.hasSave()) this.continueGame(); else this.newGame();
      });
    }
  }

  toCanvas(e) {
    const r = this.canvas.getBoundingClientRect();
    const sx = r.width > 0 ? this.canvas.width / r.width : 1;
    const sy = r.height > 0 ? this.canvas.height / r.height : 1;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  clearKeys() { this.keys = {}; }

  // =================================================================== input
  onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const code = e.code;
    if (code === 'Space' || code === 'Tab' || code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    this.keys[code] = true;
    this.audio.resume();

    if (code === 'KeyM') { this.toggleSound(); return; }
    if (code === 'KeyF') { this.toggleFullscreen(); return; }
    if (code === 'Escape') { this.onEscape(); return; }

    switch (this.mode) {
      case 'title':
        if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') {
          if (this.hasSave()) this.continueGame(); else this.newGame();
        }
        break;
      case 'dialog':
        if (code === 'KeyE' || code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
          this.ui.advanceDialog();
        }
        break;
      case 'menu': {
        const m = this.ui.modal;
        if (code === 'KeyJ' && m && m.type === 'journal') this.closeModal();
        else if (code === 'Enter' && m && m.type === 'confirm') this.confirmSleep();
        break;
      }
      case 'summary':
        if ((code === 'Enter' || code === 'Space' || code === 'KeyE' || code === 'NumpadEnter') && this.ui.fade.a < 0.35) {
          this.finishSleep();
        }
        break;
      case 'play':
        this.onPlayKey(code);
        break;
      default:
        break;
    }
  }

  onPlayKey(code) {
    const num = /^(?:Digit|Numpad)([1-8])$/.exec(code);
    if (num) { this.selectSlot(Number(num[1]) - 1); return; }
    switch (code) {
      case 'KeyQ': this.cycleSlot(-1); break;
      case 'KeyR': this.cycleSlot(1); break;
      case 'KeyE': this.handleInteract(); break;
      case 'Space': this.handlePrimary(); break;
      case 'KeyH': this.eatFood(); break;
      case 'KeyJ': this.openJournal(); break;
      default: break;
    }
    this.updateContext();
  }

  onEscape() {
    if (this.mode === 'menu') { this.closeModal(); return; }
    if (this.mode === 'play') { this.openPause(); return; }
    if (this.mode === 'dialog' && this.ui.dialog) {
      // let the player skip a conversation quickly
      const cb = this.ui.dialog.onDone;
      this.ui.dialog = null;
      this.mode = 'play';
      this.clearKeys();
      if (cb) cb();
    }
  }

  toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) { /* ignore */ }
  }

  toggleSound() {
    const muted = this.audio.toggleMute();
    if (!muted) this.audio.resume();
    this.ui.toast(muted ? 'Sound muted.' : 'Sound on.', 'heart');
  }

  // ================================================================ main loop
  update(dt) {
    this.lastDt = dt;
    this.time += dt;
    this.ui.update(dt, this.time);

    if (this.mode === 'title') {
      this.updateTitleCamera(dt);
      this.world.update(dt, this.time, 0, this.cam, 'sunny', true);
      return;
    }

    const st = this.state;
    if (this.mode === 'play') {
      st.minutes += dt * MIN_PER_SEC;
      if (st.minutes >= DAY_END) {
        st.minutes = DAY_END;
        this.forceSleep();
      }
    }
    this.updateLighting();

    if (this.mode === 'play') {
      this.player.update(dt, this.readMoveInput(), this);
      this.world.update(dt, this.time, this.ambient, this.cam, st.weather, true);
      this.updateCamera(dt);
      this.updateContext();
      this.updateWarnings();
    } else {
      this.world.update(dt, this.time, this.ambient, this.cam, st.weather, false);
      this.prompt = null;
      this.target = null;
    }
  }

  readMoveInput() {
    const k = this.keys;
    return {
      left: !!(k.KeyA || k.ArrowLeft),
      right: !!(k.KeyD || k.ArrowRight),
      up: !!(k.KeyW || k.ArrowUp),
      down: !!(k.KeyS || k.ArrowDown)
    };
  }

  updateWarnings() {
    const m = this.state.minutes;
    if (m >= 22 * 60 && this.lateWarnStage < 1) {
      this.lateWarnStage = 1;
      this.ui.toast("It's getting late. Head home and sleep at the farmhouse.", 'clock');
    } else if (m >= 24 * 60 && this.lateWarnStage < 2) {
      this.lateWarnStage = 2;
      this.ui.toast("You're exhausted! Get to bed soon.", 'energy');
    }
  }

  updateLighting() {
    const m = this.state.minutes;
    let n = 0;
    if (m > 1020) n = clamp((m - 1020) / 180, 0, 1); // 17:00 → 20:00
    this.night = n * n * (3 - 2 * n);
    this.ambient = this.night;
  }

  // =================================================================== camera
  snapCamera() {
    const tx = clamp(this.player.x - VIEW_W / 2, 0, WC.WORLD_W - VIEW_W);
    const ty = clamp(this.player.y - VIEW_H / 2 + 10, 0, WC.WORLD_H - VIEW_H);
    this.camX = tx; this.camY = ty;
    this.cam.x = Math.round(tx); this.cam.y = Math.round(ty);
  }

  updateCamera(dt) {
    const tx = clamp(this.player.x - VIEW_W / 2, 0, WC.WORLD_W - VIEW_W);
    const ty = clamp(this.player.y - VIEW_H / 2 + 10, 0, WC.WORLD_H - VIEW_H);
    const k = 1 - Math.exp(-dt * 7.5);
    this.camX += (tx - this.camX) * k;
    this.camY += (ty - this.camY) * k;
    this.cam.x = Math.round(this.camX);
    this.cam.y = Math.round(this.camY);
  }

  updateTitleCamera(dt) {
    // drift gently across the village square, market and park pond
    const tx = 862 + Math.sin(this.time * 0.052) * 34;
    const ty = 556 + Math.sin(this.time * 0.039 + 0.6) * 20;
    if (this.titleCamX === null) { this.titleCamX = tx; this.titleCamY = ty; }
    const k = 1 - Math.exp(-dt * 2.4);
    this.titleCamX += (tx - this.titleCamX) * k;
    this.titleCamY += (ty - this.titleCamY) * k;
    this.cam.x = Math.round(clamp(this.titleCamX, 0, WC.WORLD_W - VIEW_W));
    this.cam.y = Math.round(clamp(this.titleCamY, 0, WC.WORLD_H - VIEW_H));
  }

  // ================================================================ context
  facingInfo() {
    const p = this.player;
    const [dx, dy] = p.dirVec();
    const [tx, ty, px, py] = p.facingTile();
    return { dx, dy, tx, ty, px, py, cx: tx * TILE + 8, cy: ty * TILE + 8 };
  }

  findRefillPoint(f) {
    const p = this.player;
    const pts = this.world.nearWaterTile(p.x, p.y, 34);
    if (pts) return pts;
    if (WC.isWater(f.cx, f.cy) && !WC.onBridgeDeck(f.cx, f.cy)) return [f.cx, f.cy];
    const px = p.x + f.dx * 22, py = p.y - 2 + f.dy * 22;
    if (WC.isWater(px, py) && !WC.onBridgeDeck(px, py)) return [px, py];
    return null;
  }

  findCastPoint(f) {
    const p = this.player;
    for (let d = 22; d <= 48; d += 5) {
      const x = p.x + f.dx * d, y = p.y - 2 + f.dy * d;
      if (WC.isWater(x, y) && !WC.onBridgeDeck(x, y)) return [x, y];
    }
    const fx = p.x + f.dx * 30, fy = p.y - 2 + f.dy * 30;
    for (const [ox, oy] of [[-14, 0], [14, 0], [0, -14], [0, 14], [-22, -8], [22, -8], [0, 18]]) {
      const x = fx + ox, y = fy + oy;
      if (WC.isWater(x, y) && !WC.onBridgeDeck(x, y)) return [x, y];
    }
    return null;
  }

  // returns the Space-bar action for the currently faced tile, or null
  getFacingAction() {
    const st = this.state, w = this.world;
    const slot = SLOTS[st.slot];
    const f = this.facingInfo();
    const obj = w.findTileTarget(f.tx, f.ty);
    const plot = w.getPlot(f.tx, f.ty);
    const base = { ...f, slot, obj, plot };

    switch (slot.id) {
      case 'hoe': {
        if (plot) return null;
        if (WC.canTillPixel(f.cx, f.cy)) {
          if (obj) return { ...base, kind: 'blocked', valid: false, text: `Clear the ${obj.cat} first` };
          if (!w.canWalk(f.cx, f.cy)) return { ...base, kind: 'blocked', valid: false, text: "Can't till there" };
          return { ...base, kind: 'till', valid: true, energy: 2, text: 'Till soil' };
        }
        if (obj && WC.isFarmArea(f.cx, f.cy) && TARGET_CATS.includes(obj.cat)) {
          return { ...base, kind: 'blocked', valid: false, text: `Clear the ${obj.cat} first` };
        }
        return null;
      }
      case 'can': {
        const refill = this.findRefillPoint(f);
        if (plot && !plot.watered) {
          if (st.canWater > 0) return { ...base, kind: 'water', valid: true, energy: 1, text: 'Water plot' };
          if (refill) return { ...base, kind: 'refill', valid: true, energy: 0, text: 'Refill watering can', water: refill };
          return { ...base, kind: 'empty', valid: false, text: 'Watering can is empty' };
        }
        if (refill && st.canWater < st.canMax) {
          return { ...base, kind: 'refill', valid: true, energy: 0, text: 'Refill watering can', water: refill };
        }
        if (plot && plot.watered) return null;
        if (st.canWater <= 0) return { ...base, kind: 'empty', valid: false, text: 'Watering can is empty' };
        return null;
      }
      case 'axe': {
        if (obj && obj.cat === 'tree') return { ...base, kind: 'chop', valid: true, energy: 2, text: 'Chop tree' };
        if (obj && obj.cat === 'stump') return { ...base, kind: 'chop', valid: true, energy: 1, text: 'Chop stump' };
        if (obj && obj.cat === 'bush') return { ...base, kind: 'cutbush', valid: true, energy: 1, text: 'Clear bush' };
        return null;
      }
      case 'pick': {
        if (obj && obj.cat === 'rock') return { ...base, kind: 'mine', valid: true, energy: 2, text: 'Break boulder' };
        return null;
      }
      case 'sickle': {
        if (obj && obj.cat === 'weed') return { ...base, kind: 'cut', valid: true, energy: 0, text: 'Cut weeds' };
        if (plot && plot.crop && w.cropMature(plot.crop)) {
          return { ...base, kind: 'harvest', valid: true, energy: 0, text: `Harvest ${ITEMS[plot.crop.type].name.toLowerCase()}` };
        }
        if (obj && obj.cat === 'bush') return { ...base, kind: 'cutbush', valid: true, energy: 1, text: 'Trim bush' };
        return null;
      }
      case 'seed_turnip':
      case 'seed_radish': {
        const type = slot.id === 'seed_turnip' ? 'turnip' : 'radish';
        if (!plot) return { ...base, kind: 'needplot', valid: false, text: 'Till the soil first' };
        if (plot.crop) return { ...base, kind: 'occupied', valid: false, text: 'Already planted' };
        if (st.seeds[type] <= 0) return { ...base, kind: 'noseed', valid: false, text: `No ${type} seeds left` };
        return { ...base, kind: 'plant', type, valid: true, energy: 1, text: `Plant ${type} seeds` };
      }
      case 'rod': {
        if (!st.hasRod) return { ...base, kind: 'locked', valid: false, text: 'Fishing rod locked' };
        const water = this.findCastPoint(f);
        if (!water) return null;
        return { ...base, kind: 'cast', water, valid: true, energy: 1, text: 'Cast line' };
      }
      default:
        return null;
    }
  }

  updateContext() {
    this.prompt = null;
    this.target = null;
    this.preview = null;
    if (this.mode !== 'play' || !this.world) return;
    const p = this.player, w = this.world;

    if (p.fishing) {
      if (p.fishing.phase === 'bite') this.prompt = { key: 'E', text: 'Reel it in!' };
      else if (p.fishing.phase === 'wait') this.prompt = { key: 'E', text: 'Waiting for a bite...' };
      return;
    }

    const f = this.facingInfo();
    const act = p.busy ? null : this.getFacingAction();
    this.preview = act;
    const active = !!(act && act.valid);
    this.target = { tx: f.tx, ty: f.ty, active, color: active ? '#fff2c4' : '#cfc7ae' };

    const plot = w.getPlot(f.tx, f.ty);
    if (plot && plot.crop && w.cropMature(plot.crop) && !p.busy) {
      this.prompt = { key: 'E', text: 'Harvest ' + ITEMS[plot.crop.type].name.toLowerCase() };
      return;
    }

    const npc = w.nearNPC(p.x, p.y, 34);
    if (npc) { this.prompt = { key: 'E', text: 'Talk to ' + npc.name }; return; }

    const door = w.nearDoor(p.x, p.y, 30);
    if (door) { this.prompt = { key: 'E', text: this.doorPrompt(door) }; return; }

    for (const k of ['shipping', 'mailbox', 'notice', 'signpost', 'well']) {
      const o = w.nearProp(p.x, p.y, k, 40);
      if (o) { this.prompt = { key: 'E', text: PROP_PROMPTS[k] || o.label || 'Use' }; return; }
    }

    const ft = w.objects.find((o) => o.id === 'prop_fountain');
    if (ft && Math.hypot(ft.x - p.x, (ft.y - p.y) * 0.8) < 46) {
      this.prompt = { key: 'E', text: 'Rest by the fountain' };
      return;
    }

    if (act) this.prompt = { key: 'SPACE', text: act.text };
  }

  doorPrompt(b) {
    if (b.key === 'farmhouse') return 'Sleep until morning';
    if (b.key === 'carpenter') return 'Visit Timberworks';
    if (b.key === 'townhall') return 'Visit Town Hall';
    return 'Enter ' + (b.name || b.label || 'building');
  }

  // ==================================================================== tools
  handlePrimary() {
    if (this.mode !== 'play') return;
    const p = this.player, st = this.state;
    if (p.fishing) { this.handleFishingInput(); return; }
    if (p.busy) return;

    const act = this.getFacingAction();
    if (!act) return;
    if (!act.valid) { this.rejectAction(act.text); return; }
    if (act.energy > 0 && st.energy <= 0) {
      this.audio.play('error');
      this.ui.toast('Too tired! Press H to eat or sleep at the farmhouse.', 'energy');
      return;
    }

    if (act.kind === 'cast') {
      st.energy = Math.max(0, st.energy - 1);
      p.fishing = { phase: 'cast', t: 0, x: act.water[0], y: act.water[1], biteAt: 0, biteTimer: 0 };
      return;
    }

    const TIMING = {
      till: ['hoe', 0.42, 0.2],
      water: ['can', 0.46, 0.22],
      refill: ['can', 0.42, 0.2],
      chop: ['axe', 0.36, 0.17],
      mine: ['pick', 0.36, 0.17],
      cut: ['sickle', 0.28, 0.1],
      cutbush: ['sickle', 0.28, 0.1],
      harvest: ['sickle', 0.28, 0.1]
    };
    let type, dur, hitAt;
    if (act.kind === 'plant') {
      type = act.type === 'turnip' ? 'seed_turnip' : 'seed_radish';
      dur = 0.34; hitAt = 0.16;
    } else {
      const t = TIMING[act.kind];
      if (!t) return;
      [type, dur, hitAt] = t;
    }
    p.startAction(type, dur, hitAt, () => this.performAction(act));
  }

  rejectAction(text) {
    this.audio.play('error');
    if (text) this.world.floatText(this.player.x, this.player.y - 34, text, '#ffe0d0');
  }

  performAction(act) {
    const st = this.state, w = this.world, p = this.player;
    if (act.energy > 0 && st.energy <= 0) return;
    const kind = act.kind;

    if (kind === 'till') {
      if (w.getPlot(act.tx, act.ty)) return;
      const plot = w.tillPlot(act.tx, act.ty);
      if (!plot) return;
      st.energy = Math.max(0, st.energy - 2);
      this.addStat('tilled', 1);
      this.audio.play('hoe');
      w.burst(act.cx, act.cy + 3, 7, 'dirt', '#c9a06a', { speed: 30, up: -26, g: 140, life: 0.5, size: 2 });
      w.floatText(act.cx, act.cy - 2, 'Tilled', '#fff0c8');
      if (st.weather === 'rain') plot.watered = true;
      return;
    }

    if (kind === 'water') {
      const plot = w.getPlot(act.tx, act.ty);
      if (!plot || st.canWater <= 0) return;
      if (!w.waterPlot(act.tx, act.ty)) return;
      st.canWater--;
      st.energy = Math.max(0, st.energy - 1);
      this.addStat('watered', 1);
      this.audio.play('water');
      w.burst(act.cx, act.cy, 7, 'drop', '#a8dcec', { speed: 24, up: -22, g: 150, life: 0.45, size: 2 });
      w.floatText(act.cx, act.cy - 2, 'Watered', '#c8f0ff');
      return;
    }

    if (kind === 'refill') {
      if (st.canWater >= st.canMax) return;
      st.canWater = st.canMax;
      this.audio.play('refill');
      const pt = act.water || this.findRefillPoint(this.facingInfo()) || [act.cx, act.cy];
      w.splash(pt[0], pt[1], 6);
      w.floatText(p.x, p.y - 32, 'Can refilled!', '#c8f0ff');
      this.ui.toast('Watering can refilled.', 'can');
      return;
    }

    if (kind === 'chop') {
      const o = act.obj;
      if (!o || !o.active) return;
      st.energy = Math.max(0, st.energy - act.energy);
      if (o.cat === 'tree') {
        o.hp--;
        this.audio.play('chop');
        w.burst(o.x, o.y - 34, 5, 'leaf', '#7fbf5e', { speed: 36, up: -18, g: 120, life: 0.7, size: 2 });
        if (o.hp <= 0) {
          const wood = Math.max(1, o.wood || 3);
          w.chopTree(o);
          this.addStat('treesChopped', 1);
          this.addStat('debris', 1);
          this.addItem('wood', wood);
          this.audio.play('fall');
          w.sparkle(o.x, o.y - 8, 6, '#f6d98a');
          this.ui.toast(`+${wood} Wood`, 'wood');
        }
      } else if (o.cat === 'stump') {
        o.hp--;
        this.audio.play('chop');
        w.burst(o.x, o.y - 4, 4, 'chip', '#c99a62', { speed: 30, up: -20, g: 140, life: 0.5, size: 2 });
        if (o.hp <= 0) {
          const wood = o.wood || 2;
          w.removeObject(o);
          this.addStat('debris', 1);
          this.addItem('wood', wood);
          this.audio.play('fall');
          this.ui.toast(`+${wood} Wood`, 'wood');
        }
      }
      return;
    }

    if (kind === 'cutbush') {
      const o = act.obj;
      if (!o || !o.active) return;
      st.energy = Math.max(0, st.energy - act.energy);
      o.hp--;
      this.audio.play('cut');
      w.burst(o.x, o.y - 10, 5, 'leaf', '#6fb05a', { speed: 34, up: -18, g: 120, life: 0.6, size: 2 });
      if (o.hp <= 0) {
        w.removeObject(o);
        this.addStat('debris', 1);
        const fiber = o.big ? 2 : 1;
        this.addItem('fiber', fiber);
        let msg = `+${fiber} Fiber`;
        if (o.bushKind === 'berry' && o.berries > 0) {
          this.addItem('berries', o.berries);
          msg += `, +${o.berries} Berries`;
        }
        this.ui.toast(msg, o.bushKind === 'berry' ? 'berry' : 'fiber');
        w.sparkle(o.x, o.y - 8, 5, '#bfe68a');
      }
      return;
    }

    if (kind === 'mine') {
      const o = act.obj;
      if (!o || !o.active) return;
      st.energy = Math.max(0, st.energy - act.energy);
      o.hp--;
      this.audio.play('mine');
      w.burst(o.x, o.y - 6, 5, 'chip', '#b9b2a2', { speed: 38, up: -22, g: 150, life: 0.45, size: 2 });
      if (o.hp <= 0) {
        const stone = o.stone || 2;
        w.removeObject(o);
        this.addStat('rocksBroken', 1);
        this.addStat('debris', 1);
        this.addItem('stone', stone);
        this.audio.play('break');
        w.sparkle(o.x, o.y - 8, 6, '#e8e2d0');
        this.ui.toast(`+${stone} Stone`, 'stone');
      }
      return;
    }

    if (kind === 'cut') {
      const o = act.obj;
      if (!o || !o.active) return;
      o.hp--;
      this.audio.play('cut');
      w.burst(o.x, o.y - 4, 4, 'leaf', '#7fbf5e', { speed: 30, up: -16, g: 120, life: 0.45, size: 2 });
      if (o.hp <= 0) {
        w.removeObject(o);
        this.addStat('debris', 1);
        const fiber = 1 + (Math.random() < 0.3 ? 1 : 0);
        this.addItem('fiber', fiber);
        this.ui.toast(`+${fiber} Fiber`, 'fiber');
      }
      return;
    }

    if (kind === 'plant') {
      const plot = w.getPlot(act.tx, act.ty);
      if (!plot || plot.crop || st.seeds[act.type] <= 0) return;
      st.seeds[act.type]--;
      st.energy = Math.max(0, st.energy - 1);
      if (!w.plantCrop(act.tx, act.ty, act.type)) return;
      this.addStat('planted', 1);
      this.audio.play('plant');
      w.burst(act.cx, act.cy, 4, 'seed', '#d9b67a', { speed: 18, up: -18, g: 130, life: 0.4, size: 2 });
      w.floatText(act.cx, act.cy - 4, `Planted ${act.type}`, '#d8f0a8');
      return;
    }

    if (kind === 'harvest') {
      this.harvestAt(act.tx, act.ty);
    }
  }

  harvestAt(tx, ty) {
    const w = this.world, p = this.player;
    const plot = w.getPlot(tx, ty);
    if (!plot || !plot.crop || !w.cropMature(plot.crop)) return false;
    if (p.busy) return false;
    const type = w.harvest(tx, ty);
    if (!type) return false;
    this.addStat('harvested', 1);
    this.addItem(type, 1);
    this.audio.play('harvest');
    const cx = tx * TILE + 8, cy = ty * TILE + 8;
    w.sparkle(cx, cy - 6, 9, '#ffe889');
    w.floatText(cx, cy - 12, `+1 ${ITEMS[type].name}`, '#fff2c4');
    this.ui.toast(`Harvested ${ITEMS[type].name}!`, type);
    return true;
  }

  // ================================================================ interacting
  handleInteract() {
    if (this.mode !== 'play') return;
    const p = this.player, w = this.world;
    if (p.fishing) { this.handleFishingInput(); return; }
    if (p.busy) return;

    const f = this.facingInfo();
    const plot = w.getPlot(f.tx, f.ty);
    if (plot && plot.crop && w.cropMature(plot.crop)) {
      this.harvestAt(f.tx, f.ty);
      return;
    }

    const npc = w.nearNPC(p.x, p.y, 34);
    if (npc) { this.talkTo(npc); return; }

    const door = w.nearDoor(p.x, p.y, 30);
    if (door) { this.enterBuilding(door); return; }

    for (const k of ['shipping', 'mailbox', 'notice', 'signpost', 'well']) {
      const o = w.nearProp(p.x, p.y, k, 40);
      if (o) { this.useProp(o); return; }
    }

    const ft = w.objects.find((o) => o.id === 'prop_fountain');
    if (ft && Math.hypot(ft.x - p.x, (ft.y - p.y) * 0.8) < 46) { this.restAtFountain(); return; }
  }

  handleFishingInput() {
    const f = this.player.fishing;
    if (!f) return;
    if (f.phase === 'bite') this.catchFish();
    else if (f.phase === 'wait') this.cancelFishing('Reeled in.');
  }

  cancelFishing(msg) {
    this.player.fishing = null;
    if (msg) this.ui.toast(msg, 'rod');
  }

  catchFish() {
    const p = this.player, f = p.fishing;
    if (!f) return;
    p.fishing = null;
    const river = WC.inRiver(f.x, f.y);
    const r = Math.random();
    let key;
    if (river) key = r < 0.48 ? 'fish_carp' : r < 0.8 ? 'fish_trout' : 'fish_catfish';
    else key = r < 0.68 ? 'fish_carp' : r < 0.93 ? 'fish_trout' : 'fish_catfish';
    this.addItem(key, 1);
    this.addStat('fishCaught', 1);
    this.audio.play('fish');
    this.world.sparkle(f.x, f.y - 8, 10, '#bfe9ff');
    this.world.splash(f.x, f.y, 7);
    this.world.floatText(p.x, p.y - 34, ITEMS[key].name + '!', '#d6f2ff');
    this.ui.toast(`Caught a ${ITEMS[key].name}!`, ITEMS[key].icon);
  }

  addItem(key, n) {
    if (!key || !n) return;
    this.state.items[key] = (this.state.items[key] || 0) + n;
  }

  addStat(stat, n = 1) {
    const st = this.state;
    const before = st.stats[stat] || 0;
    st.stats[stat] = before + n;
    for (const gl of GOALS) {
      if (gl.stat === stat && before < gl.target && st.stats[stat] >= gl.target) {
        this.ui.toast(`Goal complete: ${gl.text}!`, 'star');
        this.audio.play('sparkle');
      }
    }
  }

  talkTo(npc) {
    npc._talk = (npc._talk || 0) + 1;
    const line = npc.lines[(npc._talk - 1) % npc.lines.length];
    // face the player
    const dx = this.player.x - npc.x, dy = this.player.y - npc.y;
    if (Math.abs(dx) > Math.abs(dy)) npc.dir = dx < 0 ? 'left' : 'right';
    else npc.dir = dy < 0 ? 'up' : 'down';
    this.audio.play('talk');
    this.openDialog(npc.name, [line]);
  }

  openDialog(name, lines, onDone) {
    this.clearKeys();
    this.prompt = null;
    this.target = null;
    this.mode = 'dialog';
    this.ui.openDialog({
      name, lines,
      onDone: () => {
        if (this.mode === 'dialog') this.mode = 'play';
        if (onDone) onDone();
      }
    });
  }

  enterBuilding(b) {
    this.audio.play('door');
    switch (b.key) {
      case 'farmhouse': this.openModalObj({ type: 'confirm' }); break;
      case 'market':
      case 'bakery':
      case 'herbalist': this.openModalObj({ type: 'shop', shop: b.key }); break;
      case 'carpenter': this.openModalObj({ type: 'carpenter' }); break;
      case 'townhall': this.openModalObj({ type: 'townhall' }); break;
      default: break;
    }
  }

  useProp(o) {
    switch (o.interact) {
      case 'shipping':
        this.audio.play('ui');
        this.openModalObj({ type: 'shipping' });
        break;
      case 'mailbox': {
        const nextGoal = GOALS.find((gl) => (this.state.stats[gl.stat] || 0) < gl.target);
        const lines = [
          "A note from the Willowmere Welcome Committee: 'Clear the old farm, plant a few seeds and make yourself at home. The valley is glad you came.'",
          nextGoal ? `Village goal reminder: ${nextGoal.text} (${Math.min(nextGoal.target, this.state.stats[nextGoal.stat] || 0)}/${nextGoal.target}).` : 'Every village goal is complete. Willowmere is blooming again thanks to you!'
        ];
        this.audio.play('talk');
        this.openDialog('Mailbox', lines);
        break;
      }
      case 'notice': {
        this.audio.play('talk');
        this.openDialog('Notice Board', [
          'SPRING FESTIVAL: Willowmere Square is dressing up in blossoms. Everyone is welcome!',
          'Bram at the Timberworks builds farm projects: a scarecrow, stone well, chicken coop and red barn. Bring gold, wood and stone.',
          'Elowen says rain waters every tilled plot overnight. Save your watering can for sunny days!'
        ]);
        break;
      }
      case 'signpost': {
        this.audio.play('talk');
        this.openDialog('Signpost', [
          'West: Willowmere Farm & Farmhouse. Cross the bridge and follow the lane.',
          'East: Willowmere Square, Market, Bakery, Town Hall, Herbarium, Timberworks and the Park Pond.'
        ]);
        break;
      }
      case 'well': {
        const st = this.state;
        if (st.canWater >= st.canMax) {
          this.ui.toast('Your watering can is already full.', 'can');
        } else {
          st.canWater = st.canMax;
          this.audio.play('refill');
          this.world.sparkle(o.x, o.y - 20, 8, '#bfe9ff');
          this.world.floatText(o.x, o.y - 46, 'Can refilled!', '#c8f0ff');
          this.ui.toast('Watering can refilled at the well.', 'can');
        }
        break;
      }
      default:
        break;
    }
  }

  restAtFountain() {
    const st = this.state;
    const today = st.season * 100 + st.day;
    let line;
    if (st.fountainDay !== today) {
      const before = st.energy;
      st.energy = Math.min(st.maxEnergy, st.energy + 8);
      st.fountainDay = today;
      this.audio.play('refill');
      this.world.sparkle(1198, 770, 12, '#c8f0ff');
      this.world.floatText(this.player.x, this.player.y - 34, '+8 energy', '#b8f08c');
      line = `You rest by the fountain and splash cool water on your face. Energy restored (+${Math.round(st.energy - before)}).`;
    } else {
      line = 'The old fountain hums its quiet song. Willowmere feels a little more alive every day.';
    }
    this.audio.play('talk');
    this.openDialog('Willowmere Fountain', [line]);
  }

  // ==================================================================== modals
  openModalObj(m) {
    this.clearKeys();
    this.prompt = null;
    this.target = null;
    this.mode = 'menu';
    this.ui.openModal(m);
  }

  closeModal() {
    if (!this.ui.modal) return;
    this.ui.closeModal();
    if (this.mode === 'menu') this.mode = 'play';
    this.clearKeys();
    this.updateContext();
  }

  openJournal() {
    if (this.mode !== 'play') return;
    this.audio.play('ui');
    this.openModalObj({ type: 'journal' });
  }

  openPause() {
    this.audio.play('ui');
    this.openModalObj({ type: 'pause' });
  }

  // ==================================================================== hotbar
  selectSlot(i) {
    if (i < 0 || i >= SLOTS.length) return;
    if (this.state.slot === i) return;
    this.state.slot = i;
    this.audio.play('select');
    if (this.mode === 'play') this.updateContext();
  }

  cycleSlot(dir) {
    const n = SLOTS.length;
    this.selectSlot((this.state.slot + dir + n) % n);
  }

  // ===================================================================== shop
  itemOwned(it) {
    if (!it) return false;
    if (it.kind === 'rod') return !!this.state.hasRod;
    if (it.kind === 'can') return !!this.state.upgradedCan;
    return false;
  }

  buy(shopKey, it) {
    const st = this.state;
    const shop = SHOPS[shopKey];
    if (!shop || !it) return;
    if (this.itemOwned(it)) { this.audio.play('error'); return; }
    if (st.gold < it.price) {
      this.audio.play('error');
      this.ui.toast('Not enough gold.', 'coin');
      return;
    }
    st.gold -= it.price;
    if (it.kind === 'seed') {
      st.seeds[it.key] = (st.seeds[it.key] || 0) + 1;
    } else if (it.kind === 'rod') {
      st.hasRod = true;
    } else if (it.kind === 'can') {
      st.upgradedCan = true;
      st.canMax = 40;
      st.canWater = 40;
    } else {
      st.items[it.key] = (st.items[it.key] || 0) + 1;
    }
    this.audio.play('coin');
    this.ui.toast(`Bought ${it.name}.`, it.icon);
  }

  // ================================================================= projects
  canAffordProject(key) {
    const st = this.state, meta = WC.PROJECT_META[key];
    if (!meta) return false;
    if (this.world.projectsState[key]) return false;
    return st.gold >= meta.gold && (st.items.wood || 0) >= meta.wood && (st.items.stone || 0) >= meta.stone;
  }

  buildProject(key) {
    const st = this.state, meta = WC.PROJECT_META[key];
    if (!meta || this.world.projectsState[key]) return;
    if (!this.canAffordProject(key)) {
      const need = [];
      if (st.gold < meta.gold) need.push(`${meta.gold - st.gold}g more`);
      if ((st.items.wood || 0) < meta.wood) need.push(`${meta.wood - (st.items.wood || 0)} more wood`);
      if ((st.items.stone || 0) < meta.stone) need.push(`${meta.stone - (st.items.stone || 0)} more stone`);
      this.audio.play('error');
      this.ui.toast(`Still need ${need.join(' and ')}.`, 'build');
      return;
    }
    st.gold -= meta.gold;
    if (meta.wood) {
      st.items.wood = (st.items.wood || 0) - meta.wood;
      if (st.items.wood <= 0) delete st.items.wood;
    }
    if (meta.stone) {
      st.items.stone = (st.items.stone || 0) - meta.stone;
      if (st.items.stone <= 0) delete st.items.stone;
    }
    this.world.setProjectActive(key, true);
    this.addStat('built', 1);
    this.audio.play('build');
    const spot = WC.BUILD_SPOTS[key];
    if (spot) {
      this.world.sparkle(spot.x, spot.y - 24, 14, '#ffe889');
      this.world.floatText(spot.x, spot.y - 54, `${meta.name} built!`, '#ffe9ad');
    }
    this.ui.toast(`${meta.name} built on your farm!`, 'build');
  }

  // ================================================================= shipping
  sellItem(k) {
    const st = this.state;
    const n = st.items[k] || 0;
    const it = ITEMS[k];
    if (n <= 0 || !it) return;
    const val = n * it.sell;
    delete st.items[k];
    st.gold += val;
    this.addStat('earned', val);
    this.audio.play('coin');
    this.ui.toast(`Sold ${n} ${it.name} for ${val}g.`, 'coin');
  }

  sellAll() {
    const st = this.state;
    let total = 0, count = 0;
    for (const [k, n] of Object.entries(st.items)) {
      if (!n || !ITEMS[k]) continue;
      total += n * ITEMS[k].sell;
      count += n;
    }
    if (total <= 0 || count <= 0) { this.audio.play('error'); return; }
    st.items = {};
    st.gold += total;
    this.addStat('earned', total);
    this.audio.play('coin');
    this.ui.toast(`Shipped ${count} goods for ${total}g.`, 'coin');
  }

  // ===================================================================== food
  eatFood() {
    if (this.mode !== 'play') return;
    const st = this.state;
    if (st.energy >= st.maxEnergy) {
      this.audio.play('error');
      this.ui.toast('You are already full of energy.', 'energy');
      return;
    }
    const key = FOOD_ORDER.find((k) => (st.items[k] || 0) > 0);
    if (!key) {
      this.audio.play('error');
      this.ui.toast('No food in your satchel. Try the bakery or market.', 'bread');
      return;
    }
    st.items[key]--;
    if (st.items[key] <= 0) delete st.items[key];
    const before = st.energy;
    st.energy = Math.min(st.maxEnergy, st.energy + (ITEMS[key].eat || 30));
    const gain = Math.round(st.energy - before);
    this.audio.play('eat');
    this.world.floatText(this.player.x, this.player.y - 34, `+${gain} energy`, '#b8f08c');
    this.ui.toast(`Ate ${ITEMS[key].name}. +${gain} energy.`, ITEMS[key].icon);
  }

  // ===================================================================== sleep
  requestSleepModal() {
    this.audio.play('ui');
    this.openModalObj({ type: 'confirm' });
  }

  confirmSleep() {
    if (this.mode !== 'menu') return;
    this.ui.closeModal();
    this.audio.play('sleep');
    this.clearKeys();
    this.player.fishing = null;
    this.mode = 'cutscene';
    this.pendingLate = false;
    this.prompt = null;
    this.target = null;
    this.ui.fadeTo(1, 2.2, () => this.performSleep(this.pendingLate));
  }

  forceSleep() {
    if (this.mode !== 'play') return;
    this.clearKeys();
    this.player.fishing = null;
    this.player.action = null;
    this.mode = 'cutscene';
    this.pendingLate = true;
    this.prompt = null;
    this.target = null;
    this.ui.fadeTo(1, 1.9, () => this.performSleep(true));
  }

  rollWeather(season, day) {
    const r = mulberry32((season * 7919 + day * 104729 + 12345) >>> 0)();
    return r < 0.26 ? 'rain' : 'sunny';
  }

  performSleep(late) {
    const st = this.state;
    const oldWeather = st.weather;
    const res = this.world.dailyUpdate(oldWeather);
    const lines = [];
    if (res.grown > 0) lines.push(`${res.grown} crop${res.grown > 1 ? 's' : ''} grew overnight.`);
    if (res.matured > 0) lines.push(`${res.matured} crop${res.matured > 1 ? 's are' : ' is'} ripe and ready to harvest!`);
    if (res.grown === 0) {
      lines.push(oldWeather === 'rain'
        ? 'The rain soaked the fields, but there was nothing growing yet.'
        : 'The fields rested quietly through the night.');
    }
    lines.push(oldWeather === 'rain' ? 'Rain watered every tilled plot for you.' : 'Remember to water your crops each day.');
    lines.push(late ? 'You stayed up far too late and woke up groggy.' : "A good night's sleep restored your energy.");

    st.day++;
    if (st.day > SEASON_DAYS) {
      st.day = 1;
      st.season = (st.season + 1) % SEASONS.length;
    }
    st.minutes = DAY_START;
    st.energy = late ? Math.round(st.maxEnergy * 0.6) : st.maxEnergy;
    st.canWater = st.canMax;
    st.weather = this.rollWeather(st.season, st.day);

    this.player.reset(SPAWN.x, SPAWN.y, SPAWN.dir);
    this.player.fishing = null;
    this.player.action = null;
    this.lateWarnStage = 0;
    this.snapCamera();
    this.updateLighting();

    this.ui.summary = { rain: oldWeather === 'rain', weather: oldWeather, lines };
    this.mode = 'summary';
    this.clearKeys();
    this.saveGame();
    this.ui.fadeTo(0, 1.8);
  }

  finishSleep() {
    if (this.mode !== 'summary') return;
    this.ui.summary = null;
    this.mode = 'play';
    this.clearKeys();
    this.ui.fadeTo(0, 1.6);
    this.updateContext();
    this.ui.toast(`Good morning! ${SEASONS[this.state.season]} · Day ${this.state.day}`, this.state.weather === 'rain' ? 'rain_cloud' : 'sun');
  }

  // ===================================================================== saves
  saveGame() {
    const data = {
      v: 1,
      savedAt: Date.now(),
      state: this.state,
      world: this.world.serialize(),
      player: { x: this.player.x, y: this.player.y, dir: this.player.dir }
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      this.ui.savedFlash = 1.6;
      return true;
    } catch (err) {
      return false;
    }
  }

  readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || !data.state) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  hasSave() { return !!this.readSave(); }

  saveInfo() {
    const data = this.readSave();
    if (!data) return null;
    const s = mergeState(data.state);
    return { season: s.season, day: s.day, gold: s.gold };
  }

  newGame() {
    this.ui.closeModal();
    this.ui.dialog = null;
    this.ui.summary = null;
    this.ui.toasts.length = 0;
    this.world.applySave({});
    this.state = makeDefaultState();
    this.player.reset(SPAWN.x, SPAWN.y, SPAWN.dir);
    this.player.fishing = null;
    this.player.action = null;
    this.lateWarnStage = 0;
    this.mode = 'play';
    this.clearKeys();
    this.updateLighting();
    this.snapCamera();
    this.audio.resume();
    this.ui.fadeTo(0, 1.4);
    this.updateStartOverlay();
    this.ui.toast('Welcome to Willowmere!', 'leaf');
    this.ui.toast('Till soil with the Hoe [1], plant seeds [6], water with the Can [2].', 'hoe');
    this.updateContext();
  }

  continueGame() {
    const data = this.readSave();
    if (!data) { this.newGame(); return; }
    this.ui.closeModal();
    this.ui.dialog = null;
    this.ui.summary = null;
    this.ui.toasts.length = 0;
    this.world.applySave(data.world || {});
    this.state = mergeState(data.state);
    const pos = data.player || SPAWN;
    const px = Number.isFinite(pos.x) ? pos.x : SPAWN.x;
    const py = Number.isFinite(pos.y) ? pos.y : SPAWN.y;
    const dir = ['up', 'down', 'left', 'right'].includes(pos.dir) ? pos.dir : SPAWN.dir;
    this.player.reset(px, py, dir);
    this.player.fishing = null;
    this.player.action = null;
    if (!this.world.canWalk(this.player.x, this.player.y)) this.player.reset(SPAWN.x, SPAWN.y, SPAWN.dir);
    this.lateWarnStage = this.state.minutes >= 24 * 60 ? 2 : this.state.minutes >= 22 * 60 ? 1 : 0;
    this.mode = 'play';
    this.clearKeys();
    this.updateLighting();
    this.snapCamera();
    this.audio.resume();
    this.ui.fadeTo(0, 1.2);
    this.updateStartOverlay();
    this.ui.toast(`Welcome back! ${SEASONS[this.state.season]} · Day ${this.state.day}`, 'leaf');
    this.updateContext();
  }

  returnToTitle() {
    this.saveGame();
    this.ui.closeModal();
    this.ui.dialog = null;
    this.ui.summary = null;
    this.player.fishing = null;
    this.player.action = null;
    this.mode = 'title';
    this.clearKeys();
    this.prompt = null;
    this.target = null;
    this.titleCamX = null;
    this.titleCamY = null;
    this.ui.fadeTo(0, 1.2);
    this.updateStartOverlay();
    this.audio.play('ui');
  }

  // ==================================================================== drawing
  drawLighting(ctx) {
    const n = this.night;
    const m = this.state.minutes;
    // golden hour wash
    const sunset = clamp(1 - Math.abs(m - 1110) / 110, 0, 1); // peaks around 18:30
    if (sunset > 0.01) {
      ctx.fillStyle = `rgba(255,138,66,${(sunset * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (n > 0.01) {
      ctx.fillStyle = `rgba(16,20,56,${(n * 0.6).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = `rgba(30,42,92,${(n * 0.2).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  drawRainTint(ctx) {
    ctx.fillStyle = 'rgba(60,80,110,0.12)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const inTitle = this.mode === 'title';
    const cam = this.cam;
    const lvl = inTitle ? 0 : this.night;

    const playerDraw = inTitle ? () => {} : () => this.player.draw(ctx, cam, this.time, this);
    const playerY = inTitle ? 1e9 : this.player.y;

    this.world.draw(ctx, cam, this.time, lvl, playerDraw, playerY);

    if (!inTitle) {
      this.world.drawButterflies(ctx, cam, this.time, lvl);
      this.drawLighting(ctx);
      this.world.drawGlows(ctx, cam, this.time, this.night);
      if (this.state.weather === 'rain') {
        this.drawRainTint(ctx);
        this.world.drawRain(ctx, this.time, this.lastDt, 1);
      }
      if (this.mode === 'play' && this.target) {
        this.world.drawTarget(ctx, cam, this.target.tx, this.target.ty, this.time, this.target.active, this.target.color);
      }
    } else {
      this.world.drawButterflies(ctx, cam, this.time, 0);
    }

    this.ui.draw(ctx, this.time);

    // pointer cursor over clickable UI regions
    const m = this.ui.mouse;
    let over = false;
    for (const b of this.ui.buttons) {
      if (m.x >= b.x && m.x < b.x + b.w && m.y >= b.y && m.y < b.y + b.h) { over = true; break; }
    }
    this.canvas.style.cursor = over ? 'pointer' : (this.mode === 'play' ? 'default' : 'default');
  }
}
