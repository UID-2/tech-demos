export type ConnectionKind =
  | "self"
  | "direct"
  | "derp"
  | "peer-relay"
  | "offline"
  | "unknown";

export type Machine = {
  id: string;
  name: string;
  os: string;
  online: boolean;
  tailscaleIps: string[];
  lastSeen: string | null;
  connection: ConnectionKind;
  relay: string | null;
  active: boolean;
};

export type Link = {
  from: string;
  to: string;
  kind: ConnectionKind;
  relay: string | null;
};

export type PingSample = {
  at: string;
  latencyMs: number | null;
};

export type DashboardMode = "demo" | "cli" | "api";

export type DashboardSnapshot = {
  mode: DashboardMode;
  generatedAt: string;
  selfId: string | null;
  nodes: Machine[];
  links: Link[];
  pings: Record<string, PingSample[]>;
};

export type DashboardErrorBody = {
  error: string;
};

export type TailscalePeerStatus = {
  ID?: string;
  PublicKey?: string;
  HostName?: string;
  DNSName?: string;
  OS?: string;
  TailscaleIPs?: string[] | null;
  Online?: boolean;
  LastSeen?: string;
  Active?: boolean;
  CurAddr?: string;
  Relay?: string;
  PeerRelay?: string;
};

export type TailscaleStatusJson = {
  BackendState?: string;
  Self?: TailscalePeerStatus | null;
  Peer?: Record<string, TailscalePeerStatus> | null;
};

export type TailscaleApiDevice = {
  nodeId?: string;
  id?: string;
  name?: string;
  hostname?: string;
  addresses?: string[] | null;
  os?: string;
  connectedToControl?: boolean;
  lastSeen?: string | null;
};

export type TailscaleApiDevicesResponse = {
  devices?: TailscaleApiDevice[] | null;
};
