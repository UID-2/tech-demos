import { loadWorklets } from "./worklets.ts"

export class MicCapture {
  private readonly context: AudioContext
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private mute: GainNode | null = null

  constructor(context: AudioContext) {
    this.context = context
  }

  async start(onFrame: (pcm16k: ArrayBuffer) => void): Promise<void> {
    await loadWorklets(this.context)
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    })
    this.source = this.context.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(this.context, "amphion-capture")
    this.node.port.onmessage = (event: MessageEvent) => {
      if (event.data instanceof ArrayBuffer) onFrame(event.data)
    }
    this.mute = this.context.createGain()
    this.mute.gain.value = 0
    this.source.connect(this.node)
    this.node.connect(this.mute)
    this.mute.connect(this.context.destination)
  }

  stop(): void {
    this.source?.disconnect()
    this.node?.disconnect()
    this.mute?.disconnect()
    this.node?.port.close()
    for (const track of this.stream?.getTracks() ?? []) track.stop()
    this.source = null
    this.node = null
    this.mute = null
    this.stream = null
  }
}
