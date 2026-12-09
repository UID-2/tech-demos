export function formatLatency(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms)) return "—"
  return `${Math.round(ms)} ms`
}

export function formatOffset(ms: number): string {
  const total = Math.max(0, Math.round(ms))
  const minutes = Math.floor(total / 60000)
  const seconds = Math.floor((total % 60000) / 1000)
  const centis = Math.floor((total % 1000) / 10)
  return `${minutes}:${seconds.toString().padStart(2, "0")}.${centis.toString().padStart(2, "0")}`
}
