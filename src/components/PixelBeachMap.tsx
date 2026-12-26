import React, { useEffect, useRef } from 'react';
import {
  BEACH_BUILDINGS,
  BEACH_COLS,
  BEACH_ROWS,
  BOARDWALK_ROW_END,
  BOARDWALK_ROW_START,
  DUNE_ROW_END,
  LIFEGUARD_TILE,
  PALM_POSITIONS,
  PINE_POSITIONS,
  PRODUCT_META,
  SAND_ROW_END,
  SAND_ROW_START,
  SEA_ROW_START,
  SHORE_ROW_START,
  SHOWER_TILE,
  TILE_SIZE,
} from '../constants';
import { MinimapEntity, StallEntity, SunbedSlot } from '../types';

const MAP_SCALE = 10; // 10px per tile -> 360x240 crisp pixel map
const MAP_W = BEACH_COLS * MAP_SCALE; // 360
const MAP_H = BEACH_ROWS * MAP_SCALE; // 240

function hash2(x: number, y: number, s: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

let cachedBaseCanvas: HTMLCanvasElement | null = null;

function getStaticPixelMapBase(): HTMLCanvasElement {
  if (cachedBaseCanvas) return cachedBaseCanvas;

  const canvas = document.createElement('canvas');
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const s = MAP_SCALE;

  // 1. Tile terrain base with pixel texture
  for (let row = 0; row < BEACH_ROWS; row++) {
    for (let col = 0; col < BEACH_COLS; col++) {
      const tx = col * s;
      const ty = row * s;
      const r = hash2(col, row, 3);

      if (row <= DUNE_ROW_END) {
        // Textured coastal grass & pine dune ridge
        ctx.fillStyle = r > 0.65 ? '#5d9148' : r > 0.3 ? '#4f803c' : '#457134';
        ctx.fillRect(tx, ty, s, s);
        if (r > 0.55) {
          ctx.fillStyle = '#73ab59';
          ctx.fillRect(tx + 2, ty + 2, 2, 2);
          ctx.fillRect(tx + 6, ty + 5, 2, 2);
        }
        if (r > 0.85) {
          ctx.fillStyle = '#f2d374';
          ctx.fillRect(tx + 4, ty + 3, 2, 2);
        }
        if (row === DUNE_ROW_END) {
          ctx.fillStyle = '#d4b880';
          ctx.fillRect(tx, ty + s - 3, s, 3);
        }
      } else if (row >= BOARDWALK_ROW_START && row <= BOARDWALK_ROW_END) {
        // Planked boardwalk timber
        ctx.fillStyle = r > 0.5 ? '#bd8a55' : '#ae7b49';
        ctx.fillRect(tx, ty, s, s);
        ctx.fillStyle = '#7c532e';
        ctx.fillRect(tx, ty + 3, s, 1);
        ctx.fillRect(tx, ty + 7, s, 1);
        if (row === BOARDWALK_ROW_END) {
          ctx.fillStyle = '#654122';
          ctx.fillRect(tx, ty + s - 2, s, 2);
        }
      } else if (row >= SAND_ROW_START && row <= SAND_ROW_END) {
        // Golden sand with subtle grain & ripple lines
        ctx.fillStyle = r > 0.65 ? '#edd39e' : r > 0.3 ? '#e7c98f' : '#e0be82';
        ctx.fillRect(tx, ty, s, s);
        if (r > 0.45) {
          ctx.fillStyle = '#f6e3ba';
          ctx.fillRect(tx + 1, ty + 3, 5, 1);
          ctx.fillStyle = '#d1ae6f';
          ctx.fillRect(tx + 2, ty + 4, 4, 1);
        }
        if (r > 0.82) {
          ctx.fillStyle = '#c8a363';
          ctx.fillRect(tx + 6, ty + 7, 2, 1);
        }
      } else if (row >= SHORE_ROW_START && row < SEA_ROW_START) {
        // Wet shore transitioning to shallow turquoise
        if (row === SHORE_ROW_START) {
          ctx.fillStyle = '#d1b077';
          ctx.fillRect(tx, ty, s, 6);
          ctx.fillStyle = '#97c9c6';
          ctx.fillRect(tx, ty + 6, s, 4);
        } else {
          ctx.fillStyle = '#5ebcc5';
          ctx.fillRect(tx, ty, s, 6);
          ctx.fillStyle = '#3da3b5';
          ctx.fillRect(tx, ty + 6, s, 4);
        }
      } else {
        // Layered Aegean sea depths
        const depth = row - SEA_ROW_START;
        const seaColors = ['#349db3', '#2989a6', '#217596', '#196285', '#155273', '#114461'];
        ctx.fillStyle = seaColors[Math.min(depth, seaColors.length - 1)];
        ctx.fillRect(tx, ty, s, s);
        if (r > 0.65) {
          ctx.fillStyle = 'rgba(220, 248, 255, 0.2)';
          ctx.fillRect(tx + 2, ty + 4, 4, 1);
        }
      }
    }
  }

  // 2. Wooden walkways leading down onto the sand
  for (const wc of [8, 16, 24]) {
    const wx = wc * s;
    for (let row = SAND_ROW_START; row <= SAND_ROW_END; row++) {
      const wy = row * s;
      ctx.fillStyle = '#b98854';
      ctx.fillRect(wx + 1, wy, s - 2, s);
      ctx.fillStyle = '#7c532e';
      ctx.fillRect(wx + 1, wy + 4, s - 2, 1);
      ctx.fillRect(wx + 1, wy + 9, s - 2, 1);
    }
  }

  // 3. Wooden dune fence line
  ctx.fillStyle = '#7e552e';
  ctx.fillRect(s, 2.7 * s, (BEACH_COLS - 2) * s, 2);

  // 4. Left wooden pier into the sea
  const pierX = Math.floor(3.3 * s);
  const pierY = SHORE_ROW_START * s;
  ctx.fillStyle = 'rgba(18, 42, 58, 0.35)';
  ctx.fillRect(pierX + 2, pierY + 2, 16, 5 * s);
  for (let py = pierY; py < pierY + 5 * s; py += 4) {
    ctx.fillStyle = (py / 4) % 2 === 0 ? '#a87b4f' : '#966b42';
    ctx.fillRect(pierX, py, 16, 3);
    ctx.fillStyle = '#634124';
    ctx.fillRect(pierX, py + 3, 16, 1);
  }
  // Pier mooring posts
  ctx.fillStyle = '#4e331b';
  ctx.fillRect(pierX - 1, pierY + 46, 3, 4);
  ctx.fillRect(pierX + 14, pierY + 46, 3, 4);

  // Little wooden rowboat next to pier
  ctx.fillStyle = '#d95c48';
  ctx.fillRect(Math.floor(5.1 * s), Math.floor(19.6 * s), 14, 7);
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(Math.floor(5.2 * s), Math.floor(19.7 * s), 12, 5);
  ctx.fillStyle = '#a87b4f';
  ctx.fillRect(Math.floor(5.4 * s), Math.floor(19.9 * s), 3, 3);
  ctx.fillRect(Math.floor(5.9 * s), Math.floor(19.9 * s), 3, 3);

  // Sea buoys
  ctx.fillStyle = '#f4f1de';
  [9, 15, 22, 29].forEach((bc) => {
    ctx.fillRect(bc * s, Math.floor(20.6 * s), 4, 4);
    ctx.fillStyle = '#e05742';
    ctx.fillRect(bc * s + 1, Math.floor(20.6 * s) + 1, 2, 2);
    ctx.fillStyle = '#f4f1de';
  });

  // 5. Foot-wash shower
  const shx = SHOWER_TILE.col * s;
  const shy = SHOWER_TILE.row * s;
  ctx.fillStyle = '#6ca7be';
  ctx.fillRect(shx + 1, shy + 2, 8, 6);
  ctx.fillStyle = '#d8e3e8';
  ctx.fillRect(shx + 4, shy, 2, 5);

  // 6. Volleyball court & Lifeguard tower
  const vx = 29 * s;
  const vy = 12 * s + 3;
  ctx.fillStyle = 'rgba(210, 174, 108, 0.55)';
  ctx.fillRect(vx, vy, 26, 20);
  ctx.fillStyle = '#f8f4e8';
  ctx.fillRect(vx, vy, 26, 1);
  ctx.fillRect(vx, vy + 19, 26, 1);
  ctx.fillStyle = '#5a3f26';
  ctx.fillRect(vx + 12, vy - 2, 2, 24);

  const lx = LIFEGUARD_TILE.col * s;
  const ly = LIFEGUARD_TILE.row * s;
  ctx.fillStyle = 'rgba(65,45,20,0.3)';
  ctx.fillRect(lx + 2, ly + 4, 14, 12);
  ctx.fillStyle = '#f6f2ea';
  ctx.fillRect(lx + 1, ly + 1, 13, 11);
  ctx.fillStyle = '#d95c48';
  ctx.fillRect(lx, ly - 1, 15, 5);
  ctx.fillRect(lx + 1, ly + 8, 13, 3);

  // Sandcastle
  const scx = Math.floor(3.5 * s);
  const scy = Math.floor(12.6 * s);
  ctx.fillStyle = '#d4af6e';
  ctx.fillRect(scx, scy, 9, 7);
  ctx.fillStyle = '#e8c98a';
  ctx.fillRect(scx + 2, scy - 2, 5, 5);
  ctx.fillStyle = '#d95c48';
  ctx.fillRect(scx + 4, scy - 5, 3, 2);

  // 7. Two enterable wooden buildings with pitched shingle roofs & door signs
  BEACH_BUILDINGS.forEach((b) => {
    const bx = b.col * s;
    const by = b.row * s;
    const bw = b.w * s;
    const bh = b.h * s;

    // Shadow
    ctx.fillStyle = 'rgba(42, 28, 14, 0.35)';
    ctx.fillRect(bx + 3, by + 4, bw, bh);

    // Pitched shingle roof
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(bx - 1, by - 1, bw + 2, Math.floor(bh * 0.56));
    // Roof highlight ridge
    ctx.fillStyle = 'rgba(255, 240, 200, 0.22)';
    ctx.fillRect(bx, by + 2, bw, 3);
    ctx.fillRect(bx, by + 9, bw, 2);
    // Shingle lines
    ctx.fillStyle = 'rgba(28, 16, 8, 0.24)';
    ctx.fillRect(bx - 1, by + 6, bw + 2, 1);
    ctx.fillRect(bx - 1, by + 13, bw + 2, 1);
    ctx.fillRect(bx - 1, by + 20, bw + 2, 2);

    // Wall facade
    ctx.fillStyle = b.wallColor;
    ctx.fillRect(bx, by + Math.floor(bh * 0.54), bw, Math.ceil(bh * 0.46));

    // Striped awning edge
    for (let ax = bx; ax < bx + bw; ax += 6) {
      ctx.fillStyle = Math.floor((ax - bx) / 6) % 2 === 0 ? b.accentColor : '#faf6ee';
      ctx.fillRect(ax, by + Math.floor(bh * 0.54) + 1, 6, 4);
    }

    // Door marker
    const dx = Math.floor(b.doorCol * s);
    const dy = by + bh - 12;
    ctx.fillStyle = '#4e3118';
    ctx.fillRect(dx, dy, 10, 12);
    ctx.fillStyle = b.id === 'storage' ? '#3ea4db' : '#f2c94c';
    ctx.fillRect(dx + 2, dy + 2, 6, 8);
    // Door welcome mat
    ctx.fillStyle = '#f7d86e';
    ctx.fillRect(dx + 1, by + bh, 8, 3);
  });

  // 8. Trees & Coastal Shrubs
  PINE_POSITIONS.forEach((p) => {
    const tx = Math.floor(p.col * s);
    const ty = Math.floor(p.row * s);
    ctx.fillStyle = 'rgba(22, 40, 18, 0.35)';
    ctx.fillRect(tx - 4, ty + 2, 10, 5);
    ctx.fillStyle = '#2e5d2d';
    ctx.fillRect(tx - 5, ty - 4, 10, 7);
    ctx.fillStyle = '#3f7b3b';
    ctx.fillRect(tx - 3, ty - 7, 7, 7);
    ctx.fillStyle = '#5fa152';
    ctx.fillRect(tx - 2, ty - 8, 4, 3);
  });

  // Extra decorative bushes on dune ridge
  [5, 8.5, 14.2, 21.4, 25.4, 29.8, 33.4].forEach((bc, i) => {
    const bx = Math.floor(bc * s);
    const by = Math.floor((1.6 + (i % 2) * 0.35) * s);
    ctx.fillStyle = '#366832';
    ctx.fillRect(bx, by, 7, 4);
    ctx.fillStyle = '#538e49';
    ctx.fillRect(bx + 1, by - 1, 5, 3);
  });

  PALM_POSITIONS.forEach((p) => {
    const px = Math.floor(p.col * s);
    const py = Math.floor(p.row * s);
    ctx.fillStyle = 'rgba(72, 52, 24, 0.25)';
    ctx.fillRect(px - 4, py + 1, 10, 4);
    ctx.fillStyle = '#7c532e';
    ctx.fillRect(px - 1, py - 4, 3, 6);
    ctx.fillStyle = '#3a803f';
    ctx.fillRect(px - 6, py - 7, 13, 4);
    ctx.fillRect(px - 4, py - 10, 9, 4);
    ctx.fillStyle = '#62b35d';
    ctx.fillRect(px - 3, py - 9, 6, 2);
  });

  cachedBaseCanvas = canvas;
  return canvas;
}

interface PixelBeachMapProps {
  stalls: StallEntity[];
  sunbeds: SunbedSlot[];
  minimap: MinimapEntity[];
  pendingOrders: number;
  expanded: boolean;
  className?: string;
}

const UMBRELLA_MAP_COLORS = ['#2a86b5', '#d95c48', '#e5b53a'];

const MINI_CUSTOMER_PALETTES = [
  { skin: '#f1c29b', hat: '#f4d35e', shirt: '#e76f51', bot: '#264653' },
  { skin: '#e0a97f', hat: '', shirt: '#2a9d8f', bot: '#f4f1de' },
  { skin: '#f5cfa8', hat: '#fff4d6', shirt: '#4ea8de', bot: '#e9c46a' },
  { skin: '#c98e64', hat: '', shirt: '#f4a261', bot: '#2b547e' },
  { skin: '#ecc09c', hat: '#f7d8b5', shirt: '#c762b0', bot: '#3d405b' },
  { skin: '#f4d0b2', hat: '#f2c94c', shirt: '#52b788', bot: '#1d3557' },
];

function drawMiniCustomer(ctx: CanvasRenderingContext2D, x: number, y: number, variantIdx: number) {
  const pal = MINI_CUSTOMER_PALETTES[variantIdx % MINI_CUSTOMER_PALETTES.length];
  // Soft shadow
  ctx.fillStyle = 'rgba(18, 12, 6, 0.32)';
  ctx.fillRect(x - 3, y + 2, 6, 2);
  // Thin dark outline silhouette
  ctx.fillStyle = '#1d140c';
  ctx.fillRect(x - 3, y - 6, 6, 9);
  // Head / hat
  if (pal.hat) {
    ctx.fillStyle = pal.hat;
    ctx.fillRect(x - 2, y - 6, 4, 2);
  }
  ctx.fillStyle = pal.skin;
  ctx.fillRect(x - 2, pal.hat ? y - 4 : y - 5, 4, pal.hat ? 2 : 3);
  // Swimwear / shirt
  ctx.fillStyle = pal.shirt;
  ctx.fillRect(x - 2, y - 2, 4, 3);
  // Shorts / legs
  ctx.fillStyle = pal.bot;
  ctx.fillRect(x - 2, y + 1, 4, 1);
}

function drawMiniPlayer(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Subtle golden glow halo so player pops on sand & boardwalk
  ctx.fillStyle = 'rgba(255, 224, 102, 0.36)';
  ctx.fillRect(x - 7, y - 8, 14, 14);
  ctx.fillStyle = 'rgba(255, 238, 150, 0.65)';
  ctx.fillRect(x - 6, y - 7, 12, 12);
  // Ground shadow
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(x - 4, y + 3, 8, 2);
  // Crisp dark outline
  ctx.fillStyle = '#1a1008';
  ctx.fillRect(x - 4, y - 8, 8, 12);
  ctx.fillRect(x - 3, y - 9, 6, 1);
  // Turquoise cap + yellow band + visor
  ctx.fillStyle = '#28a3b8';
  ctx.fillRect(x - 3, y - 8, 6, 2);
  ctx.fillRect(x - 2, y - 7, 6, 1);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(x - 3, y - 6, 6, 1);
  // Face + eyes
  ctx.fillStyle = '#f1c29b';
  ctx.fillRect(x - 2, y - 5, 4, 3);
  ctx.fillStyle = '#1a1008';
  ctx.fillRect(x - 1, y - 4, 1, 1);
  ctx.fillRect(x + 1, y - 4, 1, 1);
  // Coral t-shirt
  ctx.fillStyle = '#eb6e5b';
  ctx.fillRect(x - 3, y - 2, 6, 3);
  // Navy shorts + shoes
  ctx.fillStyle = '#29485c';
  ctx.fillRect(x - 2, y + 1, 4, 2);
  ctx.fillStyle = '#f8f4ec';
  ctx.fillRect(x - 2, y + 3, 2, 1);
  ctx.fillRect(x + 1, y + 3, 1, 1);
}

export const PixelBeachMap: React.FC<PixelBeachMapProps> = ({
  stalls,
  sunbeds,
  minimap,
  pendingOrders,
  expanded,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, MAP_W, MAP_H);

    // 1. Draw cached pixel terrain & architecture base
    ctx.drawImage(getStaticPixelMapBase(), 0, 0);

    // 2. Crisp wave foam strip along wet shore
    ctx.fillStyle = 'rgba(245, 253, 255, 0.85)';
    for (let x = 4; x < MAP_W - 4; x += 18) {
      const y = SHORE_ROW_START * MAP_SCALE + 6 + ((x / 18) % 2);
      ctx.fillRect(x, y, 11, 2);
      ctx.fillStyle = 'rgba(215, 246, 252, 0.55)';
      ctx.fillRect(x + 3, y + 6, 9, 1);
      ctx.fillStyle = 'rgba(245, 253, 255, 0.85)';
    }

    // 3. Sunbeds & umbrellas
    for (let i = 0; i < sunbeds.length; i++) {
      const sb = sunbeds[i];
      const sx = Math.floor((sb.x / TILE_SIZE) * MAP_SCALE);
      const sy = Math.floor((sb.y / TILE_SIZE) * MAP_SCALE);
      if (!sb.unlocked) {
        ctx.strokeStyle = 'rgba(255, 246, 218, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 5, sy - 3, 10, 6);
        continue;
      }
      // Lounger shadow + cushion
      ctx.fillStyle = 'rgba(70, 50, 22, 0.25)';
      ctx.fillRect(sx - 5, sy - 2, 11, 7);
      ctx.fillStyle = sb.needsCleanup || sb.hasTrash ? '#9b8d7a' : '#f4eee0';
      ctx.fillRect(sx - 5, sy - 3, 10, 6);
      // Colored umbrella top
      ctx.fillStyle = UMBRELLA_MAP_COLORS[sb.umbrellaColorIdx % UMBRELLA_MAP_COLORS.length];
      ctx.fillRect(sx - 4, sy - 7, 8, 5);
      ctx.fillStyle = '#fff9eb';
      ctx.fillRect(sx - 1, sy - 7, 2, 5);

      // Crisp pixel badge for dirty sunbed or collectible fee (positioned above umbrella right corner)
      if (sb.feeDue > 0 || sb.needsCleanup || sb.hasTrash) {
        ctx.fillStyle = '#24160a';
        ctx.fillRect(sx + 3, sy - 11, 6, 6);
        ctx.fillStyle = sb.feeDue > 0 ? '#f4d35e' : '#ef476f';
        ctx.fillRect(sx + 4, sy - 10, 4, 4);
      }
    }

    // 4. Stalls (water, lemonade, icecream, toast)
    for (let i = 0; i < stalls.length; i++) {
      const st = stalls[i];
      const sx = Math.floor((st.x / TILE_SIZE) * MAP_SCALE);
      const sy = Math.floor((st.y / TILE_SIZE) * MAP_SCALE);
      if (!st.built) {
        ctx.fillStyle = 'rgba(92, 60, 32, 0.35)';
        ctx.fillRect(sx - 9, sy - 5, 18, 10);
        ctx.strokeStyle = 'rgba(255, 240, 198, 0.72)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 9, sy - 5, 18, 10);
        continue;
      }
      const metaCol = PRODUCT_META[st.type].color;
      ctx.fillStyle = '#332215';
      ctx.fillRect(sx - 10, sy - 6, 20, 12);
      ctx.fillStyle = '#faf4e6';
      ctx.fillRect(sx - 9, sy - 5, 18, 10);
      ctx.fillStyle = metaCol;
      ctx.fillRect(sx - 9, sy - 5, 6, 10);
      ctx.fillRect(sx + 3, sy - 5, 6, 10);
      if (st.stock === 0) {
        ctx.fillStyle = '#24160a';
        ctx.fillRect(sx + 6, sy - 10, 6, 6);
        ctx.fillStyle = '#ef476f';
        ctx.fillRect(sx + 7, sy - 9, 4, 4);
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx + 8, sy - 8, 2, 2);
      }
    }

    // 5. Pending orders badge near pier (offset cleanly off walking path)
    if (pendingOrders > 0) {
      const ox = Math.floor(2.6 * MAP_SCALE);
      const oy = Math.floor(15.5 * MAP_SCALE);
      ctx.fillStyle = '#24160a';
      ctx.fillRect(ox - 5, oy - 5, 11, 11);
      ctx.fillStyle = '#f4d35e';
      ctx.fillRect(ox - 4, oy - 4, 9, 9);
      ctx.fillStyle = '#24160a';
      ctx.fillRect(ox - 1, oy - 2, 3, 3);
      ctx.fillRect(ox - 1, oy + 2, 3, 1);
    }

    // 6. Customers (tiny colorful pixel human figures)
    let custCounter = 0;
    for (let i = 0; i < minimap.length; i++) {
      const m = minimap[i];
      if (m.kind !== 'customer') continue;
      const cx = Math.floor(m.x * MAP_W);
      const cy = Math.floor(m.y * MAP_H);
      drawMiniCustomer(ctx, cx, cy, custCounter++);
    }

    // 7. Player marker (miniature male pixel character with cap, shirt & golden glow)
    for (let i = 0; i < minimap.length; i++) {
      const m = minimap[i];
      if (m.kind !== 'player') continue;
      const px = Math.floor(m.x * MAP_W);
      const py = Math.floor(m.y * MAP_H);
      drawMiniPlayer(ctx, px, py);
    }

    // 8. Crisp readable labels inside expanded map
    if (expanded) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 9px "IBM Plex Mono", monospace';
      BEACH_BUILDINGS.forEach((b) => {
        const lx = Math.floor((b.col + b.w * 0.5) * MAP_SCALE);
        const ly = Math.floor((b.row + 0.8) * MAP_SCALE);
        const txt = b.shortName;
        const tw = ctx.measureText(txt).width + 6;
        ctx.fillStyle = 'rgba(26, 17, 10, 0.88)';
        ctx.fillRect(Math.floor(lx - tw / 2), ly - 6, Math.ceil(tw), 11);
        ctx.fillStyle = '#fff3cf';
        ctx.fillText(txt, lx, ly);
      });

      // Tiny pier label
      ctx.fillStyle = 'rgba(18, 38, 52, 0.82)';
      ctx.fillRect(22, 174, 38, 10);
      ctx.fillStyle = '#cdeef8';
      ctx.font = 'bold 7px "IBM Plex Mono", monospace';
      ctx.fillText('İSKELE', 41, 179.5);
    }
  }, [stalls, sunbeds, minimap, pendingOrders, expanded]);

  return (
    <canvas
      ref={canvasRef}
      width={MAP_W}
      height={MAP_H}
      className={`pixel-canvas block rounded-lg border-2 border-[#78502c] ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
