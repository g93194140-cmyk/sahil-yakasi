import { CoastalAudioEngine } from './audio';
import {
  BEACH_BUILDINGS,
  BEACH_H,
  BEACH_LANTERNS,
  BEACH_W,
  DAY_END_HOUR,
  DAY_START_HOUR,
  DEFAULT_PROFILE,
  DIFFICULTY_PRESETS,
  GAME_MINUTES_PER_REAL_SEC,
  INITIAL_WAREHOUSE_STOCK,
  MAX_CUSTOMERS,
  PALM_POSITIONS,
  PINE_POSITIONS,
  PRODUCT_META,
  ROOM_H,
  ROOM_W,
  SEA_ROW_START,
  SHORE_ROW_START,
  SHOWER_TILE,
  SUNBED_BASE_FEE,
  SUNBED_LAYOUT,
  TILE_SIZE,
  TOTAL_STOCK_CAP,
  UPGRADE_CATALOG,
  WAREHOUSE_CAP_PER_PRODUCT,
} from './constants';
import { createSpriteAtlas, drawPlayerCharacter, SpriteAtlas } from './sprites';
import {
  AreaId,
  BeachOrder,
  CharacterProfile,
  CustomerNpc,
  DaySummary,
  DifficultyId,
  GamePhase,
  GameSettings,
  InteractPrompt,
  MinimapEntity,
  Player,
  ProductType,
  SaveWorldData,
  StallEntity,
  SunbedSlot,
  TimeOfDay,
  UISnapshot,
  UpgradesState,
} from './types';
import { CoastalVFX } from './vfx';

export interface EngineCallbacks {
  onSnapshot: (snap: UISnapshot) => void;
  onOpenTezgah: (tab: 'stalls' | 'prices' | 'wholesaler' | 'orders' | 'upgrades') => void;
  onSaveWorld: (data: SaveWorldData) => void;
}

const PRODUCT_KEYS: ProductType[] = ['water', 'lemonade', 'icecream', 'toast'];

