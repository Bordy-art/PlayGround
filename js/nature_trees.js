// Lush hand-generated pixel trees: broadleaf, blossom, birch, willow & pine.
import { mkCanvas, outlineCanvas, addShadow, R, P, hash2, noise2, mulberry32, lerp, clamp, lighten, darken, mod } from './util.js';

export const FOLIAGE = {
  oak: ['#1d4632', '#28603a', '#3a8243', '#56a44d', '#7fc25e', '#aede7e'],
  deepOak: ['#183f31', '#225638', '#316f3f', '#478b46', '#69ab58', '#95cb76'],
  birch: ['#2d5d3d', '#3f7c48', '#5b9d53', '#7dbd5f', '#a2d875', '#cdf096'],
  willow: ['#28543a', '#3a7246', '#549453', '#77b760', '#9fd476', '#c9ec9a'],
  blossom: ['#73385f', '#9a4d79', '#c26b94', '#e48dae', '#f8b3c8', '#ffe2ea'],
  pine: ['#123a35', '#1a4e43', '#256552', '#357f60', '#529b72', '#83c091']
};
export const TRUNKS = {
  oak: { dark: '#36231c', mid: '#573826', light: '#7b5034', hi: '#a06e45', mark: '#2c1b18' },
  birch: { dark: '#575650', mid: '#c3beae', light: '#e8e2cf', hi: '#fffdf2', mark: '#3b3937' },
  blossom: { dark: '#3a2526', mid: '#5c3b38', light: '#80564b', hi: '#a67463', mark: '#2e1c20' },
  pine: { dark: '#33231d', mid: '#523726', light: '#735033', hi: '#946b45', mark: '#271915' }
};

function shiftPal(pal, k) {
  return pal.map((_, i) => pal[clamp(i + k, 0, pal.length - 1)]);
}

// A single shaded ball of foliage, with ragged leaf edges and highlight tufts.
export function leafClump(ctx, cx, cy, rx, ry, pal, seed, opt = {}) {
  const ragged = opt.ragged === undefined ? 0.26 : opt.ragged;
  const x0 = Math.floor(cx - rx - 2), x1 = Math.ceil(cx + rx + 2);
  const y0 = Math.floor(cy - ry - 2), y1 = Math.ceil(cy + ry + 2);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      let rr = dx * dx + dy * dy;
      const edge = 1 + (hash2(x, y, seed) - 0.5) * ragged + (noise2(x * 0.38, y * 0.38, seed + 7) - 0.5) * 0.3;
      if (rr > edge) continue;
      const n1 = noise2(x * 0.2, y * 0.2, seed + 5) - 0.5;
      const n2 = noise2(x * 0.55, y * 0.55, seed + 11) - 0.5;
      const n3 = hash2(x, y, seed + 9) - 0.5;
      let v = 0.5 - dx * 0.34 - dy * 0.45 + n1 * 0.32 + n2 * 0.22 + n3 * 0.15;
      const rim = rr / edge;
      if (rim > 0.8) v -= 0.2;
      if (dy > 0.55) v -= 0.14;
      const c = v < 0.13 ? pal[0] : v < 0.32 ? pal[1] : v < 0.54 ? pal[2] : v < 0.74 ? pal[3] : v < 0.9 ? pal[4] : pal[5];
      P(ctx, x, y, c);
    }
  }
  // bright leaf clusters, mostly on the lit upper-left side
  const count = Math.max(1, Math.floor((rx * ry) / 58));
  for (let i = 0; i < count; i++) {
    const px = Math.round(cx - rx * (0.12 + 0.62 * hash2(i, seed, 31)));
    const py = Math.round(cy - ry * (0.05 + 0.62 * hash2(i, seed, 47)));
    if ((px - cx) ** 2 / (rx * rx) + (py - cy) ** 2 / (ry * ry) > 0.68) continue;
    P(ctx, px, py, pal[5]); P(ctx, px + 1, py, pal[4]); P(ctx, px + 1, py + 1, pal[3]);
    P(ctx, px + 2, py + 1, pal[4]); P(ctx, px, py + 1, pal[4]);
    if (i % 3 === 0) { P(ctx, px + 2, py + 2, pal[0]); P(ctx, px + 3, py + 2, pal[1]); }
  }
  // a few dark leaf gaps for crisp pixel texture
  const gaps = Math.max(1, Math.floor((rx * ry) / 140));
  for (let i = 0; i < gaps; i++) {
    const px = Math.round(cx + rx * (hash2(i, seed, 61) - 0.25) * 0.95);
    const py = Math.round(cy + ry * (hash2(i, seed, 73) - 0.05) * 0.9);
    if ((px - cx) ** 2 / (rx * rx) + (py - cy) ** 2 / (ry * ry) > 0.62) continue;
    P(ctx, px, py, pal[0]); P(ctx, px + 1, py, pal[0]); P(ctx, px + 1, py + 1, pal[1]);
  }
}

