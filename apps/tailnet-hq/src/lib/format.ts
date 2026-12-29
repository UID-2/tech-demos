export function formatLastSeen(
  online: boolean,
  lastSeen: string | null,
  now = Date.now(),
): string {
  if (online) return "Now";
  if (!lastSeen) return "Unknown";
  const parsed = Date.parse(lastSeen);
  if (!Number.isFinite(parsed)) return "Unknown";
  const deltaMs = Math.max(0, now - parsed);
  const minutes = Math.round(deltaMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function connectionLabel(kind: string): string {
  switch (kind) {
    case "self":
      return "This device";
    case "direct":
      return "Direct";
    case "derp":
      return "DERP relay";
    case "peer-relay":
      return "Peer relay";
    case "offline":
      return "Offline";
    case "unknown":
      return "Unknown";
    default:
      return kind;
  }
}

export function modeBadge(mode: "demo" | "cli" | "api"): string {
  switch (mode) {
    case "demo":
      return "Demo mode — simulated data and addresses";
    case "cli":
      return "Live — local CLI";
    case "api":
      return "Live — Tailscale API";
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}
