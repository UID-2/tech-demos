import { isBarName, isSpinnerName, type BarName, type SpinnerName } from "../cli-kit/names";

export type StepKind = "spinner" | "bar";

export type RunStep = {
  id: string;
  kind: StepKind;
  name: string;
  label: string;
  duration: number;
  finishText: string;
};

export type RunPresetId = "agent" | "install" | "retry";

export type PlaybackStatus = "idle" | "running" | "paused" | "done";

export type RunState = {
  steps: RunStep[];
  selectedId: string | null;
  status: PlaybackStatus;
  elapsedMs: number;
  speed: number;
};

export type RunAction =
  | { type: "select"; id: string }
  | { type: "add"; kind: StepKind }
  | { type: "remove"; id: string }
  | { type: "move"; id: string; direction: "up" | "down" }
  | { type: "edit"; id: string; patch: Partial<Omit<RunStep, "id">> }
  | { type: "preset"; id: RunPresetId }
  | { type: "run" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "reset" }
  | { type: "speed"; speed: number }
  | { type: "tick"; dtMs: number };

let nextId = 1;

export function makeStepId(): string {
  const id = `step-${nextId}`;
  nextId += 1;
  return id;
}

export function resetStepIds(): void {
  nextId = 1;
}

function step(
  kind: StepKind,
  name: string,
  label: string,
  duration: number,
  finishText = "Done",
): RunStep {
  return { id: makeStepId(), kind, name, label, duration, finishText };
}

export const PRESETS: Record<RunPresetId, { label: string; steps: () => RunStep[] }> = {
  agent: {
    label: "Agent run",
    steps: () => [
      step("spinner", "planning", "", 1.6, "Planned the change"),
      step("spinner", "reading", "src/", 1.4, "Read src/"),
      step("bar", "decode", "indexing", 2.4),
      step("spinner", "searching", "the docs", 1.8, "Found it"),
      step("spinner", "writing", "fix.ts", 1.8, "Wrote fix.ts"),
      step("spinner", "runningTests", "", 1.8, "Tests passed"),
      step("bar", "smooth", "tests", 2.2),
    ],
  },
  install: {
    label: "Install and build",
    steps: () => [
      step("spinner", "installing", "packages", 2.0, "Packages installed"),
      step("bar", "battery", "install", 2.2),
      step("spinner", "compiling", "app", 1.8, "Compiled"),
      step("bar", "classic", "build", 2.0),
      step("spinner", "done", "", 1.0, "Done"),
    ],
  },
  retry: {
    label: "Rate limited then retry",
    steps: () => [
      step("spinner", "connecting", "api", 1.4, "Connected"),
      step("spinner", "rateLimited", "429", 2.0, "Rate limited"),
      step("spinner", "retrying", "backoff", 1.8, "Retrying"),
      step("spinner", "searching", "the docs", 1.6, "Found it"),
      step("bar", "hearts", " recovered", 2.0),
    ],
  },
};

export function defaultRunState(): RunState {
  resetStepIds();
  const steps = PRESETS.agent.steps();
  return {
    steps,
    selectedId: steps[0]?.id ?? null,
    status: "idle",
    elapsedMs: 0,
    speed: 1,
  };
}

export function stepDurationMs(step: RunStep): number {
  return Math.max(0.2, step.duration) * 1000;
}

export function totalDurationMs(steps: RunStep[]): number {
  return steps.reduce((sum, item) => sum + stepDurationMs(item), 0);
}

export type ActiveStep = {
  index: number;
  step: RunStep;
  localMs: number;
  progress: number;
  hold: number;
  finished: boolean;
};

