export type EngineMode = "real" | "mock";

export type ModeConfig = {
  mode: EngineMode;
  version: string | null;
  badge: string;
  reason: string | null;
};

export type AgentId = "triage" | "fixer" | "docs";
export type SearchScope = "tickets" | "spec" | "run";

export type BranchDetail = {
  name: string;
  head: string | null;
  from: string | null;
  fromCommitId: string | null;
  createdAt: number | null;
  updatedAt: number | null;
  mergeState: "idle" | "ahead" | "merged" | "conflict";
};

export type GraphNode = {
  id: string;
  type: string;
  data: Record<string, unknown>;
};

export type GraphEdge = {
  id: string;
  type: string;
  from: string;
  to: string;
  data: Record<string, unknown>;
};

export type DiffRow = {
  kind: "node" | "edge";
  type: string;
  id: string;
  op: "insert" | "update" | "delete";
  before: { properties?: Record<string, unknown>; endpoints?: { from: string; to: string } } | null;
  after: { properties?: Record<string, unknown>; endpoints?: { from: string; to: string } } | null;
};

export type SearchHit = {
  ticket: string;
  title: string;
  status: string;
  score: number;
  spec?: string;
  run?: string;
};

export type MergeResult = {
  source: string;
  target: string;
  outcome?: "already_up_to_date" | "fast_forward" | "merged";
  dryRun?: boolean;
  commitId?: string | null;
  error?: string;
  code?: string;
  merge_conflicts?: Array<{
    entity_kind: string;
    type_name: string;
    entity_id: string;
    kind: string;
    message: string;
  }>;
};

export type AgentLaneState = {
  id: AgentId;
  name: string;
  branch: string;
  nextStep: number;
  totalSteps: number;
  done: boolean;
  log: Array<{ agent: AgentId; branch: string; step: number; title: string; detail: string }>;
};

export type LedgerState = {
  config: ModeConfig;
  selectedBranch: string;
  branches: BranchDetail[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  diff: DiffRow[];
  agents: AgentLaneState[];
  agentsStarted: boolean;
  lastMerge: MergeResult | null;
  lastConflict: MergeResult | null;
};
