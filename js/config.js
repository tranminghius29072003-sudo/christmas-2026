/**
 * Default content, themes, prizes (featuring Jackpot "Có Hiếu"),
 * Santa replies, sample memories, and URL personalization codec.
 */

export const THEMES = {
  pine: {
    id: 'pine',
    label: 'Đêm Thông Xanh',
    skyTop: '#040b10',
    skyMid: '#0b2229',
    skyGlow: '#13424a',
    auroraA: 'rgba(64, 214, 180, 0.24)',
    auroraB: 'rgba(243, 210, 122, 0.15)',
    treeInner: '#1e6d56',
    treeOuter: '#0b382e',
    hillFar: ['#1c3442', '#10212b'],
    hillNear: ['#e9f1f7', '#c2d3e2'],
  },
  aurora: {
    id: 'aurora',
    label: 'Cực Quang Bắc',
    skyTop: '#050816',
    skyMid: '#0e1a36',
    skyGlow: '#183654',
    auroraA: 'rgba(72, 232, 198, 0.32)',
    auroraB: 'rgba(130, 175, 255, 0.24)',
    treeInner: '#1c7864',
    treeOuter: '#0b363c',
    hillFar: ['#1e2e4d', '#111b30'],
    hillNear: ['#e6eef8', '#bccde2'],
  },
  fireside: {
    id: 'fireside',
    label: 'Đêm Tuyết Vàng',
    skyTop: '#120a0d',
    skyMid: '#24151c',
    skyGlow: '#3d2226',
    auroraA: 'rgba(246, 198, 114, 0.24)',
    auroraB: 'rgba(224, 122, 108, 0.16)',
    treeInner: '#24664a',
    treeOuter: '#123626',
    hillFar: ['#33242b', '#1c1317'],
    hillNear: ['#f4ece4', '#d8c9bc'],
  },
};

export const GIFT_SURPRISES = [
  'Một cái ôm siêu ấm từ Hiếu giữa trời đông 🧣',
  'Một ly cacao nóng thơm lừng mùi quế ☕',
  'Một buổi tối không deadline, chỉ có tiếng cười ✨',
  'Một chuyến dạo phố ngắm đèn Noel cùng mọi người 🎄',
  'Một tấm ảnh kỷ niệm đẹp lưu mãi năm 2026 📸',
  'Một lời chúc: luôn bình an và được yêu thương 💖',
];

/**
 * Mystery Gift Box Rewards — Jackpot is ALWAYS "Có Hiếu"!
 */
export const PRIZE_POOL = [
  {
    id: 'co-hieu',
    rarity: 'HUYỀN THOẠI · MAY MẮN NHẤT',
    rarityClass: 'legendary',
    icon: '👑',
    title: 'CÓ HIẾU BÊN CẠNH!',
    subtitle: 'Giải Độc Đắc Hiếm Có Nhất Mùa Giáng Sinh 2026',
    description:
      'Chúc mừng! Trong hàng triệu bông tuyết đêm nay, bạn đã mở trúng phần quà xịn nhất vũ trụ: Sự hiện diện của Hiếu, 1 cái ôm siêu chặt và 1 buổi đi chơi Giáng Sinh trọn gói không giới hạn tiếng cười!',
    voucherCode: 'NOEL-2026-CO-HIEU-VIP',
    isJackpot: true,
  },
  {
    id: 'cacao-date',
    rarity: 'CỰC PHẨM',
    rarityClass: 'epic',
    icon: '☕',
    title: 'Buổi Hẹn Cacao & Bánh Ngọt',
    subtitle: 'Quà Hịn Mùa Đông',
    description:
      'Một buổi tối chill hết nấc bên ly cacao nóng hổi, nhạc Giáng Sinh du dương và những câu chuyện kể mãi không hết cùng Hiếu & hội bạn thân!',
    voucherCode: 'NOEL-2026-CACAO-WARM',
    isJackpot: false,
  },
  {
    id: 'photo-session',
    rarity: 'CỰC PHẨM',
    rarityClass: 'epic',
    icon: '📸',
    title: 'Bộ Ảnh Kỷ Niệm Lung Linh',
    subtitle: 'Lưu Giữ Thanh Xuân 2026',
    description:
      'Tặng ngay 1 buổi chụp ảnh Noel cháy máy dưới ánh đèn vàng — đảm bảo tấm nào cũng xinh xuất sắc để treo lên Tường Kỷ Niệm!',
    voucherCode: 'NOEL-2026-MEMORY-PRO',
    isJackpot: false,
  },
  {
    id: 'lucky-blessing',
    rarity: 'HIẾM',
    rarityClass: 'rare',
    icon: '🍀',
    title: 'Bùa May Mắn & Bình An 2027',
    subtitle: 'Phước Lành Đêm Giáng Sinh',
    description:
      'Chúc bạn sang năm mới sức khỏe dồi dào, công việc hanh thông, ví luôn rủng rỉnh và ngày nào thức dậy cũng ngập tràn niềm vui!',
    voucherCode: 'NOEL-2026-LUCKY-STAR',
    isJackpot: false,
  },
];

