import {
  AreaId,
  CharacterProfile,
  DifficultyId,
  GameSettings,
  HatColorId,
  OutfitColorId,
  ProductType,
  UpgradesState,
} from './types';

export const TILE_SIZE = 32;

// Pure Beach Map (no roads, no crossroads!)
export const BEACH_COLS = 36;
export const BEACH_ROWS = 24;
export const BEACH_W = BEACH_COLS * TILE_SIZE; // 1152
export const BEACH_H = BEACH_ROWS * TILE_SIZE; // 768

// Detailed Interior Rooms
export const ROOM_COLS = 16;
export const ROOM_ROWS = 12;
export const ROOM_W = ROOM_COLS * TILE_SIZE; // 512
export const ROOM_H = ROOM_ROWS * TILE_SIZE; // 384

// Beach terrain vertical bands (rows)
export const DUNE_ROW_END = 2; // rows 0..2: gentle pine dunes & coastal ridge
export const BOARDWALK_ROW_START = 3; // rows 3..6: wooden deck & beach shacks
export const BOARDWALK_ROW_END = 6;
export const SAND_ROW_START = 7; // rows 7..15: golden sand beach
export const SAND_ROW_END = 15;
export const SHORE_ROW_START = 16; // rows 16..17: wet sand + animated wave foam
export const SEA_ROW_START = 18; // rows 18..23: turquoise Aegean sea

export interface BuildingDef {
  id: Exclude<AreaId, 'beach'>;
  name: string;
  shortName: string;
  col: number;
  row: number;
  w: number;
  h: number;
  doorCol: number;
  doorRow: number;
  roofColor: string;
  wallColor: string;
  accentColor: string;
  signText: string;
}

// Two charming wooden beachside structures adjacent to the sand
export const BEACH_BUILDINGS: BuildingDef[] = [
  {
    id: 'home',
    name: 'İşletme & Dinlenme Odası',
    shortName: 'İşletme',
    col: 2,
    row: 2,
    w: 6,
    h: 4,
    doorCol: 4.5,
    doorRow: 5,
    roofColor: '#9c5636',
    wallColor: '#e8d7be',
    accentColor: '#2a86b5',
    signText: 'İŞLETME ODASI',
  },
  {
    id: 'storage',
    name: 'Depo & Hazırlık Odası',
    shortName: 'Depo',
    col: 9,
    row: 2,
    w: 5,
    h: 4,
    doorCol: 11,
    doorRow: 5,
    roofColor: '#6d4c33',
    wallColor: '#dfd1ba',
    accentColor: '#3ea4db',
    signText: 'DEPO ODASI',
  },
];

export const SHOWER_TILE = { col: 15, row: 6 };
export const LIFEGUARD_TILE = { col: 32, row: 11 };

// Object Pool Sizes
export const MAX_CUSTOMERS = 40;
export const MAX_PARTICLES = 260;
export const MAX_POPUPS = 12;
export const MAX_RAIN = 120;
export const MAX_FOAM = 60;

// Day Clock
export const DAY_START_HOUR = 7;
export const DAY_END_HOUR = 23;
export const GAME_MINUTES_PER_REAL_SEC = 5.4;

// Keep save key consistent so existing player progress persists safely!
export const SAVE_STORAGE_KEY = 'su_kasabasi_world_v1';
export const SETTINGS_STORAGE_KEY = 'su_kasabasi_settings_v1';

// Always male (Erkek) player character with crisp hat/shirt pixel sprite
export const DEFAULT_PROFILE: CharacterProfile = {
  name: 'Deniz',
  gender: 'boy',
  hatColor: 'turquoise',
  outfitColor: 'coral',
};

export const CREATORS = [
  { name: 'Muhammed Ali', role: 'Simülasyon & Kod Yapımcısı', hair: '#2c1e16', shirt: '#3ea4db', hat: '#f2c94c', skin: '#e8b68c' },
  { name: 'Mahmut', role: 'Oyun Tasarımı Yapımcısı', hair: '#1d1d22', shirt: '#52b788', hat: '#d95c48', skin: '#dfb08a' },
  { name: 'Ateş', role: 'Sanat & Arayüz Yapımcısı', hair: '#4a2e1d', shirt: '#eb6e5b', hat: '#2a86b5', skin: '#f1c29b' },
  { name: 'Furkan', role: 'Oynanış, Ses & Denge Yapımcısı', hair: '#3b2618', shirt: '#e9a049', hat: '#6d4c7d', skin: '#ecc09c' },
];

