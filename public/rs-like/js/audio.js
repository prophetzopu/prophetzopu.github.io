class SoundEffects {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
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

  _tone({ freq = 440, endFreq = null, duration = 0.12, type = 'triangle', gain = 0.08, delay = 0 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    vol.gain.setValueAtTime(0.001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  chop() {
    this._tone({ freq: 170, endFreq: 95, duration: 0.09, type: 'triangle', gain: 0.11 });
  }

  mine() {
    this._tone({ freq: 880, endFreq: 520, duration: 0.1, type: 'sine', gain: 0.08 });
    this._tone({ freq: 1320, endFreq: 980, duration: 0.07, type: 'triangle', gain: 0.04, delay: 0.02 });
  }

  splash() {
    this._tone({ freq: 340, endFreq: 190, duration: 0.16, type: 'sine', gain: 0.07 });
  }

  cook() {
    this._tone({ freq: 520, endFreq: 660, duration: 0.12, type: 'sine', gain: 0.06 });
  }

  hit() {
    this._tone({ freq: 160, endFreq: 70, duration: 0.11, type: 'sawtooth', gain: 0.08 });
  }

  miss() {
    this._tone({ freq: 220, endFreq: 160, duration: 0.07, type: 'sine', gain: 0.04 });
  }

  coin() {
    this._tone({ freq: 987, duration: 0.07, type: 'sine', gain: 0.06 });
    this._tone({ freq: 1318, duration: 0.13, type: 'sine', gain: 0.07, delay: 0.06 });
  }

  bury() {
    this._tone({ freq: 240, endFreq: 360, duration: 0.18, type: 'triangle', gain: 0.07 });
  }

  eat() {
    this._tone({ freq: 320, endFreq: 460, duration: 0.1, type: 'sine', gain: 0.06 });
  }

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.18, type: 'triangle', gain: 0.09, delay: idx * 0.11 });
    });
  }
}

export const sfx = new SoundEffects();
