import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ActorTile, StartRequest, SwarmState } from "@/shared/types";

const GRID_SIZES = [6, 12, 16] as const;
const JOB_COUNTS = [1, 2, 3] as const;

function statusLabel(tile: ActorTile): string {
  switch (tile.status) {
    case "idle":
      return "idle";
    case "queued":
      return "queued";
    case "running":
      return "running";
    case "crashed":
      return "crashed";
    case "done":
      return "done";
    default: {
      const exhaustive: never = tile.status;
      return exhaustive;
    }
  }
}

function cellClass(status: ActorTile["steps"][number]["status"]): string {
  switch (status) {
    case "pending":
      return "bg-muted text-muted-foreground";
    case "running":
      return "bg-primary text-primary-foreground";
    case "committed":
      return "bg-secondary text-secondary-foreground";
    case "skipped":
      return "border border-dashed border-foreground/40 bg-background text-foreground";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

async function post(path: string, body?: unknown): Promise<void> {
  const response = await fetch(path, {
    method: "POST",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `${path} failed`);
  }
}

export default function App() {
  const [state, setState] = useState<SwarmState | null>(null);
  const [gridSize, setGridSize] = useState<StartRequest["gridSize"]>(12);
  const [jobsPerActor, setJobsPerActor] = useState<StartRequest["jobsPerActor"]>(1);
  const [stepMs, setStepMs] = useState(1000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function tick() {
      try {
        const response = await fetch("/api/state");
        if (!response.ok) throw new Error("state unavailable");
        const next = (await response.json()) as SwarmState;
        if (!cancelled) {
          setState(next);
          setError(next.error ?? null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "state unavailable");
      }
    }
    void tick();
    const id = window.setInterval(() => void tick(), 300);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const selected = useMemo(
    () => state?.actors.find((actor) => actor.key === state.selectedKey) ?? null,
    [state],
  );

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "request failed");
    } finally {
      setBusy(false);
    }
  }

  const mode = state?.config.mode;
  const badge =
    mode === "real"
      ? "Real · Restate 1.8.2-actors"
      : mode === "inprocess"
        ? "In-process · simulated scheduler"
        : "Starting…";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 py-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-medium tracking-tight">Restate Durable Actors</h1>
            <p className="max-w-3xl text-xs text-muted-foreground">
              Crash-and-resume swarm playground. Each actor key has a sequential queue and a
              SQLite-compatible database. After a crash the handler runs again from its first line
              and skips steps already committed.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant={mode === "real" ? "default" : "secondary"} data-testid="mode-badge">
              {badge}
            </Badge>
            {state?.config.reason ? (
              <p className="max-w-sm text-right text-[11px] text-muted-foreground">{state.config.reason}</p>
            ) : null}
          </div>
        </div>
        {mode === "real" ? (
          <p className="text-[11px] text-muted-foreground">
            Crashes kill the worker process. Every attempt running in that process is interrupted
            and Restate retries each one from its committed steps.
          </p>
        ) : mode === "inprocess" ? (
          <p className="text-[11px] text-muted-foreground">
            In-process mode runs the same actor code through the library test host. Queueing,
            retries, and crash injection are simulated and are not Restate.
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground">Waiting for the control server to report the runtime mode.</p>
        )}
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Controls</CardTitle>
          <CardDescription>Start a small grid, crash one actor mid-step, or crash a wave.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs">
            Grid size
            <select
              className="h-8 border border-input bg-background px-2"
              value={gridSize}
              onChange={(event) => setGridSize(Number(event.target.value) as StartRequest["gridSize"])}
            >
              {GRID_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            Jobs per actor
            <select
              className="h-8 border border-input bg-background px-2"
              value={jobsPerActor}
              onChange={(event) => setJobsPerActor(Number(event.target.value) as StartRequest["jobsPerActor"])}
            >
              {JOB_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs">
            Step duration (ms)
            <input
              className="h-8 w-24 border border-input bg-background px-2"
              type="number"
              min={300}
              max={3000}
              step={100}
              value={stepMs}
              onChange={(event) => setStepMs(Number(event.target.value))}
            />
          </label>
          <Button
            data-testid="start-swarm"
            disabled={busy}
            onClick={() =>
              void run(() => post("/api/start", { gridSize, jobsPerActor, stepMs } satisfies StartRequest))
            }
          >
            Start swarm
          </Button>
          <Button
            data-testid="crash-wave"
            variant="destructive"
            disabled={busy || !state?.started}
            onClick={() => void run(() => post("/api/crash-wave"))}
          >
            Crash wave
          </Button>
          <Button
            data-testid="reset"
            variant="outline"
            disabled={busy}
            onClick={() => void run(() => post("/api/reset"))}
          >
            Reset
          </Button>
        </CardContent>
      </Card>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.8fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Actor grid</CardTitle>
            <CardDescription>
              Step cells show pending, running, committed on attempt N, or skipped on resume.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {(state?.actors ?? []).map((actor) => (
                <div
                  key={actor.key}
                  data-testid={`actor-${actor.key}`}
                  onClick={() => void post("/api/select", { key: actor.key })}
                  className={`flex cursor-pointer flex-col gap-2 border p-2 text-left ${
                    state?.selectedKey === actor.key ? "border-foreground" : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{actor.key}</span>
                    <Badge variant="outline">{statusLabel(actor)}</Badge>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {actor.steps.map((step) => (
                      <div
                        key={step.idx}
                        title={`${step.name}: ${step.status}${step.attempt ? ` · attempt ${step.attempt}` : ""}`}
                        className={`px-1 py-1 text-center text-[10px] leading-none ${cellClass(step.status)}`}
                      >
                        {step.status === "skipped" ? "skip" : step.status === "committed" ? `a${step.attempt}` : step.idx + 1}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[11px] text-muted-foreground">
                    <span>att {actor.attempt}</span>
                    <span>crash {actor.crashCount}</span>
                    <span>q {actor.queueDepth}</span>
                  </div>
                  <Button
                    size="xs"
                    variant="destructive"
                    data-testid={`crash-${actor.key}`}
                    disabled={busy || actor.status !== "running"}
                    onClick={(event) => {
                      event.stopPropagation();
                      void run(() => post(`/api/crash/${actor.key}`));
                    }}
                  >
                    Crash
                  </Button>
                </div>
              ))}
            </div>
            {!state?.started ? (
              <p className="mt-3 text-xs text-muted-foreground">Start the swarm to populate the grid.</p>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Inspector {selected ? `· ${selected.key}` : ""}</CardTitle>
              <CardDescription>Sequential queue and committed database rows for the selected actor.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="queue">
                <TabsList>
                  <TabsTrigger value="queue">Queue</TabsTrigger>
                  <TabsTrigger value="db">Database</TabsTrigger>
                </TabsList>
                <TabsContent value="queue" className="mt-3">
                  <table className="w-full text-left text-[11px]" data-testid="queue-table">
                    <thead>
                      <tr className="text-muted-foreground">
                        <th className="py-1">seq</th>
                        <th>handler</th>
                        <th>stage</th>
                        <th>status</th>
                        <th>attempts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(state?.queue ?? []).map((entry) => (
                        <tr key={`${entry.id}-${entry.sequence}`} className="border-t border-border">
                          <td className="py-1">{entry.sequence}</td>
                          <td>{entry.handler}</td>
                          <td>{entry.stage}</td>
                          <td>{entry.status}</td>
                          <td>{entry.attempts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {(state?.queue.length ?? 0) === 0 ? (
                    <p className="text-xs text-muted-foreground">No queue entries for this actor.</p>
                  ) : null}
                </TabsContent>
                <TabsContent value="db" className="mt-3 flex flex-col gap-3">
                  <DbTable
                    title="steps"
                    columns={["job", "idx", "name", "attempt"]}
                    rows={(state?.inspect?.steps ?? []).map((row) => [row.job, row.idx, row.name, row.attempt])}
                  />
                  <DbTable
                    title="attempts"
                    columns={["job", "attempt", "invocation"]}
                    rows={(state?.inspect?.attempts ?? []).map((row) => [row.job, row.attempt, row.invocation])}
                  />
                  <DbTable
                    title="events"
                    columns={["kind", "job", "idx", "attempt"]}
                    rows={(state?.inspect?.events ?? []).map((row) => [row.kind, row.job, row.idx, row.attempt])}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Event log</CardTitle>
              <CardDescription>Starts, commits, crashes, restarts, skips, and completions.</CardDescription>
            </CardHeader>
            <CardContent>
              <Separator className="mb-2" />
              <ol className="flex max-h-72 flex-col gap-1 overflow-auto text-[11px]" data-testid="event-log">
                {(state?.events ?? []).map((event) => (
                  <li key={event.id}>
                    <span className="text-muted-foreground">{new Date(event.at).toLocaleTimeString()}</span>{" "}
                    <span className="font-medium">{event.kind}</span>
                    {event.key ? ` · ${event.key}` : ""}
                    {event.attempt ? ` · attempt ${event.attempt}` : ""} · {event.message}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}

function DbTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}) {
  return (
    <div>
      <p className="mb-1 font-medium">{title}</p>
      <table className="w-full text-left text-[11px]" data-testid={`db-${title}`}>
        <thead>
          <tr className="text-muted-foreground">
            {columns.map((column) => (
              <th key={column} className="py-1">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${title}-${index}`} className="border-t border-border">
              {row.map((cell, cellIndex) => (
                <td key={`${title}-${index}-${cellIndex}`} className="py-1">
                  {String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
