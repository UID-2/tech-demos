export type IconState = "waiting" | "working" | "failed" | "done"
export type StepId = "plan" | "research" | "edit" | "tests" | "fix" | "ship"
export type FailureMode = "retry" | "terminal"
export type Speed = 0.5 | 1 | 2
export type StepOverride = "auto" | IconState

export interface Scenario {
  failStep: StepId | null
  failureMode: FailureMode
}

export interface Phase {
  step: StepId
  state: IconState
  attempt: number
  durationMs: number
  log: string
}

export interface RunConfig extends Scenario {
  speed: Speed
}

export interface StepView {
  state: IconState
  attempt: number
  log: string
}

export interface Snapshot {
  phaseIndex: number
  elapsedMs: number
  steps: Record<StepId, StepView>
  runState: IconState
  finished: boolean
  currentPhase: Phase | null
}

export const STEP_IDS: StepId[] = [
  "plan",
  "research",
  "edit",
  "tests",
  "fix",
  "ship",
]

export const STEP_LABELS: Record<StepId, string> = {
  plan: "Plan",
  research: "Research",
  edit: "Inspect & Edit",
  tests: "Run Tests",
  fix: "Fix & Retry",
  ship: "Build & Ship",
}

export const STEP_SLUGS: Record<StepId, string> = {
  plan: "plan",
  research: "web-search",
  edit: "file",
  tests: "terminal",
  fix: "run-code",
  ship: "approved",
}

export const DEFAULT_SCENARIO: Scenario = {
  failStep: "tests",
  failureMode: "retry",
}

export const WORK_MS = 1800
export const DONE_MS = 500
export const FAIL_MS = 900

export const VERIFIED_SLUGS = [
  "plan",
  "reasoning",
  "web-search",
  "deep-research",
  "file",
  "code",
  "terminal",
  "run-code",
  "agent",
  "subagent",
  "approved",
  "tool",
  "memory",
  "browse",
] as const

export function installCommand(slug: string): string {
  return `npx shadcn@latest add https://icons.pixilui.com/r/${slug}.json`
}

function phaseLog(step: StepId, state: IconState, attempt: number): string {
  const label = STEP_LABELS[step]
  switch (state) {
    case "waiting":
      return `${label} → waiting`
    case "working":
      return attempt > 1 ? `${label} → working (attempt ${attempt})` : `${label} → working`
    case "failed":
      return `${label} → failed (attempt ${attempt})`
    case "done":
      return attempt > 1 ? `${label} → done (attempt ${attempt})` : `${label} → done`
    default: {
      const exhaustive: never = state
      return exhaustive
    }
  }
}

function pushPhase(
  phases: Phase[],
  step: StepId,
  state: IconState,
  attempt: number,
  durationMs: number,
): void {
  phases.push({
    step,
    state,
    attempt,
    durationMs,
    log: phaseLog(step, state, attempt),
  })
}

function appendNormalStep(phases: Phase[], step: StepId): void {
  pushPhase(phases, step, "working", 1, WORK_MS)
  pushPhase(phases, step, "done", 1, DONE_MS)
}

export function buildTimeline(scenario: Scenario): Phase[] {
  const phases: Phase[] = []
  let recoveredFix = false

  for (const step of STEP_IDS) {
    if (step === "fix" && recoveredFix) {
      continue
    }

    if (scenario.failStep === step) {
      pushPhase(phases, step, "working", 1, WORK_MS)
      pushPhase(phases, step, "failed", 1, FAIL_MS)
      if (scenario.failureMode === "terminal") {
        return phases
      }
      if (step !== "fix") {
        pushPhase(phases, "fix", "working", 1, WORK_MS)
        pushPhase(phases, "fix", "done", 1, DONE_MS)
        recoveredFix = true
      }
      pushPhase(phases, step, "working", 2, WORK_MS)
      pushPhase(phases, step, "done", 2, DONE_MS)
      continue
    }

    appendNormalStep(phases, step)
  }

  return phases
}

export function totalDuration(timeline: Phase[]): number {
  return timeline.reduce((sum, phase) => sum + phase.durationMs, 0)
}

export function phaseStartMs(timeline: Phase[], index: number): number {
  let start = 0
  const last = Math.min(index, timeline.length)
  for (let i = 0; i < last; i += 1) {
    start += timeline[i]?.durationMs ?? 0
  }
  return start
}

export function phaseBoundaries(timeline: Phase[]): number[] {
  const bounds = [0]
  let elapsed = 0
  for (const phase of timeline) {
    elapsed += phase.durationMs
    bounds.push(elapsed)
  }
  return bounds
}