export class BeachGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: SpriteAtlas;
  private vfx: CoastalVFX;
  private audio: CoastalAudioEngine;
  private callbacks: EngineCallbacks;
  private resizeObserver: ResizeObserver | null = null;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private uiEmitTimer = 0;
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private modalOpen = false;

  // Input
  private keys = new Set<string>();
  private keyDownBound: (e: KeyboardEvent) => void;
  private keyUpBound: (e: KeyboardEvent) => void;
  private contextMenuBound: (e: Event) => void;

  // Core state
  private phase: GamePhase = 'menu';
  private area: AreaId = 'beach';
  private difficulty: DifficultyId = 'busy';
  private titleDifficulty: DifficultyId = 'busy';
  private profile: CharacterProfile = { ...DEFAULT_PROFILE };
  private settings: GameSettings;

  // Fade transitions
  private fadeAlpha = 0;
  private fadeState: 'none' | 'out' | 'in' = 'none';
  private pendingArea: AreaId | null = null;
  private pendingSpawnX = 0;
  private pendingSpawnY = 0;
  private lastBeachX = 11.5 * TILE_SIZE;
  private lastBeachY = 7.4 * TILE_SIZE;

  // Camera
  private camX = BEACH_W * 0.5;
  private camY = BEACH_H * 0.5;

  // Day/Time/Weather
  private day = 1;
  private gameMinutes = DAY_START_HOUR * 60;
  private isStorm = false;
  private stormOccurredToday = false;
  private stormStart = -1;
  private stormEnd = -1;

  // Economy & Stats
  private cash = 1250;
  private reputation = 3.2;
  private satisfaction = 86;
  private totalRevenue = 0;
  private totalServed = 0;
  private bestCash = 1250;
  private dailyRevenue = 0;
  private dailyTips = 0;
  private dailyOrderBonus = 0;
  private dailyItemsSold = 0;
  private dailySunbedsRented = 0;
  private dailyOrdersDone = 0;
  private dailyStockExpense = 0;
  private wholesaleRateMult = 1.0;
  private daySummary: DaySummary | null = null;
  private notification: string | null = null;
  private notificationTimer = 0;

  // Entities & Pools
  private player: Player;
  private warehouseStock: Record<ProductType, number> = { ...INITIAL_WAREHOUSE_STOCK };
  private stalls: StallEntity[] = [];
  private sunbeds: SunbedSlot[] = [];
  private orders: BeachOrder[] = [];
  private upgrades: UpgradesState = {
    autoRestock: false,
    autoClean: false,
    fastService: false,
    lanternDecor: false,
  };
  private customers: CustomerNpc[] = [];
  private minimapBuf: MinimapEntity[] = [];

  private customerSpawnTimer = 1.6;
  private autoCleanTimer = 0;
  private nextCustId = 1;

  // Interaction
  private currentPrompt: InteractPrompt | null = null;
  private nearbyTarget:
    | { kind: 'door'; to: AreaId; x: number; y: number }
    | { kind: 'storageShelf'; type: ProductType }
    | { kind: 'storageCounter' }
    | { kind: 'homeDesk' }
    | { kind: 'bed' }
    | { kind: 'homeFood' }
    | { kind: 'homeLedger' }
    | { kind: 'shower' }
    | { kind: 'stall'; stallId: number }
    | { kind: 'sunbed'; sunbedId: number }
    | null = null;

  private buoys = [
    { x: 9 * TILE_SIZE, y: 20.5 * TILE_SIZE, phase: 0 },
    { x: 15 * TILE_SIZE, y: 20.5 * TILE_SIZE, phase: 1.4 },
    { x: 22 * TILE_SIZE, y: 20.5 * TILE_SIZE, phase: 2.8 },
    { x: 29 * TILE_SIZE, y: 20.5 * TILE_SIZE, phase: 4.1 },
  ];

  constructor(canvas: HTMLCanvasElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D canvas context başlatılamadı.');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.settings = { ...settings };
    this.callbacks = callbacks;

    this.atlas = createSpriteAtlas();
    this.vfx = new CoastalVFX();
    this.vfx.setOptions(settings.screenShake, settings.lightingEffects);
    this.audio = new CoastalAudioEngine();
    this.audio.applySettings(settings);

    this.player = this.createPlayer();
    this.initPools();
    this.resetWorld('busy', { ...DEFAULT_PROFILE });

    this.keyDownBound = (e) => this.handleKeyDown(e);
    this.keyUpBound = (e) => this.handleKeyUp(e);
    this.contextMenuBound = (e) => e.preventDefault();

    window.addEventListener('keydown', this.keyDownBound);
    window.addEventListener('keyup', this.keyUpBound);
    this.canvas.addEventListener('contextmenu', this.contextMenuBound);

    this.attachResizeObserver();
    this.handleResize();
    this.startLoop();
  }

  private createPlayer(): Player {
    return {
      x: 11.5 * TILE_SIZE,
      y: 7.4 * TILE_SIZE,
      dir: 'down',
      animTime: 0,
      isMoving: false,
      actionTimer: 0,
      carryingProduct: null,
      energy: 100,
      maxEnergy: 100,
      hunger: 88,
      thirst: 92,
      waveCooldown: 0,
    };
  }

  private initPools() {
    this.customers = [];
    for (let i = 0; i < MAX_CUSTOMERS; i++) {
      this.customers.push({
        active: false,
        id: 0,
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        speed: 44,
        dir: 'down',
        animTime: 0,
        state: 'inactive',
        stateTimer: 0,
        patience: 100,
        maxPatience: 100,
        wantProduct: null,
        wantSunbed: false,
        sunbedId: -1,
        stallId: -1,
        variant: i % 12,
        hasBought: false,
        hasSwum: false,
        mood: 80,
        swimOffset: i * 0.5,
      });
    }
  }

  private attachResizeObserver() {
    const parent = this.canvas.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(parent);
  }

  private handleResize() {
    const parent = this.canvas.parentElement;
    this.viewW = Math.max(320, parent ? parent.clientWidth : window.innerWidth);
    this.viewH = Math.max(240, parent ? parent.clientHeight : window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = !this.settings.pixelSharpness;
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) this.keys.clear();
  }

  public updateSettings(settings: GameSettings) {
    this.settings = { ...settings };
    this.audio.applySettings(settings);
    this.vfx.setOptions(settings.screenShake, settings.lightingEffects);
    this.ctx.imageSmoothingEnabled = !settings.pixelSharpness;
  }

  public playUiClick() {
    this.audio.unlock();
    this.audio.playUiClick();
  }

  public playMenuOpen() {
    this.audio.unlock();
    this.audio.playMenuOpen();
  }

  public playMenuClose() {
    this.audio.unlock();
    this.audio.playMenuClose();
  }

  public playMuteFeedback(isNowMuted: boolean) {
    this.audio.playMuteFeedback(isNowMuted);
  }

  public setTitleDifficulty(diff: DifficultyId) {
    this.titleDifficulty = diff;
  }

  public startNewGame(playerName: string, diff: DifficultyId = 'busy') {
    this.audio.unlock();
    this.audio.playBuild();
    const profile: CharacterProfile = {
      name: playerName.trim() || 'Deniz',
      gender: 'boy',
      hatColor: 'turquoise',
      outfitColor: 'coral',
    };
    this.resetWorld(diff, profile);
    this.phase = 'playing';
    this.notification = null;
    this.notificationTimer = 0;
    this.saveCurrentWorld();
    this.emitSnapshot();
  }

  public continueSavedWorld(save: SaveWorldData) {
    this.audio.unlock();
    this.audio.playPickup();
    // Force male sprite per spec while preserving saved name, colors & progress
    const profile: CharacterProfile = {
      name: save.profile?.name || 'Deniz',
      gender: 'boy',
      hatColor: save.profile?.hatColor || 'turquoise',
      outfitColor: save.profile?.outfitColor || 'coral',
    };
    this.resetWorld(save.difficulty || 'busy', profile);
    this.day = save.day || 1;
    this.cash = typeof save.cash === 'number' ? save.cash : 1250;
    this.reputation = save.reputation ?? 3.2;
    this.satisfaction = save.satisfaction ?? 86;
    this.totalRevenue = save.totalRevenue ?? 0;
    this.totalServed = save.totalServed ?? 0;
    this.bestCash = save.bestCash ?? this.cash;
    this.player.energy = save.energy ?? 100;
    this.player.hunger = save.hunger ?? 88;
    this.player.thirst = save.thirst ?? 92;
    if (save.warehouseStock) {
      this.warehouseStock = { ...INITIAL_WAREHOUSE_STOCK, ...save.warehouseStock };
    }
    if (save.upgrades) {
      this.upgrades = { ...this.upgrades, ...save.upgrades };
    }
    if (Array.isArray(save.stalls)) {
      save.stalls.forEach((sv) => {
        const target = this.stalls.find((s) => s.id === sv.id);
        if (target) {
          target.built = sv.built;
          target.level = sv.level;
          target.maxStock = 12 + (sv.level - 1) * 6;
          target.stock = sv.stock;
          target.unitPrice = sv.unitPrice;
        }
      });
    }
    if (Array.isArray(save.unlockedSunbedIds)) {
      this.sunbeds.forEach((sb) => {
        sb.unlocked = save.unlockedSunbedIds.includes(sb.id);
      });
    }
    this.phase = 'playing';
    this.notification = null;
    this.notificationTimer = 0;
    this.emitSnapshot();
  }

  public resumeGame() {
    this.audio.unlock();
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.emitSnapshot();
    }
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.keys.clear();
      this.emitSnapshot();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.emitSnapshot();
    }
  }

  public returnToMenu() {
    this.phase = 'menu';
    this.area = 'beach';
    this.fadeAlpha = 0;
    this.fadeState = 'none';
    this.keys.clear();
    this.emitSnapshot();
  }

  public startNextDay() {
    this.audio.unlock();
    this.audio.playLevelUp();
    this.day += 1;
    this.prepareDay();
    this.phase = 'playing';
    this.area = 'beach';
    this.player.x = 11.5 * TILE_SIZE;
    this.player.y = 7.4 * TILE_SIZE;
    this.player.energy = this.player.maxEnergy;
    this.player.hunger = Math.min(100, this.player.hunger + 35);
    this.player.thirst = Math.min(100, this.player.thirst + 35);
    this.player.carryingProduct = null;
    this.saveCurrentWorld();
    this.showNotification(`${this.day}. Gün başladı! Yeni plaj siparişleri hazır.`);
    this.emitSnapshot();
  }

  public saveCurrentWorld() {
    this.bestCash = Math.max(this.bestCash, Math.round(this.cash));
    const data: SaveWorldData = {
      version: 1,
      savedAt: new Date().toISOString(),
      profile: { ...this.profile },
      difficulty: this.difficulty,
      day: this.day,
      cash: Math.round(this.cash),
      reputation: Number(this.reputation.toFixed(2)),
      satisfaction: Math.round(this.satisfaction),
      totalRevenue: Math.round(this.totalRevenue),
      totalServed: this.totalServed,
      bestCash: this.bestCash,
      energy: Math.round(this.player.energy),
      hunger: Math.round(this.player.hunger),
      thirst: Math.round(this.player.thirst),
      warehouseStock: { ...this.warehouseStock },
      stalls: this.stalls.map((s) => ({
        id: s.id,
        built: s.built,
        level: s.level,
        stock: s.stock,
        unitPrice: s.unitPrice,
      })),
      unlockedSunbedIds: this.sunbeds.filter((sb) => sb.unlocked).map((sb) => sb.id),
      upgrades: { ...this.upgrades },
    };
    this.callbacks.onSaveWorld(data);
  }

  private resetWorld(diff: DifficultyId, profile: CharacterProfile) {
    this.difficulty = diff;
    this.profile = { ...profile, gender: 'boy' };
    const preset = DIFFICULTY_PRESETS[diff];
    this.day = 1;
    this.cash = preset.startingCash;
    this.bestCash = preset.startingCash;
    this.reputation = 3.2;
    this.satisfaction = 86;
    this.totalRevenue = 0;
    this.totalServed = 0;
    this.area = 'beach';
    this.fadeAlpha = 0;
    this.fadeState = 'none';
    this.pendingArea = null;
    this.daySummary = null;
    this.warehouseStock = { ...INITIAL_WAREHOUSE_STOCK };
    this.upgrades = {
      autoRestock: false,
      autoClean: false,
      fastService: false,
      lanternDecor: false,
    };

    this.stalls = PRODUCT_KEYS.map((key, idx) => {
      const m = PRODUCT_META[key];
      return {
        id: idx,
        type: key,
        col: m.stallCol,
        row: m.stallRow,
        x: (m.stallCol + 1.25) * TILE_SIZE,
        y: (m.stallRow + 1.0) * TILE_SIZE,
        built: m.starterBuilt,
        level: 1,
        stock: m.starterBuilt ? 10 : 0,
        maxStock: 15,
        unitPrice: m.basePrice,
        basePrice: m.basePrice,
        wholesalePrice: m.wholesalePrice,
        queueIds: [],
        serviceProgress: 0,
        servingCustomerIdx: -1,
        autoTimer: 0,
        totalSales: 0,
        buildCost: m.buildCost,
        name: m.name,
        shortName: m.shortName,
        color: m.color,
      };
    });

    this.sunbeds = SUNBED_LAYOUT.map((sb, idx) => ({
      id: idx,
      col: sb.col,
      row: sb.row,
      x: (sb.col + 0.7) * TILE_SIZE,
      y: (sb.row + 0.5) * TILE_SIZE,
      unlocked: sb.unlocked,
      unlockCost: sb.cost,
      occupiedBy: -1,
      needsCleanup: false,
      hasTrash: false,
      feeDue: 0,
      umbrellaColorIdx: sb.colorIdx,
      swayPhase: idx * 0.7,
    }));

    this.player = this.createPlayer();
    this.prepareDay();
  }

  private prepareDay() {
    this.gameMinutes = DAY_START_HOUR * 60;
    this.dailyRevenue = 0;
    this.dailyTips = 0;
    this.dailyOrderBonus = 0;
    this.dailyItemsSold = 0;
    this.dailySunbedsRented = 0;
    this.dailyOrdersDone = 0;
    this.dailyStockExpense = 0;
    this.daySummary = null;
    this.isStorm = false;
    this.stormOccurredToday = false;
    this.wholesaleRateMult = Number((0.9 + Math.random() * 0.25).toFixed(2));

    const preset = DIFFICULTY_PRESETS[this.difficulty];
    if (Math.random() < preset.stormChance) {
      this.stormStart = (13 + Math.floor(Math.random() * 5)) * 60;
      this.stormEnd = this.stormStart + 130;
    } else {
      this.stormStart = -1;
      this.stormEnd = -1;
    }

    const p1: ProductType = this.day === 1 ? 'water' : PRODUCT_KEYS[Math.floor(Math.random() * 2)];
    const p2: ProductType = this.day === 1 ? 'water' : PRODUCT_KEYS[Math.floor(Math.random() * PRODUCT_KEYS.length)];
    this.orders = [
      {
        id: `ord1-${this.day}`,
        npcName: 'Ayşe Teyze',
        npcTitle: 'Sahil Müdavimi',
        product: p1,
        qty: 4,
        rewardCash: Math.round(PRODUCT_META[p1].basePrice * 5.0 + 75),
        rewardRep: 0.25,
        completed: false,
        dialogue: `Şezlongdaki misafirlerim için 4 adet ${PRODUCT_META[p1].shortName} hazırlar mısın?`,
      },
      {
        id: `ord2-${this.day}`,
        npcName: 'Kaptan Mert',
        npcTitle: 'İskele Teknesi',
        product: p2,
        qty: 5,
        rewardCash: Math.round(PRODUCT_META[p2].basePrice * 5.3 + 90),
        rewardRep: 0.3,
        completed: false,
        dialogue: `Tekneye çıkmadan önce 5 adet ${PRODUCT_META[p2].shortName} lazım. Bol bahşiş veririm.`,
      },
    ];

    for (let i = 0; i < this.customers.length; i++) {
      this.customers[i].active = false;
      this.customers[i].state = 'inactive';
    }
    this.sunbeds.forEach((sb) => (sb.occupiedBy = -1));
    this.stalls.forEach((s) => {
      s.queueIds.length = 0;
      s.servingCustomerIdx = -1;
      s.serviceProgress = 0;
    });
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.audio.unlock();
    if (code === 'Escape' || code === 'KeyP') {
      if (code === 'Escape' && this.modalOpen) return;
      if (this.phase === 'playing' || this.phase === 'paused') this.togglePause();
      return;
    }
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.keys.add(code);
    if (code === 'KeyE' || code === 'Space') this.performInteract();
    else if (code === 'KeyF') this.performCleaningWave();
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  // Public UI actions
  public triggerInteract() {
    this.audio.unlock();
    if (this.phase === 'playing') this.performInteract();
  }

  public triggerCleaningWave() {
    this.audio.unlock();
    if (this.phase === 'playing') this.performCleaningWave();
  }

  public drinkWaterFromHud() {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (this.player.thirst >= 96) {
      this.showNotification('Susuzluğun yok, hazırsın!');
      return;
    }
    if (this.warehouseStock.water > 0) {
      this.warehouseStock.water -= 1;
      this.player.thirst = Math.min(100, this.player.thirst + 42);
      this.player.energy = Math.min(100, this.player.energy + 12);
      this.audio.playWaterFill();
      this.vfx.spawnPopup(this.player.x, this.player.y - 28, '+42 SU · FERAH!', '#48b2e8', 1.1);
    } else if (this.area === 'home' || this.area === 'storage') {
      this.player.thirst = Math.min(100, this.player.thirst + 32);
      this.audio.playWaterFill();
      this.vfx.spawnPopup(this.player.x, this.player.y - 28, '+32 SU', '#48b2e8');
    } else {
      this.audio.playError();
      this.showNotification('Depoda su kalmadı! Depo Odası\'ndan stok al.');
    }
    this.emitSnapshot();
  }

  public buyWholesaleStock(type: ProductType, qty: number) {
    const meta = PRODUCT_META[type];
    const unitCost = Math.round(meta.wholesalePrice * this.wholesaleRateMult);
    const room = WAREHOUSE_CAP_PER_PRODUCT - this.warehouseStock[type];
    const count = Math.min(qty, room);
    if (count <= 0) {
      this.audio.playError();
      this.showNotification('Bu ürün için depo rafı dolu!');
      return;
    }
    const cost = count * unitCost;
    if (this.cash < cost) {
      this.audio.playError();
      this.showNotification('Yeterli kasa bakiyesi yok!');
      return;
    }
    this.cash -= cost;
    this.dailyStockExpense += cost;
    this.warehouseStock[type] += count;
    this.audio.playWaterFill();
    this.vfx.spawnPopup(this.player.x, this.player.y - 28, `+${count} ${meta.shortName}`, meta.color, 1.1);
    this.showNotification(`${count} adet ${meta.shortName} depoya alındı (-${cost}₺).`);
    this.emitSnapshot();
  }

  public refillStall(stallId: number) {
    const s = this.stalls[stallId];
    if (!s || !s.built) return;
    const avail = this.warehouseStock[s.type];
    if (avail <= 0) {
      this.audio.playError();
      this.showNotification('Depoda ürün yok! Önce Depo Odası\'ndan stok al.');
      return;
    }
    const needed = s.maxStock - s.stock;
    if (needed <= 0) {
      this.showNotification('Tezgâh zaten dolu.');
      return;
    }
    const move = Math.min(needed, avail, 8);
    this.warehouseStock[s.type] -= move;
    s.stock += move;
    this.audio.playWaterFill();
    this.vfx.spawnBurst(s.x, s.y, s.color, 10, 55, 'spark');
    this.vfx.spawnPopup(s.x, s.y - 24, `+${move} STOK`, '#95d5b2');
    this.emitSnapshot();
  }

  public setStallUnitPrice(stallId: number, price: number) {
    const s = this.stalls[stallId];
    if (!s) return;
    const meta = PRODUCT_META[s.type];
    s.unitPrice = Math.max(meta.minPrice, Math.min(meta.maxPrice, Math.round(price)));
    this.emitSnapshot();
  }

  public buildOrUpgradeStall(stallId: number) {
    const s = this.stalls[stallId];
    if (!s) return;
    if (!s.built) {
      if (this.cash < s.buildCost) {
        this.audio.playError();
        this.showNotification('Yetersiz bakiye!');
        return;
      }
      this.cash -= s.buildCost;
      s.built = true;
      s.stock = Math.min(8, this.warehouseStock[s.type] + 6);
      this.audio.playBuild();
      this.vfx.spawnBurst(s.x, s.y, '#f2c94c', 14, 75, 'spark');
      this.vfx.spawnPopup(s.x, s.y - 26, 'KURULDU!', '#95d5b2', 1.15);
      this.showNotification(`${s.name} plajda açıldı!`);
    } else if (s.level < 3) {
      const cost = 380 * s.level;
      if (this.cash < cost) {
        this.audio.playError();
        this.showNotification('Yükseltme için bakiye yetersiz.');
        return;
      }
      this.cash -= cost;
      s.level += 1;
      s.maxStock += 6;
      this.audio.playLevelUp();
      this.vfx.spawnPopup(s.x, s.y - 26, `Sv.${s.level}!`, '#ffe082');
      this.showNotification(`${s.name} Seviye ${s.level} oldu!`);
    }
    this.emitSnapshot();
  }

  public unlockSunbed(sunbedId: number) {
    const sb = this.sunbeds[sunbedId];
    if (!sb || sb.unlocked) return;
    if (this.cash < sb.unlockCost) {
      this.audio.playError();
      this.showNotification('Şezlong açmak için bakiye yetersiz.');
      return;
    }
    this.cash -= sb.unlockCost;
    sb.unlocked = true;
    this.audio.playBuild();
    this.vfx.spawnPopup(sb.x, sb.y - 22, 'AÇILDI!', '#78c9e0');
    this.emitSnapshot();
  }

  public deliverOrder(orderId: string) {
    const ord = this.orders.find((o) => o.id === orderId);
    if (!ord || ord.completed) return;
    const avail = this.warehouseStock[ord.product];
    if (avail < ord.qty) {
      this.audio.playError();
      this.showNotification(`Depoda ${ord.qty} adet ${PRODUCT_META[ord.product].shortName} gerekiyor.`);
      return;
    }
    this.warehouseStock[ord.product] -= ord.qty;
    ord.completed = true;
    this.cash += ord.rewardCash;
    this.dailyOrderBonus += ord.rewardCash;
    this.dailyRevenue += ord.rewardCash;
    this.totalRevenue += ord.rewardCash;
    this.dailyOrdersDone += 1;
    this.reputation = Math.min(5.0, this.reputation + ord.rewardRep);
    this.satisfaction = Math.min(100, this.satisfaction + 4);
    this.audio.playBuild();
    this.vfx.spawnBurst(this.player.x, this.player.y - 16, '#f2c94c', 16, 70, 'spark');
    this.vfx.spawnPopup(this.player.x, this.player.y - 32, `+${ord.rewardCash}₺ ★+${ord.rewardRep.toFixed(1)}`, '#ffe082', 1.15);
    this.showNotification(`${ord.npcName} siparişi teslim alındı!`);
    this.saveCurrentWorld();
    this.emitSnapshot();
  }

  public buyUpgrade(key: keyof UpgradesState) {
    if (this.upgrades[key]) return;
    const item = UPGRADE_CATALOG.find((u) => u.key === key);
    if (!item || this.cash < item.cost) {
      this.audio.playError();
      this.showNotification('Yetersiz bakiye!');
      return;
    }
    this.cash -= item.cost;
    this.upgrades[key] = true;
    this.audio.playBuild();
    this.showNotification(`${item.name} aktif edildi!`);
    this.emitSnapshot();
  }

  public travelToArea(area: AreaId) {
    if (this.phase !== 'playing' || this.fadeState !== 'none' || this.area === area) return;
    if (area === 'beach') {
      this.startTransition('beach', this.lastBeachX, this.lastBeachY);
    } else {
      this.startTransition(area, ROOM_W * 0.5, ROOM_H - 2.1 * TILE_SIZE);
    }
  }

  public endDayEarly() {
    if (this.phase === 'playing') this.finishDay();
  }

  private startTransition(to: AreaId, sx: number, sy: number) {
    if (this.area === 'beach') {
      this.lastBeachX = this.player.x;
      this.lastBeachY = this.player.y;
    }
    this.audio.playDoor();
    this.pendingArea = to;
    this.pendingSpawnX = sx;
    this.pendingSpawnY = sy;
    this.fadeState = 'out';
  }

  private showNotification(msg: string) {
    this.notification = msg;
    this.notificationTimer = 3.2;
  }

  private performInteract() {
    const t = this.nearbyTarget;
    if (!t) return;
    if (t.kind === 'door') {
      this.startTransition(t.to, t.x, t.y);
    } else if (t.kind === 'storageCounter') {
      this.audio.playPickup();
      this.callbacks.onOpenTezgah('wholesaler');
    } else if (t.kind === 'storageShelf') {
      if (this.player.carryingProduct === t.type) {
        this.warehouseStock[t.type] = Math.min(WAREHOUSE_CAP_PER_PRODUCT, this.warehouseStock[t.type] + 6);
        this.player.carryingProduct = null;
        this.audio.playPickup();
        this.vfx.spawnPopup(this.player.x, this.player.y - 28, 'RAFA KONDU', '#e9c46a');
      } else if (!this.player.carryingProduct) {
        if (this.warehouseStock[t.type] <= 0) {
          this.audio.playError();
          this.showNotification(`${PRODUCT_META[t.type].shortName} rafı boş! Tezgâhtan toptan sipariş ver.`);
        } else {
          const take = Math.min(6, this.warehouseStock[t.type]);
          this.warehouseStock[t.type] -= take;
          this.player.carryingProduct = t.type;
          this.audio.playWaterFill();
          this.vfx.spawnPopup(this.player.x, this.player.y - 28, `${PRODUCT_META[t.type].shortName} ALINDI`, PRODUCT_META[t.type].color);
        }
      } else {
        this.audio.playError();
        this.showNotification('Elinde zaten ürün var! Önce plajdaki tezgâha götür.');
      }
    } else if (t.kind === 'homeDesk') {
      this.audio.playPickup();
      this.callbacks.onOpenTezgah('stalls');
    } else if (t.kind === 'bed') {
      if (this.gameMinutes >= 18 * 60) {
        this.finishDay();
      } else {
        this.player.energy = this.player.maxEnergy;
        this.audio.playClean();
        this.vfx.spawnPopup(this.player.x, this.player.y - 30, 'DİNLENDİN %100', '#95d5b2');
        this.showNotification('Kısa bir mola ile enerjin tamamen yenilendi.');
      }
    } else if (t.kind === 'homeFood') {
      this.player.hunger = 100;
      this.player.thirst = 100;
      this.player.energy = Math.min(100, this.player.energy + 20);
      this.audio.playWaterFill();
      this.vfx.spawnPopup(this.player.x, this.player.y - 30, 'DOYDUN & SERİNLEDİN', '#7ae5b0');
    } else if (t.kind === 'homeLedger') {
      this.saveCurrentWorld();
      this.audio.playCash();
      this.vfx.spawnPopup(this.player.x, this.player.y - 28, 'KAYDEDİLDİ!', '#f2c94c');
      this.showNotification('Dünyan tarayıcıya kaydedildi.');
    } else if (t.kind === 'shower') {
      this.player.thirst = Math.min(100, this.player.thirst + 22);
      this.player.energy = Math.min(100, this.player.energy + 18);
      this.audio.playClean();
      this.vfx.spawnBurst(this.player.x, this.player.y - 10, '#78c9e0', 12, 55, 'pixel', 120);
    } else if (t.kind === 'stall') {
      const s = this.stalls[t.stallId];
      if (!s) return;
      if (!s.built) {
        this.buildOrUpgradeStall(s.id);
      } else if (this.player.carryingProduct === s.type) {
        const added = Math.min(s.maxStock - s.stock, 6);
        s.stock += added;
        this.player.carryingProduct = null;
        this.audio.playWaterFill();
        this.vfx.spawnBurst(s.x, s.y, s.color, 12, 60, 'spark');
        this.vfx.spawnPopup(s.x, s.y - 24, `+${added} DOLDURULDU`, '#95d5b2');
      } else if (s.stock <= 0) {
        this.refillStall(s.id);
      } else if (s.servingCustomerIdx !== -1 || s.queueIds.length > 0) {
        s.serviceProgress += 0.58;
        this.player.actionTimer = 0.22;
        this.audio.playPickup();
      } else {
        this.callbacks.onOpenTezgah('stalls');
      }
    } else if (t.kind === 'sunbed') {
      const sb = this.sunbeds[t.sunbedId];
      if (!sb) return;
      if (!sb.unlocked) this.unlockSunbed(sb.id);
      else this.collectAndCleanSunbed(sb);
    }
    this.emitSnapshot();
  }

  private collectAndCleanSunbed(sb: SunbedSlot) {
    let earned = 0;
    if (sb.feeDue > 0) {
      earned = sb.feeDue;
      this.cash += earned;
      this.dailyRevenue += earned;
      this.totalRevenue += earned;
      this.dailySunbedsRented += 1;
      sb.feeDue = 0;
      this.audio.playCash();
    } else {
      this.audio.playClean();
    }
    sb.needsCleanup = false;
    sb.hasTrash = false;
    this.satisfaction = Math.min(100, this.satisfaction + 1.2);
    this.player.actionTimer = 0.25;
    this.vfx.spawnBurst(sb.x, sb.y, '#5ce1e6', 10, 50, 'pixel', 70);
    this.vfx.spawnPopup(sb.x, sb.y - 22, earned > 0 ? `+${earned}₺` : 'TEMİZ!', '#ffe082');
  }

  private performCleaningWave() {
    if (this.player.waveCooldown > 0 || this.area !== 'beach') return;
    this.player.waveCooldown = 6.0;
    this.player.actionTimer = 0.35;
    this.vfx.spawnWaveRing(this.player.x, this.player.y);
    this.vfx.triggerShake(3, 0.16);
    this.audio.playClean();
    let count = 0;
    const r = 195;
    this.sunbeds.forEach((sb) => {
      if (sb.unlocked && Math.hypot(sb.x - this.player.x, sb.y - this.player.y) <= r) {
        if (sb.needsCleanup || sb.hasTrash || sb.feeDue > 0) {
          this.collectAndCleanSunbed(sb);
          count++;
        }
      }
    });
    this.stalls.forEach((s) => {
      if (s.built && s.stock > 0 && s.queueIds.length > 0 && Math.hypot(s.x - this.player.x, s.y - this.player.y) <= r) {
        s.serviceProgress += 0.9;
        count++;
      }
    });
    this.vfx.spawnPopup(this.player.x, this.player.y - 32, count > 0 ? `SERVİS (${count})` : 'DALGA!', '#5ce1e6');
    this.emitSnapshot();
  }

  private startLoop() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.05);
      this.lastTime = now;
      this.elapsed += dt;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    if (this.fadeState === 'out') {
      this.fadeAlpha = Math.min(1, this.fadeAlpha + dt * 4.5);
      if (this.fadeAlpha >= 1 && this.pendingArea) {
        this.area = this.pendingArea;
        this.player.x = this.pendingSpawnX;
        this.player.y = this.pendingSpawnY;
        this.pendingArea = null;
        this.fadeState = 'in';
        this.emitSnapshot();
      }
    } else if (this.fadeState === 'in') {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 4.2);
      if (this.fadeAlpha <= 0) this.fadeState = 'none';
    }

    if (this.notificationTimer > 0) {
      this.notificationTimer -= dt;
      if (this.notificationTimer <= 0) this.notification = null;
    }

    if (this.phase === 'menu') {
      const stormyPreview = this.titleDifficulty === 'stormy';
      this.vfx.update(dt, stormyPreview, this.viewW, this.viewH);
      this.audio.updateAmbient(dt, true, stormyPreview, false);
      return;
    }

    if (this.phase !== 'playing') {
      this.vfx.update(dt * 0.2, this.isStorm, this.viewW, this.viewH);
      return;
    }

    this.gameMinutes += dt * GAME_MINUTES_PER_REAL_SEC;
    if (this.stormStart > 0 && this.gameMinutes >= this.stormStart && this.gameMinutes <= this.stormEnd) {
      if (!this.isStorm) {
        this.isStorm = true;
        this.stormOccurredToday = true;
        this.showNotification('Yaz fırtınası başladı! Fenerler yanıyor, müşteriler sığınıyor.');
      }
    } else if (this.isStorm) {
      this.isStorm = false;
      this.showNotification('Fırtına dindi, güneş açtı!');
    }

    if (this.gameMinutes >= DAY_END_HOUR * 60) {
      this.finishDay();
      return;
    }

    this.updatePlayer(dt);
    this.updateInteractionPrompt();
    this.updateStalls(dt);
    this.updateAutoClean(dt);
    this.updateCustomers(dt);
    this.vfx.update(dt, this.isStorm, this.viewW, this.viewH);
    this.audio.updateAmbient(dt, this.area === 'beach', this.isStorm, this.getTimeOfDay() === 'night');
    this.updateCamera(dt);

    this.uiEmitTimer += dt;
    if (this.uiEmitTimer >= 0.12) {
      this.uiEmitTimer = 0;
      this.emitSnapshot();
    }
  }

  private updatePlayer(dt: number) {
    let ix = 0;
    let iy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    if (this.player.actionTimer > 0) this.player.actionTimer -= dt;
    if (this.player.waveCooldown > 0) this.player.waveCooldown = Math.max(0, this.player.waveCooldown - dt);

    this.player.hunger = Math.max(0, this.player.hunger - dt * 0.22);
    this.player.thirst = Math.max(0, this.player.thirst - dt * 0.34);

    const len = Math.hypot(ix, iy);
    this.player.isMoving = len > 0;
    if (len > 0) {
      ix /= len;
      iy /= len;
      this.player.dir = Math.abs(ix) > Math.abs(iy) ? (ix < 0 ? 'left' : 'right') : iy < 0 ? 'up' : 'down';
      this.player.animTime += dt;
      this.player.energy = Math.max(0, this.player.energy - dt * 0.28);
      this.audio.playStep();
    } else {
      this.player.animTime += dt * 0.3;
    }

    const tired = this.player.energy < 15 || this.player.thirst < 12 ? 0.72 : 1.0;
    const spd = 166 * tired * (this.player.carryingProduct ? 0.9 : 1.0);
    const nx = this.player.x + ix * spd * dt;
    const ny = this.player.y + iy * spd * dt;
    if (!this.isBlocked(nx, this.player.y)) this.player.x = nx;
    if (!this.isBlocked(this.player.x, ny)) this.player.y = ny;
  }

  private isBlocked(x: number, y: number): boolean {
    if (this.area === 'beach') {
      if (x < 24 || x > BEACH_W - 24 || y < 3.1 * TILE_SIZE || y > (SHORE_ROW_START + 1.3) * TILE_SIZE) return true;
      for (let i = 0; i < BEACH_BUILDINGS.length; i++) {
        const b = BEACH_BUILDINGS[i];
        const x1 = b.col * TILE_SIZE - 4;
        const y1 = b.row * TILE_SIZE;
        const x2 = (b.col + b.w) * TILE_SIZE + 4;
        const y2 = (b.row + b.h) * TILE_SIZE - 6;
        if (x > x1 && x < x2 && y > y1 && y < y2) return true;
      }
      return false;
    }
    if (x < 1.35 * TILE_SIZE || x > ROOM_W - 1.35 * TILE_SIZE || y < 2.25 * TILE_SIZE || y > ROOM_H - 1.15 * TILE_SIZE) {
      return true;
    }
    if (this.area === 'storage' && x > 5.0 * TILE_SIZE && x < 11.0 * TILE_SIZE && y > 5.3 * TILE_SIZE && y < 7.0 * TILE_SIZE) return true;
    if (this.area === 'home' && x > 1.8 * TILE_SIZE && x < 4.5 * TILE_SIZE && y > 2.8 * TILE_SIZE && y < 6.0 * TILE_SIZE) return true;
    return false;
  }

  private updateInteractionPrompt() {
    const px = this.player.x;
    const py = this.player.y;
    let bestD = 58;
    let bestT: BeachGameEngine['nearbyTarget'] = null;
    let bestP: InteractPrompt | null = null;

    const consider = (tx: number, ty: number, maxD: number, t: BeachGameEngine['nearbyTarget'], p: InteractPrompt) => {
      const d = Math.hypot(tx - px, ty - py);
      if (d <= maxD && d < bestD) {
        bestD = d;
        bestT = t;
        bestP = p;
      }
    };

    if (this.area === 'beach') {
      BEACH_BUILDINGS.forEach((b) => {
        consider(
          (b.doorCol + 0.5) * TILE_SIZE,
          (b.row + b.h) * TILE_SIZE + 8,
          52,
          { kind: 'door', to: b.id, x: ROOM_W * 0.5, y: ROOM_H - 2.1 * TILE_SIZE },
          { label: `${b.name} — İçeri Gir`, sublabel: 'Kapı eşiği', keyHint: 'E', kind: 'door' }
        );
      });
      consider(
        (SHOWER_TILE.col + 0.5) * TILE_SIZE,
        (SHOWER_TILE.row + 0.6) * TILE_SIZE,
        44,
        { kind: 'shower' },
        { label: 'Ayak Duşu & Serinle', sublabel: '+22 Su · +18 Enerji', keyHint: 'E', kind: 'shower' }
      );
      this.stalls.forEach((s) => {
        if (!s.built) {
          consider(s.x, s.y + 18, 56, { kind: 'stall', stallId: s.id }, { label: `${s.name} Kur`, sublabel: `${s.buildCost}₺`, keyHint: 'E', kind: 'stall' });
        } else if (this.player.carryingProduct === s.type) {
          consider(s.x, s.y + 18, 56, { kind: 'stall', stallId: s.id }, { label: 'Ürünü Tezgâha Doldur', sublabel: `Stok ${s.stock}/${s.maxStock}`, keyHint: 'E', kind: 'stall' });
        } else if (s.stock <= 0) {
          consider(s.x, s.y + 18, 56, { kind: 'stall', stallId: s.id }, { label: 'Depodan Stok Aktar', sublabel: `${s.shortName} bitti!`, keyHint: 'E', kind: 'stall' });
        } else {
          consider(s.x, s.y + 18, 56, { kind: 'stall', stallId: s.id }, { label: s.queueIds.length > 0 ? 'Hızlı Servis Ver' : 'Tezgâhı Yönet', sublabel: `Fiyat ${s.unitPrice}₺ · Stok ${s.stock}/${s.maxStock}`, keyHint: 'E', kind: 'stall' });
        }
      });
      this.sunbeds.forEach((sb) => {
        if (!sb.unlocked) {
          consider(sb.x, sb.y, 46, { kind: 'sunbed', sunbedId: sb.id }, { label: 'Şezlong Aç', sublabel: `${sb.unlockCost}₺`, keyHint: 'E', kind: 'sunbed' });
        } else if (sb.needsCleanup || sb.hasTrash || sb.feeDue > 0) {
          consider(sb.x, sb.y, 50, { kind: 'sunbed', sunbedId: sb.id }, { label: sb.feeDue > 0 ? 'Ücret Al & Temizle' : 'Temizle', sublabel: sb.feeDue > 0 ? `+${sb.feeDue}₺` : undefined, keyHint: 'E', kind: 'sunbed' });
        }
      });
    } else {
      consider(
        ROOM_W * 0.5,
        ROOM_H - 1.4 * TILE_SIZE,
        56,
        { kind: 'door', to: 'beach', x: this.lastBeachX, y: this.lastBeachY },
        { label: 'Plaja Çık', keyHint: 'E', kind: 'door' }
      );
      if (this.area === 'storage') {
        consider(8 * TILE_SIZE, 6.8 * TILE_SIZE, 64, { kind: 'storageCounter' }, { label: 'Toptan Stok Siparişi', sublabel: 'Hasan Usta — Toplu alım', keyHint: 'E', kind: 'npc' });
        const shelves: Array<{ col: number; type: ProductType; label: string }> = [
          { col: 2.9, type: 'water', label: 'Su Bidonu' },
          { col: 6.2, type: 'lemonade', label: 'Limonata' },
          { col: 9.5, type: 'icecream', label: 'Dondurma' },
          { col: 12.8, type: 'toast', label: 'Tost/Simit' },
        ];
        shelves.forEach((sh) => {
          consider(
            sh.col * TILE_SIZE,
            3.5 * TILE_SIZE,
            56,
            { kind: 'storageShelf', type: sh.type },
            {
              label: this.player.carryingProduct === sh.type ? `${sh.label} Rafa Bırak` : `${sh.label} Al`,
              sublabel: `Depoda: ${this.warehouseStock[sh.type]}/${WAREHOUSE_CAP_PER_PRODUCT}`,
              keyHint: 'E',
              kind: 'storage',
            }
          );
        });
      } else if (this.area === 'home') {
        consider(4 * TILE_SIZE, 5.0 * TILE_SIZE, 62, { kind: 'bed' }, { label: this.gameMinutes >= 18 * 60 ? 'Uyu ve Günü Bitir' : 'Yatakta Dinlen', sublabel: 'Enerjiyi %100 yeniler', keyHint: 'E', kind: 'bed' });
        consider(10.8 * TILE_SIZE, 4.4 * TILE_SIZE, 64, { kind: 'homeDesk' }, { label: 'Kasa & Tezgâh Yönetimi', sublabel: 'Fiyatlar & siparişler', keyHint: 'E', kind: 'desk' });
        consider(12.2 * TILE_SIZE, 4.6 * TILE_SIZE, 64, { kind: 'homeFood' }, { label: 'Su İç & Atıştır', sublabel: 'Açlık ve susuzluk %100', keyHint: 'E', kind: 'food' });
        consider(12.2 * TILE_SIZE, 8.2 * TILE_SIZE, 62, { kind: 'homeLedger' }, { label: 'Kayıt Defteri', sublabel: 'İlerlemeyi kaydet', keyHint: 'E', kind: 'desk' });
      }
    }

    this.nearbyTarget = bestT;
    this.currentPrompt = bestP;
  }

  private updateStalls(dt: number) {
    for (let i = 0; i < this.stalls.length; i++) {
      const s = this.stalls[i];
      if (!s.built) continue;
      if (this.upgrades.autoRestock && s.stock <= 2 && this.warehouseStock[s.type] > 0) {
        s.autoTimer += dt;
        if (s.autoTimer >= 3.0) {
          s.autoTimer = 0;
          const take = Math.min(6, this.warehouseStock[s.type], s.maxStock - s.stock);
          this.warehouseStock[s.type] -= take;
          s.stock += take;
          this.vfx.spawnPopup(s.x, s.y - 24, `OTO +${take}`, '#95d5b2', 0.9);
        }
      }
      while (s.queueIds.length > 0) {
        const c = this.customers[s.queueIds[0]];
        if (!c || !c.active || c.state !== 'queued') s.queueIds.shift();
        else break;
      }
      if (s.queueIds.length === 0) {
        s.servingCustomerIdx = -1;
        s.serviceProgress = 0;
        continue;
      }
      const headIdx = s.queueIds[0];
      s.servingCustomerIdx = headIdx;
      const cust = this.customers[headIdx];
      if (s.stock <= 0) {
        s.serviceProgress = 0;
        continue;
      }
      const dur = PRODUCT_META[s.type].serviceTime / ((1 + (s.level - 1) * 0.25) * (this.upgrades.fastService ? 1.35 : 1));
      s.serviceProgress += dt / dur;
      if (s.serviceProgress >= 1) {
        s.serviceProgress = 0;
        s.queueIds.shift();
        s.servingCustomerIdx = -1;
        this.completeSale(s, cust);
      }
    }
  }

  private completeSale(s: StallEntity, c: CustomerNpc) {
    const ratio = s.unitPrice / s.basePrice;
    const angerChance = ratio > 1.35 ? 0.35 : ratio > 1.18 ? 0.14 : 0;
    if (Math.random() < angerChance) {
      this.satisfaction = Math.max(10, this.satisfaction - 2.2);
      this.reputation = Math.max(1, this.reputation - 0.05);
      this.vfx.spawnEmote(c.x, c.y - 24, 'anger');
      this.vfx.spawnPopup(s.x, s.y - 26, 'ÇOK PAHALI!', '#ef767a');
      c.state = 'leaving';
      c.targetX = -32;
      c.targetY = 7.4 * TILE_SIZE;
      return;
    }
    s.stock -= 1;
    s.totalSales += 1;
    const tipChance = ratio <= 1.05 ? (this.upgrades.lanternDecor ? 0.45 : 0.32) : 0.1;
    const tip = Math.random() < tipChance ? Math.round(s.unitPrice * 0.16) : 0;
    this.cash += s.unitPrice + tip;
    this.dailyRevenue += s.unitPrice + tip;
    this.dailyTips += tip;
    this.totalRevenue += s.unitPrice + tip;
    this.dailyItemsSold += 1;
    this.totalServed += 1;
    this.satisfaction = Math.min(100, this.satisfaction + (tip > 0 ? 1.2 : 0.5));
    this.reputation = Math.min(5.0, this.reputation + (tip > 0 ? 0.025 : 0.01));
    if (this.area === 'beach') this.audio.playCash();
    this.vfx.spawnBurst(s.x, s.y - 6, '#ffe082', 8, 50, 'spark');
    this.vfx.spawnPopup(s.x, s.y - 24, tip > 0 ? `+${s.unitPrice}₺ +${tip}` : `+${s.unitPrice}₺`, '#ffe082');
    c.hasBought = true;
    c.wantProduct = null;
    this.assignNextGoal(c);
  }

  private updateAutoClean(dt: number) {
    if (!this.upgrades.autoClean) return;
    this.autoCleanTimer += dt;
    if (this.autoCleanTimer < 5.5) return;
    this.autoCleanTimer = 0;
    const sb = this.sunbeds.find((x) => x.unlocked && (x.needsCleanup || x.hasTrash || x.feeDue > 0));
    if (sb) this.collectAndCleanSunbed(sb);
  }

  private spawnCustomer(): CustomerNpc | null {
    const slot = this.customers.find((c) => !c.active);
    if (!slot) return null;
    const preset = DIFFICULTY_PRESETS[this.difficulty];
    slot.active = true;
    slot.id = this.nextCustId++;
    slot.x = Math.random() < 0.5 ? -20 : BEACH_W + 20;
    slot.y = (7.2 + Math.random() * 2.0) * TILE_SIZE;
    slot.speed = 42 + Math.random() * 18;
    slot.dir = 'down';
    slot.animTime = 0;
    slot.variant = Math.floor(Math.random() * 12);
    slot.hasBought = false;
    slot.hasSwum = false;
    slot.sunbedId = -1;
    slot.stallId = -1;
    slot.mood = 80;
    slot.maxPatience = 34 * preset.patienceMult;
    slot.patience = slot.maxPatience;
    slot.wantSunbed = Math.random() < 0.55;
    const built = this.stalls.filter((s) => s.built);
    slot.wantProduct = built.length > 0 ? built[Math.floor(Math.random() * built.length)].type : null;
    this.assignNextGoal(slot);
    return slot;
  }

  private assignNextGoal(c: CustomerNpc) {
    if (this.isStorm) {
      c.state = 'sheltering';
      c.targetX = 5.5 * TILE_SIZE;
      c.targetY = 6.8 * TILE_SIZE;
      c.stateTimer = 4 + Math.random() * 3;
      return;
    }
    if (c.wantSunbed && c.sunbedId === -1) {
      const free = this.sunbeds.find((sb) => sb.unlocked && sb.occupiedBy === -1 && !sb.needsCleanup && sb.feeDue === 0);
      if (free) {
        free.occupiedBy = this.customers.indexOf(c);
        c.sunbedId = free.id;
        c.state = 'toSunbed';
        c.targetX = free.x;
        c.targetY = free.y + 4;
        return;
      }
      c.wantSunbed = false;
    }
    if (c.wantProduct && !c.hasBought) {
      const s = this.stalls.find((st) => st.built && st.type === c.wantProduct);
      if (s && s.queueIds.length < 6) {
        c.stallId = s.id;
        c.state = 'toStall';
        c.targetX = s.x;
        c.targetY = s.y + 28 + s.queueIds.length * 14;
        return;
      }
      c.wantProduct = null;
    }
    if (!c.hasSwum && Math.random() < 0.72) {
      c.state = 'toSea';
      c.targetX = (6 + Math.random() * 22) * TILE_SIZE;
      c.targetY = (SEA_ROW_START + 1.0 + Math.random() * 1.4) * TILE_SIZE;
      return;
    }
    c.state = 'leaving';
    c.targetX = Math.random() < 0.5 ? -32 : BEACH_W + 32;
    c.targetY = 7.4 * TILE_SIZE;
  }

  private updateCustomers(dt: number) {
    this.customerSpawnTimer -= dt;
    if (this.customerSpawnTimer <= 0) {
      const preset = DIFFICULTY_PRESETS[this.difficulty];
      this.customerSpawnTimer = Math.max(1.3, 2.7 / preset.spawnRateMult);
      const activeCount = this.customers.reduce((a, c) => a + (c.active ? 1 : 0), 0);
      if (activeCount < (this.isStorm ? 10 : 26)) this.spawnCustomer();
    }

    for (let i = 0; i < this.customers.length; i++) {
      const c = this.customers[i];
      if (!c.active) continue;
      if (c.state === 'sunbathing') {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          const sb = this.sunbeds[c.sunbedId];
          if (sb) {
            sb.occupiedBy = -1;
            sb.feeDue = SUNBED_BASE_FEE;
            sb.needsCleanup = true;
            sb.hasTrash = Math.random() < 0.65;
          }
          c.sunbedId = -1;
          c.wantSunbed = false;
          this.assignNextGoal(c);
        }
        continue;
      }
      if (c.state === 'swimming') {
        c.animTime += dt;
        c.stateTimer -= dt;
        c.x += Math.sin(this.elapsed + c.swimOffset) * 10 * dt;
        if (c.stateTimer <= 0) {
          c.hasSwum = true;
          this.assignNextGoal(c);
        }
        continue;
      }
      if (c.state === 'sheltering') {
        c.stateTimer -= dt;
        if (!this.isStorm || c.stateTimer <= 0) this.assignNextGoal(c);
        continue;
      }
      if (c.state === 'queued') {
        const s = this.stalls[c.stallId];
        const qIdx = s ? s.queueIds.indexOf(i) : -1;
        if (!s || qIdx === -1) {
          this.assignNextGoal(c);
          continue;
        }
        const qTargetX = s.x;
        const qTargetY = s.y + 28 + qIdx * 16;
        const qdx = qTargetX - c.x;
        const qdy = qTargetY - c.y;
        c.x += qdx * Math.min(1, dt * 6);
        c.y += qdy * Math.min(1, dt * 6);
        c.animTime += dt;
        // Face stall counter cleanly once settled in queue
        if (Math.hypot(qdx, qdy) > 3) {
          c.dir = Math.abs(qdx) > Math.abs(qdy) ? (qdx < 0 ? 'left' : 'right') : qdy < 0 ? 'up' : 'down';
        } else {
          c.dir = 'up';
        }
        c.patience -= dt * (s.stock <= 0 ? 2.4 : 0.9);
        if (c.patience <= 0) {
          s.queueIds.splice(qIdx, 1);
          this.satisfaction = Math.max(10, this.satisfaction - 3);
          this.vfx.spawnEmote(c.x, c.y - 24, 'anger');
          c.state = 'leaving';
          c.targetX = -32;
          c.targetY = 7.4 * TILE_SIZE;
        }
        continue;
      }
      const dx = c.targetX - c.x;
      const dy = c.targetY - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        c.x += (dx / dist) * c.speed * dt;
        c.y += (dy / dist) * c.speed * dt;
        c.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        c.animTime += dt;
      } else {
        if (c.state === 'toSunbed') {
          c.state = 'sunbathing';
          c.stateTimer = 8 + Math.random() * 6;
        } else if (c.state === 'toStall') {
          const s = this.stalls[c.stallId];
          if (s && s.built && s.queueIds.length < 6) {
            s.queueIds.push(i);
            c.state = 'queued';
          } else this.assignNextGoal(c);
        } else if (c.state === 'toSea') {
          c.state = 'swimming';
          c.stateTimer = 5 + Math.random() * 5;
        } else if (c.state === 'leaving') {
          c.active = false;
          c.state = 'inactive';
        }
      }
    }
  }

  private updateCamera(dt: number) {
    if (this.area === 'beach') {
      this.camX += (this.player.x - this.camX) * Math.min(1, dt * 7);
      this.camY += (this.player.y - this.camY) * Math.min(1, dt * 7);
    } else {
      this.camX = ROOM_W * 0.5;
      this.camY = ROOM_H * 0.5;
    }
  }

  private finishDay() {
    this.audio.playDayEnd();
    this.keys.clear();
    const preset = DIFFICULTY_PRESETS[this.difficulty];
    const rentExpense = preset.rentBase + this.stalls.filter((s) => s.built).length * 40;
    const utilityExpense = preset.utilityBase + this.sunbeds.filter((sb) => sb.unlocked).length * 12;
    const totalExp = rentExpense + utilityExpense + this.dailyStockExpense;
    this.cash -= rentExpense + utilityExpense;
    const net = this.dailyRevenue - totalExp;

    let stars = 1;
    if (this.satisfaction >= 60 && net >= 0) stars = 2;
    if (this.satisfaction >= 72 && net >= 180) stars = 3;
    if (this.satisfaction >= 82 && net >= 360) stars = 4;
    if (this.satisfaction >= 88 && net >= 550) stars = 5;

    const isBankrupt = this.cash < 0;
    const isSeasonComplete = !isBankrupt && this.day >= preset.targetDays;
    this.daySummary = {
      day: this.day,
      revenue: Math.round(this.dailyRevenue),
      tips: Math.round(this.dailyTips),
      orderBonus: Math.round(this.dailyOrderBonus),
      expenses: Math.round(totalExp),
      rentExpense,
      utilityExpense,
      stockExpense: Math.round(this.dailyStockExpense),
      netProfit: Math.round(net),
      itemsSold: this.dailyItemsSold,
      sunbedsRented: this.dailySunbedsRented,
      ordersDone: this.dailyOrdersDone,
      satisfaction: Math.round(this.satisfaction),
      reputation: Number(this.reputation.toFixed(1)),
      stars,
      endingCash: Math.round(this.cash),
      stormOccurred: this.stormOccurredToday,
      isBankrupt,
      isSeasonComplete,
    };
    this.phase = isBankrupt ? 'gameover' : 'dayReport';
    this.saveCurrentWorld();
    this.emitSnapshot();
  }

  private getTimeOfDay(): TimeOfDay {
    if (this.isStorm) return 'storm';
    const h = this.gameMinutes / 60;
    if (h < 10.5) return 'morning';
    if (h < 17) return 'noon';
    if (h < 19.6) return 'sunset';
    return 'night';
  }

  private emitSnapshot() {
    const hour = Math.floor(this.gameMinutes / 60);
    const minute = Math.floor(this.gameMinutes % 60);
    const totalStock =
      this.warehouseStock.water +
      this.warehouseStock.lemonade +
      this.warehouseStock.icecream +
      this.warehouseStock.toast;

    this.minimapBuf.length = 0;
    BEACH_BUILDINGS.forEach((b) => {
      this.minimapBuf.push({
        x: ((b.col + b.w * 0.5) * TILE_SIZE) / BEACH_W,
        y: ((b.row + b.h * 0.5) * TILE_SIZE) / BEACH_H,
        kind: 'building',
        label: b.shortName,
      });
    });
    this.stalls.forEach((s) => {
      if (s.built) {
        this.minimapBuf.push({ x: s.x / BEACH_W, y: s.y / BEACH_H, kind: 'stall', alert: s.stock <= 0 });
      }
    });
    let dirtyCount = 0;
    this.sunbeds.forEach((sb) => {
      if (!sb.unlocked) return;
      const dirty = sb.needsCleanup || sb.hasTrash || sb.feeDue > 0;
      if (dirty) dirtyCount++;
      this.minimapBuf.push({ x: sb.x / BEACH_W, y: sb.y / BEACH_H, kind: dirty ? 'trash' : 'sunbed', alert: dirty });
    });
    let activeCust = 0;
    this.customers.forEach((c) => {
      if (c.active) {
        activeCust++;
        this.minimapBuf.push({ x: c.x / BEACH_W, y: c.y / BEACH_H, kind: 'customer' });
      }
    });
    this.minimapBuf.push({
      x: (this.area === 'beach' ? this.player.x : this.lastBeachX) / BEACH_W,
      y: (this.area === 'beach' ? this.player.y : this.lastBeachY) / BEACH_H,
      kind: 'player',
    });

    this.callbacks.onSnapshot({
      phase: this.phase,
      area: this.area,
      difficulty: this.difficulty,
      profile: { ...this.profile },
      day: this.day,
      targetDays: DIFFICULTY_PRESETS[this.difficulty].targetDays,
      hour,
      minute,
      timeOfDay: this.getTimeOfDay(),
      isStorm: this.isStorm,
      cash: Math.round(this.cash),
      reputation: Number(this.reputation.toFixed(1)),
      satisfaction: Math.round(this.satisfaction),
      energy: Math.round(this.player.energy),
      hunger: Math.round(this.player.hunger),
      thirst: Math.round(this.player.thirst),
      carryingProduct: this.player.carryingProduct,
      waterUnitPrice: this.stalls[0]?.unitPrice ?? 22,
      totalStock,
      totalStockCap: TOTAL_STOCK_CAP,
      warehouseStock: { ...this.warehouseStock },
      warehouseCap: WAREHOUSE_CAP_PER_PRODUCT,
      waveReady: this.player.waveCooldown <= 0,
      dailyRevenue: Math.round(this.dailyRevenue),
      dailyTips: Math.round(this.dailyTips),
      dailyOrderBonus: Math.round(this.dailyOrderBonus),
      dailyItemsSold: this.dailyItemsSold,
      dailyStockExpense: Math.round(this.dailyStockExpense),
      activeCustomers: activeCust,
      dirtySunbeds: dirtyCount,
      emptyStalls: this.stalls.filter((s) => s.built && s.stock <= 0).length,
      stalls: this.stalls.map((s) => ({ ...s, queueIds: s.queueIds.slice() })),
      sunbeds: this.sunbeds.map((sb) => ({ ...sb })),
      orders: this.orders.map((o) => ({ ...o })),
      upgrades: { ...this.upgrades },
      prompt: this.currentPrompt,
      notification: this.notification,
      daySummary: this.daySummary,
      fadeAlpha: this.fadeAlpha,
      minimap: this.minimapBuf.slice(),
      wholesaleRateMult: this.wholesaleRateMult,
      canDrinkWater: this.warehouseStock.water > 0 || this.area === 'home' || this.area === 'storage',
    });
  }

  private render() {
    const ctx = this.ctx;

    // Original animated pixel sunset, drifting clouds, waves & beach silhouette on Title Screen
    if (this.phase === 'menu') {
      this.vfx.renderTitleBackdrop(ctx, this.viewW, this.viewH, this.elapsed, this.titleDifficulty);
      return;
    }

    ctx.fillStyle = '#0e2230';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const isOutdoor = this.area === 'beach';
    const zoom = isOutdoor
      ? Math.max(1.0, Math.min(1.62, Math.min(this.viewW / 960, this.viewH / 560) * 1.15))
      : Math.max(1.1, Math.min(1.9, Math.min(this.viewW / (ROOM_W + 40), this.viewH / (ROOM_H + 80))));

    let ox = this.viewW * 0.5 - this.camX * zoom;
    let oy = this.viewH * 0.5 - this.camY * zoom;

    if (isOutdoor) {
      const wpW = BEACH_W * zoom;
      const wpH = BEACH_H * zoom;
      ox = wpW >= this.viewW ? Math.min(0, Math.max(this.viewW - wpW, ox)) : (this.viewW - wpW) * 0.5;
      oy = wpH >= this.viewH ? Math.min(0, Math.max(this.viewH - wpH, oy)) : (this.viewH - wpH) * 0.5;
    }

    if (this.vfx.shakeTime > 0) {
      ox += (Math.random() - 0.5) * this.vfx.shakeIntensity * 2;
      oy += (Math.random() - 0.5) * this.vfx.shakeIntensity * 2;
    }

    ctx.save();
    ctx.translate(Math.floor(ox), Math.floor(oy));
    ctx.scale(zoom, zoom);

    if (isOutdoor) this.renderBeach(ctx);
    else this.renderInterior(ctx);

    this.vfx.renderParticles(ctx);
    this.vfx.renderPopups(ctx);
    ctx.restore();

    this.vfx.renderLightingOverlay(
      ctx,
      this.viewW,
      this.viewH,
      ox,
      oy,
      zoom,
      this.getTimeOfDay(),
      this.isStorm,
      isOutdoor,
      this.stalls,
      this.upgrades.lanternDecor
    );
    this.vfx.renderRain(ctx, this.viewW, this.viewH, this.isStorm, isOutdoor);

    if (this.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(10, 22, 32, ${this.fadeAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private renderBeach(ctx: CanvasRenderingContext2D) {
    ctx.drawImage(this.atlas.beachBase, 0, 0);
    this.vfx.renderWorldFoams(ctx, this.isStorm, this.elapsed);

    ctx.drawImage(this.atlas.boat, 5.0 * TILE_SIZE, Math.floor(19.5 * TILE_SIZE + Math.sin(this.elapsed * 2) * 2.5));
    this.buoys.forEach((b) => ctx.drawImage(this.atlas.buoy, Math.floor(b.x), Math.floor(b.y + Math.sin(this.elapsed * 2.4 + b.phase) * 2)));

    // Door ground glow markers (underneath player & customers)
    const pulse = 0.42 + (Math.sin(this.elapsed * 3.5) + 1) * 0.2;
    BEACH_BUILDINGS.forEach((b) => {
      const dx = b.doorCol * TILE_SIZE + 4;
      const dy = (b.row + b.h) * TILE_SIZE - 2;
      ctx.fillStyle = `rgba(244, 211, 94, ${pulse.toFixed(2)})`;
      ctx.fillRect(dx, dy, 24, 6);
    });

    // Ground-level unlocked placeholders for locked sunbeds (always underneath characters)
    this.sunbeds.forEach((sb) => {
      if (sb.unlocked) return;
      ctx.fillStyle = 'rgba(120,88,45,0.18)';
      ctx.fillRect(Math.floor(sb.x - 20), Math.floor(sb.y - 12), 40, 26);
      ctx.strokeStyle = 'rgba(255,244,214,0.58)';
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(Math.floor(sb.x - 20), Math.floor(sb.y - 12), 40, 26);
      ctx.setLineDash([]);
    });

    // Swimmers (in sea band, always below boardwalk/sand entities)
    this.customers.forEach((c) => {
      if (c.active && c.state === 'swimming') {
        this.atlas.drawCustomer(ctx, c.x, c.y, c.variant, c.dir, this.elapsed, false, true, false);
      }
    });

    // Full Y-depth sorted world layer (pines, lanterns, stalls, sunbeds, umbrellas, customers, player, palms)
    const drawList: Array<{ sortY: number; draw: () => void }> = [];

    PINE_POSITIONS.forEach((p) => {
      const pxPos = Math.floor(p.col * TILE_SIZE - 12);
      const pyPos = Math.floor(p.row * TILE_SIZE - 34);
      drawList.push({
        sortY: p.row * TILE_SIZE + 8,
        draw: () => ctx.drawImage(this.atlas.pine, pxPos, pyPos),
      });
    });

    BEACH_LANTERNS.forEach((l) => {
      const lx = l.col * TILE_SIZE;
      const ly = l.row * TILE_SIZE;
      drawList.push({
        sortY: ly + 8,
        draw: () => {
          ctx.fillStyle = '#4a3525';
          ctx.fillRect(lx - 2, ly - 10, 4, 20);
          ctx.fillStyle = '#ffe599';
          ctx.fillRect(lx - 5, ly - 16, 10, 8);
        },
      });
    });

    this.stalls.forEach((s) => {
      drawList.push({
        sortY: s.y + 18,
        draw: () => {
          const spr = s.built ? this.atlas.stalls[s.type] : this.atlas.stallUnbuilt;
          ctx.drawImage(spr, Math.floor(s.x - 40), Math.floor(s.y - 34));
          if (s.built) {
            const barW = 46;
            const r = s.stock / s.maxStock;
            ctx.fillStyle = 'rgba(12,24,34,0.85)';
            ctx.fillRect(Math.floor(s.x - barW / 2), Math.floor(s.y + 24), barW, 6);
            ctx.fillStyle = r <= 0 ? '#ef476f' : r < 0.35 ? '#f4a261' : '#52b788';
            ctx.fillRect(Math.floor(s.x - barW / 2 + 1), Math.floor(s.y + 25), Math.floor((barW - 2) * r), 4);
          }
        },
      });
    });

    this.sunbeds.forEach((sb) => {
      if (!sb.unlocked) return;
      drawList.push({
        sortY: sb.y + 10,
        draw: () => {
          ctx.drawImage(
            sb.needsCleanup || sb.hasTrash ? this.atlas.sunbedDirty : this.atlas.sunbedEmpty,
            Math.floor(sb.x - 22),
            Math.floor(sb.y - 14)
          );
          if (sb.occupiedBy !== -1) {
            const c = this.customers[sb.occupiedBy];
            if (c && c.active && c.state === 'sunbathing') {
              this.atlas.drawCustomer(ctx, sb.x, sb.y - 2, c.variant, 'down', this.elapsed, false, false, true);
            }
          }
          const sway = Math.sin(this.elapsed * (this.isStorm ? 4 : 1.4) + sb.swayPhase) * (this.isStorm ? 3.5 : 1.1);
          ctx.drawImage(this.atlas.umbrellas[sb.umbrellaColorIdx], Math.floor(sb.x - 16 + sway), Math.floor(sb.y - 34));
        },
      });
    });

    this.customers.forEach((c) => {
      if (!c.active || c.state === 'swimming' || c.state === 'sunbathing') return;
      drawList.push({
        sortY: c.y,
        draw: () => {
          const isWalking = c.state !== 'queued' && c.state !== 'sheltering';
          this.atlas.drawCustomer(ctx, c.x, c.y, c.variant, c.dir, c.animTime, isWalking, false, false);
        },
      });
    });

    drawList.push({
      sortY: this.player.y,
      draw: () =>
        drawPlayerCharacter(
          ctx,
          this.player.x,
          this.player.y,
          this.profile,
          this.player.dir,
          this.player.animTime,
          this.player.isMoving,
          this.player.carryingProduct,
          this.player.actionTimer > 0
        ),
    });

    PALM_POSITIONS.forEach((p, i) => {
      const sway = Math.sin(this.elapsed * (this.isStorm ? 3.5 : 1.1) + i) * (this.isStorm ? 3 : 1.2);
      const pxPos = Math.floor(p.col * TILE_SIZE - 16 + sway);
      const pyPos = Math.floor(p.row * TILE_SIZE - 42);
      drawList.push({
        sortY: p.row * TILE_SIZE + 16,
        draw: () => ctx.drawImage(this.atlas.palm, pxPos, pyPos),
      });
    });

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i++) drawList[i].draw();

    // Door [E] prompts rendered above entities so they are never occluded
    BEACH_BUILDINGS.forEach((b) => {
      const dx = b.doorCol * TILE_SIZE + 4;
      const dy = (b.row + b.h) * TILE_SIZE - 2;
      if (Math.hypot(dx + 12 - this.player.x, dy - this.player.y) < 76) {
        ctx.fillStyle = '#0d2232';
        ctx.fillRect(dx - 6, dy - 22, 36, 15);
        ctx.fillStyle = '#f2c94c';
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('[E]', dx + 12, dy - 11);
      }
    });

    // Clean top-layer status badges (non-overlapping icons above queued/sunbathing guests & sunbed states)
    this.sunbeds.forEach((sb) => {
      if (!sb.unlocked) return;
      if (sb.feeDue > 0) {
        ctx.fillStyle = '#2b2016';
        ctx.fillRect(Math.floor(sb.x - 7), Math.floor(sb.y - 44), 14, 10);
        ctx.fillStyle = '#f2c94c';
        ctx.fillRect(Math.floor(sb.x - 5), Math.floor(sb.y - 42), 10, 6);
        ctx.fillStyle = '#fff5c0';
        ctx.fillRect(Math.floor(sb.x - 3), Math.floor(sb.y - 41), 3, 2);
      } else if (sb.hasTrash) {
        ctx.drawImage(this.atlas.trashIcon, Math.floor(sb.x - 8), Math.floor(sb.y - 44));
      } else if (sb.occupiedBy !== -1) {
        const c = this.customers[sb.occupiedBy];
        if (c && c.active && c.state === 'sunbathing') {
          this.atlas.drawRelaxBadge(
            ctx,
            sb.x,
            sb.y - 36,
            c.wantProduct,
            Boolean(c.wantProduct && !c.hasBought),
            c.mood,
            this.elapsed
          );
        }
      }
    });

    // Queued customers: front gets product desire + patience bar; followers get staggered compact mood dot
    this.stalls.forEach((s) => {
      if (!s.built) return;
      for (let qIdx = 0; qIdx < s.queueIds.length; qIdx++) {
        const cIdx = s.queueIds[qIdx];
        const c = this.customers[cIdx];
        if (!c || !c.active || c.state !== 'queued') continue;
        const pRatio = c.maxPatience > 0 ? c.patience / c.maxPatience : 1;
        if (qIdx === 0) {
          this.atlas.drawQueueBadge(ctx, c.x, c.y - 26, c.wantProduct || s.type, pRatio, true);
        } else if (qIdx <= 3) {
          const offsetX = qIdx % 2 === 1 ? -14 : 14;
          this.atlas.drawQueueBadge(ctx, c.x + offsetX, c.y - 16, null, pRatio, false);
        }
      }
    });
  }

  private renderInterior(ctx: CanvasRenderingContext2D) {
    if (this.area === 'beach') return;
    ctx.drawImage(this.atlas.rooms[this.area], 0, 0);

    if (this.area === 'storage') {
      // Live shelf counts
      const shelves: Array<{ col: number; type: ProductType }> = [
        { col: 2.95, type: 'water' },
        { col: 6.25, type: 'lemonade' },
        { col: 9.55, type: 'icecream' },
        { col: 12.85, type: 'toast' },
      ];
      ctx.font = 'bold 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      shelves.forEach((sh) => {
        ctx.fillStyle = 'rgba(15, 34, 48, 0.88)';
        ctx.fillRect(Math.floor(sh.col * TILE_SIZE - 22), Math.floor(3.6 * TILE_SIZE), 44, 14);
        ctx.fillStyle = this.warehouseStock[sh.type] > 0 ? '#95d5b2' : '#ef767a';
        ctx.fillText(
          `${this.warehouseStock[sh.type]}/${WAREHOUSE_CAP_PER_PRODUCT}`,
          Math.floor(sh.col * TILE_SIZE),
          Math.floor(3.6 * TILE_SIZE + 10.5)
        );
      });

      const keeperY = 5.4 * TILE_SIZE;
      if (this.player.y < keeperY) {
        drawPlayerCharacter(
          ctx,
          this.player.x,
          this.player.y,
          this.profile,
          this.player.dir,
          this.player.animTime,
          this.player.isMoving,
          this.player.carryingProduct,
          this.player.actionTimer > 0
        );
        this.atlas.drawStorekeeper(ctx, 8 * TILE_SIZE, keeperY, this.elapsed);
      } else {
        this.atlas.drawStorekeeper(ctx, 8 * TILE_SIZE, keeperY, this.elapsed);
        drawPlayerCharacter(
          ctx,
          this.player.x,
          this.player.y,
          this.profile,
          this.player.dir,
          this.player.animTime,
          this.player.isMoving,
          this.player.carryingProduct,
          this.player.actionTimer > 0
        );
      }
      return;
    }

    drawPlayerCharacter(
      ctx,
      this.player.x,
      this.player.y,
      this.profile,
      this.player.dir,
      this.player.animTime,
      this.player.isMoving,
      this.player.carryingProduct,
      this.player.actionTimer > 0
    );
  }

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.keyDownBound);
    window.removeEventListener('keyup', this.keyUpBound);
    this.canvas.removeEventListener('contextmenu', this.contextMenuBound);
    this.resizeObserver?.disconnect();
    this.audio.dispose();
  }
}
