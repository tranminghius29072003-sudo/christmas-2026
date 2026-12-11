/**
 * Procedural Web Audio API Christmas Music Box & Interactive SFX Engine.
 * 3 built-in melodies + tactile sounds for game, gacha, Santa stamp, camera & fireworks.
 */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

const TRACK_SILENT_NIGHT = {
  name: 'Đêm Thánh Vô Cùng',
  bpm: 78,
  notes: [
    ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'], ['E4', 3, 'C4'],
    ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'], ['E4', 3, 'C4'],
    ['D5', 2, 'G3'], ['D5', 1, 'B3'], ['B4', 3, 'G3'],
    ['C5', 2, 'C3'], ['C5', 1, 'G3'], ['G4', 3, 'E3'],
    ['A4', 2, 'F3'], ['A4', 1, 'C4'], ['C5', 1.5, 'F3'], ['B4', 0.5, null], ['A4', 1, 'C4'],
    ['G4', 1.5, 'C3'], ['A4', 0.5, null], ['G4', 1, 'G3'], ['E4', 3, 'C4'],
    ['D5', 2, 'G3'], ['D5', 1, 'B3'], ['F5', 1.5, 'G3'], ['D5', 0.5, null], ['B4', 1, 'D4'],
    ['C5', 3, 'C3'], ['E5', 3, 'G3'],
    ['C5', 1.5, 'C3'], ['G4', 0.5, null], ['E4', 1, 'G3'], ['G4', 1.5, 'G3'], ['F4', 0.5, null], ['D4', 1, 'B3'],
    ['C4', 4.5, 'C3'], [null, 1, null],
  ],
};

const TRACK_MERRY_XMAS = {
  name: 'We Wish You a Merry Christmas',
  bpm: 112,
  notes: [
    ['G4', 1, 'C3'],
    ['C5', 1, 'C3'], ['C5', 0.5, null], ['D5', 0.5, null], ['C5', 0.5, 'G3'], ['B4', 0.5, null],
    ['A4', 1, 'F3'], ['A4', 1, 'C4'], ['A4', 1, null],
    ['D5', 1, 'G3'], ['D5', 0.5, null], ['E5', 0.5, null], ['D5', 0.5, 'B3'], ['C5', 0.5, null],
    ['B4', 1, 'G3'], ['G4', 1, 'D4'], ['G4', 1, null],
    ['E5', 1, 'C3'], ['E5', 0.5, null], ['F5', 0.5, null], ['E5', 0.5, 'G3'], ['D5', 0.5, null],
    ['C5', 1, 'A3'], ['A4', 1, 'E4'], ['G4', 0.5, null], ['G4', 0.5, null],
    ['A4', 1, 'F3'], ['D5', 1, 'G3'], ['B4', 1, 'G3'],
    ['C5', 2.5, 'C3'], [null, 0.5, null],
  ],
};

const TRACK_JINGLE_BELLS = {
  name: 'Jingle Bells Music Box',
  bpm: 124,
  notes: [
    ['E5', 1, 'C3'], ['E5', 1, 'G3'], ['E5', 2, 'C4'],
    ['E5', 1, 'C3'], ['E5', 1, 'G3'], ['E5', 2, 'C4'],
    ['E5', 1, 'C3'], ['G5', 1, 'G3'], ['C5', 1.5, 'C3'], ['D5', 0.5, null], ['E5', 3.5, 'C4'], [null, 0.5, null],
    ['F5', 1, 'F3'], ['F5', 1, 'C4'], ['F5', 1.5, 'F3'], ['F5', 0.5, null],
    ['F5', 1, 'C3'], ['E5', 1, 'G3'], ['E5', 1, 'C4'], ['E5', 0.5, null], ['E5', 0.5, null],
    ['E5', 1, 'G3'], ['D5', 1, 'B3'], ['D5', 1, 'G3'], ['E5', 1, null], ['D5', 2, 'G3'], ['G5', 2, 'B3'],
    ['E5', 1, 'C3'], ['E5', 1, 'G3'], ['E5', 2, 'C4'],
    ['E5', 1, 'C3'], ['G5', 1, 'G3'], ['C5', 1.5, 'C3'], ['D5', 0.5, null], ['E5', 3, 'C4'],
    ['G5', 1, 'G3'], ['G5', 1, 'B3'], ['F5', 1, 'G3'], ['D5', 1, 'B3'], ['C5', 3.5, 'C3'], [null, 0.5, null],
  ],
};

const TRACKS = [TRACK_SILENT_NIGHT, TRACK_MERRY_XMAS, TRACK_JINGLE_BELLS];

