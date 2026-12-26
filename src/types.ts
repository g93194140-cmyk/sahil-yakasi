export type GamePhase =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'dayReport'
  | 'gameover';

export type AreaId = 'beach' | 'storage' | 'home';

export type TimeOfDay = 'morning' | 'noon' | 'sunset' | 'night' | 'storm';

export type DifficultyId = 'calm' | 'busy' | 'stormy';

export type HatColorId = 'red' | 'turquoise' | 'purple';

export type OutfitColorId = 'coral' | 'teal' | 'navy' | 'amber';

export type ProductType = 'water' | 'lemonade' | 'icecream' | 'toast';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export interface CharacterProfile {
  name: string;
  gender: 'boy';
  hatColor: HatColorId;
  outfitColor: OutfitColorId;
}

export interface Player {
  x: number;
  y: number;
  dir: FacingDir;
  animTime: number;
  isMoving: boolean;
  actionTimer: number;
  carryingProduct: ProductType | null;
  energy: number;
  maxEnergy: number;
  hunger: number;
  thirst: number;
  waveCooldown: number;
}

export interface SunbedSlot {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  unlocked: boolean;
  unlockCost: number;
  occupiedBy: number;
  needsCleanup: boolean;
  hasTrash: boolean;
  feeDue: number;
  umbrellaColorIdx: number;
  swayPhase: number;
}

export interface StallEntity {
  id: number;
  type: ProductType;
  col: number;
  row: number;
  x: number;
  y: number;
  built: boolean;
  level: number;
  stock: number;
  maxStock: number;
  unitPrice: number;
  basePrice: number;
  wholesalePrice: number;
  queueIds: number[];
  serviceProgress: number;
  servingCustomerIdx: number;
  autoTimer: number;
  totalSales: number;
  buildCost: number;
  name: string;
  shortName: string;
  color: string;
}

export type CustomerState =
  | 'inactive'
  | 'entering'
  | 'toSunbed'
  | 'sunbathing'
  | 'toStall'
  | 'queued'
  | 'toSea'
  | 'swimming'
  | 'sheltering'
  | 'leaving';

export interface CustomerNpc {
  active: boolean;
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  dir: FacingDir;
  animTime: number;
  state: CustomerState;
  stateTimer: number;
  patience: number;
  maxPatience: number;
  wantProduct: ProductType | null;
  wantSunbed: boolean;
  sunbedId: number;
  stallId: number;
  variant: number;
  hasBought: boolean;
  hasSwum: boolean;
  mood: number;
  swimOffset: number;
}

export interface BeachOrder {
  id: string;
  npcName: string;
  npcTitle: string;
  product: ProductType;
  qty: number;
  rewardCash: number;
  rewardRep: number;
  completed: boolean;
  dialogue: string;
}

export interface UpgradesState {
  autoRestock: boolean;
  autoClean: boolean;
  fastService: boolean;
  lanternDecor: boolean;
}

export interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  scale: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  kind: 'pixel' | 'ring' | 'spark' | 'heart' | 'anger' | 'dust';
}

export interface RainDrop {
  active: boolean;
  x: number;
  y: number;
  len: number;
  speed: number;
}

export interface WaveFoam {
  active: boolean;
  x: number;
  y: number;
  w: number;
  phase: number;
  speed: number;
}

export interface CloudProp {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

export interface GameSettings {
  masterVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  muted: boolean;
  screenShake: boolean;
  lightingEffects: boolean;
  pixelSharpness: boolean;
}

export interface DaySummary {
  day: number;
  revenue: number;
  tips: number;
  orderBonus: number;
  expenses: number;
  rentExpense: number;
  utilityExpense: number;
  stockExpense: number;
  netProfit: number;
  itemsSold: number;
  sunbedsRented: number;
  ordersDone: number;
  satisfaction: number;
  reputation: number;
  stars: number;
  endingCash: number;
  stormOccurred: boolean;
  isBankrupt: boolean;
  isSeasonComplete: boolean;
}

export interface SaveWorldData {
  version: number;
  savedAt: string;
  profile: CharacterProfile;
  difficulty: DifficultyId;
  day: number;
  cash: number;
  reputation: number;
  satisfaction: number;
  totalRevenue: number;
  totalServed: number;
  bestCash: number;
  energy: number;
  hunger: number;
  thirst: number;
  warehouseStock: Record<ProductType, number>;
  stalls: Array<{
    id: number;
    built: boolean;
    level: number;
    stock: number;
    unitPrice: number;
  }>;
  unlockedSunbedIds: number[];
  upgrades: UpgradesState;
}

export interface InteractPrompt {
  label: string;
  sublabel?: string;
  keyHint: string;
  kind: 'door' | 'npc' | 'stall' | 'sunbed' | 'storage' | 'bed' | 'food' | 'desk' | 'shower';
}

export interface MinimapEntity {
  x: number;
  y: number;
  kind: 'player' | 'building' | 'stall' | 'customer' | 'trash' | 'sunbed';
  label?: string;
  alert?: boolean;
}

export interface UISnapshot {
  phase: GamePhase;
  area: AreaId;
  difficulty: DifficultyId;
  profile: CharacterProfile;
  day: number;
  targetDays: number;
  hour: number;
  minute: number;
  timeOfDay: TimeOfDay;
  isStorm: boolean;
  cash: number;
  reputation: number;
  satisfaction: number;
  energy: number;
  hunger: number;
  thirst: number;
  carryingProduct: ProductType | null;
  waterUnitPrice: number;
  totalStock: number;
  totalStockCap: number;
  warehouseStock: Record<ProductType, number>;
  warehouseCap: number;
  waveReady: boolean;
  dailyRevenue: number;
  dailyTips: number;
  dailyOrderBonus: number;
  dailyItemsSold: number;
  dailyStockExpense: number;
  activeCustomers: number;
  dirtySunbeds: number;
  emptyStalls: number;
  stalls: StallEntity[];
  sunbeds: SunbedSlot[];
  orders: BeachOrder[];
  upgrades: UpgradesState;
  prompt: InteractPrompt | null;
  notification: string | null;
  daySummary: DaySummary | null;
  fadeAlpha: number;
  minimap: MinimapEntity[];
  wholesaleRateMult: number;
  canDrinkWater: boolean;
}
