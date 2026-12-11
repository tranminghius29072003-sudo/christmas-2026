/**
 * Santa Claus Wish Post (Bưu Điện Bắc Cực) Manager.
 * Stores wishes sent to Santa, generates personalized warm replies,
 * and integrates with the live night sky Wish Lanterns.
 */

import { SANTA_REPLIES } from './config.js';

const STORAGE_KEY = 'xmas2026_santa_wishes_v1';

const DEFAULT_WISHES = [
  {
    id: 'sw-1',
    name: 'Hiếu',
    niceLevel: 'Ngoan nhất vũ trụ 🌟',
    wish: 'Ước cho tất cả mọi người xung quanh mình một mùa Giáng Sinh thật bình an, mạnh khỏe và luôn giữ nụ cười trên môi!',
    date: '24.12.2026',
  },
];

export class SantaPostManager {
  constructor() {
    this.wishes = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return structuredClone(DEFAULT_WISHES);
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.wishes.slice(0, 25)));
    } catch {
      // ignore
    }
  }

  getAll() {
    return this.wishes;
  }

  sendWish({ name, niceLevel, wish }) {
    const cleanName = name.trim() || 'Bạn nhỏ dễ thương';
    const cleanWish = wish.trim();
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;

    const entry = {
      id: `sw-${Date.now()}`,
      name: cleanName,
      niceLevel,
      wish: cleanWish,
      date,
    };

    this.wishes.unshift(entry);
    this._save();

    const template = SANTA_REPLIES[Math.floor(Math.random() * SANTA_REPLIES.length)];
    const reply = template.replace('{name}', cleanName);
    return { entry, reply };
  }
}
