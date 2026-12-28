// Semua suara disintesis, tanpa berkas audio.
export class Sound {
  ctx: AudioContext | null = null; private fx!: GainNode; private mus!: GainNode; private noise!: AudioBuffer; private loops: Record<string, { g: GainNode; f: BiquadFilterNode }> = {}; private amb!: GainNode; private vol = { fx: 0.8, mus: 0.4 }; private beat = 0; private next = 0; private music = false; private bird = 2; private crowd = 0; private step = 0;
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try { const C = (this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)()); this.fx = C.createGain(); this.mus = C.createGain(); const lim = C.createDynamicsCompressor(); this.fx.connect(lim); this.mus.connect(lim); lim.connect(C.destination);
      this.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.amb = C.createGain(); this.amb.connect(this.fx); this.loop('sweep', 'bandpass', 2600, 0.7); this.loop('rub', 'bandpass', 900, 1.6); this.loop('wind', 'lowpass', 420, 0.5); this.loop('crowd', 'bandpass', 620, 1.1); this.loop('air', 'lowpass', 300, 0.3); this.volume(this.vol.fx, this.vol.mus); } catch { this.ctx = null; }
  }
  sleep(on: boolean) { if (this.ctx) on ? this.ctx.suspend().catch(() => {}) : this.ctx.resume().catch(() => {}); }
  volume(fx: number, mus: number) { this.vol = { fx, mus }; if (this.ctx) { this.fx.gain.value = fx; this.mus.gain.value = mus * 0.6; } }
  private loop(n: string, type: BiquadFilterType, freq: number, q: number) { const C = this.ctx!, s = C.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(this.fx); s.start(0, Math.random()); this.loops[n] = { g, f }; }
  private tone(f: number, at = 0, dur = 0.3, vol = 0.2, type: OscillatorType = 'sine', to?: number, out?: AudioNode) { const C = this.ctx; if (!C) return; const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out || this.fx); o.start(t); o.stop(t + dur + 0.02); }
  private burst(freq: number, dur: number, vol: number, q = 1, at = 0, type: BiquadFilterType = 'bandpass') { const C = this.ctx; if (!C) return; const t = C.currentTime + at, s = C.createBufferSource(); s.buffer = this.noise; const f = C.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.fx); s.start(t, Math.random()); s.stop(t + dur); }
  ting(combo: number) { const n = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, combo % 20 >> 1)], f = 880 * 2 ** (n / 12); this.tone(f, 0, 0.32, 0.13); this.tone(f * 2.01, 0, 0.18, 0.05); }
  paper() { for (let i = 0; i < 4; i++) this.burst(3200 + Math.random() * 2500, 0.05, 0.22, 1.2, i * 0.035); }
  book() { this.burst(260, 0.1, 0.6, 0.8, 0, 'lowpass'); this.burst(1500, 0.05, 0.12); }
  thud() { this.tone(130, 0, 0.18, 0.5, 'sine', 55); this.burst(500, 0.08, 0.3, 0.8); }
  chair(place: boolean) { this.burst(420, 0.12, 0.5, 2); this.tone(place ? 180 : 230, 0, 0.1, 0.2, 'triangle', 110); if (place) this.burst(700, 0.08, 0.4, 2, 0.09); }
  whoosh() { this.burst(700, 0.25, 0.18, 0.7); }
  click() { this.burst(2400, 0.03, 0.35, 2); this.tone(520, 0, 0.05, 0.08, 'square'); }
  dump() { for (let i = 0; i < 7; i++) this.burst(900 + Math.random() * 1800, 0.09, 0.3, 1, i * 0.05); this.tone(110, 0.1, 0.2, 0.3, 'sine', 60); }
  no() { this.tone(240, 0, 0.12, 0.14, 'triangle', 190); this.tone(190, 0.11, 0.16, 0.14, 'triangle', 150); }
  speaker() { this.tone(660, 0, 0.35, 0.09); this.tone(528, 0.16, 0.45, 0.09); }
  creak() { for (let i = 0; i < 8; i++) this.tone(620 + (i % 2) * 180, i * 0.36, 0.26, 0.09, 'sawtooth', 900 + (i % 2) * 160); }
  bell() { for (let k = 0; k < 26; k++) { const a = k * 0.062; this.tone(1180, a, 0.16, 0.12, 'square'); this.tone(2630, a, 0.12, 0.06, 'triangle'); } this.tone(1180, 1.6, 1.3, 0.12); }
  fanfare(stars: number) { [0, 4, 7, 12].slice(0, stars + 1).forEach((n, i) => { const f = 523 * 2 ** (n / 12); this.tone(f, 0.5 + i * 0.32, 0.5, 0.18, 'triangle'); this.tone(f * 2, 0.5 + i * 0.32, 0.4, 0.06); }); }
  foot(run: boolean) { this.burst(run ? 340 : 260, 0.07, run ? 0.28 : 0.16, 0.9, 0, 'lowpass'); }
  playMusic(on: boolean) { this.music = on; if (this.ctx) this.next = Math.max(this.next, this.ctx.currentTime + 0.1); }
  /** dipanggil tiap gambar */
  update(dt: number, s: { sweep: number; rub: number; combo: number; wind: number; morning: number; speed: number; run: boolean; playing: boolean }) {
    const C = this.ctx; if (!C || C.state !== 'running') return; const t = C.currentTime, set = (n: string, v: number) => this.loops[n].g.gain.setTargetAtTime(v, t, 0.05), ph = 0.35 + 0.65 * Math.abs(Math.sin(t * 8.5));
    set('sweep', s.sweep * 0.3 * ph); this.loops.sweep.f.frequency.value = 2200 + Math.min(20, s.combo) * 55 + 500 * ph; set('rub', s.rub * 0.4 * ph); set('wind', s.wind * 0.55); set('air', s.playing ? 0.05 : 0); this.crowd += (s.morning - this.crowd) * Math.min(1, dt); set('crowd', this.crowd * 0.09 * (0.7 + 0.3 * Math.sin(t * 2.3) * Math.sin(t * 0.9)));
    if (s.playing) { this.bird -= dt; if (this.bird <= 0) { this.bird = 2.5 + Math.random() * 5; const f = 2600 + Math.random() * 1400, n = 2 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) this.tone(f + Math.random() * 300, i * 0.12, 0.09, 0.022, 'sine', f * (1.1 + Math.random() * 0.25)); } if (this.crowd > 0.25 && Math.random() < dt * this.crowd * 1.6) this.tone(420 + Math.random() * 380, 0, 0.22, 0.012 * this.crowd, 'sawtooth', 380 + Math.random() * 320); this.step += dt * s.speed; if (this.step > (s.run ? 1.55 : 1.15)) { this.step = 0; if (s.speed > 0.8) this.foot(s.run); } }
    // musik kalimba lembut di menu dan Mode Santai
    if (this.music) while (this.next < t + 0.25) { const ch = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]][(this.beat >> 3) % 4], i = this.beat % 8, at = this.next - t, hz = (n: number) => 392 * 2 ** (n / 12); if (i === 0) this.tone(hz(ch[0] - 24), at, 1.6, 0.22, 'triangle', undefined, this.mus); if ([0, 3, 4, 6].includes(i) || Math.random() < 0.22) { const n = ch[(this.beat * 5 + i) % 3] + (i > 4 ? 12 : 0); this.tone(hz(n), at, 0.7, 0.16, 'sine', undefined, this.mus); this.tone(hz(n) * 3, at, 0.14, 0.03, 'sine', undefined, this.mus); } this.beat++; this.next += 0.27; }
  }
}
