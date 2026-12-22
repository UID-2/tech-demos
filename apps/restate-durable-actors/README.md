# Restate Durable Actors

A single-user crash-and-resume swarm playground for **Restate Durable Actors** (`@restatedev/actors` 0.19.0). Each actor key has a sequential queue of invocations and its own SQLite-compatible database (`ctx.db`) stored in Restate. After a crash, Restate runs the handler again from its first line against whatever it committed. This demo records each finished step and skips steps that are already recorded.

The UI is React + Vite with shadcn/ui in the Lyra style (`radix-lyra`). `bun run dev` starts the UI, the control server, and, in Real mode, the actors Restate server plus a supervised worker.

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173.

- Vite on port 5173 proxies `/api` to the control server on port 3001.
- Real mode also uses Restate ingress `8080`, admin `9070`, and the worker on `9080`.

`bun test` covers actor resume, per-key queues, and mode selection. `bun run build` typechecks and builds the client.

## Real and In-process

**Real mode** is the default. The control server fetches `restate-server` from `ghcr.io/restatedev/restate:1.8.2-actors` (Docker if present, otherwise the public GHCR registry), caches it in gitignored `.restate/`, registers the Bun-served `worker` actor, and supervises that worker so it restarts after a crash. Crashes are real process kills. The released npm `@restatedev/restate-server` is not used: it cannot run actors.

A crash of one actor writes a marker that the running step sees halfway through, then the worker calls `process.exit(137)`. That kill ends every attempt running in the worker. The supervisor restarts the worker and Restate retries each interrupted invocation from its committed steps. The event log says so.

**In-process mode** is the fallback when `MODE=inprocess`, or when the Real server cannot be obtained. It runs the same `worker` actor through `invoke` from `@restatedev/actors/internal` over in-memory stores, with simulated queues and retries. The badge always reads **In-process · simulated scheduler**. Those results are not Restate.

`MODE=real` requires Real mode and shows an error if it cannot start. It does not fall back silently.

## What to try

1. Start a grid of 12 actors. Each tile runs a five-step job (`ingest` → `publish`).
2. Select an actor and watch its queue and `steps` / `attempts` / `events` rows.
3. Crash one actor mid-step. On resume, earlier steps are marked skipped and the attempt number rises.
4. Trigger a crash wave and watch the interrupted actors finish without redoing committed work.

## Limits

- Developer preview APIs from `@restatedev/actors` 0.19.0.
- Small grids only (6, 12, or 16 actors).
- No actor-to-actor calls, auth, or persistence across app restarts.
