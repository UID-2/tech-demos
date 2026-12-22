# PLAN: Restate Durable Actors crash-and-resume swarm (`apps/restate-durable-actors/`)

- **Approved:** 2026-12-22 by Preston
- **Source post:** [Restate Durable Actors launch post](https://x.com/restatedev/status/2133986921282199823)
- **Upstream:**
  - Repo: https://github.com/restatedev/actors (release v0.19.0, commit `754b826`)
  - Package README: https://github.com/restatedev/actors/blob/main/packages/actors/README.md
  - First actor: https://github.com/restatedev/actors/blob/main/docs/start/first-actor.md
  - Retries: https://github.com/restatedev/actors/blob/main/docs/actors/retries.md
  - Testing without Restate: https://github.com/restatedev/actors/blob/main/docs/applications/testing.md
- **Approved pitch:** a single-user crash-and-resume actor swarm playground runnable with `bun install && bun run dev`. Start a small grid of actors running multi-step tasks, crash one partway through a step or trigger a wave of random crashes, and watch each crashed actor resume at the exact next step without repeating work. A live inspector shows each actor's sequential queue and saved SQLite-compatible database state.
- **Docs and runtime checked while planning:** 2026-12-22, against the v0.19.0 repo, the npm registry, and a local smoke test on this box (Bun 1.4.4, Node 24.24.0, Debian 13, glibc 2.41, x86_64, no Docker).

## Goal

For a single user, this demo shows **Restate Durable Actors** (`@restatedev/actors`, developer preview): actors that run on Restate, where every key has its own sequential queue of invocations and its own SQLite-compatible database (`ctx.db`) stored in Restate, and where a handler that dies mid-way is run again from its first line against whatever it committed. The app is a one-page **crash-and-resume swarm playground**. The user starts a small grid of actors (default 12), each running a five-step job; crashes one actor partway through a step, or sets off a wave of random crashes; and watches each crashed actor come back and continue at the next uncommitted step, with earlier steps marked as skipped rather than redone. A live inspector shows the selected actor's sequential queue and the rows in its database. "It works" means: `bun install && bun run dev` starts the app with one command; in **Real mode** the actors run on the actors-capable Restate server and crashes are real process kills; if that server cannot be obtained, the app falls back to **In-process mode**, which runs the same real actor code through the library's in-memory test host and is clearly badged as simulated scheduling; the two are never confused. One PR shows a screenshot and a video of the app running and states which mode was exercised.

## Verified API / runtime facts

### Package, version, license, age

| Item | Finding |
| --- | --- |
| Package | `@restatedev/actors`, npm `latest` **0.19.0**, MIT |
| Published | 0.19.0 on 2026-12-17 14:15 UTC (**Dec 17, 9:15 AM ET**), about 5 days before planning. Earlier versions: 0.15.0 (Dec 15) through 0.18.1 (Dec 17, 6:51 AM ET). **Not younger than 3 days**, so `minimumReleaseAge = 259200` accepts 0.19.0. |
| Native addon | Optional platform packages `@restatedev/actors-linux-x64-gnu`, `-linux-arm64-gnu`, `-darwin-arm64`, all 0.19.0 (Dec 17). Prebuilt for glibc 2.35+. It is a Rust napi addon built on Turso's SQLite-compatible engine. |
| Pinned SDK | Depends on `@restatedev/restate-sdk` and `@restatedev/restate-sdk-core` **1.18.2** exactly (published 2026-11-02). Do not install a separate, newer SDK (1.19.x exists); let the package bring its pinned copy. |
| Engines | `node >= 24` declared. |
| Repo license | MIT (Restate Software, Inc., Restate GmbH). Marked **developer preview**: "their API can still change from one release to the next." |
| Exports | `.` and `./internal`. |

### Runtime requirements

- **Actors need Restate's explicit recovery protocol** (v1, content type `application/vnd.restate.invocation.explicitrecovery.v1`, HTTP/2 only). The docs say no released Restate server serves it. The required runtime is the image **`ghcr.io/restatedev/restate:1.8.2-actors`**. Against a normal released server, registration fails with "the Restate server is too old".
- The npm `@restatedev/restate-server` (latest 1.8.2, BSL license) is the released server and is **not** the actors runtime. Do not use it for Real mode.
- **Docker is not required.** Planning extracted `/usr/local/bin/restate-server` from the image's amd64 layers through the public GHCR registry API (anonymous pull token, manifest, blob download, `tar -xz`) and ran it directly. It reports `restate-server 1.8.2`. The binary is about 286 MB and needs glibc 2.39 or later (per the repo's CI action). Never commit it.
- Ports: actor service `restate.serve` on **9080** (or `PORT`); Restate ingress **8080**; Restate admin API and UI **9070**.
- Register the deployment with the admin API: `POST http://localhost:9070/deployments` with `{"uri": "http://localhost:9080"}` (no CLI needed).

