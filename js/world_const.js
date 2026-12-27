// Willowmere — world geometry shared by ground baking, collision and placements.
import { clamp } from './util.js';

export const TILE = 16;
export const COLS = 100;
export const ROWS = 72;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

// ------------------------------------------------------------------- river
export function riverCX(y) {
  return 800 + Math.sin(y * 0.0062) * 24 + Math.sin(y * 0.017 + 1.2) * 7;
}
export function riverHalf(y) {
  return 45 + Math.sin(y * 0.013 + 0.5) * 6;
}
export function riverDepth(x, y) {
  return riverHalf(y) - Math.abs(x - riverCX(y));
}
export function inRiver(x, y) {
  return riverDepth(x, y) > 0;
}

export const PONDS = [
  { cx: 148, cy: 992, rx: 82, ry: 56 },   // farm pond
  { cx: 1372, cy: 1030, rx: 84, ry: 54 }  // village park pond
];
export function pondInfo(x, y) {
  for (const p of PONDS) {
    const q = Math.sqrt(((x - p.cx) / p.rx) ** 2 + ((y - p.cy) / p.ry) ** 2);
    if (q < 1.25) return { q, p };
  }
  return null;
}
export function isWater(x, y) {
  if (inRiver(x, y)) return true;
  for (const p of PONDS) {
    const q = ((x - p.cx) / p.rx) ** 2 + ((y - p.cy) / p.ry) ** 2;
    if (q < 1) return true;
  }
  return false;
}

// ------------------------------------------------------------------ bridge
export const BRIDGE = { x0: 746, x1: 856, y0: 746, y1: 796, wx0: 752, wx1: 850, wy0: 756, wy1: 786 };
export function onBridgeDeck(x, y) {
  return x >= BRIDGE.wx0 && x <= BRIDGE.wx1 && y >= BRIDGE.wy0 && y <= BRIDGE.wy1;
}
export function waterBlocks(x, y) {
  return isWater(x, y) && !onBridgeDeck(x, y);
}

// ------------------------------------------------------------------- paths
function inR(x, y, x0, y0, x1, y1) {
  return x >= x0 && x < x1 && y >= y0 && y < y1;
}
export function pathTypeAt(x, y) {
  // farm lane from the farmhouse porch down to the bridge road
  if (inR(x, y, 288, 466, 320, 792)) return 'dirt';
  // main valley road from the farm lane across the bridge through the village
  if (inR(x, y, 288, 754, 1600, 790)) return 'dirt';
  // town hall forecourt + high street
  if (inR(x, y, 1112, 442, 1288, 480)) return 'dirt';
  if (inR(x, y, 1174, 442, 1216, 722)) return 'dirt';
  // herbalist lane
  if (inR(x, y, 942, 516, 970, 574)) return 'dirt';
  if (inR(x, y, 942, 560, 1180, 586)) return 'dirt';
  // carpenter lane
  if (inR(x, y, 1444, 514, 1472, 576)) return 'dirt';
  if (inR(x, y, 1190, 570, 1472, 596)) return 'dirt';
  // park lane + gazebo apron
  if (inR(x, y, 1174, 850, 1216, 908)) return 'dirt';
  if (inR(x, y, 1174, 892, 1432, 922)) return 'dirt';
  if (inR(x, y, 1346, 902, 1438, 930)) return 'plaza';
  // village square
  const dx = Math.abs(x - 1198), dy = Math.abs(y - 778);
  if ((dx <= 128 && dy <= 62) || (dx / 148) ** 2 + (dy / 84) ** 2 <= 1) return 'plaza';
  return null;
}
export function nearPath(x, y, m = 10) {
  return !!(pathTypeAt(x, y) || pathTypeAt(x + m, y) || pathTypeAt(x - m, y) || pathTypeAt(x, y + m) || pathTypeAt(x, y - m));
}

// -------------------------------------------------------------------- farm
export function riverLeft(y) { return riverCX(y) - riverHalf(y); }
export function riverRight(y) { return riverCX(y) + riverHalf(y); }
export function isFarmArea(x, y) {
  return x >= 14 && x < riverLeft(y) - 10 && y >= 14 && y < WORLD_H - 10;
}
export function canTillPixel(x, y) {
  if (!isFarmArea(x, y)) return false;
  if (isWater(x, y)) return false;
  const pi = pondInfo(x, y);
  if (pi && pi.q < 1.14) return false;
  if (pathTypeAt(x, y)) return false;
  return true;
}

// --------------------------------------------------------------- buildings
export const BUILDING_POS = {
  farmhouse: { bx: 300, by: 478 },
  market: { bx: 960, by: 742 },
  bakery: { bx: 1428, by: 742 },
  townhall: { bx: 1200, by: 446 },
  herbalist: { bx: 980, by: 520 },
  carpenter: { bx: 1420, by: 512 },
  gazebo: { bx: 1372, by: 926 }
};

// farm development plots commissioned from Bram's Timberworks
export const BUILD_SPOTS = {
  scarecrow: { x: 506, y: 552, r: 10, ax: 30, ay: 22 },
  well: { x: 340, y: 548, r: 15, ax: 40, ay: 36 },
  coop: { x: 566, y: 1000, hw: 62, hh: 50, ax: 84, ay: 70 },
  barn: { x: 430, y: 1006, hw: 78, hh: 66, ax: 100, ay: 86 }
};

export const PROJECT_META = {
  scarecrow: { name: 'Scarecrow', gold: 120, wood: 4, stone: 0, desc: 'A friendly guardian for your fields.' },
  well: { name: 'Stone Well', gold: 260, wood: 2, stone: 8, desc: 'Refill your can right beside the field.' },
  coop: { name: 'Chicken Coop', gold: 480, wood: 14, stone: 4, desc: 'Three cheerful hens move onto the farm.' },
  barn: { name: 'Red Barn', gold: 780, wood: 22, stone: 10, desc: 'A proper barn to anchor the homestead.' }
};

// fenced flower garden west of the square
export const GARDEN = { x0: 902, y0: 880, x1: 1046, y1: 964 };
