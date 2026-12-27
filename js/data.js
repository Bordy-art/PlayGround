// Willowmere — game data tables: hotbar slots, items, shop stock and village goals.
export const SLOTS = [
  { id: 'hoe', name: 'Hoe', icon: 'hoe' },
  { id: 'can', name: 'Watering Can', icon: 'can' },
  { id: 'axe', name: 'Axe', icon: 'axe' },
  { id: 'pick', name: 'Pickaxe', icon: 'pick' },
  { id: 'sickle', name: 'Sickle', icon: 'sickle' },
  { id: 'seed_turnip', name: 'Turnip Seeds', icon: 'turnip_seed' },
  { id: 'seed_radish', name: 'Radish Seeds', icon: 'radish_seed' },
  { id: 'rod', name: 'Fishing Rod', icon: 'rod' }
];

export const ITEMS = {
  turnip: { name: 'Turnip', icon: 'turnip', sell: 70, desc: 'A sweet, snowy root.' },
  radish: { name: 'Radish', icon: 'radish', sell: 110, desc: 'Peppery and plump.' },
  wood: { name: 'Wood', icon: 'wood', sell: 8, desc: 'Sturdy timber for building.' },
  stone: { name: 'Stone', icon: 'stone', sell: 6, desc: 'Good honest rock.' },
  fiber: { name: 'Fiber', icon: 'fiber', sell: 3, desc: 'Tough plant fibre.' },
  berries: { name: 'Berries', icon: 'berry', sell: 14, desc: 'Foraged from wild bushes.' },
  fish_carp: { name: 'Carp', icon: 'fish_carp', sell: 35, desc: 'A common river fish.' },
  fish_trout: { name: 'River Trout', icon: 'fish_trout', sell: 65, desc: 'A lively, speckled catch.' },
  fish_catfish: { name: 'Catfish', icon: 'fish_catfish', sell: 140, desc: 'A whiskered prize!' },
  bread: { name: 'Fresh Bread', icon: 'bread', sell: 22, eat: 35, desc: 'Restores 35 energy. (Press H)' },
  honeybun: { name: 'Honey Bun', icon: 'honeybun', sell: 42, eat: 65, desc: 'Restores 65 energy. (Press H)' },
  tonic: { name: 'Herbal Tonic', icon: 'tonic', sell: 45, eat: 60, desc: 'Restores 60 energy. (Press H)' }
};

export const FOOD_ORDER = ['bread', 'honeybun', 'tonic'];

export const SHOPS = {
  market: {
    title: 'Willowmere Market',
    keeper: 'Mabel & Old Tomas keep the shelves stocked.',
    items: [
      { kind: 'seed', key: 'turnip', name: 'Turnip Seeds', icon: 'turnip_seed', price: 20, desc: 'Ready in 3 watered nights. Sells for 70g.' },
      { kind: 'seed', key: 'radish', name: 'Radish Seeds', icon: 'radish_seed', price: 35, desc: 'Ready in 4 watered nights. Sells for 110g.' },
      { kind: 'item', key: 'bread', name: 'Fresh Bread', icon: 'bread', price: 45, desc: 'A hearty loaf. Restores 35 energy.' },
      { kind: 'item', key: 'honeybun', name: 'Honey Bun', icon: 'honeybun', price: 80, desc: 'Sticky and sweet. Restores 65 energy.' },
      { kind: 'rod', key: 'rod', name: 'Fishing Rod', icon: 'rod', price: 120, desc: 'Cast into river or pond to catch fish. One-time buy.' },
      { kind: 'can', key: 'can', name: 'Copper Watering Can', icon: 'can', price: 240, desc: 'Doubles your watering can from 20 to 40 water.' }
    ]
  },
  bakery: {
    title: 'Honey & Crumb Bakery',
    keeper: 'Mabel\'s ovens are warm all day long.',
    items: [
      { kind: 'item', key: 'bread', name: 'Fresh Bread', icon: 'bread', price: 40, desc: 'Still warm! Restores 35 energy.' },
      { kind: 'item', key: 'honeybun', name: 'Honey Bun', icon: 'honeybun', price: 72, desc: 'Mabel\'s famous sticky bun. Restores 65 energy.' }
    ]
  },
  herbalist: {
    title: "Elowen's Herbarium",
    keeper: 'Sweet-smelling bundles hang from every beam.',
    items: [
      { kind: 'item', key: 'tonic', name: 'Herbal Tonic', icon: 'tonic', price: 90, desc: 'Elowen\'s own blend. Restores 60 energy.' },
      { kind: 'seed', key: 'radish', name: 'Radish Seeds', icon: 'radish_seed', price: 28, desc: 'A bargain for damp-loving radishes.' }
    ]
  }
};

export const GOALS = [
  { id: 'debris', text: 'Clear 3 debris', target: 3, stat: 'debris' },
  { id: 'till', text: 'Till 3 plots', target: 3, stat: 'tilled' },
  { id: 'plant', text: 'Plant 3 seeds', target: 3, stat: 'planted' },
  { id: 'water', text: 'Water 3 plots', target: 3, stat: 'watered' },
  { id: 'harvest', text: 'Harvest a crop', target: 1, stat: 'harvested' },
  { id: 'earn', text: 'Ship 150g of goods', target: 150, stat: 'earned' },
  { id: 'build', text: 'Build a project', target: 1, stat: 'built' }
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const WEATHER_NAMES = { sunny: 'Sunny', rain: 'Rainy' };
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function formatClock(minutes) {
  let m = Math.floor((((minutes % 1440) + 1440) % 1440) / 1);
  const h24 = Math.floor(m / 60), mm = m % 60;
  const ap = h24 >= 12 ? 'PM' : 'AM';
  let h = h24 % 12; if (h === 0) h = 12;
  return h + ':' + String(mm).padStart(2, '0') + ' ' + ap;
}