export const HAT_COLORS: Record<HatColorId, { label: string; main: string; dark: string; band: string }> = {
  red: { label: 'Kırmızı', main: '#d94d4d', dark: '#9e2e2e', band: '#f8f0dc' },
  turquoise: { label: 'Turkuaz', main: '#28a3b8', dark: '#1a6e7d', band: '#f2c94c' },
  purple: { label: 'Mor', main: '#8a5cb8', dark: '#5b3780', band: '#f8e6a0' },
};

export const OUTFIT_COLORS: Record<OutfitColorId, { label: string; shirt: string; overalls: string }> = {
  coral: { label: 'Mercan', shirt: '#eb6e5b', overalls: '#29485c' },
  teal: { label: 'Deniz Yeşili', shirt: '#34a89a', overalls: '#263f54' },
  navy: { label: 'Lacivert', shirt: '#356ba3', overalls: '#e8dfc9' },
  amber: { label: 'Güneş Sarısı', shirt: '#e6b13c', overalls: '#2d4b5e' },
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  ambientVolume: 0.48,
  sfxVolume: 0.78,
  muted: false,
  screenShake: true,
  lightingEffects: true,
  pixelSharpness: true,
};

export interface DifficultyPreset {
  id: DifficultyId;
  label: string;
  subtitle: string;
  startingCash: number;
  targetDays: number;
  spawnRateMult: number;
  patienceMult: number;
  stormChance: number;
  rentBase: number;
  utilityBase: number;
}

export const DIFFICULTY_PRESETS: Record<DifficultyId, DifficultyPreset> = {
  calm: {
    id: 'calm',
    label: 'Sakin Tatil',
    subtitle: 'Rahat tempo, sabırlı misafirler, yüksek bahşiş',
    startingCash: 1650,
    targetDays: 6,
    spawnRateMult: 0.88,
    patienceMult: 1.25,
    stormChance: 0.14,
    rentBase: 120,
    utilityBase: 60,
  },
  busy: {
    id: 'busy',
    label: 'Yaz Sezonu',
    subtitle: 'Dengeli ekonomi, canlı plaj ve siparişler',
    startingCash: 1250,
    targetDays: 7,
    spawnRateMult: 1.15,
    patienceMult: 1.0,
    stormChance: 0.28,
    rentBase: 185,
    utilityBase: 90,
  },
  stormy: {
    id: 'stormy',
    label: 'Fırtına Sezonu',
    subtitle: 'Yüksek gider, sabırsız müşteriler, sık sağanak',
    startingCash: 1000,
    targetDays: 8,
    spawnRateMult: 1.32,
    patienceMult: 0.82,
    stormChance: 0.46,
    rentBase: 245,
    utilityBase: 120,
  },
};

export const PRODUCT_META: Record<
  ProductType,
  {
    name: string;
    shortName: string;
    wholesalePrice: number;
    basePrice: number;
    minPrice: number;
    maxPrice: number;
    color: string;
    buildCost: number;
    stallCol: number;
    stallRow: number;
    starterBuilt: boolean;
    serviceTime: number;
  }
> = {
  water: {
    name: 'Soğuk Su & Bidon',
    shortName: 'Su',
    wholesalePrice: 9,
    basePrice: 22,
    minPrice: 12,
    maxPrice: 40,
    color: '#48b2e8',
    buildCost: 0,
    stallCol: 17,
    stallRow: 4,
    starterBuilt: true,
    serviceTime: 1.7,
  },
  lemonade: {
    name: 'Taze Limonata',
    shortName: 'Limonata',
    wholesalePrice: 18,
    basePrice: 42,
    minPrice: 24,
    maxPrice: 68,
    color: '#f2c94c',
    buildCost: 420,
    stallCol: 21.5,
    stallRow: 4,
    starterBuilt: false,
    serviceTime: 2.0,
  },
  icecream: {
    name: 'Dondurma Tezgâhı',
    shortName: 'Dondurma',
    wholesalePrice: 24,
    basePrice: 56,
    minPrice: 32,
    maxPrice: 88,
    color: '#e8828e',
    buildCost: 580,
    stallCol: 26,
    stallRow: 4,
    starterBuilt: false,
    serviceTime: 2.1,
  },
  toast: {
    name: 'Tost & Simit Fırını',
    shortName: 'Tost/Simit',
    wholesalePrice: 20,
    basePrice: 48,
    minPrice: 28,
    maxPrice: 78,
    color: '#52b788',
    buildCost: 660,
    stallCol: 30.5,
    stallRow: 4,
    starterBuilt: false,
    serviceTime: 2.2,
  },
};

