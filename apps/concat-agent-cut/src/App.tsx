import { useEffect, useState } from "react";
import { ClipPicker } from "@/components/ClipPicker";
import { Filmstrip } from "@/components/Filmstrip";
import { ModeBadge } from "@/components/ModeBadge";
import { OutputPlayer } from "@/components/OutputPlayer";
import { RequestBox } from "@/components/RequestBox";
import { ToolLog, type LogRow } from "@/components/ToolLog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { getConfig, openRun, startRun, uploadClip, type AppConfig } from "@/lib/api";
import type { RunEvent } from "@/lib/events";

const DEFAULT_REQUEST = "trim the dead air, add captions and a title card";

type FrameSlot = { index: number; label: string; url?: string };

export default function App() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [selected, setSelected] = useState<"sample" | "upload" | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [request, setRequest] = useState(DEFAULT_REQUEST);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [rows, setRows] = useState<LogRow[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [frames, setFrames] = useState<FrameSlot[]>([]);
  const [engine, setEngine] = useState<string[]>([]);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [originalDuration, setOriginalDuration] = useState<number | null>(null);
  const [outputDuration, setOutputDuration] = useState<number | null>(null);
  const [codec, setCodec] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ value: number; message: string } | null>(null);

  useEffect(() => {
    void getConfig()
      .then(setConfig)
      .catch((error: unknown) => {
        setConfigError(error instanceof Error ? error.message : "Config request failed");
      });
  }, []);

  useEffect(() => {
    if (!runId) return;
    return openRun(runId, (event) => {
      applyEvent(event);
    });
  }, [runId]);

  function resetRun() {
    setRows([]);
    setNotes([]);
    setFrames([]);
    setEngine([]);
    setOutputUrl(null);
    setOriginalDuration(null);
    setOutputDuration(null);
    setCodec(null);
    setProgress(null);
    setRunError(null);
  }

  function applyEvent(event: RunEvent) {
    switch (event.type) {
      case "plan":
        setNotes(event.notes);
        setFrames(event.frames.map((frame) => ({ index: frame.index, label: frame.label })));
        return;
      case "step-start":
        setRows((current) => [
          ...current.filter((row) => row.index !== event.index),
          { index: event.index, tool: event.tool, label: event.label, args: event.args, status: "running" },
        ]);
        return;
      case "step-end":
        setRows((current) =>
          current.map((row) =>
            row.index === event.index
              ? {
                  ...row,
                  status: event.ok ? "ok" : "error",
                  durationMs: event.durationMs,
                  summary: event.summary,
                  result: event.result,
                }
              : row,
          ),
        );
        return;
      case "progress": {
        const total = event.total > 0 ? event.total : 100;
        setProgress({ value: Math.max(0, Math.min(100, (event.progress / total) * 100)), message: event.message });
        return;
      }
      case "frame":
        setFrames((current) => {
          const next = current.map((frame) => (frame.index === event.index ? { ...frame, url: event.url } : frame));
          if (next.some((frame) => frame.index === event.index)) return next;
          return [...next, { index: event.index, label: event.label, url: event.url }];
        });
        return;
      case "engine":
        setEngine((current) => [...current, event.line].slice(-200));
        return;
      case "done":
        setOutputUrl(event.outputUrl);
        setOriginalDuration(event.originalDuration);
        setOutputDuration(event.outputDuration);
        setCodec(event.codec);
        setProgress(null);
        setBusy(false);
        return;
      case "error":
        setRunError(event.message);
        setBusy(false);
        return;
      default: {
        const unreachable: never = event;
        return unreachable;
      }
    }
  }

  async function onRun() {
    if (!selected || busy) return;
    resetRun();
    setBusy(true);
    try {
      const clip = selected === "sample" ? "sample" : uploadId;
      if (!clip) throw new Error("Upload the clip before running");
      const id = await startRun(clip, request);
      setRunId(id);
    } catch (error) {
      setBusy(false);
      setRunError(error instanceof Error ? error.message : "Could not start");
    }
  }

  const recorded = config?.fixtureSource.startsWith("recorded") ?? false;

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-medium">Concat Agent Cut</h1>
          <p className="max-w-xl text-muted-foreground">
            A local agent turns a short edit request into Concat MCP tool calls, then plays the export.
          </p>
        </div>
        <ModeBadge config={config} />
      </header>
      {config?.mode === "mock" ? (
        <p className="border border-border bg-muted px-3 py-2">
          Simulated replay. Source: {config.fixtureSource}.{" "}
          {recorded
            ? "Mock mode: replaying a recorded run; Concat is not running."
            : "Mock mode: Concat is not running. This fixture was not captured from a real Concat run."}
        </p>
      ) : null}
      {config?.mode === "real" ? (
        <p className="text-muted-foreground">
          Real mode is driving {config.concatBin} ({config.mcpMode ?? "mcp"}).
        </p>
      ) : null}
      {config?.error ? <p>{config.error}</p> : null}
      {configError ? <p>{configError}</p> : null}
      <Separator />
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <ClipPicker
            selected={selected}
            fileName={fileName}
            previewUrl={previewUrl}
            busy={busy}
            onSample={() => {
              setSelected("sample");
              setFileName("sample.mp4");
              setPreviewUrl("/sample/sample.mp4");
              setUploadId(null);
            }}
            onFiles={(video, srt) => {
              setSelected("upload");
              setFileName(srt ? `${video.name} + ${srt.name}` : video.name);
              setPreviewUrl(URL.createObjectURL(video));
              setUploadId(null);
              void uploadClip(video, srt)
                .then((uploaded) => setUploadId(uploaded.uploadId))
                .catch((error: unknown) => {
                  setRunError(error instanceof Error ? error.message : "Upload failed");
                  setSelected(null);
                });
            }}
          />
          <RequestBox
            request={request}
            busy={busy}
            disabled={!selected || (selected === "upload" && !uploadId) || Boolean(config?.error)}
            onRequest={setRequest}
            onRun={() => void onRun()}
          />
        </div>
        <div className="flex flex-col gap-4">
          {runError ? <p className="border border-destructive px-3 py-2 text-destructive">{runError}</p> : null}
          <ToolLog rows={rows} notes={notes} />
          <Filmstrip frames={frames} />
          <OutputPlayer
            url={outputUrl}
            originalDuration={originalDuration}
            outputDuration={outputDuration}
            codec={codec}
            progress={progress}
          />
          <Collapsible>
            <CollapsibleTrigger className="text-muted-foreground">Engine log</CollapsibleTrigger>
            <CollapsibleContent>
              <pre className="mt-2 max-h-48 overflow-auto bg-muted p-2 text-[11px] whitespace-pre-wrap">
                {engine.length > 0 ? engine.join("\n") : "No engine log yet."}
              </pre>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  );
}
