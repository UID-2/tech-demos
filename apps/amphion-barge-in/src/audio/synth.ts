function clampInt16(value: number): number {
  if (value > 32767) return 32767
  if (value < -32768) return -32768
  return Math.round(value)
}

export function silencePcm16(samples: number): ArrayBuffer {
  return new Int16Array(samples).buffer
}

export function synthPcm16(options: {
  sampleRate: number
  samples: number
  frequencyHz: number
  amplitude: number
  phase: { samples: number }
}): ArrayBuffer {
  const out = new Int16Array(options.samples)
  for (let i = 0; i < options.samples; i += 1) {
    const t = options.phase.samples / options.sampleRate
    options.phase.samples += 1
    const fundamental = Math.sin(2 * Math.PI * options.frequencyHz * t)
    const second = Math.sin(2 * Math.PI * options.frequencyHz * 2 * t)
    const third = Math.sin(2 * Math.PI * options.frequencyHz * 3.1 * t)
    const mixed = (fundamental + 0.35 * second + 0.18 * third) / 1.53
    const syllable = 0.72 + 0.28 * Math.sin(2 * Math.PI * 3.4 * t)
    out[i] = clampInt16(mixed * syllable * options.amplitude * 32767)
  }
  return out.buffer
}
