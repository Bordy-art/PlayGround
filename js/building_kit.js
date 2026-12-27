// Shared pixel-architecture toolkit used by every Willowmere building.
import {
  R, P, mix, lighten, darken, hash2, hash3, mulberry32, clamp, lerp, mod, linePx,
  outlineCanvas, addShadow, fillEllipsePx, strokeEllipsePx, mkCanvas
} from './util.js';

export const TRIM = { dark: '#3b261f', mid: '#744a30', light: '#a37246', hi: '#d0a06a' };
export const TRIM_LIGHT = { dark: '#4f3728', mid: '#936c45', light: '#c99b62', hi: '#edd0a0' };
export const STONE = { mortar: '#514c46', dark: '#74716b', mid: '#979287', light: '#b9b2a2', hi: '#d7cfba', moss: '#6d8b52' };
export const STONE_BLUE = { mortar: '#3d4757', dark: '#637186', mid: '#8796aa', light: '#aab8c7', hi: '#cfdae3', moss: '#668a6a' };
export const BRICK = { mortar: '#4e2d2a', dark: '#6d372f', mid: '#93483a', light: '#b65f4a', hi: '#d67c5c' };
export const GLASS = { dark: '#1d3b50', mid: '#2f6682', light: '#5294ae', hi: '#9bd4df', glint: '#e1f6f5' };

export function clipRect(ctx, x, y, w, h, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  fn();
  ctx.restore();
}

// ------------------------------------------------------------ masonry & walls
export function stoneBase(ctx, x, y, w, h, pal, seed, bw = 13, bh = 7) {
  clipRect(ctx, x, y, w, h, () => {
    R(ctx, Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h), pal.mortar);
    let row = 0;
    for (let yy = Math.floor(y); yy < y + h; yy += bh) {
      const off = (row % 2) * Math.floor(bw / 2);
      for (let xx = Math.floor(x) - off; xx < x + w; xx += bw) {
        const bx = Math.max(x, xx + 1), bx2 = Math.min(x + w, xx + bw);
        const wd = Math.round(bx2 - bx), ht = Math.min(bh - 1, Math.round(y + h - yy));
        if (wd <= 0 || ht <= 0) continue;
        const r = hash3(Math.round(xx / bw), row, seed, 17);
        const base = r < 0.3 ? pal.dark : r < 0.7 ? pal.mid : pal.light;
        R(ctx, bx, yy, wd, ht, base);
        if (ht > 2) {
          R(ctx, bx, yy, Math.max(0, wd - 1), 1, mix(base, pal.hi, 0.55));
          R(ctx, bx + 1, yy + ht - 1, Math.max(0, wd - 2), 1, mix(base, pal.mid, 0.35));
          if (r > 0.55) R(ctx, bx + 1, yy + 2, 2, 1, mix(base, pal.hi, 0.45));
        }
        // a little moss in a few mortar joints
        if (hash3(row, Math.round(xx / bw), seed, 5) > 0.82 && pal.moss) P(ctx, bx, yy + ht, pal.moss);
      }
      row++;
    }
    // grounding shade at very bottom
    R(ctx, x, y + h - 2, w, 2, 'rgba(25,22,26,0.22)');
  });
}

export function brickWall(ctx, x, y, w, h, pal, seed, bw = 9, bh = 4) {
  clipRect(ctx, x, y, w, h, () => {
    R(ctx, Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h), pal.mortar);
    let row = 0;
    for (let yy = Math.floor(y); yy < y + h; yy += bh) {
      const off = (row % 2) * Math.floor(bw / 2);
      for (let xx = Math.floor(x) - off; xx < x + w; xx += bw) {
        const bx = Math.max(x, xx + 1), bx2 = Math.min(x + w, xx + bw);
        const wd = Math.round(bx2 - bx), ht = Math.min(bh - 1, Math.round(y + h - yy));
        if (wd <= 0 || ht <= 0) continue;
        const r = hash3(Math.round(xx / bw), row, seed, 31);
        const base = r < 0.3 ? pal.dark : r < 0.72 ? pal.mid : pal.light;
        R(ctx, bx, yy, wd, ht, base);
        R(ctx, bx, yy, wd, 1, mix(base, pal.hi, 0.35));
        if (r > 0.8) P(ctx, bx + 1, yy + 1, pal.hi);
      }
      row++;
    }
  });
}

export function siding(ctx, x, y, w, h, pal, seed, rowH = 4) {
  // horizontal clapboard wooden siding
  clipRect(ctx, x, y, w, h, () => {
    R(ctx, x, y, w, h, pal.mid);
    for (let yy = 0; yy < h; yy += rowH) {
      const rowi = Math.floor(yy / rowH);
      for (let xx = 0; xx < w; xx += 5) {
        const r = hash3(xx >> 2, rowi, seed, 9);
        const c = r < 0.22 ? pal.dark : r < 0.64 ? pal.mid : pal.light;
        R(ctx, x + xx, y + yy + 1, Math.min(5, w - xx), rowH - 2, c);
      }
      R(ctx, x, y + yy, w, 1, pal.hi || pal.light);
      R(ctx, x, y + yy + rowH - 1, w, 1, pal.deep || pal.dark);
      // occasional vertical butt joint
      const seam = ((rowi * 37 + seed * 13) % Math.max(12, Math.floor(w / 2))) + 8;
      if (seam < w - 4) R(ctx, x + seam, y + yy + 1, 1, rowH - 2, pal.dark);
    }
    // soft grime toward the base
    R(ctx, x, y + h - 4, w, 4, 'rgba(40,30,28,0.10)');
  });
}

