import { describe, expect, test } from "bun:test"
import { EnergyGate, rmsPcm16 } from "../energy-gate.ts"

describe("energy gate", () => {
  test("synthetic rms frames honor threshold, hysteresis, and hangover", () => {
    const gate = new EnergyGate({ onsetRms: 0.02, offsetRms: 0.01, hangoverFrames: 3 })
    const frames = [0, 0.001, 0.015, 0.05, 0.04, 0.015, 0.009, 0.008, 0.05, 0.007, 0.006, 0.005]
    const edges = frames.map((rms) => gate.push(rms))
    expect(edges).toEqual([
      null,
      null,
      null,
      "onset",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "offset",
    ])
    expect(gate.isSpeaking).toBe(false)
  })

  test("a short dip inside the hangover does not end speech", () => {
    const gate = new EnergyGate({ onsetRms: 0.02, offsetRms: 0.01, hangoverFrames: 4 })
    expect(gate.push(0.05)).toBe("onset")
    expect(gate.push(0.005)).toBeNull()
    expect(gate.push(0.004)).toBeNull()
    expect(gate.push(0.08)).toBeNull()
    expect(gate.isSpeaking).toBe(true)
  })

  test("pcm16 frames drive the same gate", () => {
    const gate = new EnergyGate({ onsetRms: 0.02, offsetRms: 0.01, hangoverFrames: 2 })
    const silence = new Int16Array(320)
    const loud = new Int16Array(320)
    loud.fill(6000)
    expect(rmsPcm16(silence)).toBe(0)
    expect(rmsPcm16(loud)).toBeGreaterThan(0.02)
    expect(gate.push(rmsPcm16(silence))).toBeNull()
    expect(gate.push(rmsPcm16(loud))).toBe("onset")
    expect(gate.push(rmsPcm16(silence))).toBeNull()
    expect(gate.push(rmsPcm16(silence))).toBe("offset")
  })
})
