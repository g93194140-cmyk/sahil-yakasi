import {
  BEACH_BUILDINGS,
  BEACH_LANTERNS,
  BEACH_W,
  MAX_FOAM,
  MAX_PARTICLES,
  MAX_POPUPS,
  MAX_RAIN,
  SHORE_ROW_START,
  TILE_SIZE,
} from './constants';
import { CloudProp, FloatingPopup, Particle, RainDrop, StallEntity, TimeOfDay, WaveFoam } from './types';

export class CoastalVFX {
  public particles: Particle[] = [];
  public popups: FloatingPopup[] = [];
  public foams: WaveFoam[] = [];
  public rain: RainDrop[] = [];
  public clouds: CloudProp[] = [];
  public shakeTime = 0;
  public shakeIntensity = 0;
  private screenShakeEnabled = true;
  private lightingEnabled = true;

  // Single pre-allocated offscreen night/evening lighting mask
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 640;
    this.lightCanvas.height = 360;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#fff',
        gravity: 0,
        kind: 'pixel',
      });
    }
    for (let i = 0; i < MAX_POPUPS; i++) {
      this.popups.push({
        active: false,
        x: 0,
        y: 0,
        vy: -24,
        life: 0,
        maxLife: 1.25,
        text: '',
        color: '#fff',
        scale: 1,
      });
    }
    for (let i = 0; i < MAX_FOAM; i++) {
      this.foams.push({
        active: true,
        x: (i / MAX_FOAM) * BEACH_W + (i % 3) * 12,
        y: SHORE_ROW_START * TILE_SIZE + 14 + (i % 2) * 18,
        w: 26 + (i % 4) * 12,
        phase: i * 0.65,
        speed: 1.25 + (i % 5) * 0.14,
      });
    }
    for (let i = 0; i < MAX_RAIN; i++) {
      this.rain.push({
        active: true,
        x: Math.random() * 1400,
        y: Math.random() * 900,
        len: 10 + Math.random() * 10,
        speed: 450 + Math.random() * 180,
      });
    }
    for (let i = 0; i < 8; i++) {
      this.clouds.push({
        x: (i / 8) * 1500,
        y: 44 + (i % 3) * 42,
        w: 96 + (i % 3) * 48,
        h: 24 + (i % 2) * 12,
        speed: 12 + (i % 4) * 5,
        alpha: 0.7 + (i % 3) * 0.08,
      });
    }
  }

  public setOptions(shake: boolean, lighting: boolean) {
    this.screenShakeEnabled = shake;
    this.lightingEnabled = lighting;
  }

  public triggerShake(intensity = 3.2, duration = 0.16) {
    if (!this.screenShakeEnabled) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public spawnPopup(x: number, y: number, text: string, color = '#ffe082', scale = 1) {
    // Enforce clean non-overlapping vertical stack inside pool cap
    const maxVisible = 6;
    let activeCount = 0;
    let oldestIdx = 0;
    let oldestLife = -1;
    let freeIdx = -1;

    // Push existing nearby active popups upward so text never overlaps
    for (let i = 0; i < this.popups.length; i++) {
      const p = this.popups[i];
      if (!p.active) {
        if (freeIdx === -1) freeIdx = i;
        continue;
      }
      activeCount++;
      if (p.life > oldestLife) {
        oldestLife = p.life;
        oldestIdx = i;
      }
      if (p.text === text && p.life < 0.25) {
        // Deduplicate instant identical popup spam
        p.life = 0;
        p.y = y;
        return;
      }
      if (Math.abs(p.x - x) < 76 && Math.abs(p.y - y) < 20) {
        p.y -= 18;
      }
    }

    const idx = activeCount >= maxVisible || freeIdx === -1 ? oldestIdx : freeIdx;
    const target = this.popups[idx];
    target.active = true;
    target.x = Math.floor(x);
    target.y = Math.floor(y);
    target.vy = -34;
    target.life = 0;
    target.maxLife = 0.92;
    target.text = text;
    target.color = color;
    target.scale = Math.min(1.05, Math.max(0.88, scale));
  }

  public spawnBurst(
    x: number,
    y: number,
    color: string,
    count = 8,
    speed = 55,
    kind: Particle['kind'] = 'pixel',
    gravity = 85
  ) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const ang = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.55 + Math.random() * 0.65);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 20;
        p.size = kind === 'spark' ? 4 : 3;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.3;
        p.color = color;
        p.gravity = gravity;
        p.kind = kind;
        spawned++;
      }
    }
  }

  public spawnEmote(x: number, y: number, kind: 'heart' | 'anger') {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = (Math.random() - 0.5) * 10;
        p.vy = -26;
        p.size = 6;
        p.life = 0;
        p.maxLife = 0.9;
        p.color = kind === 'heart' ? '#ef476f' : '#e63946';
        p.gravity = 0;
        p.kind = kind;
        return;
      }
    }
  }

  public spawnWaveRing(x: number, y: number) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = 0;
        p.vy = 0;
        p.size = 18;
        p.life = 0;
        p.maxLife = 0.5;
        p.color = '#5ce1e6';
        p.gravity = 0;
        p.kind = 'ring';
        return;
      }
    }
  }

  public update(dt: number, isStorm: boolean, viewW: number, viewH: number) {
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) {
        this.shakeTime = 0;
        this.shakeIntensity = 0;
      }
    }
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      if (p.kind === 'ring') p.size += dt * 195;
      else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.96;
    }
    const sm = isStorm ? 1.8 : 1.0;
    for (let i = 0; i < this.foams.length; i++) {
      this.foams[i].phase += dt * this.foams[i].speed * sm;
    }
    const cw = Math.max(viewW, 1280);
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.x += c.speed * dt;
      if (c.x - c.w > cw + 60) c.x = -c.w - 40;
    }
    if (isStorm && this.lightingEnabled) {
      const w = Math.max(viewW, 960);
      const h = Math.max(viewH, 600);
      for (let i = 0; i < this.rain.length; i++) {
        const r = this.rain[i];
        r.x -= r.speed * 0.24 * dt;
        r.y += r.speed * dt;
        if (r.y > h + 20 || r.x < -20) {
          r.x = Math.random() * (w + 160);
          r.y = -20 - Math.random() * 140;
        }
      }
    }
  }

  // Original animated pixel-art beach sunset & drifting clouds backdrop for the Title Screen!
  public renderTitleBackdrop(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, elapsed: number) {
    // Crisp stepped pixel-art sky bands (golden sunset -> peach -> coastal sky blue)
    const horizonY = Math.floor(viewH * 0.56);
    const bands = [
      { ratio: 0.0, h: 0.16, col: '#1f4970' },
      { ratio: 0.16, h: 0.15, col: '#316a91' },
      { ratio: 0.31, h: 0.14, col: '#6994a8' },
      { ratio: 0.45, h: 0.12, col: '#d49468' },
      { ratio: 0.57, h: 0.12, col: '#ebaa63' },
      { ratio: 0.69, h: 0.14, col: '#f4c878' },
      { ratio: 0.83, h: 0.18, col: '#f7dfa0' },
    ];
    bands.forEach((b) => {
      ctx.fillStyle = b.col;
      ctx.fillRect(0, Math.floor(horizonY * b.ratio), viewW, Math.ceil(horizonY * b.h) + 2);
    });

    // Warm pixel sun hovering above sea horizon
    const sunX = Math.floor(viewW * 0.52);
    const sunY = Math.floor(horizonY - 34 + Math.sin(elapsed * 0.35) * 6);
    ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
    ctx.fillRect(sunX - 56, sunY - 56, 112, 112);
    ctx.fillStyle = '#ffe594';
    ctx.fillRect(sunX - 38, sunY - 38, 76, 76);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(sunX - 28, sunY - 28, 56, 56);

    // Drifting pixel clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      if (c.y > horizonY - 26) continue;
      ctx.fillStyle = `rgba(255, 245, 228, ${c.alpha.toFixed(2)})`;
      ctx.fillRect(Math.floor(c.x), Math.floor(c.y), Math.floor(c.w), Math.floor(c.h * 0.6));
      ctx.fillRect(Math.floor(c.x + c.w * 0.15), Math.floor(c.y - c.h * 0.35), Math.floor(c.w * 0.65), Math.floor(c.h * 0.45));
      ctx.fillStyle = 'rgba(235, 178, 128, 0.45)';
      ctx.fillRect(Math.floor(c.x), Math.floor(c.y + c.h * 0.45), Math.floor(c.w), Math.floor(c.h * 0.2));
    }

    // Sea horizon & shimmering sunset reflection stripes
    const seaH = Math.floor(viewH * 0.24);
    ctx.fillStyle = '#1d6c8f';
    ctx.fillRect(0, horizonY, viewW, seaH);
    ctx.fillStyle = '#2a86ab';
    ctx.fillRect(0, horizonY + Math.floor(seaH * 0.35), viewW, Math.floor(seaH * 0.35));
    ctx.fillStyle = '#3da5bd';
    ctx.fillRect(0, horizonY + Math.floor(seaH * 0.7), viewW, Math.ceil(seaH * 0.32));

    // Pixel sunset glints across water
    for (let r = 0; r < 10; r++) {
      const gy = horizonY + 8 + r * Math.floor(seaH / 10);
      const gw = Math.max(24, 110 - r * 7 + Math.sin(elapsed * 2 + r) * 14);
      const gx = sunX - gw / 2 + Math.sin(elapsed * 1.4 + r * 0.8) * 12;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 232, 152, 0.72)' : 'rgba(255, 200, 120, 0.5)';
      ctx.fillRect(Math.floor(gx), Math.floor(gy), Math.floor(gw), 4);
    }

    // Animated white rolling shoreline wave foam
    const sandY = horizonY + seaH;
    for (let x = 0; x < viewW; x += 28) {
      const wOff = Math.sin(elapsed * 2.2 + x * 0.04) * 5;
      ctx.fillStyle = 'rgba(248, 253, 255, 0.82)';
      ctx.fillRect(x, Math.floor(sandY - 8 + wOff), 24, 6);
      ctx.fillStyle = 'rgba(205, 240, 248, 0.45)';
      ctx.fillRect(x + 4, Math.floor(sandY - 18 + wOff * 0.8), 18, 4);
    }

    // Warm golden sand foreground
    ctx.fillStyle = '#d9b576';
    ctx.fillRect(0, sandY, viewW, viewH - sandY);
    ctx.fillStyle = '#c9a162';
    ctx.fillRect(0, sandY + 26, viewW, viewH - sandY);

    // Coastal beach silhouette: wooden shack, palm trees & umbrellas on sides
    ctx.fillStyle = '#152b3b';
    // Left palm silhouette
    const p1x = Math.floor(viewW * 0.08);
    ctx.fillRect(p1x, sandY - 96, 12, 118);
    ctx.fillRect(p1x - 36, sandY - 102, 46, 12);
    ctx.fillRect(p1x + 4, sandY - 110, 48, 12);
    ctx.fillRect(p1x - 24, sandY - 122, 40, 12);
    // Left beach shack silhouette with glowing warm window
    const shx = Math.floor(viewW * 0.14);
    ctx.fillRect(shx, sandY - 38, 92, 54);
    ctx.fillRect(shx - 8, sandY - 52, 108, 16);
    ctx.fillStyle = '#f4c86c';
    ctx.fillRect(shx + 18, sandY - 22, 18, 16);
    ctx.fillRect(shx + 56, sandY - 22, 18, 16);

    // Right palm & striped umbrella silhouette
    ctx.fillStyle = '#152b3b';
    const p2x = Math.floor(viewW * 0.88);
    ctx.fillRect(p2x, sandY - 104, 12, 124);
    ctx.fillRect(p2x - 42, sandY - 110, 52, 12);
    ctx.fillRect(p2x + 4, sandY - 116, 46, 12);
    ctx.fillRect(p2x - 16, sandY - 126, 36, 10);

    const umx = Math.floor(viewW * 0.78);
    ctx.fillRect(umx, sandY - 26, 4, 34);
    ctx.fillRect(umx - 24, sandY - 36, 52, 12);
    ctx.fillRect(umx - 16, sandY - 44, 36, 10);
  }

  public renderWorldFoams(ctx: CanvasRenderingContext2D, isStorm: boolean, elapsed: number) {
    const baseY = SHORE_ROW_START * TILE_SIZE + 14;
    const surge = isStorm ? 14 : 7;
    for (let i = 0; i < this.foams.length; i++) {
      const f = this.foams[i];
      const off = Math.sin(f.phase + elapsed * 0.5) * surge;
      const a = 0.44 + (Math.sin(f.phase) + 1) * 0.2;
      ctx.fillStyle = `rgba(245,252,255,${a.toFixed(2)})`;
      ctx.fillRect(Math.floor(f.x), Math.floor(f.y + off), Math.floor(f.w), 4);
      ctx.fillStyle = `rgba(205,242,250,${(a * 0.55).toFixed(2)})`;
      ctx.fillRect(Math.floor(f.x + 4), Math.floor(baseY + 26 + off * 0.75), Math.floor(f.w * 0.7), 3);
    }
    if (!isStorm) {
      ctx.fillStyle = 'rgba(255,250,224,0.55)';
      for (let g = 0; g < 18; g++) {
        const gx = ((g * 79 + Math.floor(elapsed * 9)) % (BEACH_W - 60)) + 30;
        const gy = (SHORE_ROW_START + 2.3 + (g % 4) * 0.9) * TILE_SIZE;
        if (Math.sin(elapsed * 3.5 + g * 1.9) > 0.4) {
          ctx.fillRect(Math.floor(gx), Math.floor(gy), 5, 2);
        }
      }
    }
  }

  public renderParticles(ctx: CanvasRenderingContext2D) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'heart') {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x - 4), Math.floor(p.y - 3), 3, 3);
        ctx.fillRect(Math.floor(p.x + 1), Math.floor(p.y - 3), 3, 3);
        ctx.fillRect(Math.floor(p.x - 4), Math.floor(p.y), 8, 3);
        ctx.fillRect(Math.floor(p.x - 2), Math.floor(p.y + 3), 4, 2);
      } else if (p.kind === 'anger') {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x - 4), Math.floor(p.y - 4), 8, 2);
        ctx.fillRect(Math.floor(p.x - 2), Math.floor(p.y - 2), 4, 4);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  public renderPopups(ctx: CanvasRenderingContext2D) {
    // Render only active popups with crisp dark backing pill so numbers never overlap or smear
    const prevBaseline = ctx.textBaseline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      const t = pop.life / pop.maxLife;
      const alpha = t < 0.55 ? 1 : Math.max(0, (1 - t) / 0.45);
      if (alpha <= 0.02) continue;

      const fontSize = Math.round(11 * pop.scale);
      ctx.font = `700 ${fontSize}px "IBM Plex Mono", monospace`;
      const tw = ctx.measureText(pop.text).width;
      const px = Math.floor(pop.x);
      const py = Math.floor(pop.y);
      const bw = Math.ceil(tw + 10);
      const bh = fontSize + 6;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(16, 20, 26, 0.82)';
      ctx.fillRect(px - Math.floor(bw / 2), py - Math.floor(bh / 2), bw, bh);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py + 0.5);
    }
    ctx.globalAlpha = 1;
    ctx.textBaseline = prevBaseline;
  }

  public renderLightingOverlay(
    mainCtx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    ox: number,
    oy: number,
    zoom: number,
    timeOfDay: TimeOfDay,
    isStorm: boolean,
    isOutdoor: boolean,
    stalls: StallEntity[],
    lanternDecor: boolean
  ) {
    if (!this.lightingEnabled) return;

    // Warm subtle lamp pools inside rooms even during evening/day
    if (!isOutdoor) {
      const alpha = timeOfDay === 'night' ? 0.14 : 0.08;
      mainCtx.fillStyle = `rgba(255, 218, 138, ${alpha})`;
      [4.2 * TILE_SIZE, 11.8 * TILE_SIZE].forEach((lx) => {
        mainCtx.beginPath();
        mainCtx.arc(ox + lx * zoom, oy + 50 * zoom, 92 * zoom, 0, Math.PI * 2);
        mainCtx.fill();
      });
      return;
    }

    let darkness = 0;
    let tint = '14, 24, 48';
    if (isStorm) {
      darkness = 0.42;
      tint = '20, 34, 48';
    } else if (timeOfDay === 'sunset') {
      darkness = 0.28;
      tint = '105, 42, 34';
    } else if (timeOfDay === 'night') {
      darkness = 0.6;
      tint = '8, 18, 42';
    } else if (timeOfDay === 'morning') {
      mainCtx.fillStyle = 'rgba(255, 232, 185, 0.07)';
      mainCtx.fillRect(0, 0, viewW, viewH);
      return;
    } else {
      return;
    }

    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const sx = lw / viewW;
    const sy = lh / viewH;
    const lctx = this.lightCtx;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(${tint}, ${darkness})`;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';
    const punch = (wx: number, wy: number, rWorld: number, a = 0.92) => {
      const px = (ox + wx * zoom) * sx;
      const py = (oy + wy * zoom) * sy;
      const rr = rWorld * zoom * sx;
      if (px + rr < 0 || px - rr > lw || py + rr < 0 || py - rr > lh) return;
      lctx.fillStyle = `rgba(255,255,255,${a})`;
      lctx.beginPath();
      lctx.arc(px, py, rr, 0, Math.PI * 2);
      lctx.fill();
    };

    const lanternR = lanternDecor ? 82 : 58;
    for (let i = 0; i < BEACH_LANTERNS.length; i++) {
      const l = BEACH_LANTERNS[i];
      punch(l.col * TILE_SIZE, l.row * TILE_SIZE, lanternR, 0.9);
    }
    for (let i = 0; i < BEACH_BUILDINGS.length; i++) {
      const b = BEACH_BUILDINGS[i];
      punch((b.doorCol + 0.5) * TILE_SIZE, (b.doorRow + 0.5) * TILE_SIZE, 64, 0.95);
    }
    for (let i = 0; i < stalls.length; i++) {
      const s = stalls[i];
      if (!s.built) continue;
      punch(s.x, s.y + 4, lanternDecor ? 84 : 62, 0.92);
    }

    lctx.globalCompositeOperation = 'source-over';
    mainCtx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);

    // Subtle warm golden glow over lanterns
    mainCtx.fillStyle = timeOfDay === 'night' ? 'rgba(255, 224, 145, 0.14)' : 'rgba(255, 200, 110, 0.08)';
    for (let i = 0; i < BEACH_LANTERNS.length; i++) {
      const l = BEACH_LANTERNS[i];
      mainCtx.beginPath();
      mainCtx.arc(ox + l.col * TILE_SIZE * zoom, oy + l.row * TILE_SIZE * zoom, 28 * zoom, 0, Math.PI * 2);
      mainCtx.fill();
    }
  }

  public renderRain(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, isStorm: boolean, isOutdoor: boolean) {
    if (!isStorm || !isOutdoor || !this.lightingEnabled) return;
    ctx.strokeStyle = 'rgba(215, 238, 255, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < this.rain.length; i++) {
      const r = this.rain[i];
      if (r.x > viewW + 30 || r.y > viewH + 30) continue;
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.24, r.y + r.len);
    }
    ctx.stroke();
  }
}