export function plaster(ctx, x, y, w, h, base, hi, lo, seed, speck = 0.16) {
  R(ctx, x, y, w, h, base);
  const rng = mulberry32(seed * 131 + 7);
  const n = Math.floor(w * h * 0.012);
  for (let i = 0; i < n; i++) {
    const px = x + 1 + Math.floor(rng() * (w - 2)), py = y + 1 + Math.floor(rng() * (h - 2));
    P(ctx, px, py, rng() < 0.5 ? hi : lo);
  }
  // gentle lower grime and upper eave shade
  R(ctx, x, y, w, 2, 'rgba(40,30,35,0.18)');
  R(ctx, x, y + h - 3, w, 3, 'rgba(60,40,35,0.10)');
}

export function trimV(ctx, x, y, h, pal, w = 3) {
  R(ctx, x, y, w, h, pal.mid);
  R(ctx, x, y, 1, h, pal.hi);
  R(ctx, x + w - 1, y, 1, h, pal.dark);
  P(ctx, x, y, pal.light); P(ctx, x, y + h - 1, pal.dark);
}

export function trimH(ctx, x, y, w, pal, h = 3) {
  R(ctx, x, y, w, h, pal.mid);
  R(ctx, x, y, w, 1, pal.hi);
  R(ctx, x, y + h - 1, w, 1, pal.dark);
}

export function beam(ctx, x0, y0, x1, y1, pal = TRIM, th = 2) {
  linePx(ctx, x0 + 1, y0 + 1, x1 + 1, y1 + 1, pal.dark, th + 1);
  linePx(ctx, x0, y0, x1, y1, pal.mid, th);
  linePx(ctx, x0, y0, x1, y1, pal.hi, 1);
}

// ------------------------------------------------------------------- roofing
export function drawRoof(ctx, o) {
  const { xtl, xtr, yt, xbl, xbr, yb, pal, seed, style = 'shingle', ridge = true, eave = true } = o;
  const H = Math.max(1, yb - yt);
  const rowH = style === 'tile' ? 6 : 5;
  const colW = style === 'tile' ? 7 : 8;
  // paint the roof plane pixel by pixel for shading control
  for (let y = yt; y <= yb; y++) {
    const t = (y - yt) / H;
    const xl = Math.round(lerp(xtl, xbl, t)), xr = Math.round(lerp(xtr, xbr, t));
    for (let x = xl; x <= xr; x++) {
      const nx = (x - (xl + xr) / 2) / Math.max(1, (xr - xl) / 2);
      const ny = t;
      let v = 0.5 - nx * 0.12 - ny * 0.2 + (hash2(Math.floor(x / 9), Math.floor(y / 9), seed + 4) - 0.5) * 0.22;
      const row = Math.floor((y - yt) / rowH);
      const off = (row % 2) * (colW >> 1);
      const lx = mod(x + off, colW), ly = mod(y - yt, rowH);
      const cell = Math.floor((x + off) / colW);
      v += (hash2(cell, row, seed) - 0.5) * 0.42;
      if (style === 'tile') {
        if (ly === 0) v += 0.28;
        if (ly === rowH - 1) v -= 0.3;
        if (lx === colW - 1) v -= 0.18;
        if (lx === 0) v += 0.08;
        v += (hash2(x, y, seed + 8) < 0.2 ? 0.09 : -0.02);
      } else {
        if (ly === 0) v += 0.24;
        if (ly === rowH - 1) v -= 0.28;
        if (ly === 1 && lx > 1 && lx < colW - 2) v += 0.08;
        if (lx === 0) v -= 0.2;
        v += (hash2(x, y, seed + 21) - 0.5) * 0.16;
      }
      // quantise into the 5-colour roof ramp
      const c = v < 0.2 ? pal.c0 : v < 0.4 ? pal.c1 : v < 0.6 ? pal.c2 : v < 0.8 ? pal.c3 : pal.c4;
      P(ctx, x, y, c);
    }
  }
  // mossy / sun-bleached weathering near the lower corners
  ctx.save();
  ctx.beginPath(); ctx.moveTo(xtl, yt); ctx.lineTo(xtr + 1, yt); ctx.lineTo(xbr + 1, yb + 1); ctx.lineTo(xbl, yb + 1); ctx.closePath(); ctx.clip();
  const rng = mulberry32(seed * 31 + 3);
  for (let i = 0; i < Math.floor((xbr - xbl) / 9); i++) {
    const x = Math.round(lerp(xbl + 4, xbr - 4, rng()));
    const y = Math.round(yb - rng() * 9);
    const c = rng() < 0.5 ? pal.moss || pal.c1 : pal.c0;
    R(ctx, x, y, 2 + Math.floor(rng() * 3), 1, c);
    if (rng() < 0.4) P(ctx, x + 1, y - 1, pal.c0);
  }
  ctx.restore();

  if (ridge) {
    const rx0 = Math.round(xtl) - 2, rx1 = Math.round(xtr) + 2;
    R(ctx, rx0, yt - 1, rx1 - rx0 + 1, 4, pal.c1);
    R(ctx, rx0, yt - 1, rx1 - rx0 + 1, 1, pal.ridge || pal.c4);
    R(ctx, rx0, yt - 2, rx1 - rx0 + 1, 1, pal.c3);
    R(ctx, rx0, yt + 2, rx1 - rx0 + 1, 1, pal.c0);
    for (let x = rx0 + 3; x < rx1; x += 6) {
      R(ctx, x, yt - 1, 1, 4, pal.c0);
      P(ctx, x + 1, yt - 1, pal.c4);
    }
    P(ctx, rx0 - 1, yt - 1, pal.c0); P(ctx, rx1 + 1, yt - 1, pal.c0);
  }
  if (eave) {
    const ex0 = Math.round(xbl) - 2, ex1 = Math.round(xbr) + 2;
    R(ctx, ex0, yb - 1, ex1 - ex0 + 1, 4, pal.c0);
    R(ctx, ex0, yb - 1, ex1 - ex0 + 1, 1, pal.c3);
    R(ctx, ex0, yb, ex1 - ex0 + 1, 2, pal.c1);
    R(ctx, ex0, yb + 2, ex1 - ex0 + 1, 1, pal.eave || '#2e1d1f');
    P(ctx, ex0 - 1, yb, pal.c0); P(ctx, ex1 + 1, yb, pal.c0);
    // little rafter tails
    for (let x = ex0 + 6; x < ex1 - 4; x += 14) {
      R(ctx, x, yb + 1, 2, 2, pal.c2);
      P(ctx, x, yb + 3, pal.eave || '#2e1d1f');
    }
    // contact shadow on the wall below the eave
    R(ctx, Math.round(xbl) + 3, yb + 3, Math.round(xbr - xbl) - 6, 2, 'rgba(30,22,28,0.28)');
  }
}

