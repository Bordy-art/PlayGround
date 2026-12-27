// Tilled earth tiles and four-stage turnip & radish crops.
import { mkCanvas, outlineCanvas, addShadow, R, P, hash2, noise2, mulberry32, lerp, clamp, mod, fillEllipsePx } from './util.js';

const SOIL_DRY = ['#4d3122', '#63422c', '#7b5436', '#966b45', '#b18257'];
const SOIL_WET = ['#2e211e', '#3e2b24', '#52392c', '#684a37', '#81604a'];

export function makeSoilTile(seed, wet = false) {
  const { c, x: ctx } = mkCanvas(16, 16);
  const pal = wet ? SOIL_WET : SOIL_DRY;
  const img = ctx.createImageData(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // rounded, slightly nibbled tile corners let the grass peek through
      const corner = (x < 2 || x > 13) && (y < 2 || y > 13);
      const bite = (x === 0 || x === 15 || y === 0 || y === 15) && hash2(x, y, seed + 40) > 0.72;
      if (corner || bite) continue;
      const wave = Math.sin((y + 0.4) * 1.55 + Math.sin((x + seed * 3) * 0.55) * 0.6 + seed * 0.9);
      let v = 0.5 + wave * 0.34 + (noise2(x * 0.5, y * 0.5, seed) - 0.5) * 0.55 + (hash2(x, y, seed + 3) - 0.5) * 0.22;
      // darker crumbly border
      if (x === 0 || x === 15 || y === 0 || y === 15) v -= 0.24;
      let idx = v < 0.2 ? 0 : v < 0.4 ? 1 : v < 0.62 ? 2 : v < 0.83 ? 3 : 4;
      // little pebbles / clods
      const r = hash2(Math.floor((x + seed) / 3), Math.floor((y + seed * 2) / 3), seed + 21);
      if (r > 0.93 && x > 2 && x < 13 && y > 2 && y < 13) idx = wet ? 3 : 3;
      if (r > 0.975) idx = wet ? 4 : 4;
      const col = pal[idx];
      const i = (y * 16 + x) * 4;
      img.data[i] = parseInt(col.slice(1, 3), 16);
      img.data[i + 1] = parseInt(col.slice(3, 5), 16);
      img.data[i + 2] = parseInt(col.slice(5, 7), 16);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // tiny pale stones
  const rng = mulberry32(seed * 17 + (wet ? 3 : 8));
  for (let i = 0; i < 3; i++) {
    const sx = 3 + Math.floor(rng() * 10), sy = 3 + Math.floor(rng() * 10);
    P(ctx, sx, sy, wet ? '#8f8171' : '#c6a784'); P(ctx, sx + 1, sy, wet ? '#6f6358' : '#9e7c59'); P(ctx, sx, sy + 1, wet ? '#5e5249' : '#7e5d3f');
  }
  if (wet) {
    for (let i = 0; i < 4; i++) {
      const sx = 2 + Math.floor(rng() * 11), sy = 3 + Math.floor(rng() * 10);
      P(ctx, sx, sy, '#8aa6ae'); if (i % 2 === 0) P(ctx, sx + 1, sy, '#6c8b97');
    }
  }
  return c;
}

export function buildSoil() {
  const dry = [], wet = [];
  for (let v = 0; v < 5; v++) { dry.push(makeSoilTile(v + 1, false)); wet.push(makeSoilTile(v + 1, true)); }
  return { dry, wet };
}

// ------------------------------------------------------------------- crops
const CW = 20, CH = 28, CX = 10, BY = 25;

function drawLeafBlade(ctx, bx, by, tx, ty, ctrlx, ctrly, thick, cols) {
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * bx + 2 * u * t * ctrlx + t * t * tx;
    const y = u * u * by + 2 * u * t * ctrly + t * t * ty;
    const dx = 2 * u * (ctrlx - bx) + 2 * t * (tx - ctrlx);
    const dy = 2 * u * (ctrly - by) + 2 * t * (ty - ctrly);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const w = thick * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.94 + 0.04))), 0.72);
    for (let s = -w; s <= w + 0.001; s += 0.45) {
      const px = Math.round(x + nx * s), py = Math.round(y + ny * s);
      const r = s / (w + 0.01);
      let col = cols[1];
      if (r < -0.38) col = cols[3];
      else if (r < 0.08) col = cols[2];
      else if (r < 0.62) col = cols[1];
      else col = cols[0];
      // midrib
      if (Math.abs(r) < 0.16 && t > 0.12 && t < 0.88) col = cols[2];
      P(ctx, px, py, col);
    }
  }
  // bright tip
  P(ctx, Math.round(tx), Math.round(ty), cols[3]);
}

