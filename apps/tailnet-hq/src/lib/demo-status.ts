import type { Link, TailscalePeerStatus, TailscaleStatusJson } from "./types.ts";

export const DEMO_TABLET_ID = "demo-node-7";

const ZERO_TIME = "0001-01-01T00:00:00Z";

type DemoPeerSpec = {
  id: string;
  hostName: string;
  os: string;
  ipv4: string;
  ipv6: string;
  online: boolean;
  active: boolean;
  curAddr: string;
  relay: string;
  peerRelay: string;
  lastSeenOffsetMs: number | null;
  lastSeenZero: boolean;
  publicKey: string;
};

const PEERS: DemoPeerSpec[] = [
  {
    id: "demo-node-2",
    hostName: "demo-nas",
    os: "linux",
    ipv4: "192.0.2.11",
    ipv6: "2001:db8::11",
    online: true,
    active: true,
    curAddr: "198.51.100.11:41641",
    relay: "nyc",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-2",
  },
  {
    id: "demo-node-3",
    hostName: "demo-build",
    os: "linux",
    ipv4: "192.0.2.12",
    ipv6: "2001:db8::12",
    online: true,
    active: true,
    curAddr: "198.51.100.12:41641",
    relay: "",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-3",
  },
  {
    id: "demo-node-4",
    hostName: "demo-pi",
    os: "linux",
    ipv4: "192.0.2.13",
    ipv6: "2001:db8::13",
    online: true,
    active: false,
    curAddr: "198.51.100.13:41641",
    relay: "",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-4",
  },
  {
    id: "demo-node-5",
    hostName: "demo-desktop",
    os: "windows",
    ipv4: "192.0.2.14",
    ipv6: "2001:db8::14",
    online: true,
    active: true,
    curAddr: "198.51.100.14:41641",
    relay: "",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-5",
  },
  {
    id: "demo-node-6",
    hostName: "demo-phone",
    os: "iOS",
    ipv4: "192.0.2.15",
    ipv6: "2001:db8::15",
    online: true,
    active: true,
    curAddr: "",
    relay: "nyc",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-6",
  },
  {
    id: "demo-node-7",
    hostName: "demo-tablet",
    os: "android",
    ipv4: "192.0.2.16",
    ipv6: "2001:db8::16",
    online: true,
    active: true,
    curAddr: "",
    relay: "fra",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-7",
  },
  {
    id: "demo-node-8",
    hostName: "demo-media",
    os: "linux",
    ipv4: "192.0.2.17",
    ipv6: "2001:db8::17",
    online: true,
    active: true,
    curAddr: "",
    relay: "fra",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-8",
  },
  {
    id: "demo-node-9",
    hostName: "demo-backup",
    os: "linux",
    ipv4: "192.0.2.18",
    ipv6: "2001:db8::18",
    online: false,
    active: false,
    curAddr: "",
    relay: "nyc",
    peerRelay: "",
    lastSeenOffsetMs: 3 * 60 * 60 * 1000,
    lastSeenZero: false,
    publicKey: "nodekey:demo-not-a-real-key-9",
  },
  {
    id: "demo-node-10",
    hostName: "demo-old-pc",
    os: "windows",
    ipv4: "192.0.2.19",
    ipv6: "2001:db8::19",
    online: false,
    active: false,
    curAddr: "",
    relay: "",
    peerRelay: "",
    lastSeenOffsetMs: null,
    lastSeenZero: true,
    publicKey: "nodekey:demo-not-a-real-key-10",
  },
];

function peerFromSpec(
  spec: DemoPeerSpec,
  startedAt: number,
  tabletDirect: boolean,
): TailscalePeerStatus {
  const tabletIsDirect = spec.id === DEMO_TABLET_ID && tabletDirect;
  const lastSeen = spec.lastSeenZero
    ? ZERO_TIME
    : spec.lastSeenOffsetMs === null
      ? ZERO_TIME
      : new Date(startedAt - spec.lastSeenOffsetMs).toISOString();

  return {
    ID: spec.id,
    PublicKey: spec.publicKey,
    HostName: spec.hostName,
    DNSName: `${spec.hostName}.tailnet.example.`,
    OS: spec.os,
    TailscaleIPs: [spec.ipv4, spec.ipv6],
    Online: spec.online,
    LastSeen: spec.online ? ZERO_TIME : lastSeen,
    Active: spec.active,
    CurAddr: tabletIsDirect ? "198.51.100.16:41641" : spec.curAddr,
    Relay: tabletIsDirect ? "fra" : spec.relay,
    PeerRelay: spec.peerRelay,
  };
}

export function buildDemoStatus(
  startedAt: number,
  tabletDirect = false,
): TailscaleStatusJson {
  const peer: Record<string, TailscalePeerStatus> = {};
  for (const spec of PEERS) {
    peer[spec.publicKey] = peerFromSpec(spec, startedAt, tabletDirect);
  }

  return {
    BackendState: "Running",
    Self: {
      ID: "demo-node-1",
      PublicKey: "nodekey:demo-not-a-real-key-1",
      HostName: "demo-laptop",
      DNSName: "demo-laptop.tailnet.example.",
      OS: "macOS",
      TailscaleIPs: ["192.0.2.10", "2001:db8::10"],
      Online: true,
      LastSeen: ZERO_TIME,
      Active: true,
      CurAddr: "",
      Relay: "",
      PeerRelay: "",
    },
    Peer: peer,
  };
}

export const DEMO_PEER_LINKS: Link[] = [
  { from: "demo-node-2", to: "demo-node-3", kind: "direct", relay: null },
  { from: "demo-node-2", to: "demo-node-8", kind: "derp", relay: "fra" },
  { from: "demo-node-3", to: "demo-node-4", kind: "direct", relay: null },
];
