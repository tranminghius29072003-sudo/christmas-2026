/**
 * Main Application Controller for Ngôi Làng Giáng Sinh 2026.
 * 100% original shared Christmas Village experience:
 * - Real-time Shared Rooms (?room=...) with live Santa Wishes & blessings
 * - 3-Tier Private Polaroid Photo Wall (Public / Private / Secret for 1 Person)
 * - Easy Mini-Game ("Hứng Quà Đêm Noel") -> Recognition Certificate
 * - Mystery Gift Box with Jackpot "CÓ HIẾU BÊN CẠNH!" & Golden Voucher PNG
 * - Shared Live Effects (Heart Shower, Santa Sleigh, Fireworks, Interactive Snowman)
 */

import { THEMES, GIFT_SURPRISES, SANTA_REPLIES } from './config.js';
import { ChristmasAudio } from './audio.js';
import { WinterScene } from './scene.js';
import { GiftCatchGame } from './minigame.js';
import { GiftBoxManager, exportVoucherAsPNG } from './giftbox.js';
import { compressImageFile } from './memories.js';
import {
  RoomClient,
  getRoomIdFromURL,
  buildRoomShareURL,
  loadSavedProfile,
} from './room-client.js';

const THEME_ORDER = ['pine', 'aurora', 'fireside'];
const NICE_LABELS = {
  1: 'Hơi báo nhưng dễ thương 🥺',
  2: 'Ngoan hiền chăm chỉ 😇',
  3: 'Ngoan nhất vũ trụ 🌟',
};

const SNOWMAN_LINES = [
  '⛄ Chú người tuyết nhảy lên vui sướng: "Merry Christmas 2026!"',
  '⛄ Người tuyết vẫy tay: "Ở cạnh bạn bè & người thân ấm quá đi!"',
  '⛄ Người tuyết nháy mắt: "Nhớ chơi mini-game để săn giải Có Hiếu nha!"',
];

class ChristmasVillageApp {
  constructor() {
    this.audio = new ChristmasAudio();
    this.giftBox = new GiftBoxManager();
    this.profile = loadSavedProfile();
    this.roomId = getRoomIdFromURL();

    this.themeIdx = 0;
    this.toastTimer = null;
    this.pendingPhotoDataUrl = null;
    this.selectedMemoryTag = '🎄 Noel 2026';
    this.selectedPrivacy = 'public';
    this.selectedFilter = 'all';
    this.unlockedSecrets = new Map(); // memoryId -> unlocked memory object
    this.pendingUnlockMemory = null;
    this.currentRevealedPrize = null;

    this._cacheDOM();
    this._initScene();
    this._initMiniGame();
    this._initRoomClient();
    this._syncPrizeUI();
    this._bindEvents();
    this._startCountdown();
    this._bootstrapSession();
  }

