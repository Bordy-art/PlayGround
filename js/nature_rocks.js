// Boulders, bushes, weeds, stumps and all the little ground-cover details.
import { mkCanvas, outlineCanvas, addShadow, R, P, hash2, noise2, mulberry32, lerp, clamp, lighten, darken, mod, linePx, fillEllipsePx } from './util.js';
import { leafClump } from './nature_trees.js';

const ROCK_PALS = {
  grey: ['#454d54', '#657077', '#859196', '#aab4b6', '#d3dad7'],
  warm: ['#57463c', '#7a6252', '#9b8069', '#bea183', '#dfc6a5'],
  cool: ['#3e4c5b', '#5c6c7d', '#7c8c9c', '#a2b1bc', '#cbd6da'],
  mossy: ['#3f4c43', '#596753', '#778463', '#9ba379', '#c3c59b']
};

export function makeRock(seed, sizeKey = 'm', palKey = 'grey', opt = {}) {
  const dims = { s: [18, 16, 5.2, 5.4], m: [24, 21, 7.8, 7.2], l: [32, 28, 10.6, 9.6] }[sizeKey];
  const [W, H, rx, ry] = dims;
  const { c, x: ctx } = mkCanvas(W, H);
  const cx = Math.floor(W / 2), base = H - 3;
  const pal = ROCK_PALS[palKey] || ROCK_PALS.grey;
  const cy = base - 0.5 - ry;
  const rng = mulberry32(seed * 17 + 9);
  const inside = (x, y) => {
    if (y > base - 1) return false;
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    const n = (noise2(x * 0.32, y * 0.32, seed) - 0.5) * 0.32 + (noise2(x * 0.7, y * 0.7, seed + 2) - 0.5) * 0.12;
    return Math.pow(Math.abs(dx), 2.35) + Math.pow(Math.abs(dy), 2.05) + n <= 1.0;
  };
  // paint with a chiselled, faceted shading model
  for (let y = 0; y < base; y++) {
    for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      let v = 0.52 - dx * 0.26 - dy * 0.34 + (noise2(x * 0.26, y * 0.26, seed + 4) - 0.5) * 0.34 + (noise2(x * 0.65, y * 0.65, seed + 8) - 0.5) * 0.14;
      // broad planar facets
      if (dx + dy * 0.55 > 0.42) v -= 0.17;
      if (dx + dy * 0.5 < -0.35 && dy < 0.15) v += 0.14;
      if (dy > 0.52) v -= 0.13;
      v += (hash2(x, y, seed + 12) - 0.5) * 0.1;
      const c1 = v < 0.18 ? pal[0] : v < 0.38 ? pal[1] : v < 0.6 ? pal[2] : v < 0.8 ? pal[3] : pal[4];
      P(ctx, x, y, c1);
    }
  }
  // crisp light ridge on the sunlit shoulder
  const ridgeN = sizeKey === 's' ? 2 : sizeKey === 'm' ? 3 : 4;
  for (let i = 0; i < ridgeN; i++) {
    const x = Math.round(cx - rx * (0.58 - i * 0.2)) + Math.floor(rng() * 2);
    const y = Math.round(cy - ry * (0.42 + 0.1 * Math.sin(i * 2.1)));
    P(ctx, x, y, pal[4]); P(ctx, x + 1, y, pal[4]); P(ctx, x + 1, y + 1, pal[3]); P(ctx, x - 1, y + 1, pal[3]);
    if (inside(x + 1, y - 1)) P(ctx, x + 1, y - 1, pal[4]);
  }
  // dark cracks
  const cracks = sizeKey === 's' ? 1 : 2;
  for (let k = 0; k < cracks; k++) {
    let px = Math.round(cx - rx * 0.15 + k * rx * 0.5 + (rng() - 0.5) * 2);
    let py = Math.round(cy - ry * 0.35 + k * 2);
    const len = Math.round(ry * (0.5 + rng() * 0.45));
    for (let i = 0; i < len; i++) {
      if (inside(px, py)) P(ctx, px, py, pal[0]);
      if (i % 3 === 1 && inside(px + 1, py + 1)) P(ctx, px + 1, py + 1, pal[1]);
      py++;
      if (i === 2) px += k ? -1 : 1;
    }
  }
  // speckled mineral flecks / ore
  if (opt.ore) {
    const ore = ['#c56e36', '#e89a4d', '#ffd186'];
    const count = sizeKey === 's' ? 3 : sizeKey === 'm' ? 5 : 8;
    for (let i = 0; i < count; i++) {
      const px = Math.round(cx + (rng() - 0.5) * rx * 1.25), py = Math.round(cy + (rng() - 0.55) * ry * 1.1);
      if (!inside(px, py)) continue;
      P(ctx, px, py, ore[1]); if (inside(px + 1, py)) P(ctx, px + 1, py, ore[2]); if (inside(px, py + 1)) P(ctx, px, py + 1, ore[0]);
    }
  } else {
    // tiny crystalline glints
    for (let i = 0; i < 2 + (sizeKey === 'l' ? 2 : 0); i++) {
      const px = Math.round(cx + (rng() - 0.5) * rx * 1.1), py = Math.round(cy + (rng() - 0.6) * ry * 0.9);
      if (inside(px, py)) P(ctx, px, py, pal[4]);
    }
  }
  // mossy cushion & grass sprigs hugging the base
  const mossy = opt.moss !== false && (palKey === 'mossy' || rng() > 0.45);
  if (mossy) {
    const moss = ['#3e7442', '#5b9850', '#82ba62'];
    for (let i = 0; i < Math.round(rx * 0.75); i++) {
      const px = Math.round(cx - rx * 0.7 + rng() * rx * 1.2), py = base - 1 - Math.floor(rng() * 2);
      if (inside(px, py) || inside(px, py + 1)) { P(ctx, px, py, moss[Math.floor(rng() * 3)]); if (rng() < 0.4) P(ctx, px, py - 1, moss[2]); }
    }
  }
  // tufts of grass on either side of the rock
  for (const side of [-1, 1]) {
    const gx = cx + side * Math.round(rx * 0.85 + 1);
    const cols = ['#3c7b42', '#5a9e4f', '#84c164'];
    for (let i = 0; i < 3; i++) {
      const ox = gx + (i - 1) * 2;
      R(ctx, ox, base - 1, 1, 1, cols[1]);
      P(ctx, ox - (i === 0 ? 1 : 0), base - 2 - (i === 1 ? 1 : 0), cols[i % 3]);
      if (i === 1) P(ctx, ox, base - 3, cols[2]);
    }
  }
  outlineCanvas(c, opt.ore ? '#25232b' : '#22292a', 110);
  addShadow(c, cx, base - 1, Math.round(rx * 1.2 + 2), 4, 0.27);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ---------------------------------------------------------------------- bushes
