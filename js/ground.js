// Willowmere — bakes the whole valley floor (grass, dirt lanes, cobbles, river, ponds, banks)
// into one rich pixel-art canvas, then scatters hand-drawn ground details on top.
import { mkCanvas, R, P, hash2, noise2, fbm2, mulberry32, clamp, lerp } from './util.js';
import * as WC from './world_const.js';

const C = (h) => {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};

const FARM_GRASS = ['#4a8e46', '#599d4b', '#69ad53', '#7bbb5d', '#8fc868'].map(C);
const DRY_GRASS = ['#8a9652', '#99a35a', '#a8ae62', '#b5b76c'].map(C);
const VILLAGE_GRASS = ['#3e8847', '#4c984e', '#5ca956', '#6fb860', '#86c56d'].map(C);
const RIVER_WATER = ['#74b9c6', '#529eb6', '#3c85aa', '#30739e', '#286391'].map(C);
const POND_WATER = ['#82c4bd', '#5eacb2', '#4392a6', '#34809b', '#2c6f8d'].map(C);
const SAND_BANK = ['#cdb37a', '#d8bf88', '#e3cc9b', '#bc9f6c'].map(C);
const DIRT = ['#a88456', '#b89362', '#c5a370', '#d2b17f', '#dec18f'].map(C);
const COBBLE = ['#787165', '#8c8475', '#9e9685', '#b0a895', '#c2bba7'].map(C);

function grassAt(x, y) {
  const farm = x < 770;
  const n = fbm2(x * 0.018, y * 0.018, 11, 3);
  const m = noise2(x * 0.07, y * 0.07, 23);
  const h = hash2(x, y, 5);
  let v = n * 0.62 + m * 0.24 + h * 0.12;
  v += (hash2(Math.floor(x / 16), Math.floor(y / 16), 7) - 0.5) * 0.06;
  if (farm && fbm2(x * 0.011 + 40, y * 0.011, 71, 2) > 0.62 && h > 0.3) {
    const i = h > 0.8 ? 3 : h > 0.58 ? 2 : 1;
    // soften dry patch edges
    if (fbm2(x * 0.011 + 40, y * 0.011, 71, 2) > 0.635 || h > 0.7) return DRY_GRASS[i];
  }
  const i = v < 0.32 ? 0 : v < 0.46 ? 1 : v < 0.6 ? 2 : v < 0.74 ? 3 : 4;
  return (farm ? FARM_GRASS : VILLAGE_GRASS)[i];
}

function waterAt(x, y, d, hw, pondQ) {
  let pal, t;
  if (pondQ) {
    pal = POND_WATER;
    t = clamp((1 - pondQ) * 5.2, 0, 1); // 0 shoreline → 1 deep
    const w = noise2(x * 0.09 + y * 0.04, y * 0.2, 59) - 0.5;
    let v = t * 0.62 + 0.12 + w * 0.42 + (hash2(x, y, 61) - 0.5) * 0.07;
    if (pondQ > 0.94) return (hash2(x, y, 63) > 0.45 ? C('#d9e9df') : C('#9ccfca'));
    if (hash2(x, Math.floor(y / 2), 67) > 0.986) return C('#b5dfe0');
    return pal[clamp(Math.floor(v * 5), 0, 4)];
  }
  pal = RIVER_WATER;
  t = clamp(d / hw, 0, 1);
  const w = noise2(x * 0.07 + y * 0.035, y * 0.22, 13) - 0.5;
  const v = t * 0.74 + w * 0.42 + (hash2(x, y, 17) - 0.5) * 0.07;
  if (d < 2.2) return hash2(x, y, 41) > 0.4 ? C('#d5e8e2') : C('#8cc2c7');
  // sparkling ripples
  if (hash2(x, Math.floor(y / 2), 31) > 0.985) return C('#a7d9df');
  return pal[clamp(Math.floor(v * 5), 0, 4)];
}

