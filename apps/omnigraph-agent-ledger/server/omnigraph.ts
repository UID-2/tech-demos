import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AGENTS, AGENT_BRANCHES, agentById, conflictWrites, type AgentOp } from "./agents.ts";
import {
  branchDiffStatement,
  inlineQueryArgs,
  loadArgs,
  mutateFileArgs,
  queryFileArgs,
} from "./cli-args.ts";
import {
  extractJsonValue,
  parseBranchList,
  parseDiffRows,
  parseExportJsonl,
  parseMergeResult,
  parseSearchHits,
} from "./parse.ts";
import { BranchQueue } from "./queue.ts";
import { searchQueryName } from "./search.ts";
import type {
  AgentId,
  AgentLaneState,
  AgentStepLog,
  BranchDetail,
  DiffRow,
  GraphSnapshot,
  LedgerState,
  MergeResult,
  ModeConfig,
  SearchHit,
  SearchScope,
} from "./types.ts";

export { searchQueryName };

const appRoot = new URL("..", import.meta.url).pathname;

type CliResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
};

export class OmnigraphEngine {
  readonly mode = "real" as const;
  private readonly queue = new BranchQueue();
  private readonly graphDir: string;
  private readonly schemaPath: string;
  private readonly seedPath: string;
  private readonly queriesPath: string;
  private readonly mutationsPath: string;
  private agentsStarted = false;
  private lastMerge: MergeResult | null = null;
  private lastConflict: MergeResult | null = null;
  private readonly mergedBranches = new Set<string>();
  private readonly stepIndex: Record<AgentId, number> = { triage: 0, fixer: 0, docs: 0 };
  private readonly logs: Record<AgentId, AgentStepLog[]> = { triage: [], fixer: [], docs: [] };

  constructor(
    private readonly bin: string,
    private readonly version: string,
    graphDir = join(appRoot, ".data", "ledger.omni"),
  ) {
    this.graphDir = graphDir;
    this.schemaPath = join(appRoot, "graph", "ledger.pg");
    this.seedPath = join(appRoot, "graph", "seed.jsonl");
    this.queriesPath = join(appRoot, "graph", "queries.gq");
    this.mutationsPath = join(appRoot, "graph", "mutations.gq");
  }

  config(): ModeConfig {
    return {
      mode: "real",
      version: this.version,
      badge: `Real · Omnigraph ${this.version}`,
      reason: null,
    };
  }

