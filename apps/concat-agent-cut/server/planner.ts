import { detectIntents } from "./keywords.ts";
import type { Caption, Interval, ProbeInfo } from "./model.ts";
import { remapCaptions } from "./remap.ts";

/** Values the executor replaces with ids learned from earlier tool results. */
export const Bind = {
  mediaId: "__mediaId__",
  trackId: "__trackId__",
  primaryClipId: "__primaryClipId__",
  silenceClipIds: "__silenceClipIds__",
  jobId: "__jobId__",
} as const;

export type PlanStep = {
  tool: string;
  label: string;
  args: Record<string, unknown>;
  timeoutMs?: number;
  bindSilence?: boolean;
  frame?: { index: number; label: string };
};

export type Plan = {
  recognized: boolean;
  notes: string[];
  intents: { trim: boolean; captions: boolean; title: boolean };
  titleText: string;
  steps: PlanStep[];
};

export type PlanInput = {
  request: string;
  location: string;
  projectName: string;
  projectPath: string;
  clipPath: string;
  runDir: string;
  probe: ProbeInfo;
  silences: Interval[];
  captions: Caption[];
};

const EXPORT_CODECS = ["h264", "av1", "hevc"] as const;
export const EXPORT_CODEC_ORDER = EXPORT_CODECS;

function frameTime(preferred: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const max = Math.max(0, duration - 0.05);
  return Math.round(Math.min(preferred, max) * 1000) / 1000;
}

function frameSize(probe: ProbeInfo): { width: number; height: number } {
  const sourceWidth = probe.width > 0 ? probe.width : 640;
  const sourceHeight = probe.height > 0 ? probe.height : 360;
  let width = Math.min(640, sourceWidth);
  let height = Math.max(2, Math.round(sourceHeight * (width / sourceWidth)));
  if (width % 2 !== 0) width -= 1;
  if (height % 2 !== 0) height -= 1;
  return { width, height };
}

function splitTimes(silences: Interval[]): number[] {
  const times = new Set<number>();
  for (const silence of silences) {
    times.add(silence.start);
    times.add(silence.end);
  }
  return [...times].sort((a, b) => b - a);
}

export function planRequest(input: PlanInput): Plan {
  const intents = detectIntents(input.request);
  const notes: string[] = [];
  const recognized = intents.trim || intents.captions || intents.title;
  if (!recognized) {
    notes.push("no recognised edit in the request");
  }

  const { width, height } = frameSize(input.probe);
  const framePath = (index: number) => `${input.runDir}/frames/${index}.png`;
  let frameIndex = 0;
  const steps: PlanStep[] = [];

  const push = (step: PlanStep) => {
    steps.push(step);
  };

  push({
    tool: "concat_version",
    label: "Version",
    args: {},
  });
  push({
    tool: "project_create",
    label: "Create project",
    args: {
      location: input.location,
      name: input.projectName,
      video: {
        width: input.probe.width,
        height: input.probe.height,
        rateNum: input.probe.rateNum,
        rateDen: input.probe.rateDen,
      },
    },
  });
  push({
    tool: "media_probe",
    label: "Probe clip",
    args: { path: input.clipPath },
  });
  push({
    tool: "media_import",
    label: "Import clip",
    args: { path: input.projectPath, file: input.clipPath },
  });
  push({
    tool: "timeline_read",
    label: "Read timeline",
    args: { path: input.projectPath },
  });
  push({
    tool: "clip_add",
    label: "Place clip",
    args: {
      path: input.projectPath,
      mediaId: Bind.mediaId,
      trackId: Bind.trackId,
      start: 0,
    },
  });

  frameIndex += 1;
  push({
    tool: "preview_frame",
    label: "Preview before",
    timeoutMs: 60_000,
    frame: { index: frameIndex, label: "Before" },
    args: {
      path: input.projectPath,
      time: frameTime(1, input.probe.duration),
      output: framePath(frameIndex),
      width,
      height,
    },
  });

  if (intents.trim) {
    if (input.silences.length === 0) {
      notes.push("no silence intervals to cut");
    } else {
      for (const time of splitTimes(input.silences)) {
        push({
          tool: "clips_split",
          label: `Split at ${time.toFixed(2)}s`,
          args: {
            path: input.projectPath,
            clipIds: [Bind.primaryClipId],
            time,
          },
        });
      }
      push({
        tool: "timeline_read",
        label: "Read timeline after splits",
        bindSilence: true,
        args: { path: input.projectPath },
      });
      push({
        tool: "clips_remove",
        label: "Remove silence",
        args: {
          path: input.projectPath,
          clipIds: Bind.silenceClipIds,
          ripple: true,
        },
      });
    }
    frameIndex += 1;
    push({
      tool: "preview_frame",
      label: "Preview after trim",
      timeoutMs: 60_000,
      frame: { index: frameIndex, label: "After trim" },
      args: {
        path: input.projectPath,
        time: frameTime(3.5, input.probe.duration),
        output: framePath(frameIndex),
        width,
        height,
      },
    });
  }

  if (intents.title) {
    push({
      tool: "title_add",
      label: "Add title",
      args: {
        path: input.projectPath,
        start: 0,
        duration: 2,
        above: true,
        style: { content: intents.titleText },
      },
    });
  }

  if (intents.captions) {
    const captions = remapCaptions(input.captions, intents.trim ? input.silences : []);
    if (input.captions.length === 0) {
      notes.push("no transcript available; Concat's MCP cannot transcribe");
    } else if (captions.length === 0) {
      notes.push("captions fell inside removed silence");
    } else {
      push({
        tool: "captions_add",
        label: "Add captions",
        args: {
          path: input.projectPath,
          captions: captions.map((caption) => ({
            start: caption.start,
            end: caption.end,
            text: caption.text,
          })),
          offsetY: 0.35,
        },
      });
    }
  }

  push({
    tool: "timeline_read",
    label: "Read final timeline",
    args: { path: input.projectPath },
  });
  frameIndex += 1;
  push({
    tool: "preview_frame",
    label: "Preview final",
    timeoutMs: 60_000,
    frame: { index: frameIndex, label: "Final" },
    args: {
      path: input.projectPath,
      time: frameTime(1, input.probe.duration),
      output: framePath(frameIndex),
      width,
      height,
    },
  });
  push({
    tool: "project_save",
    label: "Save project",
    args: { path: input.projectPath },
  });
  push({
    tool: "export_start",
    label: "Start export",
    timeoutMs: 30_000,
    args: {
      path: input.projectPath,
      output: `${input.runDir}/output.mp4`,
      codec: "h264",
      crf: 28,
      preset: "veryfast",
    },
  });
  push({
    tool: "export_wait",
    label: "Wait for export",
    timeoutMs: 620_000,
    args: { job: Bind.jobId, timeoutSeconds: 600 },
  });

  return {
    recognized,
    notes,
    intents: { trim: intents.trim, captions: intents.captions, title: intents.title },
    titleText: intents.titleText,
    steps,
  };
}
