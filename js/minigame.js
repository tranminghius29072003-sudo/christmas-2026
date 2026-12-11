/**
 * Easy, joyful 60fps Canvas Mini-Game: "Hứng Quà Đêm Noel".
 * Reach 100 points to earn the Christmas Recognition Certificate & unlock the Mystery Gift Box!
 */

const TARGET_SCORE = 100;

const ITEM_TYPES = [
  { kind: 'gift', emoji: '🎁', points: 15, radius: 22, speed: 155, weight: 0.48 },
  { kind: 'star', emoji: '⭐', points: 25, radius: 20, speed: 185, weight: 0.28 },
  { kind: 'candy', emoji: '🍬', points: 10, radius: 18, speed: 145, weight: 0.18 },
  { kind: 'coal', emoji: '🧊', points: -10, radius: 17, speed: 165, weight: 0.06 },
];

export class GiftCatchGame {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 520;
    this.height = 340;
    this.running = false;
    this.won = false;
    this.score = 0;
    this.combo = 0;
    this.time = 0;

    this.sleighX = this.width / 2;
    this.targetSleighX = this.width / 2;
    this.sleighW = 86;
    this.sleighH = 26;

    this.items = [];
    this.popups = [];
    this.sparks = [];
    this.spawnTimer = 0;
    this.keys = { left: false, right: false };

    this.rafId = null;
    this.lastTime = performance.now();

    this._bindControls();
  }

  _bindControls() {
    const moveToClientX = (clientX) => {
      if (!this.running) return;
      const rect = this.canvas.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * this.width;
      this.targetSleighX = Math.max(this.sleighW / 2, Math.min(this.width - this.sleighW / 2, relX));
    };

    this.canvas.addEventListener('pointermove', (e) => moveToClientX(e.clientX));
    this.canvas.addEventListener('pointerdown', (e) => moveToClientX(e.clientX));

    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
    });
  }

  start() {
    this.stop();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.running = true;
    this.won = false;
    this.score = 0;
    this.combo = 0;
    this.items = [];
    this.popups = [];
    this.sparks = [];
    this.sleighX = this.width / 2;
    this.targetSleighX = this.width / 2;
    this.spawnTimer = 0.25;
    this.lastTime = performance.now();

    if (this.callbacks.onScore) this.callbacks.onScore(0, TARGET_SCORE);

    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this._update(dt);
      this._render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _pickType() {
    let r = Math.random();
    for (const t of ITEM_TYPES) {
      r -= t.weight;
      if (r <= 0) return t;
    }
    return ITEM_TYPES[0];
  }

  _spawnSparks(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const spd = 40 + Math.random() * 80;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        life: 1,
        color,
      });
    }
  }

  _update(dt) {
    this.time += dt;

    // Keyboard movement
    const keySpeed = 380;
    if (this.keys.left) this.targetSleighX -= keySpeed * dt;
    if (this.keys.right) this.targetSleighX += keySpeed * dt;
    this.targetSleighX = Math.max(this.sleighW / 2, Math.min(this.width - this.sleighW / 2, this.targetSleighX));

    // Smooth sleigh glide
    this.sleighX += (this.targetSleighX - this.sleighX) * Math.min(1, dt * 16);

    // Spawn falling items generously
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const type = this._pickType();
      this.items.push({
        ...type,
        x: 34 + Math.random() * (this.width - 68),
        y: -26,
        sway: Math.random() * Math.PI * 2,
      });
      this.spawnTimer = 0.52 + Math.random() * 0.28;
    }

    const sleighY = this.height - 34;

    // Update falling items & check collisions
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.speed * dt;
      it.x += Math.sin(this.time * 3 + it.sway) * 20 * dt;

      const hitY = it.y + it.radius >= sleighY - 14 && it.y - it.radius <= sleighY + 14;
      const hitX = Math.abs(it.x - this.sleighX) <= this.sleighW * 0.58 + it.radius * 0.5;

      if (hitY && hitX) {
        this.items.splice(i, 1);

        if (it.points > 0) {
          this.combo += 1;
          const bonus = this.combo >= 4 ? 5 : 0;
          const gained = it.points + bonus;
          this.score = Math.min(TARGET_SCORE, this.score + gained);
          this._spawnSparks(it.x, sleighY - 10, it.kind === 'star' ? '#fae3a2' : '#7ef2d4');
          this.popups.push({
            x: it.x,
            y: sleighY - 22,
            text: bonus > 0 ? `+${gained} 🔥` : `+${gained}`,
            color: '#fae3a2',
            life: 1,
          });
          if (this.callbacks.onCatch) this.callbacks.onCatch(it.kind === 'star' || bonus > 0);
        } else {
          this.combo = 0;
          this.score = Math.max(0, this.score + it.points);
          this._spawnSparks(it.x, sleighY - 10, '#94a3b8');
          this.popups.push({
            x: it.x,
            y: sleighY - 22,
            text: `${it.points}`,
            color: '#fca5a5',
            life: 1,
          });
          if (this.callbacks.onOops) this.callbacks.onOops();
        }

        if (this.callbacks.onScore) this.callbacks.onScore(this.score, TARGET_SCORE);

        if (this.score >= TARGET_SCORE && !this.won) {
          this.won = true;
          this.running = false;
          this._render();
          if (this.callbacks.onWin) this.callbacks.onWin(this.score);
          return;
        }
        continue;
      }

      if (it.y > this.height + 32) {
        this.items.splice(i, 1);
      }
    }

    // Update popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 38 * dt;
      p.life -= dt * 1.35;
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      s.life -= dt * 2.1;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  _render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Winter night game backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#071620');
    bg.addColorStop(1, '#102b36');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle snow floor
    ctx.fillStyle = 'rgba(225, 240, 250, 0.14)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h + 12, w * 0.65, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Falling items
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const it of this.items) {
      // Soft glow behind item
      const g = ctx.createRadialGradient(it.x, it.y, 2, it.x, it.y, it.radius * 1.4);
      g.addColorStop(0, it.points > 0 ? 'rgba(250, 227, 162, 0.38)' : 'rgba(148, 163, 184, 0.25)');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.fillText(it.emoji, it.x, it.y);
    }

    // Sleigh / Catcher Basket
    const sy = h - 34;
    ctx.save();
    ctx.translate(this.sleighX, sy);

    // Glow under sleigh
    const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, 56);
    sg.addColorStop(0, 'rgba(243, 210, 122, 0.35)');
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // Sleigh body (rich festive red & gold trim)
    ctx.fillStyle = '#c83442';
    ctx.beginPath();
    ctx.roundRect(-this.sleighW / 2, -12, this.sleighW, 22, [6, 6, 12, 12]);
    ctx.fill();

    ctx.strokeStyle = '#fae3a2';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Sleigh gold runner
    ctx.strokeStyle = '#f3d27a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-this.sleighW / 2 - 4, 14);
    ctx.quadraticCurveTo(0, 18, this.sleighW / 2 + 6, 12);
    ctx.stroke();

    ctx.font = '15px "Segoe UI Emoji", sans-serif';
    ctx.fillText('🛷', 0, -1);
    ctx.restore();

    // Sparks
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score popups
    ctx.font = '600 15px "Be Vietnam Pro", sans-serif';
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
}