function drawTrunk(ctx, cx, topY, baseY, topHalf, baseHalf, pal, seed, opt = {}) {
  const rng = mulberry32(seed * 7 + 3);
  const phase = rng() * 6;
  for (let y = topY; y <= baseY; y++) {
    const t = (y - topY) / Math.max(1, baseY - topY);
    let hw = lerp(topHalf, baseHalf, Math.pow(t, 0.8));
    // roots flare out at the very foot
    if (t > 0.84) hw += (t - 0.84) * 24 * Math.pow(baseHalf / 5, 0.3);
    hw = Math.max(1, Math.round(hw));
    for (let x = -hw; x <= hw; x++) {
      const nx = (x + 0.25) / (hw + 0.35);
      let c = nx < -0.2 ? pal.light : nx < 0.22 ? pal.mid : nx < 0.62 ? pal.dark : pal.mark;
      // wavy bark grain
      const grain = mod(x * 2 + Math.round(Math.sin(y * 0.32 + phase + x * 0.4) * 1.4), 5);
      if (grain === 0) c = nx < 0.25 ? pal.mid : pal.dark;
      if (grain === 2 && nx < -0.1) c = pal.hi;
      if (hash2(x, y, seed + 4) > 0.88) c = nx > 0.2 ? pal.mark : pal.dark;
      if (pal.mark === '#3b3937' && hash2(Math.floor(y / 2), 5, seed) > 0.72 && Math.abs(x) < hw - 0.5) c = pal.mark;
      P(ctx, cx + x, y, c);
    }
  }
  // spreading root feet
  const rootCols = [pal.dark, pal.mid, pal.mark];
  for (const dir of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const len = 2 + Math.floor(hash2(k, seed, dir + 2) * 3);
      for (let i = 0; i < len; i++) {
        R(ctx, cx + dir * (baseHalf + i), baseY - (k < 2 ? 1 : 0) + (i > len - 2 ? 1 : 0), 1, k < 2 ? 2 : 1, rootCols[(k + i) % 3]);
      }
    }
  }
  // little moss at the base of older trees
  if (opt.moss !== false) {
    for (let i = 0; i < 4; i++) {
      const mx = cx - baseHalf + Math.floor(hash2(i, seed, 99) * baseHalf * 2);
      P(ctx, mx, baseY - Math.floor(hash2(i, seed, 101) * 3), i % 2 ? '#5e904d' : '#7cb35f');
    }
  }
}