export class ChristmasAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.enabled = true;
    this.isPlaying = false;
    this.trackIndex = 0;
    this.stepIndex = 0;
    this.timerId = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.55 : 0;

      this.delayNode = this.ctx.createDelay(0.6);
      this.delayNode.delayTime.value = 0.28;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.25;
      const wetFilter = this.ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 2600;

      this.delayNode.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(this.delayNode);
      wetFilter.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _playBellNote(freq, volume = 0.15, duration = 1.8, isBass = false) {
    const ctx = this._ensureContext();
    if (!ctx || !this.enabled) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = isBass ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * (isBass ? 2 : 3), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.linearRampToValueAtTime(volume * 0.22, now + 0.008);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.42);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);

    gain.connect(this.masterGain);
    if (!isBass) {
      gain.connect(this.delayNode);
    }

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  startMusic() {
    if (!this.enabled) return;
    this._ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._scheduleNextNote();
  }

  stopMusic() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(flag ? 0.55 : 0, now, 0.08);
    }
    if (flag) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  nextTrack() {
    this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
    this.stepIndex = 0;
    if (this.isPlaying) {
      clearTimeout(this.timerId);
      this._scheduleNextNote();
    }
    return TRACKS[this.trackIndex].name;
  }

  _scheduleNextNote() {
    if (!this.isPlaying || !this.enabled) return;
    const track = TRACKS[this.trackIndex];
    const [note, beats, bass] = track.notes[this.stepIndex];
    const beatMs = (60 / track.bpm) * 1000;

    if (note && NOTE_FREQ[note]) {
      this._playBellNote(NOTE_FREQ[note], 0.13, Math.max(1.3, beats * 0.85), false);
    }
    if (bass && NOTE_FREQ[bass]) {
      this._playBellNote(NOTE_FREQ[bass], 0.075, 2.2, true);
    }

    this.stepIndex = (this.stepIndex + 1) % track.notes.length;
    this.timerId = setTimeout(() => this._scheduleNextNote(), beats * beatMs);
  }

  /* ---- Interactive SFX ---- */

  playLightUpChime() {
    if (!this.enabled) return;
    this._ensureContext();
    ['C4', 'E4', 'G4', 'B4', 'C5', 'E5', 'G5', 'C6'].forEach((n, idx) => {
      setTimeout(() => this._playBellNote(NOTE_FREQ[n], 0.13, 1.8, false), idx * 90);
    });
  }

  playOrnamentChime(index) {
    if (!this.enabled) return;
    this._ensureContext();
    const scale = ['E5', 'G5', 'A5', 'B5', 'C6', 'E6'];
    const base = scale[index % scale.length];
    this._playBellNote(NOTE_FREQ[base], 0.17, 1.6, false);
    setTimeout(() => this._playBellNote(NOTE_FREQ[base] * 1.25, 0.08, 1.1, false), 75);
  }

  playGiftPop() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playBellNote(NOTE_FREQ.G5, 0.13, 0.85, false);
    setTimeout(() => this._playBellNote(NOTE_FREQ.C6, 0.15, 1.1, false), 65);
  }

  playCatchItem(isBonus = false) {
    if (!this.enabled) return;
    this._ensureContext();
    if (isBonus) {
      this._playBellNote(NOTE_FREQ.A5, 0.14, 0.7, false);
      setTimeout(() => this._playBellNote(NOTE_FREQ.E6, 0.16, 0.9, false), 60);
    } else {
      this._playBellNote(NOTE_FREQ.C6, 0.11, 0.55, false);
    }
  }

  playOops() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playBellNote(NOTE_FREQ.D3, 0.16, 0.45, true);
  }

  playJackpotFanfare() {
    if (!this.enabled) return;
    this._ensureContext();
    const seq = ['C5', 'E5', 'G5', 'C6', 'B5', 'C6', 'E6', 'G6'];
    seq.forEach((n, idx) => {
      setTimeout(() => this._playBellNote(NOTE_FREQ[n], 0.16, 2.2, false), idx * 85);
    });
  }

  playStarSparkle() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playBellNote(NOTE_FREQ.E6, 0.08, 1.0, false);
  }

  playStamp() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playBellNote(NOTE_FREQ.C3, 0.2, 0.35, true);
    setTimeout(() => this._playBellNote(NOTE_FREQ.G5, 0.14, 1.3, false), 80);
    setTimeout(() => this._playBellNote(NOTE_FREQ.C6, 0.14, 1.5, false), 170);
  }

  playCelebrationFanfare() {
    if (!this.enabled) return;
    this._ensureContext();
    ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, idx) => {
      setTimeout(() => this._playBellNote(NOTE_FREQ[n], 0.14, 2.3, false), idx * 75);
    });
  }

  playLetterOpen() {
    if (!this.enabled) return;
    this._ensureContext();
    ['G4', 'C5', 'E5'].forEach((n, i) => {
      setTimeout(() => this._playBellNote(NOTE_FREQ[n], 0.1, 1.8, false), i * 105);
    });
  }
}
