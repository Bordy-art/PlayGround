// Willowmere — canvas pixel UI: HUD, hotbar, prompts, toasts, dialogs, shops, menus and title screen.
import { R, P, cutRect, frameCut, clamp, lerp } from './util.js';
import {
  SLOTS, ITEMS, SHOPS, GOALS, SEASONS, WEATHER_NAMES, formatClock, FOOD_ORDER
} from './data.js';
import * as WC from './world_const.js';

const W = 720, H = 450;
const INK = '#3a271d', INK_SOFT = '#7a5b3f', CREAM = '#f7ebd0', GOLD = '#f2c14e', DARK = '#2a1c1c';

function panel(ctx, x, y, w, h, opt = {}) {
  x = Math.round(x); y = Math.round(y);
  const fill = opt.fill || CREAM, border = opt.border || '#4a2f23', r = opt.r ?? 3;
  if (opt.shadow !== false) {
    ctx.fillStyle = 'rgba(18,12,14,0.35)';
    cutRect(ctx, x + 3, y + 4, w, h, 'rgba(18,12,14,0.35)', r);
  }
  cutRect(ctx, x, y, w, h, border, r);
  cutRect(ctx, x + 2, y + 2, w - 4, h - 4, fill, Math.max(1, r - 1));
  if (opt.inner !== false && border !== 'rgba(0,0,0,0)') {
    frameCut(ctx, x + 4, y + 4, w - 8, h - 8, opt.innerColor || 'rgba(122,91,63,0.25)', 1, 1);
  }
  if (opt.hi !== false) {
    ctx.fillStyle = opt.hiColor || 'rgba(255,248,228,0.65)';
    ctx.fillRect(x + 5, y + 2, w - 10, 1);
  }
  if (opt.lo !== false) {
    ctx.fillStyle = 'rgba(90,60,38,0.22)';
    ctx.fillRect(x + 5, y + h - 3, w - 10, 1);
  }
}
function darkPanel(ctx, x, y, w, h, r = 2) {
  panel(ctx, x, y, w, h, { fill: 'rgba(38,27,24,0.86)', border: '#1a1110', r, shadow: true, inner: false, hiColor: 'rgba(255,238,200,0.14)', lo: false });
}
function headerBand(ctx, x, y, w, color = '#5a3a28') {
  const ww = Math.round(w);
  R(ctx, x + 4, y + 4, ww - 8, 30, color);
  R(ctx, x + 4, y + 4, ww - 8, 1, 'rgba(255,240,200,0.25)');
  R(ctx, x + 4, y + 5, ww - 8, 2, 'rgba(255,255,255,0.08)');
  R(ctx, x + 4, y + 33, ww - 8, 2, '#33201a');
  R(ctx, x + 4, y + 35, ww - 8, 1, 'rgba(255,240,200,0.16)');
}

export class UI {
  constructor(game) {
    this.game = game;
    this.buttons = [];
    this.toasts = [];
    this.mouse = { x: -99, y: -99 };
    this.dialog = null;
    this.modal = null;
    this.summary = null;
    this.fade = { a: 1, target: 0, speed: 1.6, cb: null };
    this.savedFlash = 0;
  }