// ------------------------------------------------------------------- windows
export function drawWindow(ctx, x, y, w, h, o = {}) {
  const frame = o.frame || { dark: '#3b2924', mid: '#8d6841', light: '#c59a62', hi: '#e9c48a' };
  const glass = o.glass || GLASS;
  const arch = !!o.arch;
  const r = Math.floor(w / 2);
  const archInset = (dy) => {
    if (!arch || dy >= r) return 0;
    const q = r - dy;
    return Math.round(r - Math.sqrt(Math.max(0, r * r - q * q)));
  };
  // outer dark silhouette for arched tops
  for (let dy = 0; dy < h; dy++) {
    const ins = archInset(dy);
    R(ctx, x + ins, y + dy, w - ins * 2, 1, frame.dark);
  }
  // frame body (inset 1px)
  for (let dy = 1; dy < h; dy++) {
    const ins = archInset(dy) + 1;
    R(ctx, x + ins, y + dy, w - ins * 2, 1, frame.mid);
  }
  // frame top/left highlight
  for (let dy = 2; dy < Math.min(h, r + 2); dy++) {
    const ins = archInset(dy) + 2;
    P(ctx, x + ins, y + dy, frame.hi);
  }
  // glass pane area
  const gx = x + 2, gw = w - 4, gy = y + 2, gh = h - 5;
  for (let dy = 0; dy < gh; dy++) {
    const ins = arch ? archInset(dy + 1) + 1 : 0;
    R(ctx, gx + ins, gy + dy, gw - ins * 2, 1, glass.dark);
  }
  // glass gradient & diagonal glints
  for (let dy = 0; dy < gh; dy++) {
    const ins = arch ? archInset(dy + 1) + 1 : 0;
    const t = dy / Math.max(1, gh - 1);
    const base = t < 0.38 ? glass.dark : t < 0.72 ? glass.mid : glass.light;
    for (let dx = ins; dx < gw - ins; dx++) {
      const px = gx + dx, py = gy + dy;
      let c = base;
      const d = mod(px + py + (o.shift || 0), 13);
      if (d <= 1 && t < 0.72) c = glass.hi;
      else if (d === 2 && t > 0.2 && t < 0.72) c = mix(base, glass.hi, 0.5);
      else if (hash2(px, py, 5) > 0.94) c = mix(base, glass.glassLight || glass.light, 0.45);
      P(ctx, px, py, c);
    }
  }
  // shop shelves + produce behind the glass
  if (o.shop) {
    for (let dy = Math.floor(gh * 0.48); dy < gh; dy++) {
      const ins = arch ? archInset(dy + 1) + 1 : 0;
      R(ctx, gx + ins, gy + dy, gw - ins * 2, 1, 'rgba(68,40,30,0.36)');
    }
    const shelfY = gy + Math.floor(gh * 0.22), shelf2 = gy + Math.floor(gh * 0.58);
    R(ctx, gx + 1, shelfY, gw - 2, 1, '#d8b073');
    R(ctx, gx + 1, shelf2, gw - 2, 1, '#c79a60');
    const goods = ['#d85d52', '#e8b84a', '#7eb05a', '#d987a0', '#8fc1d4', '#c9864c'];
    const rng = mulberry32((o.seed || 1) * 53 + 3);
    for (let row = 0; row < 2; row++) {
      const sy = row === 0 ? shelfY : shelf2;
      for (let gx2 = gx + 3; gx2 < gx + gw - 3; gx2 += 5) {
        const c = goods[Math.floor(rng() * goods.length)];
        const hh = 2 + Math.floor(rng() * 2);
        R(ctx, gx2, sy - hh, 3, hh, c);
        P(ctx, gx2, sy - hh, lighten(c, 0.4));
      }
      const sy2 = row === 0 ? shelf2 : gy + gh - 2;
      for (let gx2 = gx + 4; gx2 < gx + gw - 3; gx2 += 7) {
        if (rng() < 0.55) { const c = goods[Math.floor(rng() * goods.length)]; R(ctx, gx2, sy2 - 3, 3, 3, c); P(ctx, gx2, sy2 - 3, lighten(c, 0.45)); }
      }
    }
  }
  // curtains (optional)
  if (o.curtain) {
    const cc = o.curtain;
    for (let dy = 0; dy < Math.min(gh, 6); dy++) {
      const ins = arch ? archInset(dy + 1) + 1 : 0;
      R(ctx, gx + ins, gy + dy, Math.max(0, 3 - Math.floor(dy / 3)), 1, cc);
      R(ctx, gx + gw - ins - Math.max(0, 3 - Math.floor(dy / 3)), gy + dy, Math.max(0, 3 - Math.floor(dy / 3)), 1, cc);
    }
  }
  // mullions
  const vx = x + Math.floor(w / 2) - (w % 2 ? 0 : 1);
  const midY = gy + Math.floor(gh * 0.48);
  R(ctx, vx, gy + (arch ? 2 : 0), 2, gh - (arch ? 2 : 0), frame.dark);
  P(ctx, vx, gy + (arch ? 2 : 0), frame.mid);
  R(ctx, gx, midY, gw, 2, frame.dark);
  R(ctx, gx + 1, midY, gw - 2, 1, frame.mid);
  // frame edge glints
  R(ctx, x + (arch ? 2 : 1), gy, 1, gh - 2, frame.light);
  if (w > 14) R(ctx, x + w - 2, gy + (arch ? 3 : 1), 1, gh - 3, frame.dark);
  // sill
  R(ctx, x - 2, y + h - 1, w + 4, 3, frame.dark);
  R(ctx, x - 1, y + h - 1, w + 2, 1, frame.hi);
  R(ctx, x - 1, y + h, w + 2, 1, frame.light);
  R(ctx, x, y + h + 1, w, 1, frame.mid);
  P(ctx, x - 2, y + h + 1, frame.dark); P(ctx, x + w + 1, y + h + 1, frame.dark);
}

