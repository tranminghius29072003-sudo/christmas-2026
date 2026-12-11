/**
 * Shared Room Real-Time Client (REST + Server-Sent Events).
 * Lets friends & family join the same ?room=..., see each other's Santa wishes live,
 * share Polaroid photos with 3-tier privacy, and trigger shared fireworks/hearts/sleigh!
 */

const USER_KEY = 'xmas2026_user_profile_v1';

export function getRoomIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') || 'NOEL-2026';
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
  return clean || 'NOEL-2026';
}

export function buildRoomShareURL(roomId) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('room', roomId);
  return url.toString();
}

export function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { name: '' };
}

export function saveProfile(name) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify({ name: name.trim() }));
  } catch {
    // ignore
  }
}

export class RoomClient {
  constructor(roomId, viewerName = '', handlers = {}) {
    this.roomId = roomId;
    this.viewerName = viewerName;
    this.handlers = handlers;
    this.eventSource = null;
    this.state = { id: roomId, onlineCount: 1, wishes: [], memories: [] };
  }

  setViewerName(name) {
    this.viewerName = name.trim();
    saveProfile(this.viewerName);
  }

  setRoom(roomId) {
    this.disconnect();
    this.roomId = roomId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24) || 'NOEL-2026';
    const url = new URL(window.location.href);
    url.searchParams.set('room', this.roomId);
    window.history.replaceState({}, '', url.toString());
  }

  async fetchState() {
    const q = encodeURIComponent(this.viewerName || '');
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomId)}?viewer=${q}`);
    if (!res.ok) throw new Error('Không tải được dữ liệu phòng');
    this.state = await res.json();
    return this.state;
  }

  connectStream() {
    this.disconnect();
    const es = new EventSource(`/api/rooms/${encodeURIComponent(this.roomId)}/events`);
    this.eventSource = es;

    es.addEventListener('wish_added', (e) => {
      const entry = JSON.parse(e.data);
      if (!this.state.wishes.some((w) => w.id === entry.id)) {
        this.state.wishes.unshift(entry);
      }
      this.handlers.onWishAdded?.(entry);
    });

    es.addEventListener('wish_blessed', (e) => {
      const { id, blessings } = JSON.parse(e.data);
      const w = this.state.wishes.find((x) => x.id === id);
      if (w) w.blessings = blessings;
      this.handlers.onWishesChanged?.(this.state.wishes);
    });

    es.addEventListener('memories_updated', async () => {
      await this.fetchState();
      this.handlers.onMemoriesChanged?.(this.state.memories);
    });

    es.addEventListener('memory_hearted', (e) => {
      const { id, hearts } = JSON.parse(e.data);
      const m = this.state.memories.find((x) => x.id === id);
      if (m) m.hearts = hearts;
      this.handlers.onMemoriesChanged?.(this.state.memories);
    });

    es.addEventListener('live_spark', (e) => {
      const spark = JSON.parse(e.data);
      this.handlers.onLiveSpark?.(spark);
    });
  }

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  async sendWish({ name, niceLevel, wish }) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomId)}/wishes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, niceLevel, wish }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gửi điều ước thất bại');
    return data;
  }

  async blessWish(wishId) {
    const res = await fetch(
      `/api/rooms/${encodeURIComponent(this.roomId)}/wishes/${encodeURIComponent(wishId)}/bless`,
      { method: 'POST' }
    );
    return res.json();
  }

  async uploadMemory(payload) {
    const res = await fetch(`/api/rooms/${encodeURIComponent(this.roomId)}/memories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Tải ảnh thất bại');
    await this.fetchState();
    return data;
  }

  async unlockSecretMemory(memoryId, passcode = '') {
    const res = await fetch(
      `/api/rooms/${encodeURIComponent(this.roomId)}/memories/${encodeURIComponent(memoryId)}/unlock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ viewerName: this.viewerName, passcode }),
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Không mở được ảnh bí mật');
    return data;
  }

  async heartMemory(memoryId) {
    const res = await fetch(
      `/api/rooms/${encodeURIComponent(this.roomId)}/memories/${encodeURIComponent(memoryId)}/heart`,
      { method: 'POST' }
    );
    return res.json();
  }

  async sendLiveSpark(type) {
    fetch(`/api/rooms/${encodeURIComponent(this.roomId)}/spark`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, from: this.viewerName || 'Một người bạn' }),
    }).catch(() => {});
  }
}