const BUSH_PALS = {
  green: ['#1c4632', '#275f3a', '#377b42', '#51984b', '#75b65a', '#a1d57c'],
  berry: ['#1c4533', '#28603c', '#397d46', '#559c4f', '#7abc60', '#aadb84'],
  flower: ['#244c35', '#316840', '#47844a', '#63a555', '#8ac269', '#b6df90']
};

export function makeBush(seed, kind = 'green', big = true) {
  const W = big ? 28 : 22, H = big ? 24 : 19;
  const { c, x: ctx } = mkCanvas(W, H);
  const cx = Math.floor(W / 2), base = H - 3;
  const rng = mulberry32(seed * 29 + 5);
  const pal = BUSH_PALS[kind] || BUSH_PALS.green;
  const rx = W / 2 - 3.2, ry = H * 0.34, cy = H * 0.38;
  const back = pal.map((_, i) => pal[clamp(i - 1, 0, 5)]);
  const front = pal.map((_, i) => pal[clamp(i + 1, 0, 5)]);
  const pos = big
    ? [[-0.48, 0.12, 0.46, 0.46], [0.5, 0.14, 0.44, 0.46], [0, -0.28, 0.5, 0.44], [-0.08, 0.36, 0.44, 0.4]]
    : [[-0.42, 0.1, 0.48, 0.48], [0.42, 0.12, 0.48, 0.48], [0, -0.2, 0.52, 0.46]];
  pos.forEach((s, i) => leafClump(ctx, cx + s[0] * rx, cy + s[1] * ry, s[2] * rx, s[3] * ry, back, seed * 3 + i, { ragged: 0.4 }));
  const mids = big
    ? [[-0.5, 0.18, 0.36, 0.38], [-0.12, -0.22, 0.42, 0.4], [0.45, -0.02, 0.38, 0.38], [0.15, 0.34, 0.4, 0.36], [-0.22, 0.1, 0.34, 0.32]]
    : [[-0.38, 0.14, 0.4, 0.4], [0.18, -0.12, 0.42, 0.4], [0.36, 0.24, 0.34, 0.34]];
  mids.forEach((s, i) => leafClump(ctx, cx + s[0] * rx, cy + s[1] * ry, s[2] * rx, s[3] * ry, pal, seed * 5 + i + 10, { ragged: 0.36 }));
  const fronts = big
    ? [[-0.36, -0.14, 0.28, 0.28], [0.06, -0.3, 0.28, 0.27], [0.4, 0.08, 0.24, 0.24]]
    : [[-0.3, -0.08, 0.29, 0.28], [0.18, -0.18, 0.28, 0.27]];
  fronts.forEach((s, i) => leafClump(ctx, cx + s[0] * rx, cy + s[1] * ry, s[2] * rx, s[3] * ry, front, seed * 7 + i + 20, { ragged: 0.34 }));

  // berries / blossoms
  const dots = big ? 7 : 5;
  if (kind === 'berry') {
    const colors = ['#b83a4b', '#e96470', '#ff9a9b'];
    for (let i = 0; i < dots; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.72;
      const px = Math.round(cx + Math.cos(a) * rx * r), py = Math.round(cy + 2 + Math.sin(a) * ry * r * 0.85);
      R(ctx, px, py, 3, 3, colors[0]); P(ctx, px, py, colors[2]); P(ctx, px + 1, py, colors[1]); P(ctx, px + 2, py + 2, '#6e2235'); P(ctx, px, py + 1, colors[1]);
    }
  } else if (kind === 'flower') {
    const colors = [['#ffd9e5', '#ff9fba', '#e26f98'], ['#fff5cf', '#ffe068', '#e0b03e'], ['#e2d3ff', '#b79ae9', '#8c6fca']];
    for (let i = 0; i < dots + 2; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.75;
      const px = Math.round(cx + Math.cos(a) * rx * r), py = Math.round(cy + 1 + Math.sin(a) * ry * r * 0.85);
      const cc = colors[Math.floor(rng() * colors.length)];
      R(ctx, px, py, 2, 2, cc[1]); P(ctx, px, py, cc[0]); P(ctx, px + 1, py + 1, cc[2]); P(ctx, px - 1, py + 1, cc[2]);
    }
  }
  outlineCanvas(c, '#172620', 110);
  addShadow(c, cx, base - 1, Math.round(W * 0.33), 4, 0.27);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ----------------------------------------------------------------------- weeds
export function makeWeed(seed, variant = 'grass') {
  const W = 18, H = 20, cx = 9, base = 17;
  const { c, x: ctx } = mkCanvas(W, H);
  const rng = mulberry32(seed * 31 + 7);
  const leaf = ['#255c39', '#34783f', '#4b9247', '#6eb157', '#96cf72'];
  const blade = (x0, y0, tx, ty, bend, wdt, cols = leaf) => {
    const mx = (x0 + tx) / 2 + bend, my = (y0 + ty) / 2;
    for (let t = 0; t <= 1.0001; t += 0.07) {
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * mx + t * t * tx;
      const y = u * u * y0 + 2 * u * t * my + t * t * ty;
      const c0 = cols[clamp(Math.floor(1 + t * 2 + (x < (x0 + tx) / 2 ? 0.7 : 0)), 0, 4)];
      R(ctx, Math.round(x), Math.round(y), wdt, Math.max(1, Math.round(wdt * (1 - t * 0.5))), c0);
      if (t < 0.45) P(ctx, Math.round(x) - 0, Math.round(y), cols[clamp(Math.floor(2 + t * 4), 0, 4)]);
    }
  };
  if (variant === 'grass') {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const tx = cx + (i - (n - 1) / 2) * 1.7 + (rng() - 0.5) * 1.6;
      const ty = 4 + Math.floor(rng() * 5) + (i === 2 || i === 3 ? 2 : 0);
      blade(cx + (rng() - 0.5) * 3, base, tx, ty, (tx - cx) * 0.35, i % 3 === 0 ? 2 : 1);
    }
    // golden seed heads
    R(ctx, Math.round(cx - 3.5), 5, 2, 3, '#d9b66a'); P(ctx, Math.round(cx - 3.5), 5, '#f4dc9d'); R(ctx, Math.round(cx + 3), 6, 2, 3, '#c9a35b'); P(ctx, Math.round(cx + 3), 6, '#eed48b');
    // low little leaves
    R(ctx, cx - 4, base - 2, 3, 1, leaf[2]); R(ctx, cx + 2, base - 2, 3, 1, leaf[1]); P(ctx, cx - 5, base - 3, leaf[3]); P(ctx, cx + 4, base - 3, leaf[3]);
  } else if (variant === 'flower') {
    // dandelion-ish golden blooms
    for (let k = 0; k < 2; k++) {
      const fx = cx + (k ? 3 : -2), fy = k ? 6 : 5;
      R(ctx, fx - (k ? 0 : 1), fy, 1, base - fy, leaf[1]);
      P(ctx, fx - 1, fy + 4, leaf[3]); P(ctx, fx + 1, fy + 5, leaf[2]);
      fillEllipsePx(ctx, fx, fy, 2.6, 2.2, '#e8a73a');
      fillEllipsePx(ctx, fx - 0.4, fy - 0.4, 1.8, 1.5, '#ffd65e');
      P(ctx, fx - 1, fy - 1, '#fff2aa'); P(ctx, fx, fy - 2, '#ffe37a'); P(ctx, fx + 2, fy + 1, '#c8872e');
    }
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 ? 1 : -1;
      blade(cx + (rng() - 0.5) * 2, base, cx + dir * (3 + rng() * 3.5), 11 + rng() * 3, dir * 1.5, 2);
    }
  } else if (variant === 'broad') {
    const leafLet = (tx, ty, rx, ry, colBase) => {
      const cxL = (cx + tx) / 2, cyL = (base - 1 + ty) / 2;
      const ang = Math.atan2(ty - (base - 1), tx - cx);
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
        const dx = xx - cxL, dy = yy - cyL;
        const u = dx * Math.cos(ang) + dy * Math.sin(ang), v = -dx * Math.sin(ang) + dy * Math.cos(ang);
        if ((u / rx) ** 2 + (v / ry) ** 2 <= 1.0 + (hash2(xx, yy, seed) - 0.5) * 0.18) {
          let col = colBase[2];
          if (v < -ry * 0.25) col = colBase[3];
          else if (v > ry * 0.35) col = colBase[1];
          if (Math.abs(v) < 0.7 && u > -rx * 0.65 && u < rx * 0.65) col = colBase[4];
          P(ctx, xx, yy, col);
        }
      }
    };
    leafLet(cx - 6, 8, 5.4, 2.5, leaf);
    leafLet(cx + 6, 8, 5.4, 2.5, leaf);
    leafLet(cx - 4, 5, 5.2, 2.3, leaf);
    leafLet(cx + 4, 5, 5.2, 2.3, leaf);
    leafLet(cx, 4, 3.2, 4.8, leaf);
    R(ctx, cx, 9, 1, base - 9, leaf[1]);
    P(ctx, cx - 1, 12, leaf[2]); P(ctx, cx + 1, 13, leaf[2]);
  } else {
    // flowering clover / chickweed clump
    for (let i = 0; i < 5; i++) {
      const sx = cx + Math.round((rng() - 0.5) * 8), sy = 6 + Math.round(rng() * 5);
      R(ctx, sx, sy, 1, base - sy, leaf[1]);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + i;
        R(ctx, Math.round(sx + Math.cos(a) * 2), Math.round(sy + Math.sin(a) * 1.5), 2, 2, k === 0 ? leaf[3] : leaf[2]);
        P(ctx, Math.round(sx + Math.cos(a) * 2), Math.round(sy + Math.sin(a) * 1.5), leaf[4]);
      }
      if (i % 2 === 0) { P(ctx, sx, sy - 2, '#fff2f6'); P(ctx, sx + 1, sy - 2, '#ffd0e0'); P(ctx, sx, sy - 3, '#ffe9a8'); P(ctx, sx - 1, sy - 2, '#f7a8c4'); }
    }
    R(ctx, cx - 4, base - 2, 3, 1, leaf[2]); R(ctx, cx + 2, base - 2, 4, 1, leaf[1]); P(ctx, cx - 5, base - 3, leaf[3]); P(ctx, cx + 5, base - 3, leaf[3]);
  }
  outlineCanvas(c, '#17261f', 110);
  addShadow(c, cx, base - 1, 6, 2, 0.25);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ----------------------------------------------------------------------- stumps
