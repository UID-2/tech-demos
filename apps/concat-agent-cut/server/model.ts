export type Interval = { start: number; end: number };

export type Caption = { start: number; end: number; text: string };

export type ProbeInfo = {
  width: number;
  height: number;
  rateNum: number;
  rateDen: number;
  duration: number;
};

export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