function drawBulb(ctx, type, topY) {
  const leafCols = type === 'turnip'
    ? ['#2c693f', '#408a4a', '#5fab57', '#91d07b']
    : ['#28603b', '#3a8046', '#55a053', '#87c874'];
  const cy = 20.5;
  for (let y = topY; y <= 25; y++) {
    for (let x = 1; x < CW - 1; x++) {
      const dx = (x - CX) / 5.1, dy = (y - cy) / 5.2;
      let rr;
      if (type === 'turnip') {
        const t = (y - topY) / (25 - topY);
        const half = t < 0.38 ? lerp(1.8, 5.4, t / 0.38) : lerp(5.4, 0.9, Math.pow((t - 0.38) / 0.62, 0.9));
        rr = Math.abs(x - CX) / half;
        if (rr > 1.0 + (hash2(x, y, 7) - 0.5) * 0.1) continue;
        const lightv = 0.55 - (x - CX) * 0.085 - (y - topY) * 0.045 + (noise2(x * 0.5, y * 0.5, 9) - 0.5) * 0.18;
        let col;
        if (y <= topY + 4) {
          const purple = ['#684491', '#7e58a8', '#9a74c0', '#c3a2dd'];
          const idx = lightv < 0.22 ? 0 : lightv < 0.45 ? 1 : lightv < 0.68 ? 2 : 3;
          col = purple[idx];
        } else {
          const cream = ['#a99ea2', '#d0c8b9', '#eee8da', '#fffbf0'];
          const idx = lightv < 0.28 ? 0 : lightv < 0.5 ? 1 : lightv < 0.74 ? 2 : 3;
          col = cream[idx];
        }
        // faint purple blush on the shoulder
        if (y > topY + 4 && y <= topY + 6 && x > CX + 1) col = '#bca8c9';
        P(ctx, x, y, col);
      } else {
        // round radish
        const v = (dx * dx + dy * dy) + (noise2(x * 0.45, y * 0.45, 4) - 0.5) * 0.18;
        if (v > 1) continue;
        const lightv = 0.56 - dx * 0.31 - dy * 0.34 + (noise2(x * 0.5, y * 0.5, 12) - 0.5) * 0.18;
        const ramp = ['#982b45', '#bf3c56', '#e35a70', '#fc8f9e', '#ffc4ca'];
        let col = lightv < 0.18 ? ramp[0] : lightv < 0.38 ? ramp[1] : lightv < 0.58 ? ramp[2] : lightv < 0.78 ? ramp[3] : ramp[4];
        if (y > 23 && x < CX) col = ramp[0];
        P(ctx, x, y, col);
      }
    }
  }
  // root tip
  R(ctx, CX - 1, 24, 2, 2, type === 'turnip' ? '#d9d0bc' : '#f4d8cf'); P(ctx, CX, 26, '#c0ad97');
  // highlights
  if (type === 'turnip') { P(ctx, CX - 3, 17, '#c7a9df'); P(ctx, CX - 4, 21, '#fffbf0'); P(ctx, CX - 3, 21, '#fffbf0'); P(ctx, CX - 4, 20, '#f3ecdd'); P(ctx, CX + 4, 23, '#9c9394'); }
  else { P(ctx, CX - 3, 18, '#ffd0d5'); P(ctx, CX - 3, 19, '#ffd0d5'); P(ctx, CX - 2, 20, '#ff9dab'); P(ctx, CX + 3, 23, '#8e2740'); P(ctx, CX + 4, 22, '#a63049'); }
}