export function drawShutters(ctx, x, y, w, h, pal, style = 'slat') {
  // drawn around window box (x,y,w,h): two side leaves
  const sw = 5;
  for (const sx of [x - sw - 1, x + w + 1]) {
    R(ctx, sx, y, sw, h - 2, pal.dark);
    R(ctx, sx + 1, y + 1, sw - 2, h - 4, pal.mid);
    R(ctx, sx + 1, y + 1, 1, h - 4, pal.hi);
    for (let yy = y + 3; yy < y + h - 5; yy += 3) {
      R(ctx, sx + 1, yy, sw - 2, 1, pal.dark);
      P(ctx, sx + 2, yy + 1, pal.light);
    }
    P(ctx, sx + 1, y, pal.dark); P(ctx, sx + sw - 2, y, pal.dark);
  }
}

export function drawFlowerBox(ctx, x, y, w, seed, kind = 'mixed') {
  // window-box / planter full of blooms. (x,y) is the top-left of the box.
  const leafs = ['#336b3d', '#4a8c45', '#69ab52', '#8fc868'];
  const blooms = kind === 'pink' ? ['#ff9fb4', '#f47f9c', '#ffd0dc']
    : kind === 'lavender' ? ['#b596e2', '#9a7bd0', '#e0cdf5']
    : kind === 'yellow' ? ['#ffe071', '#f4bd46', '#fff2b0']
    : kind === 'red' ? ['#f06a68', '#d84c55', '#ffb0a8']
    : ['#ff9fb4', '#ffe071', '#fff4e2', '#f58c78', '#b9a0ea'];
  const rng = mulberry32(seed * 71 + 11);
  // box
  R(ctx, x, y + 1, w, 4, '#5b3a28');
  R(ctx, x + 1, y + 1, w - 2, 1, '#b17e4c');
  R(ctx, x + 1, y + 2, w - 2, 2, '#8a5c37');
  R(ctx, x + 2, y + 4, w - 4, 1, '#4a2f24');
  // foliage
  for (let i = 0; i < w - 2; i += 2) {
    const lc = leafs[Math.floor(rng() * 3)];
    R(ctx, x + 1 + i, y - 2 - Math.floor(rng() * 3), 2, 3 + Math.floor(rng() * 2), lc);
    if (rng() < 0.45) P(ctx, x + 1 + i, y - 1, leafs[3]);
  }
  // trailing leaves
  for (let i = 1; i < w - 2; i += 4) {
    if (rng() < 0.6) R(ctx, x + i, y + 5, 1, 2 + Math.floor(rng() * 2), leafs[1]);
  }
  // blossoms
  for (let i = 1; i < w - 2; i += 3) {
    const c = blooms[Math.floor(rng() * blooms.length)];
    const by = y - 3 - Math.floor(rng() * 2);
    R(ctx, x + i, by, 2, 2, c);
    P(ctx, x + i, by, lighten(c, 0.35));
    P(ctx, x + i + 1, by + 1, darken(c, 0.2));
    if (rng() < 0.35) P(ctx, x + i - 1, by + 1, c);
  }
}

