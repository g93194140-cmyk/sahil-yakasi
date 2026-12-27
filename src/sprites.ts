import {
  BEACH_BUILDINGS,
  BEACH_COLS,
  BEACH_H,
  BEACH_ROWS,
  BEACH_W,
  BOARDWALK_ROW_END,
  BOARDWALK_ROW_START,
  BuildingDef,
  DUNE_ROW_END,
  HAT_COLORS,
  LIFEGUARD_TILE,
  OUTFIT_COLORS,
  ROOM_COLS,
  ROOM_H,
  ROOM_ROWS,
  ROOM_W,
  SAND_ROW_END,
  SAND_ROW_START,
  SEA_ROW_START,
  SHORE_ROW_START,
  SHOWER_TILE,
  TILE_SIZE,
} from './constants';
import { AreaId, CharacterProfile, FacingDir, ProductType } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function hash2(x: number, y: number, seed = 17): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export interface SpriteAtlas {
  beachBase: HTMLCanvasElement;
  rooms: Record<Exclude<AreaId, 'beach'>, HTMLCanvasElement>;
  palm: HTMLCanvasElement;
  pine: HTMLCanvasElement;
  sunbedEmpty: HTMLCanvasElement;
  sunbedDirty: HTMLCanvasElement;
  umbrellas: HTMLCanvasElement[];
  stalls: Record<ProductType, HTMLCanvasElement>;
  stallUnbuilt: HTMLCanvasElement;
  boat: HTMLCanvasElement;
  trashIcon: HTMLCanvasElement;
  buoy: HTMLCanvasElement;
  drawCustomer: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    variant: number,
    dir: FacingDir,
    animTime: number,
    isMoving: boolean,
    swimming: boolean,
    lyingDown: boolean
  ) => void;
  drawStorekeeper: (ctx: CanvasRenderingContext2D, x: number, y: number, animTime: number) => void;
  drawQueueBadge: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    product: ProductType | null,
    patienceRatio: number,
    isFront: boolean
  ) => void;
  drawRelaxBadge: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    product: ProductType | null,
    wantsDrink: boolean,
    mood: number,
    elapsed: number
  ) => void;
}

const OUTLINE_RGB: [number, number, number] = [27, 22, 32]; // warm dark espresso-navy ink

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(factor >= 1 ? r + (255 - r) * (factor - 1) : r * factor);
  const ng = clamp(factor >= 1 ? g + (255 - g) * (factor - 1) : g * factor);
  const nb = clamp(factor >= 1 ? b + (255 - b) * (factor - 1) : b * factor);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

