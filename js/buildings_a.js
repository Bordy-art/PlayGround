// Farmhouse, General Store and Bakery — the heart of Willowmere.
import { mkCanvas, R, P, mix, lighten, darken, hash2, hash3, mulberry32, linePx } from './util.js';
import {
  TRIM, TRIM_LIGHT, STONE, STONE_BLUE, BRICK, GLASS, clipRect, stoneBase, brickWall, siding, plaster,
  trimV, trimH, beam, drawRoof, drawWindow, drawShutters, drawFlowerBox, drawDoor, stoneStep,
  drawAwning, drawChimney, drawSign, drawIvy, finishBuilding
} from './building_kit.js';

export function drawLantern(ctx, x, y, s = 1) {
  // x,y = top-left of a little 4x6 brass lantern
  R(ctx, x, y - 2, 4, 2, '#2e2523');
  R(ctx, x + 1, y - 3, 2, 1, '#c8a258');
  R(ctx, x - 1, y, 6, 5, '#31241f');
  R(ctx, x, y + 1, 4, 3, '#ffd56e');
  R(ctx, x + 1, y + 1, 2, 2, '#fff4c2');
  P(ctx, x, y + 4, '#c9953c'); P(ctx, x + 3, y + 4, '#c9953c');
  R(ctx, x + 1, y + 5, 2, 1, '#2e2523');
}

