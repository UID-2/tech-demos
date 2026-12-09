import { useEffect, useRef, useState } from "react"
import { AgentPlayback } from "../audio/playback.ts"
import { MicCapture } from "../audio/capture.ts"
import { SimulatedUplink } from "../audio/simulated-uplink.ts"
import { BargeInTracker, type BargeInRecord } from "../metrics/barge-in.ts"
import { EnergyGate, rmsPcm16 } from "../metrics/energy-gate.ts"
import { TimelineBuilder } from "../metrics/timeline.ts"
import { assertNever, type ServerEvent, type TransportState } from "../protocol/types.ts"
import type { VoiceTransport } from "../protocol/transport.ts"
import { MockTransport } from "../transport/mock.ts"
import { WebSocketTransport } from "../transport/websocket.ts"

export type CallMode = "mock" | "live"
export type InputSource = "simulated" | "microphone"
export type CallPhase = "idle" | "connecting" | "live" | "ended" | "error"

export interface CaptionLine {
  id: number
  text: string
  yielded: boolean
}

export interface SpeakingFlags {
  user: boolean
  agent: boolean
}

export interface CallClock {
  startMs: number
  frozenMs: number | null
}

interface Engines {
  generation: number
  context: AudioContext
  playback: AgentPlayback
  mic: MicCapture | null
  uplink: SimulatedUplink | null
  transport: VoiceTransport
  silenceTimer: ReturnType<typeof setTimeout> | null
}

function envServerUrl(): string {
  const value = import.meta.env.VITE_AMPHION_SERVER_URL
  return typeof value === "string" ? value.trim() : ""
}

function messageOf(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Microphone permission was denied. Use Simulated user in Mock mode, or allow the microphone and try again."
  }
  if (error instanceof Error && error.message.trim()) return error.message
  return "The call failed."
}

