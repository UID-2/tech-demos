export type BackdropId = "mesh" | "scene" | "grid"
export type MaterialId = "clear" | "tinted"
export type SectionId = "deck" | "schedule" | "activity"

export interface DeckState {
  backdrop: BackdropId
  material: MaterialId
  section: SectionId
  deployRun: number
  failNext: boolean
}

export const BACKDROPS: { value: BackdropId; label: string }[] = [
  { value: "mesh", label: "Mesh" },
  { value: "scene", label: "Scene" },
  { value: "grid", label: "Grid" },
]

export const MATERIALS: { value: MaterialId; label: string }[] = [
  { value: "clear", label: "Clear" },
  { value: "tinted", label: "Tinted" },
]

export const DEFAULT_TINT_CLASS = "bg-sky-500 text-white"

export function materialProps(
  material: MaterialId,
  tintClass?: string,
): { material: MaterialId; className?: string } {
  if (material === "clear") {
    return { material: "clear" }
  }
  return { material: "tinted", className: tintClass ?? DEFAULT_TINT_CLASS }
}

export function formatReelValue(iso: string | null, locale?: string): string {
  if (iso === null || iso === "") {
    return ""
  }
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return date.toLocaleString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function deployAction(opts: { fail: boolean; ms: number }): () => Promise<void> {
  return () =>
    new Promise<void>((resolve, reject) => {
      setTimeout(() => {
        if (opts.fail) {
          reject(new Error("Deploy failed"))
          return
        }
        resolve()
      }, opts.ms)
    })
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0")
}

export function toLocalIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function roundToMinuteStep(date: Date, step: number): Date {
  const next = new Date(date)
  const rounded = Math.round(next.getMinutes() / step) * step
  next.setMinutes(rounded, 0, 0)
  return next
}

export function tomorrowAtNine(from = new Date()): string {
  const next = new Date(from)
  next.setDate(next.getDate() + 1)
  next.setHours(9, 0, 0, 0)
  return toLocalIso(next)
}
