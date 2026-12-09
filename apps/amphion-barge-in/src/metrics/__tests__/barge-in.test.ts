import { describe, expect, test } from "bun:test"
import { BargeInTracker, stopLatencyMs, yieldLatencyMs } from "../barge-in.ts"

describe("barge-in latency", () => {
  test("latencies stay empty until yield and playout stop arrive", () => {
    const tracker = new BargeInTracker()
    tracker.setAgentAudible(true, 3600)
    tracker.onUserOnset(6800)
    const [open] = tracker.records()
    expect(open).toBeDefined()
    if (!open) return
    expect(yieldLatencyMs(open)).toBeNull()
    expect(stopLatencyMs(open)).toBeNull()
  })

  test("scripted barge-ins use known onset, yield, and stop timestamps", () => {
    const tracker = new BargeInTracker()

    tracker.setAgentAudible(true, 3600)
    tracker.onUserOnset(6800)
    tracker.onYield(7040)
    tracker.setAgentAudible(false, 7088)

    tracker.onUserOnset(9000)

    tracker.setAgentAudible(true, 9600)
    tracker.onUserOnset(13600)
    tracker.onYield(13840)
    tracker.setAgentAudible(false, 13890)

    const records = tracker.records()
    expect(records).toHaveLength(2)
    const first = records[0]
    const second = records[1]
    expect(first).toBeDefined()
    expect(second).toBeDefined()
    if (!first || !second) return
    expect(yieldLatencyMs(first)).toBe(240)
    expect(stopLatencyMs(first)).toBe(288)
    expect(yieldLatencyMs(second)).toBe(240)
    expect(stopLatencyMs(second)).toBe(290)
  })

  test("user speech while the agent is silent is not a barge-in", () => {
    const tracker = new BargeInTracker()
    tracker.setAgentAudible(false, 0)
    expect(tracker.onUserOnset(500)).toBeNull()
    expect(tracker.records()).toEqual([])
  })

  test("stop time is recorded only after the yield flush", () => {
    const tracker = new BargeInTracker()
    tracker.setAgentAudible(true, 1000)
    tracker.onUserOnset(1500)
    tracker.setAgentAudible(false, 1600)
    const [early] = tracker.records()
    expect(early?.tAgentStopped).toBeNull()
    tracker.onYield(2100)
    expect(tracker.records()[0]?.tAgentStopped).toBe(2100)
    expect(stopLatencyMs(tracker.records()[0]!)).toBe(600)
  })
})