export function makeStump(seed = 1, big = false) {
  const W = big ? 24 : 20, H = big ? 20 : 17;
  const { c, x: ctx } = mkCanvas(W, H);
  const cx = Math.floor(W / 2), base = H - 3;
  const rng = mulberry32(seed * 11 + 3);
  const barkD = '#3d281f', barkM = '#5f402d', barkL = '#826041', barkH = '#a57b52';
  // bark body
  for (let y = base - 8; y <= base - 1; y++) {
    const t = (y - (base - 8)) / 8;
    const hw = Math.round(lerp(5.5, 7.2 + (big ? 1.2 : 0), t));
    for (let x = -hw; x <= hw; x++) {
      let col = x < -hw + 3 ? barkM : x < 0 ? barkL : x < 3 ? barkM : barkD;
      if (mod(x * 2 + y, 4) === 0 && x < 3) col = barkD;
      if (mod(x + Math.floor(rng() * 2), 3) === 0 && x < -1) col = barkH;
      P(ctx, cx + x, y, col);
    }
  }
  // root feet
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      R(ctx, cx + dir * (7 + i), base - 1 - (i === 0 ? 1 : 0), 1, 2, i === 0 ? barkL : barkM);
    }
  }
  // cut top
  const topCy = base - 8;
  fillEllipsePx(ctx, cx, topCy, 7.5 + (big ? 1.2 : 0), 4.2, barkD);
  fillEllipsePx(ctx, cx, topCy - 0.5, 6.4 + (big ? 1.2 : 0), 3.4, '#d9ae78');
  fillEllipsePx(ctx, cx, topCy - 0.5, 4.3 + (big ? 1 : 0), 2.2, '#c3945d');
  fillEllipsePx(ctx, cx, topCy - 0.5, 2.2, 1.1, '#b07f4d');
  P(ctx, cx, topCy - 1, '#8a5c35');
  P(ctx, cx - 4, topCy - 2, '#f1d09d'); P(ctx, cx - 3, topCy - 2, '#f1d09d'); P(ctx, cx - 4, topCy - 1, '#e7c48e');
  P(ctx, cx + 4, topCy + 1, '#94663a'); P(ctx, cx - 2, topCy + 1, '#a87947');
  // moss and a sprout
  P(ctx, cx - 5, base - 2, '#639754'); P(ctx, cx - 4, base - 1, '#7eb461'); P(ctx, cx + 5, base - 1, '#568747'); P(ctx, cx + 4, base - 2, '#7eb461');
  R(ctx, cx + 1, topCy - 6, 1, 4, '#4d8e47'); P(ctx, cx, topCy - 7, '#82c266'); P(ctx, cx + 2, topCy - 7, '#74b85c'); P(ctx, cx, topCy - 8, '#a7da84'); P(ctx, cx + 2, topCy - 8, '#93cf73');
  outlineCanvas(c, '#201b1b', 110);
  addShadow(c, cx, base - 1, 9, 3, 0.27);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ------------------------------------------------------- small ground detail art
