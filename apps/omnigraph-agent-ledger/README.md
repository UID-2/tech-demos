# Omnigraph Agent Ledger

A single-user demo of [Omnigraph](https://github.com/ModernRelay/omnigraph) **v0.18.1**: a typed graph of tickets, specs, and agent runs, with Git-style branches, three-way merge, branch diffs, and combined graph + BM25 search.

The UI is React + Vite with shadcn/ui in the Lyra style (`radix-lyra`). A local Bun server runs the pinned `omnigraph` CLI against a file-backed graph (`--target .data/ledger.omni`). The npm package `@modernrelay/omnigraph` is not used: npm only has 0.17.1, and that SDK needs the cluster server.

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173. One command starts everything:

- `scripts/setup-omnigraph.ts` downloads the pinned v0.18.1 archive if `.omnigraph/bin/omnigraph` is missing, checks the SHA-256, and extracts the CLI
- the Bun API on port 3001
- Vite on port 5173, proxying `/api` to the Bun server

`bun test` covers CLI argument building, JSON parsing, agent branch targeting, the Mock engine, and the Real engine when the binary is present. `bun run build` typechecks and builds the client.

## Real and Mock

**Real mode is the default** whenever a working Omnigraph 0.18.x CLI is found (`OMNIGRAPH_BIN`, then `.omnigraph/bin/omnigraph`, then `omnigraph` on `PATH`). Every branch, write, diff, search, and merge goes to the real engine. The badge reads `Real · Omnigraph <version>`.

**Mock mode** is used when `MODE=mock`, or when the binary cannot be installed or run (unsupported platform, glibc older than 2.39, download or checksum failure). Mock is an in-memory simulation with the same response shapes. It is always badged `Mock · simulated` and shows the reason. Mock is not Omnigraph.

If a Real CLI call fails, the UI shows that error. The server does not substitute Mock output for a failed Real request.

Copy `.env.example` to `.env` only if you need to force Mock or point at a specific binary. Do not commit `.env`.

## What the page does

1. **Start agents** creates `agent/triage`, `agent/fixer`, and `agent/docs` from `main`.
2. Each lane runs scripted steps that write only on that agent's branch.
3. **Run all agents in parallel** advances the three branches concurrently.
4. The graph view draws the selected branch from `omnigraph export` and highlights changes from `branch diff "<branch>" into main`.
5. Search runs BM25 over tickets, optionally restricted to tickets linked from a spec or an agent run.
6. Merge preview is a dry run. Merge publishes `fast_forward`, `merged`, or `already_up_to_date`.
7. **Stage conflict** recreates fixer and docs from `main` and sets `T-107.status` differently. Merging the first succeeds; merging the second is refused with `divergent_update`.

## Pinned CLI

| Archive | SHA-256 |
| --- | --- |
| `omnigraph-linux-x86_64.tar.gz` | `72a5e244b73a593c09d44aeb7e66812d8acbf9d76a32b03e2b10a36df539a10c` |
| `omnigraph-linux-arm64.tar.gz` | `7974ba474c7f0e819e7e1a999d2d158d338327a1e5da299cf77bc8c84f10478d` |

The binary and the local graph live in `.omnigraph/` and `.data/`, which are gitignored.