// Large, hand-composed broadleaf tree. opts: {width,height,layers,willow,pal,trunk}
export function makeBroadleaf(seed, W, H, pal, trunkPal, opt = {}) {
  const { c, x: ctx } = mkCanvas(W, H);
  const cx = Math.floor(W / 2), base = H - 3;
  const rx = W / 2 - 4.5, ry = H * (opt.ryFactor || 0.295);
  const cy = 5 + ry + (opt.canopyDrop || 0);
  const rng = mulberry32(seed * 19 + 5);

  // trunk + reaching branches
  drawTrunk(ctx, cx, Math.round(cy + ry * 0.2), base, opt.topHalf || 3.2, opt.baseHalf || 5.4, trunkPal, seed, opt);
  const limb = (dx, dy, col) => {
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const x = Math.round(cx + dx * t + Math.sin(t * 5 + seed) * 1.5);
      const y = Math.round(cy + ry * 0.35 + dy * t - ry * 0.55 * t * t);
      R(ctx, x, y, 2, 2, i > 6 ? (col ? col[1] : trunkPal.dark) : (col ? col[0] : trunkPal.mid));
    }
  };
  limb(-rx * 0.55, -ry * 0.25);
  limb(rx * 0.55, -ry * 0.25);

  const back = shiftPal(pal, -1), front = shiftPal(pal, 1);
  const clump = (dx, dy, sx, sy, p, k) => {
    leafClump(ctx, cx + dx * rx + (rng() - 0.5) * rx * 0.1, cy + dy * ry + (rng() - 0.5) * ry * 0.1,
      sx * rx * (0.94 + rng() * 0.12), sy * ry * (0.94 + rng() * 0.12), p, seed * 13 + k, { ragged: opt.ragged || 0.28 });
  };

  // back layer (in shadow) — gives the crown its irregular silhouette
  const backSpots = [
    [-0.55, 0.18, 0.48, 0.46], [0.56, 0.14, 0.48, 0.46], [0.02, -0.48, 0.56, 0.46],
    [-0.3, 0.52, 0.48, 0.44], [0.3, 0.54, 0.48, 0.44], [0.0, 0.08, 0.54, 0.5]
  ];
  if (opt.tall) backSpots.push([-0.45, -0.28, 0.42, 0.44], [0.48, -0.25, 0.42, 0.44]);
  backSpots.forEach((s, i) => clump(s[0], s[1], s[2], s[3], back, i + 1));

  // main foliage layer
  const mainSpots = [
    [-0.6, 0.02, 0.37, 0.38], [-0.32, -0.42, 0.4, 0.4], [0.28, -0.46, 0.4, 0.4],
    [0.6, -0.04, 0.37, 0.38], [0.34, 0.5, 0.38, 0.36], [-0.34, 0.54, 0.38, 0.36],
    [0.02, 0.02, 0.42, 0.42], [0.1, -0.28, 0.36, 0.36], [-0.36, 0.12, 0.36, 0.36]
  ];
  mainSpots.forEach((s, i) => clump(s[0], s[1], s[2], s[3], pal, i + 20));

  // sunlit crown clumps on the upper left
  const frontSpots = [
    [-0.44, -0.3, 0.3, 0.3], [-0.1, -0.5, 0.29, 0.29], [0.24, -0.44, 0.25, 0.26],
    [-0.58, 0.02, 0.25, 0.27], [-0.22, -0.08, 0.27, 0.27], [0.05, -0.78, 0.2, 0.2]
  ];
  if (opt.blossom) {
    // blossoms like to catch the light: add extra clumps and scattered bright petals
    frontSpots.push([0.42, -0.12, 0.22, 0.23], [-0.38, 0.28, 0.24, 0.24], [0.16, 0.22, 0.22, 0.22]);
  }
  frontSpots.forEach((s, i) => clump(s[0], s[1], s[2], s[3], front, i + 40));

  // drooping willow curtains
  if (opt.willow) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const ax = cx + side * rx * (0.3 + 0.68 * hash2(i, seed, 11));
      const ay = cy + ry * (0.1 + 0.55 * hash2(i, seed, 13));
      const len = 8 + Math.floor(hash2(i, seed, 15) * 18);
      for (let k = 0; k < len; k++) {
        const col = k % 4 === 0 ? pal[5] : k % 3 === 0 ? pal[3] : k % 3 === 1 ? pal[2] : pal[1];
        const x = Math.round(ax + Math.sin(k * 0.32 + i) * 1.2);
        P(ctx, x, Math.round(ay + k), col);
        if (k % 3 === 0) P(ctx, x + (k % 2 ? 1 : -1), Math.round(ay + k), pal[3]);
      }
    }
  }

  // tiny accent leaves / blossom cluster outside the silhouette
  const accents = opt.blossom ? 26 : 10;
  for (let i = 0; i < accents; i++) {
    const a = rng() * Math.PI * 2, rad = 0.82 + rng() * 0.22;
    const px = Math.round(cx + Math.cos(a) * rx * rad), py = Math.round(cy + Math.sin(a) * ry * rad);
    if (opt.blossom) {
      P(ctx, px, py, pal[5]); P(ctx, px + 1, py, pal[4]); P(ctx, px, py + 1, pal[4]);
    } else {
      P(ctx, px, py, i % 2 ? pal[3] : pal[2]); P(ctx, px + 1, py - 1, pal[4]);
    }
  }

  outlineCanvas(c, opt.blossom ? '#3a2038' : '#1c2724', 110);
  addShadow(c, cx, base - 1, Math.round(W * (opt.blossom ? 0.28 : 0.3)), 4, 0.27);
  return { c, ox: cx, oy: base, w: W, h: H, seed };
}

