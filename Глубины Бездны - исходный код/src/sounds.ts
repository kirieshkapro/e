// Процедурные чиптюн-звуки на WebAudio. Никаких внешних файлов не нужно.

export type SfxName =
  | "shoot" | "hit" | "crit" | "kill" | "bigkill" | "explode" | "dash" | "blink"
  | "shield" | "volley" | "nova" | "hurt" | "death" | "coin" | "heart" | "pot"
  | "door" | "clear" | "boss" | "spawn" | "charge" | "freeze" | "portal"
  | "upgrade" | "floor" | "victory" | "defeat" | "click";

const SCALES = [
  [0, 3, 7, 10, 12, 10, 7, 3],
  [0, 2, 3, 7, 8, 7, 3, 2],
  [0, 5, 7, 12, 10, 7, 5, 3],
  [0, 1, 5, 8, 7, 5, 1, 0],
  [0, 3, 6, 9, 12, 9, 6, 3],
];
const ROOTS = [110, 98, 116.54, 87.31, 103.83];

class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private mus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private last: Record<string, number> = {};
  private musTimer: number | null = null;
  private musStep = 0;
  private floor = 0;
  muted = false;

  resume() {
    if (!this.ctx) {
      const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
      this.mus = this.ctx.createGain();
      this.mus.gain.value = 0.15;
      this.mus.connect(this.master);
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, when = 0, toMus = false) {
    const c = this.ctx;
    if (!c || !this.master || this.muted) return;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(toMus ? this.mus ?? this.master : this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, f0: number, f1: number, when = 0, toMus = false) {
    const c = this.ctx;
    if (!c || !this.master || !this.noiseBuf || this.muted) return;
    const t = c.currentTime + when;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(Math.max(30, f0), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(toMus ? this.mus ?? this.master : this.master);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  play(name: SfxName) {
    if (this.muted) return;
    this.resume();
    const c = this.ctx;
    if (!c) return;
    const now = c.currentTime;
    const prev = this.last[name] ?? -1;
    if (now - prev < 0.03) return;
    this.last[name] = now;
    switch (name) {
      case "shoot": this.tone(760 + Math.random() * 160, 180, 0.08, "square", 0.055); break;
      case "hit": this.tone(230, 90, 0.06, "square", 0.1); break;
      case "crit": this.tone(520, 900, 0.09, "square", 0.14); this.tone(900, 1300, 0.07, "square", 0.1, 0.05); break;
      case "kill": this.noise(0.18, 0.2, 2400, 200); this.tone(330, 60, 0.16, "square", 0.11); break;
      case "bigkill": this.noise(0.3, 0.28, 3000, 120); this.tone(220, 40, 0.3, "sawtooth", 0.17); break;
      case "explode": this.noise(0.45, 0.36, 900, 60); this.tone(120, 35, 0.35, "sawtooth", 0.2); break;
      case "dash": this.noise(0.16, 0.16, 500, 3500); break;
      case "blink": this.tone(300, 1400, 0.16, "sine", 0.18); this.noise(0.16, 0.1, 3000, 6000); break;
      case "shield": this.tone(520, 780, 0.3, "triangle", 0.2); this.tone(780, 1040, 0.3, "triangle", 0.13, 0.08); break;
      case "volley": for (let i = 0; i < 4; i++) this.tone(500 + i * 160, 700 + i * 160, 0.07, "square", 0.09, i * 0.05); break;
      case "nova": this.noise(0.3, 0.22, 4000, 300); for (let i = 0; i < 5; i++) this.tone(400 + i * 180, 200, 0.12, "square", 0.08, i * 0.02); break;
      case "hurt": this.tone(280, 50, 0.28, "sawtooth", 0.24); this.noise(0.2, 0.18, 800, 100); break;
      case "death": this.tone(200, 30, 0.7, "sawtooth", 0.28); this.noise(0.6, 0.26, 1200, 60); break;
      case "coin": this.tone(988, 988, 0.05, "square", 0.11); this.tone(1319, 1319, 0.12, "square", 0.11, 0.05); break;
      case "heart": this.tone(440, 660, 0.12, "triangle", 0.15); this.tone(660, 880, 0.16, "triangle", 0.13, 0.1); break;
      case "pot": this.noise(0.12, 0.16, 1800, 300); this.tone(180, 80, 0.08, "square", 0.07); break;
      case "door": this.noise(0.25, 0.18, 600, 120); this.tone(90, 60, 0.2, "triangle", 0.13); break;
      case "clear": this.tone(523, 523, 0.09, "square", 0.1); this.tone(659, 659, 0.09, "square", 0.1, 0.09); this.tone(784, 784, 0.16, "square", 0.12, 0.18); break;
      case "boss": this.tone(60, 38, 1.2, "sawtooth", 0.28); this.noise(0.8, 0.18, 300, 60); this.tone(120, 80, 0.5, "square", 0.13, 0.3); break;
      case "spawn": this.tone(200, 600, 0.14, "triangle", 0.07); break;
      case "charge": this.tone(100, 500, 0.5, "sawtooth", 0.15); break;
      case "freeze": this.tone(1200, 2000, 0.12, "sine", 0.09); this.noise(0.1, 0.05, 6000, 9000); break;
      case "portal": for (let i = 0; i < 6; i++) this.tone(400 + i * 120, 500 + i * 120, 0.1, "triangle", 0.07, i * 0.06); break;
      case "upgrade": this.tone(523, 523, 0.1, "square", 0.13); this.tone(659, 659, 0.1, "square", 0.13, 0.1); this.tone(784, 784, 0.1, "square", 0.13, 0.2); this.tone(1047, 1047, 0.25, "square", 0.15, 0.3); break;
      case "floor": this.tone(90, 40, 0.8, "sawtooth", 0.24); this.noise(0.7, 0.2, 500, 80); break;
      case "victory": [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, "square", 0.15, i * 0.13)); break;
      case "defeat": [330, 311, 294, 262, 196].forEach((f, i) => this.tone(f, f, 0.22, "sawtooth", 0.16, i * 0.18)); break;
      case "click": this.tone(600, 900, 0.05, "square", 0.08); break;
    }
  }

  startMusic(floorIdx: number) {
    this.floor = floorIdx;
    if (this.musTimer !== null) return;
    this.resume();
    this.musTimer = window.setInterval(() => this.step(), 190);
  }

  stopMusic() {
    if (this.musTimer !== null) {
      window.clearInterval(this.musTimer);
      this.musTimer = null;
    }
  }

  private step() {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const scale = SCALES[this.floor % SCALES.length] ?? [0];
    const s = this.musStep++;
    const n = scale[s % scale.length] ?? 0;
    const root = ROOTS[this.floor % ROOTS.length] ?? 110;
    const f = root * Math.pow(2, n / 12);
    this.tone(f, f, 0.15, "square", 0.5, 0, true);
    if (s % 4 === 0) this.tone(root / 2, root / 2, 0.34, "triangle", 0.9, 0, true);
    if (s % 8 === 4) this.noise(0.05, 0.3, 6000, 2000, 0, true);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    return this.muted;
  }
}

export const sfx = new SfxEngine();