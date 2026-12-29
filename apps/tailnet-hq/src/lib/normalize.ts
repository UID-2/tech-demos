import type {
  ConnectionKind,
  DashboardMode,
  DashboardSnapshot,
  Link,
  Machine,
  TailscaleApiDevice,
  TailscaleApiDevicesResponse,
  TailscalePeerStatus,
  TailscaleStatusJson,
} from "./types.ts";

const ZERO_TIME_PREFIX = "0001-01-01";

export function normalizeOs(os: string | undefined): string {
  const value = (os ?? "").trim().toLowerCase();
  switch (value) {
    case "linux":
      return "linux";
    case "macos":
    case "darwin":
      return "macOS";
    case "windows":
      return "windows";
    case "ios":
      return "iOS";
    case "android":
      return "android";
    case "":
      return "unknown";
    default:
      return "unknown";
  }
}

export function normalizeLastSeen(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith(ZERO_TIME_PREFIX)) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return new Date(parsed).toISOString();
}

export function classifyConnection(
  peer: TailscalePeerStatus,
  isSelf: boolean,
): ConnectionKind {
  if (isSelf) return "self";
  if (!peer.Online) return "offline";
  if (peer.CurAddr && peer.CurAddr.trim() !== "") return "direct";
  if (peer.PeerRelay && peer.PeerRelay.trim() !== "") return "peer-relay";
  if (peer.Relay && peer.Relay.trim() !== "") return "derp";
  return "unknown";
}

function copyIps(ips: string[] | null | undefined): string[] {
  if (!ips) return [];
  return ips.filter((ip) => typeof ip === "string" && ip.trim() !== "");
}

function machineFromPeer(
  peer: TailscalePeerStatus,
  fallbackId: string,
  isSelf: boolean,
): Machine {
  const connection = classifyConnection(peer, isSelf);
  const relay =
    connection === "derp" && peer.Relay && peer.Relay.trim() !== ""
      ? peer.Relay
      : null;

  return {
    id: peer.ID && peer.ID.trim() !== "" ? peer.ID : fallbackId,
    name: peer.HostName && peer.HostName.trim() !== "" ? peer.HostName : "unknown",
    os: normalizeOs(peer.OS),
    online: Boolean(peer.Online) || isSelf,
    tailscaleIps: copyIps(peer.TailscaleIPs),
    lastSeen: isSelf || peer.Online ? null : normalizeLastSeen(peer.LastSeen),
    connection,
    relay,
    active: Boolean(peer.Active),
  };
}

export function normalizeCliStatus(
  status: TailscaleStatusJson,
  mode: DashboardMode,
  generatedAt = new Date().toISOString(),
): Omit<DashboardSnapshot, "pings"> {
  if (status.BackendState && status.BackendState !== "Running" && mode !== "demo") {
    throw new Error(`Tailscale backend is ${status.BackendState}`);
  }

  const nodes: Machine[] = [];
  let selfId: string | null = null;

  if (status.Self) {
    const self = machineFromPeer(status.Self, "self", true);
    selfId = self.id;
    nodes.push(self);
  }

  const peers = status.Peer ?? {};
  let index = 0;
  for (const peer of Object.values(peers)) {
    index += 1;
    nodes.push(machineFromPeer(peer, `peer-${index}`, false));
  }

  const links: Link[] = [];
  if (selfId) {
    for (const node of nodes) {
      if (node.id === selfId) continue;
      links.push({
        from: selfId,
        to: node.id,
        kind: node.connection,
        relay: node.connection === "derp" ? node.relay : null,
      });
    }
  }

  return {
    mode,
    generatedAt,
    selfId,
    nodes,
    links,
  };
}

function machineFromDevice(device: TailscaleApiDevice, index: number): Machine {
  const online = Boolean(device.connectedToControl);
  const name =
    (device.hostname && device.hostname.trim() !== ""
      ? device.hostname
      : device.name) ?? "unknown";
  const id =
    (device.nodeId && device.nodeId.trim() !== ""
      ? device.nodeId
      : device.id) ?? `device-${index}`;

  return {
    id,
    name,
    os: normalizeOs(device.os),
    online,
    tailscaleIps: copyIps(device.addresses),
    lastSeen: online ? null : normalizeLastSeen(device.lastSeen ?? null),
    connection: online ? "unknown" : "offline",
    relay: null,
    active: online,
  };
}

export function normalizeApiDevices(
  payload: TailscaleApiDevicesResponse,
  generatedAt = new Date().toISOString(),
): Omit<DashboardSnapshot, "pings"> {
  const devices = payload.devices ?? [];
  const nodes = devices.map((device, index) => machineFromDevice(device, index + 1));
  return {
    mode: "api",
    generatedAt,
    selfId: null,
    nodes,
    links: [],
  };
}

export function snapshotContainsSecret(snapshot: DashboardSnapshot, secret: string): boolean {
  if (!secret) return false;
  return JSON.stringify(snapshot).includes(secret);
}