// =============================================================== FARMHOUSE
export function makeFarmhouse() {
  const w = 168, h = 146, baseY = 136;
  const { c, x: ctx } = mkCanvas(w, h);
  const cx = w / 2;
  const wallBottom = 124;
  const roofPal = { c0: '#5e2826', c1: '#87392f', c2: '#ac4a37', c3: '#c96445', c4: '#e6895a', ridge: '#f4ad77', eave: '#3e1e21', moss: '#788a50' };
  const wallPal = { dark: '#9a7148', mid: '#bd8f5b', light: '#d7ae77', hi: '#efd09b', deep: '#6c4b31' };
  const tealShutter = { dark: '#1b454d', mid: '#2b6a70', light: '#4b9291', hi: '#74b9b0' };
  const doorPal = { dark: '#143f47', mid: '#25616a', light: '#3a8589', hi: '#63b3ad', panel: '#2c7076' };
  const winFrame = { dark: '#263b40', mid: '#d7c194', light: '#f0dfb7', hi: '#fff3d5' };

  // walls
  stoneBase(ctx, 18, 113, 128, 13, STONE, 4, 13, 6);
  siding(ctx, 18, 64, 128, 50, wallPal, 12, 4);
  trimV(ctx, 18, 64, 60, TRIM, 4);
  trimV(ctx, 142, 64, 60, TRIM, 4);
  R(ctx, 22, 64, 120, 3, 'rgba(30,20,24,0.30)');

  // windows (with teal shutters + window boxes)
  const winY = 84;
  for (const wx of [28, 118]) {
    drawShutters(ctx, wx, winY, 18, 22, tealShutter);
    drawWindow(ctx, wx, winY, 18, 22, { frame: winFrame, curtain: '#f1dfb9', seed: wx });
    drawFlowerBox(ctx, wx - 1, winY + 25, 20, wx + 3, wx < 80 ? 'pink' : 'yellow');
  }

  // friendly teal front door
  drawDoor(ctx, 72, 124, 20, 38, { pal: doorPal, trim: TRIM_LIGHT, knobLeft: false, style: 'panel' });

  // main roof
  drawRoof(ctx, { xtl: 50, xtr: 118, yt: 10, xbl: 6, xbr: 162, yb: 62, pal: roofPal, seed: 21, style: 'shingle' });

  // dormer
  siding(ctx, 68, 22, 28, 22, wallPal, 33, 4);
  trimV(ctx, 68, 22, 22, TRIM, 3); trimV(ctx, 93, 22, 22, TRIM, 3);
  drawWindow(ctx, 74, 26, 16, 14, { frame: winFrame, seed: 7 });
  drawRoof(ctx, { xtl: 75, xtr: 89, yt: 13, xbl: 60, xbr: 104, yb: 23, pal: roofPal, seed: 21, style: 'shingle' });
  R(ctx, 68, 43, 28, 2, 'rgba(25,18,24,0.35)');

  // chimney + ivy on the right roof shoulder
  drawChimney(ctx, 127, 2, 12, 36, 5, BRICK, 'stone');
  drawIvy(ctx, 146, 44, 10, 22, 9, { roses: true, count: 16, drips: true });

  // covered porch roof
  drawRoof(ctx, { xtl: 55, xtr: 109, yt: 70, xbl: 40, xbr: 124, yb: 81, pal: roofPal, seed: 21, style: 'shingle', ridge: false });

  // posts
  for (const px of [48, 112]) {
    trimV(ctx, px, 82, 32, TRIM_LIGHT, 4);
    R(ctx, px - 2, 82, 8, 3, TRIM_LIGHT.dark);
    R(ctx, px - 2, 82, 8, 1, TRIM_LIGHT.hi);
    R(ctx, px - 1, 108, 6, 3, TRIM_LIGHT.mid);
    P(ctx, px + 1, 96, TRIM_LIGHT.hi); P(ctx, px + 1, 103, TRIM_LIGHT.hi);
  }
  // little scroll braces under porch eave
  for (const [bx, dir] of [[52, 1], [112, -1]]) {
    linePx(ctx, bx, 84, bx + dir * 6, 89, TRIM.mid, 2);
    P(ctx, bx + dir * 5, 88, TRIM.hi);
  }

  // ivy climbing the left corner
  drawIvy(ctx, 19, 95, 12, 26, 15, { count: 22, drips: false });

  // porch deck & steps
  R(ctx, 44, 112, 80, 14, '#6f4a30');
  for (let yy = 113; yy < 125; yy += 3) {
    R(ctx, 45, yy, 78, 1, yy % 2 ? '#a8784b' : '#96673e');
    R(ctx, 45, yy + 2, 78, 1, '#573925');
    for (let xx = 49 + (yy % 2 ? 0 : 9); xx < 122; xx += 17) P(ctx, xx, yy + 1, '#6d4a2f');
  }
  R(ctx, 44, 112, 80, 2, '#d0a06a'); R(ctx, 44, 124, 80, 2, '#3f2a20');
  // posts' feet
  for (const px of [48, 112]) { R(ctx, px - 1, 110, 6, 4, TRIM_LIGHT.mid); R(ctx, px - 1, 110, 6, 1, TRIM_LIGHT.hi); P(ctx, px - 1, 113, TRIM_LIGHT.dark); P(ctx, px + 4, 113, TRIM_LIGHT.dark); }
  // steps
  stoneStep(ctx, 69, 124, 30, 10, STONE);
  // welcome mat
  R(ctx, 75, 112, 18, 3, '#a0443f'); R(ctx, 77, 113, 14, 1, '#d07a62'); P(ctx, 76, 112, '#e7b06c'); P(ctx, 91, 112, '#e7b06c');
  // a potted fern by the steps
  R(ctx, 119, 118, 6, 6, '#a65c3e'); R(ctx, 119, 118, 6, 1, '#d5885f'); R(ctx, 120, 123, 4, 1, '#743c2e');
  const leafc = ['#3f8146', '#5fa552', '#8ac66a'];
  for (let i = 0; i < 6; i++) { P(ctx, 117 + i * 2, 115 - (i % 3), leafc[i % 3]); P(ctx, 118 + i, 116 - (i % 2), leafc[(i + 1) % 3]); R(ctx, 120 + (i % 3), 113 + (i % 2), 2, 3, leafc[(i + 2) % 3]); }

  // porch lantern
  drawLantern(ctx, 96, 82);
  R(ctx, 98, 79, 1, 3, '#2e2523');

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 66 });

  const lights = [
    { x: 28, y: winY, w: 18, h: 22, type: 'window' },
    { x: 118, y: winY, w: 18, h: 22, type: 'window' },
    { x: 74, y: 27, w: 16, h: 12, type: 'window' },
    { x: 96, y: 81, w: 4, h: 5, type: 'lamp', r: 38 }
  ];
  return {
    c, w, h, baseY, name: 'Willowmere Farmhouse', lights,
    chimneys: [{ x: 133, y: 0 }],
    door: { x: 82, y: baseY, label: 'Farmhouse' }
  };
}

