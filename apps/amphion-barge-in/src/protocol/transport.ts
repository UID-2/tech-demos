import type { ServerEvent, TransportState } from "./types.ts"

export interface VoiceTransport {
  readonly kind: "mock" | "live"
  connect(): Promise<void>
  sendAudio(pcm16k: ArrayBuffer): void
  end(): Promise<void>
  onEvent(cb: (event: ServerEvent) => void): void
  onAudio(cb: (pcm48k: ArrayBuffer) => void): void
  onState(cb: (state: TransportState) => void): void
}
