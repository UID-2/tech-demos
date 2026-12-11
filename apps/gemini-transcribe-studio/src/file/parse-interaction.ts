import { parseOffset } from "./offsets.ts";
import { displaySpeaker } from "./speakers.ts";
import type { TranscriptWord } from "./types.ts";

type WordInfoAnnotation = {
  type?: string;
  text?: unknown;
  start_offset?: unknown;
  end_offset?: unknown;
  speaker?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function splitWords(text: string): string[] {
  return text.split(/\s+/).map((part) => part.trim()).filter(Boolean);
}

function readOutputText(root: Record<string, unknown>): string {
  if (typeof root.output_text === "string") return root.output_text;
  const steps = Array.isArray(root.steps) ? root.steps : [];
  for (const step of steps) {
    if (!isRecord(step)) continue;
    const content = step.content;
    const blocks = Array.isArray(content) ? content : [];
    for (const block of blocks) {
      if (isRecord(block) && typeof block.text === "string") return block.text;
    }
  }
  return "";
}

function collectWordInfo(root: Record<string, unknown>): WordInfoAnnotation[] {
  const found: WordInfoAnnotation[] = [];
  const steps = Array.isArray(root.steps) ? root.steps : [];
  for (const step of steps) {
    if (!isRecord(step)) continue;
    const content = Array.isArray(step.content) ? step.content : [];
    for (const block of content) {
      if (!isRecord(block) || !Array.isArray(block.annotations)) continue;
      for (const annotation of block.annotations) {
        if (!isRecord(annotation)) continue;
        if (annotation.type === "word_info") found.push(annotation);
      }
    }
  }
  return found;
}

export function parseInteraction(response: unknown): TranscriptWord[] {
  const root = isRecord(response) ? response : {};
  const annotations = collectWordInfo(root);
  const order = new Map<string, string>();

  if (annotations.length === 0) {
    return splitWords(readOutputText(root)).map((text) => ({
      text,
      start: null,
      end: null,
      speaker: "Unknown",
    }));
  }

  const words: TranscriptWord[] = [];
  for (const annotation of annotations) {
    const text = typeof annotation.text === "string" ? annotation.text.trim() : "";
    if (!text) continue;
    const start = parseOffset(annotation.start_offset);
    const end = parseOffset(annotation.end_offset);
    const rawSpeaker = typeof annotation.speaker === "string" ? annotation.speaker : undefined;
    const speaker = displaySpeaker(rawSpeaker, order);
    const pieces = start === null && end === null ? splitWords(text) : [text];
    for (const piece of pieces) {
      words.push({
        text: piece,
        start: pieces.length === 1 ? start : null,
        end: pieces.length === 1 ? end : null,
        speaker,
      });
    }
  }
  return words;
}
