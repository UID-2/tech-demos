import { useEffect, useMemo, useState } from "react";
import { GraphView } from "@/components/GraphView";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchState,
  mergeBranch,
  postState,
  previewMerge,
  runAgentAll,
  runAgentStep,
  runParallel,
  searchLedger,
} from "./api.ts";
import { fieldChanges, formatMicros, shortCommit } from "./lib/diff.ts";
import type { LedgerState, MergeResult, SearchHit, SearchScope } from "./types.ts";

export default function App() {
  const [branch, setBranch] = useState("main");
  const [state, setState] = useState<LedgerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("timeout");
  const [scope, setScope] = useState<SearchScope>("tickets");
  const [onlyMatches, setOnlyMatches] = useState(true);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [preview, setPreview] = useState<MergeResult | null>(null);

  async function refresh(nextBranch = branch) {
    const next = await fetchState(nextBranch);
    setState(next);
    setBranch(next.selectedBranch);
  }

  useEffect(() => {
    refresh("main").catch((err: unknown) => {
      setError(err instanceof Error ? err.message : String(err));
    });
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const agentBranches = useMemo(
    () => state?.branches.filter((entry) => entry.name !== "main") ?? [],
    [state],
  );

  if (!state) {
    return (
      <main className="mx-auto flex min-h-svh max-w-6xl items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">{error ?? "Loading ledger…"}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-4 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1">
          <h1 className="text-lg font-medium">Omnigraph Agent Ledger</h1>
          <p className="max-w-2xl text-xs text-muted-foreground">
            Parallel agent branches write tickets, specs, and runs on a local Omnigraph graph. Diff,
            search, and merge stay on the selected branch.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 md:items-end">
          <Badge data-testid="mode-badge" variant={state.config.mode === "real" ? "default" : "secondary"}>
            {state.config.badge}
          </Badge>
          {state.config.reason ? (
            <p className="max-w-sm text-right text-xs text-muted-foreground">{state.config.reason}</p>
          ) : null}
        </div>
      </header>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Engine error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Branches</CardTitle>
          <CardDescription>Start the three agent branches off main, then switch the graph view.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button
              data-testid="start-agents"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setState(await postState("/api/agents/start", branch));
                })
              }
            >
              Start agents
            </Button>
            <Button
              data-testid="run-parallel"
              variant="secondary"
              disabled={busy || !state.agentsStarted}
              onClick={() =>
                run(async () => {
                  setState(await runParallel(branch));
                })
              }
            >
              Run all agents in parallel
            </Button>
            <Button
              data-testid="reset-ledger"
              variant="outline"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setHits([]);
                  setPreview(null);
                  setState(await postState("/api/reset", "main"));
                  setBranch("main");
                })
              }
            >
              Reset ledger
            </Button>
          </div>
          <div className="grid gap-2 md:grid-cols-4">
            {state.branches.map((entry) => (
              <button
                key={entry.name}
                type="button"
                data-testid={`branch-${entry.name}`}
                onClick={() =>
                  run(async () => {
                    setBranch(entry.name);
                    setHits([]);
                    await refresh(entry.name);
                  })
                }
                className={`border px-3 py-2 text-left text-xs ${
                  entry.name === state.selectedBranch ? "border-foreground bg-muted" : "border-border"
                }`}
              >
                <div className="font-medium">{entry.name}</div>
                <div className="text-muted-foreground">head {shortCommit(entry.head)}</div>
                <div className="text-muted-foreground">updated {formatMicros(entry.updatedAt)}</div>
                <div className="text-muted-foreground">{entry.mergeState}</div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {state.agents.map((agent) => (
          <Card key={agent.id}>
            <CardHeader>
              <CardTitle>{agent.name}</CardTitle>
              <CardDescription>
                {agent.branch} · step {agent.nextStep}/{agent.totalSteps}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  data-testid={`step-${agent.id}`}
                  disabled={busy || !state.agentsStarted || agent.done}
                  onClick={() =>
                    run(async () => {
                      setState(await runAgentStep(agent.id, agent.branch));
                      setBranch(agent.branch);
                    })
                  }
                >
                  Run next step
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid={`run-all-${agent.id}`}
                  disabled={busy || !state.agentsStarted || agent.done}
                  onClick={() =>
                    run(async () => {
                      setState(await runAgentAll(agent.id, agent.branch));
                      setBranch(agent.branch);
                    })
                  }
                >
                  Run all steps
                </Button>
              </div>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {agent.log.length === 0 ? <li>No steps yet.</li> : null}
                {agent.log.map((entry) => (
                  <li key={`${entry.agent}-${entry.step}`}>
                    {entry.step}. {entry.title}: {entry.detail}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Graph · {state.selectedBranch}</CardTitle>
            <CardDescription>Nodes changed on this branch are highlighted from the branch diff.</CardDescription>
          </CardHeader>
          <CardContent>
            <GraphView nodes={state.graph.nodes} edges={state.graph.edges} diff={state.diff} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Diff into main</CardTitle>
            <CardDescription>
              {state.selectedBranch === "main"
                ? "Select an agent branch to see its changes against the merge base."
                : `branch diff "${state.selectedBranch}" into main`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {state.diff.length === 0 ? (
              <p className="text-xs text-muted-foreground">No changes on this branch.</p>
            ) : (
              <ul className="space-y-2">
                {state.diff.map((row) => (
                  <li key={`${row.kind}-${row.id}-${row.op}`} className="border border-border p-2 text-xs">
                    <div className="font-medium">
                      {row.op} {row.type} {row.id}
                    </div>
                    <div className="mt-1 break-words text-muted-foreground">
                      {fieldChanges(row)
                        .map((change) => `${change.field}: ${change.before} → ${change.after}`)
                        .join("; ")}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Search</CardTitle>
            <CardDescription>Combined graph traversal and BM25 on {state.selectedBranch}.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid gap-2 md:grid-cols-[1fr_180px_auto]">
              <Input
                data-testid="search-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="timeout"
              />
              <Select value={scope} onValueChange={(value) => setScope(value as SearchScope)}>
                <SelectTrigger data-testid="search-scope" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tickets">All tickets</SelectItem>
                  <SelectItem value="spec">Tickets linked to a spec</SelectItem>
                  <SelectItem value="run">Tickets worked on by a run</SelectItem>
                </SelectContent>
              </Select>
              <Button
                data-testid="search-run"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    setHits(
                      await searchLedger({
                        branch: state.selectedBranch,
                        q: query,
                        scope,
                        onlyMatches,
                      }),
                    );
                  })
                }
              >
                Search
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="only-matches"
                checked={onlyMatches}
                onCheckedChange={setOnlyMatches}
                data-testid="search-only-matches"
              />
              <Label htmlFor="only-matches">Only text matches</Label>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Via</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-muted-foreground">
                      No search results yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  hits.map((hit) => (
                    <TableRow key={`${hit.ticket}-${hit.spec ?? ""}-${hit.run ?? ""}`}>
                      <TableCell>{hit.ticket}</TableCell>
                      <TableCell>{hit.title}</TableCell>
                      <TableCell>{hit.score.toFixed(3)}</TableCell>
                      <TableCell>{hit.spec ?? hit.run ?? "ticket"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Merge</CardTitle>
            <CardDescription>Preview a dry run, then merge an agent branch into main.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Button
                data-testid="stage-conflict"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    setPreview(null);
                    setState(await postState("/api/conflict/stage", "agent/fixer"));
                    setBranch("agent/fixer");
                  })
                }
              >
                Stage conflict
              </Button>
            </div>
            {agentBranches.map((entry) => (
              <div key={entry.name} className="flex flex-wrap items-center gap-2 border border-border p-2">
                <span className="min-w-28 text-xs font-medium">{entry.name}</span>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid={`preview-${entry.name}`}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const response = await previewMerge(entry.name);
                      setPreview(response.result);
                      setState(response.state);
                    })
                  }
                >
                  Preview merge
                </Button>
                <Button
                  size="sm"
                  data-testid={`merge-${entry.name}`}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const response = await mergeBranch(entry.name);
                      setPreview(response.result);
                      setState(await fetchState("main"));
                      setBranch("main");
                    })
                  }
                >
                  Merge into main
                </Button>
              </div>
            ))}
            {preview && preview.code !== "conflict" ? (
              <Alert data-testid="merge-result">
                <AlertTitle>{preview.dryRun ? `Preview: ${preview.outcome}` : `Merged: ${preview.outcome}`}</AlertTitle>
                <AlertDescription>
                  {preview.source} → {preview.target}
                </AlertDescription>
              </Alert>
            ) : null}
            {state.lastConflict || preview?.code === "conflict" ? (
              <Alert variant="destructive" data-testid="conflict-card">
                <AlertTitle>Merge refused · divergent_update</AlertTitle>
                <AlertDescription>
                  {(state.lastConflict ?? preview)?.error}. Conflicting ticket{" "}
                  {(state.lastConflict ?? preview)?.merge_conflicts?.map((conflict) => conflict.entity_id).join(", ")}.
                </AlertDescription>
              </Alert>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