// --------------------------------------------------------------------- doors
export function drawDoor(ctx, x, yBottom, w, h, o = {}) {
  const pal = o.pal || { dark: '#3b251b', mid: '#7a4e31', light: '#a66e43', hi: '#cc985f', panel: '#8a5a38' };
  const trim = o.trim || TRIM;
  const arch = !!o.arch;
  const y = yBottom - h;
  const r = Math.floor(w / 2);
  const insetFor = (dy) => {
    if (!arch || dy >= r) return 0;
    const q = r - dy;
    return Math.round(r - Math.sqrt(Math.max(0, r * r - q * q)));
  };
  // outer frame / arch
  for (let dy = -2; dy < h; dy++) {
    const ins = insetFor(Math.max(0, dy)) + (arch ? Math.round(r * 0.25 * Math.max(0, 1 - Math.max(0, dy) / 5)) : 0);
    R(ctx, x - 2 + ins, y + dy, w + 4 - ins * 2, 1, trim.dark);
  }
  for (let dy = 0; dy < h; dy++) {
    const ins = insetFor(dy) + 1;
    R(ctx, x + ins, y + dy, w - ins * 2, 1, trim.mid);
  }
  // door body
  for (let dy = 1; dy < h; dy++) {
    const ins = (arch ? insetFor(dy) + 1 : 0) + 2;
    R(ctx, x + ins, y + dy, w - ins * 2, 1, pal.mid);
  }
  // planks and panels within the door silhouette
  ctx.save();
  ctx.beginPath();
  if (arch) {
    ctx.moveTo(x + 2 + insetFor(1) + 1, y);
    ctx.lineTo(x + w - 3 - insetFor(1) - 1, y);
    ctx.lineTo(x + w - 3, y + r);
    ctx.lineTo(x + w - 2, yBottom);
    ctx.lineTo(x + 2, yBottom);
    ctx.lineTo(x + 2, y + r);
    ctx.closePath();
  } else {
    ctx.rect(x + 2, y, w - 4, h);
  }
  ctx.clip();
  for (let px = x + 3; px < x + w - 3; px += 4) {
    R(ctx, px, y, 1, h, pal.dark);
    R(ctx, px + 1, y, 1, h, mix(pal.mid, pal.light, 0.35));
  }
  if (o.style === 'glass') {
    // glazed shop door
    const gx = x + 5, gy = y + 6, gw = w - 10, gh = Math.floor(h * 0.46);
    R(ctx, gx - 1, gy - 1, gw + 2, gh + 2, pal.dark);
    R(ctx, gx, gy, gw, gh, GLASS.dark);
    R(ctx, gx, gy + Math.floor(gh * 0.4), gw, Math.ceil(gh * 0.6), GLASS.mid);
    R(ctx, gx + 1, gy + Math.floor(gh * 0.72), gw - 2, Math.ceil(gh * 0.28), GLASS.light);
    for (let i = 0; i < gw; i++) { P(ctx, gx + i, gy + i % 4, GLASS.hi); P(ctx, gx + i, gy + 1 + i % 4, GLASS.hi); }
    R(ctx, gx + Math.floor(gw / 2), gy, 1, gh, pal.dark);
    R(ctx, gx, gy + Math.floor(gh / 2), gw, 1, pal.dark);
    // little OPEN card
    R(ctx, gx + 3, gy + gh - 6, 7, 4, '#fff1d0'); P(ctx, gx + 4, gy + gh - 4, '#c74845'); P(ctx, gx + 6, gy + gh - 4, '#c74845');
    // lower panels
    R(ctx, x + 6, y + Math.floor(h * 0.62), w - 12, 2, pal.dark);
    R(ctx, x + 6, y + Math.floor(h * 0.62) + 2, w - 12, 1, pal.hi);
    R(ctx, x + 6, yBottom - 10, w - 12, 1, pal.dark);
    R(ctx, x + 6, yBottom - 7, w - 12, 1, pal.hi);
  } else if (o.style === 'barn') {
    // white cross braces
    beam(ctx, x + 4, y + 4, x + w - 5, yBottom - 4, { dark: pal.dark, mid: pal.hi, hi: pal.hi }, 1);
    beam(ctx, x + w - 5, y + 4, x + 4, yBottom - 4, { dark: pal.dark, mid: pal.hi, hi: pal.hi }, 1);
  } else if (o.style === 'double') {
    R(ctx, x + Math.floor(w / 2), y + 2, 2, h, pal.dark);
    for (const side of [-1, 1]) {
      const cx = x + w / 2 + side * (w / 4);
      R(ctx, Math.round(cx - 5), y + 8, 10, 12, pal.dark);
      R(ctx, Math.round(cx - 4), y + 9, 8, 10, pal.panel || pal.light);
      R(ctx, Math.round(cx - 3), y + 10, 2, 8, pal.hi);
      R(ctx, Math.round(cx - 5), yBottom - 16, 10, 11, pal.dark);
      R(ctx, Math.round(cx - 4), yBottom - 15, 8, 9, pal.panel || pal.light);
      // little window in each leaf
      R(ctx, Math.round(cx - 4), y + 12, 8, 6, GLASS.mid);
      R(ctx, Math.round(cx - 3), y + 12, 3, 2, GLASS.hi);
    }
    R(ctx, x + w / 2 - 3, y + Math.floor(h * 0.55), 2, 4, '#f0c659');
    R(ctx, x + w / 2 + 2, y + Math.floor(h * 0.55), 2, 4, '#f0c659');
  } else {
    // top window or carved panel
    if (o.window !== false) {
      const gw = Math.max(8, Math.min(10, w - 12)), gh2 = 8;
      const gx = x + Math.floor((w - gw) / 2);
      R(ctx, gx, y + 6, gw, gh2, pal.dark);
      R(ctx, gx + 1, y + 7, gw - 2, gh2 - 2, GLASS.dark);
      R(ctx, gx + 1, y + 7 + 4, gw - 2, gh2 - 6, GLASS.mid);
      R(ctx, gx + 2, y + 8, 2, 2, GLASS.hi);
      R(ctx, gx + Math.floor(gw / 2), y + 7, 1, gh2 - 2, pal.light);
      R(ctx, gx, y + 7 + Math.floor(gh2 / 2), gw, 1, pal.light);
      R(ctx, x + 5, y + 18, w - 10, 1, pal.dark);
      R(ctx, x + 5, y + 19, w - 10, 1, pal.hi);
    }
    // lower panel
    R(ctx, x + 5, yBottom - 13, w - 10, 1, pal.dark);
    R(ctx, x + 5, yBottom - 12, w - 10, 1, pal.hi);
    R(ctx, x + 5, yBottom - 4, w - 10, 1, pal.dark);
  }
  ctx.restore();
  // knob + highlight
  const kx = o.knobLeft ? x + 5 : x + w - 6, ky = y + Math.floor(h * 0.56);
  R(ctx, kx - 1, ky, 2, 3, '#8b6324'); P(ctx, kx - 1, ky, '#ffe37c'); P(ctx, kx, ky + 2, '#5b3c18');
  // frame highlights
  R(ctx, x - 1 + (arch ? 2 : 0), y + (arch ? 6 : 0), 1, h - (arch ? 6 : 0), trim.light);
  R(ctx, x + w + (arch ? 0 : 0), y + (arch ? 8 : 0), 1, h - (arch ? 8 : 0), trim.dark);
  // top lintel
  R(ctx, x - (arch ? 1 : 4), yBottom, w + (arch ? 2 : 8), 2, trim.dark);
  R(ctx, x - (arch ? 1 : 4), yBottom, w + (arch ? 2 : 8), 1, trim.mid);
}

