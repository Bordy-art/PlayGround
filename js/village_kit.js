// Willowmere — village centre-piece fountain, farm development projects, chickens, glows and extra icons.
import { mkCanvas, outlineCanvas, addShadow, R, P, hash2, mulberry32, clamp, lerp, linePx, fillEllipsePx } from './util.js';
import { drawRoof } from './building_kit.js';

function finish(c, cx, base, rx, ry, outline = '#282124', alpha = 0.28) {
  outlineCanvas(c, outline, 110);
  addShadow(c, cx, base, rx, ry, alpha);
  return c;
}

// ================================================================== fountain
export function makeFountain() {
  const W = 76, H = 80, cx = 38, base = 72;
  const { c, x: ctx } = mkCanvas(W, H);
  const stone = { d: '#4a4e5a', m: '#6c7180', l: '#8f95a4', h: '#b8bdc9', hi: '#dde1e7' };
  const water = { d: '#2d7796', m: '#3f93b0', l: '#63b6cc', h: '#9cdbe8', hi: '#d9f5fa' };

  // ----- lower basin (outer rim)
  fillEllipsePx(ctx, cx, 58, 34, 12, '#3a3d47');
  fillEllipsePx(ctx, cx, 57, 33, 11, stone.hi);
  fillEllipsePx(ctx, cx, 57, 31, 9.6, stone.l);
  fillEllipsePx(ctx, cx, 58, 29, 8.6, stone.m);
  fillEllipsePx(ctx, cx, 58.5, 26, 7.4, water.d);
  fillEllipsePx(ctx, cx, 59, 25, 6.6, water.m);
  // water glints
  for (const [gx, gy, gl] of [[24, 60, 6], [40, 62, 8], [48, 57, 5], [30, 56, 4], [52, 61, 3]]) {
    R(ctx, gx, gy, gl, 1, water.l); P(ctx, gx + 1, gy, water.h); P(ctx, gx + gl - 1, gy + 1, water.h);
  }
  // basin wall below rim
  for (let yy = 62; yy <= 71; yy++) {
    const t = (yy - 62) / 9;
    const hw = Math.round(30 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.15) / 0.9, 2))));
    R(ctx, cx - hw, yy, hw * 2, 1, yy < 64 ? stone.h : yy < 68 ? stone.l : stone.m);
  }
  R(ctx, cx - 26, 66, 10, 1, stone.d); R(ctx, cx + 2, 66, 11, 1, stone.d);
  R(ctx, cx - 22, 70, 44, 1, stone.d); R(ctx, cx - 14, 71, 28, 1, '#3a3d47');
  // block seams
  for (const bx of [-24, -10, 4, 18]) { R(ctx, cx + bx, 64, 1, 5, stone.d); }
  for (const bx of [-17, -3, 11]) { R(ctx, cx + bx, 62, 1, 2, stone.d); }
  // moss at the base
  R(ctx, cx - 26, 69, 4, 2, '#6e9463'); R(ctx, cx + 20, 68, 5, 2, '#6e9463'); P(ctx, cx - 23, 68, '#94b981'); P(ctx, cx + 24, 67, '#94b981');

  // ----- pedestal
  R(ctx, cx - 7, 28, 14, 30, stone.l);
  R(ctx, cx - 7, 28, 3, 30, stone.h); R(ctx, cx + 3, 28, 4, 30, stone.m);
  R(ctx, cx - 8, 50, 16, 6, stone.m); R(ctx, cx - 8, 50, 16, 1, stone.h); R(ctx, cx - 8, 55, 16, 1, stone.d);
  R(ctx, cx - 6, 36, 12, 2, stone.m); R(ctx, cx - 6, 36, 12, 1, stone.h);
  R(ctx, cx - 5, 42, 2, 8, stone.l); // carved channel
  P(ctx, cx + 1, 34, stone.hi); P(ctx, cx, 40, stone.hi);

  // ----- upper bowl
  fillEllipsePx(ctx, cx, 29, 19, 7, '#3a3d47');
  fillEllipsePx(ctx, cx, 27, 19, 6, stone.hi);
  fillEllipsePx(ctx, cx, 26.5, 17.5, 5.2, stone.l);
  fillEllipsePx(ctx, cx, 27, 15, 4.2, stone.m);
  fillEllipsePx(ctx, cx, 27.5, 13.5, 3.4, water.l);
  fillEllipsePx(ctx, cx, 28, 11, 2.4, water.m);
  R(ctx, cx - 9, 27, 6, 1, water.h); R(ctx, cx + 2, 28, 7, 1, water.h); P(ctx, cx + 5, 27, water.hi);
  // bowl underside stone
  for (let yy = 31; yy <= 35; yy++) {
    const hw = Math.round(13 - (yy - 31) * 2.6);
    R(ctx, cx - hw, yy, hw * 2, 1, yy < 33 ? stone.l : stone.m);
  }
  R(ctx, cx - 10, 32, 20, 1, stone.h);

  // ----- top finial & spout
  R(ctx, cx - 2, 12, 5, 14, stone.l); R(ctx, cx - 2, 12, 2, 14, stone.h); R(ctx, cx + 1, 12, 2, 14, stone.m);
  fillEllipsePx(ctx, cx, 13, 6, 3, stone.m); fillEllipsePx(ctx, cx, 12, 6, 2.6, stone.hi);
  fillEllipsePx(ctx, cx, 12, 4, 1.6, water.l);
  R(ctx, cx - 1, 8, 3, 4, stone.h); P(ctx, cx, 7, stone.hi); P(ctx, cx - 1, 9, water.hi);

  // ----- falling water streams
  const stream = (x, y0, y1, w = 1) => {
    for (let y = y0; y < y1; y += 3) {
      R(ctx, x, y, w, 2, water.h); P(ctx, x, y, water.hi);
    }
  };
  stream(cx - 15, 30, 54); stream(cx - 14, 32, 56, 1); stream(cx + 14, 30, 54); stream(cx + 15, 32, 56, 1);
  stream(cx - 6, 15, 24); stream(cx + 5, 15, 24);
  P(ctx, cx - 17, 55, water.hi); P(ctx, cx - 18, 57, water.h); P(ctx, cx + 16, 55, water.hi); P(ctx, cx + 18, 57, water.h);
  // little sparkles
  P(ctx, cx - 20, 50, water.hi); P(ctx, cx + 19, 46, water.hi); P(ctx, cx + 21, 52, water.h);

  finish(c, cx, base, 34, 6, '#23262e', 0.3);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ====================================================================== well
