import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AGENTS, AGENT_BRANCHES, agentById, conflictWrites, type AgentOp } from "./agents.ts";
import { searchQueryName } from "./search.ts";
import type {
  AgentId,
  AgentLaneState,
  AgentStepLog,
  BranchDetail,
  DiffRow,
  DiffSide,
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  LedgerState,
  MergeResult,
  ModeConfig,
  SearchHit,
  SearchScope,
} from "./types.ts";

const appRoot = new URL("..", import.meta.url).pathname;

type BranchStore = {
  name: string;
  from: string | null;
  fromCommitId: string | null;
  createdAt: number;
  updatedAt: number;
  head: string;
  graph: GraphSnapshot;
  base: GraphSnapshot;
};

function cloneGraph(graph: GraphSnapshot): GraphSnapshot {
  return {
    nodes: graph.nodes.map((node) => ({ ...node, data: { ...node.data } })),
    edges: graph.edges.map((edge) => ({ ...edge, data: { ...edge.data } })),
  };
}

function nowMicros(): number {
  return Date.now() * 1000;
}

function commitId(label: string): string {
  return `mock.${label}.${crypto.randomUUID()}`;
}

function loadSeed(): GraphSnapshot {
  const text = readFileSync(join(appRoot, "graph", "seed.jsonl"), "utf8");
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const row = JSON.parse(trimmed) as Record<string, unknown>;
    if (typeof row.edge === "string") {
      edges.push({
        id: `edge-${row.edge}-${row.from}-${row.to}`,
        type: row.edge,
        from: String(row.from),
        to: String(row.to),
        data: {},
      });
    } else if (typeof row.type === "string") {
      const data = (row.data ?? {}) as Record<string, unknown>;
      nodes.push({ id: String(data.slug), type: row.type, data: { ...data } });
    }
  }
  return { nodes, edges };
}

function nodeKey(node: GraphNode): string {
  return `${node.type}:${node.id}`;
}

function edgeKey(edge: GraphEdge): string {
  return `${edge.type}:${edge.from}:${edge.to}`;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1);
}

function overlapScore(body: string, query: string): number {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return 0;
  const bodyTokens = new Set(tokenize(body));
  let hits = 0;
  for (const token of queryTokens) {
    if (bodyTokens.has(token)) hits += 1;
  }
  return hits / queryTokens.length;
}

function diffGraphs(base: GraphSnapshot, current: GraphSnapshot): DiffRow[] {
  const rows: DiffRow[] = [];
  const baseNodes = new Map(base.nodes.map((node) => [nodeKey(node), node]));
  const currentNodes = new Map(current.nodes.map((node) => [nodeKey(node), node]));
  for (const [key, node] of currentNodes) {
    const previous = baseNodes.get(key);
    if (!previous) {
      rows.push({
        kind: "node",
        type: node.type,
        id: node.id,
        op: "insert",
        before: null,
        after: { properties: { ...node.data } },
      });
    } else if (JSON.stringify(previous.data) !== JSON.stringify(node.data)) {
      rows.push({
        kind: "node",
        type: node.type,
        id: node.id,
        op: "update",
        before: { properties: { ...previous.data } },
        after: { properties: { ...node.data } },
      });
    }
  }
  for (const [key, node] of baseNodes) {
    if (!currentNodes.has(key)) {
      rows.push({
        kind: "node",
        type: node.type,
        id: node.id,
        op: "delete",
        before: { properties: { ...node.data } },
        after: null,
      });
    }
  }

  const baseEdges = new Map(base.edges.map((edge) => [edgeKey(edge), edge]));
  const currentEdges = new Map(current.edges.map((edge) => [edgeKey(edge), edge]));
  for (const [key, edge] of currentEdges) {
    if (!baseEdges.has(key)) {
      rows.push({
        kind: "edge",
        type: edge.type,
        id: edge.id,
        op: "insert",
        before: null,
        after: { properties: { ...edge.data }, endpoints: { from: edge.from, to: edge.to } },
      });
    }
  }
  for (const [key, edge] of baseEdges) {
    if (!currentEdges.has(key)) {
      rows.push({
        kind: "edge",
        type: edge.type,
        id: edge.id,
        op: "delete",
        before: { properties: { ...edge.data }, endpoints: { from: edge.from, to: edge.to } },
        after: null,
      });
    }
  }
  return rows;
}

function sideProperties(side: DiffSide | null): Record<string, unknown> {
  return side?.properties ?? {};
}

export class MockEngine {
  readonly mode = "mock" as const;
  private branches = new Map<string, BranchStore>();
  private agentsStarted = false;
  private lastMerge: MergeResult | null = null;
  private lastConflict: MergeResult | null = null;
  private readonly mergedBranches = new Set<string>();
  private readonly stepIndex: Record<AgentId, number> = { triage: 0, fixer: 0, docs: 0 };
  private readonly logs: Record<AgentId, AgentStepLog[]> = { triage: [], fixer: [], docs: [] };

