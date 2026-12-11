import { groupTurns } from "../file/speakers.ts";
import type { LiveSegment, TranscriptWord } from "../file/types.ts";

const CUE_CHAR_LIMIT = 42;
const CUE_DURATION_LIMIT = 6;
const GAP_LIMIT = 1;

export function formatSrtClock(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const millis = totalMs % 1000;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)},${String(millis).padStart(3, "0")}`;
}

type Cue = {
  start: number;
  end: number;
  speaker: string;
  text: string;
};

function cueText(speaker: string, text: string): string {
  if (!speaker || speaker === "Unknown") return text;
  return `[${speaker}] ${text}`;
}

function renderCues(cues: readonly Cue[], notes: readonly string[]): string {
  const blocks: string[] = [];
  if (notes.length > 0) blocks.push(notes.map((note) => `NOTE ${note}`).join("\n"));
  cues.forEach((cue, index) => {
    const end = Math.max(cue.end, cue.start + 0.2);
    blocks.push(
      [
        String(index + 1),
        `${formatSrtClock(cue.start)} --> ${formatSrtClock(end)}`,
        cueText(cue.speaker, cue.text),
      ].join("\n"),
    );
  });
  return blocks.join("\n\n").trimEnd() + "\n";
}

export function toSrtFromWords(words: readonly TranscriptWord[]): string {
  const timedCount = words.filter((word) => word.start !== null && word.end !== null).length;
  if (words.length > 0 && timedCount === 0) {
    const text = words.map((word) => word.text).join(" ");
    const speaker = words.every((word) => word.speaker === words[0]?.speaker)
      ? (words[0]?.speaker ?? "Unknown")
      : "Unknown";
    return renderCues(
      [{ start: 0, end: 2, speaker, text }],
      ["words without timestamps were placed in a single cue"],
    );
  }

  const cues: Cue[] = [];
  let skipped = 0;
  for (const turn of groupTurns([...words])) {
    let current: TranscriptWord[] = [];
    const flush = () => {
      if (current.length === 0) return;
      const start = current[0]?.start ?? 0;
      const end = current[current.length - 1]?.end ?? start + 0.2;
      cues.push({
        start,
        end,
        speaker: turn.speaker,
        text: current.map((word) => word.text).join(" "),
      });
      current = [];
    };
    for (const word of turn.words) {
      if (word.start === null || word.end === null) {
        skipped += 1;
        continue;
      }
      if (current.length > 0) {
        const previous = current[current.length - 1];
        const gap = previous?.end != null ? word.start - previous.end : 0;
        const duration = previous?.start != null ? word.end - (current[0]?.start ?? word.start) : 0;
        const nextText = `${current.map((item) => item.text).join(" ")} ${word.text}`;
        if (gap > GAP_LIMIT || duration > CUE_DURATION_LIMIT || nextText.length > CUE_CHAR_LIMIT) {
          flush();
        }
      }
      current.push(word);
    }
    flush();
  }

  const notes = skipped > 0 ? [`${skipped} word${skipped === 1 ? "" : "s"} without timestamps skipped`] : [];
  return renderCues(cues, notes);
}

export function toSrtFromLive(segments: readonly LiveSegment[], originMs: number): string {
  const cues: Cue[] = segments.map((segment, index) => {
    const start = Math.max(0, (segment.arrivedAt - originMs) / 1000);
    const next = segments[index + 1];
    const end = next ? Math.max(start + 0.2, (next.arrivedAt - originMs) / 1000) : start + 2;
    return { start, end, speaker: "Unknown", text: segment.text };
  });
  return renderCues(cues, ["timings are approximate"]);
}
