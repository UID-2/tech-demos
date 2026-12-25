import { invoke } from "@restatedev/actors/internal";
import { actorKey, jobId, STEP_COUNT } from "../src/shared/steps.ts";
import type { InspectResult, QueueEntry, RuntimeMode, StartRequest } from "../src/shared/types.ts";
import { requestCrash, worker } from "./actor.ts";
import { attemptHost } from "./host.ts";
import { requireKnownActorKey } from "./keys.ts";

type Invocation = {
  id: string;
  key: string;
  job: string;
  steps: number;
  stepMs: number;
  attempt: number;
  status: "queued" | "running" | "finished";
  sequence: number;
};

type ActorRuntime = {
  key: string;
  state: Map<string, Uint8Array>;
  queue: Invocation[];
  history: Invocation[];
  running: Invocation | undefined;
  crashCount: number;
  pumping: boolean;
};

export class InProcessEngine {
  readonly mode: RuntimeMode = "inprocess";
  private actors = new Map<string, ActorRuntime>();
  private started = false;
  private gridSize = 12;
  private jobsPerActor = 1;
  private stepMs = 1000;
  private invocationSeq = 0;
  private generation = 0;
  private onEvent: (event: { key?: string; attempt?: number; kind: string; message: string }) => void;

  constructor(onEvent: InProcessEngine["onEvent"]) {
    this.onEvent = onEvent;
  }

  snapshotMeta() {
    return {
      started: this.started,
      gridSize: this.gridSize,
      jobsPerActor: this.jobsPerActor,
      stepMs: this.stepMs,
    };
  }

  crashCount(key: string): number {
    return this.actors.get(key)?.crashCount ?? 0;
  }

  keysInPlay(): string[] {
    return [...this.actors.keys()];
  }

  async start(request: StartRequest): Promise<void> {
    await this.reset();
    this.started = true;
    this.gridSize = request.gridSize;
    this.jobsPerActor = request.jobsPerActor;
    this.stepMs = request.stepMs;
    const generation = this.generation;

    for (let i = 0; i < request.gridSize; i += 1) {
      const key = actorKey(i);
      this.actors.set(key, {
        key,
        state: new Map(),
        queue: [],
        history: [],
        running: undefined,
        crashCount: 0,
        pumping: false,
      });
    }

    for (let jobIndex = 0; jobIndex < request.jobsPerActor; jobIndex += 1) {
      for (const actor of this.actors.values()) {
        this.enqueue(actor, jobId(jobIndex), request.stepMs, generation);
      }
    }

    this.onEvent({
      kind: "start",
      message: `started ${request.gridSize} actors in-process with a simulated scheduler`,
    });
  }

  async reset(): Promise<void> {
    this.generation += 1;
    this.started = false;
    this.actors.clear();
  }

  crashOne(key: string): void {
    requireKnownActorKey(key, this.keysInPlay());
    const actor = this.actors.get(key);
    if (!actor?.running) {
      throw new Error(`${key} is not running`);
    }
    requestCrash(key);
    actor.crashCount += 1;
    this.onEvent({
      key,
      attempt: actor.running.attempt,
      kind: "crash",
      message: `${key} crash requested mid-step (in-process simulated scheduler)`,
    });
  }

  crashWave(): string[] {
    const running = [...this.actors.values()].filter((actor) => actor.running);
    if (running.length === 0) throw new Error("no running actors to crash");
    const count = Math.max(1, Math.floor(running.length / 2));
    const shuffled = [...running].sort(() => Math.random() - 0.5).slice(0, count);
    for (const actor of shuffled) {
      requestCrash(actor.key);
      actor.crashCount += 1;
    }
    const keys = shuffled.map((actor) => actor.key);
    this.onEvent({
      kind: "crash-wave",
      message: `crash wave failed attempts on ${keys.join(", ")} (simulated scheduler)`,
    });
    return keys;
  }

  queueFor(key: string): QueueEntry[] {
    requireKnownActorKey(key, this.keysInPlay());
    const actor = this.actors.get(key);
    if (!actor) return [];
    const entries: QueueEntry[] = [];
    for (const item of actor.history) {
      entries.push({
        id: item.id,
        handler: "run",
        stage: "finished",
        status: "succeeded",
        sequence: item.sequence,
        attempts: item.attempt,
        job: item.job,
      });
    }
    if (actor.running) {
      entries.push({
        id: actor.running.id,
        handler: "run",
        stage: "running",
        status: "running",
        sequence: actor.running.sequence,
        attempts: actor.running.attempt,
        job: actor.running.job,
      });
    }
    for (const item of actor.queue) {
      entries.push({
        id: item.id,
        handler: "run",
        stage: "inbox",
        status: item.status,
        sequence: item.sequence,
        attempts: item.attempt,
        job: item.job,
      });
    }
    return entries.sort((a, b) => a.sequence - b.sequence);
  }

  async inspect(key: string): Promise<InspectResult> {
    requireKnownActorKey(key, this.keysInPlay());
    const actor = this.actors.get(key);
    if (!actor) {
      return { tables: ["steps", "attempts", "events"], steps: [], attempts: [], events: [] };
    }
    const host = attemptHost({
      state: actor.state,
      id: `inspect-${key}-${Date.now()}`,
      key,
      handler: "inspect",
      attempt: 1,
    });
    return (await invoke(worker, "inspect", host)) as InspectResult;
  }

  private enqueue(actor: ActorRuntime, job: string, stepMs: number, generation: number): void {
    this.invocationSeq += 1;
    actor.queue.push({
      id: `inv_${this.invocationSeq}`,
      key: actor.key,
      job,
      steps: STEP_COUNT,
      stepMs,
      attempt: 1,
      status: "queued",
      sequence: this.invocationSeq,
    });
    void this.pump(actor, generation);
  }

  private async pump(actor: ActorRuntime, generation: number): Promise<void> {
    if (actor.pumping) return;
    actor.pumping = true;
    try {
      while (generation === this.generation && (actor.queue.length > 0 || actor.running)) {
        if (!actor.running) {
          const next = actor.queue.shift();
          if (!next) break;
          actor.running = next;
          next.status = "running";
        }
        const current = actor.running;
        if (!current) break;
        this.onEvent({
          key: actor.key,
          attempt: current.attempt,
          kind: current.attempt > 1 ? "resume" : "attempt",
          message:
            current.attempt > 1
              ? `${actor.key} retrying ${current.job} on attempt ${current.attempt}`
              : `${actor.key} started ${current.job} attempt ${current.attempt}`,
        });
        try {
          const host = attemptHost({
            state: actor.state,
            id: current.id,
            key: actor.key,
            handler: "run",
            attempt: current.attempt,
          });
          await invoke(worker, "run", host, {
            job: current.job,
            steps: current.steps,
            stepMs: current.stepMs,
          });
          if (generation !== this.generation) return;
          current.status = "finished";
          actor.history.push(current);
          this.onEvent({
            key: actor.key,
            attempt: current.attempt,
            kind: "complete",
            message: `${actor.key} finished ${current.job} on attempt ${current.attempt}`,
          });
          actor.running = undefined;
        } catch (error) {
          if (generation !== this.generation) return;
          current.attempt += 1;
          current.status = "queued";
          actor.queue.unshift(current);
          actor.running = undefined;
          this.onEvent({
            key: actor.key,
            attempt: current.attempt,
            kind: "crash",
            message: `${actor.key} attempt failed (${error instanceof Error ? error.message : "error"}); simulated retry scheduled`,
          });
        }
      }
    } finally {
      actor.pumping = false;
    }
  }
}
