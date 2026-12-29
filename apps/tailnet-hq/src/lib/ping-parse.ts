const DURATION_RE = /in\s+([0-9]*\.?[0-9]+)\s*(µs|us|ms|s)\b/gi;

export function parseGoDurationMs(value: number, unit: string): number {
  switch (unit) {
    case "µs":
    case "us":
      return value / 1000;
    case "ms":
      return value;
    case "s":
      return value * 1000;
    default:
      return Number.NaN;
  }
}

export function parsePingLatencyMs(output: string): number | null {
  const matches = [...output.matchAll(DURATION_RE)];
  const last = matches.at(-1);
  if (!last) return null;
  const amount = Number(last[1]);
  const unit = last[2] ?? "";
  if (!Number.isFinite(amount)) return null;
  const ms = parseGoDurationMs(amount, unit);
  return Number.isFinite(ms) ? ms : null;
}

export function isIpAddress(value: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((part) => {
      const n = Number(part);
      return n >= 0 && n <= 255;
    });
  }
  return /^[0-9a-fA-F:]+$/.test(value) && value.includes(":");
}
