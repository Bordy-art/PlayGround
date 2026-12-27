// Hand-pixelled village and farm props (everything except buildings and nature).
import { mkCanvas, outlineCanvas, addShadow, R, P, hash2, noise2, mulberry32, lerp, clamp, lighten, darken, mod, linePx, fillEllipsePx, strokeEllipsePx } from './util.js';
import { TRIM, TRIM_LIGHT, STONE, GLASS, drawAwning } from './building_kit.js';

function finish(c, W, base, rx = W * 0.34, ry = 3, outline = '#2a1c1e', shadow = 0.26) {
  outlineCanvas(c, outline, 110);
  if (shadow > 0) addShadow(c, W / 2, base - 1, rx, ry, shadow);
  return c;
}

// --------------------------------------------------------------- picket fences
function picket(ctx, x, topY, base, pal = null) {
  const c = pal || { dark: '#8d7d68', mid: '#d6c7a7', light: '#f0e5c8', hi: '#fff9e8' };
  // pointed tip
  P(ctx, x + 1, topY, c.hi);
  R(ctx, x, topY + 1, 3, 1, c.light); P(ctx, x + 2, topY + 1, c.mid);
  R(ctx, x, topY + 2, 3, base - topY - 2, c.mid);
  R(ctx, x, topY + 2, 1, base - topY - 2, c.light);
  R(ctx, x + 2, topY + 2, 1, base - topY - 2, c.dark);
  P(ctx, x, topY + 2, c.hi);
}

export function makeFenceH() {
  const W = 16, H = 23, base = 21;
  const { c, x: ctx } = mkCanvas(W, H);
  // rails behind pickets
  for (const ry of [base - 12, base - 7]) {
    R(ctx, 0, ry, W, 2, '#b9a988'); R(ctx, 0, ry, W, 1, '#efe3c6'); R(ctx, 0, ry + 1, W, 1, '#7e6e5a');
  }
  for (const px of [1, 6, 11]) picket(ctx, px, base - 18, base);
  // dirt shadow
  R(ctx, 1, base, 14, 1, 'rgba(30,30,25,0.22)');
  return { c, ox: W / 2, oy: base, w: W, h: H };
}
export function makeFenceV() {
  const W = 16, H = 23, base = 21;
  const { c, x: ctx } = mkCanvas(W, H);
  // short rails seen edge-on
  for (const ry of [base - 13, base - 8, base - 4]) {
    R(ctx, 3, ry, 10, 2, '#b9a988'); R(ctx, 3, ry, 10, 1, '#f0e4c7'); R(ctx, 4, ry + 1, 8, 1, '#7e6e5a');
  }
  // vertical posts
  for (const px of [5, 8]) {
    R(ctx, px, base - 19, 3, 20, '#d6c7a7'); R(ctx, px, base - 19, 1, 19, '#fff8e6'); R(ctx, px + 2, base - 19, 1, 19, '#8d7d68');
    P(ctx, px + 1, base - 20, '#fff8e6'); R(ctx, px - 0, base - 19, 3, 1, '#f2e8ce');
  }
  R(ctx, 4, base, 8, 1, 'rgba(30,30,25,0.22)');
  return { c, ox: W / 2, oy: base, w: W, h: H };
}

// --------------------------------------------------------------- lamp & bench
export function makeLamp() {
  const W = 24, H = 52, base = 48, cx = 12;
  const { c, x: ctx } = mkCanvas(W, H);
  // base plinth
  R(ctx, 7, base - 4, 10, 4, '#2a2a31'); R(ctx, 8, base - 5, 8, 2, '#3c3e48'); R(ctx, 9, base - 6, 6, 2, '#4b4e59');
  R(ctx, 8, base - 3, 8, 1, '#5b5e69'); R(ctx, 7, base - 1, 10, 1, '#1e1f25');
  // post
  R(ctx, 11, 18, 2, 30, '#2f3039');
  R(ctx, 11, 18, 1, 30, '#5a5d6a');
  for (const yy of [22, 32, 42]) { R(ctx, 9, yy, 6, 2, '#393b45'); R(ctx, 9, yy, 6, 1, '#6d7180'); P(ctx, 14, yy + 1, '#1e1f25'); }
  // scrolled bracket + flower basket
  linePx(ctx, 12, 24, 18, 24, '#3a3c46', 1); linePx(ctx, 18, 24, 18, 29, '#3a3c46', 1);
  P(ctx, 15, 25, '#5a5d6a'); P(ctx, 17, 29, '#5a5d6a');
  R(ctx, 15, 32, 7, 4, '#6b452c'); R(ctx, 15, 32, 7, 1, '#a3714a'); R(ctx, 16, 36, 5, 1, '#3e281f');
  for (let i = 0; i < 5; i++) { R(ctx, 15 + i, 30 - (i % 2), 2, 3, i % 2 ? '#4e914b' : '#6cb35a'); P(ctx, 16 + i, 30 - (i % 2), '#9fd27d'); }
  P(ctx, 16, 29, '#ff9fb6'); P(ctx, 18, 31, '#ffe070'); P(ctx, 20, 29, '#ff9fb6'); P(ctx, 19, 28, '#fff0c2');
  // lantern head
  R(ctx, 7, 11, 10, 11, '#23242c'); R(ctx, 8, 12, 8, 9, '#3d3f4b'); R(ctx, 9, 13, 6, 7, '#ffd66b');
  R(ctx, 10, 14, 4, 5, '#fff1b0'); R(ctx, 10, 14, 2, 2, '#fffbe3'); R(ctx, 9, 13, 1, 7, '#8a6a2e'); R(ctx, 15, 13, 1, 7, '#b88a36');
  R(ctx, 11, 12, 2, 9, '#2f3039'); R(ctx, 8, 19, 8, 1, '#2f3039');
  // roof cap + finial
  R(ctx, 6, 9, 12, 3, '#2b2c35'); R(ctx, 7, 8, 10, 2, '#444754'); R(ctx, 9, 6, 6, 3, '#3c3e4a'); R(ctx, 10, 6, 4, 1, '#777b8b');
  R(ctx, 11, 3, 2, 4, '#c8a358'); P(ctx, 11, 3, '#fff0b4'); R(ctx, 10, 4, 4, 1, '#e4c370');
  // little glow sparkle
  P(ctx, 10, 15, '#ffffff'); P(ctx, 14, 17, '#fff8d4');
  return { c, ox: cx, oy: base, w: W, h: H, lamp: { x: cx, y: 16, r: 64 } };
}

