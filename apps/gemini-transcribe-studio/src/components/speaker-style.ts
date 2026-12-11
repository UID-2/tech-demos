const SPEAKER_COLORS = [
  "light-dark(oklch(0.42 0.14 255), oklch(0.82 0.08 255))",
  "light-dark(oklch(0.42 0.12 155), oklch(0.82 0.08 155))",
  "light-dark(oklch(0.45 0.13 55), oklch(0.84 0.09 75))",
  "light-dark(oklch(0.42 0.14 330), oklch(0.82 0.08 330))",
];

const assigned = new Map<string, string>();

export function speakerStyle(speaker: string): { color: string } {
  const existing = assigned.get(speaker);
  if (existing) return { color: existing };
  const color = SPEAKER_COLORS[assigned.size % SPEAKER_COLORS.length] ?? SPEAKER_COLORS[0];
  assigned.set(speaker, color);
  return { color };
}
