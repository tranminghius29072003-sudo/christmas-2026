/**
 * Zero-dependency Node.js Full-Stack Server for Christmas Village 2026.
 * Provides:
 * - Static file serving
 * - Shared Rooms (?room=...) with JSON persistence (data/rooms.json)
 * - Shared Wishes to Santa (live synced via SSE)
 * - Shared Polaroid Memories with strict 3-tier Privacy:
 *     1. 'public'  -> Everyone in the room sees the photo
 *     2. 'private' -> Only the author sees the photo
 *     3. 'secret'  -> Only the designated recipient (matching name + optional passcode) can unlock & see the photo
 * - Live Together Effects (fireworks, sleigh, heart shower) broadcast to all room participants!
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4173;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'rooms.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

// In-memory store + SSE clients per room
let roomsDB = loadDB();
const sseClients = new Map(); // roomId -> Set<res>

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDB() {
  try {
    ensureDataDir();
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch {
    // fallback to fresh db
  }
  return {};
}

function saveDB() {
  try {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(roomsDB, null, 2), 'utf8');
  } catch {
    // ignore write errors
  }
}

function normalizeName(str) {
  return String(str || '').trim().toLowerCase();
}

function sanitizeRoomId(raw) {
  const clean = String(raw || 'NOEL-2026')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  return clean || 'NOEL-2026';
}

function makeStarterArt(bgA, bgB, emoji, subtitle) {
  const safe = subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></linearGradient></defs>
    <rect width="600" height="480" fill="url(#g)"/>
    <circle cx="110" cy="90" r="3" fill="#fae3a2" opacity="0.8"/>
    <circle cx="480" cy="110" r="4" fill="#fff" opacity="0.7"/>
    <circle cx="320" cy="70" r="2.5" fill="#fae3a2" opacity="0.9"/>
    <ellipse cx="300" cy="465" rx="340" ry="70" fill="#e6eff6" opacity="0.16"/>
    <text x="300" y="235" text-anchor="middle" font-size="108">${emoji}</text>
    <text x="300" y="345" text-anchor="middle" fill="#fae3a2" font-family="'Be Vietnam Pro', system-ui, sans-serif" font-weight="500" font-size="27">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getOrCreateRoom(roomId) {
  const id = sanitizeRoomId(roomId);
  if (!roomsDB[id]) {
    roomsDB[id] = {
      id,
      createdAt: Date.now(),
      wishes: [
        {
          id: 'w-init-1',
          name: 'Hiếu',
          niceLevel: 'Ngoan nhất vũ trụ 🌟',
          wish: 'Chúc tất cả bạn bè và người thân một mùa Giáng Sinh 2026 thật bình an, ấm áp và tràn ngập tiếng cười bên nhau!',
          blessings: 5,
          date: '24.12.2026',
        },
      ],
      memories: [
        {
          id: 'm-init-1',
          author: 'Hiếu',
          caption: 'Chào mừng mọi người đến Ngôi Làng Giáng Sinh 2026! Tải ảnh kỷ niệm lên đây chung vui nhé!',
          tag: '✨ Bên Hiếu',
          privacy: 'public',
          targetName: '',
          passcode: '',
          date: '24.12.2026',
          hearts: 8,
          image: makeStarterArt('#0e323d', '#071720', '🎄', 'Giáng Sinh Ấm Áp 2026'),
        },
        {
          id: 'm-init-2',
          author: 'Hội Bạn Thân',
          caption: 'Một đêm đông có cacao nóng, có pháo hoa và có những người mình thương nhất.',
          tag: '❄️ Mùa đông ấm',
          privacy: 'public',
          targetName: '',
          passcode: '',
          date: '23.12.2026',
          hearts: 6,
          image: makeStarterArt('#2c1824', '#120a10', '☕', 'Đêm Cacao & Tiếng Cười'),
        },
      ],
    };
    saveDB();
  }
  return roomsDB[id];
}

/**
 * Enforce 3-tier privacy when returning memories to a viewer.
 * Never leak private/secret image payloads to unauthorized viewers!
 */
