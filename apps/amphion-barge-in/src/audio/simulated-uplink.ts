import { INPUT_SAMPLE_RATE, UPLINK_FRAME_MS, UPLINK_FRAME_SAMPLES } from "../protocol/types.ts"
import { isSimulatedUserSpeaking } from "../transport/mock-script.ts"
import { silencePcm16, synthPcm16 } from "./synth.ts"

export class SimulatedUplink {
  private timer: ReturnType<typeof setTimeout> | null = null
  private stopped = false
  private samplesSent = 0
  private nextAt = 0
  private readonly phase = { samples: 0 }

  start(onFrame: (pcm16k: ArrayBuffer) => void): void {
    this.stopped = false
    this.samplesSent = 0
    this.phase.samples = 0
    this.nextAt = performance.now()
    const loop = () => {
      if (this.stopped) return
      const startMs = (this.samplesSent / INPUT_SAMPLE_RATE) * 1000
      const speaking = isSimulatedUserSpeaking(startMs)
      const pcm = speaking
        ? synthPcm16({
            sampleRate: INPUT_SAMPLE_RATE,
            samples: UPLINK_FRAME_SAMPLES,
            frequencyHz: 132,
            amplitude: 0.45,
            phase: this.phase,
          })
        : silencePcm16(UPLINK_FRAME_SAMPLES)
      this.samplesSent += UPLINK_FRAME_SAMPLES
      onFrame(pcm)
      this.nextAt += UPLINK_FRAME_MS
      if (performance.now() - this.nextAt > 40) this.nextAt = performance.now()
      const delay = Math.max(0, this.nextAt - performance.now())
      this.timer = setTimeout(loop, delay)
    }
    loop()
  }

  stop(): void {
    this.stopped = true
    if (this.timer != null) clearTimeout(this.timer)
    this.timer = null
  }
}
