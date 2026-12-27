// Willowmere — the living valley: buildings, trees, rocks, weeds, props, villagers, particles, plots & saves.
import { TILE, VIEW_W, VIEW_H, R, P, clamp, lerp, hash2, mulberry32, pad2, mix } from './util.js';
import * as WC from './world_const.js';
import { buildGround } from './ground.js';
import { buildTrees } from './nature_trees.js';
import { makeRock, makeBush, makeWeed, makeStump, buildGroundDetails } from './nature_rocks.js';
import { buildProps } from './props.js';
import { buildIcons } from './icons.js';
import { buildSoil, buildCrops } from './crops.js';
import { makeFarmhouse, makeMarket, makeBakery } from './buildings_a.js';
import { makeTownHall, makeHerbalist, makeCarpenter, makeGazebo } from './buildings_b.js';
import {
  makeFountain, makeWell, makeCoop, makeBarn, makeChickens, makeGlow, buildExtraIcons
} from './village_kit.js';
import { makeCharacterSheets, VILLAGER_SHEETS, PLAYER_PAL } from './player.js';

const BUILDING_DEFS = [
  { key: 'farmhouse', maker: makeFarmhouse, label: 'Farmhouse' },
  { key: 'market', maker: makeMarket, label: 'Willowmere Market' },
  { key: 'bakery', maker: makeBakery, label: 'Honey & Crumb Bakery' },
  { key: 'townhall', maker: makeTownHall, label: 'Town Hall' },
  { key: 'herbalist', maker: makeHerbalist, label: 'Herbarium' },
  { key: 'carpenter', maker: makeCarpenter, label: 'Timberworks' },
  { key: 'gazebo', maker: makeGazebo, label: '' }
];

const TREE_META = {
  oak0: { wood: 4, r: 8 }, oak1: { wood: 4, r: 7 }, oak2: { wood: 3, r: 7 }, oak3: { wood: 4, r: 7 },
  birch0: { wood: 3, r: 6 }, birch1: { wood: 3, r: 6 },
  blossom0: { wood: 3, r: 7 }, blossom1: { wood: 3, r: 6 },
  willow0: { wood: 4, r: 8 },
  pine0: { wood: 3, r: 6 }, pine1: { wood: 3, r: 6 }
};

const NPC_DEFS = [
  {
    key: 'mabel', name: 'Mabel', sheet: 'mabel', x: 1318, y: 806, roam: 52,
    lines: [
      "Morning, neighbor! I'm Mabel — I bake everything at Honey & Crumb.",
      "Fresh bread restores energy. Press H to snack while you're out working.",
      "Sell your crops at the shipping bin by the farmhouse. Sweet turnips make the whole valley smile!"
    ]
  },
  {
    key: 'tomas', name: 'Old Tomas', sheet: 'tomas', x: 1130, y: 824, roam: 34,
    lines: [
      "Willowmere has slept for years, waiting for someone to wake its soil.",
      "Clear the weeds, work the land, and commission builds from Bram at the Timberworks.",
      "The old fountain still runs sweet. Sit a spell whenever your boots get heavy."
    ]
  },
  {
    key: 'elowen', name: 'Elowen', sheet: 'elowen', x: 1012, y: 542, roam: 30,
    lines: [
      "The herbs are lively this spring. Rainy days water every tilled plot for you.",
      "My herbarium sells tonic — 60 energy in a bottle for 90 coins.",
      "Radish seeds love damp soil. Give them one extra day and they grow plump and sweet."
    ]
  },
  {
    key: 'bram', name: 'Bram', sheet: 'bram', x: 1428, y: 552, roam: 34,
    lines: [
      "Bram's Timberworks! If it's wooden and sturdy, I can raise it on your farm.",
      "Bring wood, stone and a few coins, and I'll build your scarecrow, well, coop or barn.",
      "Chop trees with the axe and break boulders with the pickaxe — the valley is full of good material."
    ]
  },
  {
    key: 'pippin', name: 'Pippin', sheet: 'pippin', x: 1306, y: 932, roam: 56,
    lines: [
      "Race you to the pond! ...Oh, you're working. Farming looks fun!",
      "I saw a huge catfish in the river once. Elowen says they bite near the bridge.",
      "When the blossom trees shed their petals, the whole park smells like pink lemonade."
    ]
  }
];

export class World {
  constructor() {
    this.objects = [];
    this.buildings = [];
    this.npcs = [];
    this.chickens = [];
    this.particles = [];
    this.plots = new Map();
    this.ripples = [];
    this.removedIds = new Set();
    this.projectsState = { scarecrow: false, well: false, coop: false, barn: false };
    this._id = 0;
    this.time = 0;
    this.smokeTimers = {};
    this.fountainTimer = 0;
    this.petalTimer = 0;
    this.leafTimer = 0;
  }

  // ==================================================================== build
  build() {
    this.icons = { ...buildIcons(), ...buildExtraIcons() };
    this.assets = {
      trees: buildTrees(),
      props: buildProps(),
      details: buildGroundDetails(),
      soil: buildSoil(),
      crops: buildCrops(),
      chickens: makeChickens(),
      fountain: makeFountain(),
      well: makeWell(),
      coop: makeCoop(),
      barn: makeBarn(),
      glow: makeGlow(128),
      glowSmall: makeGlow(64, 'rgba(255,225,150,0.95)', 'rgba(255,180,80,0.45)')
    };
    this.sheets = { player: makeCharacterSheets(PLAYER_PAL), ...{} };
    for (const [k, v] of Object.entries(VILLAGER_SHEETS)) this.sheets[k] = makeCharacterSheets(v.pal, { noHat: v.noHat });

    this._buildBuildings();
    this._buildNature();
    this._buildProps();
    this._buildProjects();
    this._buildNPCs();
    this._buildAmbient();

    // ground is baked last so it can scatter petals beneath the explicit blossom trees
    const blossomTrees = this.objects.filter((o) => o.cat === 'tree' && o.kind.startsWith('blossom'));
    this.ground = buildGround(this.assets.details, blossomTrees);
    this.groundCanvas = this.ground.canvas;
    this.ripples = this.ground.ripples;

    // precompute chimney glow info & names
    this.chimneys = [];
    for (const b of this.buildings) for (const c of b.chimneys || []) this.chimneys.push({ x: c.x, y: c.y, key: b.key, timer: Math.random() * 0.3 });
    return this;
  }

  nextId(prefix) { this._id++; return prefix + '_' + this._id; }

  _buildBuildings() {
    for (const def of BUILDING_DEFS) {
      const spr = def.maker();
      const pos = WC.BUILDING_POS[def.key];
      const bx = pos.bx, by = pos.by;
      const left = bx - spr.w / 2, top = by - spr.baseY;
      const isGazebo = def.key === 'gazebo';
      const b = {
        cat: 'building', id: 'bld_' + def.key, key: def.key, x: bx, y: by, bx, by, spr, name: spr.name, label: def.label,
        sortY: by, active: true,
        rect: isGazebo
          ? { x0: bx - 40, x1: bx + 40, y0: by - 18, y1: by + 2 }
          : { x0: bx - spr.w / 2 + 14, x1: bx + spr.w / 2 - 14, y0: by - 24, y1: by + 2 },
        door: spr.door ? { x: left + spr.door.x, y: by, label: def.label } : null,
        lights: (spr.lights || []).map((l) => ({
          x: left + l.x + l.w / 2, y: top + l.y + l.h / 2, type: l.type, r: l.type === 'lamp' ? (l.r || 44) : 44
        })),
        chimneys: (spr.chimneys || []).map((c) => ({ x: left + c.x + 5, y: top + c.y + 4 }))
      };
      this.buildings.push(b);
      this.objects.push(b);
    }
  }