export function makeWell() {
  const W = 46, H = 60, cx = 23, base = 54;
  const { c, x: ctx } = mkCanvas(W, H);
  const stone = ['#59544d', '#7b756c', '#9a9487', '#bdb6a5', '#dbd3be'];
  // stone ring
  fillEllipsePx(ctx, cx, 44, 16, 6, '#4a4540');
  fillEllipsePx(ctx, cx, 42, 16, 5.5, stone[4]);
  fillEllipsePx(ctx, cx, 42, 14, 4.2, '#16222e');
  fillEllipsePx(ctx, cx, 43.5, 12, 2.8, '#274a63');
  R(ctx, cx - 6, 43, 4, 1, '#4f89a5'); P(ctx, cx + 2, 44, '#6fa9c2');
  // ring wall
  for (let yy = 42; yy <= 53; yy++) {
    const t = (yy - 42) / 11;
    const hw = Math.round(16.5 * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.max(0, t - 0.1) / 0.95, 2))));
    for (let xx = -hw; xx < hw; xx++) {
      let col = xx < -4 ? stone[3] : xx < 4 ? stone[2] : stone[1];
      const row = yy < 47 ? 0 : 1;
      if ((xx + row * 5 + 30) % 8 === 0 || (row === 1 && yy === 48)) col = stone[0];
      if (hash2(xx, yy, 5) > 0.9 && xx < 0) col = stone[4];
      P(ctx, cx + xx, yy, col);
    }
  }
  R(ctx, cx - 14, 52, 28, 1, stone[0]);
  R(ctx, cx - 10, 53, 20, 1, '#3f3a35');
  // posts
  for (const px of [cx - 15, cx + 11]) {
    R(ctx, px, 14, 4, 34, '#6a472f'); R(ctx, px, 14, 2, 34, '#956a45'); R(ctx, px, 14, 1, 33, '#c19264');
    R(ctx, px - 1, 14, 6, 2, '#b18256'); P(ctx, px - 1, 16, '#4b3121'); P(ctx, px + 4, 16, '#4b3121');
  }
  // axle & rope + bucket
  R(ctx, cx - 13, 22, 26, 3, '#5b3d2a'); R(ctx, cx - 13, 22, 26, 1, '#a1724a');
  R(ctx, cx + 13, 21, 5, 5, '#3f2c22'); R(ctx, cx + 14, 20, 3, 7, '#8f979c'); P(ctx, cx + 15, 20, '#c7ced2');
  R(ctx, cx - 1, 25, 1, 9, '#d8b98a'); P(ctx, cx, 25, '#f1d9ad');
  R(ctx, cx - 4, 33, 8, 6, '#7a5236'); R(ctx, cx - 4, 33, 8, 1, '#b18256'); R(ctx, cx - 2, 36, 4, 1, '#5a3b29'); P(ctx, cx - 4, 35, '#3e2a1e'); P(ctx, cx + 3, 35, '#3e2a1e');
  // little shingle roof
  drawRoof(ctx, { xtl: cx - 7, xtr: cx + 7, yt: 3, xbl: 3, xbr: 43, yb: 17, pal: { c0: '#4a2a28', c1: '#74382f', c2: '#964a38', c3: '#b96147', c4: '#d98762', ridge: '#f0b287', eave: '#351d1e', moss: '#7f945c' }, seed: 13, style: 'shingle' });
  finish(c, cx, base, 19, 4.5, '#231c1e', 0.28);
  return { c, ox: cx, oy: base, w: W, h: H };
}

