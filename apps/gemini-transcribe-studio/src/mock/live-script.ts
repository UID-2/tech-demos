import { buildSampleWords, type SampleToken } from "./conversation.ts";

export type LiveScriptEvent = {
  atMs: number;
  kind: "interim" | "final";
  text: string;
  languageCode?: string;
};

function groupScriptTurns(words: readonly SampleToken[]): SampleToken[][] {
  const turns: SampleToken[][] = [];
  for (const word of words) {
    const last = turns[turns.length - 1];
    if (last && last[0]?.speaker === word.speaker) last.push(word);
    else turns.push([word]);
  }
  return turns;
}

export function buildLiveScript(words: readonly SampleToken[]): LiveScriptEvent[] {
  const events: LiveScriptEvent[] = [];
  for (const turn of groupScriptTurns(words)) {
    const start = turn[0]?.start ?? 0;
    const end = turn[turn.length - 1]?.end ?? start;
    for (const fraction of [0.34, 0.67]) {
      const count = Math.max(1, Math.round(turn.length * fraction));
      const text = turn.slice(0, count).map((word) => word.text).join(" ");
      const at = start + (end - start) * fraction * 0.85;
      events.push({ atMs: Math.round(at * 1000), kind: "interim", text });
    }
    events.push({
      atMs: Math.round(end * 1000),
      kind: "final",
      text: turn.map((word) => word.text).join(" "),
      languageCode: "en-US",
    });
  }
  return events;
}

export const LIVE_SCRIPT: LiveScriptEvent[] = buildLiveScript(buildSampleWords());