  _cacheDOM() {
    this.root = document.getElementById('xmas-root');
    this.canvas = document.getElementById('scene-canvas');

    // Topbar
    this.roomCodeLabel = document.getElementById('room-code-label');
    this.btnShareRoom = document.getElementById('btn-share-room');
    this.userHello = document.getElementById('user-hello');
    this.btnEditProfile = document.getElementById('btn-edit-profile');
    this.countdownText = document.getElementById('countdown-text');

    this.btnTheme = document.getElementById('btn-theme');
    this.btnSnow = document.getElementById('btn-snow');
    this.btnTrack = document.getElementById('btn-track');
    this.btnSoundTop = document.getElementById('btn-sound-top');

    // Live Wishes Panel
    this.feedWishCount = document.getElementById('feed-wish-count');
    this.liveWishesList = document.getElementById('live-wishes-list');
    this.btnQuickSanta = document.getElementById('btn-quick-santa');

    // Toast
    this.giftToast = document.getElementById('gift-toast');
    this.giftToastText = document.getElementById('gift-toast-text');

    // Dock
    this.dockSanta = document.getElementById('dock-santa');
    this.dockMemories = document.getElementById('dock-memories');
    this.dockGame = document.getElementById('dock-game');
    this.dockPrize = document.getElementById('dock-prize');
    this.dockHearts = document.getElementById('dock-hearts');
    this.dockSleigh = document.getElementById('dock-sleigh');
    this.dockFireworks = document.getElementById('dock-fireworks');
    this.prizeBadge = document.getElementById('prize-badge');

    // Join Modal
    this.joinModal = document.getElementById('join-modal');
    this.joinForm = document.getElementById('join-form');
    this.joinNameInput = document.getElementById('join-name-input');
    this.joinRoomInput = document.getElementById('join-room-input');

    // Game Modal
    this.gameModal = document.getElementById('game-modal');
    this.gameCanvas = document.getElementById('game-canvas');
    this.gameScoreLabel = document.getElementById('game-score-label');
    this.gameBarFill = document.getElementById('game-bar-fill');
    this.gameVictory = document.getElementById('game-victory');
    this.btnGoClaimPrize = document.getElementById('btn-go-claim-prize');
    this.btnReplayGame = document.getElementById('btn-replay-game');

    // Prize Modal
    this.prizeModal = document.getElementById('prize-modal');
    this.prizeArena = document.getElementById('prize-arena');
    this.mysteryBox = document.getElementById('mystery-box');
    this.prizeStatus = document.getElementById('prize-status');
    this.btnOpenMystery = document.getElementById('btn-open-mystery');
    this.btnPlayForTicket = document.getElementById('btn-play-for-ticket');
    this.prizeReveal = document.getElementById('prize-reveal');
    this.revealRarity = document.getElementById('reveal-rarity');
    this.revealIcon = document.getElementById('reveal-icon');
    this.revealTitle = document.getElementById('reveal-title');
    this.revealSub = document.getElementById('reveal-sub');
    this.revealDesc = document.getElementById('reveal-desc');
    this.revealCode = document.getElementById('reveal-code');
    this.btnDownloadVoucher = document.getElementById('btn-download-voucher');
    this.btnBackBox = document.getElementById('btn-back-box');
    this.prizeCollectionWrap = document.getElementById('prize-collection-wrap');
    this.prizeCollection = document.getElementById('prize-collection');

    // Memories Modal (3-tier privacy)
    this.memoriesModal = document.getElementById('memories-modal');
    this.memoryForm = document.getElementById('memory-form');
    this.memoryFile = document.getElementById('memory-file');
    this.memoryPreviewImg = document.getElementById('memory-preview-img');
    this.memoryDropLabel = document.getElementById('memory-drop-label');
    this.memoryCaption = document.getElementById('memory-caption');
    this.privacyBtns = Array.from(document.querySelectorAll('.xm-privacy-btn'));
    this.secretFields = document.getElementById('secret-fields');
    this.memoryTargetName = document.getElementById('memory-target-name');
    this.memoryPasscode = document.getElementById('memory-passcode');
    this.memoryTagBtns = Array.from(document.querySelectorAll('#memory-tags .xm-tag-chip'));
    this.filterTabs = Array.from(document.querySelectorAll('#memory-filter-tabs .xm-filter-tab'));
    this.polaroidGrid = document.getElementById('polaroid-grid');

    // Secret Unlock Modal
    this.unlockModal = document.getElementById('unlock-modal');
    this.unlockDesc = document.getElementById('unlock-desc');
    this.unlockForm = document.getElementById('unlock-form');
    this.unlockPasscodeWrap = document.getElementById('unlock-passcode-wrap');
    this.unlockPasscodeInput = document.getElementById('unlock-passcode-input');
    this.unlockError = document.getElementById('unlock-error');

    // Lightbox
    this.lightboxModal = document.getElementById('lightbox-modal');
    this.lightboxImg = document.getElementById('lightbox-img');
    this.lightboxAuthor = document.getElementById('lightbox-author');
    this.lightboxCaption = document.getElementById('lightbox-caption');

    // Santa Modal
    this.santaModal = document.getElementById('santa-modal');
    this.santaForm = document.getElementById('santa-form');
    this.santaName = document.getElementById('santa-name');
    this.santaNiceRange = document.getElementById('santa-nice-range');
    this.santaNiceLabel = document.getElementById('santa-nice-label');
    this.santaWishInput = document.getElementById('santa-wish-input');
    this.santaReplyBox = document.getElementById('santa-reply-box');
    this.santaReplyText = document.getElementById('santa-reply-text');
    this.santaLedger = document.getElementById('santa-ledger');
  }

