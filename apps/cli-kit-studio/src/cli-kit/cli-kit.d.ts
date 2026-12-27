export type Tone = 0 | 1 | "red";
export type Piece = [string, Tone];

export type BarFn = (p: number, w: number, f: number, h: number) => Piece[];

export type SpinnerDef = {
  verb: string;
  interval: number;
  frames: string[];
};

export type CliKitSpinners = {
  spinners: Record<string, SpinnerDef>;
  frame: (name: string, ms: number) => string;
  spin: (name: string, detail?: string) => (said?: string, mark?: string) => void;
};

declare global {
  interface Window {
    BARS?: Record<string, BarFn>;
    BAR_RUN?: Record<string, [number, number]>;
    barAt?: (name: string, t: number) => { p: number; h: number };
    CliKitSpinners?: CliKitSpinners | null;
    __CLI_KIT_LOAD_ERROR__?: string;
  }
}

export {};