// Applies a crisp 4-neighbor 1px dark outline around all opaque pixels on an offscreen sprite buffer
function applyPixelOutline(canvas: HTMLCanvasElement, rgb: [number, number, number] = OUTLINE_RGB): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  const isSolid = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return d[(y * w + x) * 4 + 3] > 180;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (d[idx + 3] > 10) continue;
      if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
        out[idx] = rgb[0];
        out[idx + 1] = rgb[1];
        out[idx + 2] = rgb[2];
        out[idx + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Pre-rendered player body & carried item caches (zero per-frame pixel allocation)
const playerBodyCache = new Map<string, HTMLCanvasElement>();
const carriedItemCache = new Map<ProductType, HTMLCanvasElement>();

function bakeCarriedItem(type: ProductType): HTMLCanvasElement {
  const cached = carriedItemCache.get(type);
  if (cached) return cached;
  const [c, ctx] = makeCanvas(20, 18);
  if (type === 'water') {
    px(ctx, 5, 5, 10, 11, '#2b95cf');
    px(ctx, 6, 4, 8, 2, '#5cc2f2');
    px(ctx, 6, 6, 2, 8, '#a8e6ff');
    px(ctx, 12, 6, 2, 9, '#1f6e9c');
    px(ctx, 6, 9, 8, 1, '#7bd5fc');
    px(ctx, 6, 12, 8, 1, '#2379ab');
    px(ctx, 7, 1, 6, 3, '#1f5e88');
    px(ctx, 8, 1, 4, 1, '#f8f4e8');
  } else if (type === 'lemonade') {
    px(ctx, 2, 8, 16, 8, '#8a5d34');
    px(ctx, 3, 9, 14, 6, '#bd8b52');
    px(ctx, 4, 11, 12, 1, '#734b27');
    px(ctx, 4, 3, 5, 6, '#f2c94c');
    px(ctx, 5, 4, 1, 4, '#fff5b8');
    px(ctx, 11, 3, 5, 6, '#f2c94c');
    px(ctx, 12, 4, 1, 4, '#fff5b8');
    px(ctx, 5, 2, 3, 1, '#2a9d8f');
    px(ctx, 12, 2, 3, 1, '#2a9d8f');
  } else if (type === 'icecream') {
    px(ctx, 2, 8, 16, 8, '#8a5d34');
    px(ctx, 3, 9, 14, 6, '#d9d3c7');
    px(ctx, 5, 4, 4, 4, '#e8828e');
    px(ctx, 6, 4, 1, 2, '#ffd6de');
    px(ctx, 11, 4, 4, 4, '#7fd6c2');
    px(ctx, 12, 4, 1, 2, '#d8fff5');
    px(ctx, 8, 2, 4, 5, '#f8f4e8');
    px(ctx, 9, 2, 2, 2, '#e6b13c');
  } else {
    px(ctx, 2, 9, 16, 7, '#8a5d34');
    px(ctx, 3, 10, 14, 5, '#c79b65');
    // Simit ring & golden toast
    px(ctx, 4, 5, 5, 5, '#c97e38');
    px(ctx, 5, 6, 3, 3, '#c79b65');
    px(ctx, 5, 5, 1, 1, '#f8ebd2');
    px(ctx, 10, 4, 6, 6, '#e9b949');
    px(ctx, 11, 5, 4, 4, '#f5d784');
    px(ctx, 12, 7, 2, 1, '#d95c48');
  }
  applyPixelOutline(c);
  carriedItemCache.set(type, c);
  return c;
}

// Original clean, outlineless, small symmetric pixel player sprite matching image_b3dd42de.png
function bakePlayerFrame(
  hatColor: CharacterProfile['hatColor'],
  outfitColor: CharacterProfile['outfitColor'],
  dir: FacingDir,
  frame: number,
  carryingPose: boolean
): HTMLCanvasElement {
  const key = `orig_${hatColor}_${outfitColor}_${dir}_${frame}_${carryingPose ? 1 : 0}`;
  const cached = playerBodyCache.get(key);
  if (cached) return cached;

  const hat = HAT_COLORS[hatColor] ?? HAT_COLORS.turquoise;
  const outfit = OUTFIT_COLORS[outfitColor] ?? OUTFIT_COLORS.coral;

  const shirt = outfit.shirt;
  const shirtStripe = shadeHex(shirt, 1.48); // #f5b3a6 on coral
  const panelCream = '#f9f3e5';
  const sideNavy = outfit.overalls; // #29485c
  const legNavy = '#2b546b';
  const skin = '#f2c59d';
  const skinShade = '#dfad84';
  const hair = '#3c2c21';
  const eye = '#24201c';

  const [c, ctx] = makeCanvas(20, 26);

  const bob = frame === 1 ? 1 : frame === 2 || frame === 4 ? -1 : 0;
  const lStep = frame === 2 ? -1 : frame === 4 ? 1 : 0;
  const rStep = frame === 2 ? 1 : frame === 4 ? -1 : 0;

  const cx = 10;
  const topY = 3 + bob;
  const isSide = dir === 'left' || dir === 'right';

  // Legs (dark teal-navy, symmetric)
  if (isSide) {
    px(ctx, cx - 2 + rStep, topY + 18, 4, 3, shadeHex(legNavy, 0.88));
    px(ctx, cx - 2 + lStep, topY + 18, 4, 3, legNavy);
  } else {
    px(ctx, cx - 5, topY + 18 + lStep, 4, 3, legNavy);
    px(ctx, cx + 1, topY + 18 + rStep, 4, 3, shadeHex(legNavy, 0.92));
  }

  // Lower torso: cream center panel flanked by dark navy strips
  if (isSide) {
    px(ctx, cx - 4, topY + 14, 8, 4, sideNavy);
    px(ctx, cx - 2, topY + 14, 4, 4, panelCream);
  } else {
    px(ctx, cx - 5, topY + 14, 10, 4, sideNavy);
    px(ctx, cx - 3, topY + 14, 6, 4, panelCream);
    px(ctx, cx - 5, topY + 14, 2, 1, shadeHex(shirt, 0.86));
    px(ctx, cx + 3, topY + 14, 2, 1, shadeHex(shirt, 0.86));
  }

  // Upper torso: horizontal-striped shirt
  if (isSide) {
    px(ctx, cx - 4, topY + 11, 8, 1, shirt);
    px(ctx, cx - 4, topY + 12, 8, 1, shirtStripe);
    px(ctx, cx - 4, topY + 13, 8, 1, shirt);
  } else {
    px(ctx, cx - 5, topY + 11, 10, 1, shirt);
    px(ctx, cx - 5, topY + 12, 10, 1, shirtStripe);
    px(ctx, cx - 5, topY + 13, 10, 1, shirt);
  }

  // Small symmetric hands/arms
  if (carryingPose) {
    if (isSide) {
      px(ctx, cx - 1, topY + 7, 2, 4, skin);
    } else {
      px(ctx, cx - 6, topY + 7, 2, 4, skin);
      px(ctx, cx + 4, topY + 7, 2, 4, skinShade);
    }
  } else if (isSide) {
    px(ctx, cx - 1, topY + 11 + lStep, 2, 2, skin);
  } else {
    px(ctx, cx - 6, topY + 11 + lStep, 1, 3, skin);
    px(ctx, cx + 5, topY + 11 + rStep, 1, 3, skinShade);
  }

  // Plain fair-skin face
  if (dir === 'up') {
    px(ctx, cx - 5, topY + 6, 10, 4, hair);
    px(ctx, cx - 4, topY + 10, 8, 1, skinShade);
  } else if (isSide) {
    px(ctx, cx - 4, topY + 6, 8, 5, skin);
    if (dir === 'right') {
      px(ctx, cx - 4, topY + 6, 3, 4, hair);
      px(ctx, cx + 2, topY + 8, 1, 1, eye);
    } else {
      px(ctx, cx + 1, topY + 6, 3, 4, hair);
      px(ctx, cx - 3, topY + 8, 1, 1, eye);
    }
  } else {
    px(ctx, cx - 5, topY + 6, 10, 5, skin);
    px(ctx, cx - 5, topY + 6, 10, 1, hair);
    px(ctx, cx - 3, topY + 8, 1, 1, eye);
    px(ctx, cx + 2, topY + 8, 1, 1, eye);
  }

  // Turquoise cap with yellow band & dark brim (outlineless)
  if (isSide) {
    px(ctx, cx - 4, topY, 8, 1, hat.main);
    px(ctx, cx - 5, topY + 1, 10, 2, hat.main);
    px(ctx, cx - 5, topY + 3, 10, 1, hat.band);
    if (dir === 'right') {
      px(ctx, cx - 4, topY + 4, 10, 2, hat.dark);
    } else {
      px(ctx, cx - 6, topY + 4, 10, 2, hat.dark);
    }
  } else {
    px(ctx, cx - 4, topY, 8, 1, hat.main);
    px(ctx, cx - 5, topY + 1, 10, 2, hat.main);
    px(ctx, cx - 5, topY + 3, 10, 1, hat.band);
    px(ctx, cx - 5, topY + 4, 10, 2, hat.dark);
  }

  playerBodyCache.set(key, c);
  return c;
}

export function drawPlayerCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  profile: CharacterProfile,
  dir: FacingDir,
  animTime: number,
  isMoving: boolean,
  carrying: ProductType | null,
  acting = false
) {
  const frame = isMoving ? 2 + (Math.floor(animTime * 9) % 4) : Math.floor(animTime * 2) % 2;
  const sprite = bakePlayerFrame(profile.hatColor, profile.outfitColor, dir, frame, Boolean(carrying));

  ctx.save();
  const ix = Math.floor(x);
  const iy = Math.floor(y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(32, 36, 28, 0.24)';
  ctx.fillRect(ix - 7, iy - 2, 14, 4);
  ctx.fillRect(ix - 5, iy - 3, 10, 6);

  ctx.drawImage(sprite, ix - 10, iy - 24);

  if (carrying) {
    const item = bakeCarriedItem(carrying);
    const carryBob = isMoving && (frame === 2 || frame === 4) ? -1 : frame === 1 ? 1 : 0;
    ctx.drawImage(item, ix - 10, iy - 38 + carryBob);
  } else if (acting) {
    const sp = Math.floor(animTime * 12) % 2;
    const sx = dir === 'left' ? ix - 10 : ix + 6;
    const sy = iy - 16 - sp;
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(sx, sy + 1, 5, 1);
    ctx.fillRect(sx + 2, sy - 1, 1, 5);
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(sx + 2, sy + 1, 1, 1);
  }

  ctx.restore();
}

function drawBeachBuilding(ctx: CanvasRenderingContext2D, b: BuildingDef) {
  const x = b.col * TILE_SIZE;
  const y = b.row * TILE_SIZE;
  const w = b.w * TILE_SIZE;
  const h = b.h * TILE_SIZE;

  // Ground shadow
  px(ctx, x + 6, y + 10, w, h, 'rgba(62, 46, 26, 0.3)');

  // Timber plank roof
  const roofH = 56;
  px(ctx, x - 4, y - 4, w + 8, roofH, b.roofColor);
  for (let ry = 0; ry < roofH - 8; ry += 10) {
    for (let rx = 0; rx < w + 8; rx += 16) {
      const off = (ry / 10) % 2 === 0 ? 0 : 8;
      px(ctx, x - 4 + rx + off, y + ry, 14, 8, 'rgba(255,255,255,0.08)');
      px(ctx, x - 4 + rx + off, y + ry + 6, 14, 2, 'rgba(0,0,0,0.2)');
    }
  }
  px(ctx, x - 4, y + roofH - 6, w + 8, 4, 'rgba(0,0,0,0.26)');

  // Wooden cabin wall facade
  px(ctx, x, y + roofH - 2, w, h - roofH + 2, b.wallColor);
  for (let vx = x + 12; vx < x + w; vx += 14) {
    px(ctx, vx, y + roofH, 2, h - roofH - 8, 'rgba(90,65,40,0.12)');
  }
  px(ctx, x, y + h - 8, w, 8, '#7f6243');

  // Striped awning
  const awY = y + roofH + 8;
  for (let ax = x - 2; ax < x + w + 2; ax += 16) {
    const stripe = Math.floor((ax - x) / 16) % 2 === 0;
    px(ctx, ax, awY, 16, 11, stripe ? b.accentColor : '#faf6ee');
    px(ctx, ax, awY + 9, 16, 3, 'rgba(0,0,0,0.18)');
  }

  // Warm windows
  const doorX = b.doorCol * TILE_SIZE;
  const winXs = [x + 14, x + w - 40];
  winXs.forEach((wx) => {
    if (Math.abs(wx - doorX) < 30) return;
    const wy = y + roofH + 24;
    px(ctx, wx - 4, wy, 4, 22, b.accentColor);
    px(ctx, wx + 22, wy, 4, 22, b.accentColor);
    px(ctx, wx, wy, 22, 22, '#629ab5');
    px(ctx, wx + 10, wy, 2, 22, '#f5efe6');
    px(ctx, wx, wy + 10, 22, 2, '#f5efe6');
  });

  // Wooden Sign Board
  const signW = Math.min(w - 16, 128);
  const signX = x + (w - signW) / 2;
  const signY = y + roofH - 18;
  px(ctx, signX, signY, signW, 18, '#2b2016');
  px(ctx, signX + 2, signY + 2, signW - 4, 14, '#f6efe0');
  ctx.fillStyle = '#183647';
  ctx.font = 'bold 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(b.signText, signX + signW / 2, signY + 12.5);

  // Door & mat
  const dY = y + h - 42;
  px(ctx, doorX + 2, dY, 28, 42, '#5c3c20');
  px(ctx, doorX + 4, dY + 2, 24, 38, b.id === 'storage' ? '#855832' : '#287da8');
  px(ctx, doorX + 8, dY + 6, 16, 12, '#92c9de');
  px(ctx, doorX + 22, dY + 22, 4, 4, '#f2c94c');
  px(ctx, doorX + 4, y + h, 24, 8, '#c29258');

  // Stacked water jugs & crates outside storage cabin
  if (b.id === 'storage') {
    for (let i = 0; i < 3; i++) {
      const jx = x + 10 + i * 15;
      const jy = y + h - 18;
      px(ctx, jx, jy, 12, 16, '#3ea4db');
      px(ctx, jx + 2, jy + 2, 3, 10, '#9be0ff');
      px(ctx, jx + 3, jy - 3, 6, 4, '#1d6491');
    }
  }
}

function buildBeachBase(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(BEACH_W, BEACH_H);

  // 1. Tile-by-tile natural coastal landscape (ZERO roads, ZERO crossroads!)
  for (let row = 0; row < BEACH_ROWS; row++) {
    for (let col = 0; col < BEACH_COLS; col++) {
      const tx = col * TILE_SIZE;
      const ty = row * TILE_SIZE;
      const r = hash2(col, row, 1);

      if (row <= DUNE_ROW_END) {
        // Sunlit pine dune ridge framing the upper edge of the beach
        const g = r > 0.65 ? '#6d9957' : r > 0.3 ? '#628e4d' : '#588245';
        px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, g);
        if (row === DUNE_ROW_END) {
          px(ctx, tx, ty + 20, TILE_SIZE, 12, '#d8be8a');
          if (r > 0.4) px(ctx, tx + 6, ty + 16, 14, 6, '#74a35c');
        }
        if (r > 0.78) {
          px(ctx, tx + 8, ty + 12, 4, 4, '#e9c46a');
        }
      } else if (row >= BOARDWALK_ROW_START && row <= BOARDWALK_ROW_END) {
        // Rich wooden plank boardwalk promenade behind the sand
        px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, '#b58453');
        for (let py = 0; py < TILE_SIZE; py += 8) {
          px(ctx, tx, ty + py, TILE_SIZE, 6, py % 16 === 0 ? '#be8d5a' : '#ad7c4d');
          px(ctx, tx, ty + py + 6, TILE_SIZE, 2, '#78502c');
          px(ctx, tx + 3, ty + py + 2, 2, 2, '#5c3c20');
          px(ctx, tx + TILE_SIZE - 5, ty + py + 2, 2, 2, '#5c3c20');
        }
        if (row === BOARDWALK_ROW_END) {
          px(ctx, tx, ty + 28, TILE_SIZE, 4, '#6d4726');
        }
      } else if (row >= SAND_ROW_START && row <= SAND_ROW_END) {
        const base = r > 0.65 ? '#edd29c' : r > 0.3 ? '#e8ca91' : '#e2c286';
        px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, base);
        if (r > 0.48) {
          px(ctx, tx + 4, ty + 10, 18, 2, '#f4dda9');
          px(ctx, tx + 6, ty + 12, 16, 2, '#d8b679');
        }
        for (let i = 0; i < 4; i++) {
          const nx = Math.floor(hash2(col * 7 + i, row, 5) * 15) * 2;
          const ny = Math.floor(hash2(col, row * 7 + i, 6) * 15) * 2;
          px(ctx, tx + nx, ty + ny, 2, 2, i % 2 === 0 ? '#f6e2b8' : '#d1ad6d');
        }
      } else if (row >= SHORE_ROW_START && row < SEA_ROW_START) {
        const lower = row === SHORE_ROW_START + 1;
        px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, lower ? '#8ec4c6' : '#d2b27c');
        if (lower) {
          px(ctx, tx, ty + 10, TILE_SIZE, 22, '#4eb4c0');
        } else {
          px(ctx, tx, ty + 18, TILE_SIZE, 14, '#c4a26c');
        }
      } else {
        const depth = row - SEA_ROW_START;
        const colors = ['#38a3b8', '#2c8eab', '#22799c', '#1a658a', '#165578', '#124666'];
        px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, colors[Math.min(depth, colors.length - 1)]);
        const wx = Math.floor(hash2(col, row, 9) * 14);
        px(ctx, tx + wx, ty + 8, 12, 2, 'rgba(255,255,255,0.16)');
      }
    }
  }

  // 2. Wooden walkways down onto the golden sand
  for (const wc of [8, 16, 24]) {
    const wx = wc * TILE_SIZE;
    for (let row = 7; row <= 15; row++) {
      const wy = row * TILE_SIZE;
      px(ctx, wx + 4, wy + 2, 28, 30, 'rgba(130,95,50,0.2)');
      for (let p = 0; p < TILE_SIZE; p += 8) {
        px(ctx, wx + 2, wy + p, 28, 6, p % 16 === 0 ? '#c99a64' : '#be8f5a');
        px(ctx, wx + 2, wy + p + 6, 28, 2, '#8b6137');
      }
    }
  }

  // 3. Cute wooden dune fence behind buildings/boardwalk
  for (let col = 1; col < BEACH_COLS - 1; col++) {
    px(ctx, col * TILE_SIZE, 2.75 * TILE_SIZE, TILE_SIZE, 4, '#8f6239');
    px(ctx, col * TILE_SIZE + 6, 2.5 * TILE_SIZE, 4, 16, '#6e4726');
  }

  // 4. Two enterable wooden beachside buildings
  BEACH_BUILDINGS.forEach((b) => drawBeachBuilding(ctx, b));

  // 5. Foot-wash shower
  const shx = SHOWER_TILE.col * TILE_SIZE;
  const shy = SHOWER_TILE.row * TILE_SIZE;
  px(ctx, shx + 2, shy + 8, 28, 22, '#99a8b2');
  px(ctx, shx + 4, shy + 10, 24, 18, '#6ea8bf');
  px(ctx, shx + 14, shy - 8, 4, 24, '#e5e9ed');
  px(ctx, shx + 14, shy - 10, 10, 4, '#cfd8df');

  // 6. Volleyball court & Lifeguard tower on right sand
  const vx = 29 * TILE_SIZE;
  const vy = 12 * TILE_SIZE + 10;
  px(ctx, vx - 2, vy, 88, 66, 'rgba(218,184,120,0.45)');
  px(ctx, vx, vy, 84, 2, '#f8f4e8');
  px(ctx, vx, vy + 64, 84, 2, '#f8f4e8');
  px(ctx, vx + 40, vy - 10, 4, 84, '#5b4027');

  const lx = LIFEGUARD_TILE.col * TILE_SIZE;
  const ly = LIFEGUARD_TILE.row * TILE_SIZE;
  px(ctx, lx + 2, ly + 36, 44, 10, 'rgba(90,65,30,0.28)');
  px(ctx, lx + 6, ly + 18, 4, 24, '#8f6239');
  px(ctx, lx + 36, ly + 18, 4, 24, '#8f6239');
  px(ctx, lx + 2, ly - 4, 44, 26, '#f6f2ea');
  px(ctx, lx + 2, ly + 12, 44, 10, '#d95c48');
  px(ctx, lx + 8, ly + 1, 32, 10, '#3a6f8f');
  px(ctx, lx - 2, ly - 10, 52, 8, '#d95c48');

  // 7. Wooden Pier on left shore
  const pierX = 3 * TILE_SIZE + 8;
  for (let py = 16 * TILE_SIZE; py < 21 * TILE_SIZE; py += 8) {
    px(ctx, pierX, py, 48, 6, py % 16 === 0 ? '#a87b4f' : '#966b42');
    px(ctx, pierX, py + 6, 48, 2, '#694728');
  }

  // 8. Sandcastle & shells
  const scx = 3.5 * TILE_SIZE;
  const scy = 12.6 * TILE_SIZE;
  px(ctx, scx + 4, scy + 18, 28, 8, '#d4af6e');
  px(ctx, scx + 8, scy + 8, 20, 12, '#e2c284');
  px(ctx, scx + 16, scy - 6, 2, 14, '#5b4027');
  px(ctx, scx + 18, scy - 6, 6, 4, '#d95c48');

  for (let i = 0; i < 20; i++) {
    const sx = Math.floor(hash2(i, 42, 12) * (BEACH_W - 64)) + 32;
    const sy = (SAND_ROW_START + 0.5) * TILE_SIZE + Math.floor(hash2(i, 19, 13) * 7 * TILE_SIZE);
    px(ctx, sx, sy, 4, 4, i % 2 === 0 ? '#f8f0e2' : '#efc0ad');
  }

  return c;
}