function filterMemoriesForViewer(memories, viewerName) {
  const vNorm = normalizeName(viewerName);
  const result = [];

  for (const m of memories) {
    const authorNorm = normalizeName(m.author);
    const targetNorm = normalizeName(m.targetName);
    const isAuthor = vNorm && vNorm === authorNorm;

    if (m.privacy === 'private') {
      if (!isAuthor) continue; // Strictly invisible to everyone except author
      result.push({ ...m, locked: false, hasPasscode: false, passcode: undefined });
      continue;
    }

    if (m.privacy === 'secret') {
      const isRecipient = vNorm && vNorm === targetNorm;
      const needsCode = Boolean(m.passcode);
      if (isAuthor || (isRecipient && !needsCode)) {
        result.push({ ...m, locked: false, hasPasscode: needsCode, passcode: undefined });
      } else {
        // Send a masked envelope card without the actual image or caption!
        result.push({
          id: m.id,
          author: m.author,
          tag: m.tag,
          privacy: 'secret',
          targetName: m.targetName,
          date: m.date,
          hearts: m.hearts,
          locked: true,
          hasPasscode: needsCode,
          caption: `Ảnh bí mật chỉ dành riêng cho ${m.targetName}`,
          image: null,
        });
      }
      continue;
    }

    // Public
    result.push({ ...m, locked: false, hasPasscode: false, passcode: undefined });
  }
  return result;
}