  // ================================================================== nature
  addTree(kind, x, y) {
    const spr = this.assets.trees[kind];
    const meta = TREE_META[kind] || { wood: 3, r: 7 };
    const o = {
      cat: 'tree', id: this.nextId('tree'), x: Math.round(x), y: Math.round(y), spr, kind, r: meta.r, hp: 3, solid: true,
      sortY: Math.round(y), phase: hash2(x | 0, y | 0, 17) * 6.28, wood: meta.wood, sway: true
    };
    o.sortY = o.y;
    this.objects.push(o);
    return o;
  }
  addRock(x, y, size = 'm', pal = 'grey', seed = 1) {
    const spr = makeRock(seed, size, pal);
    const o = {
      cat: 'rock', id: this.nextId('rock'), x: Math.round(x), y: Math.round(y), spr, size,
      r: size === 's' ? 6 : size === 'm' ? 8 : 11, hp: size === 'l' ? 3 : size === 'm' ? 2 : 1, solid: true,
      sortY: Math.round(y), stone: size === 's' ? 2 : size === 'm' ? 3 : 5, rockId: seed
    };
    this.objects.push(o);
    return o;
  }
  addBush(x, y, kind = 'green', big = true, seed = 1) {
    const spr = makeBush(seed, kind, big);
    const o = {
      cat: 'bush', id: this.nextId('bush'), x: Math.round(x), y: Math.round(y), spr, bushKind: kind, big,
      r: big ? 8 : 6, hp: 2, solid: true, sortY: Math.round(y), berries: kind === 'berry' ? 3 : 0, phase: seed
    };
    this.objects.push(o);
    return o;
  }
  addWeed(x, y, variant = 'grass', seed = 1) {
    const spr = makeWeed(seed, variant);
    const o = {
      cat: 'weed', id: this.nextId('weed'), x: Math.round(x), y: Math.round(y), spr, variant, r: 4, hp: 1,
      solid: false, sortY: Math.round(y), phase: seed, sway: true
    };
    this.objects.push(o);
    return o;
  }
  addStump(x, y, id, big = false, seed = 1) {
    const spr = makeStump(seed, big);
    const o = {
      cat: 'stump', id, x: Math.round(x), y: Math.round(y), spr, r: 7, hp: 2, solid: true, sortY: Math.round(y), wood: 2
    };
    this.objects.push(o);
    return o;
  }

  // shared placement tests
  insideAnyRect(x, y, rects, pad = 0) {
    for (const r of rects) {
      if (x > r.x0 - pad && x < r.x1 + pad && y > r.y0 - pad && y < r.y1 + pad) return true;
    }
    return false;
  }
  _avoidRects() {
    const rects = [];
    for (const b of this.buildings) {
      if (b.key === 'gazebo') continue; // gazebo sits on the plaza apron
      rects.push({ x0: b.bx - b.spr.w / 2 - 4, x1: b.bx + b.spr.w / 2 + 4, y0: b.by - b.spr.baseY - 4, y1: b.by + 10 });
    }
    rects.push({ x0: 720, x1: 880, y0: 728, y1: 814 });                 // bridge + approaches
    rects.push({ x0: 190, x1: 430, y0: 400, y1: 540 });                 // farmhouse yard
    rects.push({ x0: WC.GARDEN.x0 - 10, x1: WC.GARDEN.x1 + 10, y0: WC.GARDEN.y0 - 10, y1: WC.GARDEN.y1 + 12 });
    rects.push({ x0: 1330, x1: 1492, y0: 778, y1: 846 });               // cafe tables
    rects.push({ x0: 1310, x1: 1520, y0: 774, y1: 818 });               // bakery frontage
    for (const [name, s] of Object.entries(WC.BUILD_SPOTS)) {
      if (s.hw) rects.push({ x0: s.x - s.hw - 14, x1: s.x + s.hw + 14, y0: s.y - s.hh - 14, y1: s.y + 24 });
      else rects.push({ x0: s.x - 34, x1: s.x + 34, y0: s.y - 44, y1: s.y + 20 });
    }
    return rects;
  }
  isOpenLand(x, y, opt = {}) {
    const pathM = opt.pathM ?? 13, waterM = opt.waterM ?? 16, objDist = opt.objDist ?? 20;
    if (x < 26 || x > WC.WORLD_W - 26 || y < 46 || y > WC.WORLD_H - 26) return false;
    if (WC.isWater(x, y)) return false;
    if (WC.riverDepth(x, y) > -waterM) return false;
    const pi = WC.pondInfo(x, y);
    if (pi && pi.q < 1 + waterM / 60) return false;
    if (WC.nearPath(x, y, pathM)) return false;
    if (!opt.allowField && x > 340 && x < 660 && y > 540 && y < 752) return false;
    if (this.insideAnyRect(x, y, this._avoid) ) return false;
    if (opt.treeDist !== 0) {
      const md = opt.treeDist ?? 34;
      for (const o of this.objects) {
        if (!o.active || !o.solid) continue;
        if (o.cat === 'building' || o.rect) continue;
        if ((o.x - x) ** 2 + ((o.y - y) * 1.15) ** 2 < md * md) return false;
      }
    }
    return true;
  }

