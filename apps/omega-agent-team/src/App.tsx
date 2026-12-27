import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  askMemory,
  durableAction,
  getDurable,
  getLog,
  getMemory,
  getMode,
  getRun,
  putMemory,
  runCrew,
  runTeam,
  type DemoMode,
  type ModeStatus,
} from "./api.ts";

type TeamResult = {
  runId: string;
  badge: string;
  goal: string;
  logs: string[];
  members: Array<{ id: string; name: string; capabilities: string }>;
  rootAssignments: Array<{ memberId: string; subtaskId: string }>;
  helperAssignments: Array<{ memberId: string; subtaskId: string }>;
  firstAnswer: string;
  rejection: { reason: string } | null;
  helperTeam: { toldWhy: boolean; goal: string } | null;
  accepted: { cause: string; evidence: string; fix: string } | null;
};

type DebuggerRun = {
  id: string;
  kind: string;
  badge: string;
  events: Array<{ sequence: number; kind: string; summary: string; source: string }>;
};

export default function App() {
  const [modeStatus, setModeStatus] = useState<ModeStatus | null>(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [team, setTeam] = useState<TeamResult | null>(null);
  const [crew, setCrew] = useState<Record<string, unknown> | null>(null);
  const [memory, setMemory] = useState<Record<string, unknown> | null>(null);
  const [askResult, setAskResult] = useState<Record<string, unknown> | null>(null);
  const [durable, setDurable] = useState<Record<string, unknown> | null>(null);
  const [debuggerRun, setDebuggerRun] = useState<DebuggerRun | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [log, setLog] = useState<Array<{ at: string; mode: string; message: string }>>([]);
  const [memoryUser, setMemoryUser] = useState("ada");
  const [memoryText, setMemoryText] = useState("Ada prefers aisle seats.");
  const [question, setQuestion] = useState("Which seats do I like?");
  const currentRow = useRef<HTMLLIElement | null>(null);

  const mode: DemoMode = live ? "live" : "local";
  const badge = live && modeStatus?.liveAvailable && modeStatus.liveModel
    ? `Live · ${modeStatus.liveModel}`
    : "Local models · real Omega 1.8.3";

  async function refreshLog() {
    const next = await getLog();
    setLog(next.entries);
  }

  useEffect(() => {
    void getMode()
      .then(setModeStatus)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
    void getMemory().then(setMemory).catch(() => undefined);
    void getDurable().then(setDurable).catch(() => undefined);
  }, []);

  useEffect(() => {
    currentRow.current?.scrollIntoView({ block: "nearest" });
  }, [step, debuggerRun]);

  useEffect(() => {
    if (!playing || !debuggerRun) return;
    if (step >= debuggerRun.events.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStep((value) => value + 1), 450);
    return () => window.clearTimeout(timer);
  }, [playing, step, debuggerRun]);

  const currentEvent = debuggerRun?.events[step];
  const assignmentFor = useMemo(() => {
    const map = new Map<string, string>();
    for (const assignment of team?.rootAssignments ?? []) {
      map.set(assignment.memberId, assignment.subtaskId);
    }
    return map;
  }, [team]);

  async function withBusy(label: string, work: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try {
      await work();
      await refreshLog();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function loadDebugger(runId: string, preferKind?: string) {
    const run = (await getRun(runId)) as DebuggerRun;
    setDebuggerRun(run);
    const preferred = preferKind
      ? run.events.findIndex((event) => event.kind === preferKind)
      : 0;
    setStep(preferred >= 0 ? preferred : 0);
    setPlaying(false);
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b px-4 py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Omega incident team room</p>
            <h1 className="text-lg font-medium">Checkout outage, verified by the real runtime</h1>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              {modeStatus?.note ??
                "model replies come from deterministic local stand-ins; orchestration, verification, memory, traces and recovery are the real Omega runtime"}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 md:items-end">
            <Badge data-testid="mode-badge">{badge}</Badge>
            <div className="flex items-center gap-2">
              <Switch
                id="live-mode"
                data-testid="live-toggle"
                checked={live}
                onCheckedChange={setLive}
                disabled={!modeStatus?.liveAvailable}
              />
              <Label htmlFor="live-mode">Live model</Label>
            </div>
            {!modeStatus?.liveAvailable && (
              <p className="max-w-xs text-xs text-muted-foreground" data-testid="live-reason">
                {modeStatus?.liveDisabledReason ?? "Live mode is unavailable"}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-2">
        {modeStatus?.omegaLoadError && (
          <Alert variant="destructive" className="lg:col-span-2">
            <AlertTitle>Omega failed to load</AlertTitle>
            <AlertDescription>{modeStatus.omegaLoadError}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive" className="lg:col-span-2" data-testid="error-banner">
            <AlertTitle>Request failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Incident team</CardTitle>
            <CardDescription>
              SRE, Reviewer and Developer investigate why checkout returns 500 since 14:05.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-xs" data-testid="team-goal">
              Goal: {team?.goal ?? "Find why checkout returns 500 since 14:05"}
            </p>
            <pre className="overflow-x-auto bg-muted p-2 text-[11px] leading-5">
              {(team?.logs ?? [
                "14:02:10 db pool 41/100 connections in use",
                "14:04:51 deploy d-4812 set PAYMENT_TIMEOUT_MS=0",
                "14:05:02 api POST /checkout 500: payment call timed out after 0 ms",
                "14:05:03 api POST /checkout 500: payment call timed out after 0 ms",
                "14:05:40 db pool 97/100 connections in use",
              ]).join("\n")}
            </pre>
            <div className="grid gap-2 md:grid-cols-3">
              {(team?.members ?? [
                { id: "sre", name: "SRE", capabilities: "gathers the logs and explores the incident" },
                { id: "reviewer", name: "Reviewer", capabilities: "reviews the evidence for correctness" },
                { id: "dev", name: "Developer", capabilities: "implements the fix based on the findings" },
              ]).map((member) => (
                <div key={member.id} className="border p-2" data-testid={`member-${member.id}`}>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-muted-foreground">{member.capabilities}</p>
                  <p className="mt-1">Subtask: {assignmentFor.get(member.id) ?? "waiting"}</p>
                </div>
              ))}
            </div>
            <Button
              data-testid="run-team"
              disabled={busy !== null}
              onClick={() =>
                void withBusy("team", async () => {
                  const result = (await runTeam(mode)) as TeamResult;
                  setTeam(result);
                  await loadDebugger(result.runId, "agent.society.expanded");
                })
              }
            >
              {busy === "team" ? "Running incident team…" : "Run incident team"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Verification lane</CardTitle>
            <CardDescription>The check is yours, not the model's.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2" data-testid="verification-lane">
            <p>First answer: {team?.firstAnswer || "—"}</p>
            <p data-testid="rejection-reason">
              Check: {team?.rejection ? `rejected, ${team.rejection.reason}` : "—"}
            </p>
            <p data-testid="helper-team">
              Helper team:{" "}
              {team?.helperTeam
                ? `${team.helperTeam.toldWhy ? "grown, told why" : "grown"} · ${team.helperAssignments
                    .map((assignment) => `${assignment.memberId} (${assignment.subtaskId})`)
                    .join(", ")}`
                : "—"}
            </p>
            <Separator />
            <p data-testid="accepted-cause">Accepted cause: {team?.accepted?.cause || "—"}</p>
            <p data-testid="accepted-evidence">Evidence quote: {team?.accepted?.evidence || "—"}</p>
            <p data-testid="accepted-fix">Fix: {team?.accepted?.fix || "—"}</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Step debugger</CardTitle>
            <CardDescription>
              Replay of recorded events from the selected run. Society events and FileTraceSink traces stay in order.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                data-testid="debugger-prev"
                disabled={!debuggerRun || step === 0}
                onClick={() => setStep((value) => Math.max(0, value - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                data-testid="debugger-next"
                disabled={!debuggerRun || step >= (debuggerRun.events.length - 1)}
                onClick={() => setStep((value) => Math.min((debuggerRun?.events.length ?? 1) - 1, value + 1))}
              >
                Next
              </Button>
              <Button
                data-testid="debugger-play"
                disabled={!debuggerRun}
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? "Pause" : "Play"}
              </Button>
              <Badge variant="outline">
                {debuggerRun ? `${step + 1} / ${debuggerRun.events.length}` : "no run"}
              </Badge>
            </div>
            <div className="border p-3" data-testid="debugger-current">
              {currentEvent ? (
                <>
                  <p className="font-medium">{currentEvent.kind}</p>
                  <p className="text-muted-foreground">{currentEvent.summary}</p>
                </>
              ) : (
                <p className="text-muted-foreground">Run the incident team to record events.</p>
              )}
            </div>
            <ScrollArea className="h-48 border">
              <ol className="p-2">
                {(debuggerRun?.events ?? []).map((event, index) => (
                  <li
                    key={`${event.sequence}-${event.kind}-${index}`}
                    ref={index === step ? currentRow : undefined}
                    className={index === step ? "bg-muted px-2 py-1" : "px-2 py-1"}
                  >
                    {index + 1}. {event.kind} · {event.summary}
                  </li>
                ))}
              </ol>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Crew + tool</CardTitle>
            <CardDescription>Researcher calls lookup_fact, then Writer uses that research.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button
              data-testid="run-crew"
              disabled={busy !== null}
              onClick={() =>
                void withBusy("crew", async () => {
                  const result = await runCrew(mode);
                  setCrew(result);
                  if (typeof result.runId === "string") await loadDebugger(result.runId);
                })
              }
            >
              {busy === "crew" ? "Running crew…" : "Run crew"}
            </Button>
            <div className="flex flex-col gap-1" data-testid="crew-result">
              {crew ? (
                <>
                  <p>
                    Tool call: lookup_fact{" "}
                    {JSON.stringify(
                      Array.isArray(crew.toolCalls) ? (crew.toolCalls as Array<{ topic: string }>)[0] : null,
                    )}
                  </p>
                  <p>Writer output: {String(crew.output ?? "")}</p>
                  <p>Trace: {Array.isArray(crew.traceKinds) ? (crew.traceKinds as string[]).join(", ") : ""}</p>
                </>
              ) : (
                <p>No crew run yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Memory</CardTitle>
            <CardDescription>FileMemoryStore isolation: ada recalls her fact, bob does not.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid gap-2 md:grid-cols-2">
              <div>
                <Label htmlFor="memory-user">User</Label>
                <Input
                  id="memory-user"
                  data-testid="memory-user"
                  value={memoryUser}
                  onChange={(event) => setMemoryUser(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="memory-text">Memory</Label>
                <Input
                  id="memory-text"
                  data-testid="memory-text"
                  value={memoryText}
                  onChange={(event) => setMemoryText(event.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                data-testid="store-memory"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("memory", async () => {
                    setMemory(await putMemory(memoryUser, memoryText));
                  })
                }
              >
                Store memory
              </Button>
              <Button
                variant="outline"
                data-testid="ask-ada"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("ask", async () => {
                    const result = await askMemory("ada", question, mode);
                    setAskResult(result);
                    setMemory(await getMemory());
                    if (typeof result.runId === "string") await loadDebugger(result.runId);
                  })
                }
              >
                Ask as ada
              </Button>
              <Button
                variant="outline"
                data-testid="ask-bob"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("ask", async () => {
                    const result = await askMemory("bob", question, mode);
                    setAskResult(result);
                    setMemory(await getMemory());
                    if (typeof result.runId === "string") await loadDebugger(result.runId);
                  })
                }
              >
                Ask as bob
              </Button>
            </div>
            <Input
              data-testid="memory-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
            <p data-testid="memories-recalled">
              memoriesRecalled:{" "}
              {Array.isArray(askResult?.memoriesRecalled)
                ? (askResult?.memoriesRecalled as string[]).join(", ") || "(none)"
                : "—"}
            </p>
            <div className="flex flex-col gap-1" data-testid="memory-state">
              <p>list("user"):</p>
              <ul>
                {Array.isArray(memory?.records)
                  ? (memory?.records as Array<{ ownerId?: string; content: string }>).map((record, index) => (
                      <li key={`${record.ownerId}-${index}`}>
                        {record.ownerId}: {record.content}
                      </li>
                    ))
                  : <li>No records yet.</li>}
              </ul>
              <p>listOperations():</p>
              <ul>
                {Array.isArray(memory?.operations)
                  ? (memory?.operations as Array<{ kind: string; memoryId?: string }>).map((operation, index) => (
                      <li key={`${operation.kind}-${index}`}>
                        {operation.kind} {operation.memoryId ?? ""}
                      </li>
                    ))
                  : <li>No operations yet.</li>}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Durable runs</CardTitle>
            <CardDescription>
              Submit a job, start a child worker, crash it with SIGKILL, then recover with dispatchNext.
              Stale recovery re-sends the in-flight model turn.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Button
                data-testid="durable-submit"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("durable", async () => {
                    setDurable(await durableAction("submit", mode));
                  })
                }
              >
                Submit job
              </Button>
              <Button
                variant="outline"
                data-testid="durable-start"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("durable", async () => {
                    setDurable(await durableAction("start"));
                  })
                }
              >
                Start worker
              </Button>
              <Button
                variant="destructive"
                data-testid="durable-crash"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("durable", async () => {
                    setDurable(await durableAction("crash"));
                  })
                }
              >
                Crash worker
              </Button>
              <Button
                data-testid="durable-recover"
                disabled={busy !== null}
                onClick={() =>
                  void withBusy("durable", async () => {
                    setDurable(await durableAction("recover"));
                  })
                }
              >
                Recover
              </Button>
            </div>
            <div className="flex flex-col gap-1" data-testid="durable-state">
              {durable ? (
                <>
                  <p>Status: {String((durable.run as { status?: string } | undefined)?.status ?? "none")}</p>
                  <p>Worker alive: {String(durable.workerAlive ?? false)}</p>
                  <p>
                    recoveredAt:{" "}
                    {String((durable.run as { recoveredAt?: string } | undefined)?.recoveredAt ?? "—")}
                  </p>
                  <p>
                    previousStatus:{" "}
                    {String((durable.run as { previousStatus?: string } | undefined)?.previousStatus ?? "—")}
                  </p>
                  <p>Output: {String((durable.run as { output?: string } | undefined)?.output ?? "—")}</p>
                </>
              ) : (
                <p>No durable job yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Event log</CardTitle>
            <CardDescription>Each entry is tagged with the mode that ran.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-1" data-testid="event-log">
              {log.map((entry) => (
                <li key={`${entry.at}-${entry.message}`}>
                  [{entry.mode}] {entry.message}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
