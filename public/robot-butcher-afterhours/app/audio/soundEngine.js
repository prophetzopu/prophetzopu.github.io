import { CHARACTERS } from '../data/gameData.js';
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.timer = null;
        this.step = 0;
        this.mood = 'silent';
        this.musicMuted = false;
        this.sfxMuted = false;
        this.voiceMuted = false;
        this.lastVoiceMs = 0;
    }
    unlock() {
        if (!this.ctx) {
            const AC = window.AudioContext ||
                window.webkitAudioContext;
            if (AC) {
                this.ctx = new AC();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }
        if (this.timer === null) {
            this.timer = window.setInterval(() => this.tickMusic(), 280);
        }
    }
    setMood(mood) {
        this.mood = mood;
    }
    tone(freq, dur = 0.12, type = 'square', vol = 0.08, slideTo) {
        if (!this.ctx || freq <= 0)
            return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo && slideTo > 20) {
            osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        }
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
    }
    playVoiceBlip(speaker) {
        if (this.voiceMuted || this.sfxMuted || !this.ctx)
            return;
        const now = performance.now();
        if (now - this.lastVoiceMs < 62)
            return;
        this.lastVoiceMs = now;
        const meta = CHARACTERS[speaker];
        const freq = meta ? meta.voiceFreq : 280;
        if (!freq)
            return;
        const jitter = (Math.random() - 0.5) * 24;
        this.tone(freq + jitter, 0.045, meta ? meta.voiceWave : 'sine', 0.025);
    }
    playSfx(id) {
        if (this.sfxMuted || !this.ctx)
            return;
        switch (id) {
            case 'chop':
                this.tone(175, 0.09, 'sawtooth', 0.14, 42);
                window.setTimeout(() => this.tone(92, 0.12, 'triangle', 0.12, 28), 25);
                break;
            case 'alarm':
                this.tone(540, 0.14, 'sawtooth', 0.1, 310);
                window.setTimeout(() => this.tone(310, 0.14, 'sawtooth', 0.1, 540), 150);
                break;
            case 'clue':
                [523.25, 659.25, 783.99].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.13, 'triangle', 0.08), i * 55));
                break;
            case 'spark':
                [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.14, 'triangle', 0.085), i * 48));
                break;
            case 'wipe':
                [320, 460, 620].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.07, 'sine', 0.07, f * 1.15), i * 45));
                break;
            case 'unlock':
                this.tone(440, 0.08, 'square', 0.07);
                window.setTimeout(() => this.tone(660, 0.14, 'triangle', 0.09), 70);
                break;
            case 'oink':
                this.tone(240, 0.09, 'sawtooth', 0.08, 360);
                window.setTimeout(() => this.tone(210, 0.11, 'sawtooth', 0.08, 150), 100);
                break;
            case 'moo':
                this.tone(138, 0.42, 'sawtooth', 0.08, 102);
                break;
            case 'glitch':
                [220, 490, 155, 680].forEach((f, i) => window.setTimeout(() => this.tone(f, 0.045, 'square', 0.06), i * 32));
                break;
            case 'door':
                this.tone(120, 0.2, 'square', 0.1, 52);
                break;
            case 'click':
                this.tone(760, 0.045, 'triangle', 0.05, 860);
                break;
            case 'choice':
                this.tone(620, 0.07, 'sine', 0.06, 840);
                break;
        }
    }
    tickMusic() {
        if (this.musicMuted || !this.ctx || this.mood === 'silent')
            return;
        const s = this.step++ % 16;
        if (this.mood === 'muzak') {
            const melody = [261.6, 0, 329.6, 0, 392.0, 0, 329.6, 0, 293.7, 0, 349.2, 0, 392.0, 0, 246.9, 0];
            if (melody[s])
                this.tone(melody[s], 0.18, 'triangle', 0.025);
            if (s % 2 === 0)
                this.tone(920, 0.02, 'sine', 0.009);
        }
        else if (this.mood === 'noir') {
            const bass = [73.4, 0, 0, 0, 77.8, 0, 0, 0, 69.3, 0, 0, 0, 65.4, 0, 77.8, 0];
            const chime = [440, 0, 523.2, 0, 415.3, 0, 0, 392, 0, 0, 466.2, 0, 349.2, 0, 0, 0];
            if (bass[s])
                this.tone(bass[s], 0.48, 'sawtooth', 0.032, bass[s] * 0.94);
            if (chime[s])
                this.tone(chime[s], 0.3, 'sine', 0.024);
        }
        else if (this.mood === 'dream') {
            const pad = [220, 0, 261.6, 0, 311.1, 0, 246.9, 0, 196, 0, 293.7, 0, 261.6, 0, 0, 0];
            if (pad[s])
                this.tone(pad[s], 0.36, 'sine', 0.028);
        }
        else if (this.mood === 'tension') {
            const pulse = [55, 55, 0, 61.7, 55, 0, 69.3, 55];
            this.tone(pulse[s % 8] || 55, 0.15, 'sawtooth', 0.038);
            if (s % 4 === 2)
                this.tone(311 + ((s * 17) % 120), 0.1, 'square', 0.02);
        }
        else if (this.mood === 'clover') {
            const notes = [349.2, 440, 523.2, 659.2, 587.3, 523.2, 440, 0, 392, 493.9, 587.3, 659.2, 587.3, 493.9, 392, 0];
            if (notes[s])
                this.tone(notes[s], 0.32, 'sine', 0.032);
            if (s % 4 === 0)
                this.tone(174.6, 0.45, 'triangle', 0.022);
        }
    }
}
export const soundEngine = new SoundEngine();
