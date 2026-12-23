import { useEffect, useMemo, useReducer, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { BarsGallery } from "@/components/BarsGallery";
import { Inspector, type Selection } from "@/components/Inspector";
import { RunBuilder } from "@/components/RunBuilder";
import { SnippetPanel } from "@/components/SnippetPanel";
import { SpinnersGallery } from "@/components/SpinnersGallery";
import { useAnimationClock } from "@/cli-kit/clock";
import { loadCliKit, type CliKitStatus } from "@/cli-kit/loadCliKit";
import { previewTiming } from "@/cli-kit/render";
import { defaultRunState, runReducer } from "@/state/run";
import type { SnippetTarget } from "@/snippets/snippets";
import { THEMES, isThemeId, type ThemeId } from "@/theme/themes";

export default function App() {
  const now = useAnimationClock();
  const [status, setStatus] = useState<CliKitStatus>({ state: "loading" });
  const [themeId, setThemeId] = useState<ThemeId>("dark");
  const [selection, setSelection] = useState<Selection>({ kind: "bar", name: "fuse" });
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [width, setWidth] = useState(26);
  const [previewLoop, setPreviewLoop] = useState(true);
  const [detail, setDetail] = useState("");
  const [inspectorMs, setInspectorMs] = useState(0);
  const [run, dispatch] = useReducer(runReducer, undefined, defaultRunState);
  const [snippetFromRun, setSnippetFromRun] = useState(false);

  useEffect(() => {
    void loadCliKit().then(setStatus);
  }, []);

  useEffect(() => {
    let last = performance.now();
    let frame = 0;
    const loop = (t: number) => {
      const dt = t - last;
      last = t;
      if (playing) {
        setInspectorMs((value) => value + dt);
        if (!previewLoop && selection.kind === "bar") {
          setProgress((value) => {
            const next = value + (dt / 1000) * speed * 0.18;
            return next >= 1 ? 0 : next;
          });
        }
      }
      dispatch({ type: "tick", dtMs: dt });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing, previewLoop, selection.kind, speed]);

  const theme = THEMES[themeId];

  const snippetTarget: SnippetTarget = useMemo(() => {
    if (snippetFromRun) {
      const step = run.steps.find((item) => item.id === run.selectedId);
      if (step) {
        if (step.kind === "bar") {
          return { kind: "bar", name: step.name, label: step.label };
        }
        return {
          kind: "spinner",
          name: step.name,
          detail: step.label,
          said: step.finishText || "Done",
        };
      }
    }
    if (selection.kind === "bar") {
      return { kind: "bar", name: selection.name, label: "" };
    }
    return { kind: "spinner", name: selection.name, detail, said: "Found it" };
  }, [snippetFromRun, run.steps, run.selectedId, selection, detail]);

  if (status.state === "loading") {
    return (
      <main className="mx-auto flex min-h-svh max-w-6xl items-center justify-center p-6">
        <p>Loading CLI kit…</p>
      </main>
    );
  }

  if (status.state === "error") {
    return (
      <main className="mx-auto flex min-h-svh max-w-3xl items-center p-6">
        <Alert variant="destructive">
          <AlertTitle>CLI kit failed to load</AlertTitle>
          <AlertDescription>{status.message}</AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[1280px] flex-col gap-4 overflow-x-hidden p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-medium">CLI kit Terminal Studio</h1>
          <p className="text-xs text-muted-foreground">
            24 loading states and 23 agent spinners, drawn from the real upstream files.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge data-testid="engine-badge">Real · CLI kit af424c5</Badge>
          <ToggleGroup
            type="single"
            value={themeId}
            onValueChange={(value) => {
              if (value && isThemeId(value)) setThemeId(value);
            }}
            variant="outline"
            size="sm"
            data-testid="theme-switch"
          >
            <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
            <ToggleGroupItem value="light">Light</ToggleGroupItem>
            <ToggleGroupItem value="green">Green phosphor</ToggleGroupItem>
            <ToggleGroupItem value="amber">Amber</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <BarsGallery
          now={now}
          theme={theme}
          selected={selection.kind === "bar" ? selection.name : null}
          onSelect={(name) => {
            setSelection({ kind: "bar", name });
            setSnippetFromRun(false);
            setPreviewLoop(true);
            setPlaying(true);
          }}
        />
        <SpinnersGallery
          now={now}
          theme={theme}
          selected={selection.kind === "spinner" ? selection.name : null}
          onSelect={(name) => {
            setSelection({ kind: "spinner", name });
            setSnippetFromRun(false);
            setPlaying(true);
          }}
        />
      </div>

      <Inspector
        now={now}
        theme={theme}
        selection={selection}
        playing={playing}
        onPlaying={setPlaying}
        progress={
          previewLoop && selection.kind === "bar"
            ? previewTiming(selection.name, (inspectorMs / 1000) * speed).p
            : progress
        }
        onProgress={(value) => {
          setPreviewLoop(false);
          setPlaying(false);
          setProgress(value);
        }}
        speed={speed}
        onSpeed={setSpeed}
        width={width}
        onWidth={setWidth}
        previewLoop={previewLoop}
        onPreviewLoop={setPreviewLoop}
        detail={detail}
        onDetail={setDetail}
        inspectorMs={inspectorMs}
      />

      <RunBuilder
        now={now}
        theme={theme}
        state={run}
        dispatch={dispatch}
        onSelectStep={() => setSnippetFromRun(true)}
      />

      <SnippetPanel target={snippetTarget} steps={run.steps} />

      <footer className="border-t pt-3 text-xs text-muted-foreground">
        CLI kit by Ben Gordon (@benjix), MIT · vendored at af424c5
      </footer>
    </main>
  );
}
