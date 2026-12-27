import { describe, expect, test } from "bun:test"
import {
  BACKDROPS,
  MATERIALS,
  deployAction,
  formatReelValue,
  materialProps,
} from "./deck-state"

describe("BACKDROPS and MATERIALS", () => {
  test("BACKDROPS lists mesh, scene, grid in order", () => {
    expect(BACKDROPS.map((item) => item.value)).toEqual(["mesh", "scene", "grid"])
  })

  test("MATERIALS lists clear, tinted", () => {
    expect(MATERIALS.map((item) => item.value)).toEqual(["clear", "tinted"])
  })
})

describe("materialProps", () => {
  test("clear has no tint class", () => {
    expect(materialProps("clear")).toEqual({ material: "clear" })
    expect(materialProps("clear").className).toBeUndefined()
  })

  test("tinted returns material and the default tint class", () => {
    expect(materialProps("tinted")).toEqual({
      material: "tinted",
      className: "bg-sky-500 text-white",
    })
  })

  test("tinted accepts a custom tint class", () => {
    expect(materialProps("tinted", "bg-violet-600 text-white")).toEqual({
      material: "tinted",
      className: "bg-violet-600 text-white",
    })
  })
})

describe("deployAction", () => {
  test("resolves when fail is false", async () => {
    await expect(deployAction({ fail: false, ms: 10 })()).resolves.toBeUndefined()
  })

  test("rejects when fail is true", async () => {
    await expect(deployAction({ fail: true, ms: 10 })()).rejects.toThrow("Deploy failed")
  })
})

describe("formatReelValue", () => {
  test("returns empty string for null", () => {
    expect(formatReelValue(null)).toBe("")
  })

  test("formats a fixed ISO value with the day and time", () => {
    const formatted = formatReelValue("2026-12-25T09:00", "en-US")
    expect(formatted).toContain("25")
    expect(formatted.toLowerCase()).toMatch(/9:00|09:00/)
  })
})