  // ------------------------------------------------------------- primitives
  font(ctx, size, bold = false) { ctx.font = `${bold ? 'bold ' : ''}${size}px Silkscreen, monospace`; }
  text(ctx, s, x, y, o = {}) {
    const size = o.size || 8;
    this.font(ctx, size, o.bold);
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'top';
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 1); }
    if (o.stroke) {
      ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 3; ctx.strokeStyle = o.stroke;
      ctx.strokeText(s, Math.round(x), Math.round(y));
    }
    ctx.fillStyle = o.color || INK;
    ctx.fillText(s, Math.round(x), Math.round(y));
  }
  measure(ctx, s, size = 8, bold = false) { this.font(ctx, size, bold); return ctx.measureText(s).width; }
  wrap(ctx, text, maxW, size = 8, bold = false) {
    this.font(ctx, size, bold);
    const words = String(text).split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  hit(x, y, w, h) { const m = this.mouse; return m.x >= x && m.x < x + w && m.y >= y && m.y < y + h; }
  button(ctx, x, y, w, h, label, onClick, opt = {}) {
    const dis = !!opt.disabled;
    const hov = !dis && this.hit(x, y, w, h);
    const fill = dis ? '#d9c8a8' : hov ? (opt.primary ? '#ffe08a' : '#fff5df') : (opt.primary ? '#f2c14e' : '#f0dfb9');
    panel(ctx, x, y, w, h, { fill, border: dis ? '#8e7a62' : hov ? '#8a5a1c' : '#4a2f23', r: 2, shadow: !dis, inner: false });
    // tiny pixel shine on primary buttons
    if (!dis && opt.primary) { R(ctx, x + 4, y + 3, w - 8, 1, 'rgba(255,250,220,0.55)'); }
    this.text(ctx, label, x + w / 2, y + h / 2 + 1, { size: opt.size || 8, bold: true, align: 'center', baseline: 'middle', color: dis ? '#97846d' : opt.color || INK });
    if (!dis) this.buttons.push({ x, y, w, h, onClick });
    return hov;
  }
  keycap(ctx, x, y, key) {
    const w = Math.max(14, this.measure(ctx, key, 8, true) + 8);
    panel(ctx, x, y, w, 14, { fill: '#ffe9ad', border: '#3a2418', r: 2, shadow: false, inner: false, hi: false, lo: false });
    R(ctx, x + 3, y + 11, w - 6, 1, 'rgba(90,60,30,0.35)');
    this.text(ctx, key, x + w / 2, y + 3, { size: 8, bold: true, align: 'center', color: '#3a2418' });
    return w;
  }

  // ---------------------------------------------------------------- messages
  toast(text, icon = null) {
    this.toasts.push({ text, icon, t: 0, life: 3.1 });
    if (this.toasts.length > 6) this.toasts.shift();
  }
  openDialog(d) {
    this.dialog = { name: d.name || '', lines: d.lines || [''], i: 0, t: 0, onDone: d.onDone || null };
  }
  advanceDialog() {
    const d = this.dialog;
    if (!d) return;
    if (d.i < d.lines.length - 1) { d.i++; d.t = 0; this.game.audio.play('talk'); }
    else { const cb = d.onDone; this.dialog = null; if (cb) cb(); }
  }
  openModal(m) { this.modal = { ...m }; this.buttons = []; }
  closeModal() { this.modal = null; }
  fadeTo(target, speed = 1.6, cb = null) { this.fade.target = target; this.fade.speed = speed; this.fade.cb = cb; }

  update(dt, time) {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].t += dt;
      if (this.toasts[i].t >= this.toasts[i].life) this.toasts.splice(i, 1);
    }
    if (this.dialog) this.dialog.t += dt;
    if (this.savedFlash > 0) this.savedFlash -= dt;
    const f = this.fade;
    if (f.a < f.target) f.a = Math.min(f.target, f.a + f.speed * dt);
    else if (f.a > f.target) f.a = Math.max(f.target, f.a - f.speed * dt);
    if (Math.abs(f.a - f.target) < 0.001 && f.cb) { const cb = f.cb; f.cb = null; cb(); }
  }

  // ==================================================================== clicks
  handleClick(mx, my) {
    this.mouse.x = mx; this.mouse.y = my;
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h) {
        this.game.audio.resume();
        this.game.audio.play('ui');
        b.onClick();
        return true;
      }
    }
    return false;
  }

  // ===================================================================== draw
  draw(ctx, time) {
    const g = this.game;
    this.buttons = [];
    if (g.mode === 'title') {
      this.drawTitle(ctx, time);
      this.drawFade(ctx);
      return;
    }
    this.drawHUD(ctx, time);
    if (g.mode === 'dialog' && this.dialog) this.drawDialog(ctx, time);
    else if (g.mode === 'menu' && this.modal) this.drawModal(ctx, time);
    else if (g.mode === 'summary' && this.summary) this.drawSummary(ctx, time);
    this.drawToasts(ctx, time);
    this.drawFade(ctx);
  }
  drawFade(ctx) {
    if (this.fade.a > 0.002) {
      ctx.fillStyle = `rgba(10,10,18,${this.fade.a.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // -------------------------------------------------------------------- HUD
  drawHUD(ctx, time) {
    const g = this.game, st = g.state, icons = g.world.icons;
    const inPlay = g.mode === 'play';
    // clock
    panel(ctx, 10, 10, 186, 48);
    ctx.drawImage(icons.clock, 19, 20, 22, 22);
    this.text(ctx, formatClock(st.minutes), 47, 19, { size: 10, bold: true, color: '#3a271d' });
    this.text(ctx, `${SEASONS[st.season]} · Day ${st.day}`, 47, 35, { size: 8, color: INK_SOFT });
    ctx.drawImage(icons[st.weather === 'rain' ? 'rain_cloud' : 'sun'], 155, 17, 24, 24);

    // gold + energy
    const px = W - 10 - 178;
    panel(ctx, px, 10, 178, 48);
    ctx.drawImage(icons.coin, px + 8, 13, 20, 20);
    this.text(ctx, `${st.gold}g`, px + 32, 19, { size: 10, bold: true, color: '#8a5a1c' });
    ctx.drawImage(icons.energy, px + 9, 34, 15, 15);
    const bx = px + 30, by = 38, bw = 98, bh = 8;
    const pct = clamp(st.energy / st.maxEnergy, 0, 1);
    R(ctx, bx - 1, by - 1, bw + 2, bh + 2, '#4a2f23');
    R(ctx, bx, by, bw, bh, '#3c2b26');
    let col = pct > 0.5 ? '#6fc25c' : pct > 0.25 ? '#f0c24a' : '#e0574a';
    if (pct <= 0.25 && Math.sin(time * 8) > 0) col = '#ff8a78';
    R(ctx, bx, by, Math.round(bw * pct), bh, col);
    R(ctx, bx, by, Math.round(bw * pct), 2, 'rgba(255,255,255,0.32)');
    for (let i = 1; i < 4; i++) P(ctx, bx + Math.round(bw * i / 4), by, '#3c2b26');
    this.text(ctx, String(Math.ceil(st.energy)), bx + bw + 6, 37, { size: 8, bold: true, color: '#3a271d' });

    // goal tracker
    const active = GOALS.filter((gl) => (st.stats[gl.stat] || 0) < gl.target);
    const rows = active.slice(0, 3);
    const gw = 190, gx = W - 10 - gw, gy = 66;
    const gh = rows.length ? 26 + rows.length * 15 + 4 : 44;
    darkPanel(ctx, gx, gy, gw, gh, 2);
    ctx.drawImage(icons.star, gx + 9, gy + 7, 12, 12);
    this.text(ctx, 'VILLAGE GOALS', gx + 26, gy + 9, { size: 8, bold: true, color: '#ffe9ad' });
    R(ctx, gx + 10, gy + 21, gw - 20, 1, 'rgba(255,233,173,0.25)');
    if (!rows.length) {
      this.text(ctx, 'All goals complete!', gx + 12, gy + 30, { size: 8, color: '#c8f0a8' });
    } else {
      rows.forEach((gl, i) => {
        const ry = gy + 27 + i * 15;
        const cur = Math.min(gl.target, st.stats[gl.stat] || 0);
        // checkbox
        R(ctx, gx + 11, ry, 8, 8, '#ffe9ad'); R(ctx, gx + 13, ry + 2, 4, 4, '#2a1c1a');
        this.text(ctx, gl.text, gx + 24, ry, { size: 8, color: '#fff3d6' });
        this.text(ctx, `${cur}/${gl.target}`, gx + gw - 10, ry, { size: 8, color: '#ffd76a', align: 'right' });
      });
    }

    // hotbar + prompt
    if (inPlay) {
      const n = SLOTS.length, sw = 34, gap = 4, total = n * sw + (n - 1) * gap;
      const x0 = Math.round((W - total) / 2), y0 = 404;
      for (let i = 0; i < n; i++) {
        const sel = st.slot === i;
        const sx = x0 + i * (sw + gap), sy = y0 - (sel ? 5 : 0);
        panel(ctx, sx, sy, sw, sw, { fill: sel ? '#fff3d4' : '#e9d5ad', border: sel ? '#a86a16' : '#4a2f23', r: 2, inner: false });
        if (sel) frameCut(ctx, sx + 2, sy + 2, sw - 4, sw - 4, '#f2c14e', 2, 1);
        const slot = SLOTS[i];
        let locked = slot.id === 'rod' && !st.hasRod;
        let count = null, dim = locked;
        if (slot.id === 'seed_turnip') { count = st.seeds.turnip; if (count <= 0) dim = true; }
        if (slot.id === 'seed_radish') { count = st.seeds.radish; if (count <= 0) dim = true; }
        if (slot.id === 'can') count = st.canWater;
        ctx.globalAlpha = dim ? 0.42 : 1;
        ctx.drawImage(icons[slot.icon], sx + 7, sy + (sel ? 6 : 7), 20, 20);
        ctx.globalAlpha = 1;
        this.text(ctx, String(i + 1), sx + 3, sy + 3, { size: 8, bold: true, color: sel ? '#a86a16' : '#8a6a4a' });
        if (locked) ctx.drawImage(icons.lock, sx + sw - 13, sy + sw - 13, 11, 11);
        else if (count !== null) {
          const cs = String(count);
          const cw = this.measure(ctx, cs, 8, true);
          this.text(ctx, cs, sx + sw - 3 - cw, sy + sw - 11, { size: 8, bold: true, color: slot.id === 'can' ? '#2a6a8a' : (count <= 0 ? '#b23b32' : '#3a271d') });
        }
        this.buttons.push({ x: sx, y: sy, w: sw, h: sw, onClick: () => g.selectSlot(i) });
      }
      // selected tool name chip
      if (g.prompt) {
        const p = g.prompt;
        const tw = this.measure(ctx, p.text, 8, false);
        const kw = p.key ? this.measure(ctx, p.key, 8, true) + 12 : 0;
        const total2 = 14 + (kw ? kw + 6 : 0) + tw;
        const px0 = Math.round((W - total2) / 2), py0 = 372;
        darkPanel(ctx, px0 - 5, py0, total2 + 10, 21, 2);
        if (p.key) { this.keycap(ctx, px0, py0 + 3, p.key); }
        this.text(ctx, p.text, px0 + (kw ? kw + 6 : 0), py0 + 7, { size: 8, color: '#ffe9ad' });
      }
    }
  }

  drawToasts(ctx, time) {
    const list = this.toasts.slice(-4);
    let ty = 352;
    for (let i = list.length - 1; i >= 0; i--) {
      const t = list[i], icons = this.game.world.icons;
      const slide = t.t > 0.22 ? 1 : t.t / 0.22;
      const fade = t.life - t.t < 0.4 ? Math.max(0, (t.life - t.t) / 0.4) : 1;
      const tw = this.measure(ctx, t.text, 8, false);
      const iw = t.icon ? 18 : 0;
      const w = tw + iw + 18, x = Math.round((W - w) / 2), y = Math.round(ty - (1 - slide) * 8);
      ctx.globalAlpha = slide * fade;
      darkPanel(ctx, x, y, w, 19, 2);
      if (t.icon && icons[t.icon]) ctx.drawImage(icons[t.icon], x + 6, y + 2, 15, 15);
      this.text(ctx, t.text, x + 9 + iw, y + 6, { size: 8, color: '#fff3d6' });
      ctx.globalAlpha = 1;
      ty -= 22;
    }
  }

  // ----------------------------------------------------------------- dialog
  drawDialog(ctx, time) {
    const d = this.dialog;
    const x = 52, y = 336, w = 616, h = 100;
    darkPanel(ctx, 0, 0, 0, 0, 0); // no-op keeps ordering clear
    panel(ctx, x, y, w, h);
    // name tag
    const nw = Math.max(70, this.measure(ctx, d.name, 8, true) + 26);
    R(ctx, x + 14, y - 12, nw, 20, '#3a2418');
    R(ctx, x + 15, y - 11, nw - 2, 18, '#6b432c');
    R(ctx, x + 15, y - 11, nw - 2, 1, '#9a6a48');
    R(ctx, x + 20, y + 4, nw - 12, 4, '#f7ebd0');
    this.text(ctx, d.name, x + 26, y - 6, { size: 8, bold: true, color: '#ffe9ad' });
    // text with gentle reveal
    const full = d.lines[d.i] || '';
    const chars = Math.min(full.length, Math.floor(d.t * 70) + 2);
    const shown = full.slice(0, chars);
    const lines = this.wrap(ctx, shown, w - 48, 10, false);
    lines.slice(0, 3).forEach((ln, i) => this.text(ctx, ln, x + 24, y + 18 + i * 17, { size: 10, color: INK }));
    // continue hint
    const done = chars >= full.length;
    const hint = d.i < d.lines.length - 1 ? '[E] Next' : '[E] Done';
    if (done) {
      const blink = Math.sin(time * 5) > -0.4;
      const hw = this.measure(ctx, hint, 8, true);
      this.text(ctx, hint, x + w - 18 - hw, y + h - 20, { size: 8, bold: true, color: blink ? '#a86a16' : '#b99b6e' });
    }
    // page dots
    for (let i = 0; i < d.lines.length; i++) {
      P(ctx, x + 24 + i * 7, y + h - 13, i === d.i ? '#a86a16' : '#cdb994');
      P(ctx, x + 25 + i * 7, y + h - 13, i === d.i ? '#a86a16' : '#cdb994');
    }
    this.buttons.push({ x, y, w, h, onClick: () => this.advanceDialog() });
  }

  // ------------------------------------------------------------------ modal
  drawModal(ctx, time) {
    const m = this.modal;
    ctx.fillStyle = 'rgba(18,12,18,0.5)';
    ctx.fillRect(0, 0, W, H);
    if (m.type === 'shop') this.drawShop(ctx, time);
    else if (m.type === 'carpenter') this.drawCarpenter(ctx, time);
    else if (m.type === 'shipping') this.drawShipping(ctx, time);
    else if (m.type === 'townhall') this.drawTownhall(ctx, time);
    else if (m.type === 'pause') this.drawPause(ctx, time);
    else if (m.type === 'journal') this.drawJournal(ctx, time);
    else if (m.type === 'confirm') this.drawConfirm(ctx, time);
  }

  drawShop(ctx, time) {
    const m = this.modal, g = this.game, st = g.state, shop = SHOPS[m.shop], icons = g.world.icons;
    const n = shop.items.length;
    const w = 572, h = 42 + n * 42 + 44, x = (W - w) / 2, y = Math.round((H - h) / 2 - 4);
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#4a5f45');
    this.text(ctx, shop.title, x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    ctx.drawImage(icons.coin, x + w - 110, y + 11, 18, 18);
    this.text(ctx, `${st.gold}g`, x + w - 18, y + 15, { size: 10, bold: true, align: 'right', color: '#ffe08a' });
    shop.items.forEach((it, i) => {
      const ry = y + 42 + i * 42, rx = x + 12, rw = w - 24, rh = 38;
      const hov = this.hit(rx, ry, rw, rh);
      const owned = g.itemOwned(it);
      let canAfford = st.gold >= it.price;
      cutRect(ctx, rx, ry, rw, rh, hov ? '#b57a1e' : 'rgba(122,91,63,0.35)', 2);
      cutRect(ctx, rx + 1, ry + 1, rw - 2, rh - 2, hov ? '#fff4dc' : '#f0dfb9', 2);
      ctx.globalAlpha = owned ? 0.55 : 1;
      ctx.drawImage(icons[it.icon], rx + 10, ry + 6, 26, 26);
      ctx.globalAlpha = 1;
      this.text(ctx, it.name, rx + 46, ry + 6, { size: 9, bold: true, color: INK });
      this.text(ctx, it.desc, rx + 46, ry + 22, { size: 8, color: INK_SOFT });
      if (owned) {
        this.text(ctx, it.kind === 'can' ? 'Upgraded' : 'Owned', rx + rw - 12, ry + 14, { size: 8, bold: true, align: 'right', color: '#5d8a4a' });
      } else {
        this.text(ctx, `${it.price}g`, rx + rw - 12, ry + 6, { size: 10, bold: true, align: 'right', color: canAfford ? '#8a5a1c' : '#b23b32' });
        const ownTxt = it.kind === 'seed' ? `Have ${st.seeds[it.key]}` : it.kind === 'item' ? `Have ${st.items[it.key] || 0}` : '';
        if (ownTxt) this.text(ctx, ownTxt, rx + rw - 12, ry + 23, { size: 8, align: 'right', color: INK_SOFT });
      }
      if (!owned) this.buttons.push({ x: rx, y: ry, w: rw, h: rh, onClick: () => g.buy(m.shop, it) });
    });
    const fy = y + h - 32;
    this.text(ctx, shop.keeper + '  Click an item to buy one.', x + 18, fy + 7, { size: 8, color: INK_SOFT });
    this.button(ctx, x + w - 108, fy, 94, 24, 'Close', () => g.closeModal(), { size: 8 });
  }

  drawCarpenter(ctx, time) {
    const g = this.game, st = g.state, icons = g.world.icons, A = g.world.assets.props;
    const list = Object.keys(WC.PROJECT_META);
    const w = 584, h = 42 + list.length * 56 + 44, x = (W - w) / 2, y = Math.round((H - h) / 2 - 4);
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#8a4a2c');
    this.text(ctx, "Bram's Timberworks", x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    ctx.drawImage(icons.coin, x + w - 110, y + 11, 18, 18);
    this.text(ctx, `${st.gold}g`, x + w - 18, y + 15, { size: 10, bold: true, align: 'right', color: '#ffe08a' });
    const sprMap = { scarecrow: A.scarecrow, well: g.world.assets.well, coop: g.world.assets.coop, barn: g.world.assets.barn };
    const hired = g.world.projectsState;
    list.forEach((key, i) => {
      const meta = WC.PROJECT_META[key];
      const ry = y + 42 + i * 56, rx = x + 12, rw = w - 24, rh = 52;
      const hov = this.hit(rx, ry, rw, rh);
      cutRect(ctx, rx, ry, rw, rh, hov ? '#b57a1e' : 'rgba(122,91,63,0.35)', 2);
      cutRect(ctx, rx + 1, ry + 1, rw - 2, rh - 2, hov ? '#fff4dc' : '#f0dfb9', 2);
      // project thumbnail
      const s = sprMap[key];
      R(ctx, rx + 8, ry + 5, 50, 42, '#d9c49b'); R(ctx, rx + 8, ry + 5, 50, 1, '#b79c72'); R(ctx, rx + 8, ry + 46, 50, 1, '#b79c72');
      R(ctx, rx + 32, ry + 13, 2, 1, '#fff3d6'); R(ctx, rx + 48, ry + 13, 2, 1, '#fff3d6');
      const sc = Math.min(44 / s.w, 38 / s.h);
      const dw = Math.round(s.w * sc), dh = Math.round(s.h * sc);
      ctx.drawImage(s.c, Math.round(rx + 8 + (50 - dw) / 2), Math.round(ry + 5 + (42 - dh) / 2 + 1), dw, dh);
      this.text(ctx, meta.name, rx + 68, ry + 7, { size: 9, bold: true, color: INK });
      this.text(ctx, meta.desc, rx + 68, ry + 21, { size: 8, color: INK_SOFT });
      // cost chips
      let cx = rx + 68;
      const cost = (txt, ok) => { this.text(ctx, txt, cx, ry + 36, { size: 8, bold: true, color: ok ? '#5d7a3a' : '#b23b32' }); cx += this.measure(ctx, txt, 8, true) + 14; };
      cost(`${meta.gold}g`, st.gold >= meta.gold);
      if (meta.wood) cost(`${meta.wood} wood (have ${st.items.wood || 0})`, (st.items.wood || 0) >= meta.wood);
      if (meta.stone) cost(`${meta.stone} stone (have ${st.items.stone || 0})`, (st.items.stone || 0) >= meta.stone);
      // action
      if (hired[key]) {
        this.text(ctx, 'Built!', rx + rw - 16, ry + 22, { size: 10, bold: true, align: 'right', color: '#4a8a45' });
      } else {
        this.button(ctx, rx + rw - 100, ry + 13, 86, 26, 'Build', () => g.buildProject(key), { primary: g.canAffordProject(key), size: 8 });
      }
    });
    const fy = y + h - 32;
    this.text(ctx, 'Bram builds on your farm right away.', x + 18, fy + 7, { size: 8, color: INK_SOFT });
    this.button(ctx, x + w - 108, fy, 94, 24, 'Close', () => g.closeModal(), { size: 8 });
  }

  drawShipping(ctx, time) {
    const g = this.game, st = g.state, icons = g.world.icons;
    const items = Object.keys(ITEMS).filter((k) => (st.items[k] || 0) > 0);
    const rows = Math.max(1, Math.ceil(items.length / 2));
    const w = 588, h = 44 + Math.min(6, rows) * 33 + 48, x = (W - w) / 2, y = Math.round((H - h) / 2 - 4);
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#6a5030');
    this.text(ctx, 'Shipping Bin', x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    let totalAll = 0;
    for (const k of items) totalAll += st.items[k] * ITEMS[k].sell;
    ctx.drawImage(icons.coin, x + w - 130, y + 11, 18, 18);
    this.text(ctx, `${totalAll}g`, x + w - 18, y + 15, { size: 10, bold: true, align: 'right', color: '#ffe08a' });
    if (!items.length) {
      const msg = 'Your shipping bin is empty. Bring crops, forage, fish or extra goods here to sell!';
      this.wrap(ctx, msg, w - 80, 10).forEach((ln, i) => this.text(ctx, ln, x + 40, y + 72 + i * 18, { size: 10, color: INK_SOFT }));
    } else {
      const shown = items.slice(0, 12);
      const cw = (w - 28) / 2;
      shown.forEach((k, i) => {
        const it = ITEMS[k];
        const col = i % 2, row = Math.floor(i / 2);
        const cx = x + 12 + col * (cw + 4), cy = y + 44 + row * 33;
        const hov = this.hit(cx, cy, cw, 30);
        cutRect(ctx, cx, cy, cw, 30, hov ? '#b57a1e' : 'rgba(122,91,63,0.35)', 2);
        cutRect(ctx, cx + 1, cy + 1, cw - 2, 28, hov ? '#fff4dc' : '#f0dfb9', 2);
        ctx.drawImage(icons[it.icon], cx + 6, cy + 4, 22, 22);
        this.text(ctx, it.name, cx + 34, cy + 5, { size: 8, bold: true, color: INK });
        this.text(ctx, `${st.items[k]} × ${it.sell}g`, cx + 34, cy + 17, { size: 8, color: INK_SOFT });
        this.text(ctx, `${st.items[k] * it.sell}g`, cx + cw - 10, cy + 11, { size: 8, bold: true, align: 'right', color: '#8a5a1c' });
        this.buttons.push({ x: cx, y: cy, w: cw, h: 30, onClick: () => g.sellItem(k) });
      });
    }
    const fy = y + h - 36;
    this.text(ctx, 'Click an item to sell all of it.', x + 18, fy + 9, { size: 8, color: INK_SOFT });
    this.button(ctx, x + w - 236, fy, 128, 26, `Sell All (${totalAll}g)`, () => g.sellAll(), { primary: totalAll > 0, disabled: totalAll <= 0, size: 8 });
    this.button(ctx, x + w - 100, fy, 86, 26, 'Close', () => g.closeModal(), { size: 8 });
  }

  drawTownhall(ctx, time) {
    const g = this.game, st = g.state, icons = g.world.icons;
    const w = 584, h = 388, x = (W - w) / 2, y = 36;
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#35506a');
    this.text(ctx, 'Willowmere Town Hall', x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    this.text(ctx, 'Village Notices', x + w - 18, y + 15, { size: 8, align: 'right', color: '#cfe2f0' });
    const intro = "Welcome, farmer! Willowmere's revival is measured by the work you do. Every cleared weed, planted seed and raised roof brings the village back to life.";
    this.wrap(ctx, intro, w - 44, 8).slice(0, 2).forEach((ln, i) => this.text(ctx, ln, x + 22, y + 46 + i * 12, { size: 8, color: INK_SOFT }));

    const goalsDone = GOALS.filter((gl) => (st.stats[gl.stat] || 0) >= gl.target).length;
    const built = Object.values(g.world.projectsState).filter(Boolean).length;
    const totalSteps = GOALS.length + Object.keys(WC.PROJECT_META).length;
    const pct = clamp((goalsDone + built) / totalSteps, 0, 1);
    this.text(ctx, `Village Revival  ${Math.round(pct * 100)}%`, x + 22, y + 80, { size: 9, bold: true, color: '#35506a' });
    const bx = x + 22, by = y + 95, bw = w - 44;
    R(ctx, bx - 1, by - 1, bw + 2, 14, '#4a2f23'); R(ctx, bx, by, bw, 12, '#d9c7a3');
    const steps = 30, fill = Math.round(pct * steps);
    for (let i = 0; i < fill; i++) {
      const c = i < steps * 0.4 ? '#7fbf5f' : i < steps * 0.75 ? '#f0c24a' : '#f29a4a';
      R(ctx, bx + 2 + i * ((bw - 4) / steps), by + 2, Math.max(2, (bw - 4) / steps - 1), 8, c);
      R(ctx, bx + 2 + i * ((bw - 4) / steps), by + 2, Math.max(2, (bw - 4) / steps - 1), 2, 'rgba(255,255,255,0.3)');
    }
    // left column — record
    const lx = x + 24, ly = y + 126;
    this.text(ctx, 'VALLEY RECORD', lx, ly, { size: 8, bold: true, color: '#35506a' });
    R(ctx, lx, ly + 12, 260, 1, 'rgba(122,91,63,0.35)');
    const s = st.stats;
    const recs = [
      ['Days in the valley', st.day], ['Gold earned shipping', s.earned + 'g'], ['Crops harvested', s.harvested],
      ['Debris cleared', s.debris], ['Trees chopped', s.treesChopped], ['Boulders broken', s.rocksBroken],
      ['Fish caught', s.fishCaught], ['Projects built', built + ' / 4']
    ];
    recs.forEach(([k, v], i) => {
      this.text(ctx, k, lx, ly + 22 + i * 17, { size: 8, color: INK });
      this.text(ctx, String(v), lx + 260, ly + 22 + i * 17, { size: 8, bold: true, align: 'right', color: '#8a5a1c' });
    });
    // right column — goals
    const rx = x + 306, ryy = y + 126;
    this.text(ctx, 'VILLAGE GOALS', rx, ryy, { size: 8, bold: true, color: '#35506a' });
    R(ctx, rx, ryy + 12, 252, 1, 'rgba(122,91,63,0.35)');
    GOALS.forEach((gl, i) => {
      const cur = Math.min(gl.target, s[gl.stat] || 0), done = cur >= gl.target;
      const yy = ryy + 21 + i * 17;
      R(ctx, rx, yy, 9, 9, done ? '#5f9c4d' : '#cdbb97');
      if (done) { R(ctx, rx + 2, yy + 4, 2, 2, '#fff6dc'); R(ctx, rx + 4, yy + 2, 2, 3, '#fff6dc'); R(ctx, rx + 6, yy + 1, 1, 2, '#fff6dc'); }
      this.text(ctx, gl.text, rx + 16, yy, { size: 8, color: done ? INK_SOFT : INK });
      this.text(ctx, `${cur}/${gl.target}`, rx + 252, yy, { size: 8, bold: true, align: 'right', color: done ? '#5d8a4a' : '#8a5a1c' });
    });
    // small footer note
    this.text(ctx, 'Sleep at the farmhouse to end each day and save your story.', x + 24, y + h - 46, { size: 8, color: INK_SOFT });
    this.button(ctx, x + w - 108, y + h - 40, 92, 26, 'Close', () => g.closeModal(), { size: 8 });
  }

  drawPause(ctx, time) {
    const g = this.game, st = g.state;
    const w = 430, h = 350, x = (W - w) / 2, y = 46;
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#4a3a30');
    this.text(ctx, 'Paused', x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    this.text(ctx, `Day ${st.day} · ${st.gold}g`, x + w - 18, y + 15, { size: 8, align: 'right', color: '#ffe9ad' });
    const bx = x + (w - 250) / 2;
    let by = y + 48;
    this.button(ctx, bx, by, 250, 30, 'Resume', () => g.closeModal(), { primary: true }); by += 38;
    this.button(ctx, bx, by, 250, 30, this.savedFlash > 0 ? 'Saved!' : 'Save Game', () => { g.saveGame(); this.savedFlash = 1.6; this.toast('Game saved.'); }); by += 38;
    this.button(ctx, bx, by, 250, 30, `Sound: ${g.audio.muted ? 'Off' : 'On'}  (M)`, () => g.toggleSound()); by += 38;
    this.button(ctx, bx, by, 250, 30, 'Journal', () => { g.audio.play('ui'); g.openJournal(); }); by += 38;
    this.button(ctx, bx, by, 250, 30, 'Return to Title', () => g.returnToTitle()); by += 44;
    const tips = [
      'WASD / Arrows — walk     Space — use tool',
      'E — interact, talk, doors, harvest, fish',
      '1-8 or Q / R — choose hotbar slot',
      'H — eat food     J — journal     M — mute',
      'Sleep at your farmhouse door to end the day.'
    ];
    tips.forEach((t, i) => this.text(ctx, t, x + w / 2, by + i * 14, { size: 8, align: 'center', color: INK_SOFT }));
  }

  drawJournal(ctx, time) {
    const g = this.game, st = g.state, icons = g.world.icons;
    const w = 592, h = 392, x = (W - w) / 2, y = 30;
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#4f5a3a');
    this.text(ctx, "Farmer's Journal", x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    this.text(ctx, `${SEASONS[st.season]} · Day ${st.day}`, x + w - 18, y + 15, { size: 8, align: 'right', color: '#ffe9ad' });
    // goals
    const lx = x + 22, ly = y + 48;
    this.text(ctx, 'VILLAGE GOALS', lx, ly, { size: 8, bold: true, color: '#4f5a3a' });
    R(ctx, lx, ly + 12, 280, 1, 'rgba(122,91,63,0.35)');
    GOALS.forEach((gl, i) => {
      const cur = Math.min(gl.target, st.stats[gl.stat] || 0), done = cur >= gl.target;
      const yy = ly + 22 + i * 17;
      R(ctx, lx, yy, 9, 9, done ? '#5f9c4d' : '#cdbb97');
      if (done) { R(ctx, lx + 2, yy + 4, 2, 2, '#fff6dc'); R(ctx, lx + 4, yy + 2, 2, 3, '#fff6dc'); R(ctx, lx + 6, yy + 1, 1, 2, '#fff6dc'); }
      this.text(ctx, gl.text, lx + 16, yy, { size: 8, color: done ? INK_SOFT : INK });
      this.text(ctx, `${cur}/${gl.target}`, lx + 280, yy, { size: 8, bold: true, align: 'right', color: done ? '#5d8a4a' : '#8a5a1c' });
    });
    // record
    const rx = x + 334, ry = y + 48;
    this.text(ctx, 'VALLEY RECORD', rx, ry, { size: 8, bold: true, color: '#4f5a3a' });
    R(ctx, rx, ry + 12, 236, 1, 'rgba(122,91,63,0.35)');
    const s = st.stats;
    const recs = [['Gold earned', s.earned + 'g'], ['Crops harvested', s.harvested], ['Crops growing', [...g.world.plots.values()].filter((p) => p.crop).length], ['Projects built', Object.values(g.world.projectsState).filter(Boolean).length + ' / 4'], ['Fish caught', s.fishCaught]];
    recs.forEach(([k, v], i) => {
      this.text(ctx, k, rx, ry + 22 + i * 17, { size: 8, color: INK });
      this.text(ctx, String(v), rx + 236, ry + 22 + i * 17, { size: 8, bold: true, align: 'right', color: '#8a5a1c' });
    });
    // satchel
    const sy = y + 196;
    this.text(ctx, 'SATCHEL', x + 22, sy, { size: 8, bold: true, color: '#4f5a3a' });
    R(ctx, x + 22, sy + 12, w - 44, 1, 'rgba(122,91,63,0.35)');
    const keys = Object.keys(ITEMS).filter((k) => (st.items[k] || 0) > 0);
    if (!keys.length) this.text(ctx, 'Empty satchel — harvest, forage or fish to fill it.', x + 22, sy + 24, { size: 8, color: INK_SOFT });
    keys.slice(0, 12).forEach((k, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const cx = x + 22 + col * 138, cy = sy + 20 + row * 28;
      cutRect(ctx, cx, cy, 130, 24, 'rgba(122,91,63,0.3)', 2);
      cutRect(ctx, cx + 1, cy + 1, 128, 22, '#f0dfb9', 2);
      ctx.drawImage(icons[ITEMS[k].icon], cx + 4, cy + 3, 18, 18);
      this.text(ctx, ITEMS[k].name, cx + 26, cy + 8, { size: 8, color: INK });
      this.text(ctx, 'x' + st.items[k], cx + 124, cy + 8, { size: 8, bold: true, align: 'right', color: '#8a5a1c' });
    });
    // seeds & can summary
    this.text(ctx, `Turnip seeds: ${st.seeds.turnip}    Radish seeds: ${st.seeds.radish}    Can: ${g.state.canWater}/${st.canMax}`, x + 22, y + h - 46, { size: 8, color: INK_SOFT });
    this.button(ctx, x + w - 100, y + h - 40, 82, 26, 'Close', () => g.closeModal(), { size: 8 });
  }

  drawConfirm(ctx, time) {
    const m = this.modal, g = this.game;
    const w = 430, h = 182, x = (W - w) / 2, y = 128;
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, '#3a4a62');
    this.text(ctx, 'Turn in for the night?', x + w / 2, y + 14, { size: 11, bold: true, align: 'center', color: '#ffe9ad' });
    this.text(ctx, `It's ${formatClock(g.state.minutes)} on the farm.`, x + w / 2, y + 50, { size: 9, bold: true, align: 'center', color: INK });
    const lines = ['Watered crops will grow overnight and', 'your energy will be fully restored.'];
    lines.forEach((ln, i) => this.text(ctx, ln, x + w / 2, y + 70 + i * 14, { size: 8, align: 'center', color: INK_SOFT }));
    this.button(ctx, x + 36, y + h - 50, 160, 30, 'Not yet', () => g.closeModal(), { size: 8 });
    this.button(ctx, x + w - 196, y + h - 50, 160, 30, 'Sleep', () => g.confirmSleep(), { primary: true, size: 8 });
  }

  drawSummary(ctx, time) {
    const g = this.game, s = this.summary, icons = g.world.icons;
    ctx.fillStyle = 'rgba(18,12,18,0.55)';
    ctx.fillRect(0, 0, W, H);
    const w = 490, h = 296, x = (W - w) / 2, y = 78;
    panel(ctx, x, y, w, h);
    headerBand(ctx, x, y, w, s.rain ? '#3f5470' : '#7a5a2c');
    this.text(ctx, `${SEASONS[g.state.season]} · Day ${g.state.day}`, x + 18, y + 14, { size: 12, bold: true, color: '#ffe9ad' });
    ctx.drawImage(icons[s.rain ? 'rain_cloud' : 'sun'], x + w - 44, y + 8, 24, 24);
    this.text(ctx, WEATHER_NAMES[s.weather] || '', x + w - 54, y + 15, { size: 8, align: 'right', color: '#ffe9ad' });
    let yy = y + 56;
    s.lines.forEach((ln) => {
      const wrapped = this.wrap(ctx, ln, w - 64, 9);
      wrapped.forEach((l) => {
        R(ctx, x + 26, yy + 3, 4, 4, '#c99a4a');
        this.text(ctx, l, x + 40, yy, { size: 9, color: INK });
        yy += 18;
      });
      yy += 6;
    });
    this.button(ctx, x + (w - 200) / 2, y + h - 50, 200, 32, 'Good Morning!', () => g.finishSleep(), { primary: true, size: 9 });
  }

  // ------------------------------------------------------------------ title
  drawTitle(ctx, time) {
    const g = this.game, icons = g.world.icons;
    // soft vignette over the drifting village backdrop
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, 'rgba(14,18,42,0.55)');
    grd.addColorStop(0.45, 'rgba(14,18,42,0.18)');
    grd.addColorStop(1, 'rgba(14,18,42,0.62)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);

    // sun rays / sparkles
    for (let i = 0; i < 14; i++) {
      const px = 90 + i * 43 + Math.sin(time * 0.7 + i * 1.9) * 6;
      const py = 34 + (i * 37) % 120;
      const a = 0.25 + 0.25 * Math.sin(time * 2 + i);
      ctx.fillStyle = `rgba(255,240,190,${a.toFixed(3)})`;
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }

    // decorative crown flourish
    const cx = W / 2;
    // top & bottom pixel rules
    R(ctx, cx - 190, 36, 380, 2, 'rgba(255,233,173,0.65)'); R(ctx, cx - 190, 39, 380, 1, 'rgba(40,25,40,0.6)');
    R(ctx, cx - 150, 46, 300, 1, 'rgba(255,233,173,0.35)');
    for (const [ox, oy] of [[-190, 36], [186, 36]]) {
      R(ctx, cx + ox, 30, 4, 4, '#ffe9ad'); R(ctx, cx + ox + 9, 35, 3, 3, '#ffd76a');
      R(ctx, cx + ox - (ox < 0 ? 8 : 0) + (ox > 0 ? 8 : 0), 36, 2, 2, '#ffd76a');
    }
    // tiny leaves
    const leaf = (lx, ly, flip) => {
      R(ctx, lx, ly, 6, 3, '#8fc866'); R(ctx, lx + (flip ? -4 : 4), ly + 3, 4, 3, '#6fb05a'); P(ctx, lx + 2, ly, '#c8ee9e');
    };
    leaf(cx - 122, 62, false); leaf(cx + 116, 62, true); leaf(cx - 160, 126, false); leaf(cx + 154, 126, true);

    // title text
    this.text(ctx, 'WILLOWMERE', cx, 66, { size: 36, bold: true, align: 'center', color: '#ffe9ad', stroke: '#2a1c30', strokeW: 7, shadow: 'rgba(10,8,20,0.5)' });
    // highlight strokes on title
    this.text(ctx, 'WILLOWMERE', cx, 65, { size: 36, bold: true, align: 'center', color: '#fff3c8' });
    this.text(ctx, 'A COZY VALLEY LIFE', cx, 114, { size: 10, bold: true, align: 'center', color: '#ffd98a', stroke: '#2a1c30', strokeW: 3 });

    // ribbon line under subtitle
    R(ctx, cx - 120, 132, 240, 2, 'rgba(255,233,173,0.7)'); R(ctx, cx - 112, 135, 224, 1, 'rgba(40,25,40,0.55)');

    // subtle looping "story" card? just buttons
    const hasSave = g.hasSave();
    let by = 236;
    if (hasSave) {
      const info = g.saveInfo();
      this.text(ctx, info ? `Saved farm · ${SEASONS[info.season]} Day ${info.day} · ${info.gold}g` : 'Saved farm found', cx, by - 22, { size: 8, align: 'center', color: '#ffe9c4', stroke: 'rgba(20,12,26,0.85)', strokeW: 3 });
      this.button(ctx, cx - 115, by, 230, 34, 'Continue', () => g.continueGame(), { primary: true, size: 10 });
      by += 44;
      this.button(ctx, cx - 115, by, 230, 34, 'New Game', () => g.newGame(), { size: 10 });
    } else {
      this.button(ctx, cx - 125, by, 250, 36, 'Begin Your Story', () => g.newGame(), { primary: true, size: 10 });
    }

    // controls strip
    const cy = 402;
    darkPanel(ctx, cx - 310, cy - 8, 620, 42, 2);
    this.text(ctx, 'WASD / Arrows  walk    SPACE  use tool    E  interact   1-8  hotbar', cx, cy, { size: 8, align: 'center', color: '#ffe9ad' });
    this.text(ctx, 'H  eat    J  journal    ESC  menu    F  toggle fullscreen', cx, cy + 15, { size: 8, align: 'center', color: '#e8d5ad' });
    this.text(ctx, 'An original 16-bit farming tale', cx, 442, { size: 8, align: 'center', color: 'rgba(255,243,214,0.72)' });
  }
}