function broadcastRoom(roomId, eventName, data) {
  const clients = sseClients.get(roomId);
  if (!clients) return;
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function readJsonBody(req, maxBytes = 2_500_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // ---------------- SSE Real-Time Room Stream ----------------
  const sseMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/events$/);
  if (req.method === 'GET' && sseMatch) {
    const roomId = sanitizeRoomId(sseMatch[1]);
    getOrCreateRoom(roomId);

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`event: connected\ndata: ${JSON.stringify({ roomId })}\n\n`);

    if (!sseClients.has(roomId)) sseClients.set(roomId, new Set());
    sseClients.get(roomId).add(res);

    const ping = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(ping);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(ping);
      sseClients.get(roomId)?.delete(res);
    });
    return;
  }

  // ---------------- GET Room State ----------------
  const roomMatch = pathname.match(/^\/api\/rooms\/([^/]+)$/);
  if (req.method === 'GET' && roomMatch) {
    const room = getOrCreateRoom(roomMatch[1]);
    const viewer = parsedUrl.searchParams.get('viewer') || '';
    const onlineCount = Math.max(1, sseClients.get(room.id)?.size || 1);
    return sendJson(res, 200, {
      id: room.id,
      onlineCount,
      wishes: room.wishes,
      memories: filterMemoriesForViewer(room.memories, viewer),
    });
  }

  // ---------------- POST Shared Wish to Santa ----------------
  const wishPostMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/wishes$/);
  if (req.method === 'POST' && wishPostMatch) {
    try {
      const room = getOrCreateRoom(wishPostMatch[1]);
      const body = await readJsonBody(req, 50_000);
      const name = String(body.name || 'Bạn nhỏ dễ thương').trim().slice(0, 36);
      const wish = String(body.wish || '').trim().slice(0, 240);
      const niceLevel = String(body.niceLevel || 'Ngoan nhất vũ trụ 🌟').slice(0, 40);
      if (!wish) return sendJson(res, 400, { error: 'Thiếu nội dung điều ước' });

      const now = new Date();
      const date = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
      const entry = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        niceLevel,
        wish,
        blessings: 1,
        date,
      };
      room.wishes.unshift(entry);
      room.wishes = room.wishes.slice(0, 60);
      saveDB();

      broadcastRoom(room.id, 'wish_added', entry);
      return sendJson(res, 201, entry);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // ---------------- POST Bless a Wish ----------------
  const blessMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/wishes\/([^/]+)\/bless$/);
  if (req.method === 'POST' && blessMatch) {
    const room = getOrCreateRoom(blessMatch[1]);
    const wish = room.wishes.find((w) => w.id === blessMatch[2]);
    if (!wish) return sendJson(res, 404, { error: 'Not found' });
    wish.blessings = (wish.blessings || 0) + 1;
    saveDB();
    broadcastRoom(room.id, 'wish_blessed', { id: wish.id, blessings: wish.blessings });
    return sendJson(res, 200, { id: wish.id, blessings: wish.blessings });
  }

  // ---------------- POST Shared Polaroid Memory (with 3-tier privacy) ----------------
  const memPostMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/memories$/);
  if (req.method === 'POST' && memPostMatch) {
    try {
      const room = getOrCreateRoom(memPostMatch[1]);
      const body = await readJsonBody(req, 2_500_000);
      const author = String(body.author || 'Ẩn danh').trim().slice(0, 36);
      const caption = String(body.caption || '').trim().slice(0, 160);
      const tag = String(body.tag || '🎄 Noel 2026').slice(0, 28);
      const privacy = ['public', 'private', 'secret'].includes(body.privacy) ? body.privacy : 'public';
      const targetName = privacy === 'secret' ? String(body.targetName || '').trim().slice(0, 36) : '';
      const passcode = privacy === 'secret' ? String(body.passcode || '').trim().slice(0, 20) : '';
      const image = String(body.image || '');

      if (!image.startsWith('data:image/')) {
        return sendJson(res, 400, { error: 'Ảnh không hợp lệ' });
      }
      if (privacy === 'secret' && !targetName) {
        return sendJson(res, 400, { error: 'Vui lòng nhập tên người ấy để gửi ảnh riêng' });
      }

      const now = new Date();
      const date = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
      const entry = {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author,
        caption,
        tag,
        privacy,
        targetName,
        passcode,
        date,
        hearts: 1,
        image,
      };

      room.memories.unshift(entry);
      room.memories = room.memories.slice(0, 45);
      saveDB();

      // Notify room to refresh memories (each client fetches with its own viewer identity)
      broadcastRoom(room.id, 'memories_updated', { id: entry.id, privacy: entry.privacy, author: entry.author });
      return sendJson(res, 201, { ...entry, passcode: undefined, locked: false });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // ---------------- POST Unlock Secret Memory ("Chỉ người ấy thấy") ----------------
  const unlockMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/memories\/([^/]+)\/unlock$/);
  if (req.method === 'POST' && unlockMatch) {
    try {
      const room = getOrCreateRoom(unlockMatch[1]);
      const mem = room.memories.find((m) => m.id === unlockMatch[2]);
      if (!mem) return sendJson(res, 404, { error: 'Không tìm thấy ảnh' });

      const body = await readJsonBody(req, 10_000);
      const viewerNorm = normalizeName(body.viewerName);
      const code = String(body.passcode || '').trim();

      const isAuthor = viewerNorm && viewerNorm === normalizeName(mem.author);
      const isTarget = viewerNorm && viewerNorm === normalizeName(mem.targetName);
      const codeOk = !mem.passcode || code.toLowerCase() === mem.passcode.toLowerCase();

      if (isAuthor || (isTarget && codeOk)) {
        return sendJson(res, 200, {
          ...mem,
          locked: false,
          hasPasscode: Boolean(mem.passcode),
          passcode: undefined,
        });
      }
      return sendJson(res, 403, {
        error: isTarget
          ? 'Mật mã bí mật chưa đúng rồi, thử lại nhé!'
          : `Ảnh này chỉ dành riêng cho "${mem.targetName}" thôi nhé 🔒`,
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // ---------------- POST Heart Memory ----------------
  const heartMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/memories\/([^/]+)\/heart$/);
  if (req.method === 'POST' && heartMatch) {
    const room = getOrCreateRoom(heartMatch[1]);
    const mem = room.memories.find((m) => m.id === heartMatch[2]);
    if (!mem) return sendJson(res, 404, { error: 'Not found' });
    mem.hearts = (mem.hearts || 0) + 1;
    saveDB();
    broadcastRoom(room.id, 'memory_hearted', { id: mem.id, hearts: mem.hearts });
    return sendJson(res, 200, { id: mem.id, hearts: mem.hearts });
  }

  // ---------------- POST Live Together Spark (Fireworks / Sleigh / Hearts) ----------------
  const sparkMatch = pathname.match(/^\/api\/rooms\/([^/]+)\/spark$/);
  if (req.method === 'POST' && sparkMatch) {
    try {
      const room = getOrCreateRoom(sparkMatch[1]);
      const body = await readJsonBody(req, 10_000);
      const payload = {
        type: String(body.type || 'fireworks'),
        from: String(body.from || 'Một người bạn').slice(0, 32),
      };
      broadcastRoom(room.id, 'live_spark', payload);
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // ---------------- Static File Serving ----------------
  const safePath = path.normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Christmas Village 2026 server running at http://localhost:${PORT}`);
});
