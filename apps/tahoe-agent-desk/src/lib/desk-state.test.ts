import { describe, expect, test } from "bun:test"
import {
  describeChange,
  matchScript,
  scriptSteps,
  SUGGESTED_PROMPTS,
  weeklySignups,
} from "./desk-state"

describe("matchScript", () => {
  test("recognizes each suggested prompt", () => {
    expect(matchScript(SUGGESTED_PROMPTS[0])).toBe("private-digest")
    expect(matchScript(SUGGESTED_PROMPTS[1])).toBe("rename-save")
    expect(matchScript(SUGGESTED_PROMPTS[2])).toBe("twelve-weeks")
  })

  test("ignores case and punctuation", () => {
    expect(matchScript("MAKE IT PRIVATE, AND SEND ME THE WEEKLY DIGEST!")).toBe(
      "private-digest",
    )
    expect(matchScript("rename it to atlas and save.")).toBe("rename-save")
    expect(matchScript("Show the last 12 weeks?")).toBe("twelve-weeks")
  })

  test("returns null for unrelated text", () => {
    expect(matchScript("What is the weather today?")).toBeNull()
    expect(matchScript("")).toBeNull()
  })
})

describe("scriptSteps", () => {
  test("private-digest sets visibility then digest", () => {
    expect(scriptSteps("private-digest")).toEqual([
      { ref: "Visibility", action: "setValue", args: ["private"] },
      { ref: "Weekly digest", action: "setChecked", args: [true] },
    ])
  })

  test("rename-save ends with the save press", () => {
    const steps = scriptSteps("rename-save")
    expect(steps).toEqual([
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
      { ref: "Save changes", action: "press" },
    ])
    expect(steps.at(-1)).toEqual({ ref: "Save changes", action: "press" })
  })

  test("twelve-weeks selects the 12 weeks tab", () => {
    expect(scriptSteps("twelve-weeks")).toEqual([
      { ref: "Period", action: "setValue", args: ["1"] },
    ])
  })
})

describe("describeChange", () => {
  test("formats a before → after line", () => {
    expect(
      describeChange({
        label: "Project name",
        key: "value",
        previous: "Northwind",
        value: "Atlas",
      }),
    ).toBe("Project name: Northwind → Atlas")
  })
})

describe("weeklySignups", () => {
  test("returns 4 rows for 4 weeks and 12 rows for 12 weeks", () => {
    expect(weeklySignups(4)).toHaveLength(4)
    expect(weeklySignups(12)).toHaveLength(12)
  })
})