  _buildNature() {
    this._avoid = this._avoidRects();
    const rng = mulberry32(77123);
    const W = WC.WORLD_W, H = WC.WORLD_H;

    // ---- feature trees: farm -------------------------------------------------
    const farmFeatures = [
      ['oak0', 146, 306], ['oak1', 428, 252], ['birch0', 580, 306], ['oak2', 104, 512],
      ['pine0', 652, 436], ['birch1', 222, 158], ['pine1', 398, 138], ['oak3', 86, 760],
      ['oak1', 618, 886], ['pine0', 664, 1070], ['blossom1', 300, 1092], ['birch0', 78, 1084],
      ['willow0', 644, 160], ['oak2', 196, 706], ['birch1', 470, 320]
    ];
    for (const [kind, x, y] of farmFeatures) {
      if (WC.isWater(x, y) || WC.nearPath(x, y, 10)) continue;
      if (this.insideAnyRect(x, y, this._avoid)) continue;
      this.addTree(kind, x + (rng() - 0.5) * 6, y + (rng() - 0.5) * 6);
    }
    // willows hugging the river banks
    for (const y0 of [170, 320, 600, 1010]) {
      for (const side of [-1, 1]) {
        const y = y0 + (side > 0 ? 26 : 0) + (rng() - 0.5) * 20;
        const x = (side < 0 ? WC.riverLeft(y) : WC.riverRight(y)) + side * (16 + rng() * 6);
        if (WC.nearPath(x, y, 26)) continue;
        if (this.insideAnyRect(x, y, this._avoid)) continue;
        if (this.objects.some((o) => o.cat === 'tree' && Math.hypot(o.x - x, o.y - y) < 32)) continue;
        this.addTree('willow0', x, y);
      }
    }
    // ---- feature trees: village ---------------------------------------------
    const villageFeatures = [
      ['blossom0', 1090, 666], ['blossom1', 1308, 664], ['blossom1', 1064, 856],
      ['blossom0', 1468, 878], ['blossom0', 1486, 976], ['blossom1', 1280, 1016],
      ['blossom1', 1264, 950], ['oak1', 1040, 326], ['oak0', 1364, 318],
      ['pine0', 930, 268], ['pine0', 1502, 298], ['birch0', 1532, 424],
      ['birch1', 1088, 214], ['oak2', 1332, 206], ['oak1', 1544, 690],
      ['birch0', 1538, 610], ['oak2', 888, 452], ['oak0', 1552, 956],
      ['oak3', 1544, 1086], ['pine1', 1010, 1082], ['oak1', 900, 1088],
      ['birch1', 872, 170], ['oak2', 1010, 150], ['oak0', 1140, 176],
      ['birch0', 1250, 150], ['pine0', 1432, 128], ['oak3', 1540, 110]
    ];
    for (const [kind, x, y] of villageFeatures) {
      const avoidOK = !this.objects.some((o) => o.cat === 'tree' && Math.hypot(o.x - x, o.y - y) < 34);
      if (!avoidOK) continue;
      this.addTree(kind, x + (rng() - 0.5) * 4, y + (rng() - 0.5) * 4);
    }
    // scattered farm border trees
    let placed = 0;
    for (let k = 0; k < 500 && placed < 16; k++) {
      const x = 34 + rng() * 690, y = 60 + rng() * (H - 100);
      if (!WC.isFarmArea(x, y)) continue;
      if (!this.isOpenLand(x, y, { pathM: 16, waterM: 20, objDist: 36 })) continue;
      const kinds = ['oak0', 'oak1', 'oak2', 'oak3', 'birch0', 'birch1', 'pine0', 'pine1', 'blossom1'];
      this.addTree(kinds[Math.floor(rng() * kinds.length)], x, y);
      placed++;
    }
    // scattered village trees
    placed = 0;
    for (let k = 0; k < 500 && placed < 14; k++) {
      const x = 880 + rng() * 690, y = 50 + rng() * (H - 110);
      if (!this.isOpenLand(x, y, { pathM: 15, waterM: 18, objDist: 40 })) continue;
      const kinds = ['oak0', 'oak1', 'oak2', 'birch0', 'birch1', 'pine0', 'blossom0', 'blossom1', 'oak3'];
      this.addTree(kinds[Math.floor(rng() * kinds.length)], x, y);
      placed++;
    }

    // ---- stumps --------------------------------------------------------------
    for (const [x, y, big] of [[252, 648, false], [604, 812, true], [466, 704, false], [142, 420, true]]) {
      if (this.insideAnyRect(x, y, this._avoid) || WC.nearPath(x, y, 12) || WC.isWater(x, y)) continue;
      this.addStump(x, y, this.nextId('stump'), big, Math.floor(rng() * 999) + 1);
    }

    // ---- rocks: scattered around farm + village -------------------------------
    let rocks = 0;
    for (let k = 0; k < 900 && rocks < 20; k++) {
      const farm = rng() < 0.68;
      const x = farm ? 40 + rng() * 680 : 890 + rng() * 670;
      const y = farm ? 150 + rng() * 950 : 60 + rng() * 1040;
      if (!this.isOpenLand(x, y, { pathM: 11, waterM: 12, objDist: 24, allowField: true })) continue;
      const size = rng() < 0.34 ? 's' : rng() < 0.72 ? 'm' : 'l';
      const pal = ['grey', 'warm', 'cool', 'mossy'][Math.floor(rng() * 4)];
      this.addRock(x, y, size, pal, Math.floor(rng() * 900) + 1);
      rocks++;
    }
    // a few guaranteed field boulders (the farm starts untamed)
    for (const [x, y, size, pal] of [[410, 706, 'l', 'mossy'], [548, 592, 'm', 'grey'], [598, 704, 'm', 'warm'], [452, 586, 's', 'cool'], [626, 638, 's', 'grey']]) {
      if (!this.insideAnyRect(x, y, this._avoid)) this.addRock(x + rng() * 4, y + rng() * 4, size, pal, Math.floor(rng() * 900) + 1);
    }

    // ---- bushes --------------------------------------------------------------
    let bushes = 0;
    for (let k = 0; k < 800 && bushes < 24; k++) {
      const farm = rng() < 0.6;
      const x = farm ? 40 + rng() * 680 : 890 + rng() * 660;
      const y = farm ? 150 + rng() * 950 : 60 + rng() * 1040;
      if (!this.isOpenLand(x, y, { pathM: 12, waterM: 9, objDist: 22, allowField: farm && rng() < 0.35 })) continue;
      const kind = rng() < 0.42 ? 'berry' : rng() < 0.7 ? 'green' : 'flower';
      this.addBush(x, y, kind, rng() < 0.62, Math.floor(rng() * 800) + 1);
      bushes++;
    }

    // ---- weeds: dense across the farm, sparse in the village -------------------
    const farmWeedSpots = [];
    let tries = 0;
    while (farmWeedSpots.length < 58 && tries++ < 4000) {
      let x, y;
      if (farmWeedSpots.length < 24) {
        // old field clearing: the heart of the reclaiming work
        x = 358 + rng() * 288; y = 562 + rng() * 176;
      } else {
        x = 36 + rng() * 690; y = 100 + rng() * 1020;
      }
      if (!WC.canTillPixel(x, y)) continue;
      if (WC.nearPath(x, y, 7)) continue;
      if (this.insideAnyRect(x, y, this._avoid)) continue;
      if (this.objects.some((o) => !o.rect && Math.abs(o.x - x) < 15 && Math.abs(o.y - y) < 13)) continue;
      farmWeedSpots.push([x, y]);
    }
    const weedVariants = ['grass', 'flower', 'broad', 'clover', 'grass', 'flower'];
    farmWeedSpots.forEach(([x, y], i) => this.addWeed(x, y, weedVariants[i % weedVariants.length], i + 3));
    let vWeeds = 0; tries = 0;
    while (vWeeds < 8 && tries++ < 1200) {
      const x = 880 + rng() * 690, y = 60 + rng() * 1050;
      if (!this.isOpenLand(x, y, { pathM: 9, waterM: 8, objDist: 13, treeDist: 0 })) continue;
      if (this.objects.some((o) => o.cat !== 'building' && Math.abs(o.x - x) < 16 && Math.abs(o.y - y) < 14)) continue;
      this.addWeed(x, y, weedVariants[vWeeds % weedVariants.length], 200 + vWeeds);
      vWeeds++;
    }
  }

  // ==================================================================== props
  addProp(spr, x, y, opt = {}) {
    const o = {
      cat: 'prop', id: opt.id || this.nextId('prop'), x: Math.round(x), y: Math.round(y), spr,
      solid: opt.solid !== undefined ? opt.solid : true, r: opt.r ?? 5, rect: opt.rect || null, cyOff: opt.cyOff || 0,
      sortY: opt.sortY ?? Math.round(y), phase: hash2(x | 0, y | 0, 29) * 6.28, active: true,
      kind: opt.kind || 'prop', interact: opt.interact || null, label: opt.label || '', light: opt.light || null,
      sway: false
    };
    this.objects.push(o);
    return o;
  }

