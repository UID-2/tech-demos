import type { VoiceTransport } from "../protocol/transport.ts"
import {
  INPUT_SAMPLE_RATE,
  OUTPUT_SAMPLE_RATE,
  parseServerEvent,
  type ServerEvent,
  type TransportState,
} from "../protocol/types.ts"

const READY_TIMEOUT_MS = 20_000
const QUEUE_TIMEOUT_MS = 60_000

const CLOSE_MESSAGES: Record<number, string> = {
  1000: "The server ended the call.",
  1001: "The server went away.",
  1006: "The connection dropped before the server accepted the call.",
  1008: "The server rejected the connection.",
  1011: "The model server is unavailable.",
  1013: "The server is busy. Try again shortly.",
}

const ERROR_CODES: Record<string, string> = {
  busy: "The server is busy. Try again shortly.",
  queue_timeout: "The queue timed out before a session was ready.",
  upstream_unavailable: "The model server is unavailable.",
  user_limit: "This account is at its session limit.",
  revoked: "The credential was rejected.",
  idle_timeout: "The call ended because it was idle.",
  max_duration: "The call reached the server's maximum duration.",
}

export function buildLiveSocketUrl(rawUrl: string, credential: string): string {
  const trimmed = rawUrl.trim()
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    throw new Error("Enter a full ws:// or wss:// server URL.")
  }
  if (url.protocol !== "ws:" && url.protocol !== "wss:") {
    throw new Error("Server URL must start with ws:// or wss://.")
  }
  const token = credential.trim()
  if (token) url.searchParams.set("access_token", token)
  return url.toString()
}

export function describeClose(code: number, reason: string): string {
  const cleanReason = reason.trim()
  if (cleanReason && !cleanReason.includes("access_token")) return cleanReason
  return CLOSE_MESSAGES[code] ?? `The connection closed (code ${code}).`
}

export function describeServerError(event: { message: string; code?: string }): string {
  if (event.code && ERROR_CODES[event.code]) return ERROR_CODES[event.code]
  const message = event.message.trim()
  return message || "The server reported an error."
}

export class WebSocketTransport implements VoiceTransport {
  readonly kind = "live" as const
  private readonly serverUrl: string
  private readonly credential: string
  private socket: WebSocket | null = null
  private eventHandler: ((event: ServerEvent) => void) | null = null
  private audioHandler: ((pcm: ArrayBuffer) => void) | null = null
  private stateHandler: ((state: TransportState) => void) | null = null
  private ready = false
  private ended = false

  constructor(serverUrl: string, credential: string) {
    this.serverUrl = serverUrl
    this.credential = credential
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
    if (this.socket) return Promise.reject(new Error("This call is already open."))
    let socketUrl: string
    try {
      socketUrl = buildLiveSocketUrl(this.serverUrl, this.credential)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Enter a WebSocket URL."
      this.emitState({ status: "error", message })
      return Promise.reject(new Error(message))
    }

    return new Promise((resolve, reject) => {
      let settled = false
      const fail = (message: string) => {
        if (settled) return
        settled = true
        this.emitState({ status: "error", message })
        reject(new Error(message))
      }
      const succeed = () => {
        if (settled) return
        settled = true
        this.ready = true
        this.emitState({ status: "ready" })
        resolve()
      }

      let socket: WebSocket
      try {
        socket = new WebSocket(socketUrl)
      } catch {
        fail("Couldn't open a WebSocket to that server.")
        return
      }
      this.socket = socket
      socket.binaryType = "arraybuffer"
      this.emitState({ status: "connecting" })

      let timer = window.setTimeout(() => {
        fail("The server did not send session.ready. Check the URL, then try Mock mode.")
        socket.close()
      }, READY_TIMEOUT_MS)

      const resetTimer = (delay: number) => {
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          fail("The server did not send session.ready. Check the URL, then try Mock mode.")
          socket.close()
        }, delay)
      }

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: "session.start", mode: "qa", greeting: false }))
      }

      socket.onclose = (event) => {
        window.clearTimeout(timer)
        if (this.ended) {
          this.emitState({ status: "closed" })
          return
        }
        if (!this.ready) {
          fail(describeClose(event.code, event.reason))
          return
        }
        if (event.code !== 1000) {
          this.emitState({
            status: "error",
            message: describeClose(event.code, event.reason),
          })
          return
        }
        this.emitState({ status: "closed" })
      }

      socket.onmessage = (event) => {
        if (typeof event.data === "string") {
          let parsed: unknown
          try {
            parsed = JSON.parse(event.data)
          } catch {
            return
          }
          const serverEvent = parseServerEvent(parsed)
          if (!serverEvent) return
          if (serverEvent.type === "queue") {
            this.emitState({ status: "queued", position: serverEvent.position })
            resetTimer(QUEUE_TIMEOUT_MS)
          }
          if (serverEvent.type === "error" && !this.ready) {
            fail(describeServerError(serverEvent))
            socket.close()
            return
          }
          if (serverEvent.type === "session.ready") {
            if (
              serverEvent.input_sample_rate !== INPUT_SAMPLE_RATE ||
              serverEvent.output_sample_rate !== OUTPUT_SAMPLE_RATE
            ) {
              fail(
                `Server reported ${serverEvent.input_sample_rate} Hz in and ${serverEvent.output_sample_rate} Hz out. This demo expects ${INPUT_SAMPLE_RATE} / ${OUTPUT_SAMPLE_RATE}.`,
              )
              socket.close()
              return
            }
            window.clearTimeout(timer)
            this.eventHandler?.(serverEvent)
            succeed()
            return
          }
          this.eventHandler?.(serverEvent)
          return
        }
        if (event.data instanceof ArrayBuffer) {
          this.audioHandler?.(event.data)
        }
      }
    })
  }

  sendAudio(pcm16k: ArrayBuffer): void {
    const socket = this.socket
    if (!this.ready || !socket || socket.readyState !== WebSocket.OPEN) return
    socket.send(pcm16k)
  }

  end(): Promise<void> {
    this.ended = true
    const socket = this.socket
    if (!socket || socket.readyState === WebSocket.CLOSED) {
      this.emitState({ status: "closed" })
      return Promise.resolve()
    }
    return new Promise((resolve) => {
      const finish = () => {
        this.emitState({ status: "closed" })
        resolve()
      }
      socket.addEventListener("close", finish, { once: true })
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "session.end" }))
      }
      socket.close()
    })
  }

  private emitState(state: TransportState): void {
    this.stateHandler?.(state)
  }
}
