import { groupTurns } from "../file/speakers.ts";
import type { LiveSegment, TranscriptWord } from "../file/types.ts";
import { wordMatchesVocab } from "../file/vocab.ts";

export function formatMarkdownClock(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const millis = totalMs % 1000;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}.${String(millis).padStart(3, "0")}`;
}

function emphasize(word: string, vocabulary: readonly string[]): string {
  if (!wordMatchesVocab(word, vocabulary)) return word;
  const match = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(word);
  if (!match || !match[2]) return `**${word}**`;
  return `${match[1]}**${match[2]}**${match[3]}`;
}

export function toMarkdownFromWords(
  words: readonly TranscriptWord[],
  vocabulary: readonly string[],
  title = "Transcript",
): string {
  const lines = [`# ${title}`, ""];
  for (const turn of groupTurns([...words])) {
    const timed = turn.words.find((word) => word.start !== null);
    const clock = timed?.start != null ? ` [${formatMarkdownClock(timed.start)}]` : "";
    const text = turn.words.map((word) => emphasize(word.text, vocabulary)).join(" ");
    lines.push(`**${turn.speaker}**${clock} ${text}`.trimEnd());
    lines.push("");
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function toMarkdownFromLive(segments: readonly LiveSegment[], title = "Transcript"): string {
  const lines = [`# ${title}`, "", "Timings are approximate.", ""];
  for (const segment of segments) {
    lines.push(segment.text);
    lines.push("");
  }
  return lines.join("\n").trimEnd() + "\n";
}