// ============================================================ GENERAL STORE
export function makeMarket() {
  const w = 188, h = 154, baseY = 148;
  const { c, x: ctx } = mkCanvas(w, h);
  const wallBottom = 148, wallTop = 72;
  const roofPal = { c0: '#17342f', c1: '#21473d', c2: '#2e5f4f', c3: '#438069', c4: '#66a584', ridge: '#a6d0a2', eave: '#142827', moss: '#93a85e' };
  const cream = '#ead8b0', creamHi = '#f8eccd', creamLo = '#cdb58a';
  const shutter = { dark: '#1f4438', mid: '#2f614f', light: '#4a8468', hi: '#78b18d' };
  const winFrame = { dark: '#3b2922', mid: '#a37a4b', light: '#d5ac74', hi: '#f3d8a7' };
  const doorPal = { dark: '#1e3a34', mid: '#2f5f4d', light: '#4c8a6d', hi: '#88bf99', panel: '#3c7460' };
  const awA = { dark: '#2e5c46', mid: '#487f5f', light: '#6ba57d', hi: '#9acb9e' };
  const awB = { dark: '#b99f70', mid: '#e6d2a4', light: '#f7ebca', hi: '#fff8e3' };

  // plaster wall and stone footing
  stoneBase(ctx, 20, 133, 148, 15, STONE, 22, 14, 7);
  plaster(ctx, 20, 72, 148, 62, cream, creamHi, creamLo, 14);
  // timber frame
  trimV(ctx, 20, 72, 76, TRIM, 4);
  trimV(ctx, 164, 72, 76, TRIM, 4);
  trimV(ctx, 74, 72, 60, TRIM, 4);
  trimV(ctx, 110, 72, 60, TRIM, 4);
  trimH(ctx, 20, 70, 148, TRIM, 4);
  trimH(ctx, 24, 130, 140, TRIM, 4);
  // upper storey windows
  for (const wx of [46, 120]) {
    drawShutters(ctx, wx, 78, 18, 16, shutter);
    drawWindow(ctx, wx, 78, 18, 16, { frame: winFrame, curtain: '#e7d7b3', seed: wx + 2 });
  }
  // painted shop sign between the upper windows
  R(ctx, 78, 72, 2, 6, TRIM.dark); R(ctx, 104, 72, 2, 6, TRIM.dark);
  drawSign(ctx, 77, 78, 30, 14, { bg: '#2c5a46', icon: 'wheat', fg: '#f4d684', trim: TRIM, hang: true });

  // big display windows with goods on shelves
  drawWindow(ctx, 32, 110, 40, 21, { frame: winFrame, shop: true, seed: 3, curtain: '#f4e5c4' });
  drawWindow(ctx, 114, 110, 40, 21, { frame: winFrame, shop: true, seed: 8, curtain: '#f4e5c4' });

  // glazed shop door
  drawDoor(ctx, 84, wallBottom, 22, 38, { pal: doorPal, trim: TRIM_LIGHT, style: 'glass' });

  // striped awning over the shop front
  drawAwning(ctx, 24, 95, 140, 12, awA, awB, { stripe: 10 });
  // scalloped shadow on glass just under the awning
  R(ctx, 32, 110, 40, 2, 'rgba(20,25,25,0.18)'); R(ctx, 114, 110, 40, 2, 'rgba(20,25,25,0.18)');

  // hanging lanterns each side of the door
  drawLantern(ctx, 76, 111); drawLantern(ctx, 113, 111);
  R(ctx, 77, 108, 2, 3, '#302522'); R(ctx, 114, 108, 2, 3, '#302522');

  // main green shingle roof
  drawRoof(ctx, { xtl: 54, xtr: 134, yt: 10, xbl: 6, xbr: 182, yb: 72, pal: roofPal, seed: 31, style: 'shingle' });

  // central dormer
  siding(ctx, 66, 22, 56, 25, { dark: '#b59a6c', mid: '#dcc394', light: '#efdbb1', hi: '#fff0ce', deep: '#8b704d' }, 19, 4);
  trimV(ctx, 66, 22, 24, TRIM, 4); trimV(ctx, 118, 22, 24, TRIM, 4);
  drawWindow(ctx, 84, 27, 20, 15, { frame: winFrame, seed: 6, curtain: '#e9d9b8' });
  drawRoof(ctx, { xtl: 78, xtr: 110, yt: 13, xbl: 62, xbr: 126, yb: 24, pal: roofPal, seed: 31, style: 'shingle' });
  R(ctx, 66, 46, 56, 2, 'rgba(20,20,25,0.35)');

  // brick chimney
  drawChimney(ctx, 34, 2, 14, 36, 9, BRICK, 'stone');

  // roof ivy & gutter details
  drawIvy(ctx, 166, 46, 12, 24, 6, { count: 18, roses: false });
  R(ctx, 10, 75, 164, 2, '#2a1e1f'); R(ctx, 12, 75, 160, 1, '#6d8f7e');
  for (let gx = 20; gx < 170; gx += 32) R(ctx, gx, 74, 3, 6, '#35584c');

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 76 });
  const lights = [
    { x: 46, y: 78, w: 18, h: 16, type: 'window' },
    { x: 120, y: 78, w: 18, h: 16, type: 'window' },
    { x: 32, y: 110, w: 40, h: 21, type: 'window' },
    { x: 114, y: 110, w: 40, h: 21, type: 'window' },
    { x: 84, y: 27, w: 20, h: 15, type: 'window' },
    { x: 76, y: 110, w: 4, h: 6, type: 'lamp', r: 44 },
    { x: 113, y: 110, w: 4, h: 6, type: 'lamp', r: 44 }
  ];
  return {
    c, w, h, baseY, name: 'Willowmere Market', lights,
    chimneys: [{ x: 41, y: 0 }],
    door: { x: 95, y: baseY, label: 'Willowmere Market' }
  };
}

