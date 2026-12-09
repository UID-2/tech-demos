import { describe, expect, test } from "bun:test"
import { BargeInTracker } from "../barge-in.ts"
import { TimelineBuilder, bargeMarkers, overlapSpans } from "../timeline.ts"

describe("timeline", () => {
  test("builds user and agent segments and marks the overlap", () => {
    const timeline = new TimelineBuilder()
    timeline.setSpeaking("user", true, 500)
    timeline.setSpeaking("user", false, 2800)
    timeline.setSpeaking("agent", true, 3600)
    timeline.setSpeaking("user", true, 6800)
    timeline.setSpeaking("agent", false, 7088)
    timeline.setSpeaking("user", false, 8600)

    expect(timeline.segments()).toEqual([
      { speaker: "user", startMs: 500, endMs: 2800 },
      { speaker: "user", startMs: 6800, endMs: 8600 },
      { speaker: "agent", startMs: 3600, endMs: 7088 },
    ])
    expect(timeline.overlaps(8600)).toEqual([{ startMs: 6800, endMs: 7088 }])
  })

  test("an open overlap stays open until one side stops", () => {
    const user = [{ speaker: "user" as const, startMs: 1000, endMs: null }]
    const agent = [{ speaker: "agent" as const, startMs: 800, endMs: null }]
    expect(overlapSpans(user, agent, 1500)).toEqual([{ startMs: 1000, endMs: null }])
  })

  test("places barge-in markers from measured records", () => {
    const tracker = new BargeInTracker()
    tracker.setAgentAudible(true, 3600)
    tracker.onUserOnset(6800)
    tracker.onYield(7040)
    tracker.setAgentAudible(false, 7088)
    const markers = bargeMarkers(tracker.records())
    expect(markers).toEqual([
      { id: 1, onsetMs: 6800, stoppedMs: 7088, stopLatencyMs: 288 },
    ])
  })

  test("repeated speaking updates do not split a segment", () => {
    const timeline = new TimelineBuilder()
    timeline.setSpeaking("agent", true, 100)
    timeline.setSpeaking("agent", true, 140)
    timeline.setSpeaking("agent", false, 900)
    timeline.finish(900)
    expect(timeline.agentSegmentsSnapshot()).toEqual([{ speaker: "agent", startMs: 100, endMs: 900 }])
  })
})
