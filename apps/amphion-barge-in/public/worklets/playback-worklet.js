class PlaybackProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.ignore = false
    this.queue = []
    this.offset = 0
    this.blocks = 0
    this.port.onmessage = (event) => {
      const data = event.data
      if (!data || typeof data !== "object") return
      if (data.type === "flush") {
        this.queue = []
        this.offset = 0
        this.ignore = true
        this.port.postMessage({ type: "level", active: false, level: 0 })
        return
      }
      if (data.type === "resume") {
        this.ignore = false
        return
      }
      if (data.type === "audio" && data.samples instanceof Float32Array) {
        if (this.ignore) return
        this.enqueue(data.samples)
      }
    }
  }

  queuedSamples() {
    let count = -this.offset
    for (const chunk of this.queue) count += chunk.length
    return Math.max(0, count)
  }

  enqueue(samples) {
    const converted = resample(samples, 48000, sampleRate)
    this.queue.push(converted)
    const cap = sampleRate * 3
    while (this.queuedSamples() > cap && this.queue.length > 1) {
      this.queue.shift()
      this.offset = 0
    }
  }

  pull(output) {
    let written = 0
    let sum = 0
    while (written < output.length && this.queue.length > 0) {
      const chunk = this.queue[0]
      const sample = chunk[this.offset] || 0
      output[written] = sample
      sum += sample * sample
      written += 1
      this.offset += 1
      if (this.offset >= chunk.length) {
        this.queue.shift()
        this.offset = 0
      }
    }
    for (let i = written; i < output.length; i += 1) output[i] = 0
    const level = written > 0 ? Math.sqrt(sum / written) : 0
    return { audible: written > 0 && level > 0.004, level }
  }

  process(_inputs, outputs) {
    const channels = outputs[0]
    const channel = channels && channels[0]
    if (!channel) return true
    const result = this.pull(channel)
    for (let c = 1; c < channels.length; c += 1) channels[c].set(channel)
    this.blocks += 1
    if (this.blocks >= 8) {
      this.blocks = 0
      const active = result.audible || this.queuedSamples() > 0
      this.port.postMessage({ type: "level", active, level: result.level })
    }
    return true
  }
}

function resample(input, fromRate, toRate) {
  if (fromRate === toRate || input.length === 0) return input
  const outLen = Math.max(1, Math.round((input.length * toRate) / fromRate))
  const out = new Float32Array(outLen)
  const step = fromRate / toRate
  const last = input.length - 1
  for (let i = 0; i < outLen; i += 1) {
    const pos = Math.min(last, i * step)
    const idx = Math.floor(pos)
    const frac = pos - idx
    const a = input[idx] || 0
    const b = input[Math.min(idx + 1, last)] || a
    out[i] = a + (b - a) * frac
  }
  return out
}

registerProcessor("amphion-playback", PlaybackProcessor)