// Helper for shaded wooden walls in interiors
function drawShadedInteriorShell(
  ctx: CanvasRenderingContext2D,
  floor1: string,
  floor2: string,
  wallMain: string,
  wallTrim: string,
  wainscot: string
) {
  px(ctx, 0, 0, ROOM_W, ROOM_H, '#111d26');
  // Floor planks / tiles
  for (let row = 2; row < ROOM_ROWS - 1; row++) {
    for (let col = 1; col < ROOM_COLS - 1; col++) {
      const tx = col * TILE_SIZE;
      const ty = row * TILE_SIZE;
      px(ctx, tx, ty, TILE_SIZE, TILE_SIZE, (row + col) % 2 === 0 ? floor1 : floor2);
      px(ctx, tx, ty + TILE_SIZE - 2, TILE_SIZE, 2, 'rgba(0,0,0,0.09)');
    }
  }
  // North wall with layered vertical shading
  px(ctx, TILE_SIZE, 16, ROOM_W - TILE_SIZE * 2, 52, wallMain);
  px(ctx, TILE_SIZE, 16, ROOM_W - TILE_SIZE * 2, 6, wallTrim);
  px(ctx, TILE_SIZE, 50, ROOM_W - TILE_SIZE * 2, 18, wainscot);
  // Soft ambient shadow cast onto floor beneath north wall
  px(ctx, TILE_SIZE, 68, ROOM_W - TILE_SIZE * 2, 10, 'rgba(12,18,24,0.22)');

  // Shaded side walls
  px(ctx, 16, 16, 16, ROOM_H - 32, '#7d6e5e');
  px(ctx, 32, 16, 6, ROOM_H - 32, 'rgba(12,18,24,0.22)');
  px(ctx, ROOM_W - 32, 16, 16, ROOM_H - 32, '#7d6e5e');
  px(ctx, ROOM_W - 38, 16, 6, ROOM_H - 32, 'rgba(12,18,24,0.22)');

  // Warm hanging ceiling lamps drawn high on wall
  [4.2 * TILE_SIZE, 11.8 * TILE_SIZE].forEach((lx) => {
    px(ctx, lx - 1, 16, 2, 12, '#2d241c');
    px(ctx, lx - 6, 28, 12, 6, '#e9b949');
    px(ctx, lx - 4, 34, 8, 3, '#fff6cc');
  });

  // Exit threshold mat
  px(ctx, 7 * TILE_SIZE, ROOM_H - TILE_SIZE - 2, 2 * TILE_SIZE, 34, '#2a86b5');
  px(ctx, 7 * TILE_SIZE + 4, ROOM_H - TILE_SIZE + 2, 2 * TILE_SIZE - 8, 26, '#389bc9');
  ctx.fillStyle = '#fdf9f0';
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PLAJ ÇIKIŞI', 8 * TILE_SIZE, ROOM_H - 12);
}