export function makeBench() {
  const W = 36, H = 25, base = 21, cx = 18;
  const { c, x: ctx } = mkCanvas(W, H);
  const wood = { dark: '#4d3225', mid: '#7d5436', light: '#a9764c', hi: '#d5a571' };
  const iron = { dark: '#1f2429', mid: '#363d44', light: '#5c6670' };
  // backrest slats
  for (let i = 0; i < 3; i++) {
    R(ctx, 4, 4 + i * 4, 28, 3, wood.mid); R(ctx, 4, 4 + i * 4, 28, 1, wood.hi); R(ctx, 5, 4 + i * 4 + 1, 25, 1, wood.light); R(ctx, 4, 6 + i * 4, 28, 1, wood.dark);
    for (const bx of [6, 29]) P(ctx, bx, 5 + i * 4, '#e8c789');
  }
  // iron arm rests
  R(ctx, 3, 8, 3, 11, iron.dark); R(ctx, 3, 8, 1, 10, iron.light); R(ctx, 30, 8, 3, 11, iron.dark); R(ctx, 30, 8, 1, 10, iron.light);
  R(ctx, 2, 7, 5, 2, iron.mid); R(ctx, 29, 7, 5, 2, iron.mid); R(ctx, 3, 7, 3, 1, iron.light);
  // seat slats
  R(ctx, 4, 15, 28, 4, wood.mid); R(ctx, 4, 15, 28, 1, wood.hi); R(ctx, 6, 17, 24, 1, wood.light); R(ctx, 4, 19, 28, 2, wood.dark);
  R(ctx, 3, 16, 30, 2, wood.light); P(ctx, 4, 16, wood.hi); P(ctx, 31, 16, wood.dark);
  // legs
  for (const lx of [5, 28]) {
    R(ctx, lx, 20, 3, 5, iron.dark); R(ctx, lx, 20, 1, 4, iron.mid); R(ctx, lx - 1, 24, 5, 1, iron.dark);
  }
  // edge shadow
  R(ctx, 3, base + 1, 30, 1, 'rgba(25,25,25,0.20)');
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ----------------------------------------------------------- crates & barrels
function makeCrate(seed, produce) {
  const W = 20, H = 20, base = 18, cx = 10;
  const { c, x: ctx } = mkCanvas(W, H);
  const rng = mulberry32(seed * 3 + 5);
  // crate back
  R(ctx, 2, 9, 16, 8, '#6f4a30'); R(ctx, 2, 9, 16, 1, '#a67548'); R(ctx, 3, 10, 14, 3, '#3a281e');
  // produce
  const kinds = {
    cabbage: ['#6daf58', '#9bd27b', '#3f8145', '#9ed082', '#d2efb0'],
    carrot: ['#e07a35', '#f5a253', '#a04e22', '#6fae54', '#a7d981'],
    tomato: ['#d64a45', '#f57a6a', '#972d34', '#5da14c', '#9ed27d'],
    apple: ['#e3b33f', '#f8d76c', '#b17a25', '#7eb35a', '#c4e791'],
    pumpkin: ['#e2833a', '#f6aa55', '#a95524', '#6b9a4d', '#9fc878']
  }[produce] || ['#e07a35', '#f5a253', '#a04e22', '#6fae54', '#a7d981'];
  for (let i = 0; i < 6; i++) {
    const px = 4 + (i % 3) * 5 + (rng() - 0.5) * 2, py = 5 + Math.floor(i / 3) * 4 + Math.round(rng());
    fillEllipsePx(ctx, px, py, 2.6, 2.4, kinds[2]);
    fillEllipsePx(ctx, px - 0.3, py - 0.4, 2.1, 1.9, kinds[1]);
    fillEllipsePx(ctx, px - 0.9, py - 0.9, 1.0, 0.9, kinds[4]);
    P(ctx, px + 1, py + 1, kinds[2]);
    if (produce === 'carrot') R(ctx, px, py - 4, 1, 2, kinds[3]);
    if (produce === 'tomato' || produce === 'apple' || produce === 'pumpkin') P(ctx, px + 1, py - 2, kinds[3]);
  }
  // front planks
  R(ctx, 2, 11, 16, 7, '#98683f'); R(ctx, 2, 11, 16, 1, '#d09c62'); R(ctx, 2, 14, 16, 1, '#6d492f'); R(ctx, 2, 17, 16, 1, '#4d3324');
  R(ctx, 2, 9, 2, 9, '#7b5334'); R(ctx, 16, 9, 2, 9, '#5b3d28'); P(ctx, 3, 10, '#d09c62'); P(ctx, 16, 10, '#bf8d59');
  P(ctx, 5, 12, '#3d2a20'); P(ctx, 14, 12, '#3d2a20'); P(ctx, 5, 16, '#3d2a20'); P(ctx, 14, 16, '#3d2a20');
  finish(c, W, base, 8, 2, '#2a1c1b', 0.24);
  return { c, ox: cx, oy: base, w: W, h: H };
}
function makeBarrel(seed, lidOpen = false) {
  const W = 18, H = 24, base = 21, cx = 9;
  const { c, x: ctx } = mkCanvas(W, H);
  // barrel body bulging
  for (let y = 3; y <= 20; y++) {
    const t = (y - 3) / 17;
    const bulge = Math.sin(t * Math.PI);
    const hw = 5 + bulge * 2.2;
    for (let x = -Math.floor(hw); x <= Math.floor(hw); x++) {
      const nx = x / hw;
      let col = nx < -0.35 ? '#a67245' : nx < 0.15 ? '#885a37' : nx < 0.62 ? '#6f482e' : '#513323';
      if (mod(x + 20, 3) === 0) col = nx < 0 ? '#99673e' : '#5d3c28';
      P(ctx, cx + x, y, col);
    }
  }
  // metal hoops
  for (const yy of [6, 11, 16, 20]) {
    const t = (yy - 3) / 17, hw = Math.floor(5 + Math.sin(t * Math.PI) * 2.2);
    R(ctx, cx - hw, yy, hw * 2 + 1, 1, '#3c3b3d'); R(ctx, cx - hw, yy - 1, hw * 2 + 1, 1, '#8b8d8c'); P(ctx, cx - hw + 1, yy - 1, '#c8cac6'); P(ctx, cx + hw - 1, yy, '#242528');
  }
  // top
  fillEllipsePx(ctx, cx, 4, 7, 3.2, '#2c1f1c'); fillEllipsePx(ctx, cx, 3.7, 6, 2.6, '#a06c42'); fillEllipsePx(ctx, cx - 1, 3.3, 3.5, 1.4, '#c58f59'); P(ctx, cx - 2, 3, '#e3b47c');
  if (lidOpen) { fillEllipsePx(ctx, cx, 4, 5, 2.2, '#33241e'); }
  finish(c, W, base, 8, 2.5, '#2a1c1b', 0.26);
  return { c, ox: cx, oy: base, w: W, h: H };
}
function makeSack(seed) {
  const W = 16, H = 20, base = 18, cx = 8;
  const { c, x: ctx } = mkCanvas(W, H);
  fillEllipsePx(ctx, cx, 12, 6, 6, '#b79b71'); fillEllipsePx(ctx, cx - 0.6, 11, 5, 4.8, '#dcc59a'); fillEllipsePx(ctx, cx - 1.5, 10, 2.8, 2.6, '#f0dfb9');
  fillEllipsePx(ctx, cx, 16, 6.4, 2.5, '#8e7553'); R(ctx, 5, 16, 7, 1, '#b0966d');
  // tied neck
  R(ctx, 6, 4, 4, 3, '#c6ad82'); R(ctx, 5, 4, 6, 1, '#8d724e'); R(ctx, 5, 5, 6, 1, '#d9b779'); P(ctx, 7, 3, '#ead8b1'); P(ctx, 9, 3, '#ead8b1');
  // little leaf stamp
  P(ctx, 7, 12, '#6f8f54'); P(ctx, 8, 11, '#7fa262'); P(ctx, 9, 12, '#6f8f54'); P(ctx, 8, 13, '#8b6c49');
  finish(c, W, base, 7, 2, '#2a201c', 0.24);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ------------------------------------------------------------------ furniture
export function makeCafeTable(seed = 1) {
  const W = 42, H = 54, base = 48, cx = 21;
  const { c, x: ctx } = mkCanvas(W, H);
  const stripeA = { dark: '#a94e66', mid: '#d6778c', light: '#f19caf', hi: '#ffc9d4' };
  const stripeB = { dark: '#c3a77c', mid: '#efdfbf', light: '#fff4dd', hi: '#fffaf0' };
  // parasol pole
  R(ctx, 20, 8, 2, 22, '#6b4a33'); R(ctx, 20, 8, 1, 21, '#b58a5e');
  // canopy — scalloped dome with alternating wedges
  const cy = 15, rx = 20, ry = 10;
  for (let y = cy - ry; y <= cy + 4; y++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      const v = dx * dx + dy * dy;
      if (y < cy) { if (v > 1) continue; } else { if (Math.abs(dx) > 1 || y > cy + 3 - Math.abs(dx) * 1.5) continue; }
      const wedge = Math.floor((Math.atan2(dy * 0.5, dx) + Math.PI) / (Math.PI / 5));
      const pal = wedge % 2 === 0 ? stripeA : stripeB;
      let col = pal.mid;
      if (dy < -0.35 || dx < -0.4) col = pal.light;
      if (dy < -0.7) col = pal.hi;
      if (dy > 0.35) col = pal.dark;
      if (dx > 0.45 && dy > -0.2) col = pal.dark;
      P(ctx, x, y, col);
    }
  }
  // scalloped valance
  for (let x = cx - rx + 1; x < cx + rx; x += 7) {
    R(ctx, x, cy + 3, 5, 2, (Math.floor((x - cx + rx) / 7) % 2 === 0) ? stripeA.mid : stripeB.mid);
    P(ctx, x + 2, cy + 5, (Math.floor((x - cx + rx) / 7) % 2 === 0) ? stripeA.dark : stripeB.dark);
  }
  // finial
  R(ctx, 20, 3, 2, 4, '#d5ad58'); P(ctx, 20, 3, '#fff1b5');
  // table
  fillEllipsePx(ctx, cx, 32, 13, 5, '#5b3d2a'); fillEllipsePx(ctx, cx, 31, 13, 5, '#f0dfbc'); fillEllipsePx(ctx, cx, 31, 11.5, 4, '#fbf0d8');
  R(ctx, cx - 12, 32, 25, 2, '#c9a877'); R(ctx, cx - 1, 34, 3, 10, '#6b4a33'); R(ctx, cx - 1, 34, 1, 9, '#a67954');
  R(ctx, cx - 6, 44, 13, 2, '#5b3d2a'); R(ctx, cx - 6, 44, 13, 1, '#96704d');
  // tea set & cake on top
  R(ctx, cx - 6, 27, 4, 3, '#fff7e9'); R(ctx, cx - 6, 27, 4, 1, '#e1c9a7'); P(ctx, cx - 2, 28, '#fff7e9'); P(ctx, cx - 5, 28, '#c47d5e');
  fillEllipsePx(ctx, cx + 4, 29, 4, 2.2, '#fff3df'); R(ctx, cx + 3, 26, 3, 2, '#f2a8bd'); P(ctx, cx + 3, 25, '#e5546b'); P(ctx, cx + 3, 26, '#fff8ef');
  R(ctx, cx - 2, 22, 1, 5, '#ffe6a3'); P(ctx, cx - 2, 22, '#fff6cd');
  // chairs peeking out
  for (const [chx, dir] of [[6, 1], [30, -1]]) {
    R(ctx, chx, 28, 6, 4, '#915f3d'); R(ctx, chx, 28, 6, 1, '#d09c68'); R(ctx, chx + 1, 32, 1, 12, '#5d3e2b'); R(ctx, chx + 4, 32, 1, 12, '#5d3e2b');
    R(ctx, chx, 36, 6, 3, '#b37e52'); R(ctx, chx, 36, 6, 1, '#e2b580'); R(ctx, chx + 1, 39, 1, 5, '#4a3024'); R(ctx, chx + 4, 39, 1, 5, '#4a3024');
    R(ctx, chx + 1, 32, 4, 1, '#7b5236');
  }
  finish(c, W, base, 18, 3, '#2a1c1e', 0.24);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeNoticeBoard() {
  const W = 28, H = 38, base = 34, cx = 14;
  const { c, x: ctx } = mkCanvas(W, H);
  // posts
  for (const px of [5, 21]) { R(ctx, px, 12, 3, 22, '#5b3d2a'); R(ctx, px, 12, 1, 21, '#9a6d47'); R(ctx, px, 12, 3, 1, '#c49361'); }
  // board
  R(ctx, 2, 8, 24, 18, '#3b261e'); R(ctx, 3, 9, 22, 16, '#a57348'); R(ctx, 4, 10, 20, 14, '#c79a65'); R(ctx, 4, 10, 20, 1, '#e6bf8d');
  for (let yy = 13; yy < 24; yy += 3) R(ctx, 4, yy, 20, 1, '#b18454');
  // pinned notes
  const notes = [[5, 11, 6, 7, '#fff1d0'], [12, 12, 5, 6, '#ffe7a2'], [17, 11, 6, 8, '#f4d3d6'], [7, 19, 5, 4, '#d9e7d2'], [13, 19, 8, 4, '#fff4da']];
  for (const [nx, ny, nw, nh, col] of notes) {
    R(ctx, nx, ny, nw, nh, col); R(ctx, nx, ny + nh - 1, nw, 1, '#b6966e'); P(ctx, nx + Math.floor(nw / 2), ny, '#b94a45');
    for (let ly = ny + 2; ly < ny + nh - 1; ly += 2) R(ctx, nx + 1, ly, nw - 2, 1, '#8f7356');
  }
  // little roof
  R(ctx, 0, 4, 28, 4, '#7a332c'); R(ctx, 1, 3, 26, 2, '#a64c3a'); R(ctx, 2, 2, 24, 2, '#c86346'); R(ctx, 3, 2, 20, 1, '#e58a5c'); R(ctx, 0, 8, 28, 1, '#3e2321');
  for (let tx = 3; tx < 26; tx += 5) P(ctx, tx, 6, '#5c2a28');
  finish(c, W, base, 11, 2.5, '#2a1c1e', 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeSignpost() {
  const W = 24, H = 30, base = 26, cx = 12;
  const { c, x: ctx } = mkCanvas(W, H);
  R(ctx, 11, 8, 3, 17, '#6f4a31'); R(ctx, 11, 8, 1, 16, '#ad7c50'); R(ctx, 13, 8, 1, 16, '#4a3224');
  R(ctx, 10, 23, 5, 2, '#5c3e2b'); R(ctx, 11, 23, 3, 1, '#8e6543');
  // arrow board pointing right
  R(ctx, 2, 4, 17, 8, '#3a2720'); R(ctx, 3, 5, 15, 6, '#c08c55'); R(ctx, 3, 5, 15, 1, '#e8bd85'); R(ctx, 3, 10, 15, 1, '#94673d');
  R(ctx, 19, 6, 2, 4, '#c08c55'); P(ctx, 21, 7, '#3a2720'); P(ctx, 21, 8, '#3a2720'); R(ctx, 19, 5, 2, 1, '#3a2720'); R(ctx, 19, 10, 2, 1, '#3a2720');
  // leaf / arrow painted
  R(ctx, 6, 8, 9, 1, '#5b3c26'); P(ctx, 15, 7, '#5b3c26'); P(ctx, 15, 9, '#5b3c26'); P(ctx, 16, 8, '#5b3c26');
  // grass at foot
  P(ctx, 8, 25, '#4f8f47'); P(ctx, 9, 24, '#73b25a'); P(ctx, 16, 25, '#4f8f47'); P(ctx, 15, 24, '#73b25a');
  finish(c, W, base, 7, 2.5, '#2a1c1e', 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makePlanter(seed = 1, style = 'stone') {
  const W = 28, H = 25, base = 22, cx = 14;
  const { c, x: ctx } = mkCanvas(W, H);
  const rng = mulberry32(seed * 13 + 5);
  if (style === 'wood') {
    R(ctx, 3, 13, 22, 8, '#6d4932'); R(ctx, 4, 13, 20, 2, '#a67449'); R(ctx, 4, 16, 20, 1, '#8b5c3a'); R(ctx, 4, 19, 20, 2, '#4b3123');
    R(ctx, 3, 12, 3, 9, '#805637'); R(ctx, 22, 12, 3, 9, '#553827'); P(ctx, 4, 13, '#c08d5b');
  } else {
    R(ctx, 2, 13, 24, 9, '#4d4944'); R(ctx, 3, 13, 22, 8, '#969186'); R(ctx, 4, 14, 20, 2, '#c4bdab'); R(ctx, 5, 15, 18, 1, '#ded7c4');
    R(ctx, 24, 15, 2, 6, '#716c63'); R(ctx, 3, 20, 22, 2, '#6f6a62'); R(ctx, 4, 21, 20, 1, '#4f4b47');
    for (let sx = 5; sx < 24; sx += 6) P(ctx, sx, 18, '#6d685f');
  }
  // dark soil
  R(ctx, 4, 12, 20, 3, '#3e2d23'); R(ctx, 5, 12, 18, 1, '#5f4533');
  // foliage + flowers
  const leaf = ['#2f6b3e', '#468c48', '#67ad57', '#92ce76'];
  for (let i = 0; i < 15; i++) {
    const px = 4 + Math.floor(rng() * 20), py = 7 + Math.floor(rng() * 6);
    R(ctx, px, py, 2, 3, leaf[Math.floor(rng() * 3)]); P(ctx, px, py, leaf[3]);
  }
  const blooms = [['#ff9fb4', '#f27c9b', '#ffd6e0'], ['#ffe071', '#f2b63e', '#fff4bd'], ['#fff7e8', '#eadcc0', '#ffffff'], ['#c4a6ee', '#9d7bd8', '#e6d8fa']];
  for (let i = 0; i < 9; i++) {
    const px = 5 + Math.floor(rng() * 16), py = 4 + Math.floor(rng() * 6);
    const b = blooms[Math.floor(rng() * blooms.length)];
    R(ctx, px, py, 2, 2, b[1]); P(ctx, px, py, b[2]); P(ctx, px + 1, py + 1, b[0]);
    if (i % 3 === 0) P(ctx, px, py + 2, leaf[0]);
  }
  // trailing leaves over the rim
  for (let i = 0; i < 4; i++) { const px = 5 + i * 5 + Math.floor(rng() * 2); R(ctx, px, 13, 2, 2 + Math.floor(rng() * 3), leaf[i % 3]); P(ctx, px, 13, leaf[3]); }
  finish(c, W, base, 12, 2.5, '#2a1c1e', 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeScarecrow() {
  const W = 28, H = 48, base = 44, cx = 14;
  const { c, x: ctx } = mkCanvas(W, H);
  // pole
  R(ctx, 13, 16, 2, 28, '#6b472e'); R(ctx, 13, 16, 1, 27, '#a1734a');
  // crossbar arms
  R(ctx, 3, 22, 22, 2, '#7a5235'); R(ctx, 3, 22, 22, 1, '#b27f51'); P(ctx, 2, 22, '#3d281f'); P(ctx, 25, 22, '#3d281f');
  // plaid shirt body
  R(ctx, 8, 21, 12, 14, '#b54a3c'); R(ctx, 8, 21, 12, 2, '#d76b54');
  for (let yy = 24; yy < 34; yy += 4) R(ctx, 8, yy, 12, 1, '#7e2e2d');
  for (let xx = 10; xx < 20; xx += 4) R(ctx, xx, 22, 1, 12, '#7e2e2d');
  R(ctx, 9, 24, 1, 8, '#e88b6e'); P(ctx, 18, 32, '#6b2627');
  // patched overall / belt
  R(ctx, 8, 34, 12, 4, '#3e5474'); R(ctx, 8, 34, 12, 1, '#63799c'); P(ctx, 10, 36, '#e4c25e'); P(ctx, 17, 36, '#e4c25e');
  // straw hands poking out
  for (const dir of [-1, 1]) { for (let k = 0; k < 3; k++) { P(ctx, cx + dir * (11 + k), 22 - (k === 1 ? 1 : 0), '#e7c35e'); P(ctx, cx + dir * (11 + k), 24 + (k === 1 ? 1 : 0), '#c79a3e'); } }
  // straw neck / fringe
  for (let i = 0; i < 7; i++) { P(ctx, 8 + i * 2, 21, '#f2d276'); P(ctx, 8 + i * 2, 20 - (i % 2), '#d2a94b'); }
  // burlap sack head
  fillEllipsePx(ctx, cx, 13, 7, 7.2, '#c9a263'); fillEllipsePx(ctx, cx - 0.5, 12, 6.2, 6.2, '#e7c686');
  R(ctx, 10, 10, 2, 2, '#3c2a23'); R(ctx, 16, 10, 2, 2, '#3c2a23'); P(ctx, 10, 10, '#fff3d6'); P(ctx, 16, 10, '#fff3d6');
  R(ctx, 12, 14, 4, 1, '#8e3b32'); P(ctx, 11, 13, '#b35a43'); P(ctx, 16, 13, '#b35a43'); R(ctx, 13, 15, 2, 2, '#8e3b32');
  // stitched smile & patch
  P(ctx, 9, 14, '#9d7a4e'); P(ctx, 18, 15, '#9d7a4e'); R(ctx, 15, 17, 2, 1, '#9d7a4e');
  // straw hat
  fillEllipsePx(ctx, cx, 7, 11, 2.8, '#a87a3c'); fillEllipsePx(ctx, cx, 6.4, 11, 2.4, '#d9b260'); R(ctx, 9, 1, 10, 6, '#c89d4d'); R(ctx, 9, 1, 10, 1, '#f0d287'); R(ctx, 9, 5, 10, 2, '#8e3f33'); R(ctx, 9, 5, 10, 1, '#bd5a47'); P(ctx, 11, 2, '#f6e1a2');
  R(ctx, 10, 0, 8, 1, '#8f6b37');
  // bind at the base
  P(ctx, 10, 43, '#4f8f47'); P(ctx, 9, 42, '#75b45c'); P(ctx, 17, 43, '#4f8f47'); P(ctx, 18, 42, '#75b45c');
  finish(c, W, base, 9, 2.5, '#2a1c1e', 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeFlowerBed(seed = 1) {
  const W = 28, H = 25, base = 22, cx = 14;
  const { c, x: ctx } = mkCanvas(W, H);
  const rng = mulberry32(seed * 17 + 2);
  // soil mound
  R(ctx, 2, 17, 24, 4, '#4b3324'); R(ctx, 3, 16, 22, 2, '#6a4a31'); R(ctx, 4, 16, 20, 1, '#8a6442');
  // little stone border
  for (let x = 1; x < 27; x += 5) { R(ctx, x, 20, 4, 2, '#a7a08f'); P(ctx, x, 20, '#ddd5c0'); P(ctx, x + 3, 21, '#6d685e'); }
  // flowers
  const kinds = [['#ff8fa3', '#f06c8d', '#ffd4de'], ['#ffdf6e', '#eeb43e', '#fff5b5'], ['#f9f1df', '#e2d2b3', '#ffffff'], ['#bb9ce8', '#9875d1', '#e3d3f9'], ['#ef765f', '#d2544e', '#ffb39e']];
  for (let i = 0; i < 10; i++) {
    const px = 3 + Math.floor(rng() * 21), py = 9 + Math.floor(rng() * 6);
    const h = 16 - py;
    R(ctx, px + 1, py + 2, 1, Math.max(1, h), i % 2 ? '#3f8144' : '#55994d');
    if (i % 2 === 0) { P(ctx, px, py + 4, '#78b95e'); P(ctx, px + 2, py + 5, '#64a954'); }
    const b = kinds[Math.floor(rng() * kinds.length)];
    R(ctx, px, py, 3, 2, b[1]); P(ctx, px, py, b[2]); P(ctx, px + 1, py - 1, b[2]); P(ctx, px + 2, py + 1, b[0]); P(ctx, px + 1, py + 2, b[0]);
    if (i % 3 === 0) { P(ctx, px + 1, py, '#ffe680'); }
  }
  // leaves cluster
  for (let i = 0; i < 12; i++) { const px = 3 + Math.floor(rng() * 22), py = 14 + Math.floor(rng() * 4); P(ctx, px, py, i % 3 ? '#397640' : '#6fb05a'); P(ctx, px + 1, py, '#4f944b'); }
  finish(c, W, base, 12, 2.5, '#2a1c1e', 0.24);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeMailbox() {
  const W = 16, H = 26, base = 22, cx = 8;
  const { c, x: ctx } = mkCanvas(W, H);
  R(ctx, 7, 11, 2, 10, '#6a4730'); R(ctx, 7, 11, 1, 9, '#a07148'); R(ctx, 6, 20, 4, 2, '#4d3425');
  // rounded box
  R(ctx, 1, 4, 14, 8, '#3d4a54'); R(ctx, 2, 3, 12, 2, '#5d6f7a'); R(ctx, 2, 4, 12, 7, '#506570'); R(ctx, 2, 4, 12, 2, '#738b93');
  R(ctx, 3, 4, 5, 1, '#9ab4b8'); R(ctx, 2, 10, 12, 1, '#2c3942'); R(ctx, 12, 5, 2, 5, '#3c4e59');
  // front flap & flag
  R(ctx, 4, 6, 8, 3, '#2f3e48'); R(ctx, 5, 6, 6, 1, '#7e98a0'); P(ctx, 8, 8, '#e7c35d');
  R(ctx, 13, 2, 1, 7, '#b84a45'); R(ctx, 13, 2, 4, 3, '#e1655a'); P(ctx, 14, 2, '#ffb6a3'); R(ctx, 17 - 1, 2, 1, 2, '#b84a45');
  P(ctx, 3, 5, '#cce0e2');
  finish(c, W, base, 6, 2, '#2a1c1e', 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function makeShippingBin() {
  const W = 34, H = 30, base = 26, cx = 17;
  const { c, x: ctx } = mkCanvas(W, H);
  // lid propped slightly open
  R(ctx, 2, 6, 30, 5, '#4a2f24'); R(ctx, 3, 5, 28, 4, '#8a5a3c'); R(ctx, 3, 5, 28, 1, '#c89262'); R(ctx, 4, 7, 26, 1, '#a87550');
  R(ctx, 2, 10, 30, 3, '#2a1c1a');
  // inside dark gap
  R(ctx, 4, 13, 26, 3, '#241815');
  // body planks
  R(ctx, 2, 15, 30, 11, '#7a5034'); R(ctx, 3, 15, 28, 9, '#96643f');
  for (let xx = 4; xx < 31; xx += 7) { R(ctx, xx, 15, 1, 10, '#6b462f'); R(ctx, xx + 1, 15, 1, 9, '#ac7a51'); }
  R(ctx, 2, 23, 30, 3, '#5f4030'); R(ctx, 2, 24, 30, 1, '#3c2921');
  // iron straps & latch
  for (const xx of [5, 26]) { R(ctx, xx, 14, 3, 12, '#35373c'); R(ctx, xx, 14, 1, 11, '#777b80'); P(ctx, xx + 1, 16, '#c7cccb'); P(ctx, xx + 1, 22, '#8f9597'); }
  R(ctx, 14, 16, 6, 5, '#d0a54a'); R(ctx, 15, 17, 4, 3, '#f1cf72'); P(ctx, 16, 18, '#5b3c21'); P(ctx, 17, 18, '#5b3c21');
  // little leaf emblem on side
  P(ctx, 11, 19, '#d9e8b5'); P(ctx, 12, 18, '#f0f8d0');
  // grass tufts at the foot
  P(ctx, 1, 25, '#5d9c4f'); P(ctx, 2, 24, '#84c165'); P(ctx, 32, 25, '#4f8c48'); P(ctx, 31, 24, '#7ab65e');
  finish(c, W, base, 15, 2.5, '#2a1c1e', 0.26);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// -------------------------------------------------------------- bridge railings
export function makeBridgeRail(length = 148) {
  const W = length, H = 24, base = 20;
  const { c, x: ctx } = mkCanvas(W, H);
  const wood = { dark: '#4a2f23', mid: '#7a5035', light: '#a47149', hi: '#d1a170' };
  // stone end posts
  for (const px of [2, W - 12]) {
    R(ctx, px, 4, 10, 17, '#4d4b47'); R(ctx, px + 1, 3, 8, 17, '#989287'); R(ctx, px + 1, 3, 8, 2, '#cbc4b1'); R(ctx, px + 2, 5, 3, 4, '#b9b2a0'); R(ctx, px + 7, 7, 1, 12, '#6f6b63');
    R(ctx, px - 1, 2, 12, 3, '#b0a996'); R(ctx, px - 1, 2, 12, 1, '#e2dac5'); R(ctx, px - 1, 4, 12, 1, '#5b5751');
    R(ctx, px + 4, 6, 2, 2, '#5e5a52');
  }
  // posts
  for (let px = 16; px < W - 14; px += 24) {
    R(ctx, px, 5, 4, 16, wood.dark); R(ctx, px, 5, 2, 16, wood.mid); R(ctx, px, 5, 1, 15, wood.hi); R(ctx, px - 1, 4, 6, 2, wood.light); P(ctx, px - 1, 5, wood.dark); P(ctx, px + 4, 5, wood.dark);
    P(ctx, px + 1, 7, '#e8c38e');
  }
  // top & mid rails
  for (const [ry, th] of [[8, 3], [15, 2]]) {
    R(ctx, 10, ry, W - 20, th, wood.dark); R(ctx, 10, ry, W - 20, 1, wood.hi); R(ctx, 10, ry + 1, W - 20, th - 1, wood.light);
    for (let px = 12; px < W - 12; px += 24) P(ctx, px, ry + 1, wood.dark);
  }
  // plank cross-shadow at foot
  R(ctx, 12, base - 1, W - 24, 2, 'rgba(25,20,20,0.22)');
  finish(c, W, base, W * 0.45, 2.5, '#2a1c1e', 0.2);
  return { c, ox: W / 2, oy: base, w: W, h: H };
}

// ------------------------------------------------------------------- rowboat
export function makeRowboat() {
  const W = 48, H = 26, cx = 24, baseY = 18;
  const { c, x: ctx } = mkCanvas(W, H);
  // hull
  for (let y = 6; y <= 17; y++) {
    const t = (y - 6) / 11;
    const half = Math.round(Math.sin(Math.min(1, t * 0.75 + 0.12) * Math.PI) * 21);
    for (let x = -half; x <= half; x++) {
      let col = x < -half + 4 ? '#a85740' : x < half * 0.2 ? '#c96a4e' : x < half - 3 ? '#a34c3b' : '#763428';
      if (y > 13) col = x < 0 ? '#8a3d31' : '#6b2c25';
      if (y === 6) col = '#e8a676';
      P(ctx, cx + x, y, col);
    }
  }
  // inner dark & thwarts
  fillEllipsePx(ctx, cx, 8, 17, 3.6, '#4a2a22'); fillEllipsePx(ctx, cx, 8.3, 15.5, 2.8, '#7c4a35');
  R(ctx, 8, 8, 4, 3, '#c18b5c'); R(ctx, 20, 9, 5, 3, '#c18b5c'); R(ctx, 34, 8, 4, 3, '#c18b5c');
  P(ctx, 9, 8, '#e0b281'); P(ctx, 21, 9, '#e0b281'); P(ctx, 35, 8, '#e0b281');
  // oars
  linePx(ctx, 13, 3, 28, 14, '#5f412e', 1); R(ctx, 11, 2, 4, 2, '#c6935d'); P(ctx, 11, 2, '#e6bb83');
  linePx(ctx, 30, 4, 19, 13, '#6d4a33', 1); R(ctx, 29, 2, 4, 2, '#c6935d'); P(ctx, 30, 2, '#e6bb83');
  // ropes & tiny leaf
  P(ctx, 5, 9, '#e8d4a8'); P(ctx, 6, 10, '#c9b283'); P(ctx, 40, 10, '#e8d4a8');
  R(ctx, cx - 8, 14, 2, 2, '#e3c589'); R(ctx, cx + 7, 15, 2, 1, '#d4b57c');
  finish(c, W, baseY, 18, 3, '#2a1c1e', 0.2);
  return { c, ox: cx, oy: baseY, w: W, h: H };
}

// ------------------------------------------------------- town garden vegetables
export function makeGardenVeg(type, seed = 1) {
  const W = 22, H = 28, cx = 11, base = 25;
  const { c, x: ctx } = mkCanvas(W, H);
  if (type === 'cabbage') {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, rx = 8, ry = 6;
      const lx = cx + Math.cos(a) * 5, ly = 15 + Math.sin(a) * 3.5;
      fillEllipsePx(ctx, lx, ly, rx * 0.62, ry * 0.7, '#3f8748'); fillEllipsePx(ctx, lx - 0.6, ly - 0.6, rx * 0.5, ry * 0.55, '#64aa58');
      P(ctx, lx - 2, ly - 2, '#9bd27a');
    }
    fillEllipsePx(ctx, cx, 18, 9, 8, '#2f6f43'); fillEllipsePx(ctx, cx, 17.5, 8, 7, '#5fa356'); fillEllipsePx(ctx, cx - 1.4, 16.6, 5.8, 5, '#84c26c'); fillEllipsePx(ctx, cx - 2, 15.5, 3.2, 2.6, '#b3df94');
    // leaf veins
    linePx(ctx, cx - 5, 19, cx - 1, 15, '#4a8e4d'); linePx(ctx, cx + 1, 14, cx + 5, 18, '#3d7f47'); linePx(ctx, cx - 6, 15, cx - 1, 17, '#3d7f47'); linePx(ctx, cx + 1, 18, cx + 6, 15, '#4a8e4d');
    R(ctx, cx - 6, 23, 12, 2, '#356d40'); R(ctx, cx - 5, 24, 10, 1, '#275535');
  } else if (type === 'pumpkin') {
    // trailing leaves
    for (let i = 0; i < 6; i++) { const lx = 2 + (i * 3.4) % 18, ly = 18 + (i % 3) * 2; fillEllipsePx(ctx, lx, ly, 3.6, 2.6, i % 2 ? '#4a8b46' : '#60a050'); P(ctx, lx - 1, ly - 1, '#9ad178'); }
    fillEllipsePx(ctx, cx, 19.5, 8.8, 6.4, '#9f4a20'); fillEllipsePx(ctx, cx, 19, 8.2, 5.9, '#dd7c34'); fillEllipsePx(ctx, cx - 2, 18.2, 3.8, 4.2, '#f29c46'); fillEllipsePx(ctx, cx - 3, 17.2, 1.6, 2.2, '#ffc274');
    // ribs
    for (const rx of [-4, 0, 4]) { for (let y = 15; y <= 24; y++) { if (Math.abs(y - 19.5) < 5) P(ctx, cx + rx, y, rx === 0 ? '#b85c27' : rx < 0 ? '#c4662a' : '#a44c24'); } }
    R(ctx, cx + 1, 12, 2, 4, '#5a7a3e'); R(ctx, cx + 1, 12, 1, 3, '#8aa85f'); P(ctx, cx + 3, 12, '#6d9750'); P(ctx, cx - 1, 13, '#7d5742');
  } else if (type === 'sunflower') {
    R(ctx, cx, 13, 2, 12, '#4c8e48'); R(ctx, cx, 13, 1, 12, '#7bb85f');
    fillEllipsePx(ctx, cx - 3, 19, 4, 2.2, '#4f9148'); fillEllipsePx(ctx, cx + 4, 21, 4, 2.2, '#5da14f'); P(ctx, cx - 5, 18, '#8cc76e'); P(ctx, cx + 6, 20, '#8cc76e');
    // big smiling flower face
    fillEllipsePx(ctx, cx, 9, 7.2, 7.2, '#d99a22'); fillEllipsePx(ctx, cx, 9, 6.6, 6.6, '#ffd23f');
    for (let k = 0; k < 12; k++) { const a = k * 0.5236; const px = cx + Math.cos(a) * 6.4, py = 9 + Math.sin(a) * 6.4; R(ctx, px, py, 2, 2, k % 2 ? '#ffe57a' : '#f5b42e'); }
    fillEllipsePx(ctx, cx, 9.3, 3.6, 3.6, '#6a4228'); P(ctx, cx - 1, 8, '#9e6b3d'); P(ctx, cx + 1, 8, '#9e6b3d'); P(ctx, cx - 1, 10, '#3f2519'); P(ctx, cx + 1, 10, '#3f2519'); P(ctx, cx, 11, '#3f2519');
  }
  finish(c, W, base, 7, 2.4, '#1f2a25', 0.26);
  return { c, ox: cx, oy: base, w: W, h: H };
}

export function buildProps() {
  const p = {};
  p.fenceH = makeFenceH();
  p.fenceV = makeFenceV();
  p.lamp = makeLamp();
  p.bench = makeBench();
  p.crateCabbage = makeCrate(1, 'cabbage');
  p.crateCarrot = makeCrate(2, 'carrot');
  p.crateTomato = makeCrate(3, 'tomato');
  p.crateApple = makeCrate(4, 'apple');
  p.cratePumpkin = makeCrate(5, 'pumpkin');
  p.barrel = makeBarrel(1, false);
  p.barrelOpen = makeBarrel(2, true);
  p.sack = makeSack(1);
  p.cafeTable0 = makeCafeTable(1);
  p.noticeBoard = makeNoticeBoard();
  p.signpost = makeSignpost();
  p.planterStone = makePlanter(1, 'stone');
  p.planterWood = makePlanter(2, 'wood');
  p.planterStone2 = makePlanter(3, 'stone');
  p.scarecrow = makeScarecrow();
  p.flowerBed = makeFlowerBed(1);
  p.flowerBed2 = makeFlowerBed(4);
  p.mailbox = makeMailbox();
  p.shippingBin = makeShippingBin();
  p.bridgeRail = makeBridgeRail(152);
  p.rowboat = makeRowboat();
  p.cabbage = makeGardenVeg('cabbage', 1);
  p.pumpkin = makeGardenVeg('pumpkin', 2);
  p.sunflower = makeGardenVeg('sunflower', 3);

  // --- cobblestone tile (for the player's craftable paths)
  p.cobbleTiles = [];
  for (let v = 0; v < 4; v++) {
    const { c, x: ctx } = mkCanvas(16, 16);
    const cols = ['#5a544c', '#7b766d', '#9a9588', '#b8b2a1', '#d4ccb6'];
    R(ctx, 0, 0, 16, 16, cols[0]);
    const cells = [
      [1, 1, 7, 6, v], [9, 1, 6, 6, v + 1],
      [1, 8, 4, 7, v + 2], [6, 8, 5, 7, v + 3], [12, 8, 3, 7, v + 4]
    ];
    for (const [sx, sy, sw, sh, id] of cells) {
      const base = cols[2 + (id % 2)];
      R(ctx, sx, sy, sw, sh, '#4f4a44');
      R(ctx, sx, sy, sw - 1, sh - 1, base);
      R(ctx, sx, sy, sw - 2, 1, cols[4]); R(ctx, sx, sy, 1, sh - 2, cols[3]);
      R(ctx, sx + sw - 2, sy + 1, 1, sh - 2, cols[1]); R(ctx, sx + 1, sy + sh - 2, sw - 2, 1, cols[1]);
      if ((id + v) % 3 === 0) { P(ctx, sx + 2, sy + 2, cols[4]); P(ctx, sx + 3, sy + 2, cols[4]); }
      if ((id + v) % 4 === 1) { P(ctx, sx + Math.floor(sw / 2), sy + 2, '#6f8b58'); P(ctx, sx + Math.floor(sw / 2) + 1, sy + 2, '#84a269'); }
    }
    // blend grass rim on a few edge pixels
    R(ctx, 0, 0, 2, 1, '#4f9045'); R(ctx, 14, 15, 2, 1, '#4a8a42'); P(ctx, 0, 15, '#3f7c3d');
    p.cobbleTiles.push(c);
  }
  return p;
}
