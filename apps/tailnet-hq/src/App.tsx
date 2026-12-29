import { useEffect, useMemo, useRef, useState } from "react";
import { MachineGrid } from "@/components/MachineGrid";
import { MeshMap } from "@/components/MeshMap";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { connectionLabel, formatLastSeen, modeBadge } from "@/lib/format";
import { loadDashboard } from "@/lib/load-dashboard";
import type { DashboardSnapshot, Machine } from "@/lib/types";

type Filter = "all" | "online" | "offline";

function counts(nodes: Machine[]) {
  return {
    online: nodes.filter((node) => node.online).length,
    offline: nodes.filter((node) => !node.online).length,
    direct: nodes.filter((node) => node.connection === "direct").length,
    relayed: nodes.filter(
      (node) => node.connection === "derp" || node.connection === "peer-relay",
    ).length,
  };
}

export default function App() {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const inFlight = useRef(false);
  const pausedRef = useRef(false);
  const latestRef = useRef<DashboardSnapshot | null>(null);

  pausedRef.current = paused;

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const result = await loadDashboard();
        if (cancelled) return;
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const firstSnapshot = latestRef.current === null;
        latestRef.current = result.snapshot;
        setError(null);
        if (!pausedRef.current || firstSnapshot) setSnapshot(result.snapshot);
      } finally {
        inFlight.current = false;
      }
    };

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const selected = snapshot?.nodes.find((node) => node.id === selectedId) ?? null;

  const visible = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.nodes.filter((node) => {
      if (filter === "online" && !node.online) return false;
      if (filter === "offline" && node.online) return false;
      if (query.trim() !== "" && !node.name.toLowerCase().includes(query.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [snapshot, filter, query]);

  const summary = snapshot ? counts(snapshot.nodes) : null;

  const selectMachine = (id: string) => {
    setSelectedId(id);
    setSheetOpen(true);
  };

  return (
    <div className="min-h-svh overflow-x-hidden bg-background text-foreground">
      <header className="border-b px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h1 className="font-heading text-xl">Tailnet HQ</h1>
            {snapshot ? (
              <Badge data-testid="mode-badge" className="h-auto max-w-full whitespace-normal">
                {modeBadge(snapshot.mode)}
              </Badge>
            ) : (
              <Skeleton className="h-5 w-64" />
            )}
            <p className="text-xs text-muted-foreground">
              Read-only dashboard. Demo addresses are documentation-only examples.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary ? (
              <>
                <Badge variant="outline">Online {summary.online}</Badge>
                <Badge variant="outline">Offline {summary.offline}</Badge>
                <Badge variant="outline">Direct {summary.direct}</Badge>
                <Badge variant="outline">Relayed {summary.relayed}</Badge>
              </>
            ) : null}
            <Button
              variant="outline"
              onClick={() => {
                setPaused((value) => {
                  const next = !value;
                  if (!next && latestRef.current) setSnapshot(latestRef.current);
                  return next;
                });
              }}
            >
              {paused ? "Resume" : "Pause"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:px-6">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Dashboard unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <section className="rounded-none border p-3" aria-labelledby="map-heading">
          <h2 id="map-heading" className="mb-2 text-sm font-medium">
            Mesh map
          </h2>
          {snapshot ? (
            <MeshMap snapshot={snapshot} selectedId={selectedId} onSelect={selectMachine} />
          ) : (
            <Skeleton className="h-80 w-full" />
          )}
        </section>

        <section className="space-y-3" aria-labelledby="machines-heading">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h2 id="machines-heading" className="text-sm font-medium">
              Machines
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name"
                aria-label="Search machines by name"
                className="sm:w-56"
              />
              <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="online">Online</TabsTrigger>
                  <TabsTrigger value="offline">Offline</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            </div>
          </div>
          {snapshot ? (
            <MachineGrid
              snapshot={snapshot}
              machines={visible}
              selectedId={selectedId}
              onSelect={selectMachine}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
              <Skeleton className="h-40" />
            </div>
          )}
        </section>
      </main>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{selected?.name ?? "Machine"}</SheetTitle>
            <SheetDescription>Read-only details for the selected machine.</SheetDescription>
          </SheetHeader>
          {selected ? (
            <div className="space-y-2 px-4">
              <p>Status: {selected.online ? "Online" : "Offline"}</p>
              <p>OS: {selected.os}</p>
              <p>Connection: {connectionLabel(selected.connection)}</p>
              <p>Relay: {selected.relay ?? "—"}</p>
              <p>Activity: {selected.online ? (selected.active ? "active" : "idle") : "—"}</p>
              <p>Last seen: {formatLastSeen(selected.online, selected.lastSeen)}</p>
              <p>Addresses:</p>
              <ul>
                {selected.tailscaleIps.map((ip) => (
                  <li key={ip}>{ip}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