function bankAt(x, y, t) {
  // t: 0 outer grassy edge → 1 waterline
  const n = noise2(x * 0.13, y * 0.13, 51) * 0.65 + hash2(x, y, 53) * 0.35;
  if (t > 0.86) return C(hash2(x, y, 57) > 0.5 ? '#9b8560' : '#8d7755'); // wet pebbly rim
  let i = clamp(Math.floor(n * 4.4 + t * 0.8), 0, 3);
  if (hash2(x, y, 55) > 0.975) return C('#efe2bd'); // pale pebble
  return SAND_BANK[i];
}

function dirtAt(x, y) {
  const n = fbm2(x * 0.05, y * 0.05, 91, 2);
  const h = hash2(x, y, 93);
  const v = n * 0.62 + h * 0.38;
  if (h > 0.991) return C('#eddbb2');
  if (h < 0.012) return C('#8c6c48');
  return DIRT[clamp(Math.floor(v * 5.2), 0, 4)];
}

function cobbleAt(x, y) {
  const row = Math.floor(y / 8);
  const off = (row % 2) * 7 + ((row >> 1) % 3) * 3;
  const cell = Math.floor((x + off) / 14);
  const lx = ((x + off) % 14 + 14) % 14;
  const ly = ((y % 8) + 8) % 8;
  const seed = hash2(cell, row, 77);
  const gap = lx === 0 || ly === 0;
  let v = 0.3 + seed * 0.38 - (ly === 7 ? 0.26 : 0) - (lx === 13 ? 0.2 : 0) + (hash2(x, y, 79) - 0.5) * 0.12;
  if (ly === 1 || lx === 1) v += 0.26;
  if (gap) v -= 0.5;
  if (!gap && hash2(x, y, 83) > 0.984) return C('#7f9a64');
  // central mosaic rings under the fountain
  const dx = x - 1198, dy = y - 778;
  const r = Math.sqrt(dx * dx + dy * dy);
  if (r > 41 && r < 47) {
    const band = Math.floor((Math.atan2(dy, dx) + Math.PI) * 14 / Math.PI) % 2;
    return C(band ? '#e6d7ae' : '#c9a56c');
  }
  if (r > 50 && r < 52.5) return C('#6e6659');
  return COBBLE[clamp(Math.floor(v * 5), 0, 4)];
}

function yardDirt(x, y, cx, cy, rx, ry) {
  const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  if (q > 1.2) return false;
  const n = noise2(x * 0.11, y * 0.11, 131) - 0.5;
  return q + n * 0.7 < 1.0;
}

