import { describe, expect, test } from "bun:test"
import { silencePcm16, synthPcm16 } from "../audio/synth.ts"
import { rmsPcm16 } from "../metrics/energy-gate.ts"
import { INPUT_SAMPLE_RATE, UPLINK_FRAME_SAMPLES, type ServerEvent } from "../protocol/types.ts"
import { MockTransport } from "./mock.ts"
import { SCRIPT_LENGTH_MS, isSimulatedUserSpeaking } from "./mock-script.ts"

function frameAt(audioMs: number, phase: { samples: number }): ArrayBuffer {
  if (!isSimulatedUserSpeaking(audioMs)) return silencePcm16(UPLINK_FRAME_SAMPLES)
  return synthPcm16({
    sampleRate: INPUT_SAMPLE_RATE,
    samples: UPLINK_FRAME_SAMPLES,
    frequencyHz: 132,
    amplitude: 0.45,
    phase,
  })
}

describe("mock transport", () => {
  test("the scripted conversation yields twice and flushes the reply", async () => {
    const transport = new MockTransport("script")
    const events: ServerEvent[] = []
    let audioAfterYield = 0
    let ignoring = false
    let audioChunks = 0
    transport.onEvent((event) => {
      events.push(event)
      if (event.type === "yield") ignoring = true
      if (event.type === "reply.started") ignoring = false
    })
    transport.onAudio(() => {
      audioChunks += 1
      if (ignoring) audioAfterYield += 1
    })
    await transport.connect()
    const phase = { samples: 0 }
    const frames = Math.ceil(SCRIPT_LENGTH_MS / 20)
    for (let i = 0; i < frames; i += 1) {
      const pcm = frameAt(i * 20, phase)
      if (isSimulatedUserSpeaking(i * 20)) {
        expect(rmsPcm16(new Int16Array(pcm))).toBeGreaterThan(0.02)
      }
      transport.sendAudio(pcm)
    }
    const yields = events.filter((event) => event.type === "yield")
    const starts = events.filter((event) => event.type === "reply.started")
    const dones = events.filter((event) => event.type === "reply.done")
    expect(yields).toHaveLength(2)
    expect(starts.length).toBeGreaterThanOrEqual(3)
    expect(dones.filter((event) => event.type === "reply.done" && event.reason === "yield")).toHaveLength(2)
    expect(audioChunks).toBeGreaterThan(10)
    expect(audioAfterYield).toBe(0)
    const ready = events.find((event) => event.type === "session.ready")
    expect(ready).toMatchObject({ input_sample_rate: 16000, output_sample_rate: 48000, frame_ms: 80 })
  })
})
