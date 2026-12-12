const SUPPORTED = new Set([
  "audio/wav",
  "audio/mp3",
  "audio/aiff",
  "audio/aac",
  "audio/ogg",
  "audio/flac",
  "audio/mpeg",
  "audio/m4a",
  "audio/opus",
  "audio/webm",
]);

const BY_EXTENSION: Record<string, string> = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  aiff: "audio/aiff",
  aif: "audio/aiff",
  aac: "audio/aac",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/m4a",
  opus: "audio/opus",
  webm: "audio/webm",
};

export function normalizeMime(input: string, filename: string): string {
  const base = input.split(";")[0]?.trim().toLowerCase() ?? "";
  if (base === "audio/x-wav" || base === "audio/wave" || base === "audio/vnd.wave") {
    return "audio/wav";
  }
  if (base === "audio/mp4" || base === "audio/x-m4a") return "audio/m4a";
  if (base === "audio/x-flac") return "audio/flac";
  if (base === "audio/x-aiff") return "audio/aiff";
  if (SUPPORTED.has(base)) return base;
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return BY_EXTENSION[extension] ?? base;
}

export function isSupportedAudioMime(mimeType: string): boolean {
  return SUPPORTED.has(mimeType);
}