export const SANTA_REPLIES = [
  'Ho Ho Ho! Ông Già Noel đã nhận được điều ước ấm áp của {name} rồi nhé. Đêm 24 này hãy ngước nhìn bầu trời tuyết, phép màu nhỏ đang trên đường đến với con đấy!',
  'Ho Ho Ho! Đội tuần lộc vừa mang lá thư của {name} về tới Bắc Cực! Một điều ước thật đẹp — Ông đã đánh dấu ngôi sao vàng ưu tiên đặc biệt cho con rồi nhé!',
  'Ho Ho Ho! {name} năm nay đáng yêu thế này, Ông Già Noel nhất định sẽ gửi thêm thật nhiều may mắn, niềm vui và những khoảnh khắc tuyệt vời bên Hiếu & mọi người!',
];

export const DEFAULT_CONTENT = {
  eyebrow: 'MÙA ĐÔNG 2026 · MERRY CHRISTMAS',
  recipient: 'Mọi Người',
  sender: 'Hiếu',
  introLead:
    'Hiếu có trồng một cây thông nhỏ giữa trời tuyết đêm nay. Thắp đèn, chơi mini-game nhận quà hịn, treo ảnh kỷ niệm và gửi điều ước lên Ông Già Noel nhé!',
  dateLabel: 'ĐÊM 24.12.2026',
  signOff: 'Thương thật nhiều,',
  wishes: [
    {
      title: 'Ấm áp suốt mùa đông',
      text: 'Một mùa đông thật ấm áp, dù ngoài trời gió có lạnh đến đâu thì trong tim vẫn luôn có nắng.',
      tag: 'Điều ước 01',
    },
    {
      title: 'Bữa cơm đầy tiếng cười',
      text: 'Những bữa cơm đủ đầy, quây quần và rộn rã tiếng cười bên gia đình và người thương.',
      tag: 'Điều ước 02',
    },
    {
      title: 'Giấc ngủ bình yên',
      text: 'Năm mới ngủ thật ngon, sáng nào thức dậy lòng cũng thấy nhẹ nhõm và tràn đầy năng lượng.',
      tag: 'Điều ước 03',
    },
    {
      title: 'Luôn có người bên cạnh',
      text: 'Luôn có ai đó nhắn hỏi “về đến nhà chưa?” mỗi tối muộn — và luôn có Hiếu ở đây chung vui.',
      tag: 'Điều ước 04',
    },
    {
      title: 'Vững tin với ước mơ',
      text: 'Đủ dịu dàng với chính mình và đủ can đảm để chạm tới mọi ước mơ còn đang ấp ủ.',
      tag: 'Điều ước 05',
    },
    {
      title: 'Bí mật trong phong thư',
      text: 'Và một điều đặc biệt nữa được niêm phong trong lá thư — đừng quên thử mini-game để săn giải Có Hiếu nhé!',
      tag: 'Điều ước 06',
    },
  ],
  letterParagraphs: [
    'Năm nay trôi nhanh thật. Có những tuần bận rộn đến quên cả thời gian, nhưng nhìn lại, điều tuyệt vời nhất vẫn là được có mặt và lưu giữ thật nhiều kỷ niệm đẹp bên mọi người.',
    'Cây thông này được thắp lên bằng từng ánh đèn nhỏ, kèm theo cả một góc lưu giữ ảnh kỷ niệm và hộp thư gửi Ông Già Noel để chúng mình cùng nhau viết tiếp những điều thật vui.',
    'Giáng sinh 2026 này, chúc mọi người ăn thật ngon, ngủ thật kỹ, cười thật tươi, gặp thật nhiều may mắn — và luôn giữ mãi sự ấm áp này nhé!',
  ],
};

export function loadContentFromURL() {
  const base = structuredClone(DEFAULT_CONTENT);
  try {
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const from = params.get('from');
    const payload = params.get('card');

    if (payload) {
      const jsonStr = decodeURIComponent(escape(atob(payload)));
      const parsed = JSON.parse(jsonStr);
      if (parsed.recipient) base.recipient = String(parsed.recipient).slice(0, 40);
      if (parsed.sender) base.sender = String(parsed.sender).slice(0, 40);
      if (parsed.introLead) base.introLead = String(parsed.introLead).slice(0, 220);
      if (Array.isArray(parsed.letterParagraphs) && parsed.letterParagraphs.length > 0) {
        base.letterParagraphs = parsed.letterParagraphs
          .map((p) => String(p).trim())
          .filter(Boolean)
          .slice(0, 4);
      }
      if (Array.isArray(parsed.wishes) && parsed.wishes.length === 6) {
        base.wishes = base.wishes.map((w, i) => ({
          ...w,
          text: String(parsed.wishes[i] || w.text).slice(0, 180),
        }));
      }
      return base;
    }

    if (to) base.recipient = to.slice(0, 40);
    if (from) base.sender = from.slice(0, 40);
  } catch {
    // Fallback cleanly
  }
  return base;
}

export function buildShareURL(custom) {
  const compact = {
    recipient: custom.recipient,
    sender: custom.sender,
    introLead: custom.introLead,
    letterParagraphs: custom.letterParagraphs,
    wishes: custom.wishes.map((w) => w.text),
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('card', encoded);
  return url.toString();
}
