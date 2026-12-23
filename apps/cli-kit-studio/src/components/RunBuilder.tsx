import { BAR_NAMES, SPINNER_NAMES } from "@/cli-kit/names";
import { tickFromMs } from "@/cli-kit/clock";
import {
  barPieces,
  percentText,
  spinnerFrame,
  spinnerLine,
  spinnerVerb,
} from "@/cli-kit/render";
import { Pieces } from "@/components/Pieces";
import { TerminalWindow } from "@/components/TerminalWindow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  finishLine,
  locateStep,
  PRESETS,
  type RunAction,
  type RunPresetId,
  type RunState,
  type StepKind,
} from "@/state/run";
import type { TerminalTheme } from "@/theme/themes";

export function RunBuilder({
  now,
  theme,
  state,
  dispatch,
  onSelectStep,
}: {
  now: number;
  theme: TerminalTheme;
  state: RunState;
  dispatch: (action: RunAction) => void;
  onSelectStep: (id: string) => void;
}) {
  const selected = state.steps.find((step) => step.id === state.selectedId) ?? null;
  const active = locateStep(state.steps, state.elapsedMs);
  const f = tickFromMs(now);

  return (
    <div className="flex flex-col gap-3" data-testid="run-builder">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-medium">Simulated agent run</h2>
        {(Object.keys(PRESETS) as RunPresetId[]).map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => dispatch({ type: "preset", id })}
          >
            {PRESETS[id].label}
          </Button>
        ))}
      </div>

      <TerminalWindow title="Simulated agent run" theme={theme}>
        <div className="flex min-h-40 flex-col gap-0.5 whitespace-pre" data-testid="run-scrollback">
          {state.steps.map((step, index) => {
            if (!active || state.status === "idle") return null;
            if (index < active.index || (state.status === "done" && index <= active.index)) {
              if (step.kind === "spinner") {
                return <div key={step.id}>{finishLine(step)}</div>;
              }
              const pieces = barPieces(step.name, 1, 26, f, 1);
              return (
                <div key={step.id}>
                  <Pieces pieces={pieces} /> {percentText(1)} {step.label}
                </div>
              );
            }
            return null;
          })}
          {active && state.status !== "idle" && state.status !== "done" ? (
            <div data-testid="run-active-line">
              {active.step.kind === "spinner" ? (
                <ActiveSpinner name={active.step.name} ms={active.localMs * state.speed} detail={active.step.label} />
              ) : (
                <>
                  <Pieces
                    pieces={barPieces(active.step.name, active.progress, 26, f, active.hold)}
                  />{" "}
                  {percentText(active.progress)} {active.step.label}
                </>
              )}
            </div>
          ) : null}
          {state.status === "idle" ? (
            <div className="opacity-60">Press Run to play the simulated agent run.</div>
          ) : null}
          {state.status === "done" ? <div>✔  Done</div> : null}
        </div>
      </TerminalWindow>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => dispatch({ type: "run" })} data-testid="run-start">
          Run
        </Button>
        <Button type="button" variant="outline" onClick={() => dispatch({ type: "pause" })}>
          Pause
        </Button>
        <Button type="button" variant="outline" onClick={() => dispatch({ type: "resume" })}>
          Resume
        </Button>
        <Button type="button" variant="outline" onClick={() => dispatch({ type: "reset" })}>
          Reset
        </Button>
        <div className="flex items-center gap-2">
          <Label>Speed {state.speed.toFixed(2)}x</Label>
          <Slider
            min={0.25}
            max={3}
            step={0.05}
            value={[state.speed]}
            onValueChange={(value) => dispatch({ type: "speed", speed: value[0] ?? 1 })}
            className="w-32"
            data-testid="run-speed"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {state.steps.map((step, index) => (
          <button
            key={step.id}
            type="button"
            onClick={() => {
              dispatch({ type: "select", id: step.id });
              onSelectStep(step.id);
            }}
            className={`grid gap-2 border p-2 text-left md:grid-cols-[4rem_8rem_1fr] ${
              state.selectedId === step.id ? "border-foreground" : "border-border"
            }`}
          >
            <span>
              {index + 1}. {step.kind}
            </span>
            <span>{step.name}</span>
            <span className="truncate opacity-70">
              {step.label || "(no detail)"} · {step.duration.toFixed(1)}s
              {step.kind === "spinner" ? ` · ✔  ${step.finishText || "Done"}` : ""}
            </span>
          </button>
        ))}
      </div>

      {selected ? (
        <div className="grid gap-2 md:grid-cols-2">
          <Label>
            Kind
            <Select
              value={selected.kind}
              onValueChange={(value) =>
                dispatch({
                  type: "edit",
                  id: selected.id,
                  patch: { kind: value as StepKind, name: value === "bar" ? "classic" : "thinking" },
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="spinner">spinner</SelectItem>
                <SelectItem value="bar">bar</SelectItem>
              </SelectContent>
            </Select>
          </Label>
          <Label>
            Name
            <Select
              value={selected.name}
              onValueChange={(value) =>
                dispatch({ type: "edit", id: selected.id, patch: { name: value } })
              }
            >
              <SelectTrigger className="w-full" data-testid="step-name">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(selected.kind === "bar" ? BAR_NAMES : SPINNER_NAMES).map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Label>
          <Label>
            Label / detail
            <Input
              value={selected.label}
              onChange={(event) =>
                dispatch({ type: "edit", id: selected.id, patch: { label: event.target.value } })
              }
              data-testid="step-label"
            />
          </Label>
          <Label>
            Duration (seconds)
            <Input
              type="number"
              min={0.4}
              max={12}
              step={0.1}
              value={Number(selected.duration.toFixed(1))}
              onChange={(event) =>
                dispatch({
                  type: "edit",
                  id: selected.id,
                  patch: { duration: Number(event.target.value) },
                })
              }
            />
          </Label>
          {selected.kind === "spinner" ? (
            <Label>
              Finish text
              <Input
                value={selected.finishText}
                onChange={(event) =>
                  dispatch({
                    type: "edit",
                    id: selected.id,
                    patch: { finishText: event.target.value },
                  })
                }
              />
            </Label>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => dispatch({ type: "add", kind: "spinner" })}>
          Add spinner
        </Button>
        <Button type="button" variant="outline" onClick={() => dispatch({ type: "add", kind: "bar" })}>
          Add bar
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!selected}
          onClick={() => selected && dispatch({ type: "move", id: selected.id, direction: "up" })}
          data-testid="step-up"
        >
          Move up
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!selected}
          onClick={() => selected && dispatch({ type: "move", id: selected.id, direction: "down" })}
        >
          Move down
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={!selected}
          onClick={() => selected && dispatch({ type: "remove", id: selected.id })}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}

function ActiveSpinner({ name, ms, detail }: { name: string; ms: number; detail: string }) {
  const line = spinnerLine(spinnerFrame(name, ms), spinnerVerb(name), detail);
  return (
    <span>
      {line.frame}
      {"  "}
      {line.verb}
      {line.detail ? <span className="tone-dim">{` ${line.detail}`}</span> : null}
    </span>
  );
}
