export interface UserWindow {
  startMs: number
  endMs: number
}

export interface ScriptReply {
  startMs: number
  durationMs: number
  pitchHz: number
  text: string
}

export const SIMULATED_USER_WINDOWS: readonly UserWindow[] = [
  { startMs: 500, endMs: 2800 },
  { startMs: 6800, endMs: 8600 },
  { startMs: 13600, endMs: 15400 },
]

export const SCRIPT_REPLIES: readonly ScriptReply[] = [
  {
    startMs: 3600,
    durationMs: 9000,
    pitchHz: 180,
    text: "Oslo this week stays cold and clear. Monday is well below freezing, Tuesday brings a dry north wind, and Wednesday looks brighter but still icy through the evening.",
  },
  {
    startMs: 9600,
    durationMs: 8000,
    pitchHz: 210,
    text: "Next weekend looks milder. Saturday is cloudy with light rain in the morning, and Sunday turns drier with a little sun in the afternoon.",
  },
  {
    startMs: 16800,
    durationMs: 4500,
    pitchHz: 246,
    text: "Saturday only: light rain until noon, then dry and about five degrees.",
  },
]

export const SCRIPT_LENGTH_MS = 22000

export function isSimulatedUserSpeaking(audioMs: number): boolean {
  return SIMULATED_USER_WINDOWS.some(
    (window) => audioMs >= window.startMs && audioMs < window.endMs,
  )
}