// Cozy detailed İşletme & Dinlenme Odası
function buildHomeOfficeRoom(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(ROOM_W, ROOM_H);
  drawShadedInteriorShell(ctx, '#c69868', '#ba8c5e', '#efe5d4', '#8f6239', '#7d522f');

  // Sea-view window framed with blue shutters
  px(ctx, 6 * TILE_SIZE - 6, 22, 140, 28, '#2a86b5');
  px(ctx, 6 * TILE_SIZE, 24, 128, 24, '#70c8e6');
  px(ctx, 6 * TILE_SIZE, 38, 128, 10, '#f2d398');
  px(ctx, 6 * TILE_SIZE + 62, 24, 4, 24, '#f5efe6');

  // Woven kilim rug in center
  px(ctx, 5 * TILE_SIZE, 5.2 * TILE_SIZE, 6 * TILE_SIZE, 3.6 * TILE_SIZE, '#9c3d2d');
  px(ctx, 5 * TILE_SIZE + 10, 5.2 * TILE_SIZE + 10, 6 * TILE_SIZE - 20, 3.6 * TILE_SIZE - 20, '#f4e3c1');
  px(ctx, 5 * TILE_SIZE + 20, 5.2 * TILE_SIZE + 20, 6 * TILE_SIZE - 40, 3.6 * TILE_SIZE - 40, '#2a6f97');

  // Cozy bed on left
  const bx = 2 * TILE_SIZE;
  const by = 3 * TILE_SIZE;
  px(ctx, bx + 4, by + 8, 72, 94, 'rgba(0,0,0,0.24)');
  px(ctx, bx, by, 72, 94, '#5e3d24');
  px(ctx, bx + 4, by + 6, 64, 82, '#f6f2ea');
  px(ctx, bx + 8, by + 10, 56, 18, '#ffffff');
  px(ctx, bx + 4, by + 34, 64, 54, '#215a7d');
  px(ctx, bx + 4, by + 50, 64, 10, '#f4efe6');
  px(ctx, bx + 4, by + 70, 64, 8, '#d95c48');

  // Cash Register & Office Desk (center-right)
  const dx = 9.2 * TILE_SIZE;
  const dy = 3.0 * TILE_SIZE;
  px(ctx, dx + 4, dy + 8, 128, 40, 'rgba(0,0,0,0.25)');
  px(ctx, dx, dy, 128, 38, '#6e4726');
  px(ctx, dx + 4, dy + 4, 120, 20, '#9c683a');
  // Brass cash register
  px(ctx, dx + 14, dy - 10, 26, 22, '#c89d3c');
  px(ctx, dx + 18, dy - 14, 18, 8, '#f2c94c');
  // Water jug & snack basket
  px(ctx, dx + 62, dy - 10, 14, 20, '#3ea4db');
  px(ctx, dx + 64, dy - 8, 4, 10, '#a8e6ff');
  px(ctx, dx + 88, dy - 2, 26, 16, '#f4a261');

  // Wooden table & chairs in lower right
  const tx = 11.2 * TILE_SIZE;
  const ty = 7.2 * TILE_SIZE;
  px(ctx, tx + 4, ty + 8, 84, 38, 'rgba(0,0,0,0.22)');
  px(ctx, tx, ty, 84, 36, '#7a5230');
  px(ctx, tx + 24, ty + 6, 36, 20, '#faf3e3'); // ledger book
  px(ctx, tx + 41, ty + 6, 2, 20, '#d95c48');
  px(ctx, tx + 14, ty - 12, 18, 12, '#5c3c20');
  px(ctx, tx + 52, ty - 12, 18, 12, '#5c3c20');

  // Bookshelf & potted plant
  px(ctx, 2 * TILE_SIZE, 8.2 * TILE_SIZE, 78, 32, '#5c3c20');
  px(ctx, 2 * TILE_SIZE + 6, 8.2 * TILE_SIZE + 6, 16, 12, '#d95c48');
  px(ctx, 2 * TILE_SIZE + 26, 8.2 * TILE_SIZE + 6, 16, 12, '#2a86b5');
  px(ctx, 2 * TILE_SIZE + 46, 8.2 * TILE_SIZE + 6, 22, 12, '#e9c46a');

  ctx.fillStyle = '#fdf9f0';
  ctx.font = 'bold 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('YATAK', bx + 36, by + 112);
  ctx.fillText('KASA · SU & YEMEK', dx + 64, dy + 54);
  ctx.fillText('KAYIT DEFTERİ', tx + 42, ty + 54);
  return c;
}