export function buildGroundDetails() {
  const D = { tufts: [], clovers: [], flowers: {}, pebbles: [], petals: [], reeds: [], lilies: [], shells: [] };
  const greens = ['#2f6738', '#3f8340', '#58a04a', '#79bb5d', '#9ed17a'];

  // grass tufts
  for (let v = 0; v < 8; v++) {
    const { c, x } = mkCanvas(12, 10);
    const rng = mulberry32(v * 13 + 5);
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const bx = 3 + Math.floor(rng() * 6);
      const h = 2 + Math.floor(rng() * 4);
      const lean = Math.floor(rng() * 3) - 1;
      for (let k = 0; k < h; k++) {
        const col = k === h - 1 ? greens[4] : k > h / 2 ? greens[3] : k > 1 ? greens[2] : greens[1];
        R(x, bx + Math.round(lean * k * 0.5), 8 - k, k === 0 && i % 2 === 0 ? 2 : 1, 1, col);
      }
    }
    // tiny base shadow
    R(x, 1, 8, 9, 1, 'rgba(26,44,34,0.20)');
    D.tufts.push(c);
  }
  // clover patches
  for (let v = 0; v < 4; v++) {
    const { c, x } = mkCanvas(9, 7);
    const rng = mulberry32(v * 19 + 3);
    for (let i = 0; i < 3; i++) {
      const px = 1 + Math.floor(rng() * 4) + (i === 1 ? 2 : 0), py = 1 + Math.floor(rng() * 3);
      P(x, px, py, greens[3]); P(x, px + 1, py, greens[4]); P(x, px, py + 1, greens[2]); P(x, px + 1, py + 1, greens[3]);
      if (i === 0) P(x, px, py, greens[4]);
    }
    D.clovers.push(c);
  }
  // tiny wildflowers in five colour families
  const flowerCols = {
    white: ['#fffdf2', '#efe3c6', '#cbb895'],
    yellow: ['#fff09a', '#ffd24f', '#d69a2f'],
    pink: ['#ffc4d4', '#f58aa9', '#c95b83'],
    blue: ['#b6dcfa', '#76ade9', '#4d78be'],
    violet: ['#d4baf4', '#a684dc', '#7656b4']
  };
  for (const [name, col] of Object.entries(flowerCols)) {
    D.flowers[name] = [];
    for (let v = 0; v < 3; v++) {
      const { c, x } = mkCanvas(9, 9);
      const rng = mulberry32(v * 23 + name.length * 7);
      const count = v === 2 ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const fx = count === 1 ? 4 : 2 + i * 4 + (i ? 0 : Math.floor(rng() * 2) - 1);
        const fy = 2 + Math.floor(rng() * 2) + (i ? 1 : 0);
        R(x, fx, fy + 1, 1, 8 - fy - 1, greens[2]);
        if (i === 0) P(x, fx + 1, fy + 3, greens[3]); else P(x, fx - 1, fy + 2, greens[3]);
        R(x, fx - 1, fy, 1, 1, col[1]); R(x, fx + 1, fy, 1, 1, col[1]); R(x, fx, fy - 1, 1, 1, col[0]); R(x, fx, fy + 1, 1, 1, col[2]);
        P(x, fx, fy, col[1]); P(x, fx - 1, fy + 1, col[2]); P(x, fx + 1, fy + 1, col[2]);
        if (v === 1) { P(x, fx - 2, fy + 1, col[0]); P(x, fx + 2, fy, col[1]); }
      }
      D.flowers[name].push(c);
    }
  }
  // pebbles & fallen petals
  for (let v = 0; v < 4; v++) {
    const { c, x } = mkCanvas(6, 5);
    R(x, 1, 2, 3 + (v % 2), 2, v % 2 ? '#9b968a' : '#aca698');
    R(x, 2, 1, 2, 1, '#cfc8b8'); P(x, 1 + (v % 2), 1, '#e3dccb'); P(x, 3 + (v % 2), 3, '#6f6b63'); P(x, 1, 3, '#6f6b63');
    D.pebbles.push(c);
    const p = mkCanvas(4, 3);
    P(p.x, 1, 1, '#ffd3df'); P(p.x, 2, 1, '#f8a9be'); P(p.x, 1, 2, '#e88ea7'); P(p.x, 2, 2, '#ffd3df');
    D.petals.push(p.c);
    const s = mkCanvas(6, 5);
    R(s.x, 1, 2, 3, 2, '#e9dcc0'); R(s.x, 2, 1, 2, 3, '#f8ecd2'); P(s.x, 2, 2, '#fff8e6'); P(s.x, 3, 3, '#c8b28d'); P(s.x, 1, 3, '#b39b78');
    D.shells.push(s.c);
  }
  // reeds & cattails for pond edges
  for (let v = 0; v < 3; v++) {
    const { c, x } = mkCanvas(15, 19);
    const rng = mulberry32(v * 31 + 11);
    const stems = [2 + v, 6, 9 + (v % 2)];
    for (const sx of stems) {
      for (let yy = 18; yy > 3; yy--) P(x, sx + (yy < 10 ? (sx % 2 ? 1 : -1) * Math.floor((10 - yy) / 6) : 0), 18 - yy < 4 ? '#3e6f45' : yy % 3 === 0 ? '#5a9350' : '#4a8248');
    }
    for (let i = 0; i < 3; i++) {
      // tall blades
      const bx = 1 + i * 4 + Math.floor(rng() * 2), h = 7 + Math.floor(rng() * 6);
      linePx(x, bx, 18, bx - 2 + i * 2, 18 - h, i === 1 ? '#6da559' : '#4d8649', 1);
      P(x, bx - 2 + i * 2, 18 - h, '#97c777');
    }
    // cattail heads
    R(x, stems[1] + 1, 3, 2, 4, '#5a3d29'); P(x, stems[1] + 1, 3, '#9a7047'); P(x, stems[1] + 2, 5, '#3f2a1f');
    R(x, stems[2] + (v % 2 ? 1 : -1), 5, 2, 4, '#63432c'); P(x, stems[2] + (v % 2 ? 1 : -1), 5, '#9a7047');
    D.reeds.push(c);
  }
  // lily pads
  for (let v = 0; v < 4; v++) {
    const { c, x } = mkCanvas(15, 11);
    const rx = 5.5 + (v % 2) * 0.8, ry = 2.9 + (v % 2) * 0.3;
    for (let y = 0; y < 11; y++) for (let xx = 0; xx < 15; xx++) {
      const dx = (xx - 7.5) / rx, dy = (y - 5.5) / ry;
      const notch = dx > 0 && Math.abs(dy) < 0.28 + (dx - 0.3) * 0.25;
      if (dx * dx + dy * dy <= 1 && !notch) {
        let col = '#3f8850';
        if (dy < -0.25) col = '#6aae63'; else if (dy > 0.35 || dx > 0.55) col = '#2e6c45';
        if (hash2(xx, y, v) > 0.86) col = '#84c072';
        P(x, xx, y, col);
      }
    }
    if (v % 2 === 1) {
      R(x, 9, 2, 2, 2, '#ffd5e2'); R(x, 8, 3, 1, 1, '#f79bb8'); R(x, 11, 3, 1, 1, '#f79bb8'); P(x, 10, 2, '#fff2b3'); P(x, 10, 1, '#ffe0e9');
    }
    D.lilies.push(c);
  }
  return D;
}
