import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import * as restate from "@restatedev/actors";
import { STEP_NAMES } from "../src/shared/steps.ts";
import type { AttemptRow, EventRow, InspectResult, StepRow } from "../src/shared/types.ts";
import { crashMarkerPath, ensureRuntimeDirs, progressPath } from "./paths.ts";

export type RunInput = {
  job: string;
  steps: number;
  stepMs: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function crashRequested(key: string): boolean {
  return existsSync(crashMarkerPath(key));
}

function clearCrashMarker(key: string): void {
  try {
    unlinkSync(crashMarkerPath(key));
  } catch {
    // Marker may already be gone after a process kill.
  }
}

function writeProgress(key: string, payload: Record<string, unknown>): void {
  ensureRuntimeDirs();
  writeFileSync(progressPath(key), JSON.stringify(payload));
}

function crashNow(key: string): never {
  clearCrashMarker(key);
  if (process.env.ACTOR_CRASH === "exit") {
    process.exit(137);
  }
  throw new Error(`simulated crash of ${key} mid-step`);
}

async function runStepWork(key: string, stepMs: number): Promise<void> {
  const slice = 50;
  let elapsed = 0;
  let checkedHalfway = false;
  while (elapsed < stepMs) {
    const wait = Math.min(slice, stepMs - elapsed);
    await sleep(wait);
    elapsed += wait;
    if (!checkedHalfway && elapsed >= stepMs / 2) {
      checkedHalfway = true;
      if (crashRequested(key)) crashNow(key);
    }
  }
  if (crashRequested(key)) crashNow(key);
}

export const worker = restate.actor({
  name: "worker",
  schema: [
    "CREATE TABLE steps (job TEXT NOT NULL, idx INTEGER NOT NULL, name TEXT NOT NULL, attempt INTEGER NOT NULL, committed_at_ms INTEGER NOT NULL, PRIMARY KEY (job, idx))",
    "CREATE TABLE attempts (invocation TEXT NOT NULL, job TEXT NOT NULL, attempt INTEGER NOT NULL, started_at_ms INTEGER NOT NULL)",
    "CREATE TABLE events (kind TEXT NOT NULL, job TEXT NOT NULL, idx INTEGER NOT NULL, attempt INTEGER NOT NULL, at_ms INTEGER NOT NULL)",
  ],
  handlers: {
    run: async (ctx, input: RunInput) => {
      const job = input.job;
      const steps = input.steps;
      const stepMs = input.stepMs;
      const attempt = ctx.invocation.attempt;

      await ctx.db.execute(
        "INSERT INTO attempts (invocation, job, attempt, started_at_ms) VALUES (?, ?, ?, ?)",
        [ctx.invocation.id, job, attempt, Date.now()],
      );

      if (attempt > 1) {
        await ctx.db.execute(
          "INSERT INTO events (kind, job, idx, attempt, at_ms) VALUES (?, ?, ?, ?, ?)",
          ["resume", job, -1, attempt, Date.now()],
        );
      }

      for (let idx = 0; idx < steps; idx += 1) {
        const existing = await ctx.db.get<{ idx: number }>(
          "SELECT idx FROM steps WHERE job = ? AND idx = ?",
          [job, idx],
        );
        if (existing) {
          await ctx.db.execute(
            "INSERT INTO events (kind, job, idx, attempt, at_ms) VALUES (?, ?, ?, ?, ?)",
            ["skip", job, idx, attempt, Date.now()],
          );
          continue;
        }

        const name = STEP_NAMES[idx] ?? `step-${idx}`;
        writeProgress(ctx.key, {
          key: ctx.key,
          job,
          idx,
          name,
          attempt,
          startedAt: Date.now(),
        });

        await ctx.span(name, () => ctx.working(() => runStepWork(ctx.key, stepMs)));

        await ctx.db.transaction(async (tx) => {
          await tx.execute(
            "INSERT OR IGNORE INTO steps (job, idx, name, attempt, committed_at_ms) VALUES (?, ?, ?, ?, ?)",
            [job, idx, name, attempt, Date.now()],
          );
        });
      }

      writeProgress(ctx.key, {
        key: ctx.key,
        job,
        idx: steps,
        attempt,
        done: true,
        startedAt: Date.now(),
      });

      return ctx.db.query<StepRow>("SELECT job, idx, name, attempt, committed_at_ms FROM steps WHERE job = ? ORDER BY idx", [
        job,
      ]);
    },
  },
  views: {
    inspect: async (ctx): Promise<InspectResult> => {
      const steps = await ctx.db.query<StepRow>(
        "SELECT job, idx, name, attempt, committed_at_ms FROM steps ORDER BY job, idx",
      );
      const attempts = await ctx.db.query<AttemptRow>(
        "SELECT invocation, job, attempt, started_at_ms FROM attempts ORDER BY started_at_ms",
      );
      const events = await ctx.db.query<EventRow>(
        "SELECT kind, job, idx, attempt, at_ms FROM events ORDER BY at_ms",
      );
      return {
        tables: ["steps", "attempts", "events"],
        steps,
        attempts,
        events,
      };
    },
  },
});

export function requestCrash(key: string): void {
  ensureRuntimeDirs();
  writeFileSync(crashMarkerPath(key), String(Date.now()));
}
