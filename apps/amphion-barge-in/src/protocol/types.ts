export const INPUT_SAMPLE_RATE = 16000
export const OUTPUT_SAMPLE_RATE = 48000
export const UPLINK_FRAME_MS = 20
export const SERVER_FRAME_MS = 80
export const UPLINK_FRAME_SAMPLES = (INPUT_SAMPLE_RATE * UPLINK_FRAME_MS) / 1000
export const SERVER_FRAME_SAMPLES = (INPUT_SAMPLE_RATE * SERVER_FRAME_MS) / 1000
export const DOWNLINK_FRAME_SAMPLES = (OUTPUT_SAMPLE_RATE * SERVER_FRAME_MS) / 1000

export type ReplyDoneReason = "eos" | "yield" | "next_reply" | "session_end"

export type ServerEvent =
  | {
      type: "session.ready"
      input_sample_rate: number
      output_sample_rate: number
      frame_ms: number
    }
  | { type: "queue"; position: number }
  | { type: "reply.started"; frame: number }
  | { type: "reply.text"; frame: number; delta: string }
  | {
      type: "reply.done"
      frame: number
      reason: ReplyDoneReason
      text: string
    }
  | { type: "yield"; frame: number; prob: number }
  | {
      type: "stats"
      frame: number
      backlog_frames?: number
      input_lag_ms?: number
      frame_ms_p50?: number
      frame_ms_max?: number
    }
  | { type: "error"; message: string; code?: string }
  | { type: "user.text"; delta: string; final: boolean }

export type TransportState =
  | { status: "connecting" }
  | { status: "ready" }
  | { status: "queued"; position: number }
  | { status: "closed" }
  | { status: "error"; message: string }

const REPLY_REASONS: readonly ReplyDoneReason[] = [
  "eos",
  "yield",
  "next_reply",
  "session_end",
]

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function numberField(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function stringField(value: unknown): string | null {
  return typeof value === "string" ? value : null
}

function isReplyReason(value: string): value is ReplyDoneReason {
  return REPLY_REASONS.some((reason) => reason === value)
}

export function parseServerEvent(data: unknown): ServerEvent | null {
  if (!isRecord(data)) return null
  const type = data.type
  switch (type) {
    case "session.ready": {
      const input = numberField(data.input_sample_rate)
      const output = numberField(data.output_sample_rate)
      const frame = numberField(data.frame_ms)
      if (input == null || output == null || frame == null) return null
      return {
        type: "session.ready",
        input_sample_rate: input,
        output_sample_rate: output,
        frame_ms: frame,
      }
    }
    case "queue": {
      const position = numberField(data.position)
      if (position == null) return null
      return { type: "queue", position }
    }
    case "reply.started": {
      const frame = numberField(data.frame)
      if (frame == null) return null
      return { type: "reply.started", frame }
    }
    case "reply.text": {
      const frame = numberField(data.frame)
      const delta = stringField(data.delta)
      if (frame == null || delta == null) return null
      return { type: "reply.text", frame, delta }
    }
    case "reply.done": {
      const frame = numberField(data.frame)
      const reason = stringField(data.reason)
      const text = stringField(data.text) ?? ""
      if (frame == null || reason == null || !isReplyReason(reason)) return null
      return { type: "reply.done", frame, reason, text }
    }
    case "yield": {
      const frame = numberField(data.frame)
      const prob = numberField(data.prob)
      if (frame == null || prob == null) return null
      return { type: "yield", frame, prob }
    }
    case "stats": {
      const frame = numberField(data.frame)
      if (frame == null) return null
      const backlog = numberField(data.backlog_frames)
      const lag = numberField(data.input_lag_ms)
      const p50 = numberField(data.frame_ms_p50)
      const max = numberField(data.frame_ms_max)
      return {
        type: "stats",
        frame,
        ...(backlog != null ? { backlog_frames: backlog } : {}),
        ...(lag != null ? { input_lag_ms: lag } : {}),
        ...(p50 != null ? { frame_ms_p50: p50 } : {}),
        ...(max != null ? { frame_ms_max: max } : {}),
      }
    }
    case "error": {
      const message = stringField(data.message) ?? "The server reported an error."
      const code = stringField(data.code)
      return code == null ? { type: "error", message } : { type: "error", message, code }
    }
    case "user.text": {
      const delta = stringField(data.delta) ?? ""
      const final = data.final === true
      return { type: "user.text", delta, final }
    }
    default:
      return null
  }
}