export function stoneStep(ctx, x, y, w, h, pal = STONE) {
  R(ctx, x, y, w, h, pal.mortar);
  R(ctx, x + 1, y, w - 2, h - 2, pal.light);
  R(ctx, x + 1, y, w - 2, 1, pal.hi);
  R(ctx, x + 2, y + h - 2, w - 4, 2, pal.mid);
  R(ctx, x + 1, y + h, w - 2, 1, pal.dark);
  for (let px = x + 8; px < x + w - 4; px += 11) { R(ctx, px, y + 1, 1, h - 3, pal.mid); P(ctx, px + 1, y + 1, pal.hi); }
}

// -------------------------------------------------------------------- awnings
export function drawAwning(ctx, x, y, w, h, a, b, o = {}) {
  const stripe = o.stripe || 8;
  const drop = o.drop !== false;
  // shadow underneath
  R(ctx, x + 2, y + h + 1, w, o.shadow === false ? 1 : 3, 'rgba(30,22,26,0.25)');
  // top shadow line
  R(ctx, x, y - 1, w, 1, '#2b1b1e');
  for (let i = 0; i < w; i++) {
    const useA = Math.floor(i / stripe) % 2 === 0;
    const pal = useA ? a : b;
    const px = x + i;
    R(ctx, px, y, 1, h, pal.mid);
    R(ctx, px, y, 1, 1, pal.hi);
    R(ctx, px, y + 1, 1, 2, pal.light);
    R(ctx, px, y + h - 2, 1, 2, pal.dark);
  }
  // fabric fold highlights / vertical shading at stripe edges
  for (let i = 0; i < w; i += stripe) {
    R(ctx, x + i, y + 2, 1, h - 3, 'rgba(35,25,25,0.18)');
    R(ctx, x + i + 1, y + 2, 1, h - 3, 'rgba(255,245,220,0.18)');
  }
  if (drop) {
    for (let i = 0; i < w; i += stripe) {
      const useA = Math.floor(i / stripe) % 2 === 0;
      const pal = useA ? a : b;
      const sw = Math.min(stripe - 1, w - i);
      R(ctx, x + i + 1, y + h, sw - 1, 1, pal.dark);
      R(ctx, x + i + 2, y + h + 1, Math.max(0, sw - 3), 1, pal.mid);
      if (sw > 5) P(ctx, x + i + 2, y + h, pal.mid);
    }
  }
  // end caps
  R(ctx, x - 1, y, 1, h + 1, '#2b1b1e');
  R(ctx, x + w, y, 1, h + 1, '#2b1b1e');
}

