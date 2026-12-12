export type SampleToken = {
  text: string;
  start: number;
  end: number;
  speaker: string;
};

export const DEFAULT_VOCAB = ["Kubernetes", "Gemini", "BigQuery"];

type ScriptLine = {
  speaker: string;
  text: string;
  start: number;
  pace: number;
};

const LINES: ScriptLine[] = [
  {
    speaker: "spk_1",
    text: "Welcome back. Today we are walking through Gemini transcription on Kubernetes.",
    start: 0.4,
    pace: 0.55,
  },
  {
    speaker: "spk_2",
    text: "The live model streams interim captions, then firms them into final segments.",
    start: 7.2,
    pace: 0.55,
  },
  {
    speaker: "spk_3",
    text: "On the file side, BigQuery stores the word timestamps and the speaker labels.",
    start: 14.5,
    pace: 0.55,
  },
  {
    speaker: "spk_1",
    text: "Export the result as Markdown or SRT when the custom word list highlights Gemini.",
    start: 22.4,
    pace: 0.55,
  },
  {
    speaker: "spk_2",
    text: "That covers the demo. Thanks for listening.",
    start: 30.9,
    pace: 0.55,
  },
];

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function buildSampleWords(): SampleToken[] {
  const words: SampleToken[] = [];
  for (const line of LINES) {
    const parts = line.text.split(/\s+/).filter(Boolean);
    parts.forEach((text, index) => {
      const start = round3(line.start + index * line.pace);
      const end = round3(start + line.pace * 0.82);
      words.push({ text, start, end, speaker: line.speaker });
    });
  }
  return words;
}

export function sampleDuration(words: readonly SampleToken[]): number {
  const last = words[words.length - 1];
  return last ? round3(last.end + 0.6) : 0;
}

export type SampleInteraction = {
  output_text: string;
  steps: Array<{
    content: Array<{
      type: "text";
      text: string;
      annotations: Array<{
        type: "word_info";
        text: string;
        start_offset: string;
        end_offset: string;
        speaker: string;
        language_code: string;
        start_index: number;
        end_index: number;
      }>;
    }>;
  }>;
};

export function buildSampleInteraction(words: readonly SampleToken[]): SampleInteraction {
  const output = words.map((word) => word.text).join(" ");
  let byteIndex = 0;
  const encoder = new TextEncoder();
  const annotations = words.map((word, index) => {
    const startIndex = byteIndex;
    const endIndex = byteIndex + encoder.encode(word.text).length;
    byteIndex = endIndex + (index === words.length - 1 ? 0 : 1);
    return {
      type: "word_info" as const,
      text: word.text,
      start_offset: `${word.start}s`,
      end_offset: `${word.end}s`,
      speaker: word.speaker,
      language_code: "en-US",
      start_index: startIndex,
      end_index: endIndex,
    };
  });
  return {
    output_text: output,
    steps: [
      {
        content: [
          {
            type: "text",
            text: output,
            annotations,
          },
        ],
      },
    ],
  };
}
