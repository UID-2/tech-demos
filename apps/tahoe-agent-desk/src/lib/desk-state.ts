export interface DeskState {
  name: string
  visibility: "team" | "private"
  digest: boolean
  weeks: 4 | 12
  budget: number
  saved: boolean
}

export const INITIAL: DeskState = {
  name: "Northwind",
  visibility: "team",
  digest: false,
  weeks: 4,
  budget: 40,
  saved: false,
}

export type ScriptName = "private-digest" | "rename-save" | "twelve-weeks"

export const SUGGESTED_PROMPTS = [
  "Make it private and send me the weekly digest",
  "Rename it to Atlas and save",
  "Show the last 12 weeks",
] as const

export interface BridgeStep {
  ref: string
  action: string
  args?: unknown[]
}

export function normalizePrompt(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function matchScript(text: string): ScriptName | null {
  const normalized = normalizePrompt(text)
  if (!normalized) return null

  if (
    normalized === normalizePrompt(SUGGESTED_PROMPTS[0]) ||
    (normalized.includes("private") && normalized.includes("digest"))
  ) {
    return "private-digest"
  }

  if (
    normalized === normalizePrompt(SUGGESTED_PROMPTS[1]) ||
    (normalized.includes("atlas") &&
      (normalized.includes("rename") || normalized.includes("save")))
  ) {
    return "rename-save"
  }

  if (
    normalized === normalizePrompt(SUGGESTED_PROMPTS[2]) ||
    normalized.includes("12 weeks") ||
    normalized.includes("twelve weeks")
  ) {
    return "twelve-weeks"
  }

  return null
}

export function scriptSteps(name: ScriptName): BridgeStep[] {
  switch (name) {
    case "private-digest":
      return [
        { ref: "Visibility", action: "setValue", args: ["private"] },
        { ref: "Weekly digest", action: "setChecked", args: [true] },
      ]
    case "rename-save":
      return [
        { ref: "Project name", action: "setValue", args: ["Atlas"] },
        { ref: "Save changes", action: "press" },
      ]
    case "twelve-weeks":
      return [{ ref: "Period", action: "setValue", args: ["1"] }]
    default: {
      const exhaustive: never = name
      return exhaustive
    }
  }
}

function formatValue(value: unknown): string {
  if (value === undefined) return "—"
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  if (Array.isArray(value)) return value.map(formatValue).join(", ")
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export function describeChange(change: {
  label?: string
  key: string
  value: unknown
  previous?: unknown
}): string {
  const name = change.label ?? change.key
  return `${name}: ${formatValue(change.previous)} → ${formatValue(change.value)}`
}

const SIGNUPS_12 = [18, 22, 19, 27, 31, 28, 34, 30, 36, 41, 38, 44]

export function weeklySignups(weeks: 4 | 12): { week: string; signups: number }[] {
  const values = weeks === 4 ? SIGNUPS_12.slice(-4) : SIGNUPS_12
  return values.map((signups, index) => ({
    week: `W${index + 1}`,
    signups,
  }))
}

export function unknownReply(): string {
  return [
    "I can do three things on this desk:",
    `• ${SUGGESTED_PROMPTS[0]}`,
    `• ${SUGGESTED_PROMPTS[1]}`,
    `• ${SUGGESTED_PROMPTS[2]}`,
  ].join("\n")
}

export function scriptReply(name: ScriptName, declined: boolean): string {
  switch (name) {
    case "private-digest":
      return "Visibility is Private and Weekly digest is on. You can change either control back by hand."
    case "rename-save":
      return declined
        ? "The save was declined, so the project was not saved."
        : "The project is named Atlas and the changes are saved."
    case "twelve-weeks":
      return "The chart now shows the last 12 weeks of signups."
    default: {
      const exhaustive: never = name
      return exhaustive
    }
  }
}
