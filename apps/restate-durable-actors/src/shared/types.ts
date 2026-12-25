export type RuntimeMode = "real" | "inprocess";

export type StepCellStatus = "pending" | "running" | "committed" | "skipped";

export type ActorRunStatus = "idle" | "queued" | "running" | "crashed" | "done";

export type StepRow = {
  job: string;
  idx: number;
  name: string;
  attempt: number;
  committed_at_ms: number;
};

export type AttemptRow = {
  invocation: string;
  job: string;
  attempt: number;
  started_at_ms: number;
};

export type EventRow = {
  kind: string;
  job: string;
  idx: number;
  attempt: number;
  at_ms: number;
};

export type InspectResult = {
  tables: string[];
  steps: StepRow[];
  attempts: AttemptRow[];
  events: EventRow[];
};

export type QueueEntry = {
  id: string;
  handler: string;
  stage: string;
  status: string;
  sequence: number;
  attempts: number;
  job?: string;
};

export type StepCell = {
  idx: number;
  name: string;
  status: StepCellStatus;
  attempt?: number;
};

export type ActorTile = {
  key: string;
  status: ActorRunStatus;
  attempt: number;
  crashCount: number;
  queueDepth: number;
  currentJob?: string;
  steps: StepCell[];
};

export type LogEvent = {
  id: string;
  at: number;
  mode: RuntimeMode;
  key?: string;
  attempt?: number;
  kind: string;
  message: string;
};

export type SwarmConfig = {
  mode: RuntimeMode;
  reason?: string;
  actorsVersion: string;
  realAvailable: boolean;
};

export type SwarmState = {
  config: SwarmConfig;
  started: boolean;
  gridSize: number;
  jobsPerActor: number;
  stepMs: number;
  selectedKey: string | null;
  actors: ActorTile[];
  inspect: InspectResult | null;
  queue: QueueEntry[];
  events: LogEvent[];
  error?: string;
};

export type StartRequest = {
  gridSize: 6 | 12 | 16;
  jobsPerActor: 1 | 2 | 3;
  stepMs: number;
};