### Actor APIs (verified in the v0.19.0 README and `dist/*.d.ts`)

```ts
import * as restate from '@restatedev/actors';

const worker = restate.actor({
  name: 'worker',
  schema: ['CREATE TABLE steps (job TEXT NOT NULL, idx INTEGER NOT NULL, name TEXT NOT NULL, attempt INTEGER NOT NULL, PRIMARY KEY (job, idx))'],
  handlers: {
    // exclusive: one invocation at a time per key, may write ctx.db
    run: async (ctx, opts: { job: string; steps: number }) => { /* ... */ },
  },
  views: {
    // shared: runs alongside handlers, read-only snapshot of committed ctx.db
    inspect: async (ctx) => ctx.db.query('SELECT * FROM steps ORDER BY job, idx'),
  },
});

await restate.serve(worker); // 9080 or PORT
```

- `restate.actor({ name, schema, handlers, views })`. A name is either a handler or a view.
- `ActorContext`: `ctx.key`, `ctx.db`, `ctx.invocation` (`id` is the same on every attempt; `attempt` is 1-based), `ctx.rpc`, `ctx.send`, `ctx.cancel`, `ctx.working(fn)`, `ctx.span(name, fn)`. No key/value state, `ctx.run`, `ctx.sleep` or awakeables: the database is the actor's only state.
- `ctx.db`: `query<T>(sql, params)`, `get<T>`, `values`, `execute`, `transaction(tx => ...)`. Outside a transaction each statement is its own commit; a commit is durable once its promise resolves. `schema` steps run once per key.
- **Recovery model:** nothing is journaled or replayed. After a crash, a retryable error or a shutdown, Restate runs the handler again **from its first line** against the committed database. "Resumes at the next step" is therefore an application pattern: record each finished step in `ctx.db` (keyed so a repeat is harmless, here `PRIMARY KEY (job, idx)`), and on each attempt skip steps already recorded. The UI must describe it this way.
- Calling through Restate ingress: `POST localhost:8080/worker/<key>/run` with JSON; one-way send: `POST localhost:8080/worker/<key>/run/send` returns `{ invocationId, status: "Accepted" }`. Views are called the same way (`/worker/<key>/inspect`) and answer while a handler runs.

### In-process test host (for In-process mode)

From `docs/applications/testing.md`: `invoke`, `Stop` and the `AttemptHost` / `Store` types from `@restatedev/actors/internal` run **one attempt** of a handler or view against a host you supply, with the actor's state in a JavaScript `Store` (a `Map`). The handler runs against a **real `ctx.db`** backed by the native addon. Passing the same `Map` and the same invocation id to a second `invoke` simulates a retry. There is no VM, so there are no heartbeats, suspension or server-driven queue. `/internal` is exported "for unit tests and sibling packages".

Host shape used in the docs:

