// Procedural WebAudio: a slow plucked-string ambience over soft wind, plus footsteps,
// splashes, chimes and sword swishes. No audio files — every sound is synthesised here.

export class ValeAudio {
  constructor() { this.ctx = null; this.muted = false; this.step = 0; this.nextNote = 0; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
    this.startWind(); this.nextNote = this.ctx.currentTime + 0.4;
  }
  startWind() { // filtered noise, breathing slowly
    const ctx = this.ctx, len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(this.master); src.start(); lfo.start();
  }
  pluck(freq, when, vol = 0.16, decay = 1.6) { // a harp-like triangle with a bright attack
    const ctx = this.ctx, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "triangle"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    osc.connect(gain); gain.connect(this.master); osc.start(when); osc.stop(when + decay + 0.1);
  }
  updateMusic(night) { // a wandering pentatonic line, sparser after dark
    if (!this.ctx || this.muted) return;
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 3, 2];
    while (this.nextNote < this.ctx.currentTime + 0.6) {
      const idx = pattern[this.step % pattern.length];
      if (!(night && this.step % 2)) this.pluck(scale[idx] * (this.step % 32 >= 16 ? 0.5 : 1), this.nextNote, night ? 0.09 : 0.13);
      if (this.step % 8 === 0) this.pluck(110, this.nextNote, 0.1, 3.2); // low root drone
      this.nextNote += night ? 0.62 : 0.46; this.step++;
    }
  }
  blip(freq, dur = 0.12, type = "sine", vol = 0.18) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(dur, freq, vol) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, len = Math.max(1, ctx.sampleRate * dur | 0), buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master); src.start();
  }
  footstep(onRoad) { this.noise(0.07, onRoad ? 900 : 520, 0.05); }
  splash() { this.noise(0.28, 700, 0.14); }
  swish() { this.noise(0.16, 2400, 0.12); }
  pickup() { this.blip(880, 0.14); setTimeout(() => this.blip(1318, 0.2), 70); }
  questDone() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.4, "triangle", 0.16), i * 110)); }
  beaconLit() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.pluck(f, this.ctx.currentTime, 0.18, 2.4), i * 140)); }
  talk() { this.blip(660, 0.07, "triangle", 0.08); }
  hurt() { this.blip(160, 0.18, "sawtooth", 0.12); }
  neigh() { this.blip(740, 0.22, "sawtooth", 0.05); setTimeout(() => this.blip(560, 0.3, "sawtooth", 0.05), 130); }
}
