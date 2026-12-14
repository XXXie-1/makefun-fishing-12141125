// Tidewater's almanac: the fixed playfield, the five lights of one day, the three fishing
// grounds, three rods, four lures and every fish that can end up in the creel. The simulation and
// the painter both read this one file, so a spot, a light or a lure changes the whole scene.

export const FIELD = {
  width: 1280,
  height: 720,
  horizon: 252,
  waterTop: 252,
  dockY: 620,
};

export const DAY_GOAL = 10;
export const CATCHES_PER_LIGHT = 2;

export const MODE = {
  TITLE: 'title',
  AIM: 'aim',
  WAIT: 'wait',
  BITE: 'bite',
  FIGHT: 'fight',
  LANDED: 'landed',
  LOST: 'lost',
  JOURNAL: 'journal',
  SPOTS: 'spots',
  SHOP: 'shop',
  SUMMARY: 'summary',
};

export const FONT = {
  serif: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  sans: '"Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif',
  mono: '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

export const UI = {
  ink: '#13262c',
  inkSoft: '#4f645f',
  paper: '#f1e5c9',
  paperDeep: '#e3cfa9',
  cream: '#f7edd7',
  brass: '#c49a58',
  gold: '#e3b96f',
  rust: '#a95035',
  green: '#40685a',
  safe: '#62be8b',
  danger: '#df5a43',
  panel: 'rgba(8, 19, 24, 0.76)',
  panelDeep: 'rgba(4, 12, 16, 0.88)',
  rule: 'rgba(241, 226, 194, 0.22)',
};

/** Five distinct lights. Every stop is used by the sky painter, so the day changes in a glance. */
export const TIMES = [
  {
    id: 'dawn', name: 'Dawn', clock: '05:42', short: 'DAWN',
    sky: ['#17213e', '#44486f', '#a0667c', '#ffae7c'],
    water: ['#5c7280', '#214858', '#092334'],
    sun: { x: 968, y: 196, r: 37, color: '#ffd3a4', glow: '#ff8e66', moon: false },
    hillFar: '#3d4a60', hillNear: '#233441', cloud: '#dfa79b', cloudAlpha: 0.18,
    rim: '#ffc38c', ambient: 'rgba(255, 158, 116, 0.07)', stars: 0,
    glint: '#ffd6a4', waterLight: '#b9d4d1', haze: 'rgba(238, 160, 126, 0.22)',
  },
  {
    id: 'morning', name: 'Morning', clock: '08:10', short: 'MORNING',
    sky: ['#1e5d8c', '#4a9bbe', '#9bcfd2', '#e9f1d9'],
    water: ['#2a8a9e', '#0e5f77', '#052e45'],
    sun: { x: 892, y: 145, r: 41, color: '#fff4cf', glow: '#ffda7e', moon: false },
    hillFar: '#5b7d82', hillNear: '#2e5656', cloud: '#f1ecdd', cloudAlpha: 0.25,
    rim: '#ffe9b3', ambient: 'rgba(255, 240, 183, 0.04)', stars: 0,
    glint: '#fff3c4', waterLight: '#d3ece8', haze: 'rgba(223, 240, 226, 0.16)',
  },
  {
    id: 'noon', name: 'Noon', clock: '12:35', short: 'NOON',
    sky: ['#1c6fa3', '#3f9ec4', '#83c9d7', '#def1e8'],
    water: ['#2795ab', '#0b637d', '#04344e'],
    sun: { x: 921, y: 105, r: 43, color: '#ffffff', glow: '#dcf6ff', moon: false },
    hillFar: '#7896a1', hillNear: '#3b686b', cloud: '#ffffff', cloudAlpha: 0.32,
    rim: '#ffffff', ambient: 'rgba(255, 255, 255, 0.02)', stars: 0,
    glint: '#ffffff', waterLight: '#e4fbfa', haze: 'rgba(236, 252, 250, 0.18)',
  },
  {
    id: 'golden', name: 'Golden Hour', clock: '18:20', short: 'GOLDEN',
    sky: ['#35275a', '#925570', '#e47c59', '#ffd796'],
    water: ['#4b7786', '#1d5362', '#0a2b36'],
    sun: { x: 951, y: 201, r: 51, color: '#ffd07f', glow: '#ff8a4e', moon: false },
    hillFar: '#60496a', hillNear: '#322c3e', cloud: '#ef9f8b', cloudAlpha: 0.22,
    rim: '#ffc26f', ambient: 'rgba(255, 158, 78, 0.07)', stars: 0,
    glint: '#ffd897', waterLight: '#e0c9c1', haze: 'rgba(255, 166, 101, 0.24)',
  },
  {
    id: 'night', name: 'Night', clock: '22:48', short: 'NIGHT',
    sky: ['#050b1d', '#0c1734', '#1a2c53', '#45486e'],
    water: ['#1a3548', '#0a1a28', '#020a10'],
    sun: { x: 940, y: 126, r: 30, color: '#e9f0d1', glow: '#8ab4c7', moon: true },
    hillFar: '#182335', hillNear: '#0c141d', cloud: '#34405e', cloudAlpha: 0.13,
    rim: '#a8c8d8', ambient: 'rgba(122, 172, 193, 0.06)', stars: 1,
    glint: '#b9dfe4', waterLight: '#a8d2d0', haze: 'rgba(127, 174, 195, 0.16)',
  },
];

export const SPOTS = [
  {
    id: 'cedar', name: 'Cedar Inlet', tag: 'TIDAL FLAT', depth: '2–4 M', tone: '#c9a367',
    blurb: 'Reed beds, a slow tide and the old pier.',
    fish: ['sea-trout', 'silver-bream', 'marsh-pike', 'tidal-tarpon'],
    map: { x: 238, y: 388 },
  },
  {
    id: 'glass', name: 'Glass Reef', tag: 'OPEN WATER', depth: '8–14 M', tone: '#76bac7',
    blurb: 'Clean blue water over the coral shelf.',
    fish: ['bluefin-trevally', 'coral-grouper', 'moon-snapper', 'tidal-tarpon'],
    map: { x: 500, y: 258 },
  },
  {
    id: 'moon', name: 'Moonmarsh', tag: 'NIGHT CHANNEL', depth: '4–9 M', tone: '#ab9ce2',
    blurb: 'Black water, cypress knees and cold light.',
    fish: ['lantern-eel', 'ghost-carp', 'night-ray', 'moon-snapper'],
    map: { x: 306, y: 168 },
  },
];

/** Three rods: cast reach, lifting power and the fish each blank is happiest with. */
export const RODS = [
  {
    id: 'willow', name: 'Willow 7′6″', short: 'WILLOW', tag: 'BALANCED',
    cast: 0.72, reel: 1.00, strength: 0.92, depth: 1.00,
    prefers: ['sea-trout', 'silver-bream', 'marsh-pike'],
    note: 'A soft tip that forgives a hurried hand.', price: 0,
  },
  {
    id: 'carbon', name: 'Carbon 9′', short: 'CARBON', tag: 'DISTANCE',
    cast: 1.00, reel: 1.12, strength: 0.82, depth: 1.00,
    prefers: ['bluefin-trevally', 'tidal-tarpon'],
    note: 'Long casts. Very little mercy at the tip.', price: 160,
  },
  {
    id: 'abyss', name: 'Abyss 8′', short: 'ABYSS', tag: 'DEEP',
    cast: 0.84, reel: 1.05, strength: 1.12, depth: 1.38,
    prefers: ['coral-grouper', 'lantern-eel', 'night-ray'],
    note: 'A deep spine for heavy, sulking fish.', price: 280,
  },
];

/** Four lures: sink rate, running depth and the fish that cannot leave them alone. */
export const LURES = [
  {
    id: 'spoon', name: 'Copper Spoon', short: 'SPOON', tag: 'MID',
    sink: 1.00, depth: 0.58, cast: 0.02, color: '#d79b52',
    prefers: ['silver-bream', 'bluefin-trevally', 'marsh-pike'],
    note: 'A hot flash through the tide.', price: 0,
  },
  {
    id: 'minnow', name: 'Glass Minnow', short: 'MINNOW', tag: 'SHALLOW',
    sink: 0.66, depth: 0.36, cast: 0.08, color: '#9fd8d4',
    prefers: ['sea-trout', 'tidal-tarpon', 'bluefin-trevally'],
    note: 'Skims the skin of the water.', price: 0,
  },
  {
    id: 'jig', name: 'Reef Jig', short: 'JIG', tag: 'DEEP',
    sink: 1.55, depth: 0.90, cast: -0.03, color: '#d96f61',
    prefers: ['coral-grouper', 'moon-snapper', 'night-ray'],
    note: 'Drops fast, hunts the rocks.', price: 90,
  },
  {
    id: 'glow', name: 'Moon Glow', short: 'GLOW', tag: 'NIGHT',
    sink: 0.96, depth: 0.74, cast: 0.00, color: '#a5e8b3',
    prefers: ['lantern-eel', 'ghost-carp', 'night-ray', 'moon-snapper'],
    note: 'Cold green light for black water.', price: 120,
  },
];

/**
 * Fish are drawn from their shape and colours, not a sprite: snout, shoulder, tail, fins and
 * pattern all differ. `power` is how hard a hooked fish pulls; `value` is the market range.
 */
export const FISH = [
  {
    id: 'sea-trout', name: 'Sea Trout', latin: 'Salmo trutta', shape: 'trout',
    len: [38, 68], wt: [1.2, 5.8], value: [18, 34], power: 0.72, speed: 1.05,
    spots: ['cedar'], times: ['dawn', 'morning', 'golden'], lures: ['minnow', 'spoon'],
    body: '#aebda8', belly: '#e6ddc0', fin: '#7a8b79', accent: '#786f5b',
    pattern: 'spots', note: 'A buttery flank and a row of ink spots.',
  },
  {
    id: 'silver-bream', name: 'Silver Bream', latin: 'Abramis brama', shape: 'bream',
    len: [28, 52], wt: [0.8, 3.2], value: [14, 24], power: 0.58, speed: 0.82,
    spots: ['cedar'], times: ['morning', 'noon', 'golden'], lures: ['spoon', 'jig'],
    body: '#b8c4c6', belly: '#eef0dd', fin: '#75878b', accent: '#8d9b9b',
    pattern: 'scales', note: 'Deep-bodied, bright as a kitchen spoon.',
  },
  {
    id: 'marsh-pike', name: 'Marsh Pike', latin: 'Esox lucius', shape: 'pike',
    len: [52, 96], wt: [3.2, 9.8], value: [24, 46], power: 0.92, speed: 1.25,
    spots: ['cedar'], times: ['dawn', 'golden', 'night'], lures: ['minnow', 'spoon'],
    body: '#667b55', belly: '#c8c78c', fin: '#4f6044', accent: '#d4c47a',
    pattern: 'bars', note: 'A long green arrow with a mouth full of teeth.',
  },
  {
    id: 'bluefin-trevally', name: 'Bluefin Trevally', latin: 'Caranx melampygus', shape: 'trevally',
    len: [46, 82], wt: [5.2, 16.0], value: [38, 68], power: 1.04, speed: 1.32,
    spots: ['glass'], times: ['morning', 'noon', 'golden'], lures: ['spoon', 'minnow'],
    body: '#6d91a5', belly: '#d8e3d9', fin: '#3f6f88', accent: '#3d7fa1',
    pattern: 'fins', note: 'Electric blue fins and a shoulder like a door.',
  },
  {
    id: 'coral-grouper', name: 'Coral Grouper', latin: 'Plectropomus leopardus', shape: 'grouper',
    len: [54, 94], wt: [6.0, 20.0], value: [42, 78], power: 1.12, speed: 0.88,
    spots: ['glass'], times: ['morning', 'noon', 'night'], lures: ['jig', 'spoon'],
    body: '#b75c4e', belly: '#e7b28f', fin: '#8c3f39', accent: '#e5c07a',
    pattern: 'dots', note: 'A red ambush built like a barrel.',
  },
  {
    id: 'moon-snapper', name: 'Moon Snapper', latin: 'Lutjanus lunulatus', shape: 'snapper',
    len: [44, 76], wt: [4.0, 12.0], value: [36, 64], power: 0.96, speed: 1.08,
    spots: ['glass', 'moon'], times: ['night', 'dawn'], lures: ['glow', 'jig'],
    body: '#b87982', belly: '#eed5c4', fin: '#80515f', accent: '#f0d79c',
    pattern: 'scales', note: 'Rose scales and a pale crescent on the tail.',
  },
  {
    id: 'lantern-eel', name: 'Lantern Eel', latin: 'Anguilla lucerna', shape: 'eel',
    len: [78, 132], wt: [2.0, 7.4], value: [30, 52], power: 0.84, speed: 1.18,
    spots: ['moon'], times: ['night'], lures: ['glow', 'jig'],
    body: '#344b4a', belly: '#6e8574', fin: '#263b3c', accent: '#a9e7ad',
    pattern: 'lamps', note: 'A ribbon of black water with green lamps along it.',
  },
  {
    id: 'ghost-carp', name: 'Ghost Carp', latin: 'Cyprinus umbra', shape: 'carp',
    len: [58, 96], wt: [5.0, 14.0], value: [28, 50], power: 0.88, speed: 0.74,
    spots: ['moon'], times: ['night', 'dawn'], lures: ['glow', 'spoon'],
    body: '#b9bfae', belly: '#e7e5cf', fin: '#8d9383', accent: '#d7d8b8',
    pattern: 'scales', note: 'A pale, patient shape under the lily pads.',
  },
  {
    id: 'night-ray', name: 'Night Ray', latin: 'Dasyatis noctis', shape: 'ray',
    len: [86, 142], wt: [8.0, 24.0], value: [44, 80], power: 1.18, speed: 0.70,
    spots: ['moon'], times: ['night'], lures: ['glow', 'jig'],
    body: '#3f465e', belly: '#8b8fa4', fin: '#2e3349', accent: '#99a8d6',
    pattern: 'dots', note: 'A wide dark wing and a whip for a tail.',
  },
  {
    id: 'tidal-tarpon', name: 'Tidal Tarpon', latin: 'Megalops atlanticus', shape: 'tarpon',
    len: [96, 158], wt: [18.0, 46.0], value: [120, 210], power: 1.38, speed: 1.15,
    spots: ['cedar', 'glass'], times: ['golden', 'morning'], lures: ['spoon', 'minnow'],
    body: '#aebfbe', belly: '#eef0dd', fin: '#536d70', accent: '#d3ded4',
    pattern: 'scales', note: 'Silver plate armour that jumps when it feels the hook.',
    rare: true,
  },
];

export const UPGRADES = [
  { id: 'line', name: 'Braided Line', note: 'Wider safe band, slower surge.', costs: [60, 140, 240] },
  { id: 'lens', name: 'Polarized Lens', note: 'Longer strike window; clearer taps.', costs: [50, 120, 210] },
  { id: 'well', name: 'Aerated Livewell', note: '+12% market value per level.', costs: [70, 150, 260] },
  { id: 'lamp', name: 'Deck Lamp', note: 'Night bites arrive sooner.', costs: [40, 100, 180] },
];

export const STARTER_COINS = 85;