function emptySteps(): Record<StepId, StepView> {
  return {
    plan: { state: "waiting", attempt: 1, log: "Waiting to start" },
    research: { state: "waiting", attempt: 1, log: "Waiting to start" },
    edit: { state: "waiting", attempt: 1, log: "Waiting to start" },
    tests: { state: "waiting", attempt: 1, log: "Waiting to start" },
    fix: { state: "waiting", attempt: 1, log: "Waiting to start" },
    ship: { state: "waiting", attempt: 1, log: "Waiting to start" },
  }
}

export function idleSnapshot(): Snapshot {
  return {
    phaseIndex: -1,
    elapsedMs: 0,
    steps: emptySteps(),
    runState: "waiting",
    finished: false,
    currentPhase: null,
  }
}

function clampElapsed(timeline: Phase[], elapsedMs: number): number {
  if (elapsedMs < 0) {
    return 0
  }
  const total = totalDuration(timeline)
  if (elapsedMs > total) {
    return total
  }
  return elapsedMs
}

export function phaseIndexAt(timeline: Phase[], elapsedMs: number): number {
  if (timeline.length === 0) {
    return -1
  }
  const elapsed = clampElapsed(timeline, elapsedMs)
  if (elapsed >= totalDuration(timeline)) {
    return timeline.length - 1
  }
  let start = 0
  for (let i = 0; i < timeline.length; i += 1) {
    const duration = timeline[i]?.durationMs ?? 0
    if (elapsed < start + duration) {
      return i
    }
    start += duration
  }
  return timeline.length - 1
}

export function stateAt(timeline: Phase[], elapsedMs: number): Snapshot {
  if (timeline.length === 0) {
    return idleSnapshot()
  }

  const elapsed = clampElapsed(timeline, elapsedMs)
  const finished = elapsed >= totalDuration(timeline)
  const phaseIndex = phaseIndexAt(timeline, elapsed)
  const steps = emptySteps()
  const lastIndex = finished ? timeline.length - 1 : phaseIndex

  for (let i = 0; i <= lastIndex; i += 1) {
    const phase = timeline[i]
    if (!phase) {
      continue
    }
    steps[phase.step] = {
      state: phase.state,
      attempt: phase.attempt,
      log: phase.log,
    }
  }

  const currentPhase = timeline[phaseIndex] ?? null
  return {
    phaseIndex,
    elapsedMs: elapsed,
    steps,
    runState: runState(timeline, elapsed),
    finished,
    currentPhase,
  }
}

export function runState(timeline: Phase[], elapsedMs: number): IconState {
  if (timeline.length === 0) {
    return "waiting"
  }
  const elapsed = clampElapsed(timeline, elapsedMs)
  if (elapsed >= totalDuration(timeline)) {
    const last = timeline[timeline.length - 1]
    return last?.state === "failed" ? "failed" : "done"
  }
  return "working"
}

export function applyOverrides(
  states: Record<StepId, IconState>,
  overrides: Partial<Record<StepId, StepOverride>>,
): Record<StepId, IconState> {
  const next = { ...states }
  for (const step of STEP_IDS) {
    const override = overrides[step]
    if (override && override !== "auto") {
      next[step] = override
    }
  }
  return next
}

export function stepStates(snapshot: Snapshot): Record<StepId, IconState> {
  return {
    plan: snapshot.steps.plan.state,
    research: snapshot.steps.research.state,
    edit: snapshot.steps.edit.state,
    tests: snapshot.steps.tests.state,
    fix: snapshot.steps.fix.state,
    ship: snapshot.steps.ship.state,
  }
}

export function stepForward(timeline: Phase[], elapsedMs: number): number {
  const elapsed = clampElapsed(timeline, elapsedMs)
  const bounds = phaseBoundaries(timeline)
  for (const bound of bounds) {
    if (bound > elapsed) {
      return bound
    }
  }
  return totalDuration(timeline)
}

export function stepBack(timeline: Phase[], elapsedMs: number): number {
  const elapsed = clampElapsed(timeline, elapsedMs)
  if (timeline.length === 0 || elapsed <= 0) {
    return 0
  }
  if (elapsed >= totalDuration(timeline)) {
    return phaseStartMs(timeline, timeline.length - 1)
  }
  const index = phaseIndexAt(timeline, elapsed)
  return phaseStartMs(timeline, Math.max(0, index - 1))
}

export function jumpToStep(timeline: Phase[], step: StepId): number {
  const index = timeline.findIndex((phase) => phase.step === step)
  if (index === -1) {
    return totalDuration(timeline)
  }
  return phaseStartMs(timeline, index)
}

export function advanceElapsed(
  elapsedMs: number,
  realDeltaMs: number,
  speed: Speed,
  timeline: Phase[],
): number {
  return clampElapsed(timeline, elapsedMs + realDeltaMs * speed)
}

export function scaledRealTimeToEnd(timeline: Phase[], speed: Speed): number {
  return totalDuration(timeline) / speed
}

export const STATE_LABELS: Record<IconState, string> = {
  waiting: "Waiting",
  working: "Working",
  failed: "Failed",
  done: "Done",
}