// Richly detailed Depo & Hazırlık Odası with full shelving racks, cash/order counter & storekeeper!
function buildStorageRoom(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(ROOM_W, ROOM_H);
  drawShadedInteriorShell(ctx, '#b7bcc2', '#a8aeb5', '#e2dfd7', '#5a5f66', '#6c533b');

  // 4 densely packed wooden stock shelves along north wall
  const racks = [
    { col: 1.7, color: '#3ea4db', label: 'SU BİDONU', isJug: true },
    { col: 5.0, color: '#f2c94c', label: 'LİMONATA', isJug: false },
    { col: 8.3, color: '#e8828e', label: 'DONDURMA', isJug: false },
    { col: 11.6, color: '#52b788', label: 'TOST/SİMİT', isJug: false },
  ];
  racks.forEach((r) => {
    const rx = r.col * TILE_SIZE;
    const ry = 2.0 * TILE_SIZE;
    px(ctx, rx + 4, ry + 10, 80, 48, 'rgba(0,0,0,0.24)');
    px(ctx, rx, ry, 80, 48, '#5c3f26');
    px(ctx, rx + 4, ry + 4, 72, 18, '#855c38');
    px(ctx, rx + 4, ry + 26, 72, 18, '#7a5230');
    for (let j = 0; j < 4; j++) {
      if (r.isJug) {
        px(ctx, rx + 7 + j * 17, ry + 6, 13, 14, '#3ea4db');
        px(ctx, rx + 9 + j * 17, ry + 8, 3, 8, '#a8e6ff');
        px(ctx, rx + 7 + j * 17, ry + 28, 13, 14, '#2b88bd');
      } else {
        px(ctx, rx + 7 + j * 17, ry + 7, 13, 12, r.color);
        px(ctx, rx + 7 + j * 17, ry + 29, 13, 12, j % 2 === 0 ? r.color : '#c79b65');
      }
    }
    px(ctx, rx + 4, ry - 14, 72, 12, '#1f2b36');
    ctx.fillStyle = '#fdf9f0';
    ctx.font = 'bold 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(r.label, rx + 40, ry - 5);
  });

  // Central Prep, Ice & Wholesale Counter
  const px1 = 5.2 * TILE_SIZE;
  const py1 = 5.6 * TILE_SIZE;
  px(ctx, px1 + 4, py1 + 8, 5.6 * TILE_SIZE, 42, 'rgba(0,0,0,0.25)');
  px(ctx, px1, py1, 5.6 * TILE_SIZE, 40, '#6e4c2e');
  px(ctx, px1 + 4, py1 + 4, 5.6 * TILE_SIZE - 8, 22, '#dde7f0');
  px(ctx, px1 + 12, py1 + 7, 36, 16, '#8ecae6'); // ice box
  px(ctx, px1 + 60, py1 + 6, 26, 18, '#c89d3c'); // brass register
  px(ctx, px1 + 104, py1 + 8, 34, 15, '#f4d35e'); // prep tray

  // Extra stacked pallets on left & right walls
  px(ctx, 1.5 * TILE_SIZE, 7.6 * TILE_SIZE, 54, 42, '#8c5e35');
  px(ctx, 1.5 * TILE_SIZE + 6, 7.6 * TILE_SIZE + 6, 18, 18, '#3ea4db');
  px(ctx, 1.5 * TILE_SIZE + 28, 7.6 * TILE_SIZE + 6, 18, 18, '#3ea4db');
  px(ctx, 12.6 * TILE_SIZE, 7.6 * TILE_SIZE, 54, 42, '#8c5e35');
  px(ctx, 12.6 * TILE_SIZE + 6, 7.6 * TILE_SIZE + 6, 42, 16, '#e9c46a');

  ctx.fillStyle = '#fdf9f0';
  ctx.font = 'bold 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TOPTAN STOK & HAZIRLIK TEZGÂHI', 8 * TILE_SIZE, py1 + 58);
  return c;
}

function buildPalm(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(64, 72);
  px(ctx, 20, 62, 26, 8, 'rgba(60,40,20,0.22)');
  px(ctx, 28, 48, 8, 16, '#7a5230');
  px(ctx, 29, 36, 7, 14, '#8f6239');
  px(ctx, 30, 22, 7, 16, '#a37245');
  px(ctx, 4, 16, 26, 8, '#2b6e44');
  px(ctx, 34, 16, 26, 8, '#2b6e44');
  px(ctx, 8, 8, 24, 10, '#3e8e55');
  px(ctx, 32, 8, 24, 10, '#3e8e55');
  px(ctx, 16, 2, 32, 10, '#52a866');
  return c;
}

function buildPine(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(48, 56);
  px(ctx, 16, 48, 16, 6, 'rgba(30,45,30,0.2)');
  px(ctx, 21, 36, 6, 14, '#6e4c2e');
  px(ctx, 8, 26, 32, 12, '#2d6a4f');
  px(ctx, 12, 16, 24, 12, '#3c855d');
  px(ctx, 16, 6, 16, 12, '#52a36e');
  return c;
}

function buildSunbed(dirty: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 34);
  px(ctx, 2, 24, 40, 8, 'rgba(95,68,35,0.28)');
  px(ctx, 4, 8, 36, 18, '#8a5d34');
  px(ctx, 6, 10, 32, 14, dirty ? '#cbbba2' : '#f7f4ec');
  px(ctx, 10, 10, 6, 14, dirty ? '#8f8473' : '#4ea8de');
  px(ctx, 20, 10, 6, 14, dirty ? '#8f8473' : '#4ea8de');
  px(ctx, 30, 10, 6, 14, dirty ? '#8f8473' : '#4ea8de');
  if (dirty) {
    px(ctx, 18, 12, 10, 8, '#d95c48');
    px(ctx, 30, 16, 6, 6, '#e9c46a');
  }
  return c;
}

