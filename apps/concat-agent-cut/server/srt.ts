import type { Caption } from "./model.ts";

function timestamp(value: string): number {
  const match = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(value.trim());
  if (!match) return 0;
  const millis = match[4].padEnd(3, "0").slice(0, 3);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(millis) / 1000;
}

export function parseSrt(text: string): Caption[] {
  const captions: Caption[] = [];
  for (const block of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !/^\d+$/.test(line));
    const timing = lines.find((line) => line.includes("-->"));
    if (!timing) continue;
    const [startText, endText] = timing.split("-->");
    if (!startText || !endText) continue;
    const start = timestamp(startText);
    const end = timestamp(endText);
    const words = lines.filter((line) => line !== timing).join("\n").trim();
    if (words && end > start) captions.push({ start, end, text: words });
  }
  return captions;
}