```ts
const store: Store = {
  get: async (k) => state.get(k),
  set: (k, v) => void state.set(k, Uint8Array.from(v)),
  clear: (k) => void state.delete(k),
  sync: async () => {},
};
const stop = new Stop();
const host: AttemptHost = {
  key, invocation: { id, target: { service, handler, key, toString: () => `${service}/${key}/${handler}` },
    attempt, headers: new Map(), attemptHeaders: new Map(), body: new Uint8Array(),
    idempotencyKey: undefined, scope: undefined, limitKey: undefined,
    abortSignal: new AbortController().signal, cancelSignal: stop.signal },
  stop, store,
  call: () => { throw new Error('no calls'); }, send: () => {}, cancel: () => {},
};
await invoke(worker, 'run', host, input);
```

### What planning actually ran

- `bun add @restatedev/actors@0.19.0` with `minimumReleaseAge = 259200` succeeded and installed the linux-x64 addon.
- **Bun runs the package.** Under both `bun run` (Bun 1.4.4) and `node` (24.24.0), the docs' `points` example through `invoke` returned 10, then 10 on a retry with the same invocation id, then 15 for a new invocation. `bun test` imports the package.
- **In-process crash and resume (Bun):** a five-step `worker` actor that threw mid-step 2 on attempt 1 was invoked again with the same id and attempt 2; it logged "skip step 0" and "skip step 1", then committed steps 2 to 4 on attempt 2. The `inspect` view and `open()` from `/internal` both read the rows back from the `Map` store.
- **Real mode (Bun + extracted `restate-server`):** the Bun-served actor registered; discovery showed handlers with `protocol_family: "ExplicitRecovery"` (handlers `Exclusive`, view `Shared`). A normal run finished in about 1.6 s with 300 ms steps.
  - Crash by `process.exit(137)` inside the handler at step 2: after the worker was restarted, the log showed attempt 3 starting, skipping steps 0 and 1, and committing steps 2 to 4. `sys_vqueues` recorded `num_attempts: 3`.
  - Crash by an outside `kill -9` of the worker pid mid-run, then restart: attempt 2 skipped steps 0 and 1 and finished steps 2 to 4; `num_attempts: 2`.
- **Queue:** three one-way sends to `worker/w5/run` showed in `sys_vqueues` as one `running` entry (`has_lock: true`) and two `inbox` entries (`status: new`), in sequence order. The `inspect` view answered while the handler was running.
- **Admin SQL:** `POST localhost:9070/query` with `{"query": "..."}`. Useful tables: `sys_vqueues` (`entry_id`, `target_service_key`, `target_handler_name`, `stage`, `status`, `sequence_number`, `has_lock`, `num_attempts`, `num_errors`), `sys_invocation_status`, `sys_invocation`. `sys_invocation_status` has **no** `retry_count` column; use `sys_vqueues.num_attempts`. `sys_object_state.value` is binary and holds the actor database pages, so read database contents through the actor's `inspect` view instead.

### Not verified (risks)

- Only linux x64 was tested. arm64 Linux and macOS arm64 have prebuilt addons; other platforms do not.
- Whether the cloud agent VM can reach GHCR and has glibc 2.39+. If not, Real mode is unavailable and the app must fall back to In-process mode.
- Behaviour when several actors' attempts die in one process kill was not separately measured; the per-process crash kills every running attempt in that worker, which is the intended "wave" semantics only if the wave kills the worker once. See Architecture.
- `/internal` may change between preview releases. Pin exactly 0.19.0.

## MVP + outs

### MVP