function buildUmbrella(pal: string[]): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(48, 48);
  px(ctx, 22, 30, 6, 16, 'rgba(0,0,0,0.18)');
  px(ctx, 8, 10, 32, 20, pal[0]);
  px(ctx, 4, 14, 40, 12, pal[0]);
  px(ctx, 12, 6, 24, 28, pal[0]);
  px(ctx, 16, 6, 8, 28, pal[1]);
  px(ctx, 30, 10, 6, 20, pal[1]);
  px(ctx, 8, 28, 32, 4, pal[2]);
  px(ctx, 22, 16, 4, 4, '#6e4c2e');
  return c;
}

function buildStall(type: ProductType): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(80, 64);
  const themes: Record<ProductType, { a1: string; a2: string; accent: string; sign: string }> = {
    water: { a1: '#3ea4db', a2: '#f4fbff', accent: '#1d6491', sign: 'SU TEZGÂHI' },
    lemonade: { a1: '#f2c94c', a2: '#fffaf0', accent: '#2a9d8f', sign: 'LİMONATA' },
    icecream: { a1: '#e8828e', a2: '#fff7f8', accent: '#4ea8de', sign: 'DONDURMA' },
    toast: { a1: '#52b788', a2: '#f7fbf8', accent: '#e9c46a', sign: 'TOST/SİMİT' },
  };
  const t = themes[type];
  px(ctx, 6, 52, 68, 10, 'rgba(60,40,20,0.28)');
  px(ctx, 8, 24, 64, 32, '#8c5e35');
  px(ctx, 4, 36, 72, 10, '#deb887');
  px(ctx, 12, 20, 56, 16, '#2d241e');
  if (type === 'water') {
    for (let i = 0; i < 3; i++) px(ctx, 18 + i * 16, 22, 10, 14, '#48b2e8');
  } else if (type === 'lemonade') {
    px(ctx, 20, 24, 14, 12, '#f9dc5c');
    px(ctx, 44, 24, 14, 12, '#f2c94c');
  } else if (type === 'icecream') {
    px(ctx, 20, 24, 14, 12, '#ffccd5');
    px(ctx, 40, 24, 16, 12, '#bde0fe');
  } else {
    px(ctx, 20, 24, 18, 12, '#e9c46a');
    px(ctx, 44, 24, 16, 12, '#c98863');
  }
  for (let i = 0; i < 8; i++) {
    px(ctx, 2 + i * 9.5, 6, 10, 14, i % 2 === 0 ? t.a1 : t.a2);
    px(ctx, 2 + i * 9.5, 18, 10, 4, i % 2 === 0 ? t.accent : '#dfd8c8');
  }
  px(ctx, 14, 0, 52, 10, '#2b221b');
  px(ctx, 16, 1, 48, 8, '#faf4e6');
  ctx.fillStyle = '#183647';
  ctx.font = 'bold 7px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(t.sign, 40, 7.5);
  return c;
}

function buildUnbuiltStall(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(80, 64);
  px(ctx, 6, 36, 68, 24, 'rgba(130,96,58,0.35)');
  for (let x = 8; x < 72; x += 8) {
    px(ctx, x, 36, 5, 2, '#f5e6c8');
    px(ctx, x, 58, 5, 2, '#f5e6c8');
  }
  px(ctx, 36, 18, 6, 28, '#7a5230');
  px(ctx, 16, 10, 48, 16, '#5c3c20');
  px(ctx, 18, 12, 44, 12, '#e9c46a');
  ctx.fillStyle = '#2d1e12';
  ctx.font = 'bold 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('+ KUR', 40, 21);
  return c;
}

interface CustomerVariantDef {
  skin: string;
  hair: string;
  top: string;
  bot: string;
  hat: string; // '' = bare hair
}

// Original outlineless NPC palettes sampled from image_b3dd42de.png
const CUSTOMER_VARIANTS: CustomerVariantDef[] = [
  { skin: '#efc096', hair: '#824f3c', top: '#d967b2', bot: '#4b4c62', hat: '#f0dbb3' }, // Cream hat + lavender shirt
  { skin: '#efc096', hair: '#553a27', top: '#e97858', bot: '#35515a', hat: '#edcd61' }, // Yellow hat + coral-orange shirt
  { skin: '#e6b38a', hair: '#33251c', top: '#f5a767', bot: '#3a5e82', hat: '' },        // Bare hair + warm amber shirt
  { skin: '#f3cba5', hair: '#553a27', top: '#9c5f9b', bot: '#2b546b', hat: '#f0dbb3' }, // Cream hat + plum shirt
];

const customerCache = new Map<string, HTMLCanvasElement>();
const swimCache = new Map<string, HTMLCanvasElement>();
const lyingCache = new Map<string, HTMLCanvasElement>();
const storekeeperCache: HTMLCanvasElement[] = [];

function bakeCustomerFrame(variantIdx: number, dir: FacingDir, frame: number): HTMLCanvasElement {
  const vIdx = ((variantIdx % CUSTOMER_VARIANTS.length) + CUSTOMER_VARIANTS.length) % CUSTOMER_VARIANTS.length;
  const key = `orig_${vIdx}_${dir}_${frame}`;
  const cached = customerCache.get(key);
  if (cached) return cached;

  const v = CUSTOMER_VARIANTS[vIdx];
  const skinShade = shadeHex(v.skin, 0.9);
  const topStripe = shadeHex(v.top, 1.24);
  const eye = '#24201c';

  const [c, ctx] = makeCanvas(20, 26);

  const bob = frame === 1 ? 1 : frame === 2 || frame === 4 ? -1 : 0;
  const lStep = frame === 2 ? -1 : frame === 4 ? 1 : 0;
  const rStep = frame === 2 ? 1 : frame === 4 ? -1 : 0;

  const cx = 10;
  const topY = 5 + bob;
  const isSide = dir === 'left' || dir === 'right';

  if (isSide) {
    px(ctx, cx - 2 + rStep, topY + 16, 4, 3, shadeHex(v.bot, 0.88));
    px(ctx, cx - 2 + lStep, topY + 16, 4, 3, v.bot);
    px(ctx, cx - 4, topY + 13, 8, 3, v.bot);
    px(ctx, cx - 4, topY + 8, 8, 1, topStripe);
    px(ctx, cx - 4, topY + 9, 8, 4, v.top);
    px(ctx, cx - 1, topY + 9 + lStep, 2, 2, v.skin);
  } else {
    px(ctx, cx - 5, topY + 16 + lStep, 4, 3, v.bot);
    px(ctx, cx + 1, topY + 16 + rStep, 4, 3, shadeHex(v.bot, 0.92));
    px(ctx, cx - 5, topY + 13, 10, 3, v.bot);
    px(ctx, cx - 5, topY + 8, 10, 1, topStripe);
    px(ctx, cx - 5, topY + 9, 10, 4, v.top);
    px(ctx, cx - 6, topY + 9 + lStep, 1, 3, v.skin);
    px(ctx, cx + 5, topY + 9 + rStep, 1, 3, skinShade);
  }

  if (dir === 'up') {
    px(ctx, cx - 5, topY + 3, 10, 4, v.hair);
    px(ctx, cx - 4, topY + 7, 8, 1, skinShade);
  } else if (isSide) {
    px(ctx, cx - 4, topY + 3, 8, 5, v.skin);
    if (dir === 'right') {
      px(ctx, cx - 4, topY + 3, 3, 4, v.hair);
      px(ctx, cx + 2, topY + 5, 1, 1, eye);
    } else {
      px(ctx, cx + 1, topY + 3, 3, 4, v.hair);
      px(ctx, cx - 3, topY + 5, 1, 1, eye);
    }
  } else {
    px(ctx, cx - 5, topY + 3, 10, 5, v.skin);
    px(ctx, cx - 5, topY + 3, 10, 1, v.hair);
    px(ctx, cx - 3, topY + 5, 1, 1, eye);
    px(ctx, cx + 2, topY + 5, 1, 1, eye);
  }

  if (v.hat) {
    if (isSide) {
      px(ctx, cx - 5, topY + 1, 10, 2, v.hat);
    } else {
      px(ctx, cx - 6, topY + 1, 12, 2, v.hat);
    }
  }

  customerCache.set(key, c);
  return c;
}