  constructor(private readonly reason: string) {}

  config(): ModeConfig {
    return {
      mode: "mock",
      version: null,
      badge: "Mock · simulated",
      reason: this.reason,
    };
  }

  async reset(): Promise<void> {
    const graph = loadSeed();
    const head = commitId("main");
    const stamp = nowMicros();
    this.branches = new Map([
      [
        "main",
        {
          name: "main",
          from: null,
          fromCommitId: null,
          createdAt: stamp,
          updatedAt: stamp,
          head,
          graph,
          base: cloneGraph(graph),
        },
      ],
    ]);
    this.agentsStarted = false;
    this.lastMerge = null;
    this.lastConflict = null;
    this.mergedBranches.clear();
    this.stepIndex.triage = 0;
    this.stepIndex.fixer = 0;
    this.stepIndex.docs = 0;
    this.logs.triage = [];
    this.logs.fixer = [];
    this.logs.docs = [];
  }

  private requireBranch(name: string): BranchStore {
    const branch = this.branches.get(name);
    if (!branch) throw new Error(`Unknown branch ${name}`);
    return branch;
  }

  async startAgents(): Promise<void> {
    const main = this.requireBranch("main");
    const stamp = nowMicros();
    for (const name of AGENT_BRANCHES) {
      if (this.branches.has(name)) continue;
      this.branches.set(name, {
        name,
        from: "main",
        fromCommitId: main.head,
        createdAt: stamp,
        updatedAt: stamp,
        head: commitId(name),
        graph: cloneGraph(main.graph),
        base: cloneGraph(main.graph),
      });
    }
    this.agentsStarted = true;
    this.mergedBranches.clear();
  }

  async listBranches(): Promise<BranchDetail[]> {
    return [...this.branches.values()].map((branch) => ({
      name: branch.name,
      head: branch.head,
      from: branch.from,
      fromCommitId: branch.fromCommitId,
      createdAt: branch.createdAt,
      updatedAt: branch.updatedAt,
      mergeState: "idle",
    }));
  }

  async exportGraph(branch: string): Promise<GraphSnapshot> {
    return cloneGraph(this.requireBranch(branch).graph);
  }

  async diff(branch: string): Promise<DiffRow[]> {
    if (branch === "main") return [];
    const store = this.requireBranch(branch);
    return diffGraphs(store.base, store.graph);
  }

  async search(options: {
    branch: string;
    q: string;
    scope: SearchScope;
    onlyMatches: boolean;
  }): Promise<SearchHit[]> {
    searchQueryName(options.scope, options.onlyMatches);
    const graph = this.requireBranch(options.branch).graph;
    const tickets = graph.nodes.filter((node) => node.type === "Ticket");
    const hits: SearchHit[] = [];

    const consider = (ticket: GraphNode, extra: Partial<SearchHit>) => {
      const body = String(ticket.data.body ?? "");
      const score = overlapScore(body, options.q);
      if (options.onlyMatches && score <= 0) return;
      hits.push({
        ticket: ticket.id,
        title: String(ticket.data.title ?? ""),
        status: String(ticket.data.status ?? ""),
        score,
        ...extra,
      });
    };

    switch (options.scope) {
      case "tickets":
        for (const ticket of tickets) consider(ticket, {});
        break;
      case "spec":
        for (const edge of graph.edges.filter((entry) => entry.type === "Specifies")) {
          const ticket = tickets.find((node) => node.id === edge.to);
          if (ticket) consider(ticket, { spec: edge.from });
        }
        break;
      case "run":
        for (const edge of graph.edges.filter((entry) => entry.type === "WorksOn")) {
          const ticket = tickets.find((node) => node.id === edge.to);
          if (ticket) consider(ticket, { run: edge.from });
        }
        break;
      default: {
        const exhaustive: never = options.scope;
        throw new Error(`Unhandled search scope: ${exhaustive}`);
      }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 10);
  }