export function locateStep(steps: RunStep[], elapsedMs: number): ActiveStep | null {
  if (steps.length === 0) return null;
  let remaining = Math.max(0, elapsedMs);
  for (let index = 0; index < steps.length; index += 1) {
    const current = steps[index];
    const duration = stepDurationMs(current);
    if (remaining < duration || index === steps.length - 1) {
      const localMs = Math.min(remaining, duration);
      const finished = remaining >= duration && index === steps.length - 1 && elapsedMs >= totalDurationMs(steps);
      if (current.kind === "bar") {
        const fill = duration * 0.86;
        const p = localMs >= fill ? 1 : localMs / fill;
        const h = localMs <= fill ? 0 : Math.min(1, (localMs - fill) / (duration - fill));
        return { index, step: current, localMs, progress: p, hold: h, finished };
      }
      return {
        index,
        step: current,
        localMs,
        progress: Math.min(1, localMs / duration),
        hold: 0,
        finished,
      };
    }
    remaining -= duration;
  }
  const last = steps[steps.length - 1];
  return {
    index: steps.length - 1,
    step: last,
    localMs: stepDurationMs(last),
    progress: 1,
    hold: last.kind === "bar" ? 1 : 0,
    finished: true,
  };
}

export function finishLine(step: RunStep): string {
  if (step.kind === "spinner") {
    const said = step.finishText.trim() || "Done";
    return `✔  ${said}`;
  }
  return "";
}

function clampSpeed(speed: number): number {
  return Math.min(3, Math.max(0.25, speed));
}

function sanitizeStep(step: RunStep, patch: Partial<Omit<RunStep, "id">>): RunStep {
  const kind = patch.kind ?? step.kind;
  let name = patch.name ?? step.name;
  if (kind === "bar" && !isBarName(name)) name = "classic";
  if (kind === "spinner" && !isSpinnerName(name)) name = "thinking";
  const duration = patch.duration ?? step.duration;
  return {
    ...step,
    ...patch,
    kind,
    name,
    duration: Math.min(12, Math.max(0.4, duration)),
    finishText: patch.finishText ?? step.finishText,
    label: patch.label ?? step.label,
  };
}

export function runReducer(state: RunState, action: RunAction): RunState {
  switch (action.type) {
    case "select":
      return { ...state, selectedId: action.id };
    case "add": {
      const created =
        action.kind === "bar"
          ? step("bar", "classic" satisfies BarName, "working", 2)
          : step("spinner", "thinking" satisfies SpinnerName, "", 1.6, "Done");
      return {
        ...state,
        steps: [...state.steps, created],
        selectedId: created.id,
        status: state.status === "done" ? "idle" : state.status,
      };
    }
    case "remove": {
      const steps = state.steps.filter((item) => item.id !== action.id);
      const selectedId =
        state.selectedId === action.id ? (steps[0]?.id ?? null) : state.selectedId;
      return { ...state, steps, selectedId, status: "idle", elapsedMs: 0 };
    }
    case "move": {
      const index = state.steps.findIndex((item) => item.id === action.id);
      if (index < 0) return state;
      const target = action.direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= state.steps.length) return state;
      const steps = state.steps.slice();
      const [moved] = steps.splice(index, 1);
      steps.splice(target, 0, moved);
      return { ...state, steps };
    }
    case "edit":
      return {
        ...state,
        steps: state.steps.map((item) =>
          item.id === action.id ? sanitizeStep(item, action.patch) : item,
        ),
      };
    case "preset": {
      resetStepIds();
      const steps = PRESETS[action.id].steps();
      return {
        steps,
        selectedId: steps[0]?.id ?? null,
        status: "idle",
        elapsedMs: 0,
        speed: state.speed,
      };
    }
    case "run":
      return { ...state, status: "running", elapsedMs: 0 };
    case "pause":
      return state.status === "running" ? { ...state, status: "paused" } : state;
    case "resume":
      return state.status === "paused" ? { ...state, status: "running" } : state;
    case "reset":
      return { ...state, status: "idle", elapsedMs: 0 };
    case "speed":
      return { ...state, speed: clampSpeed(action.speed) };
    case "tick": {
      if (state.status !== "running") return state;
      const elapsedMs = state.elapsedMs + action.dtMs * state.speed;
      if (elapsedMs >= totalDurationMs(state.steps)) {
        return { ...state, elapsedMs: totalDurationMs(state.steps), status: "done" };
      }
      return { ...state, elapsedMs };
    }
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
