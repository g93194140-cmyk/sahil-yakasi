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
import titleAegeanBg from './assets/images/title_aegean_bg_1798370875808.jpg';
import titleAegeanCalm from './assets/images/title_aegean_calm_1798371988601.jpg';
import titleAegeanStorm from './assets/images/title_aegean_storm_1798371990630.jpg';
import { CloudProp, DifficultyId, FloatingPopup, Particle, RainDrop, StallEntity, TimeOfDay, WaveFoam } from './types';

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

  // Preloaded high-detail pixel-art Aegean coastal cove backdrops per season mode
  private titleBgImgs: Record<DifficultyId, HTMLImageElement>;
  private titleBgReady: Record<DifficultyId, boolean> = {
    calm: false,
    busy: false,
    stormy: false,
  };
  private titlePrevMode: DifficultyId = 'busy';
  private titleCurrMode: DifficultyId = 'busy';
  private titleBlend = 1;
  private titleLastElapsed = 0;
  private nextLightningAt = 9.5;
  private lightningAlpha = 0;

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 640;
    this.lightCanvas.height = 360;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    const loadBg = (mode: DifficultyId, src: string) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.titleBgReady[mode] = true;
      };
      img.src = src;
      return img;
    };
    this.titleBgImgs = {
      calm: loadBg('calm', titleAegeanCalm),
      busy: loadBg('busy', titleAegeanBg),
      stormy: loadBg('stormy', titleAegeanStorm),
    };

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

  // High-detail animated pixel-art Aegean coastal cove backdrop per season mode with smooth crossfade
  public renderTitleBackdrop(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    elapsed: number,
    mode: DifficultyId = 'busy'
  ) {
    const rawDt = this.titleLastElapsed > 0 ? elapsed - this.titleLastElapsed : 0.016;
    const dt = Math.max(0, Math.min(rawDt, 0.05));
    this.titleLastElapsed = elapsed;

    // Trigger smooth crossfade on season mode switch
    if (mode !== this.titleCurrMode) {
      this.titlePrevMode = this.titleCurrMode;
      this.titleCurrMode = mode;
      this.titleBlend = 0;
      if (mode === 'stormy') {
        this.nextLightningAt = elapsed + 7 + (elapsed % 4);
      }
    }
    if (this.titleBlend < 1) {
      this.titleBlend = Math.min(1, this.titleBlend + dt * 1.55);
    }
    // Smooth cubic ease-out for silky crossfade
    const ease = 1 - Math.pow(1 - this.titleBlend, 3);

    const currReady = this.titleBgReady[this.titleCurrMode] && this.titleBgImgs[this.titleCurrMode].naturalWidth > 0;
    const prevReady = this.titleBgReady[this.titlePrevMode] && this.titleBgImgs[this.titlePrevMode].naturalWidth > 0;

    // Frame-1 fallback palette while bundled images decode
    if (!currReady && !prevReady) {
      if (mode === 'calm') {
        ctx.fillStyle = '#5da9c9';
        ctx.fillRect(0, 0, viewW, Math.floor(viewH * 0.46));
        ctx.fillStyle = '#2d9fb0';
        ctx.fillRect(0, Math.floor(viewH * 0.46), viewW, Math.floor(viewH * 0.36));
        ctx.fillStyle = '#d9be83';
        ctx.fillRect(0, Math.floor(viewH * 0.82), viewW, Math.ceil(viewH * 0.18));
      } else if (mode === 'stormy') {
        ctx.fillStyle = '#1d2b3a';
        ctx.fillRect(0, 0, viewW, Math.floor(viewH * 0.46));
        ctx.fillStyle = '#153a4a';
        ctx.fillRect(0, Math.floor(viewH * 0.46), viewW, Math.floor(viewH * 0.36));
        ctx.fillStyle = '#6c5838';
        ctx.fillRect(0, Math.floor(viewH * 0.82), viewW, Math.ceil(viewH * 0.18));
      } else {
        ctx.fillStyle = '#1b3b57';
        ctx.fillRect(0, 0, viewW, Math.floor(viewH * 0.46));
        ctx.fillStyle = '#d49558';
        ctx.fillRect(0, Math.floor(viewH * 0.34), viewW, Math.floor(viewH * 0.14));
        ctx.fillStyle = '#165370';
        ctx.fillRect(0, Math.floor(viewH * 0.46), viewW, Math.floor(viewH * 0.36));
        ctx.fillStyle = '#b98f52';
        ctx.fillRect(0, Math.floor(viewH * 0.82), viewW, Math.ceil(viewH * 0.18));
      }
      return;
    }

    const refImg = currReady ? this.titleBgImgs[this.titleCurrMode] : this.titleBgImgs[this.titlePrevMode];
    const iw = refImg.naturalWidth;
    const ih = refImg.naturalHeight;
    const baseScale = Math.max(viewW / iw, viewH / ih);
    const zoom = 1.05;
    const drawW = iw * baseScale * zoom;
    const drawH = ih * baseScale * zoom;
    const maxPanX = Math.max(0, (drawW - viewW) * 0.45);
    const maxPanY = Math.max(0, (drawH - viewH) * 0.45);
    const driftSpeed = mode === 'stormy' ? 0.19 : mode === 'calm' ? 0.08 : 0.12;
    const driftX = Math.sin(elapsed * driftSpeed) * Math.min(18, maxPanX);
    const driftY = Math.cos(elapsed * (driftSpeed * 0.75)) * Math.min(7, maxPanY);
    const dx = Math.floor((viewW - drawW) * 0.5 + driftX);
    const dy = Math.floor((viewH - drawH) * 0.5 + driftY);

    // Draw outgoing mode first, then smoothly crossfade incoming mode on top
    if (prevReady && (this.titleBlend < 1 || !currReady)) {
      ctx.globalAlpha = 1;
      ctx.drawImage(this.titleBgImgs[this.titlePrevMode], dx, dy, Math.ceil(drawW), Math.ceil(drawH));
    }
    if (currReady) {
      ctx.globalAlpha = prevReady ? ease : 1;
      ctx.drawImage(this.titleBgImgs[this.titleCurrMode], dx, dy, Math.ceil(drawW), Math.ceil(drawH));
      ctx.globalAlpha = 1;
    }

    // Effective blend weights for smooth atmospheric FX transitions
    const wCurr = currReady ? (prevReady ? ease : 1) : 0;
    const wPrev = prevReady ? (currReady ? 1 - ease : 1) : 0;
    const weightOf = (m: DifficultyId) => (this.titleCurrMode === m ? wCurr : 0) + (this.titlePrevMode === m ? wPrev : 0);
    const wCalm = weightOf('calm');
    const wBusy = weightOf('busy');
    const wStorm = weightOf('stormy');

    const mapX = (u: number) => dx + u * drawW;
    const mapY = (v: number) => dy + v * drawH;
    const glowScale = Math.max(0.85, baseScale * 1.2);

    const drawSoftGlow = (u: number, v: number, radPx: number, alpha: number, rgb = '255, 226, 140') => {
      if (alpha <= 0.01) return;
      const gx = mapX(u);
      const gy = mapY(v);
      ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, radPx * 1.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 244, 198, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, radPx * 0.72, 0, Math.PI * 2);
      ctx.fill();
    };

    // --- Layer: Drifting sky cloud wisps (tone adapted to season) ---
    for (let i = 0; i < 4; i++) {
      const spd = wStorm > 0.5 ? 0.022 + i * 0.004 : wCalm > 0.5 ? 0.005 + i * 0.0015 : 0.008 + i * 0.002;
      const u = ((elapsed * spd + i * 0.27) % 1.24) - 0.12;
      const v = 0.075 + (i % 3) * 0.065;
      const cx = Math.floor(mapX(u));
      const cy = Math.floor(mapY(v));
      const cw = Math.floor(drawW * (0.075 + (i % 2) * 0.032));
      const ch = Math.max(6, Math.floor(drawH * 0.014));
      if (wCalm > 0.05) {
        ctx.fillStyle = `rgba(248, 254, 255, ${(0.14 * wCalm).toFixed(2)})`;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.fillRect(cx + Math.floor(cw * 0.2), cy - Math.floor(ch * 0.7), Math.floor(cw * 0.55), Math.floor(ch * 0.8));
      }
      if (wBusy > 0.05) {
        ctx.fillStyle = `rgba(255, 232, 196, ${(0.11 * wBusy).toFixed(2)})`;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.fillRect(cx + Math.floor(cw * 0.2), cy - Math.floor(ch * 0.7), Math.floor(cw * 0.55), Math.floor(ch * 0.8));
      }
      if (wStorm > 0.05) {
        ctx.fillStyle = `rgba(24, 34, 48, ${(0.20 * wStorm).toFixed(2)})`;
        ctx.fillRect(cx, cy, cw + 12, ch + 4);
        ctx.fillRect(cx + Math.floor(cw * 0.18), cy - Math.floor(ch * 0.65), Math.floor(cw * 0.6), Math.floor(ch * 0.85));
      }
    }

    // --- Layer: Yaz Sezonu (EXACT existing sunset reflection sparkles & lantern glows) ---
    if (wBusy > 0.02) {
      const sparkleBase = 0.725;
      for (let r = 0; r < 14; r++) {
        const v = 0.44 + r * 0.022;
        const phase = elapsed * 2.1 + r * 0.85;
        const alpha = (0.14 + (Math.sin(phase) + 1) * 0.22) * wBusy;
        const wNorm = 0.018 + (r % 4) * 0.011 + Math.sin(phase * 0.8) * 0.008;
        const u = sparkleBase + Math.sin(phase * 0.55) * 0.018 - wNorm * 0.5;
        ctx.fillStyle =
          r % 2 === 0
            ? `rgba(255, 240, 178, ${alpha.toFixed(2)})`
            : `rgba(255, 206, 122, ${(alpha * 0.78).toFixed(2)})`;
        ctx.fillRect(Math.floor(mapX(u)), Math.floor(mapY(v)), Math.max(6, Math.floor(wNorm * drawW)), 3);
      }
      for (let w = 0; w < 9; w++) {
        const phase = elapsed * 1.6 + w * 1.3;
        const alpha = Math.max(0, Math.sin(phase)) * 0.28 * wBusy;
        if (alpha < 0.03) continue;
        const u = 0.36 + ((w * 0.075) % 0.44);
        const v = 0.58 + (w % 4) * 0.055;
        ctx.fillStyle = `rgba(218, 250, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.floor(mapX(u)), Math.floor(mapY(v)), Math.max(10, Math.floor(drawW * 0.018)), 2);
      }
      const lhPulse = (0.18 + Math.sin(elapsed * 2.1) * 0.07) * wBusy;
      drawSoftGlow(0.878, 0.282, 22 * glowScale, lhPulse);
      const pierPulse = (0.18 + Math.sin(elapsed * 3.1 + 0.8) * 0.05) * wBusy;
      drawSoftGlow(0.701, 0.728, 12 * glowScale, pierPulse);
      drawSoftGlow(0.752, 0.706, 12 * glowScale, pierPulse);
      drawSoftGlow(0.283, 0.768, 11 * glowScale, pierPulse * 0.9);

      ctx.fillStyle = `rgba(255, 240, 196, ${(0.35 * wBusy).toFixed(2)})`;
      for (let m = 0; m < 10; m++) {
        const mx = Math.floor(mapX((m * 0.113 + elapsed * 0.004) % 1.0));
        const my = Math.floor(mapY(0.22 + ((m * 0.071 + Math.sin(elapsed * 0.6 + m) * 0.015) % 0.62)));
        ctx.fillRect(mx, my, 2, 2);
      }
    }

    // --- Layer: Sakin Tatil (gentle morning turquoise sparkles & calm gulls) ---
    if (wCalm > 0.02) {
      for (let w = 0; w < 14; w++) {
        const phase = elapsed * 1.15 + w * 1.4;
        const alpha = Math.max(0, Math.sin(phase)) * 0.36 * wCalm;
        if (alpha < 0.03) continue;
        const u = 0.35 + ((w * 0.068) % 0.48);
        const v = 0.46 + (w % 5) * 0.075;
        ctx.fillStyle = `rgba(235, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.floor(mapX(u)), Math.floor(mapY(v)), Math.max(8, Math.floor(drawW * 0.014)), 2);
      }
      // Very soft morning shoreline shimmer
      for (let f = 0; f < 6; f++) {
        const phase = elapsed * 1.3 + f * 1.1;
        const shift = Math.sin(phase) * 0.004;
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.22 * wCalm).toFixed(2)})`;
        ctx.fillRect(Math.floor(mapX(0.36 + f * 0.08 + shift)), Math.floor(mapY(0.84 + (f % 2) * 0.03)), 18, 2);
      }
      // Peaceful bright pollen/mist motes
      ctx.fillStyle = `rgba(240, 255, 252, ${(0.32 * wCalm).toFixed(2)})`;
      for (let m = 0; m < 8; m++) {
        const mx = Math.floor(mapX((m * 0.13 + elapsed * 0.0025) % 1.0));
        const my = Math.floor(mapY(0.24 + ((m * 0.078 + Math.sin(elapsed * 0.45 + m) * 0.012) % 0.58)));
        ctx.fillRect(mx, my, 2, 2);
      }
    }

    // --- Layer: Fırtına Sezonu (slanted rain, sea spray, sweeping lighthouse beam, rare subtle lightning) ---
    if (wStorm > 0.02) {
      // Gently pulsing/sweeping lighthouse & warm storm lanterns
      const beamFlicker = (0.26 + Math.sin(elapsed * 3.4) * 0.07 + Math.sin(elapsed * 11.2) * 0.02) * wStorm;
      drawSoftGlow(0.878, 0.282, 28 * glowScale, beamFlicker, '255, 224, 128');
      const lanFlicker = (0.24 + Math.sin(elapsed * 4.2 + 0.6) * 0.06) * wStorm;
      drawSoftGlow(0.701, 0.728, 15 * glowScale, lanFlicker, '255, 198, 108');
      drawSoftGlow(0.752, 0.706, 15 * glowScale, lanFlicker, '255, 198, 108');
      drawSoftGlow(0.283, 0.768, 14 * glowScale, lanFlicker, '255, 196, 102');

      // Crashing sea spray specks near the right cliff & pier
      ctx.fillStyle = `rgba(220, 240, 250, ${(0.38 * wStorm).toFixed(2)})`;
      for (let sp = 0; sp < 10; sp++) {
        const cycle = (elapsed * 1.4 + sp * 0.37) % 1;
        const baseU = sp < 5 ? 0.80 + (sp % 3) * 0.035 : 0.44 + (sp % 3) * 0.04;
        const baseV = sp < 5 ? 0.54 + (sp % 2) * 0.05 : 0.65 + (sp % 2) * 0.04;
        const sx = Math.floor(mapX(baseU - cycle * 0.014));
        const sy = Math.floor(mapY(baseV - Math.sin(cycle * Math.PI) * 0.028));
        ctx.fillRect(sx, sy, 3, 2);
      }

      // Light slanted rain streaks (reusing pre-allocated rain pool, zero GC)
      ctx.strokeStyle = `rgba(202, 226, 246, ${(0.36 * wStorm).toFixed(2)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const maxDrops = Math.min(this.rain.length, 95);
      for (let i = 0; i < maxDrops; i++) {
        const r = this.rain[i];
        if (r.x > viewW + 40 || r.y > viewH + 40) continue;
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.28, r.y + r.len * 1.15);
      }
      ctx.stroke();

      // Very rare, soft distant lightning flash (eye-safe)
      if (this.titleCurrMode === 'stormy' && elapsed >= this.nextLightningAt) {
        this.lightningAlpha = 0.14;
        this.nextLightningAt = elapsed + 10.5 + ((elapsed * 3.7) % 5.5);
      }
      if (this.lightningAlpha > 0.005) {
        ctx.fillStyle = `rgba(210, 232, 255, ${(this.lightningAlpha * wStorm).toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 0.85);
      }
    } else if (this.lightningAlpha > 0) {
      this.lightningAlpha = 0;
    }

    // --- Layer: Gliding pixel seagulls (visible in calm & sunset, sheltered in heavy storm) ---
    const gullAlpha = Math.max(0, Math.min(1, wCalm + wBusy));
    if (gullAlpha > 0.05) {
      ctx.fillStyle = wCalm > wBusy ? `rgba(38, 66, 86, ${(0.85 * gullAlpha).toFixed(2)})` : `rgba(37, 53, 69, ${gullAlpha.toFixed(2)})`;
      for (let g = 0; g < 3; g++) {
        const gSpd = wCalm > 0.5 ? 0.015 + g * 0.004 : 0.022 + g * 0.006;
        const u = ((elapsed * gSpd + g * 0.34) % 1.16) - 0.08;
        const v = 0.14 + g * 0.055 + Math.sin(elapsed * 1.8 + g * 2.0) * 0.008;
        const gx = Math.floor(mapX(u));
        const gy = Math.floor(mapY(v));
        const wingUp = Math.sin(elapsed * 5.0 + g * 2.1) > 0;
        ctx.fillRect(gx, gy, 4, 2);
        if (wingUp) {
          ctx.fillRect(gx - 4, gy - 2, 4, 2);
          ctx.fillRect(gx + 4, gy - 2, 4, 2);
        } else {
          ctx.fillRect(gx - 4, gy + 1, 4, 2);
          ctx.fillRect(gx + 4, gy + 1, 4, 2);
        }
      }
    }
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

    // Warm subtle radial lamp pools inside rooms
    if (!isOutdoor) {
      const alpha = timeOfDay === 'night' ? 0.14 : 0.08;
      [4.2 * TILE_SIZE, 11.8 * TILE_SIZE].forEach((lx) => {
        const cx = ox + lx * zoom;
        const cy = oy + 50 * zoom;
        const r = 84 * zoom;
        const grad = mainCtx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        grad.addColorStop(0, `rgba(255, 218, 138, ${alpha})`);
        grad.addColorStop(1, 'rgba(255, 218, 138, 0)');
        mainCtx.fillStyle = grad;
        mainCtx.beginPath();
        mainCtx.arc(cx, cy, r, 0, Math.PI * 2);
        mainCtx.fill();
      });
      return;
    }

    let darkness = 0;
    let tint = '14, 24, 48';
    if (isStorm) {
      darkness = 0.38;
      tint = '20, 34, 48';
    } else if (timeOfDay === 'sunset') {
      darkness = 0.24;
      tint = '105, 42, 34';
    } else if (timeOfDay === 'night') {
      darkness = 0.56;
      tint = '8, 18, 42';
    } else if (timeOfDay === 'morning') {
      mainCtx.fillStyle = 'rgba(255, 232, 185, 0.06)';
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

    // Smooth feathered radial light cutouts (no hard circular halos!)
    lctx.globalCompositeOperation = 'destination-out';
    const punchSoft = (wx: number, wy: number, rWorld: number, a = 0.72) => {
      const px = (ox + wx * zoom) * sx;
      const py = (oy + wy * zoom) * sy;
      const rr = rWorld * zoom * sx;
      if (px + rr < 0 || px - rr > lw || py + rr < 0 || py - rr > lh || rr <= 1) return;
      const grad = lctx.createRadialGradient(px, py, rr * 0.08, px, py, rr);
      grad.addColorStop(0, `rgba(255,255,255,${a})`);
      grad.addColorStop(0.55, `rgba(255,255,255,${(a * 0.42).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(px, py, rr, 0, Math.PI * 2);
      lctx.fill();
    };

    const lanternR = lanternDecor ? 74 : 52;
    for (let i = 0; i < BEACH_LANTERNS.length; i++) {
      const l = BEACH_LANTERNS[i];
      punchSoft(l.col * TILE_SIZE, l.row * TILE_SIZE - 8, lanternR, timeOfDay === 'night' ? 0.78 : 0.52);
    }
    for (let i = 0; i < BEACH_BUILDINGS.length; i++) {
      const b = BEACH_BUILDINGS[i];
      punchSoft((b.doorCol + 0.5) * TILE_SIZE, (b.doorRow + 0.6) * TILE_SIZE, 54, timeOfDay === 'night' ? 0.74 : 0.45);
    }
    // Gentle front-counter evening light only — never a giant halo circle behind the stall!
    if (timeOfDay === 'night' || timeOfDay === 'sunset') {
      const stallAlpha = timeOfDay === 'night' ? (lanternDecor ? 0.46 : 0.34) : 0.2;
      const stallR = lanternDecor ? 48 : 38;
      for (let i = 0; i < stalls.length; i++) {
        const s = stalls[i];
        if (!s.built) continue;
        punchSoft(s.x, s.y + 16, stallR, stallAlpha);
      }
    }

    lctx.globalCompositeOperation = 'source-over';
    mainCtx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);

    // Subtle soft warm glow around lantern glass only
    const glowAlpha = timeOfDay === 'night' ? 0.16 : 0.08;
    for (let i = 0; i < BEACH_LANTERNS.length; i++) {
      const l = BEACH_LANTERNS[i];
      const gx = ox + l.col * TILE_SIZE * zoom;
      const gy = oy + (l.row * TILE_SIZE - 12) * zoom;
      const gr = 24 * zoom;
      const grad = mainCtx.createRadialGradient(gx, gy, gr * 0.1, gx, gy, gr);
      grad.addColorStop(0, `rgba(255, 224, 145, ${glowAlpha})`);
      grad.addColorStop(1, 'rgba(255, 224, 145, 0)');
      mainCtx.fillStyle = grad;
      mainCtx.beginPath();
      mainCtx.arc(gx, gy, gr, 0, Math.PI * 2);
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