// ================================================================ chicken coop
export function makeCoop() {
  const W = 128, H = 118, cx = 64, base = 110;
  const { c, x: ctx } = mkCanvas(W, H);
  const reds = ['#6e2a27', '#8b3530', '#a84539', '#c15a47', '#d97a60'];
  const cream = '#f1e3c3', creamD = '#c9b68f';

  // stone footing
  for (let yy = 101; yy <= 109; yy++) {
    for (let xx = 14; xx <= 114; xx++) {
      const row = yy < 105 ? 0 : 1;
      const bx = (xx + (row ? 7 : 0)) % 12, by = (yy - 101) % 4;
      if (bx === 0 || by === 0) { P(ctx, xx, yy, '#57524b'); continue; }
      let col = yy < 103 ? '#b3ab9a' : yy < 106 ? '#968f81' : '#7a746a';
      if (hash2(xx, yy, 21) > 0.88) col = '#cfc7b4';
      if (yy >= 108) col = '#615c53';
      P(ctx, xx, yy, col);
    }
  }
  // red plank wall
  for (let xx = 16; xx <= 112; xx++) {
    const seam = xx % 7 === 0;
    for (let yy = 50; yy <= 100; yy++) {
      let col = reds[2 + (hash2(xx, yy, 3) > 0.72 ? 1 : 0)];
      if (xx < 24) col = reds[1];
      if (xx > 104) col = reds[1];
      if (seam) col = reds[0];
      if (yy === 50) col = reds[4];
      if (yy >= 98) col = reds[1];
      if (hash2(xx, yy, 9) > 0.92 && !seam) col = reds[3];
      P(ctx, xx, yy, col);
    }
  }
  // white trim boards
  R(ctx, 16, 50, 3, 52, cream); R(ctx, 110, 50, 3, 52, cream);
  R(ctx, 16, 52, 3, 50, creamD); R(ctx, 110, 52, 3, 50, creamD);
  R(ctx, 16, 82, 97, 2, cream); R(ctx, 16, 83, 97, 1, creamD);
  // nest boxes on the left with straw and eggs
  for (let k = 0; k < 2; k++) {
    const nx = 24 + k * 20, ny = 72;
    R(ctx, nx, ny, 16, 12, '#3a2a22'); R(ctx, nx + 1, ny + 1, 14, 10, '#5a4130');
    R(ctx, nx + 1, ny + 8, 14, 3, '#e3c273'); P(ctx, nx + 3, ny + 7, '#f7df9a'); P(ctx, nx + 8, ny + 7, '#cfa85a'); P(ctx, nx + 12, ny + 7, '#f7df9a');
    R(ctx, nx + 3, ny + 8, 3, 3, '#fbf3e0'); P(ctx, nx + 4, ny + 8, '#ffffff'); P(ctx, nx + 3, ny + 10, '#cdbfa4');
    R(ctx, nx + 9, ny + 9, 3, 2, '#f3e6ce'); P(ctx, nx + 10, ny + 9, '#ffffff');
    R(ctx, nx - 1, ny + 12, 18, 2, '#8b5a3a'); R(ctx, nx - 1, ny + 12, 18, 1, '#b98252');
  }
  // little ramp + open doorway
  R(ctx, 56, 68, 26, 34, '#2e2021');
  R(ctx, 57, 69, 24, 32, '#43302c');
  R(ctx, 57, 69, 24, 2, '#c9b68f');
  R(ctx, 52, 68, 3, 36, cream); R(ctx, 83, 68, 3, 36, cream);
  R(ctx, 52, 68, 34, 3, cream); R(ctx, 53, 70, 32, 1, creamD);
  // ramp planks
  for (let k = 0; k < 6; k++) {
    R(ctx, 53 + k, 102 - k * 0, 32, 2, '#a5754a'); // landing
  }
  R(ctx, 50, 100, 38, 3, '#a5754a'); R(ctx, 50, 100, 38, 1, '#d2a170');
  for (let k = 0; k < 8; k++) {
    R(ctx, 54 + k * 2, 104 + k, 34 - k * 3, 1, k % 2 ? '#b98558' : '#9c6c43');
    R(ctx, 54 + k * 2, 105 + k, 34 - k * 3, 1, '#7c5435');
  }
  // straw on the landing
  for (const [sx, sy] of [[58, 99], [63, 98], [70, 99], [76, 98], [80, 100], [66, 100]]) { P(ctx, sx, sy, '#f4d988'); P(ctx, sx + 2, sy + 1, '#d3ae5c'); }

  // window with warm glass + white frame
  R(ctx, 92, 66, 15, 13, '#2f2422'); R(ctx, 93, 67, 13, 11, '#f3c76d'); R(ctx, 94, 68, 5, 4, '#ffe8a6'); R(ctx, 93, 72, 13, 6, '#d99f4f');
  R(ctx, 99, 67, 1, 11, '#f6ecd2'); R(ctx, 93, 72, 13, 1, '#f6ecd2');
  R(ctx, 91, 79, 17, 2, cream); R(ctx, 91, 79, 17, 1, '#fff8e5'); R(ctx, 91, 81, 17, 1, creamD);
  // tiny flower box
  R(ctx, 92, 82, 15, 4, '#7a4b31'); R(ctx, 92, 82, 15, 1, '#ad7650');
  for (let i = 0; i < 7; i++) { P(ctx, 92 + i * 2, 81 - (i % 2), i % 2 ? '#5c9a51' : '#7fc06a'); if (i % 2 === 0) P(ctx, 93 + i * 2, 80, i % 4 ? '#ff9fb8' : '#ffe273'); }

  // main roof
  drawRoof(ctx, { xtl: 42, xtr: 88, yt: 10, xbl: 2, xbr: 126, yb: 52, pal: { c0: '#4d2525', c1: '#74322d', c2: '#964236', c3: '#b35743', c4: '#d27a5c', ridge: '#eeb085', eave: '#331b1d', moss: '#7f945c' }, seed: 57, style: 'shingle' });

  // cupola + weather vane
  R(ctx, 56, 2, 16, 14, cream); R(ctx, 56, 2, 16, 2, '#fff6df'); R(ctx, 56, 12, 16, 1, creamD); R(ctx, 56, 2, 1, 14, creamD); R(ctx, 71, 2, 1, 14, creamD);
  R(ctx, 60, 5, 8, 7, '#2f2422'); R(ctx, 61, 6, 6, 5, '#f5cc76'); P(ctx, 61, 6, '#ffeab0'); R(ctx, 63, 6, 1, 5, '#f6ecd2');
  drawRoof(ctx, { xtl: 58, xtr: 70, yt: 0, xbl: 52, xbr: 76, yb: 4, pal: { c0: '#4d2525', c1: '#74322d', c2: '#964236', c3: '#b35743', c4: '#d27a5c', ridge: '#eeb085', eave: '#331b1d', moss: '#7f945c' }, seed: 57, style: 'shingle' });
  R(ctx, 63, -2, 2, 4, '#c8a258');
  // door frame shadow
  R(ctx, 55, 66, 28, 2, 'rgba(20,14,16,0.3)');

  finish(c, cx, base, 58, 6, '#281c1e', 0.3);
  return { c, ox: cx, oy: base - 2, w: W, h: H };
}