  _buildProps() {
    const P0 = this.assets.props;
    const A = this.assets;
    const nice = (l) => ({ __light: l });

    // ---- farm essentials ------------------------------------------------------
    this.addProp(P0.mailbox, 238, 496, { id: 'prop_mailbox', r: 5, cyOff: -4, interact: 'mailbox', label: 'Mailbox' });
    this.addProp(P0.shippingBin, 394, 496, { id: 'prop_shipping', r: 12, cyOff: -7, interact: 'shipping', label: 'Shipping Bin' });

    // ---- village square fountain ----------------------------------------------
    this.addProp(A.fountain, 1198, 802, { id: 'prop_fountain', r: 27, cyOff: -12, solid: true, kind: 'fountain' });

    // ---- lamps (solid + glowing at night) --------------------------------------
    const lampSpots = [
      [900, 806], [1110, 748], [1288, 748], [1100, 460], [1306, 462],
      [1164, 540], [1226, 622], [1166, 886], [1004, 862], [1344, 828], [1546, 744], [882, 744]
    ];
    lampSpots.forEach(([x, y], i) => {
      const o = this.addProp(P0.lamp, x, y, { id: 'prop_lamp_' + i, r: 4, cyOff: -2, kind: 'lamp', label: 'Lamp' });
      o.lamp = { x: x, y: y - P0.lamp.oy + 16, r: 62 };
    });

    // ---- benches, cafe tables, notice board, signpost ---------------------------
    for (const [x, y] of [[1124, 826], [1276, 826], [1306, 884], [1452, 1004]]) {
      this.addProp(P0.bench, x, y, { r: 10, rect: { x0: x - 17, x1: x + 17, y0: y - 8, y1: y + 2 }, kind: 'bench' });
    }
    for (const [x, y] of [[1384, 802], [1446, 808]]) {
      this.addProp(P0.cafeTable0, x, y, { r: 11, cyOff: -4, kind: 'table' });
    }
    this.addProp(P0.noticeBoard, 1092, 848, { id: 'prop_notice', r: 12, rect: { x0: 1078, x1: 1106, y0: 834, y1: 850 }, interact: 'notice', label: 'Notice Board' });
    this.addProp(P0.signpost, 876, 814, { id: 'prop_signpost', r: 4, cyOff: -2, interact: 'signpost', label: 'Signpost' });

    // ---- market & bakery goods ---------------------------------------------------
    for (const [spr, x, y] of [
      [P0.crateCabbage, 882, 750], [P0.crateCarrot, 902, 750], [P0.barrel, 1044, 752], [P0.crateApple, 920, 750],
      [P0.crateTomato, 1362, 752], [P0.sack, 1348, 752], [P0.barrelOpen, 1498, 752], [P0.cratePumpkin, 1380, 752]
    ]) this.addProp(spr, x, y, { r: 7, cyOff: -4, kind: 'crate' });

    // planters & flower beds
    for (const [spr, x, y] of [
      [P0.planterStone, 1128, 476], [P0.planterStone2, 1272, 476], [P0.planterWood, 1086, 716],
      [P0.planterStone, 1308, 716], [P0.planterWood, 1310, 842], [P0.planterStone2, 1334, 924], [P0.planterStone, 1414, 924]
    ]) this.addProp(spr, x, y, { r: 9, cyOff: -4, kind: 'planter' });

    // fenced flower garden west of the square
    const G = WC.GARDEN;
    for (let x = G.x0 + 8; x <= G.x1 - 8; x += 16) {
      this.addProp(P0.fenceH, x + 4, 884, { r: 6, rect: { x0: x - 5, x1: x + 15, y0: 870, y1: 886 }, kind: 'fence' });
      this.addProp(P0.fenceH, x + 4, 962, { r: 6, rect: { x0: x - 5, x1: x + 15, y0: 948, y1: 964 }, kind: 'fence' });
    }
    for (const y of [904, 923, 942]) this.addProp(P0.fenceV, G.x0 + 4, y, { r: 6, rect: { x0: G.x0 - 2, x1: G.x0 + 12, y0: y - 14, y1: y + 2 }, kind: 'fence' });
    for (const y of [904, 960]) this.addProp(P0.fenceV, G.x1 - 4, y, { r: 6, rect: { x0: G.x1 - 12, x1: G.x1 + 2, y0: y - 14, y1: y + 2 }, kind: 'fence' });
    for (const [spr, x, y] of [[P0.flowerBed, 938, 924], [P0.flowerBed2, 970, 926], [P0.flowerBed, 1002, 908], [P0.flowerBed2, 1016, 940]]) {
      this.addProp(spr, x, y, { r: 10, rect: { x0: x - 13, x1: x + 13, y0: y - 8, y1: y + 3 }, kind: 'flowerbed' });
    }
    // a couple of flower beds elsewhere
    this.addProp(P0.flowerBed2, 1042, 706, { r: 10, rect: { x0: 1029, x1: 1055, y0: 696, y1: 707 }, kind: 'flowerbed' });

    // park pond rowboat
    this.addProp(P0.rowboat, 1438, 1024, { solid: false, kind: 'boat', id: 'prop_rowboat' });

    // bridge railings (top drawn behind the player, bottom in front)
    this.addProp(P0.bridgeRail, 801, 751, { id: 'prop_rail_top', solid: false, sortY: 750, kind: 'rail' });
    this.addProp(P0.bridgeRail, 801, 796, { id: 'prop_rail_bottom', solid: false, sortY: 797, kind: 'rail' });
  }

  // ================================================================= projects
  _buildProjects() {
    const A = this.assets;
    // stationary ghost objects – activated when commissioned
    const s = WC.BUILD_SPOTS;
    this.addProp(A.props.scarecrow, s.scarecrow.x, s.scarecrow.y, { id: 'proj_scarecrow', solid: false, r: 5, cyOff: -2, kind: 'scarecrow' });
    this.addProp(A.well, s.well.x, s.well.y, { id: 'proj_well', solid: false, r: 15, cyOff: -11, kind: 'well', interact: 'well', label: 'Stone Well' });
    this.addProp(A.coop, s.coop.x, s.coop.y, { id: 'proj_coop', solid: false, rect: { x0: s.coop.x - 52, x1: s.coop.x + 52, y0: s.coop.y - 26, y1: s.coop.y + 2 }, kind: 'coop', label: 'Chicken Coop' });
    this.addProp(A.barn, s.barn.x, s.barn.y, { id: 'proj_barn', solid: false, rect: { x0: s.barn.x - 76, x1: s.barn.x + 76, y0: s.barn.y - 28, y1: s.barn.y + 3 }, kind: 'barn', label: 'Red Barn' });
    for (const o of this.objects) if (o.id && o.id.startsWith('proj_')) o.active = false;
  }

  setProjectActive(name, on) {
    this.projectsState[name] = !!on;
    const o = this.objects.find((x) => x.id === 'proj_' + name);
    if (o) { o.active = !!on; o.solid = !!on; }
    if (name === 'coop') {
      if (on) this.spawnChickens(); else this.chickens = [];
    }
  }
  spawnChickens() {
    const c = WC.BUILD_SPOTS.coop;
    this.chickens = [
      { x: c.x - 34, y: c.y + 26, tx: c.x - 34, ty: c.y + 26, mode: 'idle', t: 0.5, variant: 0, flip: false, peckT: 0 },
      { x: c.x + 26, y: c.y + 22, tx: c.x + 26, ty: c.y + 22, mode: 'idle', t: 1.4, variant: 1, flip: false, peckT: 0 },
      { x: c.x + 4, y: c.y + 40, tx: c.x + 4, ty: c.y + 40, mode: 'idle', t: 2.2, variant: 2, flip: false, peckT: 0 }
    ];
  }

