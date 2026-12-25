import { useEffect, useMemo, useRef, useState } from "react"
import {
  DEFAULT_SCENARIO,
  advanceElapsed,
  applyOverrides,
  buildTimeline,
  idleSnapshot,
  jumpToStep,
  runState,
  stateAt,
  stepBack,
  stepForward,
  stepStates,
  totalDuration,
  type FailureMode,
  type IconState,
  type Scenario,
  type Snapshot,
  type Speed,
  type StepId,
  type StepOverride,
} from "@/lib/run-machine"

const LOG_LIMIT = 12

export interface LogEntry {
  id: number
  text: string
  step: StepId
  state: IconState
}

export function useRunPlayback() {
  const [scenario, setScenario] = useState<Scenario>(DEFAULT_SCENARIO)
  const [speed, setSpeed] = useState<Speed>(1)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [overrides, setOverrides] = useState<Partial<Record<StepId, StepOverride>>>({})
  const [log, setLog] = useState<LogEntry[]>([])
  const lastPhaseRef = useRef<number>(-1)
  const logIdRef = useRef(0)
  const elapsedRef = useRef(0)
  const speedRef = useRef<Speed>(1)

  const timeline = useMemo(() => buildTimeline(scenario), [scenario])

  useEffect(() => {
    speedRef.current = speed
  }, [speed])

  const snapshot: Snapshot = started ? stateAt(timeline, elapsedMs) : idleSnapshot()
  const displayed = applyOverrides(stepStates(snapshot), overrides)
  const headerState: IconState = started ? runState(timeline, elapsedMs) : "waiting"

  function commitElapsed(next: number) {
    elapsedRef.current = next
    setElapsedMs(next)
  }

  useEffect(() => {
    if (!playing || !started) {
      return
    }
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = now - last
      last = now
      const next = advanceElapsed(elapsedRef.current, delta, speedRef.current, timeline)
      elapsedRef.current = next
      setElapsedMs(next)
      if (next >= totalDuration(timeline)) {
        setPlaying(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [playing, started, timeline])

  useEffect(() => {
    if (!started) {
      lastPhaseRef.current = -1
      return
    }
    const phaseIndex = snapshot.phaseIndex
    const previous = lastPhaseRef.current
    if (phaseIndex === previous) {
      return
    }
    lastPhaseRef.current = phaseIndex
    if (phaseIndex < 0) {
      return
    }

    const from = phaseIndex > previous ? previous + 1 : phaseIndex
    const nextEntries: LogEntry[] = []
    for (let index = from; index <= phaseIndex; index += 1) {
      const phase = timeline[index]
      if (!phase) {
        continue
      }
      logIdRef.current += 1
      nextEntries.push({
        id: logIdRef.current,
        text: phase.log,
        step: phase.step,
        state: phase.state,
      })
    }
    if (nextEntries.length === 0) {
      return
    }
    const newestFirst = nextEntries.slice().reverse()
    setLog((current) => [...newestFirst, ...current].slice(0, LOG_LIMIT))
  }, [snapshot.phaseIndex, started, timeline])

  function resetRun(nextScenario: Scenario = scenario) {
    setScenario(nextScenario)
    commitElapsed(0)
    setStarted(false)
    setPlaying(false)
    setLog([])
    lastPhaseRef.current = -1
  }

  function play() {
    if (started && elapsedRef.current >= totalDuration(timeline)) {
      resetRun()
      setStarted(true)
      setPlaying(true)
      return
    }
    setStarted(true)
    setPlaying(true)
  }

  function pause() {
    setPlaying(false)
  }

  function togglePlay() {
    if (playing) {
      pause()
      return
    }
    play()
  }

  function goForward() {
    setPlaying(false)
    setStarted(true)
    const next = started ? stepForward(timeline, elapsedRef.current) : 0
    commitElapsed(next)
  }

  function goBack() {
    setPlaying(false)
    if (!started) {
      return
    }
    const next = stepBack(timeline, elapsedRef.current)
    commitElapsed(next)
  }

  function jump(step: StepId) {
    setPlaying(false)
    setStarted(true)
    commitElapsed(jumpToStep(timeline, step))
  }

  function changeScenario(next: Scenario) {
    resetRun(next)
  }

  function setOverride(step: StepId, value: StepOverride) {
    setOverrides((current) => ({ ...current, [step]: value }))
  }

  return {
    scenario,
    speed,
    setSpeed,
    elapsedMs,
    started,
    playing,
    timeline,
    snapshot,
    displayed,
    headerState,
    overrides,
    log,
    play,
    pause,
    togglePlay,
    goForward,
    goBack,
    resetRun,
    jump,
    changeScenario,
    setOverride,
    failureMode: scenario.failureMode as FailureMode,
  }
}
