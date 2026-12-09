export interface EnergyGateOptions {
  onsetRms: number
  offsetRms: number
  hangoverFrames: number
}

export const DEFAULT_ENERGY_GATE: EnergyGateOptions = {
  onsetRms: 0.02,
  offsetRms: 0.012,
  hangoverFrames: 6,
}

export type EnergyEdge = "onset" | "offset"

export function rmsPcm16(samples: Int16Array): number {
  if (samples.length === 0) return 0
  let sum = 0
  for (let i = 0; i < samples.length; i += 1) {
    const sample = (samples[i] ?? 0) / 32768
    sum += sample * sample
  }
  return Math.sqrt(sum / samples.length)
}

export function rmsUnit(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0
  let sum = 0
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i] ?? 0
    sum += sample * sample
  }
  return Math.sqrt(sum / samples.length)
}

export class EnergyGate {
  private readonly options: EnergyGateOptions
  private speaking = false
  private belowCount = 0

  constructor(options: EnergyGateOptions = DEFAULT_ENERGY_GATE) {
    this.options = options
  }

  get isSpeaking(): boolean {
    return this.speaking
  }

  reset(): void {
    this.speaking = false
    this.belowCount = 0
  }

  push(rms: number): EnergyEdge | null {
    if (!this.speaking) {
      if (rms < this.options.onsetRms) return null
      this.speaking = true
      this.belowCount = 0
      return "onset"
    }
    if (rms >= this.options.offsetRms) {
      this.belowCount = 0
      return null
    }
    this.belowCount += 1
    if (this.belowCount < this.options.hangoverFrames) return null
    this.speaking = false
    this.belowCount = 0
    return "offset"
  }
}
