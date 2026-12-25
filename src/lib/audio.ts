type AudioContextCtor = typeof AudioContext;

export interface CarolNote {
  note: string | null;
  beats: number;
}

export interface Carol {
  id: string;
  title: string;
  mood: string;
  bpm: number;
  melody: CarolNote[];
  chords: string[];
  beatsPerChord: number;
  bells: boolean;
}

export const CAROLS: Carol[] = [
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    mood: "Bright & playful",
    bpm: 126,
    bells: true,
    beatsPerChord: 4,
    chords: ["C3", "C3", "C3", "F3", "G3", "C3", "C3", "C3", "F3", "G3", "C3"],
    melody: [
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 2 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 2 },
      { note: "E4", beats: 1 },
      { note: "G4", beats: 1 },
      { note: "C4", beats: 1.5 },
      { note: "D4", beats: 0.5 },
      { note: "E4", beats: 4 },
      { note: "F4", beats: 1 },
      { note: "F4", beats: 1 },
      { note: "F4", beats: 1.5 },
      { note: "F4", beats: 0.5 },
      { note: "F4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 0.5 },
      { note: "E4", beats: 0.5 },
      { note: "E4", beats: 1 },
      { note: "D4", beats: 1 },
      { note: "D4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "D4", beats: 2 },
      { note: "G4", beats: 2 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 2 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 2 },
      { note: "E4", beats: 1 },
      { note: "G4", beats: 1 },
      { note: "C4", beats: 1.5 },
      { note: "D4", beats: 0.5 },
      { note: "E4", beats: 4 },
      { note: "F4", beats: 1 },
      { note: "F4", beats: 1 },
      { note: "F4", beats: 1.5 },
      { note: "F4", beats: 0.5 },
      { note: "F4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "E4", beats: 0.5 },
      { note: "E4", beats: 0.5 },
      { note: "E4", beats: 1 },
      { note: "D4", beats: 1 },
      { note: "D4", beats: 1 },
      { note: "E4", beats: 1 },
      { note: "D4", beats: 2 },
      { note: "G4", beats: 2 },
      { note: "C4", beats: 4 },
    ],
  },
  {
    id: "silent-night",
    title: "Silent Night",
    mood: "Soft & cozy",
    bpm: 76,
    bells: false,
    beatsPerChord: 3,
    chords: ["C3", "C3", "G3", "C3", "F3", "C3", "G3", "C3"],
    melody: [
      { note: "G4", beats: 1.5 },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },
      { note: "E4", beats: 3 },
      { note: "G4", beats: 1.5 },
      { note: "A4", beats: 0.5 },
      { note: "G4", beats: 1 },
      { note: "E4", beats: 3 },
      { note: "D5", beats: 2 },
      { note: "D5", beats: 1 },
      { note: "B4", beats: 3 },
      { note: "C5", beats: 2 },
      { note: "C5", beats: 1 },
      { note: "G4", beats: 3 },
      { note: "A4", beats: 2 },
      { note: "A4", beats: 1 },
      { note: "C5", beats: 1.5 },
      { note: "B4", beats: 0.5 },
      { note: "A4", beats: 1 },
      { note: "G4", beats: 2 },
      { note: "A4", beats: 1 },
      { note: "G4", beats: 1.5 },
      { note: "E4", beats: 0.5 },
      { note: "D5", beats: 2 },
      { note: "D5", beats: 1 },
      { note: "F5", beats: 1.5 },
      { note: "D5", beats: 0.5 },
      { note: "B4", beats: 1 },
      { note: "C5", beats: 2 },
      { note: "E5", beats: 1 },
      { note: "C5", beats: 3 },
    ],
  },
];

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToFrequency(note: string): number {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  if (!match) return 440;
  const [, letter, accidental, octaveRaw] = match;
  const octave = Number(octaveRaw);
  const accidentalOffset = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  const midi = 12 * (octave + 1) + SEMITONES[letter] + accidentalOffset;
  return 440 * 2 ** ((midi - 69) / 12);
}

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const legacy = window as typeof window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? legacy.webkitAudioContext ?? null;
}

let sharedCtx: AudioContext | null = null;

function sharedAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") sharedCtx = new Ctor();
  return sharedCtx;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Looping music-box carol synthesized with the Web Audio API (no audio files needed). */
export class MusicBox {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private noise: AudioBuffer | null = null;
  private sources = new Set<AudioScheduledSourceNode>();
  private melodyIdx = 0;
  private chordIdx = 0;
  private melodyTime = 0;
  private chordTime = 0;
  private trackIndex = 0;
  private volume = 0.55;
  private active = false;

  get isPlaying(): boolean {
    return this.active;
  }

  get trackIndexValue(): number {
    return this.trackIndex;
  }

