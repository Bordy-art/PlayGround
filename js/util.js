// Willowmere — shared helpers, deterministic noise & tiny pixel-art toolkit
export const TILE = 16;
export const VIEW_W = 720;
export const VIEW_H = 450;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
export const mod = (n, m) => ((n % m) + m) % m;

// ---------------------------------------------------------------- randomness
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function hash3(x, y, z, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function noise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2(x, y, seed = 0, oct = 2) {
  let sum = 0, amp = 0.5, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += noise2(x, y, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    x *= 2.03; y *= 2.03;
  }
  return sum / norm;
}

export function pick(arr, r) {
  return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
}

// -------------------------------------------------------------------- colour
export function rgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function hex(r, g, b) {
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
export const lighten = (c, t) => mix(c, '#fff6df', t);
export const darken = (c, t) => mix(c, '#1a1218', t);

// ------------------------------------------------------------ canvas helpers
export function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, x: ctx };
}
export function canvasOnly(w, h) {
  return mkCanvas(w, h).c;
}

// pixel rect shortcut
export function R(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function P(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

// draw a pixelated circle / ellipse onto a context
export function fillEllipsePx(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const y0 = Math.ceil(cy - ry), y1 = Math.floor(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const t = (y - cy) / ry;
    const half = rx * Math.sqrt(Math.max(0, 1 - t * t));
    const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
    if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
  }
}

export function strokeEllipsePx(ctx, cx, cy, rx, ry, color, thickness = 1) {
  ctx.fillStyle = color;
  const steps = Math.max(24, Math.ceil((rx + ry) * 3));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
    ctx.fillRect(x, y, thickness, thickness);
  }
}

// Add a 1px dark contour around opaque pixels. Ignores semi-transparent pixels.
export function outlineCanvas(cv, color = '#2b1c1b', minAlpha = 110) {
  const ctx = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;
  const out = new Uint8ClampedArray(d);
  const [cr, cg, cb] = rgb(color);
  const opaque = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] >= minAlpha;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] !== 0) continue;
      if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) {
        out[i] = cr; out[i + 1] = cg; out[i + 2] = cb; out[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
  return cv;
}

// Pixelated translucent drop shadow under sprites. Draw AFTER outlineCanvas.
export function addShadow(cv, cx, baseY, rx, ry, alpha = 0.26, tint = [22, 32, 30]) {
  const ctx = cv.getContext('2d');
  ctx.save();
  ctx.fillStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${alpha})`;
  for (let y = -ry; y <= ry; y++) {
    const t = y / ry;
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    if (half > 0) ctx.fillRect(Math.round(cx - half), Math.round(baseY + y), half * 2, 1);
  }
  ctx.restore();
  return cv;
}

// tiny dithered pixel panel with cut corners (for UI & sprites)
export function cutRect(ctx, x, y, w, h, color, r = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x + r, y, w - 2 * r, h);
  ctx.fillRect(x, y + r, w, h - 2 * r);
}
export function frameCut(ctx, x, y, w, h, color, r = 2, t = 1) {
  ctx.fillStyle = color;
  // top / bottom
  ctx.fillRect(x + r, y, w - 2 * r, t);
  ctx.fillRect(x + r, y + h - t, w - 2 * r, t);
  // left / right
  ctx.fillRect(x, y + r, t, h - 2 * r);
  ctx.fillRect(x + w - t, y + r, t, h - 2 * r);
  // corner pixels
  for (let i = 0; i < r; i++) {
    ctx.fillRect(x + i, y + r - 1 - i, 1, 1);
    ctx.fillRect(x + w - 1 - i, y + r - 1 - i, 1, 1);
    ctx.fillRect(x + i, y + h - r + i, 1, 1);
    ctx.fillRect(x + w - 1 - i, y + h - r + i, 1, 1);
  }
}

// Pixel-art line (Bresenham) for UI ornaments
export function linePx(ctx, x0, y0, x1, y1, color, w = 1) {
  ctx.fillStyle = color;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let guard = 0; guard < 4000; guard++) {
    ctx.fillRect(x0, y0, w, w);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// format helpers
export function pad2(n) { return String(n).padStart(2, '0'); }
export function keyOf(tx, ty) { return tx + ',' + ty; }
export function tileOf(x, y) { return [Math.floor(x / TILE), Math.floor(y / TILE)]; }
