// Town Hall, Herbalist Cottage, Carpenter Workshop and the park Gazebo.
import { mkCanvas, R, P, mix, lighten, darken, hash2, hash3, mulberry32, linePx, fillEllipsePx, strokeEllipsePx } from './util.js';
import {
  TRIM, TRIM_LIGHT, STONE, STONE_BLUE, BRICK, GLASS, clipRect, stoneBase, brickWall, siding, plaster,
  trimV, trimH, beam, drawRoof, drawWindow, drawShutters, drawFlowerBox, drawDoor, stoneStep,
  drawAwning, drawChimney, drawSign, drawIvy, finishBuilding
} from './building_kit.js';
import { drawLantern } from './buildings_a.js';

function drawRoundWindow(ctx, cx, cy, r, frame, glass = GLASS) {
  fillEllipsePx(ctx, cx, cy, r + 2, r + 2, frame.dark);
  fillEllipsePx(ctx, cx, cy, r + 1, r + 1, frame.mid);
  fillEllipsePx(ctx, cx - 0.5, cy - 0.5, r, r, glass.dark);
  fillEllipsePx(ctx, cx, cy + 1, r - 2, r - 2, glass.mid);
  for (let yy = -r + 1; yy < r - 1; yy++) {
    for (let xx = -r + 1; xx < r - 1; xx++) {
      if (xx * xx + yy * yy >= (r - 1.5) * (r - 1.5)) continue;
      const d = ((xx + yy + 40) % 11 + 11) % 11;
      if (d <= 1) P(ctx, cx + xx, cy + yy, glass.hi);
      else if (d === 2 && yy < 1) P(ctx, cx + xx, cy + yy, mix(glass.mid, glass.hi, 0.5));
    }
  }
  // cross mullions
  R(ctx, cx - 1, cy - r, 2, r * 2, frame.dark);
  R(ctx, cx - r, cy, r * 2 + 1, 2, frame.dark);
  R(ctx, cx - 1, cy - r + 1, 1, r - 1, frame.light);
  R(ctx, cx - r + 1, cy, r * 2 - 2, 1, frame.light);
  // rim highlight top-left
  for (let i = 0; i < 8; i++) { const a = Math.PI * (1.05 + i * 0.06); P(ctx, cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1), frame.hi); }
  // sill shadow
  R(ctx, cx - r, cy + r + 2, r * 2 + 1, 1, 'rgba(20,15,25,0.35)');
}