function bakeSwimmingFrame(variantIdx: number, frame: number): HTMLCanvasElement {
  const vIdx = ((variantIdx % CUSTOMER_VARIANTS.length) + CUSTOMER_VARIANTS.length) % CUSTOMER_VARIANTS.length;
  const key = `orig_${vIdx}_${frame}`;
  const cached = swimCache.get(key);
  if (cached) return cached;

  const v = CUSTOMER_VARIANTS[vIdx];
  const [c, ctx] = makeCanvas(20, 18);
  const bob = frame === 1 ? 1 : 0;

  px(ctx, 5, 9 + bob, 10, 4, v.top);
  px(ctx, 4, 10 + (frame === 1 ? 0 : 1), 1, 2, v.skin);
  px(ctx, 15, 10 + (frame === 1 ? 1 : 0), 1, 2, shadeHex(v.skin, 0.9));
  px(ctx, 5, 4 + bob, 10, 5, v.skin);
  px(ctx, 5, 4 + bob, 10, 1, v.hair);
  px(ctx, 7, 6 + bob, 1, 1, '#24201c');
  px(ctx, 12, 6 + bob, 1, 1, '#24201c');
  if (v.hat) px(ctx, 4, 2 + bob, 12, 2, v.hat);
  ctx.fillStyle = 'rgba(235, 250, 255, 0.85)';
  ctx.fillRect(3, 12 + bob, 14, 2);
  ctx.fillStyle = 'rgba(130, 214, 232, 0.55)';
  ctx.fillRect(5, 14 + bob, 10, 1);

  swimCache.set(key, c);
  return c;
}

function bakeLyingFrame(variantIdx: number, frame: number): HTMLCanvasElement {
  const vIdx = ((variantIdx % CUSTOMER_VARIANTS.length) + CUSTOMER_VARIANTS.length) % CUSTOMER_VARIANTS.length;
  const key = `orig_${vIdx}_${frame}`;
  const cached = lyingCache.get(key);
  if (cached) return cached;

  const v = CUSTOMER_VARIANTS[vIdx];
  const breath = frame === 1 ? -1 : 0;
  const [c, ctx] = makeCanvas(24, 16);

  px(ctx, 2, 6, 5, 4, v.skin);
  px(ctx, 6, 5, 5, 6, v.bot);
  px(ctx, 11, 5 + breath, 5, 6 - breath, v.top);
  px(ctx, 16, 5, 5, 5, v.skin);
  px(ctx, 19, 5, 2, 5, v.hair);
  if (v.hat) px(ctx, 16, 3, 6, 2, v.hat);

  lyingCache.set(key, c);
  return c;
}

function bakeStorekeeperFrame(frame: number): HTMLCanvasElement {
  if (storekeeperCache[frame]) return storekeeperCache[frame];
  const [c, ctx] = makeCanvas(20, 26);
  const bob = frame === 1 ? 1 : 0;
  const cx = 10;
  const topY = 3 + bob;

  px(ctx, cx - 5, topY + 18, 4, 3, '#2b546b');
  px(ctx, cx + 1, topY + 18, 4, 3, '#24485c');
  px(ctx, cx - 5, topY + 14, 10, 4, '#29485c');
  px(ctx, cx - 3, topY + 14, 6, 4, '#f9f3e5');

  px(ctx, cx - 5, topY + 11, 10, 3, '#3a6f8f');
  px(ctx, cx - 5, topY + 12, 10, 1, '#6fa0bd');
  px(ctx, cx - 6, topY + 11, 1, 3, '#e6b28a');
  px(ctx, cx + 5, topY + 11, 1, 3, '#d19b71');

  px(ctx, cx - 5, topY + 6, 10, 5, '#e6b28a');
  px(ctx, cx - 3, topY + 8, 1, 1, '#24201c');
  px(ctx, cx + 2, topY + 8, 1, 1, '#24201c');
  px(ctx, cx - 2, topY + 9, 4, 1, '#4a3020');
  px(ctx, cx - 4, topY, 8, 1, '#1d344e');
  px(ctx, cx - 5, topY + 1, 10, 2, '#1d344e');
  px(ctx, cx - 5, topY + 3, 10, 1, '#f2c94c');
  px(ctx, cx - 5, topY + 4, 10, 2, '#15273b');

  storekeeperCache[frame] = c;
  return c;
}

function buildProductBubble(product: ProductType): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(16, 17);
  // Crisp wood-framed cream micro-bubble with tail
  px(ctx, 1, 0, 14, 14, '#2b1e14');
  px(ctx, 2, 1, 12, 12, '#faf3e3');
  px(ctx, 2, 1, 12, 1, '#e8c468');
  px(ctx, 6, 13, 4, 2, '#2b1e14');
  px(ctx, 7, 13, 2, 1, '#faf3e3');

  if (product === 'water') {
    px(ctx, 7, 3, 2, 2, '#2a86b5');
    px(ctx, 6, 5, 4, 2, '#3ea4db');
    px(ctx, 5, 7, 6, 3, '#2a86b5');
    px(ctx, 6, 10, 4, 1, '#1f6488');
    px(ctx, 6, 6, 1, 2, '#a8e6ff');
  } else if (product === 'lemonade') {
    px(ctx, 5, 5, 6, 6, '#f2c94c');
    px(ctx, 6, 6, 4, 4, '#ffe880');
    px(ctx, 5, 5, 6, 1, '#fff8cf');
    px(ctx, 8, 2, 1, 3, '#d95c48'); // straw
    px(ctx, 9, 2, 2, 1, '#2a9d8f');
  } else if (product === 'icecream') {
    px(ctx, 6, 8, 4, 3, '#d49a5a');
    px(ctx, 7, 11, 2, 1, '#b57b3d');
    px(ctx, 5, 4, 6, 4, '#e8828e');
    px(ctx, 6, 3, 4, 1, '#ffccd5');
    px(ctx, 6, 5, 1, 1, '#fff0f3');
  } else {
    px(ctx, 4, 5, 8, 5, '#c97e38');
    px(ctx, 5, 6, 6, 3, '#f2c94c');
    px(ctx, 6, 7, 4, 1, '#d95c48');
    px(ctx, 5, 5, 1, 1, '#faf3e3');
    px(ctx, 9, 5, 1, 1, '#faf3e3');
  }
  return c;
}

