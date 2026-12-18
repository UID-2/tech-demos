export type RunEvent =
  | {
      type: "plan";
      recognized: boolean;
      notes: string[];
      steps: { tool: string; label: string }[];
      frames: { index: number; label: string }[];
    }
  | {
      type: "step-start";
      index: number;
      tool: string;
      label: string;
      args: unknown;
    }
  | {
      type: "step-end";
      index: number;
      tool: string;
      ok: boolean;
      durationMs: number;
      summary: string;
      result: unknown;
    }
  | {
      type: "progress";
      index: number;
      tool: string;
      progress: number;
      total: number;
      message: string;
    }
  | { type: "frame"; index: number; label: string; url: string }
  | { type: "engine"; line: string }
  | {
      type: "done";
      outputUrl: string;
      originalDuration: number;
      outputDuration: number;
      codec: string;
    }
  | { type: "error"; message: string };

export type Envelope = { seq: number; event: RunEvent };