export function buildGround(D, trees) {
  const W = WC.WORLD_W, H = WC.WORLD_H;
  const { c, x: ctx } = mkCanvas(W, H);
  const img = ctx.createImageData(W, H);
  const data = img.data;

  const isPath = (x, y) => WC.pathTypeAt(x, y) !== null;

  for (let y = 0; y < H; y++) {
    const rcx = WC.riverCX(y), rhw = WC.riverHalf(y);
    for (let x = 0; x < W; x++) {
      let col;
      const rd = rhw - Math.abs(x - rcx);
      let water = false, pondQ = 0, onBank = false, bankT = 0;

      if (rd > 0) {
        water = true;
        col = waterAt(x, y, rd, rhw, 0);
      } else if (rd > -12) {
        onBank = true; bankT = clamp((rd + 12) / 12, 0, 1);
      }
      if (!water && !onBank) {
        const pi = WC.pondInfo(x, y);
        if (pi) {
          const q = pi.q;
          if (q < 1) { water = true; pondQ = q; col = waterAt(x, y, 0, 1, q); }
          else if (q < 1.22) { onBank = true; bankT = clamp((1.22 - q) / 0.22, 0, 1); }
        }
      }

      if (!water) {
        // decide path / bank / yard / grass with ragged dithered edges
        let pt = null;
        const p0 = WC.pathTypeAt(x, y);
        const nearBridge = x > 720 && x < 880 && y > 735 && y < 805;
        if (onBank) {
          col = bankAt(x, y, bankT);
          if (p0 === 'dirt' && bankT < 0.35 && hash2(x, y, 141) > 0.45) col = dirtAt(x, y);
        } else if (p0) {
          pt = p0;
          // ragged edges (plaza keeps a crisper stone rim)
          const reach = p0 === 'plaza' ? 3 : 5;
          if (!nearBridge && (!isPath(x + reach, y) || !isPath(x - reach, y) || !isPath(x, y + reach) || !isPath(x, y - reach))) {
            const n = (hash2(x, y, 111) - 0.5) + (noise2(x * 0.2, y * 0.2, 113) - 0.5) * 0.8;
            if (n > (p0 === 'plaza' ? 0.36 : 0.26)) pt = null;
          }
        } else if (!nearBridge && (isPath(x + 4, y) || isPath(x - 4, y) || isPath(x, y + 4) || isPath(x, y - 4))) {
          const n = (hash2(x, y, 117) - 0.5) + (noise2(x * 0.2, y * 0.2, 119) - 0.5) * 0.8;
          if (n < -0.04) {
            const nb = WC.pathTypeAt(x + 4, y) || WC.pathTypeAt(x - 4, y) || WC.pathTypeAt(x, y + 4) || WC.pathTypeAt(x, y - 4);
            if (nb === 'dirt' || hash2(x, y, 121) > 0.5) pt = nb === 'plaza' ? 'dirt' : nb;
          }
        }
        if (pt === 'plaza') col = cobbleAt(x, y);
        else if (pt === 'dirt') col = dirtAt(x, y);
        else if (!onBank) {
          if (yardDirt(x, y, 300, 498, 96, 32) || yardDirt(x, y, 1360, 946, 66, 30)) col = dirtAt(x, y);
          else col = grassAt(x, y);
        }
      }

      const i = (y * W + x) * 4;
      data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2]; data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // ------------------------------------------------------ bridge deck
  drawBridgeDeck(ctx);

  // ------------------------------------------- grass/ground decorations
  const rng = mulberry32(20260412);
  const onGrass = (x, y) => {
    if (WC.isWater(x, y)) return false;
    if (WC.pathTypeAt(x, y)) return false;
    if (x > 720 && x < 880 && y > 735 && y < 805) return false;
    if (WC.riverDepth(x, y) > -13) return false;
    const pi = WC.pondInfo(x, y);
    if (pi && pi.q < 1.25) return false;
    if (yardDirt(x, y, 300, 498, 96, 32) || yardDirt(x, y, 1360, 946, 66, 30)) return false;
    return true;
  };
  const stamp = (spr, x, y, alpha = 1) => {
    if (x < -20 || x > W + 20 || y < -20 || y > H + 24) return;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height + 3));
    if (alpha < 1) ctx.globalAlpha = 1;
  };

  // meadow tufts
  for (let k = 0; k < 1500; k++) {
    const x = 8 + rng() * (W - 16), y = 8 + rng() * (H - 16);
    if (!onGrass(x, y)) continue;
    const dens = fbm2(x * 0.014, y * 0.014, 211, 2);
    if (rng() > 0.25 + dens * 0.75) continue;
    stamp(D.tufts[Math.floor(rng() * D.tufts.length)], x, y, 0.9);
  }
  // clovers
  for (let k = 0; k < 420; k++) {
    const x = 10 + rng() * (W - 20), y = 10 + rng() * (H - 20);
    if (!onGrass(x, y)) continue;
    if (fbm2(x * 0.02, y * 0.02, 223, 2) < 0.48) continue;
    stamp(D.clovers[Math.floor(rng() * D.clovers.length)], x, y, 0.92);
  }
  // wildflower patches by colour
  const fcols = ['white', 'yellow', 'pink', 'blue', 'violet'];
  for (let k = 0; k < 760; k++) {
    const x = 10 + rng() * (W - 20), y = 10 + rng() * (H - 20);
    if (!onGrass(x, y)) continue;
    const zone = fbm2(x * 0.011 + 9, y * 0.011, 239, 2);
    if (zone < 0.55 && rng() > 0.12) continue;
    if (x > 1040 && x < 1540 && y > 250 && y < 1120 && rng() > 0.45) continue; // village lawns are a little tidier
    const ci = Math.floor(fbm2(x * 0.006, y * 0.006, 251, 2) * 12 + rng() * 2.4) % 5;
    const arr = D.flowers[fcols[ci]];
    stamp(arr[Math.floor(rng() * arr.length)], x, y, 0.95);
  }
  // pebbles along lanes and plaza
  for (let k = 0; k < 320; k++) {
    const x = rng() * W, y = rng() * H;
    const pt = WC.pathTypeAt(x, y);
    if (!pt) continue;
    if (pt === 'plaza' && rng() < 0.6) continue;
    const p = D.pebbles[Math.floor(rng() * D.pebbles.length)];
    ctx.globalAlpha = 0.8;
    ctx.drawImage(p, Math.round(x - p.width / 2), Math.round(y - p.height / 2));
    ctx.globalAlpha = 1;
  }
  // fallen petals near blossom trees + park
  const blossoms = (trees || []).filter((t) => t.kind && t.kind.indexOf('blossom') === 0);
  const petalAt = (x, y) => {
    const p = D.petals[Math.floor(rng() * D.petals.length)];
    ctx.drawImage(p, Math.round(x - p.width / 2), Math.round(y - p.height / 2));
  };
  for (const b of blossoms) {
    for (let k = 0; k < 26; k++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 44;
      const x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r * 0.55;
      if (WC.isWater(x, y) || WC.pathTypeAt(x, y)) continue;
      petalAt(x, y);
    }
  }
  for (let k = 0; k < 130; k++) {
    const x = 1290 + rng() * 260, y = 880 + rng() * 200;
    if (WC.isWater(x, y) || WC.pathTypeAt(x, y)) continue;
    petalAt(x, y);
  }
  // shells on the banks
  for (let k = 0; k < 70; k++) {
    const y = 20 + rng() * (H - 40);
    const side = rng() < 0.5 ? -1 : 1;
    const x = WC.riverCX(y) + side * (WC.riverHalf(y) + 2 + rng() * 8);
    const s = D.shells[Math.floor(rng() * D.shells.length)];
    ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2));
  }

  // reeds & cattails along the water's edge
  for (let y = 24; y < H - 20; y += 21) {
    for (const side of [-1, 1]) {
      if (rng() < 0.34) continue;
      const yy = y + (rng() - 0.5) * 14;
      const x = WC.riverCX(yy) + side * (WC.riverHalf(yy) + 2 + rng() * 9);
      if (WC.pathTypeAt(x, yy + 8)) continue;
      const r = D.reeds[Math.floor(rng() * D.reeds.length)];
      ctx.drawImage(r, Math.round(x - r.width / 2), Math.round(yy - r.height + 6));
    }
  }
  for (const p of WC.PONDS) {
    const n = Math.round(p.rx * 0.34);
    for (let k = 0; k < n; k++) {
      const a = rng() * Math.PI * 2;
      const rim = 1.02 + rng() * 0.1;
      const x = p.cx + Math.cos(a) * p.rx * rim, y = p.cy + Math.sin(a) * p.ry * rim;
      if (WC.pathTypeAt(x, y)) continue;
      const r = D.reeds[Math.floor(rng() * D.reeds.length)];
      ctx.drawImage(r, Math.round(x - r.width / 2), Math.round(y - r.height + 8));
    }
  }

  // lily pads + animated ripple seeds
  const ripples = [];
  const pondAt = (p, count) => {
    for (let k = 0; k < count; k++) {
      const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.82;
      const x = p.cx + Math.cos(a) * p.rx * rr, y = p.cy + Math.sin(a) * p.ry * rr;
      if (WC.isWater(x, y)) {
        const l = D.lilies[Math.floor(rng() * D.lilies.length)];
        ctx.drawImage(l, Math.round(x - l.width / 2), Math.round(y - l.height / 2));
      }
    }
    for (let k = 0; k < 30; k++) {
      const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.86;
      ripples.push({
        x: p.cx + Math.cos(a) * p.rx * rr, y: p.cy + Math.sin(a) * p.ry * rr,
        len: 3 + Math.floor(rng() * 6), phase: rng() * 6.28, speed: 0.5 + rng() * 0.7, amp: 1 + rng() * 1.6, kind: 'pond'
      });
    }
  };
  pondAt(WC.PONDS[0], 9);
  pondAt(WC.PONDS[1], 10);
  const riverSamples = [];
  for (let y = 14; y < H - 8; y += 13) {
    const n = 2 + Math.floor(rng() * 2);
    for (let k = 0; k < n; k++) {
      const cx = WC.riverCX(y), hw = WC.riverHalf(y);
      const x = cx + (rng() * 2 - 1) * hw * 0.82, yy = y + (rng() - 0.5) * 9;
      riverSamples.push({ x, y: yy, len: 4 + Math.floor(rng() * 7), phase: rng() * 6.28, speed: 0.6 + rng() * 0.8, amp: 1.5 + rng() * 2.2, kind: 'river' });
    }
  }
  // lilies on calm river edges
  for (let k = 0; k < 18; k++) {
    const y = 30 + rng() * (H - 60);
    const side = rng() < 0.5 ? -1 : 1;
    const x = WC.riverCX(y) + side * (WC.riverHalf(y) - 8 - rng() * 12);
    if (x > 720 && x < 880 && y > 720 && y < 810) continue;
    const l = D.lilies[Math.floor(rng() * D.lilies.length)];
    ctx.drawImage(l, Math.round(x - l.width / 2), Math.round(y - l.height / 2));
  }
  ripples.push(...riverSamples);

  return { canvas: c, ripples };
}

