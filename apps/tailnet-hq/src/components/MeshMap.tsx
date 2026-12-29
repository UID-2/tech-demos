import type { DashboardSnapshot, Link, Machine } from "@/lib/types";
import { connectionLabel } from "@/lib/format";

type MeshMapProps = {
  snapshot: DashboardSnapshot;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

type Point = { x: number; y: number };

function polar(cx: number, cy: number, radius: number, index: number, total: number): Point {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function linkClass(kind: Link["kind"], reducedMotion: boolean): string {
  switch (kind) {
    case "direct":
      return reducedMotion ? "map-link map-link-direct" : "map-link map-link-direct map-link-animated";
    case "derp":
      return "map-link map-link-derp";
    case "peer-relay":
      return "map-link map-link-peer";
    case "offline":
      return "map-link map-link-offline";
    case "self":
    case "unknown":
      return "map-link map-link-unknown";
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

export function MeshMap({ snapshot, selectedId, onSelect }: MeshMapProps) {
  const width = 680;
  const height = 460;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const self = snapshot.nodes.find((node) => node.id === snapshot.selfId) ?? snapshot.nodes[0];
  const peers = snapshot.nodes.filter((node) => node.id !== self?.id);
  const positions = new Map<string, Point>();
  if (self) positions.set(self.id, { x: cx, y: cy });
  peers.forEach((peer, index) => {
    positions.set(peer.id, polar(cx, cy, 168, index, Math.max(peers.length, 1)));
  });

  const derpRegions = [
    ...new Set(
      snapshot.nodes
        .filter((node) => node.connection === "derp" && node.relay)
        .map((node) => node.relay as string),
    ),
  ];
  const derpPositions = new Map<string, Point>();
  derpRegions.forEach((region, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    derpPositions.set(region, {
      x: cx + side * 92,
      y: cy + (index === 0 ? -36 : 48),
    });
  });

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full bg-muted/30"
        role="img"
        aria-label="Tailnet mesh map"
      >
        {snapshot.links.map((link) => {
          const from = positions.get(link.from);
          const to = positions.get(link.to);
          if (!from || !to) return null;
          const selected = selectedId === link.from || selectedId === link.to;
          const involvesSelf = Boolean(self && (link.from === self.id || link.to === self.id));
          if (involvesSelf && link.kind === "derp" && link.relay && derpPositions.has(link.relay) && self) {
            const derp = derpPositions.get(link.relay);
            const selfPoint = positions.get(self.id);
            const peerPoint = link.from === self.id ? to : from;
            if (!derp || !selfPoint) return null;
            return (
              <g key={`${link.from}-${link.to}-${link.kind}`}>
                <path
                  d={`M ${selfPoint.x} ${selfPoint.y} Q ${derp.x} ${derp.y} ${peerPoint.x} ${peerPoint.y}`}
                  className={`${linkClass("derp", reducedMotion)} ${selected ? "map-link-selected" : ""}`}
                  fill="none"
                />
              </g>
            );
          }
          const inner = link.from !== snapshot.selfId && link.to !== snapshot.selfId;
          return (
            <line
              key={`${link.from}-${link.to}-${link.kind}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className={`${linkClass(link.kind, reducedMotion)} ${inner ? "map-link-inner" : ""} ${selected ? "map-link-selected" : ""}`}
            />
          );
        })}

        {[...derpPositions.entries()].map(([region, point]) => (
          <g key={region}>
            <rect
              x={point.x - 16}
              y={point.y - 10}
              width="32"
              height="20"
              className="fill-amber-100 stroke-amber-700"
            />
            <text
              x={point.x}
              y={point.y + 4}
              textAnchor="middle"
              className="fill-amber-900 text-[10px]"
            >
              {region}
            </text>
          </g>
        ))}

        {snapshot.nodes.map((node) => {
          const point = positions.get(node.id);
          if (!point) return null;
          return (
            <MapNode
              key={node.id}
              node={node}
              point={point}
              selected={selectedId === node.id}
              onSelect={onSelect}
            />
          );
        })}
      </svg>
      <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground" aria-label="Map legend">
        <li>Direct: solid green moving dashes</li>
        <li>DERP relay: amber dashed through region</li>
        <li>Peer relay: dotted</li>
        <li>Offline: faint gray</li>
        {snapshot.mode === "demo" ? <li>Inner chords: simulated peer links</li> : null}
        {snapshot.mode === "cli" ? <li>Live CLI shows only this device's connections</li> : null}
        {snapshot.mode === "api" ? <li>API mode does not report connection paths</li> : null}
      </ul>
      <p className="sr-only">
        {snapshot.nodes.map((node) => `${node.name} ${connectionLabel(node.connection)}`).join(", ")}
      </p>
    </div>
  );
}

function MapNode({
  node,
  point,
  selected,
  onSelect,
}: {
  node: Machine;
  point: Point;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <g>
      <circle
        cx={point.x}
        cy={point.y}
        r={selected ? 16 : 13}
        className={
          node.connection === "self"
            ? "fill-foreground"
            : node.online
              ? "fill-emerald-600"
              : "fill-muted-foreground"
        }
        stroke={selected ? "currentColor" : "transparent"}
        strokeWidth={selected ? 3 : 0}
        onClick={() => onSelect(node.id)}
        style={{ cursor: "pointer" }}
      />
      <foreignObject x={point.x - 58} y={point.y + 18} width="116" height="28">
        <button
          type="button"
          className="w-full truncate bg-transparent text-center text-[10px] text-foreground underline-offset-2 hover:underline focus-visible:underline"
          aria-pressed={selected}
          aria-label={`${node.name}, ${connectionLabel(node.connection)}`}
          onClick={() => onSelect(node.id)}
        >
          {node.name}
        </button>
      </foreignObject>
    </g>
  );
}
