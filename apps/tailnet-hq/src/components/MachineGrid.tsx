import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkline } from "@/components/Sparkline";
import { connectionLabel, formatLastSeen } from "@/lib/format";
import { latestLatency } from "@/lib/mock-pings";
import type { DashboardSnapshot, Machine } from "@/lib/types";

type MachineGridProps = {
  snapshot: DashboardSnapshot;
  machines: Machine[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function latencyText(snapshot: DashboardSnapshot, machine: Machine): string {
  if (machine.connection === "self") return "This device";
  if (!machine.online) return "Offline";
  if (snapshot.mode === "api") return "Not available";
  const latest = latestLatency(snapshot.pings[machine.id]);
  return latest === null ? "—" : `${latest.toFixed(1)} ms`;
}

export function MachineGrid({
  snapshot,
  machines,
  selectedId,
  onSelect,
}: MachineGridProps) {
  if (machines.length === 0) {
    return <p className="text-sm text-muted-foreground">No machines match this filter.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {machines.map((machine) => {
        const selected = selectedId === machine.id;
        const samples = snapshot.pings[machine.id] ?? [];
        const ipv4 = machine.tailscaleIps.find((ip) => ip.includes(".")) ?? "—";
        const ipv6 = machine.tailscaleIps.find((ip) => ip.includes(":")) ?? "—";
        return (
          <button
            key={machine.id}
            type="button"
            onClick={() => onSelect(machine.id)}
            className="text-left"
            aria-pressed={selected}
          >
            <Card
              className={selected ? "ring-2 ring-foreground" : undefined}
              data-machine={machine.name}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <span>{machine.name}</span>
                  <Badge variant={machine.online ? "default" : "secondary"}>
                    {machine.online ? "Online" : "Offline"}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-muted-foreground">
                  {machine.os} · {connectionLabel(machine.connection)}
                  {machine.relay ? ` · ${machine.relay}` : ""}
                  {machine.online ? (machine.active ? " · active" : " · idle") : ""}
                </p>
                <p>{ipv4}</p>
                <p className="break-all text-muted-foreground">{ipv6}</p>
                <p>Last seen: {formatLastSeen(machine.online, machine.lastSeen)}</p>
                <div className="flex items-end justify-between gap-2">
                  <Sparkline
                    samples={samples}
                    faded={!machine.online}
                    label={`${machine.name} latency history`}
                  />
                  <span>{latencyText(snapshot, machine)}</span>
                </div>
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