// ================================================================ TOWN HALL
export function makeTownHall() {
  const w = 206, h = 182, baseY = 174;
  const { c, x: ctx } = mkCanvas(w, h);
  const cx = w / 2;
  const wallBottom = 164, wallTop = 86;
  const roofPal = { c0: '#1f3049', c1: '#2c4565', c2: '#3c5c82', c3: '#537ba3', c4: '#7ba3c6', ridge: '#b5d3e8', eave: '#172334', moss: '#789a8c' };
  const cream = '#ecdfc2', creamHi = '#fbf1d9', creamLo = '#cdb992';
  const stoneWall = { mortar: '#4f4c48', dark: '#78746c', mid: '#9b9588', light: '#bdb6a5', hi: '#dbd3be', moss: '#6f8d61' };
  const trim = TRIM_LIGHT;
  const winFrame = { dark: '#2e3540', mid: '#73828f', light: '#aebdc6', hi: '#e3edf0' };
  const doorPal = { dark: '#3a251e', mid: '#6d4430', light: '#986440', hi: '#c58e5a', panel: '#825335' };
  const shutter = { dark: '#243852', mid: '#35516f', light: '#537598', hi: '#89abc7' };

  // stone ground floor and plastered upper storey
  stoneBase(ctx, 22, 116, 162, 48, stoneWall, 9, 16, 8);
  plaster(ctx, 22, 86, 162, 31, cream, creamHi, creamLo, 43);
  trimH(ctx, 22, 113, 162, trim, 4);
  trimV(ctx, 22, 84, 80, trim, 4);
  trimV(ctx, 180, 84, 80, trim, 4);
  trimV(ctx, 70, 86, 28, trim, 3);
  trimV(ctx, 136, 86, 28, trim, 3);

  // upper arched windows & shutters
  for (const wx of [42, 144]) {
    drawShutters(ctx, wx, 91, 20, 22, shutter);
    drawWindow(ctx, wx, 91, 20, 22, { frame: trim, arch: true, curtain: '#f3e6c8', seed: wx });
  }
  // carved town medallion between upper windows
  fillEllipsePx(ctx, cx, 100, 13, 13, '#4b3427');
  fillEllipsePx(ctx, cx, 100, 11, 11, '#c89a4e');
  fillEllipsePx(ctx, cx, 100, 9, 9, '#f1d794');
  fillEllipsePx(ctx, cx, 100, 7, 7, '#31573f');
  // golden tree emblem
  R(ctx, cx - 1, 100, 2, 6, '#f4d684'); P(ctx, cx - 4, 94, '#f4d684'); P(ctx, cx - 2, 93, '#f4d684'); P(ctx, cx + 3, 94, '#f4d684'); P(ctx, cx + 1, 93, '#f8e6a8');
  R(ctx, cx - 5, 96, 10, 2, '#5fa054'); R(ctx, cx - 3, 94, 6, 3, '#7dbc64'); P(ctx, cx - 2, 95, '#b7e391'); P(ctx, cx + 2, 95, '#b7e391');
  for (const sx of [-11, 11]) P(ctx, cx + sx, 91, '#fff0bd');

  // four tall arched ground-floor windows
  for (const wx of [36, 61, 127, 152]) {
    drawWindow(ctx, wx, 124, 18, 32, { frame: trim, arch: true, shop: false, curtain: wx === 36 || wx === 152 ? '#e8d7b6' : null, seed: wx });
    // little stone keystones
    R(ctx, wx + 7, 121, 4, 3, '#d7cfbc'); P(ctx, wx + 8, 122, '#f2ead6');
    // darkening beneath sill
    R(ctx, wx - 1, 159, 20, 2, 'rgba(20,18,22,0.3)');
  }

  // grand double doors
  drawDoor(ctx, cx - 14, wallBottom, 28, 48, { pal: doorPal, trim: trim, arch: true, style: 'double' });
  R(ctx, cx - 5, 113, 10, 4, '#d7cfbc'); R(ctx, cx - 4, 114, 8, 2, '#f2ead6'); P(ctx, cx - 1, 115, '#c89a4e');
  // entrance lamps
  drawLantern(ctx, 78, 132); drawLantern(ctx, 124, 132);
  R(ctx, 79, 128, 2, 4, '#302724'); R(ctx, 125, 128, 2, 4, '#302724');

  // broad stone steps
  stoneStep(ctx, 64, 164, 78, 5, STONE);
  stoneStep(ctx, 76, 169, 54, 5, STONE);

  // slate roof
  drawRoof(ctx, { xtl: 60, xtr: 146, yt: 23, xbl: 5, xbr: 201, yb: 86, pal: roofPal, seed: 51, style: 'shingle' });

  // two neat dormers
  for (const dx of [40, 144]) {
    plaster(ctx, dx, 46, 22, 18, cream, creamHi, creamLo, dx);
    trimV(ctx, dx, 46, 18, trim, 2); trimV(ctx, dx + 20, 46, 18, trim, 2);
    drawWindow(ctx, dx + 4, 49, 14, 13, { frame: trim, arch: true, seed: dx });
    drawRoof(ctx, { xtl: dx + 6, xtr: dx + 16, yt: 37, xbl: dx - 6, xbr: dx + 28, yb: 47, pal: roofPal, seed: 51, style: 'shingle' });
    R(ctx, dx - 3, 65, 29, 2, 'rgba(15,22,32,0.4)');
  }

  // clock cupola
  plaster(ctx, 84, 16, 38, 28, cream, creamHi, creamLo, 54);
  for (const px of [84, 94, 109, 119]) trimV(ctx, px, 16, 28, { dark: '#d5c39d', mid: '#e9d9b7', light: '#f9edd0', hi: '#fff8e6' }, 3);
  trimH(ctx, 82, 41, 42, trim, 4);
  R(ctx, 86, 45, 34, 2, 'rgba(15,20,28,0.35)');
  // clock face
  fillEllipsePx(ctx, 103, 28, 11, 11, '#2b2325');
  fillEllipsePx(ctx, 103, 28, 9.5, 9.5, '#d9ae55');
  fillEllipsePx(ctx, 103, 28, 8, 8, '#fff2cf');
  for (const [dx, dy] of [[0, -7], [0, 6], [-7, 0], [6, 0], [-5, -5], [5, -5], [-5, 5], [5, 5]]) P(ctx, 103 + dx, 28 + dy, '#6a4b29');
  R(ctx, 103, 22, 1, 7, '#4f3524'); R(ctx, 103, 28, 5, 1, '#4f3524'); P(ctx, 102, 27, '#c99a4e'); P(ctx, 103, 28, '#4f3524');
  P(ctx, 99, 23, '#ffffff');
  // cupola roof + finial
  drawRoof(ctx, { xtl: 97, xtr: 109, yt: 4, xbl: 79, xbr: 127, yb: 16, pal: roofPal, seed: 51, style: 'shingle', eave: true });
  R(ctx, 102, 0, 2, 5, '#e7c05c'); P(ctx, 101, 0, '#fff0b4'); P(ctx, 104, 0, '#fff0b4');

  // tall chimneys
  drawChimney(ctx, 28, 3, 13, 34, 3, BRICK, 'stone');
  drawChimney(ctx, 166, 10, 12, 42, 8, BRICK, 'stone');

  // ivy softening the old stone
  drawIvy(ctx, 22, 92, 10, 58, 31, { roses: false, count: 36, drips: false });
  drawIvy(ctx, 174, 118, 10, 38, 14, { roses: false, count: 24, drips: true });
  drawIvy(ctx, 178, 52, 10, 22, 17, { roses: false, count: 15 });

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 82 });
  const lights = [
    { x: 42, y: 91, w: 20, h: 22, type: 'window' },
    { x: 144, y: 91, w: 20, h: 22, type: 'window' },
    { x: 36, y: 124, w: 18, h: 31, type: 'window' },
    { x: 61, y: 124, w: 18, h: 31, type: 'window' },
    { x: 127, y: 124, w: 18, h: 31, type: 'window' },
    { x: 152, y: 124, w: 18, h: 31, type: 'window' },
    { x: 44, y: 49, w: 14, h: 12, type: 'window' },
    { x: 148, y: 49, w: 14, h: 12, type: 'window' },
    { x: 103, y: 28, w: 1, h: 1, type: 'glow', r: 46, color: '#ffe7a8' },
    { x: 78, y: 131, w: 4, h: 6, type: 'lamp', r: 46 },
    { x: 124, y: 131, w: 4, h: 6, type: 'lamp', r: 46 }
  ];
  return {
    c, w, h, baseY, name: 'Willowmere Town Hall', lights,
    chimneys: [{ x: 34, y: 0 }, { x: 172, y: 6 }],
    door: { x: cx, y: baseY, label: 'Town Hall' }
  };
}

