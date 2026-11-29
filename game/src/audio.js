// Procedural Web Audio API sound synthesizer for combat impacts, parries, blocks, and round cues.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playSwing(heavy = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = heavy ? 0.14 : 0.08;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 240 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 75 : 150, now + dur);
    gain.gain.setValueAtTime(heavy ? 0.14 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playHit(kind = 'light') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isHeavy = kind === 'heavy' || kind === 'special';
    const dur = isHeavy ? 0.22 : 0.12;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isHeavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(isHeavy ? 185 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + dur);
    gain.gain.setValueAtTime(isHeavy ? 0.26 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);

    this.playNoiseBurst(isHeavy ? 0.14 : 0.07, isHeavy ? 0.2 : 0.12);
  }

  playBlock(parry = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = parry ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(parry ? 1120 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(parry ? 1760 : 120, now + (parry ? 0.18 : 0.09));
    gain.gain.setValueAtTime(parry ? 0.22 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (parry ? 0.2 : 0.1));
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (parry ? 0.2 : 0.1));
  }

  playKO() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);
    this.playNoiseBurst(0.26, 0.22);
  }

  playRoundBell() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [520, 780];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  }

  playNoiseBurst(duration, volume) {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    src.connect(gain).connect(this.ctx.destination);
    src.start();
  }
}
