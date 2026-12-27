import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { tickFromMs } from "@/cli-kit/clock";
import {
  barPieces,
  percentText,
  previewTiming,
  spinnerFrame,
  spinnerLine,
  spinnerVerb,
} from "@/cli-kit/render";
import { Pieces } from "@/components/Pieces";
import { TerminalWindow } from "@/components/TerminalWindow";
import type { TerminalTheme } from "@/theme/themes";

export type Selection =
  | { kind: "bar"; name: string }
  | { kind: "spinner"; name: string };

export function Inspector({
  now,
  theme,
  selection,
  playing,
  onPlaying,
  progress,
  onProgress,
  speed,
  onSpeed,
  width,
  onWidth,
  previewLoop,
  onPreviewLoop,
  detail,
  onDetail,
  inspectorMs,
}: {
  now: number;
  theme: TerminalTheme;
  selection: Selection;
  playing: boolean;
  onPlaying: (playing: boolean) => void;
  progress: number;
  onProgress: (progress: number) => void;
  speed: number;
  onSpeed: (speed: number) => void;
  width: number;
  onWidth: (width: number) => void;
  previewLoop: boolean;
  onPreviewLoop: (value: boolean) => void;
  detail: string;
  onDetail: (detail: string) => void;
  inspectorMs: number;
}) {
  const f = tickFromMs(inspectorMs);

  return (
    <div className="flex flex-col gap-3">
      <TerminalWindow title={`Inspector · ${selection.name}`} theme={theme}>
        <div className="min-h-16 whitespace-pre text-base" data-testid="inspector-view">
          {selection.kind === "bar" ? (
            <BarPreview
              name={selection.name}
              inspectorMs={inspectorMs}
              speed={speed}
              width={width}
              previewLoop={previewLoop}
              progress={progress}
              f={f}
            />
          ) : (
            <SpinnerPreview name={selection.name} inspectorMs={inspectorMs} speed={speed} detail={detail} />
          )}
        </div>
      </TerminalWindow>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => onPlaying(!playing)} data-testid="inspector-play">
            {playing ? "Pause" : "Play"}
          </Button>
          <div className="flex items-center gap-2">
            <Label>Speed {speed.toFixed(2)}x</Label>
            <Slider
              min={0.25}
              max={3}
              step={0.05}
              value={[speed]}
              onValueChange={(value) => onSpeed(value[0] ?? 1)}
              className="w-36"
              data-testid="inspector-speed"
            />
          </div>
        </div>

        {selection.kind === "bar" ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <Label>Progress {Math.round(progress * 100)}%</Label>
              <Slider
                min={0}
                max={100}
                step={1}
                value={[Math.round(progress * 100)]}
                onValueChange={(value) => onProgress((value[0] ?? 0) / 100)}
                data-testid="inspector-progress"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Width {width}</Label>
              <Slider
                min={20}
                max={60}
                step={1}
                value={[width]}
                onValueChange={(value) => onWidth(value[0] ?? 26)}
                data-testid="inspector-width"
              />
            </div>
            <Label className="gap-2">
              <Switch
                checked={previewLoop}
                onCheckedChange={onPreviewLoop}
                data-testid="inspector-loop"
              />
              Loop like the upstream preview
            </Label>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label htmlFor="spinner-detail">Detail</Label>
            <Input
              id="spinner-detail"
              value={detail}
              onChange={(event) => onDetail(event.target.value)}
              placeholder="the docs"
              data-testid="spinner-detail"
            />
          </div>
        )}
      </div>
      <p className="sr-only">{now}</p>
    </div>
  );
}

function BarPreview({
  name,
  inspectorMs,
  speed,
  width,
  previewLoop,
  progress,
  f,
}: {
  name: string;
  inspectorMs: number;
  speed: number;
  width: number;
  previewLoop: boolean;
  progress: number;
  f: number;
}) {
  const timed = previewLoop
    ? previewTiming(name, (inspectorMs / 1000) * speed)
    : { p: progress, h: progress >= 1 ? 0.5 : 0 };
  const pieces = barPieces(name, timed.p, width, f, timed.h);
  return (
    <div>
      <Pieces pieces={pieces} /> <span className="opacity-80">{percentText(timed.p)}</span>
    </div>
  );
}

function SpinnerPreview({
  name,
  inspectorMs,
  speed,
  detail,
}: {
  name: string;
  inspectorMs: number;
  speed: number;
  detail: string;
}) {
  const frame = spinnerFrame(name, inspectorMs * speed);
  const verb = spinnerVerb(name);
  const line = spinnerLine(frame, verb, detail);
  return (
    <div>
      <span>{line.frame}</span>
      <span>{"  "}</span>
      <span>{line.verb}</span>
      {line.detail ? <span className="tone-dim">{` ${line.detail}`}</span> : null}
    </div>
  );
}
