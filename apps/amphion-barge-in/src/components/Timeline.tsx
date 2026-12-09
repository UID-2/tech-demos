import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useRef, type RefObject } from "react"
import type { BargeInTracker } from "../metrics/barge-in.ts"
import { formatLatency, formatOffset } from "../metrics/format.ts"
import { bargeMarkers, type TimelineBuilder } from "../metrics/timeline.ts"
import type { CallClock } from "../session/use-call-session.ts"

interface TimelineProps {
  timelineRef: RefObject<TimelineBuilder | null>
  bargeRef: RefObject<BargeInTracker | null>
  clockRef: RefObject<CallClock>
  simulated: boolean
}

function readColor(host: HTMLElement, variable: string, fallback: string): string {
  const probe = document.createElement("span")
  probe.style.color = `var(${variable})`
  host.appendChild(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  if (!color || color === "rgba(0, 0, 0, 0)") return fallback
  return color
}

function paint(
  canvas: HTMLCanvasElement,
  timeline: TimelineBuilder,
  barge: BargeInTracker,
  clock: CallClock,
  simulated: boolean,
) {
  const dpr = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width < 2 || height < 2) return
  const pixelWidth = Math.floor(width * dpr)
  const pixelHeight = Math.floor(height * dpr)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const foreground = readColor(canvas, "--foreground", "#171717")
  const muted = readColor(canvas, "--muted-foreground", "#737373")
  const marker = readColor(canvas, "--destructive", "#b91c1c")
  const track = readColor(canvas, "--muted", "#f5f5f5")

  ctx.fillStyle = foreground
  ctx.font = "12px 'JetBrains Mono Variable', ui-monospace, monospace"
  if (clock.startMs === 0) {
    ctx.fillStyle = muted
    ctx.fillText("Start a call to see who spoke when.", 12, height / 2)
    return
  }

  const now = clock.frozenMs ?? performance.now()
  const elapsed = Math.max(0, now - clock.startMs)
  const span = Math.min(30_000, Math.max(8_000, elapsed))
  const windowEnd = clock.startMs + Math.max(elapsed, span)
  const windowStart = windowEnd - span
  const left = 48
  const right = width - 12
  const plotWidth = Math.max(1, right - left)
  const xOf = (timeMs: number) => left + ((timeMs - windowStart) / span) * plotWidth
  const laneH = 46
  const youY = 18
  const agentY = youY + laneH + 12

  ctx.fillStyle = muted
  ctx.fillText("You", 8, youY + 18)
  ctx.fillText("Agent", 8, agentY + 18)

  ctx.fillStyle = track
  ctx.fillRect(left, youY, plotWidth, laneH)
  ctx.fillRect(left, agentY, plotWidth, laneH)

  const drawSegment = (startMs: number, endMs: number | null, y: number, color: string) => {
    const start = Math.max(startMs, windowStart)
    const end = Math.min(endMs ?? now, windowEnd)
    if (end <= start) return
    const x = xOf(start)
    const w = Math.max(2, xOf(end) - x)
    ctx.fillStyle = color
    ctx.fillRect(x, y + 8, w, laneH - 16)
  }

  for (const segment of timeline.userSegmentsSnapshot()) {
    drawSegment(segment.startMs, segment.endMs, youY, foreground)
  }
  for (const segment of timeline.agentSegmentsSnapshot()) {
    drawSegment(segment.startMs, segment.endMs, agentY, muted)
  }

  ctx.fillStyle = foreground
  ctx.globalAlpha = 0.18
  for (const overlap of timeline.overlaps(now)) {
    const start = Math.max(overlap.startMs, windowStart)
    const end = Math.min(overlap.endMs ?? now, windowEnd)
    if (end <= start) continue
    const x = xOf(start)
    ctx.fillRect(x, youY, Math.max(2, xOf(end) - x), agentY + laneH - youY)
  }
  ctx.globalAlpha = 1

  for (const item of bargeMarkers(barge.records())) {
    if (item.onsetMs < windowStart || item.onsetMs > windowEnd) continue
    const x = xOf(item.onsetMs)
    ctx.strokeStyle = marker
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x, youY)
    ctx.lineTo(x, agentY + laneH)
    ctx.stroke()
    if (item.stoppedMs != null) {
      const stopX = xOf(item.stoppedMs)
      ctx.beginPath()
      ctx.moveTo(stopX, agentY + laneH - 10)
      ctx.lineTo(stopX, agentY + laneH)
      ctx.stroke()
    }
    const label = item.stopLatencyMs == null ? "…" : formatLatency(item.stopLatencyMs)
    ctx.fillStyle = marker
    ctx.fillText(label, Math.min(x + 4, width - 64), youY - 4)
  }

  const playhead = xOf(Math.min(now, windowEnd))
  ctx.strokeStyle = foreground
  ctx.globalAlpha = 0.45
  ctx.beginPath()
  ctx.moveTo(playhead, 8)
  ctx.lineTo(playhead, height - 18)
  ctx.stroke()
  ctx.globalAlpha = 1

  ctx.fillStyle = muted
  const firstTick = Math.ceil((windowStart - clock.startMs) / 5000) * 5000
  for (let offset = firstTick; offset <= elapsed; offset += 5000) {
    const x = xOf(clock.startMs + offset)
    ctx.fillText(formatOffset(offset), Math.min(x, width - 52), height - 4)
  }
  if (simulated) {
    const note = "simulated"
    const noteWidth = ctx.measureText(note).width
    ctx.fillText(note, width - noteWidth - 8, 12)
  }
}

export function Timeline({ timelineRef, bargeRef, clockRef, simulated }: TimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let frame = 0
    const draw = () => {
      const canvas = canvasRef.current
      const timeline = timelineRef.current
      const barge = bargeRef.current
      const clock = clockRef.current
      if (canvas && timeline && barge && clock) paint(canvas, timeline, barge, clock, simulated)
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [bargeRef, clockRef, simulated, timelineRef])

  return (
    <Card size="sm" className="min-w-0">
      <CardHeader>
        <CardTitle>Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <canvas
          ref={canvasRef}
          className="h-52 w-full"
          data-testid="timeline"
          aria-label="Two-lane timeline of you and the agent, with barge-in markers"
        />
      </CardContent>
    </Card>
  )
}
