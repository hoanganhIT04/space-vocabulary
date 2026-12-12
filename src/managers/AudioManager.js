export class AudioManager {
  constructor(storageManager) {
    this.storage = storageManager;
    this.ctx = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.isMusicPlaying = false;

    const settings = this.storage.getSettings();
    this.sfxEnabled = settings.sfxEnabled;
    this.musicEnabled = settings.musicEnabled;

    this._unlockHandler = () => {
      this.ensureContext();
      if (this.musicEnabled && !this.isMusicPlaying) {
        this.startMusic();
      }
    };
    window.addEventListener('pointerdown', this._unlockHandler, { passive: true });
    window.addEventListener('keydown', this._unlockHandler, { passive: true });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  startMusic() {
    if (!this.musicEnabled || this.isMusicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    // Retro space synthwave arpeggio (A minor / F / C / G progression)
    const leadPattern = [
      220, 261.63, 329.63, 440, 329.63, 261.63, 329.63, 392,
      174.61, 220, 261.63, 349.23, 261.63, 220, 261.63, 329.63,
      261.63, 329.63, 392, 523.25, 392, 329.63, 392, 440,
      196, 246.94, 293.66, 392, 293.66, 246.94, 293.66, 329.63
    ];
    const bassPattern = [110, 87.31, 130.81, 98];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % leadPattern.length;
      const leadFreq = leadPattern[idx];

      // Soft space pluck
      this._playTone({
        freq: leadFreq,
        type: 'triangle',
        duration: 0.19,
        volume: 0.032,
        startTime: now
      });

      // Bass pulse every 4 steps
      if (idx % 4 === 0) {
        const bassFreq = bassPattern[Math.floor(idx / 8) % bassPattern.length];
        this._playTone({
          freq: bassFreq,
          type: 'sine',
          duration: 0.42,
          volume: 0.05,
          startTime: now
        });
      }

      this.musicStep = (this.musicStep + 1) % leadPattern.length;
    }, 220);
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _playTone({ freq, endFreq = null, type = 'sine', duration = 0.15, volume = 0.1, startTime = null }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = startTime ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  _playNoise({ duration = 0.25, volume = 0.14, lowpass = 900 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpass, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  playClick() {
    if (!this.sfxEnabled) return;
    this._playTone({ freq: 620, endFreq: 860, type: 'triangle', duration: 0.06, volume: 0.06 });
  }

  playMissileLaunch() {
    if (!this.sfxEnabled) return;
    this._playTone({ freq: 720, endFreq: 210, type: 'sawtooth', duration: 0.16, volume: 0.075 });
    this._playTone({ freq: 1180, endFreq: 420, type: 'triangle', duration: 0.11, volume: 0.05 });
  }

  playCorrect(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const boost = Math.min(combo, 10) * 18;
    const t = ctx.currentTime;
    this._playTone({ freq: 523.25 + boost, type: 'triangle', duration: 0.09, volume: 0.09, startTime: t });
    this._playTone({ freq: 659.25 + boost, type: 'triangle', duration: 0.12, volume: 0.09, startTime: t + 0.065 });
    if (combo >= 3) {
      this._playTone({ freq: 783.99 + boost, type: 'sine', duration: 0.15, volume: 0.08, startTime: t + 0.13 });
    }
  }

  playIncorrect() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._playTone({ freq: 210, endFreq: 175, type: 'square', duration: 0.11, volume: 0.065, startTime: t });
    this._playTone({ freq: 160, endFreq: 120, type: 'square', duration: 0.14, volume: 0.065, startTime: t + 0.1 });
  }

  playArmorHit() {
    if (!this.sfxEnabled) return;
    this._playTone({ freq: 440, endFreq: 180, type: 'square', duration: 0.13, volume: 0.08 });
    this._playNoise({ duration: 0.12, volume: 0.08, lowpass: 1400 });
  }

  playExplosion(isBig = false) {
    if (!this.sfxEnabled) return;
    this._playNoise({
      duration: isBig ? 0.45 : 0.26,
      volume: isBig ? 0.2 : 0.13,
      lowpass: isBig ? 700 : 1000
    });
    this._playTone({
      freq: isBig ? 130 : 170,
      endFreq: 35,
      type: 'sine',
      duration: isBig ? 0.42 : 0.22,
      volume: isBig ? 0.18 : 0.12
    });
  }

  playPowerUp() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.1, volume: 0.085, startTime: t + i * 0.055 });
    });
  }

  playBomb() {
    if (!this.sfxEnabled) return;
    this._playNoise({ duration: 0.55, volume: 0.22, lowpass: 850 });
    this._playTone({ freq: 220, endFreq: 28, type: 'sawtooth', duration: 0.5, volume: 0.14 });
  }

  playShieldBlock() {
    if (!this.sfxEnabled) return;
    this._playTone({ freq: 380, endFreq: 960, type: 'sine', duration: 0.22, volume: 0.1 });
  }

  playDamage() {
    if (!this.sfxEnabled) return;
    this._playNoise({ duration: 0.3, volume: 0.18, lowpass: 600 });
    this._playTone({ freq: 180, endFreq: 65, type: 'sawtooth', duration: 0.28, volume: 0.13 });
  }

  playWaveClear() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.15, volume: 0.09, startTime: t + i * 0.09 });
    });
  }

  playGameOver() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [392, 349.23, 311.13, 261.63].forEach((n, i) => {
      this._playTone({ freq: n, type: 'sawtooth', duration: 0.22, volume: 0.08, startTime: t + i * 0.17 });
    });
  }

  playVictory() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      this._playTone({ freq: n, type: 'triangle', duration: 0.18, volume: 0.1, startTime: t + i * 0.1 });
    });
  }
}