  private applyOp(graph: GraphSnapshot, op: AgentOp): void {
    if (op.kind === "load") {
      for (const record of op.records) {
        if (typeof record.edge === "string") {
          const from = String(record.from);
          const to = String(record.to);
          const exists = graph.edges.some(
            (edge) => edge.type === record.edge && edge.from === from && edge.to === to,
          );
          if (!exists) {
            graph.edges.push({
              id: `edge-${record.edge}-${from}-${to}`,
              type: record.edge,
              from,
              to,
              data: {},
            });
          }
        } else if (typeof record.type === "string") {
          const data = (record.data ?? {}) as Record<string, unknown>;
          const id = String(data.slug);
          const existing = graph.nodes.find((node) => node.type === record.type && node.id === id);
          if (existing) existing.data = { ...existing.data, ...data };
          else graph.nodes.push({ id, type: record.type, data: { ...data } });
        }
      }
      return;
    }

    const params = op.params;
    switch (op.name) {
      case "insert_run": {
        const id = String(params.slug);
        const data = {
          slug: id,
          agent: params.agent,
          state: params.state,
          summary: params.summary,
        };
        const existing = graph.nodes.find((node) => node.type === "AgentRun" && node.id === id);
        if (existing) existing.data = data;
        else graph.nodes.push({ id, type: "AgentRun", data });
        break;
      }
      case "insert_works_on": {
        const from = String(params.run);
        const to = String(params.ticket);
        if (!graph.edges.some((edge) => edge.type === "WorksOn" && edge.from === from && edge.to === to)) {
          graph.edges.push({
            id: `edge-WorksOn-${from}-${to}`,
            type: "WorksOn",
            from,
            to,
            data: {},
          });
        }
        break;
      }
      case "insert_spec": {
        const id = String(params.slug);
        graph.nodes.push({
          id,
          type: "Spec",
          data: { slug: id, title: params.title, body: params.body },
        });
        break;
      }
      case "insert_specifies": {
        const from = String(params.spec);
        const to = String(params.ticket);
        graph.edges.push({
          id: `edge-Specifies-${from}-${to}`,
          type: "Specifies",
          from,
          to,
          data: {},
        });
        break;
      }
      case "set_ticket_status": {
        const ticket = graph.nodes.find((node) => node.type === "Ticket" && node.id === params.slug);
        if (!ticket) throw new Error(`Missing ticket ${String(params.slug)}`);
        ticket.data.status = params.status;
        break;
      }
      case "set_ticket_status_priority": {
        const ticket = graph.nodes.find((node) => node.type === "Ticket" && node.id === params.slug);
        if (!ticket) throw new Error(`Missing ticket ${String(params.slug)}`);
        ticket.data.status = params.status;
        ticket.data.priority = params.priority;
        break;
      }
      case "set_run_state": {
        const run = graph.nodes.find((node) => node.type === "AgentRun" && node.id === params.slug);
        if (!run) throw new Error(`Missing run ${String(params.slug)}`);
        run.data.state = params.state;
        run.data.summary = params.summary;
        break;
      }
      default:
        throw new Error(`Mock engine does not implement mutation ${op.name}`);
    }
  }

  private touch(branch: BranchStore): void {
    branch.updatedAt = nowMicros();
    branch.head = commitId(branch.name);
  }

  async previewMerge(branch: string): Promise<MergeResult> {
    return this.mergeInternal(branch, true);
  }

  async merge(branch: string): Promise<MergeResult> {
    const result = await this.mergeInternal(branch, false);
    this.lastMerge = result;
    if (!result.code) this.mergedBranches.add(branch);
    if (result.code === "conflict") this.lastConflict = result;
    else this.lastConflict = null;
    return result;
  }

  private async mergeInternal(branchName: string, dryRun: boolean): Promise<MergeResult> {
    const source = this.requireBranch(branchName);
    const main = this.requireBranch("main");
    if (source.head === main.head || JSON.stringify(source.graph) === JSON.stringify(main.graph)) {
      return {
        source: branchName,
        target: "main",
        outcome: "already_up_to_date",
        dryRun,
        commitId: null,
      };
    }

    const sourceDiff = diffGraphs(source.base, source.graph);
    const mainDiff = diffGraphs(source.base, main.graph);
    const conflicts = [];
    for (const change of sourceDiff) {
      const other = mainDiff.find((entry) => entry.kind === change.kind && entry.id === change.id && entry.type === change.type);
      if (!other) continue;
      const same =
        JSON.stringify(sideProperties(change.after)) === JSON.stringify(sideProperties(other.after)) &&
        JSON.stringify(change.after?.endpoints ?? null) === JSON.stringify(other.after?.endpoints ?? null);
      if (!same) {
        conflicts.push({
          entity_kind: change.kind,
          type_name: change.type,
          entity_id: change.id,
          kind: "divergent_update",
          message: `divergent update for id '${change.id}'`,
        });
      }
    }
    if (conflicts.length > 0) {
      const ticket = conflicts[0]?.entity_id ?? "";
      return {
        source: branchName,
        target: "main",
        dryRun,
        error: `merge conflicts: node type 'Ticket', entity id '${ticket}' (divergent_update)`,
        code: "conflict",
        merge_conflicts: conflicts,
      };
    }

    const outcome = mainDiff.length === 0 ? "fast_forward" : "merged";
    if (!dryRun) {
      const next = cloneGraph(main.graph);
      for (const change of sourceDiff) {
        if (change.kind === "node") {
          if (change.op === "delete") {
            next.nodes = next.nodes.filter((node) => !(node.type === change.type && node.id === change.id));
          } else {
            const existing = next.nodes.find((node) => node.type === change.type && node.id === change.id);
            const data = { ...(change.after?.properties ?? {}) };
            if (existing) existing.data = data;
            else next.nodes.push({ id: change.id, type: change.type, data });
          }
        } else if (change.op === "delete") {
          next.edges = next.edges.filter((edge) => edge.id !== change.id);
        } else {
          const endpoints = change.after?.endpoints;
          if (endpoints) {
            next.edges.push({
              id: change.id,
              type: change.type,
              from: endpoints.from,
              to: endpoints.to,
              data: { ...(change.after?.properties ?? {}) },
            });
          }
        }
      }
      main.graph = next;
      this.touch(main);
      source.base = cloneGraph(main.graph);
      source.graph = cloneGraph(main.graph);
      source.fromCommitId = main.head;
      source.head = main.head;
    }
    return {
      source: branchName,
      target: "main",
      outcome,
      dryRun,
      commitId: dryRun ? null : main.head,
    };
  }

