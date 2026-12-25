export type ArcadeSoundId =
  | "click"
  | "flip"
  | "match"
  | "miss"
  | "catch"
  | "coal"
  | "win"
  | "lose";

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const legacy = window as typeof window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? legacy.webkitAudioContext ?? null;
}

function sharedAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedCtx;
}

function tone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  peak: number,
  type: OscillatorType = "triangle",
  endFreq?: number,
): void {
  try {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.014, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.04);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Nodes already disconnected.
      }
    };
  } catch {
    // Audio is a nice-to-have; never let a failed node interrupt gameplay.
  }
}

/**
 * Short, gentle arcade sound effects synthesized locally with the Web Audio API.
 * Only ever called from direct user actions; never starts on page load.
 */
export function playArcadeSound(id: ArcadeSoundId, enabled = true): void {
  if (!enabled) return;
  const ctx = sharedAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const t = ctx.currentTime + 0.01;

  switch (id) {
    case "click":
      tone(ctx, 620, t, 0.07, 0.035, "triangle");
      break;
    case "flip":
      tone(ctx, 520, t, 0.09, 0.04, "sine", 760);
      break;
    case "match":
      tone(ctx, 660, t, 0.16, 0.055, "triangle");
      tone(ctx, 990, t + 0.08, 0.2, 0.05, "sine");
      break;
    case "miss":
      tone(ctx, 300, t, 0.16, 0.035, "sine", 220);
      break;
    case "catch":
      tone(ctx, 880, t, 0.11, 0.05, "triangle");
      tone(ctx, 1320, t + 0.05, 0.12, 0.038, "sine");
      break;
    case "coal":
      tone(ctx, 200, t, 0.22, 0.045, "sawtooth", 120);
      break;
    case "win":
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
        tone(ctx, freq, t + index * 0.11, 0.38, 0.055, "triangle");
      });
      break;
    case "lose":
      [392, 329.63, 261.63].forEach((freq, index) => {
        tone(ctx, freq, t + index * 0.14, 0.3, 0.045, "triangle");
      });
      break;
  }
}
