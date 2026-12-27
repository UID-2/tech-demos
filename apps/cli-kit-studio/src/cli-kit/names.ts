export const BAR_NAMES = [
  "smooth",
  "fade",
  "water",
  "bricks",
  "snake",
  "train",
  "domino",
  "zip",
  "mow",
  "lights",
  "fuse",
  "almost",
  "pacman",
  "classic",
  "pong",
  "decode",
  "fish",
  "hearts",
  "barcode",
  "battery",
  "disco",
  "bowling",
  "popcorn",
  "volume",
] as const;

export const SPINNER_NAMES = [
  "thinking",
  "searching",
  "reading",
  "writing",
  "installing",
  "compiling",
  "runningTests",
  "retrying",
  "thinkingDeeper",
  "waitingForYou",
  "deploying",
  "planning",
  "randomSelection",
  "streaming",
  "spinningUp",
  "undoing",
  "handingOff",
  "compacting",
  "reviewing",
  "connecting",
  "findingTheBug",
  "rateLimited",
  "done",
] as const;

export type BarName = (typeof BAR_NAMES)[number];
export type SpinnerName = (typeof SPINNER_NAMES)[number];

export function isBarName(name: string): name is BarName {
  return (BAR_NAMES as readonly string[]).includes(name);
}

export function isSpinnerName(name: string): name is SpinnerName {
  return (SPINNER_NAMES as readonly string[]).includes(name);
}