  async runAgentStep(id: AgentId): Promise<AgentStepLog> {
    const agent = agentById(id);
    if (!this.agentsStarted) throw new Error("Start agents before running steps.");
    const index = this.stepIndex[id];
    const step = agent.steps[index];
    if (!step) throw new Error(`${agent.name} has no remaining steps.`);
    const branch = this.requireBranch(agent.branch);
    for (const op of step.ops) this.applyOp(branch.graph, op);
    this.touch(branch);
    this.stepIndex[id] = index + 1;
    const log: AgentStepLog = {
      agent: id,
      branch: agent.branch,
      step: index + 1,
      title: step.title,
      detail: step.detail,
    };
    this.logs[id] = [...this.logs[id], log];
    return log;
  }

  async runAgentAll(id: AgentId): Promise<AgentStepLog[]> {
    const agent = agentById(id);
    const logs: AgentStepLog[] = [];
    while (this.stepIndex[id] < agent.steps.length) {
      logs.push(await this.runAgentStep(id));
    }
    return logs;
  }

  async runParallel(): Promise<Record<AgentId, AgentStepLog[]>> {
    const [triage, fixer, docs] = await Promise.all([
      this.runAgentAll("triage"),
      this.runAgentAll("fixer"),
      this.runAgentAll("docs"),
    ]);
    return { triage, fixer, docs };
  }

  async stageConflict(): Promise<void> {
    const main = this.requireBranch("main");
    const stamp = nowMicros();
    for (const name of ["agent/fixer", "agent/docs"] as const) {
      this.branches.set(name, {
        name,
        from: "main",
        fromCommitId: main.head,
        createdAt: stamp,
        updatedAt: stamp,
        head: commitId(name),
        graph: cloneGraph(main.graph),
        base: cloneGraph(main.graph),
      });
    }
    for (const write of conflictWrites()) {
      const branch = this.requireBranch(write.branch);
      this.applyOp(branch.graph, {
        kind: "mutate",
        name: "set_ticket_status",
        params: { slug: write.ticket, status: write.status },
      });
      this.touch(branch);
    }
    this.agentsStarted = true;
    this.lastConflict = null;
    this.mergedBranches.delete("agent/fixer");
    this.mergedBranches.delete("agent/docs");
  }

  laneStates(): AgentLaneState[] {
    return AGENTS.map((agent) => ({
      id: agent.id,
      name: agent.name,
      branch: agent.branch,
      nextStep: this.stepIndex[agent.id],
      totalSteps: agent.steps.length,
      done: this.stepIndex[agent.id] >= agent.steps.length,
      log: this.logs[agent.id],
    }));
  }

  async state(selectedBranch: string): Promise<LedgerState> {
    const branches = await this.listBranches();
    const names = new Set(branches.map((branch) => branch.name));
    const branch = names.has(selectedBranch) ? selectedBranch : "main";
    const graph = await this.exportGraph(branch);
    const diff = await this.diff(branch);
    const withMerge = await Promise.all(
      branches.map(async (entry) => {
        if (entry.name === "main") return { ...entry, mergeState: "idle" as const };
        const rows = await this.diff(entry.name);
        if (rows.length > 0) return { ...entry, mergeState: "ahead" as const };
        if (this.mergedBranches.has(entry.name)) return { ...entry, mergeState: "merged" as const };
        return { ...entry, mergeState: "idle" as const };
      }),
    );
    return {
      config: this.config(),
      selectedBranch: branch,
      branches: withMerge,
      graph,
      diff,
      agents: this.laneStates(),
      agentsStarted: this.agentsStarted,
      lastMerge: this.lastMerge,
      lastConflict: this.lastConflict,
    };
  }
}