  private async run(args: string[], allowFailure = false): Promise<CliResult> {
    const proc = Bun.spawn({
      cmd: [this.bin, ...args],
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    if (exitCode !== 0 && !allowFailure) {
      const detail = stderr.trim() || stdout.trim() || `exit ${exitCode}`;
      throw new Error(`omnigraph ${args[0]} failed: ${detail}`);
    }
    return { stdout, stderr, exitCode };
  }

  private parseStdout(result: CliResult): unknown {
    return extractJsonValue(result.stdout || result.stderr);
  }

  async reset(): Promise<void> {
    await this.queue.enqueueMany(["main", ...AGENT_BRANCHES], async () => {
      await mkdir(join(appRoot, ".data"), { recursive: true });
      await rm(this.graphDir, { recursive: true, force: true });
      await this.run(["init", "--schema", this.schemaPath, this.graphDir]);
      await this.run(
        loadArgs({ data: this.seedPath, mode: "overwrite", target: this.graphDir, branch: "main" }),
      );
      await this.run(["index", "build", "--branch", "main", "--json", "--target", this.graphDir]);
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
    });
  }

  async startAgents(): Promise<void> {
    await this.queue.enqueueMany(["main", ...AGENT_BRANCHES], async () => {
      const existing = new Set((await this.listBranchesUnlocked()).map((branch) => branch.name));
      for (const branch of AGENT_BRANCHES) {
        if (!existing.has(branch)) {
          await this.run(["branch", "create", branch, "--from", "main", "--json", "--target", this.graphDir]);
        }
      }
      this.agentsStarted = true;
      this.mergedBranches.clear();
    });
  }

  private async listBranchesUnlocked(): Promise<BranchDetail[]> {
    const result = await this.run(["branch", "list", "--detailed", "--json", "--target", this.graphDir]);
    return parseBranchList(this.parseStdout(result));
  }

  async listBranches(): Promise<BranchDetail[]> {
    return this.queue.enqueue("main", () => this.listBranchesUnlocked());
  }

  async exportGraph(branch: string): Promise<GraphSnapshot> {
    return this.queue.enqueue(branch, async () => {
      const result = await this.run(["export", "--branch", branch, "--target", this.graphDir]);
      return parseExportJsonl(result.stdout);
    });
  }

  async diff(branch: string): Promise<DiffRow[]> {
    if (branch === "main") return [];
    return this.queue.enqueueMany([branch, "main"], async () => {
      const result = await this.run(
        inlineQueryArgs({
          source: branchDiffStatement(branch, "main"),
          target: this.graphDir,
        }),
      );
      return parseDiffRows(this.parseStdout(result));
    });
  }

  async search(options: {
    branch: string;
    q: string;
    scope: SearchScope;
    onlyMatches: boolean;
  }): Promise<SearchHit[]> {
    const name = searchQueryName(options.scope, options.onlyMatches);
    return this.queue.enqueue(options.branch, async () => {
      const result = await this.run(
        queryFileArgs({
          name,
          file: this.queriesPath,
          target: this.graphDir,
          branch: options.branch,
          params: { q: options.q },
        }),
      );
      return parseSearchHits(this.parseStdout(result));
    });
  }

  async previewMerge(branch: string): Promise<MergeResult> {
    return this.queue.enqueueMany([branch, "main"], async () => {
      const result = await this.run(
        ["branch", "merge", branch, "--into", "main", "--dry-run", "--json", "--target", this.graphDir],
        true,
      );
      const parsed = parseMergeResult(this.parseStdout(result), true);
      parsed.source = parsed.source || branch;
      parsed.target = parsed.target || "main";
      if (parsed.code === "conflict") this.lastConflict = parsed;
      return parsed;
    });
  }

  async merge(branch: string): Promise<MergeResult> {
    return this.queue.enqueueMany([branch, "main"], async () => {
      const result = await this.run(
        ["branch", "merge", branch, "--into", "main", "--json", "--target", this.graphDir],
        true,
      );
      const parsed = parseMergeResult(this.parseStdout(result), false);
      parsed.source = parsed.source || branch;
      parsed.target = parsed.target || "main";
      this.lastMerge = parsed;
      if (parsed.code === "conflict") this.lastConflict = parsed;
      else this.lastConflict = null;
      if (!parsed.code) {
        this.mergedBranches.add(branch);
        await this.run(["index", "build", "--branch", "main", "--json", "--target", this.graphDir]);
      }
      return parsed;
    });
  }

  private async applyOp(branch: string, op: AgentOp): Promise<void> {
    if (op.kind === "mutate") {
      await this.run(
        mutateFileArgs({
          name: op.name,
          file: this.mutationsPath,
          target: this.graphDir,
          branch,
          params: op.params,
        }),
      );
      return;
    }
    const file = join(tmpdir(), `omnigraph-load-${crypto.randomUUID()}.jsonl`);
    await writeFile(file, op.records.map((record) => JSON.stringify(record)).join("\n") + "\n");
    try {
      await this.run(loadArgs({ data: file, mode: op.mode, target: this.graphDir, branch }));
    } finally {
      await rm(file, { force: true });
    }
  }

  async runAgentStep(id: AgentId): Promise<AgentStepLog> {
    const agent = agentById(id);
    return this.queue.enqueue(agent.branch, async () => {
      if (!this.agentsStarted) throw new Error("Start agents before running steps.");
      const index = this.stepIndex[id];
      const step = agent.steps[index];
      if (!step) throw new Error(`${agent.name} has no remaining steps.`);
      for (const op of step.ops) {
        await this.applyOp(agent.branch, op);
      }
      await this.run(["index", "build", "--branch", agent.branch, "--json", "--target", this.graphDir]);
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
    });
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
    await this.queue.enqueueMany(["main", "agent/fixer", "agent/docs"], async () => {
      const existing = new Set((await this.listBranchesUnlocked()).map((branch) => branch.name));
      for (const branch of ["agent/fixer", "agent/docs"] as const) {
        if (existing.has(branch)) {
          await this.run(["branch", "delete", branch, "--json", "--yes", "--target", this.graphDir]);
        }
        await this.run(["branch", "create", branch, "--from", "main", "--json", "--target", this.graphDir]);
      }
      for (const write of conflictWrites()) {
        await this.run(
          mutateFileArgs({
            name: "set_ticket_status",
            file: this.mutationsPath,
            target: this.graphDir,
            branch: write.branch,
            params: { slug: write.ticket, status: write.status },
          }),
        );
      }
      this.agentsStarted = true;
      this.lastConflict = null;
      this.mergedBranches.delete("agent/fixer");
      this.mergedBranches.delete("agent/docs");
    });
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
    const [graph, diff] = await Promise.all([this.exportGraph(branch), this.diff(branch)]);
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
