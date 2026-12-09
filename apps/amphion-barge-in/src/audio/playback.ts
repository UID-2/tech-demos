import { loadWorklets } from "./worklets.ts"

export interface PlayoutReport {
  active: boolean
  level: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function pcm16ToFloat(pcm: ArrayBuffer): Float32Array {
  const view = new Int16Array(pcm)
  const out = new Float32Array(view.length)
  for (let i = 0; i < view.length; i += 1) out[i] = (view[i] ?? 0) / 32768
  return out
}

export class AgentPlayback {
  private readonly context: AudioContext
  private node: AudioWorkletNode | null = null
  private handler: ((report: PlayoutReport) => void) | null = null
  private ignoring = false
  private virtualQueued = 0
  private virtualTimer: ReturnType<typeof setInterval> | null = null
  private lastVirtual = 0
  private stopped = false

  constructor(context: AudioContext) {
    this.context = context
  }

  onPlayout(cb: (report: PlayoutReport) => void): void {
    this.handler = cb
  }

  async start(): Promise<void> {
    await loadWorklets(this.context)
    const node = new AudioWorkletNode(this.context, "amphion-playback", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [1],
    })
    node.port.onmessage = (event: MessageEvent) => {
      const data: unknown = event.data
      if (!isRecord(data) || data.type !== "level" || typeof data.active !== "boolean") return
      if (this.context.state !== "running") return
      const level = typeof data.level === "number" ? data.level : 0
      this.handler?.({ active: data.active, level })
    }
    node.connect(this.context.destination)
    this.node = node
    this.lastVirtual = performance.now()
    this.virtualTimer = setInterval(() => {
      this.tickVirtual()
    }, 30)
  }

  push(pcm48k: ArrayBuffer): void {
    if (this.ignoring || this.stopped) return
    const floats = pcm16ToFloat(pcm48k)
    this.virtualQueued += floats.length
    const node = this.node
    if (!node) return
    node.port.postMessage({ type: "audio", samples: floats }, [floats.buffer])
  }

  flush(): void {
    this.ignoring = true
    this.virtualQueued = 0
    this.node?.port.postMessage({ type: "flush" })
    if (this.context.state !== "running") this.handler?.({ active: false, level: 0 })
  }

  resume(): void {
    this.ignoring = false
    this.node?.port.postMessage({ type: "resume" })
  }

  stop(): void {
    this.stopped = true
    if (this.virtualTimer != null) clearInterval(this.virtualTimer)
    this.virtualTimer = null
    this.node?.disconnect()
    this.node?.port.close()
    this.node = null
  }

  private tickVirtual(): void {
    if (this.stopped || this.context.state === "running") return
    const now = performance.now()
    const elapsed = now - this.lastVirtual
    this.lastVirtual = now
    const consume = Math.round((elapsed / 1000) * 48000)
    this.virtualQueued = Math.max(0, this.virtualQueued - consume)
    const active = this.virtualQueued > 0
    this.handler?.({ active, level: active ? 0.2 : 0 })
  }
}