// ========================================================= HERBALIST COTTAGE
export function makeHerbalist() {
  const w = 150, h = 134, baseY = 128;
  const { c, x: ctx } = mkCanvas(w, h);
  const wallBottom = 124, wallTop = 66;
  const roofPal = { c0: '#2d2347', c1: '#433464', c2: '#5d4a84', c3: '#7c69aa', c4: '#a594cd', ridge: '#d6caed', eave: '#1e1930', moss: '#7f9b72' };
  const mint = '#d8e2cc', mintHi = '#eff6e2', mintLo = '#b4c7ad';
  const beamPal = { dark: '#3d2e2c', mid: '#5d463c', light: '#836653', hi: '#ab8a6c' };
  const winFrame = { dark: '#34263a', mid: '#7c6488', light: '#b59ec2', hi: '#e6d7ed' };
  const doorPal = { dark: '#2d2543', mid: '#493a66', light: '#69568a', hi: '#9581b5', panel: '#574678' };
  const shutter = { dark: '#3d3458', mid: '#5a4e7e', light: '#8174a1', hi: '#b7a9d1' };

  // mossy stone footing + pale mint plaster
  stoneBase(ctx, 22, 114, 104, 11, STONE, 44, 12, 6);
  plaster(ctx, 22, 66, 104, 50, mint, mintHi, mintLo, 61);
  trimH(ctx, 22, 64, 104, beamPal, 4);
  trimV(ctx, 22, 64, 61, beamPal, 4);
  trimV(ctx, 122, 64, 61, beamPal, 4);
  // slightly crooked timber framing
  beam(ctx, 84, 68, 86, 92, beamPal, 2);
  beam(ctx, 28, 87, 56, 88, beamPal, 2);
  beam(ctx, 114, 82, 121, 112, beamPal, 2);

  // round cottage door
  drawDoor(ctx, 52, 125, 20, 37, { pal: doorPal, trim: beamPal, arch: true, style: 'panel' });
  // little brass 9 on the door (a tiny knocker)
  R(ctx, 66, 103, 2, 2, '#efc85f'); P(ctx, 66, 103, '#fff3bc');

  // quirky windows
  drawWindow(ctx, 29, 92, 15, 18, { frame: winFrame, arch: true, seed: 4, curtain: '#efe3ff' });
  drawWindow(ctx, 90, 90, 24, 23, { frame: winFrame, arch: true, seed: 5, curtain: '#efe3ff' });
  drawFlowerBox(ctx, 89, 116, 26, 57, 'lavender');

  // main lavender roof (large overlapping tiles)
  drawRoof(ctx, { xtl: 46, xtr: 104, yt: 9, xbl: 6, xbr: 144, yb: 64, pal: roofPal, seed: 61, style: 'tile' });

  // round attic window set right into the roof
  drawRoundWindow(ctx, 75, 34, 9, winFrame, GLASS);

  // a little leaning chimney
  drawChimney(ctx, 35, 4, 12, 36, 27, BRICK, 'stone');
  R(ctx, 33, 3, 12, 3, '#2b2122'); R(ctx, 34, 4, 10, 1, '#b0a898');
  // roof mushrooms & moss (whimsical)
  R(ctx, 116, 58, 3, 2, '#d9a15c'); P(ctx, 117, 57, '#f3c685'); P(ctx, 116, 60, '#f4ead7');
  R(ctx, 122, 60, 2, 2, '#c88e51'); P(ctx, 122, 59, '#f0c07c');

  // climbing roses and ivy everywhere
  drawIvy(ctx, 22, 82, 12, 42, 33, { roses: true, count: 30, drips: true });
  drawIvy(ctx, 114, 86, 12, 38, 35, { roses: true, count: 26, drips: true });
  drawIvy(ctx, 132, 46, 11, 24, 39, { roses: true, count: 18, drips: false });
  drawIvy(ctx, 12, 74, 34, 8, 41, { roses: true, count: 13, drips: true });

  // lantern by the door
  drawLantern(ctx, 77, 91); R(ctx, 78, 88, 2, 3, '#2e2523');

  // hanging leaf sign on the right
  linePx(ctx, 132, 74, 146, 74, '#2b2225', 2); P(ctx, 145, 75, '#c8a258'); P(ctx, 145, 76, '#c8a258');
  drawSign(ctx, 134, 77, 18, 15, { bg: '#4d3d6c', icon: 'leaf', trim: beamPal, fg: '#c8ecac' });

  // rounded stone doorstep
  stoneStep(ctx, 48, 124, 28, 4, STONE);
  // flower pots flanking the door
  for (const px of [44, 77]) {
    R(ctx, px, 119, 5, 5, '#96604a'); R(ctx, px, 119, 5, 1, '#c98b69'); R(ctx, px + 1, 123, 3, 1, '#6d4236');
    R(ctx, px + 1, 115, 3, 4, '#4f8d4d'); P(ctx, px, 116, '#7cc069'); P(ctx, px + 4, 115, '#6aaf5e'); P(ctx, px + 2, 114, '#b9e08e');
  }
  // itsy bitsy mushrooms by the step
  P(ctx, 118, 126, '#e7d8b6'); P(ctx, 118, 125, '#c95a54'); P(ctx, 119, 125, '#f6e9ca'); P(ctx, 122, 127, '#d8c8a5'); P(ctx, 122, 126, '#b74b4c');

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 58 });
  const lights = [
    { x: 29, y: 92, w: 15, h: 18, type: 'window' },
    { x: 90, y: 90, w: 24, h: 23, type: 'window' },
    { x: 66, y: 25, w: 18, h: 18, type: 'window' },
    { x: 77, y: 90, w: 4, h: 6, type: 'lamp', r: 40 }
  ];
  return {
    c, w, h, baseY, name: "Elowen's Herbarium", lights,
    chimneys: [{ x: 41, y: 2 }],
    door: { x: 62, y: baseY, label: 'Herbarium' }
  };
}