// ====================================================================== barn
export function makeBarn() {
  const W = 190, H = 164, cx = 95, base = 154;
  const { c, x: ctx } = mkCanvas(W, H);
  const reds = ['#5f2625', '#7f312c', '#9e3f35', '#b95142', '#d46d56'];
  const cream = '#f0e2c2', creamD = '#c4b18a', creamS = '#9d8a68';

  // stone footing
  for (let yy = 140; yy <= 152; yy++) {
    for (let xx = 14; xx <= 174; xx++) {
      const row = yy < 146 ? 0 : 1;
      const bx = (xx + (row ? 8 : 0)) % 14, by = (yy - 140) % 4;
      if (bx === 0 || by === 0) { P(ctx, xx, yy, '#514c46'); continue; }
      let col = yy < 142 ? '#b4ad9c' : yy < 146 ? '#979183' : yy < 150 ? '#7c766c' : '#655f57';
      if (hash2(xx, yy, 31) > 0.9) col = '#cec6b2';
      if (hash2(xx, yy, 37) > 0.955) col = '#74905f';
      P(ctx, xx, yy, col);
    }
  }
  // red board wall
  for (let xx = 16; xx <= 172; xx++) {
    const seam = xx % 8 === 0;
    for (let yy = 74; yy <= 139; yy++) {
      let col = reds[2 + (hash2(xx, yy, 7) > 0.7 ? 1 : 0)];
      if (xx < 26 || xx > 162) col = reds[1];
      if (seam) col = reds[0];
      if (yy === 74) col = reds[4];
      if (yy >= 137) col = reds[1];
      if (hash2(xx, yy, 13) > 0.93 && !seam) col = reds[3];
      P(ctx, xx, yy, col);
    }
  }
  // white corner trim + beam
  for (const tx of [16, 170]) { R(ctx, tx, 74, 4, 66, cream); R(ctx, tx + 2, 75, 2, 64, creamD); }
  R(ctx, 16, 102, 158, 3, cream); R(ctx, 16, 104, 158, 1, creamD);
  R(ctx, 16, 74, 158, 3, cream); R(ctx, 16, 76, 158, 1, creamD);
  // vertical white trims framing doors
  R(ctx, 58, 102, 4, 40, cream); R(ctx, 58 + 2, 104, 2, 37, creamD);
  R(ctx, 126, 102, 4, 40, cream); R(ctx, 128, 104, 2, 37, creamD);
  R(ctx, 62, 102, 64, 3, cream); R(ctx, 62, 104, 64, 1, creamD);

  // big double doors with X bracing
  R(ctx, 62, 105, 64, 36, '#5a2423');
  for (let half = 0; half < 2; half++) {
    const x0 = 65 + half * 30, w = 28, y0 = 107, h = 32;
    for (let xx = x0; xx < x0 + w; xx++) {
      for (let yy = y0; yy < y0 + h; yy++) {
        let col = reds[2 + (hash2(xx, yy, 41) > 0.68 ? 1 : 0)];
        if ((xx - x0) % 7 === 0) col = reds[0];
        if (yy === y0) col = reds[4];
        P(ctx, xx, yy, col);
      }
    }
    // white X brace
    linePx(ctx, x0, y0, x0 + w - 1, y0 + h - 1, cream, 3);
    linePx(ctx, x0 + w - 1, y0, x0, y0 + h - 1, cream, 3);
    linePx(ctx, x0 + 1, y0, x0 + w - 1, y0 + h - 2, creamD, 1);
    linePx(ctx, x0 + w - 2, y0, x0, y0 + h - 2, creamD, 1);
    // frame
    R(ctx, x0 - 2, y0 - 2, w + 4, 2, cream); R(ctx, x0 - 2, y0 + h, w + 4, 2, creamD);
    R(ctx, x0 - 2, y0 - 2, 2, h + 4, cream); R(ctx, x0 + w, y0 - 2, 2, h + 4, creamD);
    // iron handle
    R(ctx, half === 0 ? x0 + w - 5 : x0 + 2, y0 + 14, 3, 5, '#3d3a36'); P(ctx, half === 0 ? x0 + w - 5 : x0 + 2, y0 + 14, '#a9a59a');
  }
  R(ctx, 94, 105, 2, 36, '#3b1f1f');

  // hayloft door with hay
  R(ctx, 78, 50, 34, 26, '#5a2423');
  R(ctx, 81, 52, 28, 21, '#3d2b22');
  R(ctx, 83, 58, 24, 15, '#5c4127');
  for (let k = 0; k < 5; k++) { R(ctx, 84 + (k % 2) * 10, 55 + k * 3, 9, 2, k % 2 ? '#e9c66f' : '#f5d986'); P(ctx, 86 + k * 3, 55 + k * 3, '#c9a44e'); }
  R(ctx, 78, 50, 34, 3, cream); R(ctx, 78, 73, 34, 3, cream); R(ctx, 78, 50, 3, 26, cream); R(ctx, 109, 50, 3, 26, creamS); R(ctx, 78, 73, 34, 1, creamD);
  // tiny hayloft pulley beam
  R(ctx, 93, 36, 4, 14, '#8b5c3c'); R(ctx, 93, 36, 2, 14, '#c08e5f'); R(ctx, 88, 36, 14, 3, '#5f402d'); R(ctx, 88, 36, 14, 1, '#9c6f4b');

  // side windows
  for (const wx of [30, 138]) {
    R(ctx, wx - 2, 104, 24, 26, '#7c2a26');
    R(ctx, wx, 106, 20, 20, '#3a2620');
    R(ctx, wx + 2, 108, 16, 16, '#f2c56b');
    R(ctx, wx + 3, 109, 6, 5, '#ffedb0'); R(ctx, wx + 2, 117, 16, 7, '#d89f50');
    R(ctx, wx + 9, 108, 2, 16, cream); R(ctx, wx + 2, 115, 16, 2, cream);
    R(ctx, wx - 2, 104, 24, 2, cream); R(ctx, wx - 2, 126, 24, 3, cream); R(ctx, wx - 2, 128, 24, 1, creamD);
    // shutters swung open
    R(ctx, wx - 9, 105, 7, 21, reds[1]); R(ctx, wx - 9, 105, 7, 1, reds[3]); R(ctx, wx - 9, 108, 7, 1, reds[0]); R(ctx, wx - 9, 121, 7, 1, reds[0]);
    R(ctx, wx + 21, 105, 7, 21, reds[1]); R(ctx, wx + 21, 105, 7, 1, reds[3]); R(ctx, wx + 21, 108, 7, 1, reds[0]); R(ctx, wx + 21, 121, 7, 1, reds[0]);
    // flower box
    R(ctx, wx - 2, 128, 24, 4, '#7a4b31'); R(ctx, wx - 2, 128, 24, 1, '#ad7650');
    for (let i = 0; i < 11; i++) { P(ctx, wx - 1 + i * 2, 127 - (i % 2), i % 2 ? '#5c9a51' : '#7fc06a'); if (i % 3 === 0) P(ctx, wx + i * 2, 126, i % 2 ? '#ff9fb8' : '#ffe273'); }
  }

  // ----- gambrel roof
  const roofPal = { c0: '#4a2324', c1: '#6f2f2a', c2: '#933f33', c3: '#b35441', c4: '#d47b5c', ridge: '#eeb085', eave: '#31191c', moss: '#7d935c' };
  drawRoof(ctx, { xtl: 44, xtr: 146, yt: 10, xbl: 0, xbr: 190, yb: 66, pal: roofPal, seed: 71, style: 'shingle' });
  // upper gambrel tier
  drawRoof(ctx, { xtl: 78, xtr: 112, yt: 2, xbl: 40, xbr: 150, yb: 28, pal: roofPal, seed: 73, style: 'shingle', ridge: true });
  // cupola
  R(ctx, 87, 0, 16, 12, cream); R(ctx, 87, 0, 16, 2, '#fff6df'); R(ctx, 87, 10, 16, 1, creamD); R(ctx, 87, 0, 1, 12, creamD); R(ctx, 102, 0, 1, 12, creamS);
  R(ctx, 91, 3, 8, 7, '#33241f'); R(ctx, 92, 4, 6, 5, '#f0c166'); P(ctx, 92, 4, '#ffe9ac');
  drawRoof(ctx, { xtl: 90, xtr: 100, yt: -2, xbl: 83, xbr: 107, yb: 2, pal: roofPal, seed: 73, style: 'shingle', ridge: false });
  // weather vane rooster silhouette
  R(ctx, 94, 8, 2, 8, '#2d2828'); P(ctx, 94, 5, '#2d2828'); P(ctx, 95, 6, '#2d2828'); P(ctx, 93, 4, '#2d2828'); P(ctx, 92, 5, '#2d2828'); R(ctx, 95, 3, 3, 2, '#2d2828'); P(ctx, 98, 2, '#c94e42'); P(ctx, 96, 5, '#2d2828');
  R(ctx, 88, 6, 13, 1, '#2d2828'); P(ctx, 87, 5, '#2d2828'); P(ctx, 101, 7, '#2d2828');

  // hanging lantern by the doors
  R(ctx, 55, 105, 2, 4, '#2d2522'); R(ctx, 53, 109, 6, 7, '#2d2522'); R(ctx, 54, 110, 4, 5, '#ffd56e'); R(ctx, 55, 111, 2, 3, '#fff3bf');

  finish(c, cx, base, 86, 7, '#241a1c', 0.32);
  return { c, ox: cx, oy: base - 2, w: W, h: H };
}