  // ===================================================================== NPCs
  _buildNPCs() {
    for (const d of NPC_DEFS) {
      this.npcs.push({
        cat: 'npc', id: 'npc_' + d.key, key: d.key, name: d.name, sheet: d.sheet, x: d.x, y: d.y,
        home: { x: d.x, y: d.y }, roam: d.roam, dir: 'down', moving: false, walkPhase: 0, frame: 0,
        tx: d.x, ty: d.y, waitT: 1 + Math.random() * 2.5, lines: d.lines, sortY: d.y, r: 7, solid: false
      });
    }
  }
  updateNPCs(dt) {
    const rng = Math.random;
    for (const n of this.npcs) {
      if (n.waitT > 0) {
        n.waitT -= dt; n.moving = false; n.frame = 0;
        continue;
      }
      const dx = n.tx - n.x, dy = n.ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.2) {
        n.waitT = 1.6 + rng() * 3.4;
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * n.roam;
        n.tx = n.home.x + Math.cos(a) * r; n.ty = n.home.y + Math.sin(a) * r * 0.8;
        n.moving = false;
        continue;
      }
      const sp = 24 * dt;
      const nx = n.x + (dx / d) * sp, ny = n.y + (dy / d) * sp;
      if (this.canWalk(nx, ny) && Math.abs(nx - n.home.x) < n.roam + 14 && Math.abs(ny - n.home.y) < n.roam + 14) {
        if (Math.abs(dx) > Math.abs(dy)) n.dir = dx < 0 ? 'left' : 'right'; else n.dir = dy < 0 ? 'up' : 'down';
        n.x = nx; n.y = ny; n.moving = true; n.walkPhase += dt * 8.5;
        n.frame = [1, 0, 2, 0][Math.floor(n.walkPhase) % 4];
      } else {
        n.waitT = 0.4; n.tx = n.home.x; n.ty = n.home.y;
      }
      n.sortY = n.y;
    }
    for (const c of this.chickens) {
      const coop = WC.BUILD_SPOTS.coop;
      c.t += dt;
      if (c.mode === 'walk') {
        const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
        if (d < 1) { c.mode = rng() < 0.55 ? 'peck' : 'idle'; c.t = 0; c.peckT = 0.8 + rng() * 1.6; }
        else {
          const sp = 20 * dt; const nx = c.x + (dx / d) * sp, ny = c.y + (dy / d) * sp;
          if (this.canWalk(nx, ny)) { c.x = nx; c.y = ny; c.flip = dx < 0; } else { c.mode = 'idle'; c.t = 0; }
        }
      } else if (c.mode === 'idle' && c.t > (c.idleDur || 1.2)) {
        const a = rng() * Math.PI * 2, r = 10 + rng() * 38;
        const tx = coop.x + Math.cos(a) * r, ty = coop.y + 26 + Math.sin(a) * r * 0.5;
        if (this.canWalk(tx, ty)) { c.tx = tx; c.ty = ty; c.mode = 'walk'; c.t = 0; } else { c.t = 0; }
      } else if (c.mode === 'peck') {
        c.peckT -= dt;
        if (c.peckT <= 0) { c.mode = 'idle'; c.t = 0; c.idleDur = 0.6 + rng() * 1.2; }
      }
    }
  }

  // ================================================================ ambient FX
  _buildAmbient() {
    this._buildButterflies();
    this._buildFireflies();
  }
  _buildButterflies() {
    const rng = mulberry32(5521);
    const anchors = [[946, 922], [996, 900], [1352, 944], [1410, 942], [1180, 836], [300, 520], [1150, 660], [520, 560], [760, 650], [1056, 780]];
    const cols = [['#ffe57a', '#f2b84b', '#fff3bd'], ['#ffd0e0', '#f08fb4', '#fff1f5'], ['#cfe4ff', '#82aef0', '#f0f7ff'], ['#ffef9a', '#ffb85a', '#fff9d6']];
    this.butterflies = anchors.map(([ax, ay], i) => ({
      ax, ay, r1: 16 + rng() * 20, r2: 8 + rng() * 14, s1: 0.4 + rng() * 0.5, s2: 0.7 + rng() * 0.7,
      ph: rng() * 6.28, col: cols[i % cols.length], x: ax, y: ay
    }));
  }
  _buildFireflies() {
    const rng = mulberry32(8842);
    this.fireflies = [];
    for (let i = 0; i < 34; i++) {
      let x, y, ok = false;
      for (let k = 0; k < 40 && !ok; k++) {
        const farm = rng() < 0.5;
        x = farm ? 40 + rng() * 680 : 890 + rng() * 670; y = 80 + rng() * 1030;
        ok = !WC.isWater(x, y) && !WC.pathTypeAt(x, y);
      }
      this.fireflies.push({ x, y, ph: rng() * 6.28, rad: 8 + rng() * 18, sp: 0.3 + rng() * 0.5 });
    }
  }

  // ================================================================== plotting
  plotKey(tx, ty) { return tx + ',' + ty; }
  getPlot(tx, ty) { return this.plots.get(this.plotKey(tx, ty)); }
  tillPlot(tx, ty) {
    const key = this.plotKey(tx, ty);
    if (this.plots.has(key)) return null;
    const p = { tx, ty, watered: false, variant: Math.floor(hash2(tx, ty, 7) * 5), crop: null };
    this.plots.set(key, p);
    return p;
  }
  waterPlot(tx, ty) {
    const p = this.getPlot(tx, ty);
    if (!p || p.watered) return false;
    p.watered = true; return true;
  }
  plantCrop(tx, ty, type) {
    const p = this.getPlot(tx, ty);
    if (!p || p.crop) return false;
    p.crop = { type, days: 0, need: type === 'radish' ? 4 : 3 };
    return true;
  }
  cropStage(crop) {
    if (!crop) return 0;
    if (crop.type === 'radish') {
      return crop.days >= 4 ? 3 : crop.days >= 2 ? 2 : crop.days >= 1 ? 1 : 0;
    }
    return Math.min(3, crop.days);
  }
  cropMature(crop) { return !!crop && crop.days >= crop.need; }
  harvest(tx, ty) {
    const p = this.getPlot(tx, ty);
    if (!p || !p.crop || !this.cropMature(p.crop)) return null;
    const type = p.crop.type;
    p.crop = null;
    p.watered = false;
    return type;
  }
  dailyUpdate(weather) {
    let grown = 0, matured = 0;
    const rain = weather === 'rain';
    for (const p of this.plots.values()) {
      const watered = p.watered || rain;
      if (p.crop && watered) {
        const before = this.cropStage(p.crop);
        p.crop.days++;
        const after = this.cropStage(p.crop);
        if (after > before) grown++;
        if (after === 3 && before < 3) matured++;
      }
      p.watered = rain;
    }
    return { grown, matured };
  }

  // ================================================================= collision
  canWalk(x, y) {
    const W = WC.WORLD_W, H = WC.WORLD_H;
    if (x < 14 || x > W - 14 || y < 30 || y > H - 10) return false;
    // water check at feet box
    if (WC.waterBlocks(x - 5, y - 2) || WC.waterBlocks(x + 5, y - 2) || WC.waterBlocks(x - 5, y + 2) || WC.waterBlocks(x + 5, y + 2) || WC.waterBlocks(x, y + 3)) return false;
    // buildings
    for (const b of this.objects) {
      if (!b.active) continue;
      if (b.cat === 'building') {
        const r = b.rect;
        if (x + 5 > r.x0 && x - 5 < r.x1 && y + 2 > r.y0 && y - 2 < r.y1) return false;
      } else if (b.solid) {
        if (b.rect) {
          const r = b.rect;
          if (x + 4 > r.x0 && x - 4 < r.x1 && y + 2 > r.y0 && y - 2 < r.y1) return false;
        } else {
          const dx = x - b.x, dy = (y - 1) - (b.y + (b.cyOff || 0));
          const rr = (b.r || 5) + 4.5;
          if (dx * dx + dy * dy < rr * rr) return false;
        }
      }
    }
    return true;
  }

  findTileTarget(tx, ty) {
    const cx = tx * TILE + 8, cy = ty * TILE + 8;
    let best = null, bd = 1e9;
    for (const o of this.objects) {
      if (!o.active) continue;
      if (o.cat !== 'tree' && o.cat !== 'rock' && o.cat !== 'bush' && o.cat !== 'weed' && o.cat !== 'stump' && !(o.cat === 'prop' && (o.kind === 'scarecrow' || o.kind === 'well' || o.kind === 'flowerbed'))) continue;
      const dx = Math.abs(o.x - cx), dy = Math.abs(o.y - cy);
      if (dx <= 16 && dy <= 17) {
        const d = dx + dy;
        if (d < bd) { bd = d; best = o; }
      }
    }
    return best;
  }
  nearDoor(x, y, dist = 30) {
    let best = null, bd = dist;
    for (const b of this.buildings) {
      if (!b.door) continue;
      const d = Math.hypot(b.door.x - x, (b.door.y - y) * 0.8);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  nearProp(x, y, kind, dist = 36) {
    let best = null, bd = dist;
    for (const o of this.objects) {
      if (!o.active || o.interact !== kind) continue;
      const d = Math.hypot(o.x - x, (o.y - y) * 0.8);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  nearNPC(x, y, dist = 34) {
    let best = null, bd = dist;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - x, (n.y - y) * 0.85);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  nearWaterTile(x, y, dist = 34) {
    // returns a point of water within reach for refilling
    const pts = [[x, y + 26], [x, y - 26], [x - 28, y - 4], [x + 28, y - 4], [x - 20, y + 18], [x + 20, y + 18], [x - 20, y - 18], [x + 20, y - 18]];
    for (const [px, py] of pts) if (WC.isWater(px, py) && !WC.onBridgeDeck(px, py)) return [px, py];
    return null;
  }

  // ================================================================ particles
  addParticle(p) {
    if (this.particles.length > 420) this.particles.shift();
    this.particles.push(p);
  }
  burst(x, y, n, kind, color, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (opt.speed || 40) * (0.4 + Math.random() * 0.8);
      this.addParticle({
        kind, x, y, vx: Math.cos(a) * sp, vy: (opt.up ?? -30) + Math.sin(a) * sp * 0.7, g: opt.g ?? 120,
        t: 0, max: (opt.life || 0.55) * (0.7 + Math.random() * 0.6), size: opt.size || (opt.sizeMin || 2), color, drag: 0.9
      });
    }
  }
  floatText(x, y, text, color = '#fff6d8') {
    this.addParticle({ kind: 'text', x, y, vx: 0, vy: -20, g: 0, t: 0, max: 1.25, text, color, drag: 1 });
  }
  splash(x, y, n = 6) {
    this.addParticle({ kind: 'ring', x, y, vx: 0, vy: 0, g: 0, t: 0, max: 0.55, size: 8, color: '#d6f0f5', drag: 1 });
    for (let i = 0; i < n; i++) {
      this.addParticle({ kind: 'drop', x, y, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, g: 150, t: 0, max: 0.45, size: 2, color: '#bfe6f0', drag: 0.95 });
    }
  }
  sparkle(x, y, n = 8, color = '#ffe889') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 14;
      this.addParticle({ kind: 'spark', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: 0, vy: -18 - Math.random() * 12, g: 0, t: 0, max: 0.55 + Math.random() * 0.3, size: Math.random() < 0.4 ? 3 : 2, color, drag: 1 });
    }
  }

  update(dt, time, ambient, cam, weather, simActive = true) {
    this.time = time;
    if (simActive) this.updateNPCs(dt);
    // particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.max) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt;
      if (p.drag && p.drag !== 1) { p.vx *= Math.pow(p.drag, dt * 60); }
      if (p.kind === 'petal' || p.kind === 'leaf') p.x += Math.sin(time * 2.4 + p.t * 5) * 14 * dt;
    }
    // chimney smoke
    for (const ch of this.chimneys) {
      const sx = ch.x - cam.x, sy = ch.y - cam.y;
      if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 160) continue;
      ch.timer -= dt;
      if (ch.timer <= 0) {
        ch.timer = 0.24 + Math.random() * 0.16;
        this.addParticle({ kind: 'smoke', x: ch.x + (Math.random() - 0.5) * 3, y: ch.y, vx: 5 + Math.random() * 7, vy: -15 - Math.random() * 8, g: 0, t: 0, max: 2.4 + Math.random(), size: 2 + Math.random() * 2, color: '#f3ead9', drag: 0.995, ph: Math.random() * 6 });
      }
    }
    // fountain spray
    const fs = 1198 - cam.x, fy = 760 - cam.y;
    if (fs > -40 && fs < VIEW_W + 40 && fy > -40 && fy < VIEW_H + 40) {
      this.fountainTimer -= dt;
      if (this.fountainTimer <= 0) {
        this.fountainTimer = 0.16;
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.addParticle({ kind: 'drop', x: 1198 + dir * (1 + Math.random() * 2), y: 772 + Math.random() * 4, vx: dir * (8 + Math.random() * 12), vy: -22 - Math.random() * 12, g: 120, t: 0, max: 0.7, size: 2, color: Math.random() < 0.5 ? '#d9f5fa' : '#9adbe8', drag: 1 });
      }
    }
    // daytime petals & leaves
    if (ambient < 0.35) {
      this.petalTimer -= dt;
      if (this.petalTimer <= 0) {
        this.petalTimer = 0.3 + Math.random() * 0.35;
        const bl = this.objects.filter((o) => o.active && o.cat === 'tree' && o.kind.startsWith('blossom') && Math.abs(o.x - cam.x - VIEW_W / 2) < VIEW_W / 2 + 60);
        if (bl.length) {
          const t = bl[Math.floor(Math.random() * bl.length)];
          this.addParticle({ kind: 'petal', x: t.x + (Math.random() - 0.5) * 56, y: t.y - 42 - Math.random() * 28, vx: 8 + Math.random() * 12, vy: 10 + Math.random() * 8, g: 0, t: 0, max: 4.2, size: 2, color: Math.random() < 0.5 ? '#ffd3df' : '#f9aec3', drag: 1 });
        }
      }
      this.leafTimer -= dt;
      if (this.leafTimer <= 0) {
        this.leafTimer = 0.8 + Math.random() * 0.9;
        const tl = this.objects.filter((o) => o.active && o.cat === 'tree' && (o.kind.startsWith('oak') || o.kind.startsWith('willow')) && Math.abs(o.x - cam.x - VIEW_W / 2) < VIEW_W / 2 + 40);
        if (tl.length) {
          const t = tl[Math.floor(Math.random() * tl.length)];
          this.addParticle({ kind: 'leaf', x: t.x + (Math.random() - 0.5) * 54, y: t.y - 44 - Math.random() * 20, vx: 10 + Math.random() * 10, vy: 12 + Math.random() * 8, g: 0, t: 0, max: 3.6, size: 2, color: Math.random() < 0.5 ? '#8fc866' : '#c3d96a', drag: 1 });
        }
      }
      // butterflies
      for (const b of this.butterflies) {
        b.x = b.ax + Math.sin(time * b.s1 + b.ph) * b.r1 + Math.sin(time * b.s2 * 1.7 + b.ph * 2) * 7;
        b.y = b.ay + Math.cos(time * b.s1 * 0.8 + b.ph * 1.3) * b.r2 + Math.sin(time * 0.9 + b.ph) * 5;
      }
    }
  }

  // =================================================================== drawing
  draw(ctx, cam, time, ambient, playerDraw, playerY) {
    const cx = cam.x, cy = cam.y;
    ctx.drawImage(this.groundCanvas, cx, cy, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);

    // shimmering water ripples
    for (const r of this.ripples) {
      if (r.x < cx - 12 || r.x > cx + VIEW_W + 12 || r.y < cy - 4 || r.y > cy + VIEW_H + 4) continue;
      const a = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(time * r.speed + r.phase));
      if (a < 0.12) continue;
      const dx = Math.round(r.x - cx + Math.sin(time * r.speed * 0.7 + r.phase) * r.amp);
      const dy = Math.round(r.y - cy);
      ctx.fillStyle = r.kind === 'river' ? `rgba(214,240,243,${a.toFixed(3)})` : `rgba(226,247,244,${a.toFixed(3)})`;
      ctx.fillRect(dx - (r.len >> 1), dy, r.len, 1);
      if (r.len > 6) ctx.fillRect(dx - (r.len >> 1) + 2, dy + 1, r.len - 4, 1);
    }

    // tilled soil & crops
    this.drawPlots(ctx, cam, time);

    // gather visible drawables
    const list = [];
    const x0 = cx - 130, x1 = cx + VIEW_W + 130, y0 = cy - 200, y1 = cy + VIEW_H + 90;
    for (const o of this.objects) {
      if (!o.active) continue;
      if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
      list.push(o);
    }
    for (const n of this.npcs) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1) list.push(n);
    list.sort((a, b) => a.sortY - b.sortY);

    let playerDrawn = false;
    for (const o of list) {
      if (!playerDrawn && playerY <= o.sortY) { playerDraw(); playerDrawn = true; }
      if (o.cat === 'building') {
        const s = o.spr;
        ctx.drawImage(s.c, Math.round(o.bx - s.w / 2 - cx), Math.round(o.by - s.baseY - cy));
      } else if (o.cat === 'npc') {
        this.drawNPC(ctx, o, cx, cy);
      } else if (o.cat === 'tree') {
        const s = o.spr;
        let sw = 0;
        if (o.sway) sw = Math.round(Math.sin(time * 1.15 + o.phase) * 0.8);
        ctx.drawImage(s.c, Math.round(o.x - s.ox - cx + sw), Math.round(o.y - s.oy - cy));
      } else if (o.cat === 'weed') {
        const s = o.spr;
        const sw = Math.round(Math.sin(time * 1.7 + o.phase) * 0.6);
        ctx.drawImage(s.c, Math.round(o.x - s.ox - cx + sw), Math.round(o.y - s.oy - cy));
      } else {
        const s = o.spr;
        if (s && s.c) ctx.drawImage(s.c, Math.round(o.x - s.ox - cx), Math.round(o.y - s.oy - cy));
      }
    }
    if (!playerDrawn) playerDraw();

    // chickens in front of everything they roam past
    for (const c of this.chickens) {
      if (c.x < cx - 30 || c.x > cx + VIEW_W + 30 || c.y < cy - 30 || c.y > cy + VIEW_H + 30) continue;
      const set = this.assets.chickens[c.variant % this.assets.chickens.length];
      const img = c.mode === 'peck' ? set.frames.peck : set.frames.idle;
      const sx = Math.round(c.x - cx), sy = Math.round(c.y - cy);
      ctx.save();
      ctx.translate(sx, 0);
      if (c.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -set.ox, sy - set.oy);
      ctx.restore();
    }

    // world-space particles
    this.drawParticles(ctx, cam, time, 'back');
  }

  drawNPC(ctx, n, cx, cy) {
    const sheet = this.sheets[n.sheet];
    const sx = Math.round(n.x - cx), sy = Math.round(n.y - cy);
    ctx.fillStyle = 'rgba(18,26,28,0.26)';
    ctx.fillRect(sx - 6, sy - 2, 12, 4); ctx.fillRect(sx - 4, sy - 4, 8, 1); ctx.fillRect(sx - 4, sy + 2, 8, 1);
    let img;
    if (n.moving) img = sheet.dirs[n.dir][sheet.frames[n.frame]];
    else img = sheet.dirs[n.dir][0];
    ctx.drawImage(img, sx - sheet.ox, sy - sheet.oy);
  }

  drawPlots(ctx, cam, time) {
    if (this.plots.size === 0) return;
    const soil = this.assets.soil, crops = this.assets.crops, meta = crops.meta;
    const x0 = cam.x - 20, x1 = cam.x + VIEW_W + 20, y0 = cam.y - 40, y1 = cam.y + VIEW_H + 30;
    for (const p of this.plots.values()) {
      const px = p.tx * TILE, py = p.ty * TILE;
      if (px < x0 || px > x1 || py < y0 || py > y1) continue;
      const tile = p.watered ? soil.wet[p.variant % 5] : soil.dry[p.variant % 5];
      ctx.drawImage(tile, px - cam.x, py - cam.y);
      if (p.crop) {
        const stage = this.cropStage(p.crop);
        const img2 = crops[p.crop.type][stage];
        const dx = Math.round(px + 8 - cam.x - meta.ox);
        const dy = Math.round(py + 16 - cam.y - meta.oy);
        const bob = stage >= 2 ? Math.round(Math.sin(time * 1.6 + p.tx * 0.7 + p.ty) * 0.5) : 0;
        ctx.drawImage(img2, dx + bob, dy);
        if (this.cropMature(p.crop)) {
          // sparkle above ripe crops
          const tw = (Math.sin(time * 4 + p.tx * 1.3 + p.ty * 0.6) + 1) * 0.5;
          if (tw > 0.72) {
            const gx = Math.round(px + 8 - cam.x) + (p.tx % 2 ? 4 : -5), gy = Math.round(py - 6 - cam.y) + (p.ty % 2 ? 0 : 2);
            ctx.fillStyle = 'rgba(255,244,170,0.95)'; ctx.fillRect(gx, gy - 2, 1, 5); ctx.fillRect(gx - 2, gy, 5, 1);
            ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(gx, gy, 1, 1);
          }
        }
      }
    }
  }

  drawParticles(ctx, cam, time, layer) {
    for (const p of this.particles) {
      const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
      if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
      const f = p.t / p.max, inv = 1 - f;
      if (p.kind === 'smoke') {
        const s = Math.round(p.size + f * 6);
        ctx.globalAlpha = 0.42 * inv;
        ctx.fillStyle = p.color;
        ctx.fillRect(x - s, y - s, s * 2, s * 2);
        ctx.fillRect(x - s + 2, y - s - 1, s * 2 - 4, s * 2 + 2);
        ctx.globalAlpha = 0.5 * inv;
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(x - 2, y - 2, 4, 3);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, inv * 2.2);
        ctx.font = '8px Silkscreen, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#2a1c1c';
        ctx.fillText(p.text, x + 1, y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, x, y);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = inv * 0.75;
        ctx.strokeStyle = p.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y, 3 + f * p.size, 1.5 + f * p.size * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = Math.min(1, inv * 1.6);
        ctx.fillStyle = p.color;
        if (p.size >= 3) { ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#fffdf0'; ctx.fillRect(x, y, 1, 1); }
        else ctx.fillRect(x, y, 2, 2);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = Math.min(1, inv * 2.5);
        ctx.fillStyle = p.color;
        const s = p.size || 2;
        ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = 1;
      }
    }
  }

  drawRain(ctx, time, dt, intensity = 1) {
    if (!this._rain) {
      this._rain = [];
      const rng = mulberry32(4242);
      for (let i = 0; i < 170; i++) this._rain.push({ x: rng() * (VIEW_W + 120), y: rng() * (VIEW_H + 40), len: 7 + Math.floor(rng() * 8), sp: 340 + rng() * 160 });
    }
    ctx.strokeStyle = 'rgba(196,224,250,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of this._rain) {
      r.y += r.sp * dt; r.x -= r.sp * 0.28 * dt;
      if (r.y > VIEW_H + 20) { r.y = -20 - Math.random() * 30; r.x = Math.random() * (VIEW_W + 140); }
      if (r.x < -20) r.x += VIEW_W + 140;
      ctx.moveTo(Math.round(r.x), Math.round(r.y));
      ctx.lineTo(Math.round(r.x - r.len * 0.28), Math.round(r.y + r.len));
    }
    ctx.stroke();
  }

  // warm halos around lamps & windows, pulsing fireflies
  drawGlows(ctx, cam, time, night) {
    if (night <= 0.03) return;
    const cx = cam.x, cy = cam.y;
    const glow = this.assets.glow, small = this.assets.glowSmall;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // buildings
    for (const b of this.buildings) {
      if (!b.active) continue;
      for (const l of b.lights) {
        const sx = l.x - cx, sy = l.y - cy;
        if (sx < -70 || sx > VIEW_W + 70 || sy < -70 || sy > VIEW_H + 70) continue;
        if (l.type === 'lamp') {
          const size = l.r * 2.4;
          ctx.globalAlpha = 0.72 * night;
          ctx.drawImage(glow, Math.round(sx - size / 2), Math.round(sy - size / 2), size, size);
        } else {
          const size = 46;
          ctx.globalAlpha = 0.5 * night;
          ctx.drawImage(small, Math.round(sx - size / 2), Math.round(sy - size / 2), size, size);
          // bright pane glow
          ctx.globalAlpha = 0.28 * night;
          ctx.drawImage(small, Math.round(sx - 22), Math.round(sy - 22), 44, 44);
        }
      }
    }
    // lamp posts
    for (const o of this.objects) {
      if (!o.active || !o.lamp) continue;
      const l = o.lamp;
      const sx = l.x - cx, sy = l.y - cy;
      if (sx < -90 || sx > VIEW_W + 90 || sy < -90 || sy > VIEW_H + 90) continue;
      const flick = 0.92 + 0.08 * Math.sin(time * 5 + o.phase);
      const size = l.r * 2.7;
      ctx.globalAlpha = 0.8 * night * flick;
      ctx.drawImage(glow, Math.round(sx - size / 2), Math.round(sy - size / 2), size, size);
      ctx.globalAlpha = 0.7 * night;
      ctx.drawImage(small, Math.round(sx - 11), Math.round(sy - 11), 22, 22);
    }
    // fireflies
    for (const f of this.fireflies) {
      const fx = f.x + Math.sin(time * f.sp + f.ph) * f.rad;
      const fy = f.y + Math.cos(time * f.sp * 0.8 + f.ph * 1.4) * f.rad * 0.5;
      const sx = Math.round(fx - cx), sy = Math.round(fy - cy);
      if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      const pulse = Math.max(0, Math.sin(time * 1.6 + f.ph * 3.1));
      const a = pulse * night;
      if (a < 0.08) continue;
      ctx.globalAlpha = a * 0.55;
      ctx.drawImage(small, sx - 12, sy - 12, 24, 24);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // crisp firefly cores (not additive)
    for (const f of this.fireflies) {
      const fx = f.x + Math.sin(time * f.sp + f.ph) * f.rad;
      const fy = f.y + Math.cos(time * f.sp * 0.8 + f.ph * 1.4) * f.rad * 0.5;
      const sx = Math.round(fx - cx), sy = Math.round(fy - cy);
      if (sx < 0 || sx > VIEW_W || sy < 0 || sy > VIEW_H) continue;
      const pulse = Math.max(0, Math.sin(time * 1.6 + f.ph * 3.1));
      const a = pulse * night;
      if (a < 0.12) continue;
      ctx.globalAlpha = Math.min(1, a * 1.4);
      ctx.fillStyle = '#f8f58c'; ctx.fillRect(sx, sy, 2, 2);
      ctx.fillStyle = '#fffde2'; ctx.fillRect(sx, sy, 1, 1);
      ctx.globalAlpha = 1;
    }
    // butterflies & petals drawn in normal mode
    ctx.save();
  }

  drawButterflies(ctx, cam, time, ambient) {
    if (ambient > 0.3) return;
    for (const b of this.butterflies) {
      const sx = Math.round(b.x - cam.x), sy = Math.round(b.y - cam.y - 10);
      if (sx < -10 || sx > VIEW_W + 10 || sy < -10 || sy > VIEW_H + 10) continue;
      const flap = Math.sin(time * 16 + b.ph) > 0;
      ctx.fillStyle = 'rgba(20,30,30,0.18)';
      ctx.fillRect(sx - 2, Math.round(b.y - cam.y) - 1, 5, 2);
      ctx.fillStyle = b.col[1];
      if (flap) {
        ctx.fillRect(sx - 3, sy - 3, 2, 5); ctx.fillRect(sx + 2, sy - 3, 2, 5);
        ctx.fillStyle = b.col[0]; ctx.fillRect(sx - 3, sy - 3, 2, 2); ctx.fillRect(sx + 2, sy - 3, 2, 2);
        ctx.fillStyle = b.col[2]; ctx.fillRect(sx - 3, sy + 1, 1, 1); ctx.fillRect(sx + 3, sy + 1, 1, 1);
      } else {
        ctx.fillRect(sx - 4, sy - 1, 3, 3); ctx.fillRect(sx + 2, sy - 1, 3, 3);
        ctx.fillStyle = b.col[0]; ctx.fillRect(sx - 4, sy - 1, 2, 2); ctx.fillRect(sx + 3, sy - 1, 2, 2);
      }
      ctx.fillStyle = '#3a2c27'; ctx.fillRect(sx, sy - 2, 1, 4);
    }
  }

  drawTarget(ctx, cam, tx, ty, time, active = true, color = '#fff2c4') {
    const x = tx * TILE - cam.x, y = ty * TILE - cam.y;
    const a = active ? 0.65 + 0.3 * Math.sin(time * 6) : 0.35;
    ctx.save();
    ctx.globalAlpha = a;
    const c = active ? color : '#d8cfae';
    // corner brackets
    const len = 5;
    for (const [ox, oy, sx, sy] of [[0, 0, 1, 1], [16, 0, -1, 1], [0, 16, 1, -1], [16, 16, -1, -1]]) {
      ctx.fillStyle = '#2a1c1c';
      ctx.fillRect(x + Math.min(ox, ox + sx * len), y + Math.min(oy, oy + sy * 1) - 1, len, 3);
      ctx.fillRect(x + Math.min(ox, ox + sx * 1) - 1, y + Math.min(oy, oy + sy * len), 3, len);
      ctx.fillStyle = c;
      ctx.fillRect(x + Math.min(ox, ox + sx * len), y + Math.min(oy, oy + sy * 1), len, 1);
      ctx.fillRect(x + Math.min(ox, ox + sx * 1), y + Math.min(oy, oy + sy * len), 1, len);
    }
    ctx.restore();
  }

  // ====================================================================== save
  serialize() {
    return {
      removed: [...this.removedIds],
      plots: [...this.plots.values()].map((p) => ({ tx: p.tx, ty: p.ty, watered: p.watered, variant: p.variant, crop: p.crop ? { ...p.crop } : null })),
      projects: { ...this.projectsState }
    };
  }

  resetState() {
    // remove runtime stumps, then restore every base object to its fresh state
    for (let i = this.objects.length - 1; i >= 0; i--) {
      const o = this.objects[i];
      if (o._stumpOf || (o.id && o.id.startsWith('stump_of_'))) { this.objects.splice(i, 1); continue; }
    }
    for (const o of this.objects) {
      o.active = true;
      if (o.cat === 'tree') { o.hp = 3; o.solid = true; }
      else if (o.cat === 'rock') { o.hp = o.size === 'l' ? 3 : o.size === 'm' ? 2 : 1; o.solid = true; }
      else if (o.cat === 'bush') { o.hp = 2; o.solid = true; o.berries = o.bushKind === 'berry' ? 3 : 0; }
      else if (o.cat === 'stump') { o.hp = 2; o.solid = true; }
      else if (o.cat === 'weed') o.hp = 1;
    }
    this.removedIds.clear();
    this.plots.clear();
    this.particles.length = 0;
    this.chickens = [];
    for (const name of Object.keys(WC.PROJECT_META)) {
      this.projectsState[name] = false;
      const o = this.objects.find((x) => x.id === 'proj_' + name);
      if (o) { o.active = false; o.solid = false; }
    }
  }

  applySave(data) {
    this.resetState();
    const removed = new Set(data.removed || []);
    const base = this.objects.slice();
    for (const o of base) {
      if (removed.has(o.id)) { o.active = false; o.solid = false; }
    }
    // recreate stumps for trees chopped in the saved game
    for (const o of base) {
      if (o.cat === 'tree' && removed.has(o.id) && !removed.has('stump_of_' + o.id)) {
        const st = {
          cat: 'stump', id: 'stump_of_' + o.id, x: o.x, y: o.y, _fromKind: o.kind,
          spr: makeStump(o.kind.length, o.kind.startsWith('oak') || o.kind.startsWith('willow')),
          r: 7, hp: 2, solid: true, sortY: o.y, wood: 2, _stumpOf: o.id, active: true
        };
        this.objects.push(st);
      }
    }
    this.removedIds = removed;
    this.plots.clear();
    for (const p of data.plots || []) {
      this.plots.set(this.plotKey(p.tx, p.ty), { tx: p.tx, ty: p.ty, watered: !!p.watered, variant: p.variant ?? 0, crop: p.crop ? { ...p.crop } : null });
    }
    for (const [name, on] of Object.entries(data.projects || {})) this.setProjectActive(name, !!on);
  }

  removeObject(o) {
    o.active = false; o.solid = false;
    this.removedIds.add(o.id);
  }
  chopTree(o) {
    // convert a felled tree into a stump (deterministic id so saves restore it)
    o.active = false; o.solid = false;
    this.removedIds.add(o.id);
    const st = {
      cat: 'stump', id: 'stump_of_' + o.id, x: o.x, y: o.y, _fromKind: o.kind,
      spr: makeStump(o.kind.length, o.kind.startsWith('oak') || o.kind.startsWith('willow')),
      r: 7, hp: 2, solid: true, sortY: o.y, wood: 2, _stumpOf: o.id, active: true
    };
    this.objects.push(st);
    return st;
  }
}
