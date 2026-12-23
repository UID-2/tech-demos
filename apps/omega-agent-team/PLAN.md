# PLAN: Omega multi-agent team demo (`apps/omega-agent-team/`)

- **Status:** local plan and cloud-agent prompt only. Nothing has been pushed to `UID-2/tech-demos`, and `tracking/seen-bookmarks.json` was not touched.
- **Source post:** [Nikhil Pareek launches Omega](https://x.com/itsjustnikhil/status/2132530510383788200), posted 2026-12-14 17:37 UTC (Dec 14, 12:37 PM ET). Claims: runtime-planned agent teams for jobs that run for days, with verified steps and crash recovery; auditable long-term memory; a batteries-included Omega Agent harness; **Studio**, "a local IDE to debug multi-agent runs step by step"; an Omega TUI; "Any model. Apache-2.0." The post links https://github.com/future-agi/omega.
- **Upstream:**
  - Repo: https://github.com/future-agi/omega (Apache-2.0; `main` at `7a8d395` on 2026-12-22)
  - npm CLI: https://www.npmjs.com/package/@future-agi/omega
  - npm runtime: https://www.npmjs.com/package/@future-agi/omega-core (pulls in `@future-agi/omega-memory`)
  - Offline flagship example: `examples/docs/readme/incident-team.ts`, `incident-team-replies.ts`, `incident-team-output.ts`
  - Memory example: `examples/docs/readme/memory.ts` · Durability: `docs/public-docs/concepts/durability.md` · Studio: `packages/studio/README.md`
- **Checked while planning:** 2026-12-23, against the X post, the repo clone, the npm registry, and real installs in `/tmp/omega-probe` and `/tmp/omega-cli` on this box (Bun 1.4.4, Node 24.24.0, Debian 13 x86_64).

## Goal

For a single user, this demo shows **Omega** (Future AGI), an open-source TypeScript framework for long-running multi-agent teams, with auditable memory and step-by-step run debugging. The app is a one-page **incident team room**: the user runs Omega's flagship three-agent incident team (SRE, Reviewer, Developer) on a checkout outage, watches the team split the goal, hand work between members, get its first answer rejected by a verification check, grow a helper team "told why", and deliver the verified root cause and fix. Beside it, a step-by-step debugger replays the run's real Omega events, a memory panel shows what Omega Memory stored, recalled and logged, and a durable-runs panel submits a background job, kills its worker process mid-run, and shows a replacement worker recover it. "It works" means: `bun install && bun run dev` starts the app with no API keys; in the default **Local models · real Omega runtime** mode every delegation, verification, team growth, memory recall, trace event and crash recovery is executed by the real `@future-agi/omega-core` 1.8.3 runtime, while only the model replies come from deterministic local stand-ins, and the badge says exactly that; **Live** mode uses a real model provider only when its API key is present, and never silently falls back. One PR shows a screenshot and a video of the app running and states which mode was exercised.

## Verified facts

### Packages, versions, license, release age

| Item | Finding |
| --- | --- |
| Repo license | Apache-2.0. Workspace version in the repo is 1.8.2; workspace packages are named `@omega/*` and are private. The README warns: install `@future-agi/omega-*`, never `@omega/*` from npm (unrelated third party). |
| `@future-agi/omega` | CLI bundle (`omega` bin), Apache-2.0, `engines.node >= 22.18.0`, about 67 MB unpacked, optional `playwright` 1.65.1. |
| `@future-agi/omega-core` | Runtime library. Depends on `@future-agi/omega-memory` at the same exact version. `engines.node >= 22.18.0`. Exports `.`, `./testing`, `./workflow`, `./framework` and many more. |
| Latest | **1.9.0**, published 2026-12-21 05:41 UTC (core) and 05:59 UTC (CLI): Dec 21, 12:41 AM and 12:59 AM ET. |
| Previous | **1.8.3**, published 2026-12-20 10:46 UTC (core) and 11:01 UTC (CLI): Dec 20, 5:46 AM and 6:01 AM ET. Memory 1.8.3: Dec 20, 5:42 AM ET. |
| `minimumReleaseAge = 259200` | **1.9.0 is blocked today.** `bun add @future-agi/omega-core@1.9.0` failed with `No version matching "1.9.0" ... (blocked by minimum-release-age: 259200 seconds)`. `bun add @future-agi/omega-core` (unpinned) resolved to **1.8.3**. 1.9.0 becomes installable on Dec 24 after about 12:41 AM ET, so **pin 1.8.3 exactly** and do not rely on `latest`. |
| Integrity (bun.lock) | core 1.8.3 `sha512-tsZQTLHG864ELxO9yiyR6vrqc8qsHod0p/6lIonj5wCaZpzDN5nOxnF9qE/xrSd6A7hwNt/pdzSiO0B/whoFQg==`; memory 1.8.3 `sha512-8ngXYl1cTSIBfuwdC9UY3yrvBVmNJNsFZMfXU9a3TN8dUusZMY8jfbCK0z2B5bSVsTiEwzRvknH2P/h+Z8GZjw==`. |
| Telemetry | README: the CLI and TUI send anonymous usage events by default; disable with `OMEGA_TELEMETRY=0` or `DO_NOT_TRACK=1`. Future AGI tracing only when `FI_API_KEY` and `FI_SECRET_KEY` are set; `OMEGA_FI_TRACING=off` disables it. |

### What runs without an API key (exercised under Bun with `@future-agi/omega-core@1.8.3`)

| Feature | Result |
| --- | --- |
| Multi-agent society team (`runSocietyTree`) | **Real runtime, no key.** The README incident-team example, copied with the import changed from `@omega/core` to `@future-agi/omega-core`, ran under `bun`: team `sre (logs), reviewer (cause), dev (fix)`; first answer "the database ran out of connections" **rejected** by the check (`"14:05:40 db pool 97/100 connections in use" is after the first 500`); helper team grown "told why"; helper answer accepted on the node output and again after merge; accepted cause "deploy d-4812 set the payment timeout to 0 ms", fix "revert d-4812"; 11 model calls. The example's own comment: scripted models play the planner and members; "the society tree, the role bidding, the handoffs between subtasks, the check and the growth are the real runtime." |
| Society events | The result has `events` (23 in the run): `agent.task.delegated`, `agent.task.progress`, `agent.task.completed`, `agent.negotiation.updated` (with `metadata.kind === "verify"`, `phase` `node-output` or `post-merge`, `verifiedOk`, `reason`), `agent.society.expanded` (`trigger: "grow-on-struggle"`). Each event has `sequence`, `timestamp`, `nodeId`, `metadata`. Also `rootResult`, `metrics` (`totalNodes: 2`, `maxDepthReached: 1`), `trace`, `usage`. |
| Crew (`defineCrew`) with a tool | **Real runtime, no key.** With `functionModel` from `@future-agi/omega-core/testing` as provider id `local`, the Researcher called `lookup_fact`, the tool's `execute` ran (arguments `{"topic":"tides","callId":"c1"}`), the tool result went back to the model, and the Writer received the research through `context: ["research"]`. Result shape: `{ output, tasks: [{ id, agentId, output, attempts }] }`. Tools use `tool({ name, description, inputSchema: { topic: "string" }, execute })`; a JSON-Schema `parameters` field is rejected ("input.topic is not an allowed property"). |
| Testing doubles | `@future-agi/omega-core/testing` exports `scriptedModel`, `functionModel`, `echoModel`, `EchoModelProvider`, `installNetworkGuard`, replay helpers. It is Node-only (`node:fs`, `node:http`) and imported fine under Bun. A plain object `{ id, supports: ["text"], generate }` also works as a `ModelProvider`. |
| Trace (debugger data) | **Real.** `createOmega({ providers, trace: new FileTraceSink(path) })` then `app.run(agentId, input)` recorded 10 events for a run with one tool call: `run.started`, `agent.contract.evaluated`, `run.checkpointed`, `model.requested`, `model.responded`, `tool.started`, `tool.finished`, `model.requested`, `model.responded`, `run.finished`. `sink.list(traceId)` returns them and the file is written. `FileTraceSink` takes a **file** path, not a directory. |
| Memory (`FileMemoryStore`) | **Real, no key.** Stored "Ada prefers aisle seats." for `ada`; a later run with `run: { userId: "ada" }` returned it in `memoriesRecalled`; the same question for `bob` recalled nothing. `list("user")` returns records; `listOperations()` returns an audit log (`record.put` with `after`). The file on disk is encrypted (`omegaMemoryEncrypted`, aes-256-gcm), so read memory through the API, not the file. |
| Durable runs | **Real, no key.** `DurableRunController.submit` persisted a run as `queued`; a `DurableRunWorker` ran it to `succeeded`; a new controller on the same `FileDurableRunStore` saw the stored run. The store file is encrypted; use `store.get(id)` / `store.list()`. |
| Crash recovery | **Real process kill, no key.** A child `bun` process claimed the run and blocked inside the model call; it was killed with SIGKILL. The run stayed `running` with `assignedWorkerId: "child"`. A replacement controller then called `dispatchNext({ recoverStaleAfterMs: 2000 })` after waiting past the threshold; the run was recovered (`metadata.recoveredAt`, `previousStatus: "running"`) and finished `succeeded`. Note: `DurableRunWorker.run()` did **not** recover the stale run in this test even with `recoverStaleAfterMs` set; use `dispatchNext({ recoverStaleAfterMs })`. The docs say stale recovery re-sends the in-flight model turn. |
| Studio (`omega dev`) | **Real, no key.** `@future-agi/omega@1.8.3` installed under the age gate; `omega --version` printed `1.8.3`. `omega init app` scaffolded an echo-model project; `omega dev --no-open` served Studio on `127.0.0.1:4191`. `/studio/v1/*` needs `Authorization: Bearer <key>` from `.omega/studio.key`. `POST /studio/v1/runs` with `{ "entry": "agent", "input": "..." }` ran the echo agent to `succeeded`; the `workflow` entry paused at an approval (`waiting`). `GET /studio/v1/runs/:id/trace`, `/trace-tree` and `/checkpoints` returned real spans and checkpoints; traces are files in `.omega/studio/traces/<runId>.json`. Studio's worker loads TypeScript with tsx or Node type stripping. |

### What needs an API key

- Live model calls. `createProviderFromModel("openai:gpt-6.3-astra")` without a key failed with `No API key for openai. Set OPENAI_API_KEY and run again.`; `anthropic:claude-opus-5-5` failed with `No API key for anthropic. Set ANTHROPIC_API_KEY`. No paid key was available while planning, so **Live mode was not exercised**.

### Not verified (risks)

- Whether `runSocietyTree` accepts a live provider in place of the scripted planner and members in exactly the same options (`runtimeOptions.decompositionProvider`, `workerProvider`). The Live path must be checked by the build agent only if a key exists; otherwise Live stays disabled with the reason shown.
- Whether `onEvent` streams society events while the tree runs (the option exists in the call shape used above as a callback; if streaming is awkward, replay the returned `events` by `sequence` with a short delay, and label the debugger "replay of recorded events").
- Studio inside the demo app: optional. It needs the 67 MB CLI package and a project directory. Keep it out of the MVP unless everything else is done.

## MVP + outs

### MVP

- One page, `apps/omega-agent-team/`, with:
  - a **mode badge**: "Local models · real Omega 1.8.3" by default, with the note "model replies come from deterministic local stand-ins; orchestration, verification, memory, traces and recovery are the real Omega runtime"; or "Live · <vendor>:<model>" when Live is on; plus the reason when Live is unavailable;
  - an **incident team panel**: the goal, the log lines, the three members (SRE, Reviewer, Developer), a "Run incident team" button, and team cards that fill in as subtasks are delegated and completed;
  - a **verification lane**: the first answer, the check's rejection with its reason, the helper team grown "told why", the accepted cause, evidence quote and fix;
  - a **step debugger** (Studio-style): the ordered event timeline for the selected run with step controls (previous, next, play), showing delegations, completions, verification verdicts and team growth, plus the core trace events (`model.*`, `tool.*`, `run.*`) for agent runs recorded by `FileTraceSink`;
  - a **crew + tool panel**: a small Researcher → Writer crew with the `lookup_fact` tool, showing the tool call and result from the real trace;
  - a **memory panel**: add a memory for a user, ask a question as that user or another user, and show `memoriesRecalled`, stored records and the `listOperations()` audit log;
  - a **durable runs panel**: submit a job, start a worker child process, "Crash worker" (SIGKILL the child mid-run), then "Recover" with a replacement worker through `dispatchNext({ recoverStaleAfterMs })`, showing statuses and `recoveredAt`;
  - an **event log** tagged with mode.
- A local Bun server runs Omega server-side; the browser never imports Omega.
- `bun run dev` starts the server and Vite with one command.

### Outs

- Auth, multi-user, hosted deployment, the Future AGI platform, telemetry.
- Omega Agent harness, TUI chat, browser/computer use, voice, self-improvement (RSI), benchmarks.
- Embedding the full Studio UI (optional stretch only), 2,000-agent scale, distributed leases.
- Postgres/SQLite durable stores; the file stores are enough.

## Architecture

```
Browser (React + shadcn Lyra)
 ├─ Mode badge / Live toggle
 ├─ Incident team panel ─▶ POST /api/team/run
 ├─ Step debugger       ◀─ GET /api/runs/:id  (events + trace)
 ├─ Crew + tool panel   ─▶ POST /api/crew/run
 ├─ Memory panel        ─▶ POST /api/memory, POST /api/memory/ask, GET /api/memory
 └─ Durable runs panel  ─▶ POST /api/durable/submit, /api/durable/start, /api/durable/crash, /api/durable/recover

Bun server (server/index.ts; Vite proxies /api)
 ├─ mode.ts       picks Local or Live from env; never swaps silently
 ├─ providers/    local scripted planner + members (adapted from incident-team-replies.ts); live provider via createProviderFromModel
 ├─ team.ts       runSocietyTree with the incident check
 ├─ crew.ts       defineCrew + lookup_fact tool, FileTraceSink
 ├─ memory.ts     FileMemoryStore under .data/
 ├─ durable.ts    FileDurableRunStore + child worker process (Bun.spawn), SIGKILL, dispatchNext recovery
 └─ .data/        gitignored runtime files
```

### Modes

- **Local models · real Omega runtime (default):** the planner and members are deterministic local `ModelProvider`s adapted from the upstream `incident-team-replies.ts`; crew, memory and durable runs use `functionModel` from `@future-agi/omega-core/testing`. Everything else is real Omega. Badge text must name both facts.
- **Live:** enabled only when `OMEGA_MODEL=<vendor>:<model>` and that vendor's key (for example `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) are set in the server environment. If Live is requested without a key, return an error that names the missing variable; do not run local models and label the result Live.
- If `@future-agi/omega-core` fails to load, the server reports the error. Do not ship a hand-written imitation labelled as Omega.

### Security hygiene

- Route params such as `:id` must match `^[A-Za-z0-9_-]{1,80}$` and an existing run; otherwise 404 JSON.
- Start child processes with `Bun.spawn(["bun", "server/durable-worker.ts", ...])` argument arrays, never a shell string. Kill only the child this server started.
- Request bodies: limit size, validate user ids and memory text lengths, reject unknown fields.
- Bind to localhost. Never commit `.env`, `.data/`, `.omega/` or a Studio key. Set `OMEGA_TELEMETRY=0`, `DO_NOT_TRACK=1` and `OMEGA_FI_TRACING=off` in the server and child env.

## Task list

1. **Scaffold:** `bun create vite /tmp/omega-agent-team --template react-ts`, move into `apps/omega-agent-team/`, keep `PLAN.md`; write `bunfig.toml` with `minimumReleaseAge = 259200` before installing; add `@future-agi/omega-core@1.8.3` exactly; add shadcn/ui Lyra (`radix-lyra`).
2. **Server + mode:** Bun server, `/api/mode`, mode selection, env flags for telemetry off. Test mode selection.
3. **Incident team slice:** port the incident team and replies to `@future-agi/omega-core`; `POST /api/team/run` returns events, verdicts, accepted result and metrics; UI team cards and verification lane.
4. **Step debugger slice:** store each run's events and trace; `GET /api/runs/:id` with id validation; timeline with previous/next/play.
5. **Crew + tool slice:** Researcher → Writer crew with `lookup_fact`; show tool call and result from the trace.
6. **Memory slice:** put, ask as user, list records, audit operations; show isolation between users.
7. **Durable crash-recovery slice:** submit, start child worker, crash with SIGKILL, recover with `dispatchNext({ recoverStaleAfterMs })`; show statuses and `recoveredAt`.
8. **Live mode wiring:** provider from `OMEGA_MODEL` when the key exists; clear disabled reason otherwise. Do not claim Live was exercised unless a key was present.
9. **Polish:** badges, event log, app `README.md`, `.env.example` with empty values, `.gitignore`.
10. **Validate:** `bun test`, `bun run build`; Playwright screenshot and `.webm` video; open one PR against `main`.

## Stack with rationale

- **Bun**: repo standard for runtime, package manager and tests; ran Omega 1.8.3 in planning.
- **Vite + React + TypeScript** (`bun create vite --template react-ts`): repo scaffold convention.
- **shadcn/ui Lyra (`radix-lyra`)**: repo UI convention.
- **`@future-agi/omega-core@1.8.3`**: the real Omega runtime, memory (via its `omega-memory` dependency), durable runs and traces; newest version allowed by the 3-day age gate today.
- **`@future-agi/omega-core/testing`**: official deterministic model doubles, so local runs exercise the real runtime without keys.
- **`Bun.serve`**: small local API without another framework.
- **Playwright** (dev only): screenshot and video capture.

## File layout

```
apps/omega-agent-team/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .env.example  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  scripts/{dev.ts, capture.ts}
  server/{index.ts, mode.ts, team.ts, crew.ts, memory.ts, durable.ts, durable-worker.ts, validate.ts}
  server/providers/{local-incident.ts, live.ts}
  server/omega-examples/{incident-team.ts, incident-team-replies.ts}   # adapted from upstream, Apache-2.0 notice kept
  src/{App.tsx, components/...}
  tests/{team.test.ts, memory.test.ts, durable-recovery.test.ts, mode.test.ts, validate.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Team: local run ends accepted, with one rejected `node-output` verdict, one `agent.society.expanded`, and the accepted cause naming deploy d-4812.
- Crew: `lookup_fact` executes once and the trace has `tool.started` and `tool.finished`.
- Memory: `ada` recalls the stored fact; `bob` does not; `listOperations()` has the `record.put`.
- Durable: after SIGKILL the run is `running`; after recovery it is `succeeded` with `metadata.recoveredAt`.
- Mode: Live requested without a key returns an error and does not run local models; default is Local.
- Validation: bad run ids return 404.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/omega-agent-team/` with no API keys.
- The incident team run shows delegation, rejection, helper team growth and the verified result.
- The debugger steps through the real recorded events.
- Memory, crew tool call and durable crash recovery work against the real runtime.
- The badge says "Local models · real Omega 1.8.3" or "Live · <model>", never a bare "Real" for scripted model replies.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video and says which mode ran.
- No secrets, no `.data/`, no changes outside `apps/omega-agent-team/`.

## Demo capture

- **Screenshot:** incident team finished, verification lane showing the rejection and the accepted cause and fix, debugger on the growth step, mode badge visible.
- **Video (30 to 60 s, `.webm`):** run the incident team, step through the debugger, run the crew tool call, store and recall a memory as `ada` and as `bob`, submit a durable job, crash its worker, recover it.

## Risks and deferred items

### Risks

- 1.9.0 passes the age gate after Dec 24 about 12:41 AM ET; keep the exact 1.8.3 pin anyway.
- Omega declares Node >= 22.18; it ran on Bun 1.4.4 in planning, but if a Node-only API fails under Bun in the cloud VM, run the Omega server with Node 22.18+ as the child runtime and report it.
- Live mode is unverified because no key was available.
- Stale recovery re-sends the in-flight model turn; say so in the UI.

### Deferred items

- Embedding the real Studio UI from `omega dev` (verified working with the echo model) as a linked panel.
- Omega Agent harness, TUI, self-improvement loops, benchmark claims from the README.
- Update the root `README.md`: `AGENTS.md` tells cloud agents not to change root files, so the demo is documented in the app's own `README.md`.
