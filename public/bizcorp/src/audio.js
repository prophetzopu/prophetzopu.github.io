class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMode = 'silent';
    this.musicTimer = null;
    this.stepIdx = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this._stopLoop();
    } else {
      this.setMusicMode(this.musicMode, true);
    }
    return this.muted;
  }

  _tone(freq, dur = 0.1, type = 'sine', vol = 0.08, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playSfx(name) {
    if (this.muted) return;
    switch (name) {
      case 'step':
        this._tone(130 + Math.random() * 25, 0.045, 'triangle', 0.025, 90);
        break;
      case 'bubble':
        this._tone(520, 0.07, 'sine', 0.04, 780);
        break;
      case 'click':
        this._tone(640, 0.05, 'triangle', 0.06, 480);
        break;
      case 'ding':
        this._tone(880, 0.14, 'sine', 0.09);
        setTimeout(() => this._tone(1174, 0.22, 'sine', 0.08), 75);
        break;
      case 'error':
        this._tone(190, 0.18, 'sawtooth', 0.08, 120);
        break;
      case 'hit':
        this._tone(210, 0.12, 'square', 0.1, 75);
        break;
      case 'crit':
        this._tone(420, 0.09, 'square', 0.11, 840);
        setTimeout(() => this._tone(660, 0.16, 'sawtooth', 0.1, 220), 65);
        break;
      case 'coffee':
        this._tone(360, 0.09, 'sine', 0.07, 540);
        setTimeout(() => this._tone(540, 0.14, 'sine', 0.07, 720), 90);
        break;
      case 'flush':
        this._tone(320, 0.45, 'sawtooth', 0.07, 70);
        break;
      case 'stamp':
        this._tone(115, 0.16, 'square', 0.12, 55);
        break;
      case 'alarm':
        this._tone(740, 0.15, 'square', 0.09);
        setTimeout(() => this._tone(587, 0.18, 'square', 0.09), 150);
        break;
      case 'fanfare':
        [523, 659, 784, 1046].forEach((f, i) => {
          setTimeout(() => this._tone(f, 0.22, 'triangle', 0.09), i * 95);
        });
        break;
      default:
        this._tone(440, 0.08, 'sine', 0.05);
    }
  }

  _stopLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  setMusicMode(mode, force = false) {
    if (this.musicMode === mode && !force) return;
    this.musicMode = mode;
    this._stopLoop();
    if (this.muted || mode === 'silent') return;

    const patterns = {
      office: {
        tempo: 420,
        wave: 'triangle',
        vol: 0.025,
        notes: [261.6, 329.6, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0]
      },
      office_tense: {
        tempo: 460,
        wave: 'triangle',
        vol: 0.024,
        notes: [220.0, 261.6, 311.1, 261.6, 207.7, 246.9, 293.7, 246.9]
      },
      combat: {
        tempo: 210,
        wave: 'square',
        vol: 0.032,
        notes: [164.8, 164.8, 220.0, 196.0, 164.8, 246.9, 220.0, 146.8]
      },
      roulette: {
        tempo: 280,
        wave: 'sawtooth',
        vol: 0.026,
        notes: [146.8, 0, 174.6, 0, 196.0, 0, 207.7, 196.0]
      },
      nightmare: {
        tempo: 310,
        wave: 'sine',
        vol: 0.035,
        notes: [196.0, 293.7, 277.2, 207.7, 185.0, 277.2, 246.9, 155.6]
      }
    };

    const pat = patterns[mode] || patterns.office;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = pat.notes[this.stepIdx % pat.notes.length];
      this.stepIdx++;
      if (note > 0) {
        this._tone(note, (pat.tempo / 1000) * 0.8, pat.wave, pat.vol);
      }
    }, pat.tempo);
  }
}

export const audio = new SoundManager();