export function makePine(seed, W, H) {
  const { c, x: ctx } = mkCanvas(W, H);
  const cx = Math.floor(W / 2), base = H - 3;
  const pal = FOLIAGE.pine, trunk = TRUNKS.pine;
  const rng = mulberry32(seed * 23 + 1);
  drawTrunk(ctx, cx, H - Math.round(H * 0.25), base, 2.8, 4.6, trunk, seed, { moss: false });

  const tiers = H > 88 ? 6 : 5;
  const topY = 4, bottomY = base - 10;
  const step = (bottomY - topY) / (tiers + 0.55);
  const tierH = step * 1.62;
  for (let i = tiers - 1; i >= 0; i--) {
    const apexY = topY + i * step;
    const endY = Math.min(bottomY, apexY + tierH);
    const maxHW = (W / 2 - 3.5) * (0.36 + 0.64 * ((i + 1) / tiers));
    for (let y = Math.floor(apexY); y <= Math.floor(endY); y++) {
      const t = clamp((y - apexY) / (endY - apexY), 0, 1);
      let hw = Math.max(1, Math.round(maxHW * Math.pow(t, 0.82)));
      // ragged needle fringe
      if (hash2(y, i, seed + 2) > 0.55) hw += 1;
      if (t > 0.82 && hash2(y, i, seed + 4) > 0.45) hw += 1;
      for (let x = -hw; x <= hw; x++) {
        const nx = (x + 0.25) / (hw + 0.5);
        const n = noise2(x * 0.32, y * 0.32, seed + i * 7) - 0.5;
        let v = 0.5 - nx * 0.34 - (1 - t) * 0.16 + n * 0.3 + (hash2(x, y, seed + 3) - 0.5) * 0.14;
        // lighter tips on the left, deep shade at the bottom of each bough
        if (t > 0.9) v -= 0.14;
        if (Math.abs(x) > hw - 1) v -= 0.08;
        const ci = v < 0.14 ? 0 : v < 0.34 ? 1 : v < 0.56 ? 2 : v < 0.75 ? 3 : v < 0.9 ? 4 : 5;
        P(ctx, cx + x, y, pal[ci]);
      }
      // little drooping needle tips along the lowest edge of each tier
      if (t > 0.86) {
        for (let x = -hw + 1; x < hw - 1; x += 4) {
          if (hash2(x + 50, y, seed + i) > 0.35) {
            const nx = x / (hw + 1);
            P(ctx, cx + x, y + 1, pal[nx < -0.15 ? 3 : 2]);
            if (hash2(x, y, seed + 9) > 0.6) P(ctx, cx + x, y + 2, pal[nx < -0.15 ? 2 : 1]);
          }
        }
      }
      // highlighted needle tufts
      if (t > 0.25 && t < 0.86) {
        for (let k = 0; k < 2; k++) {
          if (hash2(y, k + i * 9, seed + 12) > 0.62) {
            const px = cx - Math.round(hw * (0.15 + 0.45 * rng()));
            P(ctx, px, y, pal[4]); P(ctx, px + 1, y, pal[4]);
            if (rng() > 0.5) P(ctx, px + 1, y - 1, pal[5]);
          }
        }
      }
    }
  }
  // pointy tip
  R(ctx, cx - 1, topY - 1, 3, 3, pal[2]); P(ctx, cx, topY - 2, pal[3]); P(ctx, cx - 1, topY - 1, pal[3]); P(ctx, cx - 2, topY, pal[4]);
  // pine cones tucked into the boughs
  for (let k = 0; k < 3; k++) {
    const px = cx + Math.round((rng() - 0.5) * W * 0.4), py = topY + Math.round(step * (1.5 + k * 1.4));
    R(ctx, px, py, 2, 3, '#7a5137'); P(ctx, px, py, '#a6744c'); P(ctx, px + 1, py + 2, '#4a2f24');
  }
  outlineCanvas(c, '#152423', 110);
  addShadow(c, cx, base - 1, Math.round(W * 0.27), 4, 0.28);
  return { c, ox: cx, oy: base, w: W, h: H, seed };
}

export function buildTrees() {
  const t = {};
  t.oak0 = makeBroadleaf(11, 68, 94, FOLIAGE.oak, TRUNKS.oak, { tall: true, baseHalf: 5.8 });
  t.oak1 = makeBroadleaf(23, 58, 82, FOLIAGE.oak, TRUNKS.oak, {});
  t.oak2 = makeBroadleaf(37, 50, 70, FOLIAGE.deepOak, TRUNKS.oak, { baseHalf: 4.8 });
  t.oak3 = makeBroadleaf(53, 60, 84, FOLIAGE.deepOak, TRUNKS.oak, { tall: true, canopyDrop: 2 });
  t.birch0 = makeBroadleaf(41, 52, 84, FOLIAGE.birch, TRUNKS.birch, { tall: true, ryFactor: 0.32, baseHalf: 4.2, topHalf: 2.6, moss: false });
  t.birch1 = makeBroadleaf(67, 46, 74, FOLIAGE.birch, TRUNKS.birch, { ryFactor: 0.31, baseHalf: 3.8, topHalf: 2.4, moss: false });
  t.blossom0 = makeBroadleaf(61, 64, 88, FOLIAGE.blossom, TRUNKS.blossom, { blossom: true, canopyDrop: 1, baseHalf: 4.8 });
  t.blossom1 = makeBroadleaf(73, 56, 80, FOLIAGE.blossom, TRUNKS.blossom, { blossom: true, baseHalf: 4.4 });
  t.willow0 = makeBroadleaf(83, 72, 98, FOLIAGE.willow, TRUNKS.oak, { willow: true, tall: true, canopyDrop: 2, baseHalf: 6 });
  t.pine0 = makePine(29, 46, 92);
  t.pine1 = makePine(47, 40, 78);
  return t;
}