export const INITIAL_WAREHOUSE_STOCK: Record<ProductType, number> = {
  water: 16,
  lemonade: 8,
  icecream: 6,
  toast: 6,
};

export const WAREHOUSE_CAP_PER_PRODUCT = 30;
export const TOTAL_STOCK_CAP = 60;
export const SUNBED_BASE_FEE = 75;

export const SUNBED_LAYOUT: Array<{ col: number; row: number; unlocked: boolean; cost: number; colorIdx: number }> = [
  { col: 6, row: 10, unlocked: true, cost: 0, colorIdx: 0 },
  { col: 10, row: 10, unlocked: true, cost: 0, colorIdx: 1 },
  { col: 14, row: 10, unlocked: true, cost: 0, colorIdx: 2 },
  { col: 18, row: 10, unlocked: false, cost: 240, colorIdx: 0 },
  { col: 22, row: 10, unlocked: false, cost: 260, colorIdx: 1 },
  { col: 26, row: 10, unlocked: false, cost: 290, colorIdx: 2 },
  { col: 6, row: 13, unlocked: true, cost: 0, colorIdx: 2 },
  { col: 10, row: 13, unlocked: false, cost: 230, colorIdx: 0 },
  { col: 14, row: 13, unlocked: false, cost: 270, colorIdx: 1 },
  { col: 18, row: 13, unlocked: false, cost: 300, colorIdx: 2 },
  { col: 22, row: 13, unlocked: false, cost: 330, colorIdx: 0 },
  { col: 26, row: 13, unlocked: false, cost: 360, colorIdx: 1 },
];

export const UPGRADE_CATALOG: Array<{ key: keyof UpgradesState; name: string; desc: string; cost: number }> = [
  {
    key: 'autoRestock',
    name: 'Otomatik Depo İkmali',
    desc: 'Depoda stok varken boşalan tezgâhları otomatik doldurur.',
    cost: 880,
  },
  {
    key: 'autoClean',
    name: 'Plaj Görevlisi',
    desc: 'Kirlenen şezlongları temizler ve ücretini kasaya aktarır.',
    cost: 820,
  },
  {
    key: 'fastService',
    name: 'Hızlı Servis Tezgâhı',
    desc: 'Tüm tezgâhlarda satış hızını %35 artırır.',
    cost: 720,
  },
  {
    key: 'lanternDecor',
    name: 'Sahil Fenerleri & Işıklar',
    desc: 'Gece plaj ışıklarını güçlendirir, ün ve bahşiş artışını destekler.',
    cost: 640,
  },
];

export const AREA_LABELS: Record<AreaId, string> = {
  beach: 'Plaj & Kıyı Şeridi',
  storage: 'Depo & Hazırlık Odası',
  home: 'İşletme & Dinlenme Odası',
};

export const WEATHER_LABELS = {
  morning: 'Sabah Esintisi',
  noon: 'Güneşli Öğle',
  sunset: 'Gün Batımı',
  night: 'Sahil Akşamı',
  storm: 'Yaz Fırtınası',
};

export const BEACH_LANTERNS: Array<{ col: number; row: number }> = [
  { col: 4, row: 6.6 },
  { col: 9.5, row: 6.6 },
  { col: 14.5, row: 6.6 },
  { col: 19.5, row: 6.6 },
  { col: 24.5, row: 6.6 },
  { col: 29.5, row: 6.6 },
  { col: 33.5, row: 6.6 },
];

export const PALM_POSITIONS: Array<{ col: number; row: number }> = [
  { col: 1.4, row: 7.2 },
  { col: 8.6, row: 6.9 },
  { col: 16.0, row: 6.9 },
  { col: 24.0, row: 6.9 },
  { col: 34.4, row: 7.2 },
  { col: 1.8, row: 12.2 },
  { col: 34.2, row: 13.5 },
];

export const PINE_POSITIONS: Array<{ col: number; row: number }> = [
  { col: 1.2, row: 1.2 },
  { col: 15.8, row: 1.3 },
  { col: 19.5, row: 1.1 },
  { col: 23.2, row: 1.4 },
  { col: 27.5, row: 1.1 },
  { col: 31.8, row: 1.3 },
  { col: 34.8, row: 1.2 },
];
