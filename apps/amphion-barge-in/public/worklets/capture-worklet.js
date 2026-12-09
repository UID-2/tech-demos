class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.step = sampleRate / 16000
    this.pos = 0
    this.prev = 0
    this.pending = new Float32Array(320)
    this.pendingLen = 0
  }

  process(inputs, outputs) {
    const output = outputs[0] && outputs[0][0]
    const channel = inputs[0] && inputs[0][0]
    const quantumLen =
      (channel && channel.length) || (output && output.length) || 128
    const quantum = channel && channel.length ? channel : new Float32Array(quantumLen)

    while (this.pos < quantum.length) {
      const idx = Math.floor(this.pos)
      const frac = this.pos - idx
      const a = idx >= 0 && idx < quantum.length ? quantum[idx] : this.prev
      const bIndex = idx + 1
      const b = bIndex >= 0 && bIndex < quantum.length ? quantum[bIndex] : a
      const sample = a + (b - a) * frac
      this.pending[this.pendingLen] = sample
      this.pendingLen += 1
      if (this.pendingLen === 320) {
        const pcm = new Int16Array(320)
        for (let n = 0; n < 320; n += 1) {
          const clamped = Math.max(-1, Math.min(1, this.pending[n]))
          pcm[n] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767)
        }
        this.port.postMessage(pcm.buffer, [pcm.buffer])
        this.pendingLen = 0
      }
      this.pos += this.step
    }

    this.prev = quantum[quantum.length - 1] || 0
    this.pos -= quantum.length
    return true
  }
}

registerProcessor("amphion-capture", CaptureProcessor)
