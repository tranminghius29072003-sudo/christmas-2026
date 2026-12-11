/**
 * Polaroid Photo Memory Wall Manager.
 * Supports uploading real photos (auto-compressed via Canvas for localStorage),
 * festive stickers, heart reactions, and illustrated default winter keepsakes.
 */

const STORAGE_KEY = 'xmas2026_memories_v2';

/**
 * Generates an illustrated festive SVG data URL for starter memories (zero external dependencies).
 */
function makeStarterArt(bgA, bgB, emoji, subtitle) {
  const safeSubtitle = subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgA}"/>
        <stop offset="100%" stop-color="${bgB}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="480" fill="url(#g)"/>
    <circle cx="110" cy="90" r="3" fill="#fae3a2" opacity="0.8"/>
    <circle cx="480" cy="110" r="4" fill="#fff" opacity="0.7"/>
    <circle cx="320" cy="70" r="2.5" fill="#fae3a2" opacity="0.9"/>
    <circle cx="520" cy="240" r="3" fill="#fff" opacity="0.5"/>
    <circle cx="90" cy="280" r="2.5" fill="#fae3a2" opacity="0.6"/>
    <ellipse cx="300" cy="465" rx="340" ry="70" fill="#e6eff6" opacity="0.16"/>
    <text x="300" y="235" text-anchor="middle" font-size="108">${emoji}</text>
    <text x="300" y="345" text-anchor="middle" fill="#fae3a2" font-family="'Be Vietnam Pro', system-ui, sans-serif" font-weight="500" font-size="27">${safeSubtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEFAULT_MEMORIES = [
  {
    id: 'starter-1',
    author: 'Hiếu',
    caption: 'Cảm ơn mọi người đã đồng hành và tạo nên thật nhiều kỷ niệm đáng nhớ trong năm 2026!',
    tag: '✨ Bên Hiếu',
    date: '24.12.2026',
    hearts: 12,
    liked: false,
    tilt: -2.2,
    image: makeStarterArt('#0e323d', '#071720', '🎄', 'Giáng Sinh Ấm Áp 2026'),
  },
  {
    id: 'starter-2',
    author: 'Hội Bạn Thân',
    caption: 'Một ly cacao nóng, tiếng nhạc Noel vang lên và cả đám cười nghiêng ngả suốt tối đông.',
    tag: '❄️ Mùa đông ấm',
    date: '22.12.2026',
    hearts: 9,
    liked: false,
    tilt: 1.8,
    image: makeStarterArt('#2c1824', '#120a10', '☕', 'Đêm Cacao & Tiếng Cười'),
  },
  {
    id: 'starter-3',
    author: 'Team Noel',
    caption: 'Tải ảnh kỷ niệm của bạn lên đây để treo chung lên bức tường lung linh này nhé!',
    tag: '📸 Chung vui',
    date: '20.12.2026',
    hearts: 7,
    liked: false,
    tilt: -1.2,
    image: makeStarterArt('#122442', '#070f21', '📸', 'Lưu Giữ Khoảnh Khắc'),
  },
];

/**
 * Compress an uploaded image File into a crisp max-720px JPEG data URL.
 */
export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height / width) * maxDim);
            width = maxDim;
          } else {
            width = Math.round((width / height) * maxDim);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export class MemoryWallManager {
  constructor() {
    this.items = this._load();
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
    return structuredClone(DEFAULT_MEMORIES);
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items.slice(0, 18)));
    } catch {
      // If storage quota is tight, keep newest 8 items
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items.slice(0, 8)));
      } catch {
        // ignore
      }
    }
  }

  getAll() {
    return this.items;
  }

  addMemory({ author, caption, tag, image }) {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
    const entry = {
      id: `mem-${Date.now()}`,
      author: author.trim() || 'Người thương ẩn danh',
      caption: caption.trim() || 'Kỷ niệm đẹp mùa Giáng Sinh 2026 ✨',
      tag: tag || '🎄 Noel 2026',
      date: dateStr,
      hearts: 1,
      liked: true,
      tilt: Number(((Math.random() - 0.5) * 4.2).toFixed(1)),
      image,
      isUserUploaded: true,
    };
    this.items.unshift(entry);
    this._save();
    return entry;
  }

  toggleHeart(id) {
    const item = this.items.find((m) => m.id === id);
    if (!item) return null;
    item.liked = !item.liked;
    item.hearts += item.liked ? 1 : -1;
    this._save();
    return item;
  }

  removeMemory(id) {
    this.items = this.items.filter((m) => m.id !== id);
    this._save();
  }
}
