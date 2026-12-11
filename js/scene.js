/**
 * Original 2.5D Animated Christmas Village Canvas Engine.
 * Features: Aurora Borealis, crescent moon, cozy winter cabin with chimney smoke,
 * interactive dancing snowman, radiant Christmas tree, bouncing gifts,
 * flying Santa sleigh with Rudolph, floating wish lanterns, heart shower & fireworks.
 */

import { THEMES } from './config.js';

const GIFT_SPECS = [
  { rx: -0.56, w: 44, h: 34, body: '#d4a64a', ribbon: '#fff3d1', tilt: -0.04 },
  { rx: -0.32, w: 36, h: 40, body: '#f0ece3', ribbon: '#c93842', tilt: 0.03 },
  { rx: -0.08, w: 48, h: 32, body: '#c83b4a', ribbon: '#f6d884', tilt: -0.02 },
  { rx: 0.17, w: 40, h: 42, body: '#2d7a68', ribbon: '#f3d27a', tilt: 0.02 },
  { rx: 0.39, w: 42, h: 30, body: '#8f5f8a', ribbon: '#fae6b8', tilt: -0.03 },
  { rx: 0.6, w: 34, h: 36, body: '#e5a09f', ribbon: '#fff7e8', tilt: 0.05 },
];

export class WinterScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.theme = THEMES.pine;
    this.snowMode = 'gentle';

    this.treeCx = this.width * 0.44;
    this.treeTopY = 0;
    this.treeBaseY = 0;
    this.treeHeight = 0;
    this.treeHalfW = 0;

    this.starBurstAlpha = 0;
    this.snowmanJump = 0;
    this.snowmanHitbox = { x: 0, y: 0, r: 45 };

    // Mouse parallax
    this.mouseX = 0;
    this.mouseY = 0;
    this.smoothMouseX = 0;
    this.smoothMouseY = 0;

    // Scene entities
    this.stars = [];
    this.snowflakes = [];
    this.shootingStars = [];
    this.treeEmbers = [];
    this.burstParticles = [];
    this.cursorDust = [];
    this.wishLanterns = [];
    this.floatingHearts = [];
    this.chimneySmoke = [];
    this.santaSleigh = null;
    this.giftBounces = GIFT_SPECS.map(() => 0);
    this.giftRects = [];

    this.time = 0;
    this.lastTime = performance.now();
    this.nextAutoShootingStar = 3.5;
    this.nextAutoSanta = 12;
    this.nextSmokePuff = 0.2;
    this.rafId = null;

    this._initEntities();
    this._bindEvents();
    this.resize();
    this.start();
  }

  _initEntities() {
    this.stars = Array.from({ length: 165 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 0.5 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 2.2,
      tint: Math.random() > 0.76 ? '#fae3a2' : '#e6f3ff',
    }));

    this.snowflakes = Array.from({ length: 180 }, () => this._makeSnowflake(true));

    this.treeEmbers = Array.from({ length: 95 }, () => ({
      ry: Math.random(),
      rxNorm: (Math.random() * 2 - 1) * 0.88,
      size: 1.2 + Math.random() * 2.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.04 + Math.random() * 0.07,
      gold: Math.random() > 0.52,
    }));
  }

  _makeSnowflake(randomY = false) {
    const depth = Math.random();
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -10 - Math.random() * 40,
      r: 0.9 + depth * 2.4,
      vy: 18 + depth * 44,
      vx: -8 + Math.random() * 16,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 8 + depth * 18,
      alpha: 0.25 + depth * 0.65,
      depth,
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    window.addEventListener('pointermove', (e) => {
      this.mouseX = (e.clientX / this.width) * 2 - 1;
      this.mouseY = (e.clientY / this.height) * 2 - 1;

      if (Math.random() > 0.5) {
        this.cursorDust.push({
          x: e.clientX,
          y: e.clientY,
          vx: (Math.random() - 0.5) * 18,
          vy: 12 + Math.random() * 20,
          life: 1,
          size: 1.2 + Math.random() * 2.1,
        });
      }
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check snowman click
      const distSnowman = Math.hypot(x - this.snowmanHitbox.x, y - this.snowmanHitbox.y);
      if (distSnowman <= this.snowmanHitbox.r) {
        this.snowmanJump = 1;
        this.spawnBurst(this.snowmanHitbox.x, this.snowmanHitbox.y - 25, 22, ['#ffffff', '#ff7b82', '#fae3a2']);
        this.callbacks.onSnowmanClick?.();
        return;
      }

      // Check gift box click
      for (let i = 0; i < this.giftRects.length; i++) {
        const g = this.giftRects[i];
        if (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) {
          this.giftBounces[i] = 1;
          this.spawnBurst(g.x + g.w / 2, g.y, 26, ['#fae3a2', '#ff7b82', '#7ef2d4', '#ffffff']);
          this.callbacks.onGiftClick?.(i);
          return;
        }
      }

      // Clicking sky spawns shooting star + stardust
      if (y < this.height * 0.76) {
        this.spawnShootingStar(x, y);
        this.spawnBurst(x, y, 16, ['#fae3a2', '#ffffff', '#9ce8dc']);
        this.callbacks.onSkyClick?.();
      }
    });
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const isMobile = this.width <= 960;
    this.treeHeight = isMobile ? Math.min(this.height * 0.45, 360) : Math.min(this.height * 0.64, 530);
    this.treeBaseY = isMobile ? this.height * 0.64 : this.height * 0.83;
    this.treeCx = isMobile ? this.width * 0.5 : this.width * 0.43;
    this.treeTopY = this.treeBaseY - this.treeHeight;
    this.treeHalfW = this.treeHeight * 0.34;
  }

  setTheme(themeId) {
    if (THEMES[themeId]) this.theme = THEMES[themeId];
  }

  toggleSnowMode() {
    this.snowMode = this.snowMode === 'gentle' ? 'blizzard' : 'gentle';
    return this.snowMode;
  }

  spawnShootingStar(startX = null, startY = null) {
    const x = startX ?? this.width * (0.15 + Math.random() * 0.7);
    const y = startY ?? this.height * (0.06 + Math.random() * 0.28);
    const angle = Math.PI / 6 + Math.random() * 0.22;
    const speed = 520 + Math.random() * 260;
    this.shootingStars.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (x > this.width * 0.55 ? -1 : 1),
      vy: Math.sin(angle) * speed,
      life: 1,
      length: 75 + Math.random() * 55,
    });
  }

  spawnBurst(x, y, count = 24, colors = ['#fae3a2', '#f3d27a', '#ffffff']) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 45 + Math.random() * 145;
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 1.5 + Math.random() * 2.8,
        life: 1,
        decay: 0.7 + Math.random() * 0.7,
        color: colors[i % colors.length],
      });
    }
  }

  launchFireworksShow() {
    this.starBurstAlpha = 1;
    const palette = ['#fae3a2', '#ff7b82', '#7ef2d4', '#ffd166', '#ffffff'];
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const fx = this.width * (0.16 + Math.random() * 0.66);
        const fy = this.height * (0.14 + Math.random() * 0.34);
        this.spawnBurst(fx, fy, 44, palette);
      }, i * 240);
    }
  }

  launchHeartShower() {
    const emojis = ['💖', '✨', '❤️', '🌟', '💝'];
    for (let i = 0; i < 22; i++) {
      setTimeout(() => {
        this.floatingHearts.push({
          x: this.width * (0.12 + Math.random() * 0.76),
          y: this.height * (0.85 + Math.random() * 0.1),
          vy: 75 + Math.random() * 55,
          sway: Math.random() * Math.PI * 2,
          size: 18 + Math.random() * 14,
          emoji: emojis[i % emojis.length],
          life: 1,
        });
      }, i * 75);
    }
  }

  summonSantaSleigh() {
    this.santaSleigh = {
      x: -180,
      y: this.height * (0.14 + Math.random() * 0.14),
      speed: Math.max(160, this.width * 0.17),
      phase: Math.random() * Math.PI * 2,
    };
  }

  launchWishLantern(label = '') {
    this.wishLanterns.push({
      x: this.width * (0.2 + Math.random() * 0.55),
      y: this.height * 0.88,
      vy: 26 + Math.random() * 14,
      swayPhase: Math.random() * Math.PI * 2,
      scale: 0.85 + Math.random() * 0.35,
      alpha: 0,
      label: String(label).slice(0, 18),
    });
  }

  start() {
    const loop = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    this.time += dt;
    this.smoothMouseX += (this.mouseX - this.smoothMouseX) * Math.min(1, dt * 4.5);
    this.smoothMouseY += (this.mouseY - this.smoothMouseY) * Math.min(1, dt * 4.5);

    if (this.starBurstAlpha > 0) this.starBurstAlpha = Math.max(0, this.starBurstAlpha - dt * 0.9);
    if (this.snowmanJump > 0) this.snowmanJump = Math.max(0, this.snowmanJump - dt * 2.4);

    // Shooting stars
    this.nextAutoShootingStar -= dt;
    if (this.nextAutoShootingStar <= 0) {
      this.spawnShootingStar();
      this.nextAutoShootingStar = 5 + Math.random() * 6;
    }

    // Santa sleigh auto flyby
    this.nextAutoSanta -= dt;
    if (this.nextAutoSanta <= 0 && !this.santaSleigh) {
      this.summonSantaSleigh();
      this.nextAutoSanta = 26 + Math.random() * 18;
    }

    if (this.santaSleigh) {
      this.santaSleigh.x += this.santaSleigh.speed * dt;
      const sy = this.santaSleigh.y + Math.sin(this.time * 2.2 + this.santaSleigh.phase) * 14;
      if (Math.random() > 0.3) {
        this.cursorDust.push({
          x: this.santaSleigh.x - 16,
          y: sy + (Math.random() - 0.5) * 10,
          vx: -25 - Math.random() * 20,
          vy: 8 + Math.random() * 14,
          life: 1,
          size: 1.4 + Math.random() * 2,
        });
      }
      if (this.santaSleigh.x > this.width + 220) this.santaSleigh = null;
    }

    // Chimney smoke puffs from cozy cabin
    this.nextSmokePuff -= dt;
    if (this.nextSmokePuff <= 0 && this.width > 720) {
      const cabinX = this.treeCx - this.treeHalfW * 1.65;
      const cabinY = this.treeBaseY - 2;
      this.chimneySmoke.push({
        x: cabinX + 26 + this.smoothMouseX * 8,
        y: cabinY - 78 + this.smoothMouseY * 4,
        r: 5 + Math.random() * 4,
        vy: 16 + Math.random() * 8,
        vx: 8 + Math.random() * 8,
        alpha: 0.42,
      });
      this.nextSmokePuff = 0.65;
    }

    for (let i = this.chimneySmoke.length - 1; i >= 0; i--) {
      const s = this.chimneySmoke[i];
      s.y -= s.vy * dt;
      s.x += (s.vx + Math.sin(this.time * 1.6 + i) * 6) * dt;
      s.r += 7 * dt;
      s.alpha -= 0.14 * dt;
      if (s.alpha <= 0) this.chimneySmoke.splice(i, 1);
    }

    // Wish lanterns
    for (let i = this.wishLanterns.length - 1; i >= 0; i--) {
      const l = this.wishLanterns[i];
      l.y -= l.vy * dt;
      l.x += Math.sin(this.time * 0.9 + l.swayPhase) * 14 * dt;
      l.alpha = Math.min(1, l.alpha + dt * 1.4);
      if (l.y < -80) this.wishLanterns.splice(i, 1);
    }

    // Floating hearts
    for (let i = this.floatingHearts.length - 1; i >= 0; i--) {
      const fh = this.floatingHearts[i];
      fh.y -= fh.vy * dt;
      fh.x += Math.sin(this.time * 3 + fh.sway) * 26 * dt;
      fh.life -= dt * 0.34;
      if (fh.life <= 0) this.floatingHearts.splice(i, 1);
    }

    // Shooting stars update
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 1.15;
      if (s.life <= 0) this.shootingStars.splice(i, 1);
    }

    // Snowflakes
    const windMult = this.snowMode === 'blizzard' ? 2.4 : 1;
    const speedMult = this.snowMode === 'blizzard' ? 1.85 : 1;
    for (const f of this.snowflakes) {
      f.y += f.vy * speedMult * dt;
      f.x += (f.vx + Math.sin(this.time * 1.1 + f.swayPhase) * f.swayAmp + this.smoothMouseX * 26) * windMult * dt;
      if (f.y > this.height + 12) {
        f.y = -10;
        f.x = Math.random() * this.width;
      }
      if (f.x < -15) f.x = this.width + 15;
      if (f.x > this.width + 15) f.x = -15;
    }

    for (const e of this.treeEmbers) {
      e.ry -= e.speed * dt;
      if (e.ry < 0.05) {
        e.ry = 0.98;
        e.rxNorm = (Math.random() * 2 - 1) * 0.88;
      }
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.burstParticles.splice(i, 1);
    }

    for (let i = this.cursorDust.length - 1; i >= 0; i--) {
      const d = this.cursorDust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt * 1.7;
      if (d.life <= 0) this.cursorDust.splice(i, 1);
    }

    for (let i = 0; i < this.giftBounces.length; i++) {
      if (this.giftBounces[i] > 0) this.giftBounces[i] = Math.max(0, this.giftBounces[i] - dt * 2.8);
    }
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    this._drawSky(ctx, w, h);
    this._drawAurora(ctx, w, h);
    this._drawStars(ctx, w, h);
    this._drawMoon(ctx, w, h);
    this._drawSantaSleigh(ctx);
    this._drawWishLanterns(ctx);
    this._drawShootingStars(ctx);
    this._drawDistantHills(ctx, w, h);
    this._drawSnowGround(ctx, w, h);
    if (w > 720) this._drawCozyCabin(ctx);
    this._drawTree(ctx);
    this._drawGifts(ctx);
    this._drawSnowman(ctx);
    this._drawSnowflakes(ctx);
    this._drawParticles(ctx);
    this._drawFloatingHearts(ctx);
  }

  _drawSky(ctx, w, h) {
    const grad = ctx.createRadialGradient(this.treeCx, h * 0.45, 20, this.treeCx, h * 0.45, Math.max(w, h) * 0.85);
    grad.addColorStop(0, this.theme.skyGlow);
    grad.addColorStop(0.52, this.theme.skyMid);
    grad.addColorStop(1, this.theme.skyTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  _drawAurora(ctx, w, h) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const px = -this.smoothMouseX * 16;
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.16 + band * 0.1);
      const grad = ctx.createLinearGradient(0, baseY - 90, 0, baseY + 110);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.5, band === 0 ? this.theme.auroraA : this.theme.auroraB);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-40, baseY + 120);
      for (let x = -40; x <= w + 40; x += 36) {
        const wave = Math.sin(x * 0.0032 + this.time * (0.28 + band * 0.1) + band * 2) * 34 + Math.cos(x * 0.0065 - this.time * 0.22) * 16;
        ctx.lineTo(x + px, baseY + wave);
      }
      ctx.lineTo(w + 40, baseY + 140);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawStars(ctx, w, h) {
    const px = -this.smoothMouseX * 10;
    const py = -this.smoothMouseY * 6;
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.sin(this.time * s.speed + s.phase) ** 2;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x * w + px, s.y * h + py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawMoon(ctx, w, h) {
    const mx = w * 0.16 - this.smoothMouseX * 14;
    const my = h * 0.17 - this.smoothMouseY * 8;
    const r = Math.min(w, h) * 0.032;

    const halo = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 4.5);
    halo.addColorStop(0, 'rgba(250, 232, 180, 0.26)');
    halo.addColorStop(0.45, 'rgba(243, 210, 122, 0.08)');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, r * 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#fdf4d6';
    ctx.shadowColor = 'rgba(253, 244, 214, 0.55)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.22 * Math.PI, 1.78 * Math.PI, false);
    ctx.arc(r * 0.46, 0, r * 0.84, 1.66 * Math.PI, 0.34 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSantaSleigh(ctx) {
    if (!this.santaSleigh) return;
    const { x, y, phase } = this.santaSleigh;
    const bobY = y + Math.sin(this.time * 2.2 + phase) * 14;

    ctx.save();
    ctx.translate(x, bobY);

    const glow = ctx.createRadialGradient(20, 0, 4, 20, 0, 72);
    glow.addColorStop(0, 'rgba(250, 227, 162, 0.28)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(20, 0, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fae3a2';
    ctx.strokeStyle = 'rgba(250, 227, 162, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.quadraticCurveTo(0, 13, 20, 8);
    ctx.quadraticCurveTo(26, 5, 22, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-22, 7);
    ctx.lineTo(-16, -5);
    ctx.lineTo(-4, -3);
    ctx.lineTo(14, 1);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-8, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(250, 227, 162, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(44, -2);
    ctx.lineTo(74, -5);
    ctx.stroke();

    [44, 74].forEach((rx, idx) => {
      const gallop = Math.sin(this.time * 9 + idx * 1.4) * 3;
      ctx.fillStyle = '#f3d27a';
      ctx.beginPath();
      ctx.ellipse(rx, -2 + gallop * 0.4, 8, 4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx + 8, -7 + gallop * 0.4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (idx === 1) {
        ctx.fillStyle = '#ff4d57';
        ctx.shadowColor = '#ff4d57';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(rx + 12, -7 + gallop * 0.4, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });
    ctx.restore();
  }

  _drawWishLanterns(ctx) {
    for (const l of this.wishLanterns) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.scale(l.scale, l.scale);
      ctx.globalAlpha = l.alpha;

      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
      halo.addColorStop(0, 'rgba(255, 224, 146, 0.78)');
      halo.addColorStop(0.5, 'rgba(243, 178, 82, 0.24)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(0, -14, 0, 12);
      bodyGrad.addColorStop(0, '#ffdfa0');
      bodyGrad.addColorStop(0.65, '#f2a44b');
      bodyGrad.addColorStop(1, '#c96b28');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-9, -13, 18, 23, [7, 7, 3, 3]);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(0, 4, 3.2, 0, Math.PI * 2);
      ctx.fill();

      if (l.label) {
        ctx.fillStyle = 'rgba(250, 236, 198, 0.9)';
        ctx.font = '500 10px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(l.label, 0, 22);
      }
      ctx.restore();
    }
  }

  _drawShootingStars(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.shootingStars) {
      const mag = Math.hypot(s.vx, s.vy) || 1;
      const tx = s.x - (s.vx / mag) * s.length;
      const ty = s.y - (s.vy / mag) * s.length;
      const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grad.addColorStop(0, `rgba(255, 248, 224, ${s.life})`);
      grad.addColorStop(0.4, `rgba(243, 210, 122, ${s.life * 0.55})`);
      grad.addColorStop(1, 'transparent');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawDistantHills(ctx, w, h) {
    const px = -this.smoothMouseX * 12;
    const hillY = h * 0.77;
    const grad = ctx.createLinearGradient(0, hillY - 60, 0, h);
    grad.addColorStop(0, this.theme.hillFar[0]);
    grad.addColorStop(1, this.theme.hillFar[1]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-40, h);
    ctx.lineTo(-40, hillY + 12);
    ctx.quadraticCurveTo(w * 0.22 + px, hillY - 58, w * 0.52 + px, hillY - 8);
    ctx.quadraticCurveTo(w * 0.8 + px, hillY + 34, w + 40, hillY - 30);
    ctx.lineTo(w + 40, h);
    ctx.closePath();
    ctx.fill();
  }

  _drawSnowGround(ctx, w, h) {
    const px = this.smoothMouseX * 8;
    const base = this.treeBaseY;

    const backGrad = ctx.createLinearGradient(0, base - 30, 0, h);
    backGrad.addColorStop(0, this.theme.hillNear[1]);
    backGrad.addColorStop(1, '#8fa6be');
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.moveTo(-40, h);
    ctx.lineTo(-40, base + 12);
    ctx.quadraticCurveTo(w * 0.35 + px * 0.6, base - 46, w + 40, base + 16);
    ctx.lineTo(w + 40, h);
    ctx.closePath();
    ctx.fill();

    const frontGrad = ctx.createLinearGradient(0, base - 16, 0, h);
    frontGrad.addColorStop(0, this.theme.hillNear[0]);
    frontGrad.addColorStop(0.65, this.theme.hillNear[1]);
    frontGrad.addColorStop(1, '#a5bad0');
    ctx.save();
    ctx.shadowColor = 'rgba(235, 246, 255, 0.35)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.moveTo(-40, h);
    ctx.lineTo(-40, base + 36);
    ctx.quadraticCurveTo(this.treeCx + px, base - 42, w + 40, base + 42);
    ctx.lineTo(w + 40, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawCozyCabin(ctx) {
    const cx = this.treeCx - this.treeHalfW * 1.65 + this.smoothMouseX * 8;
    const by = this.treeBaseY + 2 + this.smoothMouseY * 4;

    // Chimney smoke puffs behind roof
    for (const s of this.chimneySmoke) {
      ctx.fillStyle = `rgba(235, 244, 252, ${Math.max(0, s.alpha)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, by);

    // Warm window glow spill onto snow
    const spill = ctx.createRadialGradient(0, -18, 6, 0, -10, 95);
    spill.addColorStop(0, 'rgba(255, 206, 112, 0.34)');
    spill.addColorStop(1, 'transparent');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.arc(0, -14, 95, 0, Math.PI * 2);
    ctx.fill();

    // Chimney
    ctx.fillStyle = '#4c342b';
    ctx.fillRect(18, -76, 15, 30);

    // Cabin walls
    ctx.fillStyle = '#5a3a29';
    ctx.beginPath();
    ctx.roundRect(-48, -46, 96, 48, 3);
    ctx.fill();

    // Pitched snowy roof
    ctx.fillStyle = '#3d251b';
    ctx.beginPath();
    ctx.moveTo(-58, -44);
    ctx.lineTo(0, -82);
    ctx.lineTo(58, -44);
    ctx.closePath();
    ctx.fill();

    // Snow blanket on roof
    ctx.strokeStyle = '#eef5fb';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-56, -44);
    ctx.lineTo(0, -82);
    ctx.lineTo(56, -44);
    ctx.stroke();

    // Warm glowing windows
    const flicker = 0.85 + 0.15 * Math.sin(this.time * 4.2);
    ctx.fillStyle = `rgba(255, 218, 128, ${flicker})`;
    ctx.shadowColor = 'rgba(255, 200, 96, 0.85)';
    ctx.shadowBlur = 12;
    ctx.fillRect(-35, -32, 20, 18);
    ctx.fillRect(15, -32, 20, 18);
    ctx.shadowBlur = 0;

    // Window panes crossbars
    ctx.strokeStyle = '#4c2e20';
    ctx.lineWidth = 1.6;
    [-25, 25].forEach((wx) => {
      ctx.beginPath();
      ctx.moveTo(wx, -32);
      ctx.lineTo(wx, -14);
      ctx.moveTo(wx - 10, -23);
      ctx.lineTo(wx + 10, -23);
      ctx.stroke();
    });

    // Cabin door & tiny wreath
    ctx.fillStyle = '#3b2116';
    ctx.fillRect(-9, -28, 18, 30);
    ctx.strokeStyle = '#2d8a5e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -18, 4.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawSnowman(ctx) {
    const sx = this.treeCx + this.treeHalfW * 1.18 + this.smoothMouseX * 10;
    const jumpY = Math.sin(this.snowmanJump * Math.PI) * 24;
    const sy = this.treeBaseY + 6 + this.smoothMouseY * 5 - jumpY;
    const sway = Math.sin(this.time * 2.1) * 0.04;

    this.snowmanHitbox = { x: sx, y: sy - 34, r: 44 };

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sway);

    // Shadow
    ctx.fillStyle = 'rgba(10, 28, 38, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4 + jumpY * 0.5, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bottom snowball
    ctx.fillStyle = '#f2f7fc';
    ctx.beginPath();
    ctx.arc(0, -16, 20, 0, Math.PI * 2);
    ctx.fill();

    // Middle snowball
    ctx.beginPath();
    ctx.arc(0, -42, 15, 0, Math.PI * 2);
    ctx.fill();

    // Cozy red scarf
    ctx.fillStyle = '#d13644';
    ctx.beginPath();
    ctx.roundRect(-14, -55, 28, 7, 3);
    ctx.fill();
    ctx.fillRect(6, -50, 6, 15);

    // Head
    ctx.fillStyle = '#f7fbff';
    ctx.beginPath();
    ctx.arc(0, -64, 11.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & carrot nose
    ctx.fillStyle = '#1b2730';
    ctx.beginPath();
    ctx.arc(-4, -67, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -67, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f58231';
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(10, -62);
    ctx.lineTo(0, -60);
    ctx.closePath();
    ctx.fill();

    // Top hat
    ctx.fillStyle = '#1d2934';
    ctx.fillRect(-13, -75, 26, 3.5);
    ctx.fillRect(-8.5, -88, 17, 14);
    ctx.fillStyle = '#d13644';
    ctx.fillRect(-8.5, -78, 17, 3);

    // Waving twig arms
    ctx.strokeStyle = '#5c3c29';
    ctx.lineWidth = 2;
    const wave = Math.sin(this.time * 4.5) * 4;
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(-28, -54 + wave);
    ctx.moveTo(14, -44);
    ctx.lineTo(28, -54 - wave);
    ctx.stroke();

    ctx.restore();
  }

  _drawTree(ctx) {
    const cx = this.treeCx + this.smoothMouseX * 10;
    const py = this.smoothMouseY * 5;
    const topY = this.treeTopY + py;
    const baseY = this.treeBaseY + py;
    const h = this.treeHeight;
    const halfW = this.treeHalfW;

    ctx.save();

    ctx.fillStyle = 'rgba(10, 28, 38, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 6, halfW * 0.82, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Radiant emerald-gold aura
    const aura = ctx.createRadialGradient(cx, topY + h * 0.52, 15, cx, topY + h * 0.52, h * 0.62);
    aura.addColorStop(0, 'rgba(46, 178, 138, 0.28)');
    aura.addColorStop(0.55, 'rgba(243, 210, 122, 0.1)');
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, topY + h * 0.52, h * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#3a251c';
    ctx.fillRect(cx - halfW * 0.08, baseY - 22, halfW * 0.16, 28);

    // 5 Evergreen Tiers
    const tiers = 5;
    for (let i = tiers - 1; i >= 0; i--) {
      const tTop = topY + (i / tiers) * h * 0.78;
      const tBot = topY + ((i + 1.32) / tiers) * h * 0.84;
      const tW = halfW * (0.28 + (i / (tiers - 1)) * 0.74);

      const grad = ctx.createLinearGradient(cx, tTop, cx, tBot);
      grad.addColorStop(0, this.theme.treeInner);
      grad.addColorStop(1, this.theme.treeOuter);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, tTop);
      ctx.quadraticCurveTo(cx + tW * 0.55, (tTop + tBot) * 0.52, cx + tW, tBot);
      ctx.quadraticCurveTo(cx + tW * 0.5, tBot + 14, cx, tBot + 5);
      ctx.quadraticCurveTo(cx - tW * 0.5, tBot + 14, cx - tW, tBot);
      ctx.quadraticCurveTo(cx - tW * 0.55, (tTop + tBot) * 0.52, cx, tTop);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(225, 240, 248, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    this._drawGarlands(ctx, cx, topY, h, halfW);
    this._drawTreeEmbers(ctx, cx, topY, h, halfW);
    this._drawStarTopper(ctx, cx, topY);
    ctx.restore();
  }

  _drawGarlands(ctx, cx, topY, h, halfW) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const turns = 4.6;
    const steps = 110;

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const fracFromBottom = i / steps;
      const fracFromTop = 1 - fracFromBottom * 0.92;
      const y = topY + fracFromTop * h * 0.92;
      const radius = fracFromTop * halfW * 0.92;
      const angle = fracFromBottom * Math.PI * 2 * turns;
      const x = cx + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(243, 210, 122, 0.52)';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = 'rgba(243, 210, 122, 0.8)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (let i = 2; i <= steps; i += 4) {
      const fracFromBottom = i / steps;
      const fracFromTop = 1 - fracFromBottom * 0.92;
      const y = topY + fracFromTop * h * 0.92;
      const radius = fracFromTop * halfW * 0.92;
      const angle = fracFromBottom * Math.PI * 2 * turns;
      const x = cx + Math.sin(angle) * radius;

      const twinkle = 0.45 + 0.55 * Math.sin(this.time * 3.1 + i * 0.7) ** 2;
      const isWarmWhite = i % 8 === 0;
      const bulbR = (isWarmWhite ? 3.2 : 2.3) * (0.75 + twinkle * 0.35);

      const g = ctx.createRadialGradient(x, y, 0.4, x, y, bulbR * 3.6);
      g.addColorStop(0, isWarmWhite ? `rgba(255, 252, 238, ${0.95 * twinkle})` : `rgba(250, 224, 146, ${0.9 * twinkle})`);
      g.addColorStop(0.45, `rgba(243, 210, 122, ${0.32 * twinkle})`);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, bulbR * 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTreeEmbers(ctx, cx, topY, h, halfW) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.treeEmbers) {
      const y = topY + e.ry * h * 0.92;
      const x = cx + e.rxNorm * (e.ry * halfW * 0.92);
      const twinkle = 0.25 + 0.75 * Math.sin(this.time * 2.5 + e.phase) ** 2;
      ctx.fillStyle = e.gold ? `rgba(250, 226, 152, ${0.75 * twinkle})` : `rgba(116, 235, 198, ${0.62 * twinkle})`;
      ctx.beginPath();
      ctx.arc(x, y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawStarTopper(ctx, cx, topY) {
    const pulse = 1 + Math.sin(this.time * 2.6) * 0.08;
    const outerR = 20 * pulse;
    const innerR = 7.5 * pulse;

    ctx.save();
    ctx.translate(cx, topY - 4);
    ctx.globalCompositeOperation = 'lighter';

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 62 * pulse);
    halo.addColorStop(0, 'rgba(255, 246, 206, 0.85)');
    halo.addColorStop(0.35, 'rgba(243, 210, 122, 0.32)');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 62 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (this.starBurstAlpha > 0) {
      const ringR = 24 + (1 - this.starBurstAlpha) * 110;
      ctx.strokeStyle = `rgba(250, 227, 162, ${this.starBurstAlpha * 0.75})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#fff6d1';
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? (i % 4 === 0 ? outerR : outerR * 0.68) : innerR * 0.6;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawGifts(ctx) {
    const cx = this.treeCx + this.smoothMouseX * 10;
    const baseY = this.treeBaseY + this.smoothMouseY * 5;
    const scale = Math.min(1, this.treeHeight / 480);
    this.giftRects = [];

    GIFT_SPECS.forEach((g, idx) => {
      const gw = g.w * scale;
      const gh = g.h * scale;
      const gx = cx + g.rx * this.treeHalfW * 1.15 - gw / 2;
      const bounceOffset = Math.sin(this.giftBounces[idx] * Math.PI) * 14;
      const gy = baseY - gh + 14 - bounceOffset;
      this.giftRects.push({ x: gx, y: gy, w: gw, h: gh });

      ctx.save();
      ctx.translate(gx + gw / 2, gy + gh / 2);
      ctx.rotate(g.tilt);

      ctx.fillStyle = 'rgba(8, 22, 32, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, gh / 2 + 2 + bounceOffset * 0.3, gw * 0.52, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = g.body;
      ctx.beginPath();
      ctx.roundRect(-gw / 2, -gh / 2, gw, gh, 4);
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(0, -gh / 2, gw / 2, gh);

      ctx.fillStyle = g.ribbon;
      ctx.fillRect(-3.5, -gh / 2, 7, gh);
      ctx.fillRect(-gw / 2, -3.5, gw, 7);

      ctx.strokeStyle = g.ribbon;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-6, -gh / 2 - 3, 6, 3.5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(6, -gh / 2 - 3, 6, 3.5, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  _drawSnowflakes(ctx) {
    ctx.fillStyle = '#ffffff';
    for (const f of this.snowflakes) {
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawParticles(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.burstParticles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const d of this.cursorDust) {
      ctx.globalAlpha = Math.max(0, d.life * 0.7);
      ctx.fillStyle = '#fae3a2';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  _drawFloatingHearts(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const fh of this.floatingHearts) {
      ctx.globalAlpha = Math.max(0, fh.life);
      ctx.font = `${Math.round(fh.size)}px "Segoe UI Emoji", sans-serif`;
      ctx.fillText(fh.emoji, fh.x, fh.y);
    }
    ctx.globalAlpha = 1;
  }
}
