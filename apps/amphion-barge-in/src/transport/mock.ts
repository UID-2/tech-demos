import { synthPcm16 } from "../audio/synth.ts"
import { rmsUnit } from "../metrics/energy-gate.ts"
import type { VoiceTransport } from "../protocol/transport.ts"
import {
  DOWNLINK_FRAME_SAMPLES,
  INPUT_SAMPLE_RATE,
  OUTPUT_SAMPLE_RATE,
  SERVER_FRAME_MS,
  SERVER_FRAME_SAMPLES,
  type ServerEvent,
  type TransportState,
} from "../protocol/types.ts"
import { SCRIPT_REPLIES, type ScriptReply } from "./mock-script.ts"

const SPEECH_RMS = 0.02
const ECHO_PAUSE_FRAMES = 8
const YIELD_LOUD_FRAMES = 3

interface ActiveReply {
  text: string
  durationMs: number
  pitchHz: number
  sentMs: number
  chars: number
  phase: { samples: number }
}

export type MockSource = "script" | "microphone"

export class MockTransport implements VoiceTransport {
  readonly kind = "mock" as const
  private readonly source: MockSource
  private eventHandler: ((event: ServerEvent) => void) | null = null
  private audioHandler: ((pcm: ArrayBuffer) => void) | null = null
  private stateHandler: ((state: TransportState) => void) | null = null
  private pending = new Float32Array(0)
  private frame = 0
  private reply: ActiveReply | null = null
  private loudFrames = 0
  private nextReply = 0
  private speechFrames = 0
  private silentFrames = 0
  private echoTurns = 0
  private ended = false
  private connected = false

  constructor(source: MockSource) {
    this.source = source
  }

  onEvent(cb: (event: ServerEvent) => void): void {
    this.eventHandler = cb
  }

  onAudio(cb: (pcm: ArrayBuffer) => void): void {
    this.audioHandler = cb
  }

  onState(cb: (state: TransportState) => void): void {
    this.stateHandler = cb
  }

  connect(): Promise<void> {
    if (this.ended) return Promise.reject(new Error("This mock call has ended."))
    return new Promise((resolve) => {
      queueMicrotask(() => {
        this.connected = true
        this.emitState({ status: "ready" })
        this.emitEvent({
          type: "session.ready",
          input_sample_rate: INPUT_SAMPLE_RATE,
          output_sample_rate: OUTPUT_SAMPLE_RATE,
          frame_ms: SERVER_FRAME_MS,
        })
        resolve()
      })
    })
  }

  sendAudio(pcm16k: ArrayBuffer): void {
    if (!this.connected || this.ended || pcm16k.byteLength < 2) return
    const view = new Int16Array(pcm16k)
    const incoming = new Float32Array(view.length)
    for (let i = 0; i < view.length; i += 1) incoming[i] = (view[i] ?? 0) / 32768
    const merged = new Float32Array(this.pending.length + incoming.length)
    merged.set(this.pending)
    merged.set(incoming, this.pending.length)
    let offset = 0
    while (merged.length - offset >= SERVER_FRAME_SAMPLES) {
      const frame = merged.subarray(offset, offset + SERVER_FRAME_SAMPLES)
      this.frame += 1
      this.step(rmsUnit(frame) > SPEECH_RMS)
      offset += SERVER_FRAME_SAMPLES
    }
    this.pending = merged.slice(offset)
  }

  end(): Promise<void> {
    this.ended = true
    this.connected = false
    if (this.reply) this.finishReply("session_end")
    this.emitState({ status: "closed" })
    return Promise.resolve()
  }

  private step(loud: boolean): void {
    if (this.frame % 25 === 0) {
      this.emitEvent({
        type: "stats",
        frame: this.frame,
        backlog_frames: 0,
        input_lag_ms: 0,
        frame_ms_p50: SERVER_FRAME_MS,
        frame_ms_max: SERVER_FRAME_MS,
      })
    }
    if (this.source === "script") this.stepScript(loud)
    else this.stepEcho(loud)
  }

  private stepScript(loud: boolean): void {
    if (this.reply) {
      if (this.maybeYield(loud)) return
      this.emitPatch()
      if (this.reply && this.reply.sentMs >= this.reply.durationMs) this.finishReply("eos")
      return
    }
    const audioMs = this.frame * SERVER_FRAME_MS
    const scheduled = SCRIPT_REPLIES[this.nextReply]
    if (!scheduled || audioMs < scheduled.startMs) return
    this.nextReply += 1
    this.beginReply(scheduled)
  }

  private stepEcho(loud: boolean): void {
    if (this.reply) {
      if (this.maybeYield(loud)) {
        this.speechFrames = 1
        this.silentFrames = 0
        return
      }
      this.emitPatch()
      if (this.reply && this.reply.sentMs >= this.reply.durationMs) this.finishReply("eos")
      return
    }
    if (loud) {
      this.speechFrames += 1
      this.silentFrames = 0
      return
    }
    if (this.speechFrames === 0) return
    this.silentFrames += 1
    if (this.silentFrames < ECHO_PAUSE_FRAMES) return
    const spoken = this.speechFrames
    this.speechFrames = 0
    this.silentFrames = 0
    if (spoken < 2) return
    this.echoTurns += 1
    const text =
      this.echoTurns === 1
        ? "I heard you. This mock agent stops talking if you speak over it."
        : "Go ahead. I'm listening again."
    this.beginReply({
      startMs: 0,
      durationMs: 2800,
      pitchHz: this.echoTurns % 2 === 0 ? 196 : 220,
      text,
    })
  }

  private maybeYield(loud: boolean): boolean {
    const reply = this.reply
    if (!reply) return false
    this.loudFrames = loud ? this.loudFrames + 1 : 0
    if (this.loudFrames < YIELD_LOUD_FRAMES || reply.sentMs <= 0) return false
    this.emitEvent({ type: "yield", frame: this.frame, prob: 0.9 })
    this.finishReply("yield")
    return true
  }

  private beginReply(script: ScriptReply): void {
    this.reply = {
      text: script.text,
      durationMs: script.durationMs,
      pitchHz: script.pitchHz,
      sentMs: 0,
      chars: 0,
      phase: { samples: 0 },
    }
    this.loudFrames = 0
    this.emitEvent({ type: "reply.started", frame: this.frame })
  }

  private emitPatch(): void {
    const reply = this.reply
    if (!reply) return
    const pcm = synthPcm16({
      sampleRate: OUTPUT_SAMPLE_RATE,
      samples: DOWNLINK_FRAME_SAMPLES,
      frequencyHz: reply.pitchHz,
      amplitude: 0.32,
      phase: reply.phase,
    })
    this.audioHandler?.(pcm)
    reply.sentMs += SERVER_FRAME_MS
    const target = Math.min(
      reply.text.length,
      Math.ceil((reply.text.length * reply.sentMs) / reply.durationMs),
    )
    if (target <= reply.chars) return
    const delta = reply.text.slice(reply.chars, target)
    reply.chars = target
    this.emitEvent({ type: "reply.text", frame: this.frame, delta })
  }

  private finishReply(reason: "eos" | "yield" | "session_end"): void {
    const reply = this.reply
    if (!reply) return
    this.reply = null
    this.loudFrames = 0
    this.emitEvent({
      type: "reply.done",
      frame: this.frame,
      reason,
      text: reply.text.slice(0, reply.chars),
    })
  }

  private emitEvent(event: ServerEvent): void {
    this.eventHandler?.(event)
  }

  private emitState(state: TransportState): void {
    this.stateHandler?.(state)
  }
}
