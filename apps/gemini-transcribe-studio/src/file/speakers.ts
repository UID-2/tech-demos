import type { SpeakerTurn, TranscriptWord } from "./types.ts";

/** Map raw labels to "Speaker N" in order of first appearance. */
export function displaySpeaker(
  raw: string | null | undefined,
  order: Map<string, string>,
): string {
  const label = raw?.trim() ?? "";
  if (!label) return "Unknown";
  const existing = order.get(label);
  if (existing) return existing;
  const name = `Speaker ${order.size + 1}`;
  order.set(label, name);
  return name;
}

export function groupTurns(words: TranscriptWord[]): SpeakerTurn[] {
  const turns: SpeakerTurn[] = [];
  for (const word of words) {
    const last = turns[turns.length - 1];
    if (last && last.speaker === word.speaker) {
      last.words.push(word);
    } else {
      turns.push({ speaker: word.speaker, words: [word] });
    }
  }
  return turns;
}
