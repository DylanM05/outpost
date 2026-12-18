export type RpgCue = "pass" | "shieldCrack" | "crateOpen" | "levelUp" | "bossDown";

type AudioContextCtor = typeof AudioContext;

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  const ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  if (!ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new ctor();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
) {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playRpgCue(cue: RpgCue, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (cue) {
      case "pass":
        scheduleTone(ctx, 523.25, 0, 0.11, "triangle", 0.045);
        scheduleTone(ctx, 659.25, 0.06, 0.14, "triangle", 0.05);
        break;
      case "shieldCrack":
        scheduleTone(ctx, 290, 0, 0.09, "sawtooth", 0.035);
        scheduleTone(ctx, 195, 0.05, 0.14, "triangle", 0.04);
        break;
      case "crateOpen":
        scheduleTone(ctx, 392, 0, 0.08, "triangle", 0.045);
        scheduleTone(ctx, 523.25, 0.06, 0.1, "triangle", 0.05);
        scheduleTone(ctx, 783.99, 0.12, 0.18, "sine", 0.055);
        break;
      case "levelUp":
        scheduleTone(ctx, 440, 0, 0.1, "triangle", 0.045);
        scheduleTone(ctx, 554.37, 0.07, 0.11, "triangle", 0.05);
        scheduleTone(ctx, 659.25, 0.14, 0.14, "triangle", 0.055);
        scheduleTone(ctx, 880, 0.21, 0.22, "sine", 0.055);
        break;
      case "bossDown":
        scheduleTone(ctx, 329.63, 0, 0.11, "triangle", 0.05);
        scheduleTone(ctx, 493.88, 0.08, 0.12, "triangle", 0.055);
        scheduleTone(ctx, 659.25, 0.16, 0.24, "sine", 0.06);
        break;
    }
  } catch {
    // Never break gameplay if Web Audio is blocked or unavailable.
  }
}
