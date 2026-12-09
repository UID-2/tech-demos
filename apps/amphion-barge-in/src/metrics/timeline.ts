import { stopLatencyMs, type BargeInRecord } from "./barge-in.ts"

export type Speaker = "user" | "agent"

export interface SpeechSegment {
  speaker: Speaker
  startMs: number
  endMs: number | null
}

export interface OverlapSpan {
  startMs: number
  endMs: number | null
}

export interface BargeMarker {
  id: number
  onsetMs: number
  stoppedMs: number | null
  stopLatencyMs: number | null
}

export function overlapSpans(
  user: readonly SpeechSegment[],
  agent: readonly SpeechSegment[],
  nowMs: number,
): OverlapSpan[] {
  const spans: OverlapSpan[] = []
  for (const userSegment of user) {
    for (const agentSegment of agent) {
      const start = Math.max(userSegment.startMs, agentSegment.startMs)
      const userEnd = userSegment.endMs ?? nowMs
      const agentEnd = agentSegment.endMs ?? nowMs
      const end = Math.min(userEnd, agentEnd)
      if (end <= start) continue
      const stillOpen = userSegment.endMs == null && agentSegment.endMs == null
      spans.push({ startMs: start, endMs: stillOpen ? null : end })
    }
  }
  return spans
}

export function bargeMarkers(records: readonly BargeInRecord[]): BargeMarker[] {
  return records.map((record) => ({
    id: record.id,
    onsetMs: record.tUserOnset,
    stoppedMs: record.tAgentStopped,
    stopLatencyMs: stopLatencyMs(record),
  }))
}

export class TimelineBuilder {
  private readonly userSegments: SpeechSegment[] = []
  private readonly agentSegments: SpeechSegment[] = []

  setSpeaking(speaker: Speaker, speaking: boolean, timeMs: number): void {
    const segments = speaker === "user" ? this.userSegments : this.agentSegments
    const open = segments.length > 0 ? segments[segments.length - 1] : undefined
    const isOpen = open != null && open.endMs == null
    if (speaking) {
      if (isOpen) return
      segments.push({ speaker, startMs: timeMs, endMs: null })
      return
    }
    if (!isOpen || open == null) return
    open.endMs = timeMs
  }

  finish(timeMs: number): void {
    this.setSpeaking("user", false, timeMs)
    this.setSpeaking("agent", false, timeMs)
  }

  reset(): void {
    this.userSegments.length = 0
    this.agentSegments.length = 0
  }

  segments(): SpeechSegment[] {
    return [...this.userSegments, ...this.agentSegments]
  }

  userSegmentsSnapshot(): SpeechSegment[] {
    return this.userSegments.map((segment) => ({ ...segment }))
  }

  agentSegmentsSnapshot(): SpeechSegment[] {
    return this.agentSegments.map((segment) => ({ ...segment }))
  }

  overlaps(nowMs: number): OverlapSpan[] {
    return overlapSpans(this.userSegments, this.agentSegments, nowMs)
  }
}
