/**
 * Mystery Gift Box (Gacha) with Guaranteed Lucky Jackpot "CÓ HIẾU!"
 * + Golden VIP Voucher PNG Exporter + localStorage collection.
 */

import { PRIZE_POOL } from './config.js';

const STORAGE_KEY = 'xmas2026_rewards_v1';

export class GiftBoxManager {
  constructor() {
    this.state = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      tickets: 0,
      wins: 0,
      bestScore: 0,
      claimedIds: [],
    };
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore
    }
  }

  grantGameVictory(score) {
    this.state.wins += 1;
    this.state.tickets += 1;
    this.state.bestScore = Math.max(this.state.bestScore, score);
    this._save();
    return this.state;
  }

  canOpenBox() {
    return this.state.tickets > 0;
  }

  openMysteryBox() {
    if (this.state.tickets <= 0) return null;
    this.state.tickets -= 1;

    // First ever reward is ALWAYS the luckiest Jackpot: "CÓ HIẾU!"
    let prize;
    if (!this.state.claimedIds.includes('co-hieu')) {
      prize = PRIZE_POOL.find((p) => p.id === 'co-hieu');
    } else {
      const remaining = PRIZE_POOL.filter((p) => !this.state.claimedIds.includes(p.id));
      if (remaining.length > 0) {
        prize = remaining[Math.floor(Math.random() * remaining.length)];
      } else {
        prize = PRIZE_POOL[Math.floor(Math.random() * PRIZE_POOL.length)];
      }
    }

    if (prize && !this.state.claimedIds.includes(prize.id)) {
      this.state.claimedIds.push(prize.id);
    }
    this._save();
    return prize;
  }

  getClaimedPrizes() {
    return this.state.claimedIds
      .map((id) => PRIZE_POOL.find((p) => p.id === id))
      .filter(Boolean);
  }
}

/**
 * Download a golden keepsake VIP Voucher PNG for the won prize (especially "CÓ HIẾU!").
 */
export function exportVoucherAsPNG(prize, recipientName = 'Bạn') {
  const w = 1080;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich midnight-gold background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0a1f28');
  bg.addColorStop(0.5, '#133742');
  bg.addColorStop(1, '#08151c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle sparkles
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 227, 162, 0.5)' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc((i * 211) % w, (i * 137) % h, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer gold foil ticket border
  const pad = 44;
  ctx.strokeStyle = '#f3d27a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 28);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(243, 210, 122, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pad + 16, pad + 16, w - (pad + 16) * 2, h - (pad + 16) * 2, 20);
  ctx.stroke();

  // Rarity pill
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fae3a2';
  ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`✦  ${prize.rarity}  ✦`, w / 2, 125);

  // Emoji crown/icon
  ctx.font = '72px "Segoe UI Emoji", sans-serif';
  ctx.fillText(prize.icon, w / 2, 215);

  // Prize Title
  ctx.fillStyle = '#fae3a2';
  ctx.font = 'italic 600 60px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(prize.title, w / 2, 305);

  // Subtitle
  ctx.fillStyle = '#a8c9c1';
  ctx.font = '500 24px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`Chứng nhận trao tặng cho: ${recipientName}`, w / 2, 365);

  // Wrapped description
  ctx.fillStyle = '#e6f0f2';
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  const words = prize.description.split(/\s+/);
  let line = '';
  let y = 430;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > 820) {
      ctx.fillText(line, w / 2, y);
      line = word;
      y += 36;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, w / 2, y);

  // Voucher code footer
  ctx.fillStyle = 'rgba(243, 210, 122, 0.15)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 220, h - 135, 440, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#fae3a2';
  ctx.font = '600 20px monospace';
  ctx.fillText(`MÃ QUÀ: ${prize.voucherCode}`, w / 2, h - 103);

  const link = document.createElement('a');
  link.download = `Qua-Giang-Sinh-2026-${prize.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
