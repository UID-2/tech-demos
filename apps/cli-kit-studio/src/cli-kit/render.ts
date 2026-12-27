import type { Piece, Tone } from "./cli-kit";

export function toneClass(tone: Tone): "tone-bright" | "tone-dim" | "tone-red" {
  switch (tone) {
    case 1:
      return "tone-bright";
    case 0:
      return "tone-dim";
    case "red":
      return "tone-red";
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

export function percentText(p: number): string {
  return (Math.floor(p * 100 + 1e-9) + "%").padStart(4);
}

export function piecesText(pieces: Piece[]): string {
  return pieces.map(([text]) => text).join("");
}

export function spinnerLine(frame: string, verb: string, detail: string): {
  frame: string;
  verb: string;
  detail: string;
  text: string;
} {
  const text = detail ? `${frame}  ${verb} ${detail}` : `${frame}  ${verb}`;
  return { frame, verb, detail, text };
}

export function previewTiming(name: string, t: number): { p: number; h: number } {
  if (typeof window !== "undefined" && window.barAt) {
    return window.barAt(name, t);
  }
  throw new Error("window.barAt is not loaded");
}

export function barPieces(name: string, p: number, w: number, f: number, h: number): Piece[] {
  const bars = window.BARS;
  if (!bars || !bars[name]) {
    throw new Error(`Unknown loading state "${name}"`);
  }
  return bars[name](p, w, f, h);
}

export function spinnerFrame(name: string, ms: number): string {
  const kit = window.CliKitSpinners;
  if (!kit) {
    throw new Error("CLI kit spinners are not loaded");
  }
  return kit.frame(name, ms);
}

export function spinnerVerb(name: string): string {
  const kit = window.CliKitSpinners;
  if (!kit || !kit.spinners[name]) {
    throw new Error(`Unknown spinner "${name}"`);
  }
  return kit.spinners[name].verb;
}
