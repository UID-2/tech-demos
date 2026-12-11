function finiteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value.trim())) {
    return Number(value.trim());
  }
  return null;
}

/** Parse a Gemini word offset into seconds. Never throws. */
export function parseOffset(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const suffixed = /^(-?\d+(?:\.\d+)?)s$/i.exec(trimmed);
    if (suffixed) return Number(suffixed[1]);
    return finiteNumber(trimmed);
  }
  if (value && typeof value === "object") {
    const record = value as { seconds?: unknown; nanos?: unknown };
    if (!("seconds" in record) && !("nanos" in record)) return null;
    const seconds = finiteNumber(record.seconds ?? 0);
    const nanos = finiteNumber(record.nanos ?? 0);
    if (seconds === null || nanos === null) return null;
    return seconds + nanos / 1_000_000_000;
  }
  return null;
}
