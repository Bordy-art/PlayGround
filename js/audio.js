// Willowmere — tiny WebAudio synth: cozy music box loop + hand-made sound effects.
export class AudioKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.started = false;
    this.musicTimer = null;
    this.step = 0;
    this.nextNoteTime = 0;
  }

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.master);
    } catch (e) { this.ctx = null; }
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this.started) {
      this.started = true;
      this.nextNoteTime = this.ctx.currentTime + 0.1;
      this.musicTimer = setInterval(() => this.scheduleMusic(), 120);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // ------------------------------------------------------------- sound FX
  tone(freq, dur, type = 'square', vol = 0.18, slide = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  noise(dur, vol = 0.2, freq = 1200, q = 0.8, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch (e) { /* ignore */ }
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'select': this.tone(660, 0.05, 'square', 0.08); break;
      case 'ui': this.tone(520, 0.06, 'triangle', 0.12); break;
      case 'error': this.tone(180, 0.12, 'sawtooth', 0.1, -40); break;
      case 'hoe': this.noise(0.1, 0.28, 420, 1); this.tone(140, 0.09, 'triangle', 0.2, -50); break;
      case 'water': this.noise(0.22, 0.14, 2400, 0.7); this.tone(900, 0.08, 'sine', 0.07, 300); break;
      case 'refill': this.noise(0.35, 0.16, 1500, 0.6); this.tone(500, 0.2, 'sine', 0.08, 300); break;
      case 'chop': this.noise(0.09, 0.32, 700, 1); this.tone(210, 0.1, 'square', 0.14, -80); break;
      case 'fall': this.noise(0.4, 0.25, 300, 0.6); this.tone(120, 0.3, 'triangle', 0.18, -70); break;
      case 'mine': this.tone(1300, 0.07, 'square', 0.1, -300); this.noise(0.07, 0.3, 2600, 2); break;
      case 'break': this.noise(0.25, 0.3, 600, 0.7); this.tone(160, 0.16, 'triangle', 0.16, -70); break;
      case 'cut': this.noise(0.09, 0.2, 3200, 1.2); break;
      case 'plant': this.tone(520, 0.07, 'triangle', 0.14, 120); break;
      case 'pickup': this.tone(660, 0.07, 'square', 0.12); this.tone(880, 0.1, 'square', 0.12, 0, 0.07); break;
      case 'coin': this.tone(988, 0.07, 'square', 0.12); this.tone(1319, 0.16, 'square', 0.12, 0, 0.07); break;
      case 'door': this.tone(300, 0.1, 'triangle', 0.15, 60); this.tone(420, 0.14, 'triangle', 0.12, 80, 0.1); break;
      case 'sleep': [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.12, 0, i * 0.16)); break;
      case 'splash': this.noise(0.3, 0.2, 1400, 0.5); this.tone(340, 0.12, 'sine', 0.08, 180); break;
      case 'cast': this.noise(0.16, 0.12, 2200, 1); this.tone(700, 0.12, 'sine', 0.07, -300); break;
      case 'bite': this.tone(880, 0.07, 'square', 0.16); this.tone(1175, 0.12, 'square', 0.16, 0, 0.08); break;
      case 'fish': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.13, 0, i * 0.07)); break;
      case 'build': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.16, 0, i * 0.08)); this.noise(0.2, 0.2, 500, 0.8); break;
      case 'eat': this.noise(0.09, 0.16, 900, 1); this.tone(420, 0.08, 'triangle', 0.12, 120, 0.08); break;
      case 'talk': this.tone(440 + Math.random() * 160, 0.05, 'triangle', 0.08); break;
      case 'harvest': this.tone(600, 0.06, 'triangle', 0.14, 200); this.tone(840, 0.09, 'triangle', 0.12, 140, 0.06); break;
      case 'sparkle': this.tone(1320, 0.08, 'sine', 0.09); this.tone(1760, 0.12, 'sine', 0.08, 0, 0.07); break;
      case 'thud': this.tone(110, 0.09, 'triangle', 0.15, -30); break;
      default: break;
    }
  }

  // --------------------------------------------------------------- music
  scheduleMusic() {
    if (!this.ctx || this.muted) return;
    // gentle pentatonic music-box loop in C major
    const melody = [
      523, 0, 659, 784, 0, 659, 587, 0,
      523, 0, 587, 659, 0, 523, 440, 0,
      392, 0, 523, 659, 0, 587, 523, 0,
      440, 0, 392, 440, 0, 523, 0, 0,
      659, 0, 784, 880, 0, 784, 659, 0,
      587, 0, 659, 784, 0, 659, 587, 0,
      523, 0, 440, 392, 0, 440, 523, 0,
      392, 0, 0, 523, 0, 0, 0, 0
    ];
    const bass = [131, 131, 110, 110, 131, 131, 98, 98, 147, 147, 131, 131, 110, 110, 98, 98];
    const stepDur = 0.28;
    while (this.nextNoteTime < this.ctx.currentTime + 0.35) {
      const s = this.step % melody.length;
      const t = this.nextNoteTime;
      const f = melody[s];
      if (f) {
        try {
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.3, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
          o.connect(g); g.connect(this.musicGain);
          o.start(t); o.stop(t + 0.45);
        } catch (e) {}
      }
      if (s % 4 === 0) {
        const bf = bass[Math.floor(s / 4) % bass.length];
        try {
          const o = this.ctx.createOscillator(), g = this.ctx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(bf, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 3.4);
          o.connect(g); g.connect(this.musicGain);
          o.start(t); o.stop(t + stepDur * 3.6);
        } catch (e) {}
      }
      this.nextNoteTime += stepDur;
      this.step++;
    }
  }
}