// ======================================================== CARPENTER WORKSHOP
function verticalPlanks(ctx, x, y, w, h, pal, seed) {
  clipRect(ctx, x, y, w, h, () => {
    R(ctx, x, y, w, h, pal.mid);
    for (let xx = 0; xx < w; xx += 5) {
      const r = hash2(xx >> 2, 3, seed);
      const c = r < 0.25 ? pal.dark : r < 0.6 ? pal.mid : pal.light;
      R(ctx, x + xx, y, 4, h, c);
      R(ctx, x + xx, y, 1, h, mix(c, pal.hi, 0.45));
      R(ctx, x + xx + 4, y, 1, h, pal.dark);
      for (let yy = 6 + Math.floor(r * 12); yy < h - 4; yy += 17) P(ctx, x + xx + 2, y + yy, pal.dark);
    }
    R(ctx, x, y, w, 2, 'rgba(30,22,26,0.25)');
  });
}

export function makeCarpenter() {
  const w = 182, h = 142, baseY = 136;
  const { c, x: ctx } = mkCanvas(w, h);
  const wallBottom = 132, wallTop = 70;
  const roofPal = { c0: '#5b2a23', c1: '#873a29', c2: '#b15032', c3: '#d06c40', c4: '#ee925b', ridge: '#f8bd82', eave: '#331c1e', moss: '#8c9a5c' };
  const plankPal = { dark: '#6e4731', mid: '#94643f', light: '#b88152', hi: '#d9a573' };
  const orangeStone = { mortar: '#54413a', dark: '#7d5a47', mid: '#a1765a', light: '#c69a76', hi: '#e3bd94', moss: '#7f945f' };
  const beamPal = { dark: '#3b2a24', mid: '#5f4231', light: '#8c6345', hi: '#b88c63' };
  const doorPal = { dark: '#4a2a20', mid: '#7a4a31', light: '#a26944', hi: '#d19a69', panel: '#8c583b' };
  const winFrame = { dark: '#3d2a22', mid: '#91673e', light: '#c39560', hi: '#eccb96' };

  // stone footing + timber boards
  stoneBase(ctx, 18, 112, 146, 20, orangeStone, 17, 15, 7);
  verticalPlanks(ctx, 18, 70, 146, 42, plankPal, 23);
  trimH(ctx, 18, 68, 146, beamPal, 4);
  trimH(ctx, 18, 110, 146, beamPal, 4);
  trimV(ctx, 18, 68, 64, beamPal, 4);
  trimV(ctx, 160, 68, 64, beamPal, 4);
  trimV(ctx, 70, 70, 42, beamPal, 4);

  // big sliding barn doors
  drawDoor(ctx, 28, 130, 40, 42, { pal: doorPal, trim: beamPal, style: 'barn', window: false, knobLeft: false });
  // track + iron rollers above the barn door
  R(ctx, 22, 84, 52, 2, '#3d2d28'); R(ctx, 24, 84, 48, 1, '#9c8f7e');
  R(ctx, 32, 86, 3, 3, '#5b5e60'); R(ctx, 60, 86, 3, 3, '#5b5e60'); P(ctx, 33, 86, '#b8bcbc');
  // a small painted saw emblem on the barn door
  R(ctx, 44, 102, 8, 2, '#e8d3a4'); for (let i = 0; i < 4; i++) P(ctx, 45 + i * 2, 104, '#e8d3a4'); R(ctx, 51, 100, 3, 5, '#b46a3e');

  // workshop window with tools on shelves
  drawWindow(ctx, 82, 96, 24, 22, { frame: winFrame, shop: true, seed: 6 });
  drawShutters(ctx, 82, 96, 24, 22, { dark: '#4d2e24', mid: '#724634', light: '#98664b', hi: '#c28c64' });

  // entry door + little shingle hood
  drawDoor(ctx, 122, 132, 18, 34, { pal: beamPal, trim: TRIM, style: 'panel' });
  drawRoof(ctx, { xtl: 132, xtr: 146, yt: 89, xbl: 116, xbr: 153, yb: 95, pal: roofPal, seed: 17, style: 'shingle', ridge: false });
  drawLantern(ctx, 146, 100); R(ctx, 147, 97, 2, 3, '#2e2421');

  // main tile roof
  drawRoof(ctx, { xtl: 48, xtr: 134, yt: 13, xbl: 6, xbr: 176, yb: 67, pal: roofPal, seed: 71, style: 'tile' });

  // little louvered roof vent
  plaster(ctx, 80, 28, 22, 16, '#d9b989', '#f2ddb0', '#b08b5e', 8);
  for (let ly = 31; ly < 42; ly += 3) { R(ctx, 83, ly, 16, 1, '#4a3327'); R(ctx, 83, ly + 1, 16, 1, '#b78f5f'); }
  drawRoof(ctx, { xtl: 86, xtr: 96, yt: 21, xbl: 74, xbr: 108, yb: 29, pal: roofPal, seed: 71, style: 'tile' });
  R(ctx, 76, 44, 30, 2, 'rgba(20,15,20,0.35)');

  // weather vane on the ridge
  R(ctx, 91, 2, 2, 13, '#3e3330'); R(ctx, 90, 3, 1, 10, '#a7906e');
  R(ctx, 82, 5, 20, 1, '#3e3330'); R(ctx, 82, 4, 5, 3, '#c8a258'); P(ctx, 82, 5, '#f6dc95'); R(ctx, 99, 4, 4, 3, '#8d7550');
  fillEllipsePx(ctx, 91, 4, 3, 3, '#d6ad58'); P(ctx, 90, 3, '#fff0b8'); P(ctx, 91, 2, '#3e3330');

  // brick flue with metal cap
  drawChimney(ctx, 146, 4, 12, 36, 13, BRICK, 'metal');

  // ivy & vines on the left corner
  drawIvy(ctx, 18, 88, 9, 32, 43, { count: 20, roses: false, drips: false });
  drawIvy(ctx, 166, 48, 8, 20, 47, { count: 12, drips: true });

  // hanging saw sign
  linePx(ctx, 160, 74, 176, 74, '#2c2220', 2); P(ctx, 175, 75, '#c8a258'); P(ctx, 175, 76, '#c8a258');
  drawSign(ctx, 152, 77, 24, 16, { bg: '#5a3a28', icon: 'saw', trim: beamPal, fg: '#f0d49a' });

  // wood shavings and sawdust at the threshold
  const rng = mulberry32(99);
  for (let i = 0; i < 18; i++) P(ctx, 22 + Math.floor(rng() * 52), 131 + Math.floor(rng() * 2), i % 3 ? '#e3c58c' : '#c6985c');

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 76 });
  const lights = [
    { x: 82, y: 96, w: 24, h: 22, type: 'window' },
    { x: 146, y: 99, w: 4, h: 6, type: 'lamp', r: 42 }
  ];
  return {
    c, w, h, baseY, name: "Bram's Timberworks", lights,
    chimneys: [{ x: 152, y: 2 }],
    door: { x: 131, y: baseY, label: "Bram's Timberworks" }
  };
}

