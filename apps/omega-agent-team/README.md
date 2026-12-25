# Omega incident team room

Single-user demo of [Omega](https://github.com/future-agi/omega) (`@future-agi/omega-core` 1.8.3): a three-agent incident team, a step debugger over real society and trace events, a Researcher → Writer crew with a `lookup_fact` tool, user-scoped memory, and durable crash recovery.

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173. No API key is required.

Default mode is **Local models · real Omega 1.8.3**. Model replies come from deterministic local stand-ins. Orchestration, verification, tools, memory, traces and recovery run on the real Omega runtime.

**Live · \<vendor\>:\<model\>** is available only when `OMEGA_MODEL` and that vendor's API key are set on the server. If Live is requested without a key, the API returns an error naming the missing variable and does not run local models under the Live label.

## Scripts

- `bun run dev` starts the Bun API on `127.0.0.1:3001` and Vite on `127.0.0.1:5173`
- `bun test` runs the critical runtime checks
- `bun run build` typechecks the UI and builds the static bundle

Runtime files stay in gitignored `.data/`. Telemetry is off (`OMEGA_TELEMETRY=0`, `DO_NOT_TRACK=1`, `OMEGA_FI_TRACING=off`).