function makeCrop(type, stage, seed = 1) {
  const { c, x: ctx } = mkCanvas(CW, CH);
  const leafCols = type === 'turnip'
    ? ['#2c693f', '#408a4a', '#5fab57', '#91d07b']
    : ['#28603b', '#3a8046', '#55a053', '#87c874'];
  const bx = CX;
  if (stage === 0) {
    // tiny sprout with two seed leaves
    R(ctx, bx, 21, 1, 5, leafCols[1]); P(ctx, bx, 21, leafCols[3]);
    drawLeafBlade(ctx, bx, 22, 6.5, 19.5, 7, 20, 1.15, leafCols);
    drawLeafBlade(ctx, bx, 22, 13.5, 19.5, 13, 20, 1.15, leafCols);
    P(ctx, 6, 19, leafCols[3]); P(ctx, 14, 19, leafCols[3]);
  } else if (stage === 1) {
    const by = 24.5;
    drawLeafBlade(ctx, bx, by, 4.5, 19.5, 4, 23, 1.25, leafCols);
    drawLeafBlade(ctx, bx, by, 15.5, 19.5, 16, 23, 1.25, leafCols);
    drawLeafBlade(ctx, bx, by, 6.5, 14.5, 5.5, 20, 1.35, leafCols);
    drawLeafBlade(ctx, bx, by, 13.5, 14.5, 14.5, 20, 1.35, leafCols);
    R(ctx, bx, 21, 1, 4, leafCols[1]); P(ctx, bx, 20, leafCols[3]);
    drawLeafBlade(ctx, bx, by, 9.8, 12.5, 10, 19, 1.1, leafCols);
  } else if (stage === 2) {
    const by = 24.5;
    // lush leafy top, a hint of the bulb starting to swell
    drawLeafBlade(ctx, bx, by, 2.8, 16.5, 2, 22, 1.45, leafCols);
    drawLeafBlade(ctx, bx, by, 17.2, 16.5, 18, 22, 1.45, leafCols);
    drawLeafBlade(ctx, bx, by, 4.8, 9.5, 3.5, 18, 1.55, leafCols);
    drawLeafBlade(ctx, bx, by, 15.2, 9.5, 16.5, 18, 1.55, leafCols);
    drawLeafBlade(ctx, bx, by, 9.8, 6.5, 9, 16, 1.5, leafCols);
    drawLeafBlade(ctx, bx, by, 7.5, 12, 6.5, 19, 1.2, leafCols);
    drawLeafBlade(ctx, bx, by, 12.5, 12, 13.5, 19, 1.2, leafCols);
    if (type === 'turnip') { R(ctx, bx - 3, 23, 6, 2, '#7e58a8'); R(ctx, bx - 2, 22, 4, 1, '#9a74c0'); P(ctx, bx - 3, 23, '#c3a2dd'); }
    else { R(ctx, bx - 3, 22, 7, 3, '#c43e56'); R(ctx, bx - 2, 22, 3, 1, '#fb8d9c'); P(ctx, bx + 3, 24, '#982b45'); P(ctx, bx - 3, 24, '#a02e47'); }
  } else {
    // mature crop — big leaves fanning up behind a plump, shaded bulb
    const by = type === 'turnip' ? 18.5 : 18.5;
    drawLeafBlade(ctx, bx, by, 2.2, 10.5, 1.5, 17, 1.6, leafCols);
    drawLeafBlade(ctx, bx, by, 17.8, 10.5, 18.5, 17, 1.6, leafCols);
    drawLeafBlade(ctx, bx, by, 4.6, 4.5, 2.8, 13, 1.65, leafCols);
    drawLeafBlade(ctx, bx, by, 15.4, 4.5, 17.2, 13, 1.65, leafCols);
    drawLeafBlade(ctx, bx, by, 9.8, 2.2, 8.6, 10, 1.55, leafCols);
    drawLeafBlade(ctx, bx, by, 6.8, 8.5, 5.6, 15, 1.25, leafCols);
    drawLeafBlade(ctx, bx, by, 13.2, 8.5, 14.4, 15, 1.25, leafCols);
    drawLeafBlade(ctx, bx, by, 10.5, 11, 11.5, 16, 1.1, leafCols);
    drawBulb(ctx, type, type === 'turnip' ? 16 : 15.5);
  }
  // tiny ground shadow + dark outline for readability on the soil
  if (stage >= 2) addShadow(c, CX, BY, 5, 2, 0.25);
  outlineCanvas(c, '#1e2a24', 110);
  if (stage < 2) addShadow(c, CX, BY, 3, 1.5, 0.22);
  return c;
}

export function buildCrops() {
  const out = {};
  for (const type of ['turnip', 'radish']) {
    out[type] = [0, 1, 2, 3].map((st) => makeCrop(type, st));
  }
  // meta for drawing: anchor is the centre of the tile's bottom edge
  out.meta = { ox: CX, oy: 26, w: CW, h: CH };
  return out;
}