// ================================================================== chickens
export function makeChickens() {
  const variants = [
    { body: '#f6f1e4', hi: '#fffdf6', shade: '#d5cdbc', wing: '#e3dccb', tail: '#efeadc' },
    { body: '#c98a52', hi: '#e3ab70', shade: '#9c6639', wing: '#b07644', tail: '#e0b27a' },
    { body: '#f1e3c6', hi: '#fff6e4', shade: '#cbb58e', wing: '#d9c8a6', tail: '#e8d8ba' }
  ];
  return variants.map((v, vi) => {
    const frames = {};
    for (const mode of ['idle', 'peck']) {
      const { c, x } = mkCanvas(16, 16);
      const cx = 8, base = 14;
      const headDrop = mode === 'peck' ? 3 : 0;
      // legs
      R(x, cx - 2, base - 3, 1, 3, '#e0983b'); R(x, cx + 2, base - 3, 1, 3, '#e0983b');
      P(x, cx - 3, base, '#c47c2a'); P(x, cx + 2, base, '#c47c2a');
      // tail
      R(x, cx + 4, 5, 2, 3, v.tail); P(x, cx + 5, 4, v.hi); P(x, cx + 6, 6, v.shade);
      // body
      fillEllipsePx(x, cx, 9, 5.4, 4.2, v.shade);
      fillEllipsePx(x, cx - 0.5, 8.4, 4.8, 3.6, v.body);
      fillEllipsePx(x, cx - 1.5, 7.4, 3.2, 1.8, v.hi);
      // wing
      R(x, cx + 0, 8, 4, 3, v.wing); P(x, cx + 1, 8, v.hi); P(x, cx + 3, 10, v.shade);
      // head
      const hx = mode === 'peck' ? cx - 5 : cx - 3, hy = 5 + headDrop;
      fillEllipsePx(x, hx + 1, hy + 2, 2.8, 2.8, v.shade);
      fillEllipsePx(x, hx + 0.5, hy + 1.5, 2.4, 2.4, v.body);
      P(x, hx - 0.5, hy + 0.5, v.hi);
      // comb + wattle
      P(x, hx, hy - 2, '#d94a4a'); P(x, hx + 1, hy - 2, '#e66060'); P(x, hx + 2, hy - 1, '#c43c3c');
      const bx = hx - 3, byy = hy + 2 + (mode === 'peck' ? 2 : 0);
      R(x, bx, byy, 2, 1, '#f2a53c'); P(x, bx, byy + 1, '#c97a25');
      P(x, hx - 1, byy + 2, '#d94a4a');
      // eye
      P(x, hx - 1, hy + 1, '#2a1d1e'); P(x, hx, hy + 1, '#2a1d1e');
      outlineCanvas(c, '#2a1d1e', 110);
      addShadow(c, cx, base, 5, 2, 0.25);
      frames[mode] = c;
    }
    return { frames, ox: 8, oy: 14, w: 16, h: 16 };
  });
}

