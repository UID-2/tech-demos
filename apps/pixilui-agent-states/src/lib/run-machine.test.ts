import { describe, expect, test } from "bun:test"
import {
  DEFAULT_SCENARIO,
  FAIL_MS,
  STEP_IDS,
  STEP_SLUGS,
  VERIFIED_SLUGS,
  WORK_MS,
  advanceElapsed,
  applyOverrides,
  buildTimeline,
  idleSnapshot,
  installCommand,
  jumpToStep,
  phaseBoundaries,
  phaseStartMs,
  runState,
  scaledRealTimeToEnd,
  stateAt,
  stepBack,
  stepForward,
  stepStates,
  totalDuration,
  type IconState,
  type Phase,
  type StepId,
} from "./run-machine"

function midPhase(timeline: Phase[], index: number): number {
  return phaseStartMs(timeline, index) + Math.floor((timeline[index]?.durationMs ?? 0) / 2)
}

function statesAt(timeline: Phase[], elapsedMs: number): Record<StepId, IconState> {
  return stepStates(stateAt(timeline, elapsedMs))
}

describe("run machine", () => {
  test("normal run walks every step waiting → working → done and ends done", () => {
    const timeline = buildTimeline({ failStep: null, failureMode: "retry" })
    expect(timeline).toHaveLength(STEP_IDS.length * 2)

    const idle = idleSnapshot()
    for (const step of STEP_IDS) {
      expect(idle.steps[step].state).toBe("waiting")
    }
    expect(idle.runState).toBe("waiting")

    for (const [index, step] of STEP_IDS.entries()) {
      const workingIndex = index * 2
      const doneIndex = workingIndex + 1
      const working = statesAt(timeline, midPhase(timeline, workingIndex))
      expect(working[step]).toBe("working")
      for (const later of STEP_IDS.slice(index + 1)) {
        expect(working[later]).toBe("waiting")
      }
      for (const earlier of STEP_IDS.slice(0, index)) {
        expect(working[earlier]).toBe("done")
      }

      const done = statesAt(timeline, midPhase(timeline, doneIndex))
      expect(done[step]).toBe("done")
    }

    const end = stateAt(timeline, totalDuration(timeline))
    for (const step of STEP_IDS) {
      expect(end.steps[step].state).toBe("done")
    }
    expect(end.runState).toBe("done")
    expect(end.finished).toBe(true)
    expect(runState(timeline, totalDuration(timeline))).toBe("done")
  })

  test("default scenario fails Run Tests once, retries, then ships", () => {
    const timeline = buildTimeline(DEFAULT_SCENARIO)
    const failIndex = timeline.findIndex(
      (phase) => phase.step === "tests" && phase.state === "failed",
    )
    expect(failIndex).toBeGreaterThan(-1)
    expect(timeline[failIndex]?.attempt).toBe(1)
    expect(statesAt(timeline, midPhase(timeline, failIndex)).tests).toBe("failed")
    expect(stateAt(timeline, midPhase(timeline, failIndex)).steps.tests.log).toBe(
      "Run Tests → failed (attempt 1)",
    )

    const retryFix = timeline.findIndex(
      (phase, index) => index > failIndex && phase.step === "fix" && phase.state === "working",
    )
    expect(retryFix).toBeGreaterThan(failIndex)
    const duringFix = statesAt(timeline, midPhase(timeline, retryFix))
    expect(duringFix.tests).toBe("failed")
    expect(duringFix.fix).toBe("working")
    expect(duringFix.ship).toBe("waiting")
    expect(runState(timeline, midPhase(timeline, retryFix))).toBe("working")

    const secondAttempt = timeline.findIndex(
      (phase) => phase.step === "tests" && phase.state === "working" && phase.attempt === 2,
    )
    expect(secondAttempt).toBeGreaterThan(retryFix)
    const retrying = statesAt(timeline, midPhase(timeline, secondAttempt))
    expect(retrying.tests).toBe("working")
    expect(retrying.fix).toBe("done")

    const testsDone = timeline.findIndex(
      (phase) => phase.step === "tests" && phase.state === "done" && phase.attempt === 2,
    )
    expect(statesAt(timeline, midPhase(timeline, testsDone)).tests).toBe("done")

    const end = stateAt(timeline, totalDuration(timeline))
    expect(end.steps.tests.state).toBe("done")
    expect(end.steps.fix.state).toBe("done")
    expect(end.steps.ship.state).toBe("done")
    expect(end.runState).toBe("done")
  })

  test("terminal failure leaves later steps waiting and the run failed", () => {
    const timeline = buildTimeline({ failStep: "edit", failureMode: "terminal" })
    const last = timeline[timeline.length - 1]
    expect(last?.step).toBe("edit")
    expect(last?.state).toBe("failed")

    const end = stateAt(timeline, totalDuration(timeline))
    expect(end.steps.plan.state).toBe("done")
    expect(end.steps.research.state).toBe("done")
    expect(end.steps.edit.state).toBe("failed")
    expect(end.steps.tests.state).toBe("waiting")
    expect(end.steps.fix.state).toBe("waiting")
    expect(end.steps.ship.state).toBe("waiting")
    expect(end.runState).toBe("failed")
  })

  test("failure at the first step, last step, and Fix & Retry itself", () => {
    const firstRetry = buildTimeline({ failStep: "plan", failureMode: "retry" })
    const planFail = firstRetry.findIndex(
      (phase) => phase.step === "plan" && phase.state === "failed",
    )
    expect(statesAt(firstRetry, midPhase(firstRetry, planFail)).plan).toBe("failed")
    expect(firstRetry.some((phase) => phase.step === "fix" && phase.state === "working")).toBe(
      true,
    )
    expect(stateAt(firstRetry, totalDuration(firstRetry)).steps.plan.state).toBe("done")
    expect(stateAt(firstRetry, totalDuration(firstRetry)).runState).toBe("done")

    const firstTerminal = buildTimeline({ failStep: "plan", failureMode: "terminal" })
    const firstEnd = stateAt(firstTerminal, totalDuration(firstTerminal))
    expect(firstEnd.steps.plan.state).toBe("failed")
    expect(firstEnd.steps.research.state).toBe("waiting")
    expect(firstEnd.runState).toBe("failed")

    const lastRetry = buildTimeline({ failStep: "ship", failureMode: "retry" })
    const shipFail = lastRetry.findIndex(
      (phase) => phase.step === "ship" && phase.state === "failed",
    )
    expect(statesAt(lastRetry, midPhase(lastRetry, shipFail)).ship).toBe("failed")
    expect(statesAt(lastRetry, midPhase(lastRetry, shipFail)).fix).toBe("done")
    const lastEnd = stateAt(lastRetry, totalDuration(lastRetry))
    expect(lastEnd.steps.ship.state).toBe("done")
    expect(lastEnd.steps.ship.attempt).toBe(2)
    expect(lastEnd.runState).toBe("done")

    const lastTerminal = buildTimeline({ failStep: "ship", failureMode: "terminal" })
    const lastTerminalEnd = stateAt(lastTerminal, totalDuration(lastTerminal))
    expect(lastTerminalEnd.steps.fix.state).toBe("done")
    expect(lastTerminalEnd.steps.ship.state).toBe("failed")
    expect(lastTerminalEnd.runState).toBe("failed")

    const fixRetry = buildTimeline({ failStep: "fix", failureMode: "retry" })
    const fixFail = fixRetry.findIndex(
      (phase) => phase.step === "fix" && phase.state === "failed",
    )
    expect(statesAt(fixRetry, midPhase(fixRetry, fixFail)).fix).toBe("failed")
    const fixSecond = fixRetry.findIndex(
      (phase) => phase.step === "fix" && phase.state === "working" && phase.attempt === 2,
    )
    expect(fixSecond).toBeGreaterThan(fixFail)
    expect(statesAt(fixRetry, midPhase(fixRetry, fixSecond)).fix).toBe("working")
    expect(stateAt(fixRetry, totalDuration(fixRetry)).steps.fix.state).toBe("done")
    expect(stateAt(fixRetry, totalDuration(fixRetry)).steps.ship.state).toBe("done")

    const fixTerminal = buildTimeline({ failStep: "fix", failureMode: "terminal" })
    const fixTerminalEnd = stateAt(fixTerminal, totalDuration(fixTerminal))
    expect(fixTerminalEnd.steps.tests.state).toBe("done")
    expect(fixTerminalEnd.steps.fix.state).toBe("failed")
    expect(fixTerminalEnd.steps.ship.state).toBe("waiting")
    expect(fixTerminalEnd.runState).toBe("failed")
  })

  test("speed scales elapsed time so 2× reaches the end in half the time", () => {
    const timeline = buildTimeline({ failStep: null, failureMode: "retry" })
    const total = totalDuration(timeline)
    expect(scaledRealTimeToEnd(timeline, 1)).toBe(total)
    expect(scaledRealTimeToEnd(timeline, 2)).toBe(total / 2)
    expect(scaledRealTimeToEnd(timeline, 0.5)).toBe(total * 2)

    const afterHalfAt2x = advanceElapsed(0, total / 2, 2, timeline)
    expect(afterHalfAt2x).toBe(total)
    expect(stateAt(timeline, afterHalfAt2x).finished).toBe(true)

    const afterHalfAt1x = advanceElapsed(0, total / 2, 1, timeline)
    expect(afterHalfAt1x).toBe(total / 2)
    expect(stateAt(timeline, afterHalfAt1x).finished).toBe(false)
  })

  test("step forward and back land on phase boundaries and clamp", () => {
    const timeline = buildTimeline({ failStep: null, failureMode: "retry" })
    const bounds = phaseBoundaries(timeline)
    expect(stepBack(timeline, 0)).toBe(0)
    expect(stepForward(timeline, 0)).toBe(WORK_MS)
    expect(stepForward(timeline, WORK_MS)).toBe(WORK_MS + 500)

    let elapsed = 0
    for (let i = 1; i < bounds.length; i += 1) {
      elapsed = stepForward(timeline, elapsed)
      expect(elapsed).toBe(bounds[i])
    }
    expect(stepForward(timeline, elapsed)).toBe(totalDuration(timeline))

    for (let i = bounds.length - 2; i >= 0; i -= 1) {
      elapsed = stepBack(timeline, elapsed)
      expect(elapsed).toBe(bounds[i])
    }
    expect(stepBack(timeline, 0)).toBe(0)

    const mid = WORK_MS + 100
    expect(stepBack(timeline, mid)).toBe(0)
    expect(stepForward(timeline, mid)).toBe(WORK_MS + 500)
    expect(stepBack(timeline, totalDuration(timeline))).toBe(
      phaseStartMs(timeline, timeline.length - 1),
    )
    expect(FAIL_MS).toBe(900)
  })

  test("jump to step lands on that step's first phase", () => {
    const timeline = buildTimeline(DEFAULT_SCENARIO)
    for (const step of STEP_IDS) {
      const start = jumpToStep(timeline, step)
      const snapshot = stateAt(timeline, start === 0 ? 1 : start)
      const first = timeline.find((phase) => phase.step === step)
      expect(start).toBe(phaseStartMs(timeline, timeline.indexOf(first!)))
      if (start < totalDuration(timeline)) {
        expect(snapshot.currentPhase?.step).toBe(step)
      }
    }

    const terminal = buildTimeline({ failStep: "research", failureMode: "terminal" })
    expect(jumpToStep(terminal, "ship")).toBe(totalDuration(terminal))
    expect(stateAt(terminal, jumpToStep(terminal, "ship")).steps.research.state).toBe("failed")
    expect(stateAt(terminal, jumpToStep(terminal, "ship")).steps.ship.state).toBe("waiting")
  })

  test("overrides replace only the chosen step and Auto restores the run state", () => {
    const timeline = buildTimeline({ failStep: null, failureMode: "retry" })
    const snapshot = stateAt(timeline, midPhase(timeline, 0))
    const base = stepStates(snapshot)
    expect(base.plan).toBe("working")

    const overridden = applyOverrides(base, { plan: "failed", research: "done" })
    expect(overridden.plan).toBe("failed")
    expect(overridden.research).toBe("done")
    expect(overridden.edit).toBe(base.edit)
    expect(overridden.tests).toBe(base.tests)

    const restored = applyOverrides(overridden, { plan: "auto", research: "auto" })
    expect(restored.plan).toBe("failed")
    const auto = applyOverrides(base, { plan: "auto", research: "auto" })
    expect(auto).toEqual(base)
  })

  test("every step maps to a verified slug and the install command builder is exact", () => {
    for (const step of STEP_IDS) {
      expect(VERIFIED_SLUGS).toContain(STEP_SLUGS[step])
    }
    expect(installCommand("terminal")).toBe(
      "npx shadcn@latest add https://icons.pixilui.com/r/terminal.json",
    )
    expect(installCommand("web-search")).toBe(
      "npx shadcn@latest add https://icons.pixilui.com/r/web-search.json",
    )
    for (const slug of VERIFIED_SLUGS) {
      expect(installCommand(slug)).toBe(
        `npx shadcn@latest add https://icons.pixilui.com/r/${slug}.json`,
      )
    }
  })
})