// -------------------------------------------------------------------- chimneys
export function drawChimney(ctx, x, yTop, w, yBot, seed, pal = BRICK, cap = 'stone') {
  // soft cast shadow on the roof to the right
  R(ctx, x + w, yTop + 5, 4, yBot - yTop - 4, 'rgba(25,18,25,0.22)');
  brickWall(ctx, x, yTop + 3, w, yBot - yTop - 3, pal, seed, 7, 4);
  // shaded right edge and lit left edge
  R(ctx, x, yTop + 3, 1, yBot - yTop - 3, 'rgba(255,225,180,0.22)');
  R(ctx, x + w - 2, yTop + 3, 2, yBot - yTop - 3, 'rgba(25,15,20,0.28)');
  // cap
  const capBase = cap === 'metal' ? '#5e6a70' : '#a8a294';
  R(ctx, x - 2, yTop, w + 4, 3, '#2b2122');
  R(ctx, x - 2, yTop, w + 4, 2, capBase);
  R(ctx, x - 1, yTop, w + 2, 1, lighten(capBase, 0.45));
  R(ctx, x - 2, yTop + 2, w + 4, 1, darken(capBase, 0.4));
  // soot mouth
  R(ctx, x + 2, yTop, w - 4, 1, '#2a2024');
  P(ctx, x + 3, yTop, '#d9c9a8');
}

// ----------------------------------------------------------------------- signs
export function drawSign(ctx, x, y, w, h, o = {}) {
  const bg = o.bg || '#355b46', trim = o.trim || TRIM, fg = o.fg || '#f2d488';
  // outer wood + gold pin border
  R(ctx, x - 2, y - 2, w + 4, h + 4, trim.dark);
  R(ctx, x - 1, y - 1, w + 2, h + 2, trim.mid);
  R(ctx, x - 1, y - 1, w + 2, 1, trim.hi);
  R(ctx, x, y, w, h, bg);
  R(ctx, x, y, w, 1, lighten(bg, 0.25));
  R(ctx, x, y + h - 1, w, 1, darken(bg, 0.35));
  // corner studs
  for (const [cx, cy] of [[x + 1, y + 1], [x + w - 2, y + 1], [x + 1, y + h - 2], [x + w - 2, y + h - 2]]) P(ctx, cx, cy, '#e8bd5c');
  const icon = o.icon || 'leaf';
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  if (icon === 'wheat') {
    for (let i = -4; i <= 4; i++) { P(ctx, cx + i, cy + 4 - i, '#c79a4b'); if (i > -4 && i < 4) { P(ctx, cx + i - 1, cy + 4 - i, fg); P(ctx, cx + i, cy + 3 - i, fg); } }
    P(ctx, cx, cy - 5, fg); P(ctx, cx + 1, cy - 4, fg); P(ctx, cx - 1, cy - 4, '#e6b85c'); P(ctx, cx + 1, cy - 2, fg); P(ctx, cx - 1, cy - 1, fg);
  } else if (icon === 'bread') {
    R(ctx, cx - 5, cy - 1, 11, 5, '#d99b52'); R(ctx, cx - 4, cy - 2, 8, 2, '#f0c579'); R(ctx, cx - 4, cy + 4, 8, 1, '#a96b32');
    P(ctx, cx - 3, cy - 1, '#fff0c0'); P(ctx, cx, cy - 2, '#fff0c0'); P(ctx, cx + 3, cy - 1, '#fff0c0'); P(ctx, cx, cy + 2, '#b97b3a'); P(ctx, cx + 2, cy + 2, '#b97b3a');
  } else if (icon === 'leaf') {
    R(ctx, cx - 1, cy - 5, 3, 2, fg); R(ctx, cx - 3, cy - 3, 6, 4, '#7cc069'); R(ctx, cx - 4, cy - 1, 5, 3, '#5aa653'); R(ctx, cx - 4, cy + 2, 3, 2, '#438a48');
    linePx(ctx, cx - 5, cy + 5, cx + 2, cy - 3, '#d8efaa'); P(ctx, cx + 3, cy - 4, fg); P(ctx, cx - 2, cy - 3, '#c6e99d');
  } else if (icon === 'saw') {
    R(ctx, cx - 5, cy - 3, 9, 5, '#d9e1e4'); R(ctx, cx - 5, cy - 3, 9, 1, '#f5f8f8'); P(ctx, cx - 4, cy + 2, '#93a2aa'); P(ctx, cx - 2, cy + 2, '#93a2aa'); P(ctx, cx, cy + 2, '#93a2aa'); P(ctx, cx + 2, cy + 2, '#93a2aa');
    R(ctx, cx + 3, cy - 4, 4, 6, '#9c6238'); R(ctx, cx + 3, cy - 4, 1, 5, '#c98f58'); P(ctx, cx + 5, cy - 2, '#f3d27c');
  } else if (icon === 'clock') {
    R(ctx, cx - 4, cy - 4, 8, 8, fg); R(ctx, cx - 3, cy - 5, 6, 10, fg); R(ctx, cx - 4, cy - 2, 8, 4, fg);
    R(ctx, cx - 2, cy - 2, 4, 4, '#fff3cf'); R(ctx, cx, cy - 2, 1, 3, '#5b3b24'); R(ctx, cx, cy, 2, 1, '#5b3b24');
  } else if (icon === 'rose') {
    R(ctx, cx - 3, cy - 3, 5, 2, '#ff9fb4'); R(ctx, cx - 4, cy - 1, 7, 3, '#f27f9b'); R(ctx, cx - 2, cy + 2, 4, 1, '#d65f82'); P(ctx, cx - 1, cy - 1, '#ffd9e1'); P(ctx, cx + 3, cy + 3, '#6bb057'); P(ctx, cx - 4, cy + 3, '#6bb057');
  } else {
    R(ctx, cx - 3, cy - 2, 6, 4, fg); P(ctx, cx - 1, cy - 1, '#fff4c4');
  }
  // hanging chain stubs
  if (o.hang) { P(ctx, x + 3, y - 4, '#3b2a25'); P(ctx, x + w - 4, y - 4, '#3b2a25'); P(ctx, x + 3, y - 3, '#c8a258'); P(ctx, x + w - 4, y - 3, '#c8a258'); }
}