function drawBridgeDeck(ctx) {
  const B = WC.BRIDGE;
  const x0 = 738, x1 = 864, y0 = B.y0, y1 = B.y1;
  // shadow on the water
  ctx.fillStyle = 'rgba(10,25,45,0.35)';
  ctx.fillRect(x0 + 2, y1, x1 - x0, 4);
  // deck base
  R(ctx, x0, y0, x1 - x0, y1 - y0, '#5b3a27');
  // planks (vertical boards across the bridge)
  const woodCols = ['#a8754a', '#b8855a', '#9c6a42', '#ae7c50'];
  for (let x = x0; x < x1; x += 9) {
    const col = woodCols[Math.floor(hash2(x, 3, 311) * woodCols.length)];
    R(ctx, x, y0 + 2, 7, y1 - y0 - 4, col);
    R(ctx, x, y0 + 2, 7, 1, '#d5a372');
    R(ctx, x + 6, y0 + 3, 1, y1 - y0 - 6, '#7d5235');
    // nail dots + grain dashes
    P(ctx, x + 1, y0 + 6, '#3f2a20'); P(ctx, x + 5, y0 + 6, '#3f2a20');
    P(ctx, x + 1, y1 - 8, '#3f2a20'); P(ctx, x + 5, y1 - 8, '#3f2a20');
    const gx = x + 2 + Math.floor(hash2(x, 7, 313) * 3);
    R(ctx, gx, y0 + 12 + Math.floor(hash2(x, 9, 317) * 18), 1, 4, '#8b5c3b');
  }
  // long side beams
  R(ctx, x0, y0, x1 - x0, 3, '#8c5c3c'); R(ctx, x0, y0, x1 - x0, 1, '#d0a06a');
  R(ctx, x0, y1 - 3, x1 - x0, 3, '#3f281d'); R(ctx, x0, y1 - 3, x1 - x0, 1, '#6f4a30');
  // iron bands across the ends
  for (const bx of [x0 + 8, x1 - 14]) {
    R(ctx, bx, y0 + 2, 5, y1 - y0 - 4, '#6e7478'); R(ctx, bx, y0 + 2, 1, y1 - y0 - 4, '#a6aeb2');
    for (let yy = y0 + 6; yy < y1 - 4; yy += 9) P(ctx, bx + 2, yy, '#3d4246');
  }
  // stone abutments
  for (const ax of [x0 - 6, x1 - 6]) {
    R(ctx, ax, y0, 12, y1 - y0, '#7f7a6e'); R(ctx, ax, y0, 12, 2, '#c4bdaa'); R(ctx, ax, y1 - 3, 12, 3, '#514d46');
    for (let yy = y0 + 7; yy < y1 - 4; yy += 8) { R(ctx, ax + 1, yy, 10, 1, '#5b574f'); P(ctx, ax + 6 + (yy % 3), yy - 4, '#9a9484'); }
  }
}

// animated water ripples drawn over the baked ground each frame
export function drawRipples(ctx, cam, time) {
  // (list is attached to the ground object at runtime)
}