  _initScene() {
    this.scene = new WinterScene(this.canvas, {
      onGiftClick: (idx) => {
        this.audio.playGiftPop();
        this._showToast(`🎁 Hộp quà #${idx + 1}: ${GIFT_SURPRISES[idx % GIFT_SURPRISES.length]}`);
      },
      onSnowmanClick: () => {
        this.audio.playCatchItem(true);
        const line = SNOWMAN_LINES[Math.floor(Math.random() * SNOWMAN_LINES.length)];
        this._showToast(line);
      },
      onSkyClick: () => this.audio.playStarSparkle(),
    });
  }

  _initMiniGame() {
    this.miniGame = new GiftCatchGame(this.gameCanvas, {
      onScore: (score, target) => {
        this.gameScoreLabel.textContent = `Điểm: ${score} / ${target}`;
        this.gameBarFill.style.width = `${Math.min(100, (score / target) * 100)}%`;
      },
      onCatch: (isBonus) => this.audio.playCatchItem(isBonus),
      onOops: () => this.audio.playOops(),
      onWin: (score) => {
        this.giftBox.grantGameVictory(score);
        this._syncPrizeUI();
        this.audio.playCelebrationFanfare();
        this.scene.launchFireworksShow();
        this.gameVictory.hidden = false;
      },
    });
  }

  _initRoomClient() {
    this.room = new RoomClient(this.roomId, this.profile.name, {
      onWishAdded: (entry) => {
        this._renderWishes();
        this.scene.launchWishLantern(entry.name);
        if (entry.name !== this.profile.name) {
          this.audio.playStarSparkle();
          this._showToast(`🏮 ${entry.name} vừa gửi 1 điều ước lên Ông Già Noel!`);
        }
      },
      onWishesChanged: () => this._renderWishes(),
      onMemoriesChanged: () => this._renderMemories(),
      onLiveSpark: ({ type, from }) => {
        if (type === 'fireworks') {
          this.scene.launchFireworksShow();
          if (from !== this.profile.name) this._showToast(`🎆 ${from} vừa bắn pháo hoa chung vui!`);
        } else if (type === 'hearts') {
          this.scene.launchHeartShower();
          if (from !== this.profile.name) this._showToast(`💖 ${from} vừa thả mưa tim ấm áp!`);
        } else if (type === 'sleigh') {
          this.scene.summonSantaSleigh();
          if (from !== this.profile.name) this._showToast(`🛷 ${from} vừa triệu hồi đoàn tuần lộc!`);
        }
      },
    });
  }

  async _bootstrapSession() {
    this.roomCodeLabel.textContent = this.roomId;
    this.joinRoomInput.value = this.roomId;

    if (!this.profile.name) {
      this.joinNameInput.value = '';
      this.joinModal.hidden = false;
      this.joinNameInput.focus();
    } else {
      this._updateIdentityUI();
      await this._connectAndSyncRoom();
    }
  }

  async _connectAndSyncRoom() {
    try {
      await this.room.fetchState();
      this.room.connectStream();
      this._renderWishes();
      this._renderMemories();
      // Launch up to 3 lanterns representing recent wishes on entry
      this.room.state.wishes.slice(0, 3).forEach((w, i) => {
        setTimeout(() => this.scene.launchWishLantern(w.name), 500 + i * 900);
      });
    } catch {
      this._showToast('⚠️ Đang kết nối lại phòng Giáng Sinh...');
    }
  }

  _updateIdentityUI() {
    this.roomCodeLabel.textContent = this.room.roomId;
    this.userHello.textContent = this.profile.name
      ? `Xin chào, ${this.profile.name}`
      : 'Khách ghé thăm';
    this.santaName.value = this.profile.name || '';
  }

