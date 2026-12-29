export const WORLD = {
  ISLAND_RADIUS: 19.5,
  GRID_RES: 112,
  GRID_EXTENT: 40,
  BASE_Y: 0.0,
  FOUNDATION_RADIUS: 19.95,
  FOUNDATION_HEIGHT: 0.55,
  ROAD_HALF_WIDTH: 2.05,
  SIDEWALK_HALF_WIDTH: 2.95,
};

export const PLAYER_CONFIG = {
  RADIUS: 0.34,
  EYE_HEIGHT: 1.52,
  MOVE_SPEED: 5.4,
  JUMP_SPEED: 6.8,
  GRAVITY: 18.5,
  MAX_STEP_HEIGHT: 0.58,
  REACH: 8.5,
};

// Classic simulator progression:
// Starts bare-handed & very slow; each tool is purchased manually in the shop
// and gives a gradual boost in speed, bite size, and bag capacity.
export const TOOLS = [
  {
    id: 0,
    name: '👐 Голые руки',
    desc: 'Очень медленно, маленькие кусочки',
    price: 0,
    cooldown: 1.35,
    biteRadius: 0.48,
    biteDepth: 0.28,
    propDamage: 0.5,
    crumbsPerBite: 1,
    capacity: 15,
  },
  {
    id: 1,
    name: '🥢 Палочки',
    desc: 'Чуть быстрее и удобнее, чем руками',
    price: 15,
    cooldown: 1.08,
    biteRadius: 0.62,
    biteDepth: 0.38,
    propDamage: 0.8,
    crumbsPerBite: 2,
    capacity: 26,
  },
  {
    id: 2,
    name: '🥄 Чайная ложка',
    desc: 'Аккуратные выемки, быстрее на 20%',
    price: 42,
    cooldown: 0.85,
    biteRadius: 0.82,
    biteDepth: 0.52,
    propDamage: 1.2,
    crumbsPerBite: 3,
    capacity: 42,
  },
  {
    id: 3,
    name: '🍴 Вилка',
    desc: 'Отламывает более крупные куски торта',
    price: 95,
    cooldown: 0.64,
    biteRadius: 1.08,
    biteDepth: 0.70,
    propDamage: 1.8,
    crumbsPerBite: 4,
    capacity: 68,
  },
  {
    id: 4,
    name: '🔪 Нож для торта',
    desc: 'Режет слои начинки уверенно и быстро',
    price: 190,
    cooldown: 0.44,
    biteRadius: 1.42,
    biteDepth: 0.96,
    propDamage: 2.8,
    crumbsPerBite: 6,
    capacity: 105,
  },
  {
    id: 5,
    name: '⛏️ Лопатка кондитера',
    desc: 'Мощные ломти, высокая скорость',
    price: 360,
    cooldown: 0.25,
    biteRadius: 1.88,
    biteDepth: 1.32,
    propDamage: 4.2,
    crumbsPerBite: 9,
    capacity: 165,
  },
  {
    id: 6,
    name: '⚡ Турбо-лопата',
    desc: 'Максимальная скорость — сметает весь город!',
    price: 650,
    cooldown: 0.13,
    biteRadius: 2.45,
    biteDepth: 1.72,
    propDamage: 6.5,
    crumbsPerBite: 14,
    capacity: 260,
  },
];

// Separate purchasable bag upgrades so late-game tools don't fill up too fast!
export const BAGS = [
  { id: 0, name: '🎒 Карман', desc: 'Базовая вместимость на старте', price: 0, capacity: 15 },
  { id: 1, name: '👜 Маленькая сумка', desc: 'Хватит на пару кусков торта', price: 20, capacity: 45 },
  { id: 2, name: '🎒 Рюкзак сладкоежки', desc: 'Удобно для ложки и вилки', price: 65, capacity: 120 },
  { id: 3, name: '🧳 Чемодан кондитера', desc: 'Отлично для ножа для торта', price: 160, capacity: 320 },
  { id: 4, name: '📦 Большой контейнер', desc: 'Для быстрой лопатки кондитера', price: 350, capacity: 800 },
  { id: 5, name: '🚚 Тортовый фургон', desc: 'Огромный запас под турбо-лопату', price: 720, capacity: 2000 },
  { id: 6, name: '🌌 Бездонный желудок', desc: 'Можно съесть почти весь город за раз!', price: 1400, capacity: 5000 },
];

export const MAX_DOGS = 10;

// Autonomous cake-eating dogs that roam the town, carve real craters, and earn coins
export const DOGS = [
  {
    id: 0,
    name: '🐶 Щенок-корги',
    desc: 'Милый рыжий пёс — бегает и потихоньку грызёт торт',
    price: 35,
    speed: 3.1,
    cooldown: 1.8,
    biteRadius: 0.56,
    biteDepth: 0.34,
    coinsPerBite: 2,
    bodyColor: 0xe39445,
    bellyColor: 0xfff3de,
    collarColor: 0xe84c62,
    scale: 0.85,
  },
  {
    id: 1,
    name: '🐕 Хаски-сладкоежка',
    desc: 'Шустрый пёс — быстрее бегает и кусает глубже',
    price: 110,
    speed: 3.9,
    cooldown: 1.3,
    biteRadius: 0.82,
    biteDepth: 0.50,
    coinsPerBite: 5,
    bodyColor: 0x8b98a6,
    bellyColor: 0xf4f7fa,
    collarColor: 0x3b9ae1,
    scale: 1.0,
  },
  {
    id: 2,
    name: '🐩 Золотой ретривер',
    desc: 'Откусывает сочные куски и приносит много монет',
    price: 280,
    speed: 4.5,
    cooldown: 0.92,
    biteRadius: 1.15,
    biteDepth: 0.72,
    coinsPerBite: 12,
    bodyColor: 0xf2c252,
    bellyColor: 0xfff6d6,
    collarColor: 0x2ecc71,
    scale: 1.12,
  },
  {
    id: 3,
    name: '🐺 Мега-пёс Тортогрыз',
    desc: 'Гигантский король сладкоежек — сметает целые улицы!',
    price: 600,
    speed: 5.2,
    cooldown: 0.58,
    biteRadius: 1.65,
    biteDepth: 1.10,
    coinsPerBite: 28,
    bodyColor: 0x5c4678,
    bellyColor: 0xe8dff5,
    collarColor: 0xffcf48,
    scale: 1.35,
    crown: true,
  },
];

// Color palette for crumbs and interior cake slices by world Y height
export const CAKE_LAYER_COLORS = [
  { maxY: 0.34, color: 0x4b2b1d, name: 'шоколадный корж' },
  { maxY: 0.58, color: 0xd99b52, name: 'карамельный крем' },
  { maxY: 1.08, color: 0x6f4027, name: 'шоколадный бисквит' },
  { maxY: 1.30, color: 0xc92c4d, name: 'ягодный джем' },
  { maxY: 1.60, color: 0xfff0d4, name: 'сливочный крем' },
  { maxY: 2.18, color: 0xe2ae64, name: 'ванильный бисквит' },
  { maxY: 2.46, color: 0xfbe7c6, name: 'взбитые сливки' },
  { maxY: 9.99, color: 0x643924, name: 'шоколадная глазурь' },
];

export function getCakeColorAtY(y) {
  for (const layer of CAKE_LAYER_COLORS) {
    if (y <= layer.maxY) return layer.color;
  }
  return 0xe2ae64;
}