export function useCallSession() {
  const initialUrl = envServerUrl()
  const [mode, setMode] = useState<CallMode>(initialUrl ? "live" : "mock")
  const [serverUrl, setServerUrl] = useState(initialUrl)
  const [credential, setCredential] = useState("")
  const [inputSource, setInputSource] = useState<InputSource>("simulated")
  const [phase, setPhase] = useState<CallPhase>("idle")
  const [statusText, setStatusText] = useState("Idle")
  const [error, setError] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState<SpeakingFlags>({ user: false, agent: false })
  const [captions, setCaptions] = useState<CaptionLine[]>([])
  const [barges, setBarges] = useState<BargeInRecord[]>([])
  const [callStart, setCallStart] = useState<number | null>(null)

  const modeRef = useRef(mode)
  const serverUrlRef = useRef(serverUrl)
  const credentialRef = useRef(credential)
  const inputSourceRef = useRef(inputSource)
  const phaseRef = useRef(phase)
  const speakingRef = useRef(speaking)
  const interruptedRef = useRef(false)
  const timelineRef = useRef(new TimelineBuilder())
  const bargeRef = useRef(new BargeInTracker())
  const captionsRef = useRef<CaptionLine[]>([])
  const clockRef = useRef<CallClock>({ startMs: 0, frozenMs: null })
  const enginesRef = useRef<Engines | null>(null)
  const generationRef = useRef(0)
  const endRef = useRef<() => void>(() => undefined)

  const chooseMode = (next: CallMode) => {
    modeRef.current = next
    setMode(next)
  }
  const chooseServerUrl = (next: string) => {
    serverUrlRef.current = next
    setServerUrl(next)
  }
  const chooseCredential = (next: string) => {
    credentialRef.current = next
    setCredential(next)
  }
  const chooseInputSource = (next: InputSource) => {
    inputSourceRef.current = next
    setInputSource(next)
  }

  const publishStatus = () => {
    const current = phaseRef.current
    if (current !== "live") return
    const flags = speakingRef.current
    if ((flags.user && flags.agent) || (interruptedRef.current && flags.user)) {
      setStatusText("You interrupted")
      return
    }
    setStatusText(flags.agent ? "Agent speaking" : "Listening")
  }

  const release = (engines: Engines | null) => {
    if (!engines) return
    if (engines.silenceTimer != null) clearTimeout(engines.silenceTimer)
    engines.uplink?.stop()
    engines.mic?.stop()
    engines.playback.stop()
    void engines.transport.end()
    void engines.context.close().catch(() => undefined)
    if (enginesRef.current === engines) enginesRef.current = null
  }

  const start = () => {
    if (phaseRef.current === "live" || phaseRef.current === "connecting") return
    if (modeRef.current === "live" && serverUrlRef.current.trim() === "") {
      phaseRef.current = "error"
      setPhase("error")
      setError("Enter a ws:// or wss:// URL to start a live call.")
      setStatusText("Enter a ws:// or wss:// URL to start a live call.")
      return
    }

    generationRef.current += 1
    release(enginesRef.current)
    const generation = generationRef.current
    const timeline = timelineRef.current
    const barge = bargeRef.current
    timeline.reset()
    barge.reset()
    const startedAt = performance.now()
    clockRef.current.startMs = startedAt
    clockRef.current.frozenMs = null
    setCallStart(startedAt)
    captionsRef.current = []
    setCaptions([])
    setBarges([])
    setError(null)
    speakingRef.current = { user: false, agent: false }
    interruptedRef.current = false
    setSpeaking({ user: false, agent: false })
    phaseRef.current = "connecting"
    setPhase("connecting")
    setStatusText("Connecting")

    const transport: VoiceTransport =
      modeRef.current === "live"
        ? new WebSocketTransport(serverUrlRef.current, credentialRef.current)
        : new MockTransport(inputSourceRef.current === "simulated" ? "script" : "microphone")

    const context = new AudioContext({ sampleRate: 48000 })
    const playback = new AgentPlayback(context)
    const engines: Engines = {
      generation,
      context,
      playback,
      mic: null,
      uplink: null,
      transport,
      silenceTimer: null,
    }
    enginesRef.current = engines
    let expectFlushStop = false
    let captionSeq = 1

    const replaceCaptions = (next: CaptionLine[]) => {
      captionsRef.current = next
      setCaptions(next)
    }

    const alive = () => generationRef.current === generation

    const commitAgent = (active: boolean) => {
      if (!alive()) return
      const timeMs = performance.now()
      speakingRef.current = { ...speakingRef.current, agent: active }
      setSpeaking({ ...speakingRef.current })
      timeline.setSpeaking("agent", active, timeMs)
      barge.setAgentAudible(active, timeMs)
      setBarges(barge.records())
      publishStatus()
    }

    const applyAgent = (active: boolean) => {
      if (!alive()) return
      if (active) {
        if (engines.silenceTimer != null) {
          clearTimeout(engines.silenceTimer)
          engines.silenceTimer = null
        }
        if (!speakingRef.current.agent) commitAgent(true)
        return
      }
      if (expectFlushStop) {
        expectFlushStop = false
        commitAgent(false)
        return
      }
      if (engines.silenceTimer != null || !speakingRef.current.agent) return
      engines.silenceTimer = setTimeout(() => {
        engines.silenceTimer = null
        commitAgent(false)
      }, 100)
    }

    playback.onPlayout((report) => {
      applyAgent(report.active)
    })

    transport.onAudio((pcm) => {
      if (!alive()) return
      playback.push(pcm)
    })

    transport.onEvent((event) => {
      if (!alive()) return
      handleEvent(event)
    })

    transport.onState((state) => {
      if (!alive()) return
      handleState(state)
    })

    const handleEvent = (event: ServerEvent) => {
      switch (event.type) {
        case "session.ready":
        case "queue":
        case "stats":
        case "user.text":
          return
        case "reply.started": {
          playback.resume()
          captionSeq += 1
          replaceCaptions([...captionsRef.current, { id: captionSeq, text: "", yielded: false }])
          return
        }
        case "reply.text": {
          const prev = captionsRef.current
          const last = prev[prev.length - 1]
          if (!last || last.yielded) {
            captionSeq += 1
            replaceCaptions([...prev, { id: captionSeq, text: event.delta, yielded: false }])
            return
          }
          const next = prev.slice()
          next[next.length - 1] = { ...last, text: last.text + event.delta }
          replaceCaptions(next)
          return
        }
        case "reply.done": {
          const prev = captionsRef.current
          if (prev.length === 0) {
            replaceCaptions([{ id: event.frame, text: event.text, yielded: event.reason === "yield" }])
            return
          }
          const next = prev.slice()
          const last = next[next.length - 1]
          if (!last) return
          next[next.length - 1] = {
            ...last,
            text: event.text || last.text,
            yielded: last.yielded || event.reason === "yield",
          }
          replaceCaptions(next)
          return
        }
        case "yield": {
          expectFlushStop = true
          interruptedRef.current = true
          barge.onYield(performance.now())
          playback.flush()
          setBarges(barge.records())
          const prev = captionsRef.current
          const last = prev[prev.length - 1]
          if (last && !last.yielded) {
            const next = prev.slice()
            next[next.length - 1] = { ...last, yielded: true }
            replaceCaptions(next)
          }
          publishStatus()
          return
        }
        case "error": {
          if (phaseRef.current !== "live") return
          setError(event.message)
          setStatusText(event.message)
          return
        }
        default:
          assertNever(event)
      }
    }

    const handleState = (state: TransportState) => {
      switch (state.status) {
        case "connecting":
          setStatusText("Connecting")
          return
        case "queued":
          setStatusText(`Queued · position ${state.position}`)
          return
        case "ready":
          phaseRef.current = "live"
          setPhase("live")
          setStatusText("Listening")
          return
        case "closed":
          if (phaseRef.current === "live") {
            const timeMs = performance.now()
            timeline.finish(timeMs)
            clockRef.current.frozenMs = timeMs
            phaseRef.current = "ended"
            setPhase("ended")
            setStatusText("Ended")
            speakingRef.current = { user: false, agent: false }
            setSpeaking({ user: false, agent: false })
          }
          return
        case "error":
          if (phaseRef.current !== "live") return
          generationRef.current += 1
          timeline.finish(performance.now())
          clockRef.current.frozenMs = performance.now()
          release(engines)
          phaseRef.current = "error"
          setPhase("error")
          setError(state.message)
          setStatusText(state.message)
          speakingRef.current = { user: false, agent: false }
          setSpeaking({ user: false, agent: false })
          return
        default:
          assertNever(state)
      }
    }

    const gate = new EnergyGate()

    const onFrame = (pcm: ArrayBuffer) => {
      if (!alive()) return
      const edge = gate.push(rmsPcm16(new Int16Array(pcm)))
      transport.sendAudio(pcm)
      if (edge == null) return
      const timeMs = performance.now()
      if (edge === "onset") {
        speakingRef.current = { ...speakingRef.current, user: true }
        setSpeaking({ ...speakingRef.current })
        timeline.setSpeaking("user", true, timeMs)
        barge.onUserOnset(timeMs)
        setBarges(barge.records())
        publishStatus()
        return
      }
      speakingRef.current = { ...speakingRef.current, user: false }
      interruptedRef.current = false
      setSpeaking({ ...speakingRef.current })
      timeline.setSpeaking("user", false, timeMs)
      publishStatus()
    }

    void (async () => {
      try {
        await context.resume()
        await playback.start()
        await transport.connect()
        if (!alive()) return
        if (transport.kind === "mock" && inputSourceRef.current === "simulated") {
          const uplink = new SimulatedUplink()
          engines.uplink = uplink
          uplink.start(onFrame)
          return
        }
        const mic = new MicCapture(context)
        engines.mic = mic
        await mic.start(onFrame)
      } catch (caught) {
        if (!alive()) return
        generationRef.current += 1
        release(engines)
        const message = messageOf(caught)
        phaseRef.current = "error"
        setPhase("error")
        setError(message)
        setStatusText(message)
      }
    })()
  }

  const end = () => {
    const engines = enginesRef.current
    if (phaseRef.current !== "live" && phaseRef.current !== "connecting") {
      release(engines)
      return
    }
    generationRef.current += 1
    const timeMs = performance.now()
    timelineRef.current.finish(timeMs)
    clockRef.current.frozenMs = timeMs
    speakingRef.current = { user: false, agent: false }
    interruptedRef.current = false
    setSpeaking({ user: false, agent: false })
    phaseRef.current = "ended"
    setPhase("ended")
    setStatusText("Ended")
    release(engines)
  }

  useEffect(() => {
    endRef.current = end
  })

  useEffect(() => {
    return () => {
      endRef.current()
    }
  }, [])

  const switchToMock = () => {
    generationRef.current += 1
    release(enginesRef.current)
    modeRef.current = "mock"
    setMode("mock")
    phaseRef.current = "idle"
    setPhase("idle")
    setError(null)
    setStatusText("Idle")
    speakingRef.current = { user: false, agent: false }
    interruptedRef.current = false
    setSpeaking({ user: false, agent: false })
  }

  return {
    mode,
    setMode: chooseMode,
    serverUrl,
    setServerUrl: chooseServerUrl,
    credential,
    setCredential: chooseCredential,
    inputSource,
    setInputSource: chooseInputSource,
    phase,
    statusText,
    error,
    speaking,
    captions,
    barges,
    callStart,
    timelineRef,
    bargeRef,
    clockRef,
    simulated: mode === "mock",
    locked: phase === "live" || phase === "connecting",
    start,
    end,
    switchToMock,
  }
}

export type CallSession = ReturnType<typeof useCallSession>