  get track(): Carol {
    return CAROLS[this.trackIndex];
  }

  async play(): Promise<void> {
    if (!this.ctx) {
      const Ctor = getAudioContextCtor();
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      this.noise = this.createNoiseBuffer(this.ctx);
    }
    if (this.active) return;
    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    this.active = true;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 50);
  }

  async pause(): Promise<void> {
    this.active = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.ctx.state === "running") {
      try {
        await this.ctx.suspend();
      } catch {
        // Ignore: the context is already stopped.
      }
    }
  }

  setTrack(index: number): void {
    const next = ((index % CAROLS.length) + CAROLS.length) % CAROLS.length;
    if (next === this.trackIndex) return;
    this.trackIndex = next;
    this.stopSources();
    this.melodyIdx = 0;
    this.chordIdx = 0;
    this.melodyTime = 0;
    this.chordTime = 0;
    if (this.active) this.tick();
  }

  setVolume(value: number): void {
    this.volume = clamp(value, 0, 1);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  destroy(): void {
    this.active = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.stopSources();
    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      this.master = null;
      void ctx.close().catch(() => {});
    }
  }

  private stopSources(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
      try {
        source.disconnect();
      } catch {
        // Already disconnected.
      }
    }
    this.sources.clear();
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private tick(): void {
    if (!this.ctx || !this.master || !this.active) return;
    const now = this.ctx.currentTime;
    const horizon = now + 0.4;
    const carol = CAROLS[this.trackIndex];
    const spb = 60 / carol.bpm;

    if (this.melodyTime < now) this.melodyTime = now + 0.06;
    if (this.chordTime < now) this.chordTime = now + 0.06;

    let guard = 0;
    while (this.melodyTime < horizon && guard < 48) {
      const event = carol.melody[this.melodyIdx];
      const duration = event.beats * spb;
      if (event.note) {
        const freq = noteToFrequency(event.note);
        const end = this.melodyTime + clamp(duration, 0.32, 2.8);
        this.pluck("sine", freq, this.melodyTime, end, 0.2, 0.008);
        this.pluck("triangle", freq * 2, this.melodyTime, end, 0.045, 0.006);
      }
      this.melodyIdx = (this.melodyIdx + 1) % carol.melody.length;
      this.melodyTime += duration;
      guard += 1;
    }

    guard = 0;
    while (this.chordTime < horizon && guard < 12) {
      const chord = carol.chords[this.chordIdx % carol.chords.length];
      const duration = carol.beatsPerChord * spb;
      const freq = noteToFrequency(chord);
      this.pad(freq, this.chordTime, this.chordTime + duration, 0.05);
      this.pad(freq * 1.5, this.chordTime, this.chordTime + duration, 0.028);
      if (carol.bells) {
        for (let beat = 0; beat < carol.beatsPerChord; beat += 1) {
          this.bell(this.chordTime + beat * spb, beat % 2 === 0 ? 0.035 : 0.02);
        }
      }
      this.chordIdx += 1;
      this.chordTime += duration;
      guard += 1;
    }
  }

  private pluck(type: OscillatorType, freq: number, start: number, end: number, peak: number, attack: number): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const safeEnd = Math.max(end, start + attack + 0.06);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeEnd);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(safeEnd + 0.05);
    this.sources.add(osc);
    osc.onended = () => {
      this.sources.delete(osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Nodes already disconnected.
      }
    };
  }

  private pad(freq: number, start: number, end: number, peak: number): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const safeEnd = Math.max(end, start + 0.6);
    const attack = Math.min(0.35, (safeEnd - start) * 0.4);
    const release = Math.min(0.5, (safeEnd - start) * 0.45);
    const holdUntil = Math.max(start + attack, safeEnd - release);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, holdUntil);
    gain.gain.linearRampToValueAtTime(0.0001, safeEnd);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(safeEnd + 0.05);
    this.sources.add(osc);
    osc.onended = () => {
      this.sources.delete(osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Nodes already disconnected.
      }
    };
  }

  private bell(time: number, peak: number): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 5200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + 0.14);
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      try {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Nodes already disconnected.
      }
    };
  }
}

function sfxNote(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  peak: number,
  type: OscillatorType = "sine",
  endFreq?: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Nodes already disconnected.
    }
  };
}

/** Short bell-like chime used for greeting transitions. */
export function playChime(freq = 880, delay = 0): void {
  const ctx = sharedAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const start = ctx.currentTime + 0.01 + delay;
  sfxNote(ctx, freq, start, 0.7, 0.16, "sine");
  sfxNote(ctx, freq * 2, start, 0.45, 0.05, "sine");
  sfxNote(ctx, freq * 3, start, 0.3, 0.02, "sine");
}