  _bindEvents() {
    // Join / Switch Room form
    this.joinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = this.joinNameInput.value.trim();
      const roomCode = this.joinRoomInput.value.trim();
      if (!name) return;

      this.profile.name = name;
      this.room.setViewerName(name);
      this.room.setRoom(roomCode || 'NOEL-2026');
      this.unlockedSecrets.clear();
      this._updateIdentityUI();
      this.joinModal.hidden = true;

      if (this.audio.enabled) {
        this.audio.startMusic();
        this._syncSoundUI(true);
      }
      this.audio.playLightUpChime();
      this.scene.launchFireworksShow();
      await this._connectAndSyncRoom();
      this._showToast(`🎄 Chào mừng ${name} đến phòng ${this.room.roomId}!`);
    });

    this.btnEditProfile.addEventListener('click', () => {
      this.joinNameInput.value = this.profile.name || '';
      this.joinRoomInput.value = this.room.roomId;
      this.joinModal.hidden = false;
      this.joinNameInput.focus();
    });

    // Share Room Link
    this.btnShareRoom.addEventListener('click', async () => {
      const shareUrl = buildRoomShareURL(this.room.roomId);
      try {
        await navigator.clipboard.writeText(shareUrl);
        this.audio.playGiftPop();
        this._showToast(`🔗 Đã sao chép link phòng ${this.room.roomId}! Gửi bạn bè & người thân vào chung vui nhé!`);
      } catch {
        this._showToast(`Link phòng: ${shareUrl}`);
      }
    });

    // Audio & Visual Topbar Controls
    this.btnSoundTop.addEventListener('click', () => this._syncSoundUI(this.audio.toggle()));
    this.btnTrack.addEventListener('click', () => {
      const name = this.audio.nextTrack();
      this._showToast(`🎵 Đang phát: ${name}`);
    });

    this.btnTheme.addEventListener('click', () => {
      this.themeIdx = (this.themeIdx + 1) % THEME_ORDER.length;
      const themeId = THEME_ORDER[this.themeIdx];
      this.scene.setTheme(themeId);
      this.root.dataset.theme = themeId;
      this._showToast(`🌌 Bầu trời: ${THEMES[themeId].label}`);
    });

    this.btnSnow.addEventListener('click', () => {
      const mode = this.scene.toggleSnowMode();
      this.btnSnow.classList.toggle('is-active', mode === 'blizzard');
      this._showToast(mode === 'blizzard' ? '❄️ Tuyết rơi dày lung linh!' : '❄️ Tuyết rơi êm dịu');
    });

    // Quick Santa CTA & Dock buttons
    const openSanta = () => {
      this.santaName.value = this.profile.name || '';
      this.santaReplyBox.hidden = true;
      this._renderWishes();
      this.santaModal.hidden = false;
      this.santaWishInput.focus();
    };
    this.btnQuickSanta.addEventListener('click', openSanta);
    this.dockSanta.addEventListener('click', openSanta);

    this.dockMemories.addEventListener('click', async () => {
      await this.room.fetchState().catch(() => {});
      this._renderMemories();
      this.memoriesModal.hidden = false;
    });

    this.dockGame.addEventListener('click', () => this._openGameModal());
    this.dockPrize.addEventListener('click', () => this._openPrizeModal());

    // Live Together Effects (Broadcast to everyone in the room!)
    this.dockHearts.addEventListener('click', () => {
      this.scene.launchHeartShower();
      this.audio.playGiftPop();
      this.room.sendLiveSpark('hearts');
      this._showToast('💖 Đã thả mưa tim ấm áp gửi đến cả phòng!');
    });

    this.dockSleigh.addEventListener('click', () => {
      this.scene.summonSantaSleigh();
      this.audio.playLightUpChime();
      this.room.sendLiveSpark('sleigh');
      this._showToast('🛷 Ho Ho Ho! Đoàn tuần lộc Rudolph đang bay ngang trời!');
    });

    this.dockFireworks.addEventListener('click', () => {
      this.scene.launchFireworksShow();
      this.audio.playCelebrationFanfare();
      this.room.sendLiveSpark('fireworks');
      this._showToast('🎆 Đã bắn pháo hoa Giáng Sinh chung vui!');
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this._closeModalById(btn.dataset.closeModal));
    });
    [this.gameModal, this.prizeModal, this.memoriesModal, this.santaModal, this.unlockModal, this.lightboxModal].forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) this._closeModalById(m.id);
      });
    });

    // Game actions
    this.btnGoClaimPrize.addEventListener('click', () => {
      this._closeModalById('game-modal');
      this._openPrizeModal();
    });
    this.btnReplayGame.addEventListener('click', () => {
      this.gameVictory.hidden = true;
      this.miniGame.start();
    });

    // Mystery Gift Box actions
    const triggerOpenBox = () => this._handleOpenMysteryBox();
    this.btnOpenMystery.addEventListener('click', triggerOpenBox);
    this.mysteryBox.addEventListener('click', triggerOpenBox);
    this.mysteryBox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerOpenBox();
      }
    });
    this.btnPlayForTicket.addEventListener('click', () => {
      this._closeModalById('prize-modal');
      this._openGameModal();
    });
    this.btnBackBox.addEventListener('click', () => {
      this.prizeReveal.hidden = true;
      this.prizeArena.hidden = false;
      this._syncPrizeUI();
    });
    this.btnDownloadVoucher.addEventListener('click', () => {
      if (this.currentRevealedPrize) {
        exportVoucherAsPNG(this.currentRevealedPrize, this.profile.name || 'Bạn');
        this._showToast('📥 Đã lưu Voucher Quà Vàng PNG về máy!');
      }
    });

    // 3-Tier Privacy Selector
    this.privacyBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.privacyBtns.forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.selectedPrivacy = btn.dataset.privacy;
        this.secretFields.hidden = this.selectedPrivacy !== 'secret';
        this.memoryTargetName.required = this.selectedPrivacy === 'secret';
      });
    });

    // Memory Filter Tabs
    this.filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.filterTabs.forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        this.selectedFilter = tab.dataset.filter;
        this._renderMemories();
      });
    });

    // Memory Upload
    this.memoryFile.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        this.memoryDropLabel.textContent = 'Đang xử lý ảnh...';
        this.pendingPhotoDataUrl = await compressImageFile(file);
        this.memoryPreviewImg.src = this.pendingPhotoDataUrl;
        this.memoryPreviewImg.hidden = false;
        this.memoryDropLabel.hidden = true;
      } catch {
        this.memoryDropLabel.textContent = 'Không đọc được ảnh, thử ảnh khác nhé!';
      }
    });

    this.memoryTagBtns.forEach((chip) => {
      chip.addEventListener('click', () => {
        this.memoryTagBtns.forEach((c) => c.classList.remove('is-selected'));
        chip.classList.add('is-selected');
        this.selectedMemoryTag = chip.dataset.tag;
      });
    });

    this.memoryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.pendingPhotoDataUrl) {
        this._showToast('📸 Hãy chọn một tấm ảnh kỷ niệm trước nhé!');
        return;
      }
      try {
        await this.room.uploadMemory({
          author: this.profile.name || 'Bạn ẩn danh',
          caption: this.memoryCaption.value,
          tag: this.selectedMemoryTag,
          privacy: this.selectedPrivacy,
          targetName: this.memoryTargetName.value.trim(),
          passcode: this.memoryPasscode.value.trim(),
          image: this.pendingPhotoDataUrl,
        });
        this.audio.playGiftPop();
        this._renderMemories();
        this.memoryForm.reset();
        this.pendingPhotoDataUrl = null;
        this.memoryPreviewImg.hidden = true;
        this.memoryDropLabel.hidden = false;
        this.memoryDropLabel.textContent = '📸 Chọn ảnh kỷ niệm để tải lên...';

        const msg =
          this.selectedPrivacy === 'private'
            ? '🔒 Đã lưu ảnh riêng tư (chỉ mình bạn nhìn thấy)!'
            : this.selectedPrivacy === 'secret'
              ? '💌 Đã gửi phong bì ảnh bí mật chỉ dành riêng cho người ấy!'
              : '✨ Đã treo ảnh kỷ niệm công khai cho cả phòng cùng xem!';
        this._showToast(msg);
      } catch (err) {
        this._showToast(`⚠️ ${err.message}`);
      }
    });

    // Secret Photo Unlock Form
    this.unlockForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.pendingUnlockMemory) return;
      this.unlockError.textContent = '';
      try {
        const unlocked = await this.room.unlockSecretMemory(
          this.pendingUnlockMemory.id,
          this.unlockPasscodeInput.value.trim()
        );
        this.unlockedSecrets.set(unlocked.id, unlocked);
        this.unlockModal.hidden = true;
        this.unlockPasscodeInput.value = '';
        this.audio.playGiftPop();
        this._renderMemories();
        this._openLightbox(unlocked);
      } catch (err) {
        this.audio.playOops();
        this.unlockError.textContent = err.message;
      }
    });

    // Santa Wish Post
    this.santaNiceRange.addEventListener('input', () => {
      this.santaNiceLabel.textContent = NICE_LABELS[this.santaNiceRange.value];
    });

    this.santaForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = this.santaName.value.trim() || this.profile.name || 'Bạn nhỏ dễ thương';
      const wish = this.santaWishInput.value.trim();
      if (!wish) return;

      try {
        const entry = await this.room.sendWish({
          name,
          niceLevel: NICE_LABELS[this.santaNiceRange.value],
          wish,
        });
        this.audio.playStamp();
        this.scene.launchWishLantern(entry.name);
        this.scene.summonSantaSleigh();

        const tpl = SANTA_REPLIES[Math.floor(Math.random() * SANTA_REPLIES.length)];
        this.santaReplyText.textContent = tpl.replace('{name}', entry.name);
        this.santaReplyBox.hidden = false;
        this.santaWishInput.value = '';
        this._renderWishes();
        this._showToast(`🏮 Điều ước của ${entry.name} đã bay lên trời chung với cả phòng!`);
      } catch (err) {
        this._showToast(`⚠️ ${err.message}`);
      }
    });

    // Global ESC
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      ['lightbox-modal', 'unlock-modal', 'game-modal', 'prize-modal', 'memories-modal', 'santa-modal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el && !el.hidden) this._closeModalById(id);
      });
    });
  }

  _closeModalById(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
    if (id === 'game-modal') this.miniGame.stop();
  }

  _openGameModal() {
    this.gameVictory.hidden = true;
    this.gameModal.hidden = false;
    this.miniGame.start();
  }

  _openPrizeModal() {
    this.prizeReveal.hidden = true;
    this.prizeArena.hidden = false;
    this._syncPrizeUI();
    this.prizeModal.hidden = false;
  }

  _syncPrizeUI() {
    const tickets = this.giftBox.state.tickets;
    this.prizeBadge.textContent = String(tickets);
    this.prizeBadge.hidden = tickets <= 0;

    if (tickets > 0) {
      this.prizeStatus.innerHTML = `Bạn đang có <strong>${tickets} lượt mở Rương Quà Hịn</strong>! Bấm mở ngay để xem mình có trúng giải đặc biệt <strong>Có Hiếu</strong> không nhé!`;
      this.btnOpenMystery.hidden = false;
    } else {
      this.prizeStatus.innerHTML = `Hoàn thành mini-game <strong>Hứng Quà Đêm Noel</strong> (chỉ ~15 giây!) để đạt Chứng Nhận và mở khóa <strong>Rương Quà Hịn</strong>!`;
      this.btnOpenMystery.hidden = true;
    }

    const claimed = this.giftBox.getClaimedPrizes();
    if (claimed.length > 0) {
      this.prizeCollectionWrap.hidden = false;
      this.prizeCollection.innerHTML = '';
      claimed.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xm-mini-prize';
        btn.innerHTML = `<span>${p.icon}</span><strong>${p.title}</strong><small>${p.rarity}</small>`;
        btn.addEventListener('click', () => this._showPrizeCard(p));
        this.prizeCollection.appendChild(btn);
      });
    } else {
      this.prizeCollectionWrap.hidden = true;
    }
  }

  _handleOpenMysteryBox() {
    if (!this.giftBox.canOpenBox()) {
      this._showToast('🎮 Chơi mini-game Hứng Quà để nhận lượt mở quà hịn nhé!');
      return;
    }
    this.mysteryBox.classList.remove('is-shaking');
    void this.mysteryBox.offsetWidth;
    this.mysteryBox.classList.add('is-shaking');
    this.audio.playGiftPop();

    setTimeout(() => {
      const prize = this.giftBox.openMysteryBox();
      if (!prize) return;
      this._syncPrizeUI();
      this._showPrizeCard(prize);
      this.audio.playJackpotFanfare();
      this.scene.launchFireworksShow();
    }, 620);
  }

  _showPrizeCard(prize) {
    this.currentRevealedPrize = prize;
    this.revealRarity.textContent = `✦ ${prize.rarity} ✦`;
    this.revealIcon.textContent = prize.icon;
    this.revealTitle.textContent = prize.title;
    this.revealSub.textContent = prize.subtitle;
    this.revealDesc.textContent = prize.description;
    this.revealCode.textContent = `MÃ QUÀ: ${prize.voucherCode}`;
    this.prizeArena.hidden = true;
    this.prizeReveal.hidden = false;
  }

  _renderWishes() {
    const wishes = this.room.state.wishes || [];
    this.feedWishCount.textContent = `${wishes.length} điều ước`;

    // Render Right-Side Live Feed
    this.liveWishesList.innerHTML = '';
    wishes.slice(0, 12).forEach((w) => {
      const li = document.createElement('li');
      li.className = 'xm-feed-item';

      const top = document.createElement('div');
      top.className = 'xm-feed-item-top';
      top.innerHTML = `<strong>🏮 ${this._escapeHtml(w.name)}</strong><span>${this._escapeHtml(w.date)}</span>`;

      const p = document.createElement('p');
      p.textContent = w.wish;

      const blessBtn = document.createElement('button');
      blessBtn.type = 'button';
      blessBtn.className = 'xm-bless-btn';
      blessBtn.textContent = `✨ Chúc thành hiện thực (${w.blessings || 1})`;
      blessBtn.addEventListener('click', async () => {
        this.audio.playStarSparkle();
        this.scene.launchWishLantern(w.name);
        await this.room.blessWish(w.id).catch(() => {});
      });

      li.append(top, p, blessBtn);
      this.liveWishesList.appendChild(li);
    });

    // Render Santa Modal Ledger
    this.santaLedger.innerHTML = '';
    wishes.forEach((w) => {
      const li = document.createElement('li');
      li.className = 'xm-ledger-item';
      li.innerHTML = `
        <div class="xm-ledger-top">
          <strong>🏮 ${this._escapeHtml(w.name)}</strong>
          <span>${this._escapeHtml(w.niceLevel)} · ✨ ${w.blessings || 1}</span>
        </div>
        <p>${this._escapeHtml(w.wish)}</p>
      `;
      this.santaLedger.appendChild(li);
    });
  }

  _renderMemories() {
    const rawList = this.room.state.memories || [];
    const list = rawList
      .map((m) => this.unlockedSecrets.get(m.id) || m)
      .filter((m) => this.selectedFilter === 'all' || m.privacy === this.selectedFilter);

    this.polaroidGrid.innerHTML = '';
    if (list.length === 0) {
      this.polaroidGrid.innerHTML =
        '<p class="xm-feature-desc">Chưa có tấm ảnh nào ở mục này — hãy là người đầu tiên lưu kỷ niệm nhé!</p>';
      return;
    }

    list.forEach((m, idx) => {
      const card = document.createElement('article');
      card.className = 'xm-polaroid';
      const tilt = ((idx % 5) - 2) * 1.1;
      card.style.transform = `rotate(${tilt}deg)`;

      // Privacy badge
      const pBadge = document.createElement('span');
      pBadge.className = `xm-privacy-badge is-${m.privacy || 'public'}`;
      pBadge.textContent =
        m.privacy === 'private'
          ? '🔒 Chỉ mình tôi'
          : m.privacy === 'secret'
            ? `💌 Cho ${m.targetName}`
            : '🌐 Công khai';

      const tag = document.createElement('span');
      tag.className = 'xm-polaroid-tag';
      tag.textContent = m.tag;

      if (m.locked) {
        // Masked Secret Envelope!
        const cover = document.createElement('button');
        cover.type = 'button';
        cover.className = 'xm-secret-cover';
        cover.innerHTML = `
          <div class="xm-secret-cover-ico">💌</div>
          <span>Ảnh bí mật chỉ dành riêng cho <strong>${this._escapeHtml(m.targetName)}</strong></span>
          <small>Bấm để mở phong bì</small>
        `;
        cover.addEventListener('click', () => this._openUnlockDialog(m));
        card.append(cover, tag, pBadge);
      } else {
        const img = document.createElement('img');
        img.className = 'xm-polaroid-img';
        img.src = m.image;
        img.alt = `Ảnh kỷ niệm của ${m.author}`;
        img.addEventListener('click', () => this._openLightbox(m));
        card.append(img, tag, pBadge);
      }

      const cap = document.createElement('p');
      cap.className = 'xm-polaroid-caption';
      cap.textContent = m.caption;

      const foot = document.createElement('div');
      foot.className = 'xm-polaroid-foot';
      const meta = document.createElement('span');
      meta.textContent = `${m.author} · ${m.date}`;

      const heartBtn = document.createElement('button');
      heartBtn.type = 'button';
      heartBtn.className = 'xm-heart-btn';
      heartBtn.textContent = `❤️ ${m.hearts || 1}`;
      heartBtn.addEventListener('click', async () => {
        this.audio.playStarSparkle();
        await this.room.heartMemory(m.id).catch(() => {});
      });

      foot.append(meta, heartBtn);
      card.append(cap, foot);
      this.polaroidGrid.appendChild(card);
    });
  }

  _openUnlockDialog(memory) {
    this.pendingUnlockMemory = memory;
    this.unlockError.textContent = '';
    this.unlockPasscodeInput.value = '';
    this.unlockDesc.innerHTML = `Tấm ảnh này được <strong>${this._escapeHtml(memory.author)}</strong> gửi riêng cho <strong>${this._escapeHtml(memory.targetName)}</strong>.${memory.hasPasscode ? ' Hãy nhập mật mã bí mật để mở nhé!' : ' Chỉ đúng người nhận mới mở được.'}`;
    this.unlockPasscodeWrap.hidden = !memory.hasPasscode;
    this.unlockModal.hidden = false;
    if (memory.hasPasscode) this.unlockPasscodeInput.focus();
  }

  _openLightbox(m) {
    this.lightboxImg.src = m.image;
    this.lightboxAuthor.textContent = `${m.author} · ${m.date} · ${m.tag}`;
    this.lightboxCaption.textContent = m.caption;
    this.lightboxModal.hidden = false;
  }

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  _syncSoundUI(enabled) {
    this.btnSoundTop.setAttribute('aria-pressed', String(enabled));
    this.btnSoundTop.classList.toggle('is-playing', enabled && this.audio.isPlaying);
    this.btnSoundTop.classList.toggle('is-muted', !enabled);
  }

  _showToast(text) {
    this.giftToastText.textContent = text;
    this.giftToast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.giftToast.hidden = true;
    }, 4000);
  }

  _startCountdown() {
    const update = () => {
      const now = new Date();
      let target = new Date(now.getFullYear(), 11, 24, 20, 0, 0);
      if (now > new Date(now.getFullYear(), 11, 26, 0, 0, 0)) {
        target = new Date(now.getFullYear() + 1, 11, 24, 20, 0, 0);
      }
      const diff = target - now;
      if (diff <= 0) {
        this.countdownText.textContent = 'Giáng Sinh An Lành ✦';
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      this.countdownText.textContent = `Còn ${days} ngày ${hours}g ${mins}p đến Đêm Giáng Sinh`;
    };
    update();
    setInterval(update, 30000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ChristmasVillageApp();
});
