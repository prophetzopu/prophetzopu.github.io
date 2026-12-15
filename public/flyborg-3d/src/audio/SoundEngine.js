// Procedural Web Audio API synthesizer for Flyborg: Resonant Edition
// Multi-track ambient synth + snappy impact SFX, zero external audio assets required.

const BIOME_TRACKS = [
  {
    id: 'marsh',
    name: 'CH.1 // THE GOLDEN CAGE (Marsh Synth)',
    bpm: 48,
    padChords: [
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [146.83, 174.61, 220.0], // Dm
      [164.81, 196.0, 246.94], // Em
    ],
    bassNotes: [82.41, 65.41, 73.42, 82.41],
    leadNotes: [329.63, 0, 392.0, 440.0, 0, 392.0, 329.63, 0], // E4 G4 A4 G4 E4 motif
    padType: 'triangle',
  },
  {
    id: 'scrap',
    name: 'CH.2 // FROM THE ASHES (Scrap Drone)',
    bpm: 42,
    padChords: [
      [130.81, 155.56, 196.0], // Cm
      [116.54, 146.83, 174.61], // Bb
      [130.81, 155.56, 196.0], // Cm
      [98.0, 116.54, 146.83], // Gm
    ],
    bassNotes: [65.41, 58.27, 65.41, 49.0],
    leadNotes: [261.63, 0, 0, 311.13, 293.66, 0, 261.63, 0],
    padType: 'sawtooth',
  },
  {
    id: 'cargo',
    name: 'CH.3 // THE CRIMSON CARGO (Freighter Hum)',
    bpm: 54,
    padChords: [
      [146.83, 174.61, 220.0], // Dm
      [130.81, 164.81, 196.0], // C
      [116.54, 146.83, 174.61], // Bb
      [146.83, 174.61, 220.0], // Dm
    ],
    bassNotes: [73.42, 65.41, 58.27, 73.42],
    leadNotes: [293.66, 349.23, 0, 440.0, 0, 349.23, 293.66, 0],
    padType: 'triangle',
  },
  {
    id: 'neon',
    name: 'CH.4 // NEON LILY PADS (Electric Swamp)',
    bpm: 58,
    padChords: [
      [164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
    ],
    bassNotes: [82.41, 87.31, 98.0, 82.41],
    leadNotes: [659.25, 0, 587.33, 523.25, 0, 493.88, 392.0, 0],
    padType: 'sine',
  },
  {
    id: 'chronos',
    name: 'CH.5 // ECHOES OF CHRONOS (Glass Lab)',
    bpm: 50,
    padChords: [
      [220.0, 261.63, 329.63], // Am
      [196.0, 246.94, 293.66], // G
      [174.61, 220.0, 261.63], // F
      [164.81, 196.0, 246.94], // Em
    ],
    bassNotes: [110.0, 98.0, 87.31, 82.41],
    leadNotes: [440.0, 523.25, 659.25, 0, 587.33, 523.25, 440.0, 0],
    padType: 'sine',
  },
  {
    id: 'market',
    name: 'CH.6 // BIOMASS MARKET (Underbelly)',
    bpm: 64,
    padChords: [
      [130.81, 155.56, 196.0],
      [146.83, 185.0, 220.0],
      [155.56, 196.0, 233.08],
      [130.81, 155.56, 196.0],
    ],
    bassNotes: [65.41, 73.42, 77.78, 65.41],
    leadNotes: [392.0, 0, 466.16, 523.25, 0, 466.16, 392.0, 0],
    padType: 'triangle',
  },
  {
    id: 'frontier',
    name: 'CH.7 // GRAND RECONSTRUCTION (Desert Sky)',
    bpm: 60,
    padChords: [
      [146.83, 174.61, 220.0],
      [196.0, 233.08, 293.66],
      [164.81, 196.0, 246.94],
      [146.83, 174.61, 220.0],
    ],
    bassNotes: [73.42, 98.0, 82.41, 73.42],
    leadNotes: [440.0, 0, 587.33, 523.25, 440.0, 0, 349.23, 0],
    padType: 'triangle',
  },
  {
    id: 'enclave',
    name: 'CH.8 // AMPHIBIAN ENCLAVE (Jade Temple)',
    bpm: 44,
    padChords: [
      [196.0, 233.08, 293.66],
      [174.61, 220.0, 261.63],
      [155.56, 196.0, 233.08],
      [146.83, 174.61, 220.0],
    ],
    bassNotes: [98.0, 87.31, 77.78, 73.42],
    leadNotes: [392.0, 440.0, 587.33, 0, 523.25, 0, 392.0, 0],
    padType: 'sine',
  },
  {
    id: 'glitch',
    name: 'CH.9 // GAUNTLET OF CLONES (Firewall)',
    bpm: 72,
    padChords: [
      [164.81, 196.0, 233.08],
      [155.56, 196.0, 246.94],
      [146.83, 174.61, 207.65],
      [164.81, 196.0, 233.08],
    ],
    bassNotes: [82.41, 77.78, 73.42, 82.41],
    leadNotes: [659.25, 622.25, 0, 587.33, 659.25, 0, 493.88, 0],
    padType: 'sawtooth',
  },
  {
    id: 'citadel',
    name: 'CH.10 // CITADEL ASCENT (Sterile Spire)',
    bpm: 56,
    padChords: [
      [130.81, 155.56, 196.0],
      [123.47, 146.83, 185.0],
      [130.81, 155.56, 196.0],
      [146.83, 174.61, 220.0],
    ],
    bassNotes: [65.41, 61.74, 65.41, 73.42],
    leadNotes: [329.63, 0, 392.0, 493.88, 0, 392.0, 329.63, 0],
    padType: 'triangle',
  },
  {
    id: 'resonance',
    name: 'CH.11 & FINALE // ABSOLUTE RESONANCE',
    bpm: 68,
    padChords: [
      [164.81, 196.0, 246.94],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [246.94, 293.66, 369.99],
    ],
    bassNotes: [82.41, 98.0, 110.0, 123.47],
    leadNotes: [329.63, 392.0, 440.0, 493.88, 659.25, 0, 493.88, 329.63],
    padType: 'sawtooth',
  },
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.volume = 0.5;
    this.currentTrackIndex = -1;
    this.stepTimer = null;
    this.stepIndex = 0;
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
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.32;
    this.musicGain.connect(this.master);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.master);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  getTracks() {
    return BIOME_TRACKS;
  }

  playTrackForChapter(chapterId) {
    const idx = Math.max(0, Math.min(BIOME_TRACKS.length - 1, (chapterId || 1) - 1));
    this.playTrack(idx);
  }

  playTrack(idx) {
    if (this.currentTrackIndex === idx && this.stepTimer) return;
    this.stopMusic();
    this.currentTrackIndex = idx;
    const track = BIOME_TRACKS[idx] || BIOME_TRACKS[0];
    this.stepIndex = 0;

    const beatMs = (60 / track.bpm) * 1000;
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') {
        this.stepTimer = setTimeout(tick, beatMs);
        return;
      }
      const bar = Math.floor(this.stepIndex / 4) % track.padChords.length;
      const beatInBar = this.stepIndex % 4;
      const now = this.ctx.currentTime;

      // Chord Pad on beat 0 of every bar
      if (beatInBar === 0) {
        const chord = track.padChords[bar];
        const padDur = (beatMs * 4) / 1000;
        for (const freq of chord) {
          this._playTone(freq, padDur, track.padType, 0.055, 0.6, 1.2, 1100, this.musicGain, now);
        }
        // Bass note
        const bass = track.bassNotes[bar];
        this._playTone(bass, padDur * 0.9, 'sine', 0.12, 0.08, 0.6, 350, this.musicGain, now);
      }

      // Sparse Lead note every beat
      const leadIdx = this.stepIndex % track.leadNotes.length;
      const leadFreq = track.leadNotes[leadIdx];
      if (leadFreq > 0) {
        this._playTone(leadFreq, (beatMs / 1000) * 1.4, 'triangle', 0.065, 0.04, 0.65, 2400, this.musicGain, now);
      }

      this.stepIndex++;
      this.stepTimer = setTimeout(tick, beatMs);
    };
    tick();
  }

  stopMusic() {
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentTrackIndex = -1;
  }

  _playTone(freq, dur, type, vol, attack, release, filterHz, dest, startTime) {
    if (!this.ctx || !dest) return;
    const t0 = startTime || this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);

    let lastNode = osc;
    if (filterHz) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, t0);
      lastNode.connect(filter);
      lastNode = filter;
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release * 0.4);

    lastNode.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + release * 0.45);
  }

  _sfx(fn) {
    this.init();
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    fn(this.ctx, this.sfxGain, this.ctx.currentTime);
  }

  playDagger() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(620, t);
      o.frequency.exponentialRampToValueAtTime(190, t + 0.08);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.09);
    });
  }

  playLightning() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(1250, t);
      o.frequency.exponentialRampToValueAtTime(220, t + 0.14);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.15);
    });
  }

  playFire() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(210, t);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.22);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.23);
    });
  }

  playPoison() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(310, t);
      o.frequency.linearRampToValueAtTime(480, t + 0.06);
      o.frequency.exponentialRampToValueAtTime(120, t + 0.18);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.19);
    });
  }

  playTongue() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(260, t);
      o.frequency.exponentialRampToValueAtTime(920, t + 0.07);
      o.frequency.exponentialRampToValueAtTime(340, t + 0.14);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.15);
    });
  }

  playJump() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(460, t + 0.13);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.14);
    });
  }

  playCollect() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(760, t);
      o.frequency.setValueAtTime(1140, t + 0.04);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.12);
    });
  }

  playCritBreak() {
    this._sfx((ctx, out, t) => {
      [520, 780, 1040].forEach((f, i) => {
        this._playTone(f, 0.14, 'triangle', 0.11, 0.005, 0.08, 4000, out, t + i * 0.03);
      });
    });
  }

  playHit() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(135, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.17);
    });
  }

  playSwitch() {
    this._sfx((ctx, out, t) => {
      this._playTone(680, 0.06, 'sine', 0.09, 0.005, 0.04, 3000, out, t);
    });
  }

  playTimeShift() {
    this._sfx((ctx, out, t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(980, t);
      o.frequency.exponentialRampToValueAtTime(240, t + 0.25);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.26);
    });
  }

  playClear() {
    this._sfx((ctx, out, t) => {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this._playTone(f, 0.24, 'triangle', 0.12, 0.01, 0.18, 3500, out, t + i * 0.07);
      });
    });
  }
}