// ===================================================================== glow
export function makeGlow(size = 128, inner = 'rgba(255,214,120,0.95)', mid = 'rgba(255,170,70,0.4)') {
  const { c, x } = mkCanvas(size, size);
  const r = size / 2;
  const g = x.createRadialGradient(r, r, 1, r, r, r);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(255,140,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

// ================================================================ extra icons
function icon(draw) {
  const { c, x } = mkCanvas(16, 16);
  draw(x);
  outlineCanvas(c, '#2a1b1c');
  return c;
}

export function buildExtraIcons() {
  const I = {};
  I.rod = icon((x) => {
    linePx(x, 3, 13, 12, 2, '#5a3522', 2);
    linePx(x, 2, 13, 11, 2, '#b77c47', 2);
    linePx(x, 3, 12, 11, 3, '#8a5a34', 1);
    P(x, 12, 2, '#e9c27e'); P(x, 13, 3, '#c8a258');
    R(x, 13, 4, 1, 6, '#e8e2cc'); P(x, 12, 5, '#cbc4ae'); P(x, 13, 10, '#f6f1e2');
    R(x, 12, 11, 3, 2, '#e64b4b'); P(x, 12, 11, '#ff948b'); P(x, 14, 12, '#a52f38');
    R(x, 5, 10, 3, 3, '#59524d'); R(x, 5, 10, 3, 1, '#8b837b');
  });
  I.berry = icon((x) => {
    R(x, 7, 2, 2, 3, '#4d8c45'); P(x, 8, 2, '#7ec267'); R(x, 9, 3, 3, 2, '#5da153'); P(x, 11, 3, '#9ad67c');
    const b = (bx, by) => { R(x, bx, by, 4, 4, '#9c2c42'); R(x, bx, by, 3, 3, '#d6425c'); P(x, bx + 1, by + 1, '#ff9aa8'); P(x, bx + 3, by + 3, '#7a1f32'); P(x, bx, by + 3, '#8a2439'); };
    b(3, 7); b(9, 7); b(6, 10);
  });
  I.honeybun = icon((x) => {
    R(x, 2, 7, 12, 6, '#b87a34'); R(x, 3, 6, 10, 6, '#e0a34e'); R(x, 4, 5, 8, 2, '#f2bf6b');
    R(x, 3, 5, 10, 1, '#f8e0a8'); R(x, 4, 4, 2, 1, '#fff1cf'); R(x, 10, 4, 2, 1, '#fff1cf'); P(x, 7, 8, '#fff1cf'); P(x, 8, 9, '#f8e0a8'); P(x, 5, 10, '#fff6de'); P(x, 11, 10, '#fff6de');
    R(x, 3, 12, 10, 1, '#8a5a26'); R(x, 5, 7, 2, 1, '#c9873a'); R(x, 9, 7, 2, 1, '#c9873a');
  });
  I.tonic = icon((x) => {
    R(x, 6, 2, 4, 2, '#b98b56'); R(x, 7, 1, 2, 1, '#e0b77e');
    R(x, 6, 4, 4, 2, '#a9d6c4'); R(x, 5, 6, 6, 7, '#d9eee2'); R(x, 5, 6, 1, 7, '#f4fbf7'); R(x, 10, 6, 1, 7, '#9fc4b3');
    R(x, 6, 8, 4, 4, '#4f9c86'); R(x, 6, 8, 4, 1, '#6fbfa6'); P(x, 8, 9, '#d9f3e8'); P(x, 7, 10, '#f2c95a'); P(x, 9, 10, '#f2c95a');
    R(x, 5, 13, 6, 2, '#a9d6c4'); R(x, 6, 13, 4, 1, '#8ec4b0');
  });
  const fishIcon = (body, hi, shade, belly, stripe) => icon((x) => {
    R(x, 3, 6, 7, 4, body); R(x, 4, 5, 5, 1, body); R(x, 4, 10, 5, 1, shade);
    R(x, 3, 6, 1, 4, hi); R(x, 5, 5, 3, 1, hi);
    R(x, 5, 9, 4, 2, belly);
    if (stripe) { R(x, 5, 7, 4, 1, stripe); P(x, 8, 7, stripe); }
    R(x, 9, 6, 2, 4, shade); R(x, 11, 4, 2, 3, body); R(x, 11, 9, 2, 3, body); P(x, 12, 3, hi); P(x, 12, 12, shade);
    P(x, 4, 7, '#f4fbfd'); P(x, 4, 8, '#1d2b36'); P(x, 10, 8, shade);
  });
  I.fish_carp = fishIcon('#c9934a', '#ecc27a', '#9a6a2f', '#f1dfb8', null);
  I.fish_trout = fishIcon('#5f9fb5', '#9ed4e0', '#3f7890', '#e3eef0', '#e58aa0');
  I.fish_catfish = fishIcon('#5c6577', '#8e98aa', '#3e4657', '#b6bfcc', null);
  return I;
}