function buildMoodDot(kind: 'happy' | 'warn' | 'urgent' | 'relax'): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(11, 11);
  const bg = kind === 'happy' ? '#52b788' : kind === 'warn' ? '#f2a83c' : kind === 'urgent' ? '#e05252' : '#f2c94c';
  px(ctx, 1, 1, 9, 9, '#2b1e14');
  px(ctx, 2, 2, 7, 7, bg);
  px(ctx, 2, 2, 7, 1, shadeHex(bg, 1.25));
  if (kind === 'relax') {
    // Tiny serene sun/smile pixel icon
    px(ctx, 3, 4, 1, 1, '#2b1e14');
    px(ctx, 7, 4, 1, 1, '#2b1e14');
    px(ctx, 4, 7, 3, 1, '#2b1e14');
    px(ctx, 3, 6, 1, 1, '#2b1e14');
    px(ctx, 7, 6, 1, 1, '#2b1e14');
  } else if (kind === 'happy') {
    px(ctx, 3, 4, 1, 1, '#1d2b24');
    px(ctx, 7, 4, 1, 1, '#1d2b24');
    px(ctx, 4, 6, 3, 1, '#1d2b24');
  } else if (kind === 'warn') {
    px(ctx, 3, 4, 1, 1, '#2b1e14');
    px(ctx, 7, 4, 1, 1, '#2b1e14');
    px(ctx, 4, 7, 3, 1, '#2b1e14');
  } else {
    // Crisp exclamation mark for urgent wait
    px(ctx, 5, 3, 1, 3, '#ffffff');
    px(ctx, 5, 7, 1, 1, '#ffffff');
  }
  return c;
}

export function createSpriteAtlas(): SpriteAtlas {
  const beachBase = buildBeachBase();
  const rooms: Record<Exclude<AreaId, 'beach'>, HTMLCanvasElement> = {
    home: buildHomeOfficeRoom(),
    storage: buildStorageRoom(),
  };
  const palm = buildPalm();
  const pine = buildPine();
  const sunbedEmpty = buildSunbed(false);
  const sunbedDirty = buildSunbed(true);
  const umbrellas = [
    buildUmbrella(['#2a86b5', '#f8f4e8', '#1f6488']),
    buildUmbrella(['#d95c48', '#f8f2e4', '#a83c2c']),
    buildUmbrella(['#e5b53a', '#f9f5e8', '#b8861e']),
  ];
  const stalls: Record<ProductType, HTMLCanvasElement> = {
    water: buildStall('water'),
    lemonade: buildStall('lemonade'),
    icecream: buildStall('icecream'),
    toast: buildStall('toast'),
  };
  const stallUnbuilt = buildUnbuiltStall();

  const [boat, bctx] = makeCanvas(64, 32);
  px(bctx, 4, 22, 56, 8, 'rgba(10,35,55,0.28)');
  px(bctx, 4, 14, 50, 10, '#f4efe6');
  px(bctx, 50, 12, 10, 10, '#f4efe6');
  px(bctx, 6, 20, 46, 5, '#2a86b5');
  px(bctx, 6, 16, 48, 3, '#d95c48');
  px(bctx, 22, 2, 2, 12, '#6e4c2e');
  px(bctx, 24, 2, 12, 8, '#faf6ee');

  const [trashIcon, tctx] = makeCanvas(16, 16);
  px(tctx, 4, 6, 8, 8, '#d95c48');
  px(tctx, 6, 3, 4, 3, '#e9c46a');
  px(tctx, 2, 10, 4, 4, '#f8f4e8');
  applyPixelOutline(trashIcon);

  const [buoy, buctx] = makeCanvas(16, 16);
  px(buctx, 2, 6, 12, 6, '#d95c48');
  px(buctx, 5, 4, 6, 10, '#d95c48');
  px(buctx, 5, 7, 6, 4, '#f8f4e8');
  applyPixelOutline(buoy);

  // Pre-baked crisp mini status bubbles
  const productBubbles: Record<ProductType, HTMLCanvasElement> = {
    water: buildProductBubble('water'),
    lemonade: buildProductBubble('lemonade'),
    icecream: buildProductBubble('icecream'),
    toast: buildProductBubble('toast'),
  };
  const moodHappy = buildMoodDot('happy');
  const moodWarn = buildMoodDot('warn');
  const moodUrgent = buildMoodDot('urgent');
  const relaxDot = buildMoodDot('relax');

  // Pre-bake storekeeper 2-frame idle animation
  bakeStorekeeperFrame(0);
  bakeStorekeeperFrame(1);

  const drawCustomer: SpriteAtlas['drawCustomer'] = (
    ctx,
    x,
    y,
    variant,
    dir,
    animTime,
    isMoving,
    swimming,
    lyingDown
  ) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (lyingDown) {
      const f = Math.floor(animTime * 1.4 + variant) % 2;
      const spr = bakeLyingFrame(variant, f);
      ctx.drawImage(spr, ix - 12, iy - 9);
      return;
    }
    if (swimming) {
      const f = Math.floor(animTime * 2.8 + variant) % 2;
      const spr = bakeSwimmingFrame(variant, f);
      ctx.drawImage(spr, ix - 10, iy - 12);
      return;
    }
    const frame = isMoving ? 2 + (Math.floor(animTime * 8 + variant) % 4) : Math.floor(animTime * 1.8 + variant) % 2;
    const spr = bakeCustomerFrame(variant, dir, frame);
    // Soft oval ground shadow
    ctx.fillStyle = 'rgba(32, 36, 28, 0.22)';
    ctx.fillRect(ix - 7, iy - 2, 14, 4);
    ctx.fillRect(ix - 5, iy - 3, 10, 6);
    ctx.drawImage(spr, ix - 10, iy - 24);
  };

  const drawStorekeeper: SpriteAtlas['drawStorekeeper'] = (ctx, x, y, animTime) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const f = Math.floor(animTime * 1.8) % 2;
    ctx.fillStyle = 'rgba(32, 36, 28, 0.24)';
    ctx.fillRect(ix - 7, iy - 2, 14, 4);
    ctx.fillRect(ix - 5, iy - 3, 10, 6);
    ctx.drawImage(bakeStorekeeperFrame(f), ix - 10, iy - 24);
  };

  const drawQueueBadge: SpriteAtlas['drawQueueBadge'] = (ctx, x, y, product, patienceRatio, isFront) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const r = Math.max(0, Math.min(1, patienceRatio));

    if (isFront && product) {
      ctx.drawImage(productBubbles[product], ix - 8, iy - 19);
      // Clean 2px patience bar tucked directly beneath bubble
      const bw = 14;
      px(ctx, ix - 7, iy - 2, bw, 3, '#2b1e14');
      const col = r > 0.55 ? '#52b788' : r > 0.28 ? '#f2a83c' : '#e05252';
      px(ctx, ix - 6, iy - 1, Math.max(1, Math.round((bw - 2) * r)), 1, col);
      return;
    }

    const icon = r > 0.58 ? moodHappy : r > 0.3 ? moodWarn : moodUrgent;
    ctx.drawImage(icon, ix - 5, iy - 12);
  };

  const drawRelaxBadge: SpriteAtlas['drawRelaxBadge'] = (ctx, x, y, product, wantsDrink, mood, elapsed) => {
    const ix = Math.floor(x);
    const bob = Math.round(Math.sin(elapsed * 2.2 + ix * 0.1) * 1);
    const iy = Math.floor(y) + bob;
    if (wantsDrink && product) {
      ctx.drawImage(productBubbles[product], ix - 8, iy - 16);
    } else if (mood >= 65) {
      ctx.drawImage(relaxDot, ix - 5, iy - 11);
    }
  };

  return {
    beachBase,
    rooms,
    palm,
    pine,
    sunbedEmpty,
    sunbedDirty,
    umbrellas,
    stalls,
    stallUnbuilt,
    boat,
    trashIcon,
    buoy,
    drawCustomer,
    drawStorekeeper,
    drawQueueBadge,
    drawRelaxBadge,
  };
}