- One page with:
  - a **mode badge**: "Real · Restate 1.8.2-actors" or "In-process · simulated scheduler", plus a short reason when Real is unavailable;
  - **controls**: Start swarm (grid size 6, 12 or 16; jobs per actor 1 to 3), step duration (default about 1 s), Reset;
  - an **actor grid**: one tile per actor key (`a01` … `a16`) showing its five step cells (pending, running, committed on attempt N, skipped on resume), current attempt number, crash count, and queue depth;
  - **crash actions**: "Crash" on a tile (kills that actor's running attempt partway through its current step), and "Crash wave" (crashes a random subset of running actors);
  - a **live inspector** for the selected actor: its sequential queue (running, queued, finished entries with attempt counts) and its database tables (`steps`, `attempts`, `events`) as they are committed;
  - an **event log**: starts, commits, crashes, restarts, skips, completions, each tagged with key, attempt and mode.
- The same `worker` actor definition is used in both modes.
- `bun run dev` starts everything: the UI, the control server, and, in Real mode, the Restate server and the supervised worker process.

### Outs

- Auth, multi-user, cloud deployment, persistence across app restarts.
- `@restatedev/agents` (pi, LangGraph, OpenCode), model calls, API keys.
- Actor-to-actor calls, `tx.send`, signals, cancellation UI, Restate UI embedding.
- Thousands of actors (the launch demo used 2,000). Keep the grid small and readable.

## Architecture

```
Browser (React + shadcn Lyra)
 ├─ Controls ─▶ POST /api/start, /api/crash/:key, /api/crash-wave, /api/reset
 ├─ Actor grid ◀─┐
 ├─ Inspector  ◀─┼─ GET /api/state (poll ~300 ms) or SSE /api/events
 └─ Event log  ◀─┘

Control server (Bun.serve, server/control.ts; Vite proxies /api)
 ├─ picks mode at startup (see below)
 ├─ RealEngine ─▶ Restate ingress :8080 ─▶ worker process (restate.serve :9080, supervised)
 │                  └ admin :9070 /query ─▶ sys_vqueues for the queue view
 └─ InProcessEngine ─▶ per-key FIFO queues + invoke() from @restatedev/actors/internal over Map stores
```

### The actor (`server/actor.ts`)

- `worker` actor with schema:
  - `steps(job TEXT, idx INTEGER, name TEXT, attempt INTEGER, committed_at_ms INTEGER, PRIMARY KEY (job, idx))`
  - `attempts(invocation TEXT, job TEXT, attempt INTEGER, started_at_ms INTEGER)`
  - `events(kind TEXT, job TEXT, idx INTEGER, attempt INTEGER, at_ms INTEGER)` for `skip` and `resume` markers.
- `run(ctx, { job, steps, stepMs })`:
  1. Record the attempt in `attempts`.
  2. For each step: if `steps` already has `(job, idx)`, write a `skip` event and continue. Otherwise do the step's work in `ctx.working(() => sleep(stepMs))` (a local delay standing in for real work), then commit the step in one `ctx.db.transaction`.
  3. Return the job's step rows.
- `inspect` view: returns `steps`, `attempts`, `events` and the table list for the key.
- Idempotency: the primary key plus the "already recorded?" check makes every step safe to run again. This is the documented retry pattern.

### Real mode

- `scripts/fetch-restate-server.ts`: if `RESTATE_SERVER` is set, use it. Else if `docker` exists, `docker create ghcr.io/restatedev/restate:1.8.2-actors` and `docker cp` the binary. Else download from GHCR: get an anonymous token from `https://ghcr.io/token?scope=repository:restatedev/restate:pull`, read the `1.8.2-actors` index, pick the manifest for the machine's architecture, download layers and extract `usr/local/bin/restate-server`. (Layer blob names contain `:`; pass `./<file>` to `tar`.) Cache it in `apps/restate-durable-actors/.restate/` and add that folder to the app's `.gitignore`. Check `--version` and that the binary runs.
- `scripts/dev.ts` starts, in order: the Restate server (data dir under `.restate/`, fresh per app start is fine), the supervised worker, the control server, and Vite. Shut them all down on exit.
- **Worker supervisor** (`server/supervisor.ts`): runs `bun run server/worker.ts` as a child. The worker serves the `worker` actor with `restate.serve`. When the child exits, the supervisor restarts it, waits until port 9080 accepts connections, and logs "worker restarted".
- Starting jobs: the control server sends each job one-way with `POST :8080/worker/<key>/run/send`, several per key when jobs per actor > 1, so the queue is visible.
- **Crash one actor partway through a step:** the step work polls a crash request. Simplest faithful design: the control server writes a crash marker for that key (for example a file under `.restate/crash/<key>` or an env-free local channel); the running step sees it halfway through and calls `process.exit(137)`. That is a real process crash. It also ends any other attempt running in the same worker; the supervisor restarts the worker and Restate retries every interrupted invocation, each resuming from its committed steps. Show this honestly in the event log ("worker process killed; N running actors interrupted"). If a cleaner per-actor crash is wanted, an alternative is to have only the targeted attempt abort while others continue, but a thrown error is a handler failure, not a crash; prefer the real process kill and label its blast radius.
- **Crash wave:** pick a random subset of running actors and kill the worker process once (outside `kill -9` on the child pid from the supervisor). All running attempts die together and resume after restart. Log which actors were running.
- **Inspector, queue:** query `sys_vqueues` through `POST :9070/query` filtered by `target_service_name = 'worker'` and key, ordered by `sequence_number`; show `stage` (running / inbox / finished), `status`, `num_attempts`.
- **Inspector, database:** call the `inspect` view through ingress (`POST :8080/worker/<key>/inspect`). It reads committed state while a handler runs.

### In-process mode (fallback, simulated scheduler)

- Used when `MODE=inprocess`, or when Real mode cannot start (download fails, binary will not run, registration fails). The badge reads "In-process · simulated scheduler" and names the reason.
- The engine keeps, per key, the actor state `Map` and a FIFO queue of invocations, and runs one invocation at a time per key, mirroring Restate's sequential queue.
- Each attempt calls `invoke(worker, 'run', host, input)` with the invocation id and attempt number. The same real `worker` actor code and real `ctx.db` run.
- **Crash one:** the step work checks a crash flag for that key and, when set, makes the attempt fail mid-step (throw, or end the attempt). The engine then schedules a new attempt of the same invocation id with `attempt + 1`. Only that actor is affected.
- **Crash wave:** fail the current attempt of a random subset of running actors.
- Queue view: from the engine's own queues. Database view: the `inspect` view through `invoke`, or `open()` over the `Map`.
- Everything the scheduler does (queueing, retries, crash injection) is simulated and must be labelled so. Do not call it Restate.

### Mode selection

- `MODE=real`: require Real; if it cannot start, show an error state rather than silently switching.
- `MODE=inprocess`: force In-process.
- Default (`MODE` unset or `auto`): try Real; fall back to In-process with the reason shown.
- `GET /api/config` returns `{ mode, reason, actorsVersion }`.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/restate-durable-actors --template react-ts`, then move the files into `apps/restate-durable-actors/`, keeping this `PLAN.md`.
- [ ] Create `apps/restate-durable-actors/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`, then add `@restatedev/actors@0.19.0` (exact), Tailwind and shadcn/ui with `style: radix-lyra` (copy `apps/gemini-transcribe-studio/components.json`).
- [ ] Write the `worker` actor (`server/actor.ts`) with the schema, `run` handler and `inspect` view.
- [ ] Add the Real engine: fetch script for the `1.8.2-actors` `restate-server`, server start, deployment registration, worker supervisor with restart, one-way sends, crash one, crash wave, queue query, inspect view calls.
- [ ] Add the In-process engine with per-key queues, `invoke` attempts, retries and crash injection, clearly marked simulated.
- [ ] Add the control server with mode selection and `/api/*` endpoints, and `scripts/dev.ts` so `bun run dev` starts everything.
- [ ] Build the UI: mode badge, controls, actor grid with step cells and attempt counters, crash buttons, crash wave, inspector (queue + database tables), event log.
- [ ] Add `.env.example` (`MODE=`, `RESTATE_SERVER=`), `.gitignore` (`.env`, `.restate/`), and a README with run instructions and the Real / In-process explanation.
- [ ] Write minimal `bun test` tests for critical logic (see Test plan).
- [ ] Run `bun test` and `bun run build`; both must pass.
- [ ] Capture at least one screenshot and one `.webm` video of the running app with Playwright, in Real mode if available.
- [ ] Open exactly one PR against `main` with the media attached and a clear statement of whether real `@restatedev/actors` ran on the real actors Restate server. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/restate-durable-actors --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `Bun.serve`, `bun test`, `Bun.spawn` for the server, worker and supervisor). Verified to load the native addon.
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos. Cards, badges, buttons, selects, tables, progress, tabs as needed.
- **Bookmarked tech:** `@restatedev/actors@0.19.0` (exact pin; developer preview), which brings `@restatedev/restate-sdk` 1.18.2.
- **Real runtime:** `restate-server` from `ghcr.io/restatedev/restate:1.8.2-actors`, fetched at dev time, never committed.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/restate-durable-actors/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .env.example  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  scripts/{dev.ts, fetch-restate-server.ts, capture.ts}
  server/{control.ts, actor.ts, supervisor.ts, worker.ts, real-engine.ts, inprocess-engine.ts, mode.ts}
  src/shared/{types.ts, steps.ts}
  src/{App.tsx, components/...}
  tests/{actor-resume.test.ts, queue.test.ts, mode.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Actor resume (in-process `invoke`): a crash mid-step on attempt 1, then attempt 2 with the same invocation id skips committed steps and commits only the rest; each `(job, idx)` appears once.
- Step bookkeeping: skip events are written for steps committed before the crash.
- Queue: per-key FIFO runs one invocation at a time; different keys run independently.
- Mode selection: `MODE=inprocess` forces In-process; `MODE=real` never falls back silently; default falls back with a reason.
- Optional, only if Real mode is available: an integration test that kills the worker mid-run and checks `num_attempts` and step rows.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/restate-durable-actors/` with one command.
- Start swarm runs the grid; each tile shows steps committing one by one.
- Crash on one actor, and Crash wave, make crashed actors resume at the next uncommitted step without redoing committed steps.
- The inspector shows the selected actor's queue and database rows live.
- The mode badge says which mode is running; In-process is labelled simulated.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video, and says whether Real mode was exercised.
- No secrets, no `.restate/` binary, no changes outside `apps/restate-durable-actors/`.

## Demo capture

Prefer **Real mode**; if it is unavailable, capture In-process mode and say so.

- **Screenshot:** the grid mid-run after a crash, with at least one actor showing skipped steps and a higher attempt number, the inspector open on that actor showing its queue and `steps` rows, and the mode badge visible.
- **Video (about 30 to 60 s, `.webm`):** start the grid, select an actor and show its queue and database rows filling in, crash one actor partway through a step, show it resume at the next step with earlier steps marked skipped, trigger a crash wave, and show the crashed actors resume and finish.

## Risks and deferred items

### Risks

- Real mode depends on fetching the `1.8.2-actors` binary (GHCR access, glibc 2.39+). Fall back to In-process and report why.
- Killing the worker process interrupts every attempt running in it. Say so in the UI and log rather than implying only one actor died.
- `@restatedev/actors/internal` is a preview-internal export; pin 0.19.0 exactly.
- Large binary (about 286 MB) must stay out of git; media files stay under about 2 MB each.

### Deferred items

- `@restatedev/agents` agent turns (pi / LangGraph) surviving crashes: needs model access and is outside the approved pitch.
- Actor-to-actor calls with idempotency keys, `tx.send`, signals and cancellation.
- Larger swarms (hundreds or thousands of actors) and throughput charts.
- Embedding or linking Restate's own UI timeline.
