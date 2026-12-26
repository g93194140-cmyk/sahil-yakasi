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
    animTime: number,
    isMoving: boolean,
    swimming: boolean,
    lyingDown: boolean
  ) => void;
  drawStorekeeper: (ctx: CanvasRenderingContext2D, x: number, y: number, animTime: number) => void;
}

// Always male (Erkek) player character with crisp hat, shirt, 4-dir walk & water jug/tray carrying pose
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
  const hat = HAT_COLORS[profile.hatColor];
  const outfit = OUTFIT_COLORS[profile.outfitColor];
  const stride = isMoving ? Math.sin(animTime * 11) * 2.6 : 0;
  const bob = isMoving ? Math.abs(Math.sin(animTime * 11)) * -2 : Math.sin(animTime * 3) * -0.5;

  ctx.save();
  ctx.translate(Math.floor(x), Math.floor(y));

  // Crisp oval drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-9, -2, 18, 6);

  const bx = -12;
  const by = -24 + bob;

  // Legs & beach sneakers
  px(ctx, bx + 6, by + 20 + stride, 4, 6, '#e5b28c');
  px(ctx, bx + 14, by + 20 - stride, 4, 6, '#e5b28c');
  px(ctx, bx + 5, by + 24 + stride, 6, 3, '#1b4965');
  px(ctx, bx + 13, by + 24 - stride, 6, 3, '#1b4965');

  // Boy coastal shorts & striped t-shirt
  px(ctx, bx + 4, by + 9, 16, 8, outfit.shirt);
  px(ctx, bx + 4, by + 12, 16, 2, 'rgba(255,255,255,0.45)');
  px(ctx, bx + 5, by + 16, 14, 5, outfit.overalls);
  // Crisp waist apron for beach host look
  px(ctx, bx + 8, by + 15, 8, 6, '#f8f4e8');

  // Arms
  if (carrying) {
    px(ctx, bx + 2, by + 2, 3, 10, '#f1c29b');
    px(ctx, bx + 19, by + 2, 3, 10, '#f1c29b');
  } else {
    px(ctx, bx + 2, by + 10 - stride * 0.5, 3, 7, '#f1c29b');
    px(ctx, bx + 19, by + 10 + stride * 0.5, 3, 7, '#f1c29b');
  }

  // Head
  px(ctx, bx + 6, by + 1, 12, 9, '#f1c29b');

  // Short dark hair
  px(ctx, bx + 5, by + 1, 14, 3, '#2d1e15');
  if (dir === 'up') {
    px(ctx, bx + 5, by + 2, 14, 7, '#2d1e15');
  } else {
    const ex = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
    px(ctx, bx + 8 + ex, by + 5, 2, 2, '#1d1e22');
    px(ctx, bx + 14 + ex, by + 5, 2, 2, '#1d1e22');
  }

  // Sporty coastal visor cap
  px(ctx, bx + 4, by - 5, 16, 6, hat.main);
  px(ctx, bx + 6, by - 6, 12, 2, hat.main);
  const visorX = dir === 'left' ? bx + 1 : dir === 'right' ? bx + 9 : bx + 4;
  px(ctx, visorX, by - 1, 14, 3, hat.dark);
  px(ctx, bx + 5, by - 2, 14, 1, hat.band);

  // Carried water damacana / tray crate
  if (carrying === 'water') {
    px(ctx, -6, by - 16, 12, 14, '#3ea4db');
    px(ctx, -4, by - 14, 3, 8, '#9be0ff');
    px(ctx, -3, by - 19, 6, 4, '#2171a6');
    px(ctx, -2, by - 19, 4, 2, '#f8f4e8');
  } else if (carrying) {
    const col =
      carrying === 'lemonade' ? '#f2c94c' : carrying === 'icecream' ? '#e8828e' : '#52b788';
    px(ctx, -9, by - 12, 18, 10, '#8f6239');
    px(ctx, -7, by - 10, 14, 6, '#c79b65');
    px(ctx, -5, by - 14, 10, 4, col);
  } else if (acting) {
    px(ctx, bx + 19, by + 8, 6, 4, '#ffe082');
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

const CUSTOMER_VARIANTS = [
  { skin: '#f1c29b', hair: '#4a2e1d', top: '#e76f51', bot: '#264653', hat: '#f4d35e' },
  { skin: '#e0a97f', hair: '#1d1d22', top: '#2a9d8f', bot: '#f4f1de', hat: '' },
  { skin: '#f5cfa8', hair: '#c98a3b', top: '#4ea8de', bot: '#e9c46a', hat: '#fff8eb' },
  { skin: '#c98e64', hair: '#231610', top: '#f4a261', bot: '#2b547e', hat: '' },
  { skin: '#ecc09c', hair: '#6d3528', top: '#d65db1', bot: '#3d405b', hat: '#f5e6c8' },
  { skin: '#f4d0b2', hair: '#3b2b20', top: '#52b788', bot: '#1d3557', hat: '#e9c46a' },
];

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

  const [buoy, buctx] = makeCanvas(16, 16);
  px(buctx, 2, 6, 12, 6, '#d95c48');
  px(buctx, 5, 4, 6, 10, '#d95c48');
  px(buctx, 5, 7, 6, 4, '#f8f4e8');

  const drawCustomer: SpriteAtlas['drawCustomer'] = (ctx, x, y, variant, animTime, isMoving, swimming, lyingDown) => {
    const v = CUSTOMER_VARIANTS[variant % CUSTOMER_VARIANTS.length];
    if (lyingDown) {
      px(ctx, x - 12, y - 6, 10, 8, v.bot);
      px(ctx, x - 4, y - 7, 10, 9, v.top);
      px(ctx, x + 6, y - 6, 7, 7, v.skin);
      return;
    }
    if (swimming) {
      const bob = Math.sin(animTime * 4 + variant) * 2;
      px(ctx, x - 10, y - 1 + bob, 22, 3, 'rgba(255,255,255,0.55)');
      px(ctx, x - 8, y - 5 + bob, 16, 6, v.top);
      px(ctx, x - 5, y - 12 + bob, 10, 8, v.skin);
      px(ctx, x - 5, y - 14 + bob, 10, 4, v.hair);
      return;
    }
    const stride = isMoving ? Math.sin(animTime * 9 + variant) * 2 : 0;
    const bob = isMoving ? Math.abs(Math.sin(animTime * 9 + variant)) * -1.5 : 0;
    const pxX = Math.floor(x - 10);
    const pxY = Math.floor(y - 22 + bob);
    px(ctx, x - 8, y - 2, 16, 5, 'rgba(0,0,0,0.2)');
    px(ctx, pxX + 5, pxY + 18 + stride, 4, 5, v.skin);
    px(ctx, pxX + 11, pxY + 18 - stride, 4, 5, v.skin);
    px(ctx, pxX + 4, pxY + 14, 12, 5, v.bot);
    px(ctx, pxX + 4, pxY + 8, 12, 7, v.top);
    px(ctx, pxX + 5, pxY + 1, 10, 8, v.skin);
    px(ctx, pxX + 5, pxY, 10, 3, v.hair);
    if (v.hat) px(ctx, pxX + 2, pxY - 2, 16, 3, v.hat);
  };

  const drawStorekeeper: SpriteAtlas['drawStorekeeper'] = (ctx, x, y, animTime) => {
    const bob = Math.sin(animTime * 3) * -1;
    const pxX = Math.floor(x - 12);
    const pxY = Math.floor(y - 24 + bob);
    px(ctx, x - 9, y - 2, 18, 6, 'rgba(0,0,0,0.25)');
    px(ctx, pxX + 5, pxY + 14, 14, 10, '#264653');
    px(ctx, pxX + 4, pxY + 9, 16, 8, '#3a6f8f');
    px(ctx, pxX + 7, pxY + 11, 10, 9, '#f4efe6');
    px(ctx, pxX + 6, pxY + 1, 12, 9, '#e6b28a');
    px(ctx, pxX + 5, pxY - 2, 14, 4, '#2c5d82');
    px(ctx, pxX + 8, pxY + 5, 2, 2, '#1d1e22');
    px(ctx, pxX + 14, pxY + 5, 2, 2, '#1d1e22');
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
  };
}