// ================================================================== GAZEBO
export function makeGazebo() {
  const w = 104, h = 94, baseY = 90;
  const { c, x: ctx } = mkCanvas(w, h);
  const roofPal = { c0: '#5d2a2c', c1: '#873b39', c2: '#aa4d46', c3: '#c96a58', c4: '#e99a76', ridge: '#f7c594', eave: '#351b21', moss: '#8fa16a' };
  const wood = { dark: '#734c32', mid: '#a06e45', light: '#c6905d', hi: '#eac38d' };
  const cream = '#f2e2c2', creamD = '#b89c74';

  // stone plinth & timber floor
  stoneBase(ctx, 12, 72, 80, 11, STONE, 3, 11, 5);
  R(ctx, 16, 66, 72, 9, '#5f3f2c');
  for (let yy = 67; yy < 75; yy += 2) { R(ctx, 17, yy, 70, 1, wood.mid); R(ctx, 17, yy + 1, 70, 1, wood.dark); }
  R(ctx, 16, 66, 72, 2, wood.hi); R(ctx, 16, 74, 72, 2, wood.dark);
  for (let xx = 21; xx < 88; xx += 11) P(ctx, xx, 70, wood.dark);
  // front steps
  stoneStep(ctx, 38, 80, 28, 5, STONE);
  stoneStep(ctx, 42, 85, 20, 5, STONE);

  // slender posts
  for (const px of [15, 37, 63, 85]) {
    R(ctx, px, 43, 4, 24, wood.dark); R(ctx, px, 43, 2, 24, wood.mid); R(ctx, px, 43, 1, 23, wood.hi);
    R(ctx, px - 1, 43, 6, 2, wood.light); R(ctx, px - 1, 65, 6, 2, wood.dark);
  }
  // railings (leave the centre bay open as the entrance)
  for (const [x0, x1] of [[15, 63], [63, 88]]) {
    // only the side bays get balusters; leave middle-front open
  }
  for (const [x0, x1] of [[19, 37], [41, 63], [67, 85]]) {
    R(ctx, x0, 56, x1 - x0, 2, cream); R(ctx, x0, 57, x1 - x0, 1, creamD);
    R(ctx, x0, 63, x1 - x0, 2, wood.light);
    for (let bx = x0 + 2; bx < x1 - 1; bx += 4) { R(ctx, bx, 58, 2, 5, cream); P(ctx, bx, 58, '#fff9ea'); P(ctx, bx + 1, 62, creamD); }
  }
  // central entrance gap on front bay only: clear rails between x=41..63
  R(ctx, 41, 55, 22, 11, '#c6905d'); // painted over below by interior shadow? replaced with see-through colour
  // (the middle bay is behind the open doorway; paint the deck/wall colours seen through it)
  R(ctx, 41, 53, 22, 14, '#2e2328');
  R(ctx, 42, 64, 20, 3, wood.mid); R(ctx, 42, 64, 20, 1, wood.hi);
  for (let i = 0; i < 4; i++) R(ctx, 42, 45 + i * 4, 20, 1, '#463135');
  R(ctx, 41, 53, 2, 13, wood.dark); R(ctx, 61, 53, 2, 13, wood.dark);
  // hanging lantern inside the pavilion
  R(ctx, 50, 43, 4, 5, '#2f2422'); R(ctx, 51, 44, 2, 3, '#ffd56e'); P(ctx, 51, 44, '#fff4c0'); R(ctx, 51, 48, 2, 1, '#2f2422');

  // conical roof
  drawRoof(ctx, { xtl: 47, xtr: 57, yt: 12, xbl: 4, xbr: 100, yb: 42, pal: roofPal, seed: 83, style: 'shingle' });
  // white scalloped fascia
  for (let x = 6; x < 100; x += 6) {
    R(ctx, x, 43, 6, 2, cream);
    P(ctx, x, 43, '#fff8e8'); R(ctx, x + 1, 45, 4, 1, cream); R(ctx, x + 2, 46, 2, 1, creamD);
  }
  R(ctx, 4, 43, 97, 1, '#3a2524');
  // finial
  R(ctx, 51, 0, 2, 13, '#d3ad58'); R(ctx, 51, 0, 1, 12, '#f9e09b');
  R(ctx, 49, 4, 6, 3, '#e4bf63'); P(ctx, 49, 4, '#fff0b1'); P(ctx, 54, 6, '#a57c34');
  R(ctx, 50, 9, 4, 2, '#c19541'); P(ctx, 52, 0, '#fff2b7');

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 42 });
  const lights = [{ x: 50, y: 43, w: 4, h: 5, type: 'lamp', r: 50 }];
  return { c, w, h, baseY, name: 'Willowmere Gazebo', lights, chimneys: [] };
}