// ================================================================== BAKERY
export function makeBakery() {
  const w = 162, h = 138, baseY = 134;
  const { c, x: ctx } = mkCanvas(w, h);
  const wallBottom = 129, wallTop = 70;
  const roofPal = { c0: '#153943', c1: '#1f4d59', c2: '#2d6670', c3: '#41858a', c4: '#66afa8', ridge: '#a8dcd0', eave: '#102a32', moss: '#8ea86c' };
  const cream = '#f0ddc3', creamHi = '#fff2de', creamLo = '#d6ba9c';
  const warmStone = { mortar: '#5b3e3c', dark: '#805b55', mid: '#a57a70', light: '#c89b8b', hi: '#e4bca9', moss: '#8f9f6a' };
  const beamPal = { dark: '#4d2f28', mid: '#7f5039', light: '#b07b55', hi: '#d6a374' };
  const shutter = { dark: '#1c4a52', mid: '#2f6e74', light: '#4f9996', hi: '#86c6ba' };
  const winFrame = { dark: '#4a2c2c', mid: '#b37162', light: '#e2a28d', hi: '#fbd2be' };
  const doorPal = { dark: '#5c3828', mid: '#93613f', light: '#bd8759', hi: '#e3b47f', panel: '#a56f49' };
  const awA = { dark: '#a94e66', mid: '#d6778c', light: '#f19caf', hi: '#ffc6d2' };
  const awB = { dark: '#c3a77c', mid: '#efdfbf', light: '#fff4dd', hi: '#fffaf0' };

  // warm stone footing & peach plaster walls
  stoneBase(ctx, 20, 120, 120, 9, warmStone, 12, 12, 6);
  plaster(ctx, 20, 70, 120, 51, cream, creamHi, creamLo, 27);
  trimV(ctx, 20, 70, 59, beamPal, 4);
  trimV(ctx, 136, 70, 59, beamPal, 4);
  trimH(ctx, 20, 68, 120, beamPal, 4);
  trimV(ctx, 81, 72, 48, beamPal, 3);
  // upper little windows tucked under the eave
  drawShutters(ctx, 38, 73, 15, 12, shutter);
  drawWindow(ctx, 38, 73, 15, 12, { frame: winFrame, seed: 1 });
  drawShutters(ctx, 109, 73, 15, 12, shutter);
  drawWindow(ctx, 109, 73, 15, 12, { frame: winFrame, seed: 2 });

  // big patisserie bay window
  drawWindow(ctx, 30, 101, 48, 21, { frame: winFrame, shop: true, seed: 12, curtain: '#fff0df' });
  drawFlowerBox(ctx, 31, 124, 46, 33, 'pink');

  // arched oak door
  drawDoor(ctx, 96, 128, 20, 32, { pal: doorPal, trim: beamPal, arch: true, style: 'panel' });

  // rose-and-cream striped awning
  drawAwning(ctx, 24, 87, 112, 11, awA, awB, { stripe: 8 });
  R(ctx, 30, 101, 48, 2, 'rgba(25,20,25,0.16)');

  // hanging round loaf sign on a wrought-iron bracket
  linePx(ctx, 143, 70, 153, 70, '#2d2321', 2);
  P(ctx, 152, 71, '#c8a258'); P(ctx, 152, 72, '#c8a258');
  drawSign(ctx, 134, 73, 22, 16, { bg: '#f3dfb7', icon: 'bread', trim: beamPal, hang: false });
  // lantern just right of the door
  drawLantern(ctx, 122, 100); R(ctx, 123, 97, 2, 3, '#2e2321');

  // main teal roof
  drawRoof(ctx, { xtl: 48, xtr: 114, yt: 12, xbl: 6, xbr: 156, yb: 68, pal: roofPal, seed: 41, style: 'tile' });

  // dormer with a round-ish window
  plaster(ctx, 64, 26, 34, 21, cream, creamHi, creamLo, 5);
  trimV(ctx, 64, 26, 21, beamPal, 3); trimV(ctx, 95, 26, 21, beamPal, 3);
  drawWindow(ctx, 72, 28, 18, 16, { frame: winFrame, arch: true, seed: 11 });
  drawRoof(ctx, { xtl: 72, xtr: 90, yt: 16, xbl: 58, xbr: 104, yb: 27, pal: roofPal, seed: 41, style: 'tile' });
  R(ctx, 64, 47, 34, 2, 'rgba(15,22,28,0.38)');

  // chimney with copper cap
  drawChimney(ctx, 118, 2, 12, 36, 14, BRICK, 'metal');
  // climbing rose on the left corner and across the roof edge
  drawIvy(ctx, 20, 92, 10, 34, 21, { roses: true, count: 26, drips: true });
  drawIvy(ctx, 146, 44, 11, 26, 17, { roses: true, count: 18 });

  // stone step to the pavement
  stoneStep(ctx, 92, 128, 28, 6, STONE);

  finishBuilding({ c, ctx, w, h, baseY, shadowRx: 62 });
  const lights = [
    { x: 38, y: 73, w: 15, h: 12, type: 'window' },
    { x: 109, y: 73, w: 15, h: 12, type: 'window' },
    { x: 30, y: 101, w: 48, h: 21, type: 'window' },
    { x: 72, y: 28, w: 18, h: 16, type: 'window' },
    { x: 122, y: 99, w: 4, h: 6, type: 'lamp', r: 40 }
  ];
  return {
    c, w, h, baseY, name: 'Honey & Crumb Bakery', lights,
    chimneys: [{ x: 124, y: 0 }],
    door: { x: 106, y: baseY, label: 'Honey & Crumb Bakery' }
  };
}