// ------------------------------------------------------------------------ ivy
export function drawIvy(ctx, x, y, w, h, seed, o = {}) {
  const n = o.count || Math.floor(w * h / 38);
  const rng = mulberry32(seed * 97 + 3);
  const darks = ['#2d5c3b', '#346b41', '#3d7745'];
  const lights = ['#5aa551', '#7bbe5e', '#9cd276'];
  const flower = o.roses ? ['#ffd2dd', '#f58ca8', '#ffb1c2'] : ['#fff2f7', '#ffe27c'];
  for (let i = 0; i < n; i++) {
    const px = Math.round(x + rng() * w);
    const py = Math.round(y + Math.pow(rng(), 0.7) * h);
    R(ctx, px, py, 2, 2, darks[Math.floor(rng() * 3)]);
    P(ctx, px + 2, py - 1, lights[Math.floor(rng() * 3)]);
    P(ctx, px - 1, py + 1, darks[Math.floor(rng() * 3)]);
    if (rng() < 0.5) { P(ctx, px + 1, py - 1, lights[Math.floor(rng() * 2)]); P(ctx, px + 1, py + 2, darks[0]); }
    if (rng() < (o.roses ? 0.2 : 0.06)) {
      const c = flower[Math.floor(rng() * flower.length)];
      P(ctx, px + 1, py - 2, c); P(ctx, px + 2, py - 2, lighten(c, 0.3));
    }
  }
  // a couple of hanging wisps
  if (o.drips !== false) {
    for (let i = 0; i < Math.max(1, Math.floor(w / 20)); i++) {
      const px = Math.round(x + 4 + rng() * (w - 8));
      const len = 4 + Math.floor(rng() * 8);
      for (let k = 0; k < len; k++) P(ctx, px + (k % 3 === 2 ? 1 : 0), y + h + k, k % 2 ? darks[1] : lights[0]);
    }
  }
}

// ------------------------------------------------------------------- finished
export function finishBuilding({ c, ctx, w, h, baseY, shadowRx, shadowRy = 4, outline = '#2a1c1e' }) {
  // tiny ground contact shading under the walls
  R(ctx, Math.round(w / 2 - (shadowRx || w * 0.42)), baseY - 1, Math.round((shadowRx || w * 0.42) * 2), 2, 'rgba(22,18,22,0.24)');
  outlineCanvas(c, outline, 110);
  // soft pixel shadow pooled at the footer
  ctx.save();
  ctx.fillStyle = 'rgba(20,26,26,0.24)';
  const rx = Math.round(shadowRx || w * 0.46), cy = baseY + 2;
  for (let y = -1; y <= shadowRy; y++) {
    const t = y / (shadowRy + 1);
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    if (half > 0) ctx.fillRect(Math.round(w / 2 - half), cy + y, half * 2, 1);
  }
  ctx.restore();
  return c;
}

export { R, P, mix, lighten, darken, hash2, hash3, mulberry32, clamp, lerp, mod, linePx };
