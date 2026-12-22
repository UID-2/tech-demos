# PLAN: Omnigraph Agent Ledger (`apps/omnigraph-agent-ledger/`)

- **Approved:** 2026-12-22 by Preston
- **Source post:** [Akshay Pachaar on Omnigraph](https://x.com/akshay_pachaar/status/2133181870401839204) (Agent Examples bookmarks)
- **Upstream:**
  - Repo: https://github.com/ModernRelay/omnigraph (MIT, Rust, "Object-storage native graph database with branching and typed ontology")
  - Quickstart: https://github.com/ModernRelay/omnigraph/blob/main/docs/user/quickstart.md
  - Install: https://github.com/ModernRelay/omnigraph/blob/main/docs/user/install.md
  - Branches: docs/user/branching/index.md · Diffs: docs/user/branching/changes.md · Merge: docs/user/branching/merge.md
  - Queries: docs/user/queries/index.md · Search: docs/user/search/index.md · Embeddings: docs/user/search/embeddings.md
  - Mutations and loads: docs/user/mutations/index.md
  - TypeScript SDK: https://www.npmjs.com/package/@modernrelay/omnigraph · https://github.com/ModernRelay/omnigraph-ts
- **Checked while planning:** 2026-12-22. Latest stable release **v0.18.1** (published 2026-12-10 07:08 UTC, 2:08 AM ET). Latest edge prerelease `edge-20261221-50b30ba` (2026-12-22 05:46 UTC). npm `@modernrelay/omnigraph` `latest` is **0.17.1** (published 2026-11-28 13:44 UTC). PyPI `omnigraph` latest is 0.18.0 (2026-12-13). The real v0.18.1 Linux x86_64 binary was downloaded, checksum-verified and exercised on the planning box (Debian 13, glibc 2.41).

## Goal

For a single user, this demo shows **Omnigraph**, a graph database built for long-running agents: a typed ontology, Git-style branches with three-way merge, and graph traversal plus full-text and vector search in one query language. The app is a one-page **agent ledger**: a local Omnigraph graph of tickets, specs and agent runs. The user starts parallel agent branches off `main` (for example `agent/triage`, `agent/fixer`, `agent/docs`), runs each agent's scripted steps so every branch updates its own tickets and run states without touching the others, watches the live graph per branch, reviews each branch's diff against its merge base, runs combined graph + text searches on any branch, and merges branches back into `main`, including a deliberate conflict between two agents. "It works" means: `bun install && bun run dev` starts the app with no API keys; in **Real mode** (the default whenever the Omnigraph CLI is available) every branch, write, diff, search and merge is executed by the real Omnigraph engine on a local graph file, and the UI badge reads "Real · Omnigraph 0.18.1"; if the binary cannot be installed or run, the app falls back to **Mock mode**, a clearly badged in-memory simulation ("Mock · simulated"), and the PR says so. `bun test`, `bun run build` and Playwright capture pass in either mode. One PR shows a screenshot and a video of the app running and states whether Real Omnigraph was exercised.

## Verified Omnigraph facts

Checked on 2026-12-22 against the repo README, `docs/user/`, the built-in agent skill (`skills/omnigraph/`), GitHub releases, npm and PyPI, and by running the real **v0.18.1** CLI against local graphs on the planning box. Items marked **(exercised)** were run for real; everything else comes from the docs.

### Availability, license, install

| Item | Finding |
| --- | --- |
| License | MIT (`LICENSE`: "Copyright (c) 2026 EQTR, Inc. and Omnigraph contributors") |
| Engine | Rust, prebuilt binaries. Release archives hold `omnigraph` (CLI), `omnigraph-server` and `omnigraph-azure-admission`. Linux x86_64 and arm64, macOS arm64, Windows x86_64. Linux binaries need **glibc 2.39+** (Ubuntu 24.04, Debian 13). |
| Latest stable | **v0.18.1**, published 2026-12-10 07:08 UTC (more than 3 days old). Reports `http-contract 0.14`, `internal-schema 20`. **(exercised:** `omnigraph version`**)** |
| Newer builds | Nightly `edge-*` prereleases (latest `edge-20261221-50b30ba`, 2026-12-22). `main` docs describe 0.18.2 / contract 0.15 in places. Do not use edge builds. |
| Install script | `curl -fsSL https://raw.githubusercontent.com/ModernRelay/omnigraph/main/scripts/install.sh \| bash` installs the latest stable into `~/.local/bin`, verifies SHA-256, and verifies build provenance when `gh` is signed in. `VERSION=v0.18.1` pins a tag; `INSTALL_DIR` picks the folder; `ARCHIVE_SHA256=<digest>` pins the archive digest. |
| Archive checksums (v0.18.1) | `omnigraph-linux-x86_64.tar.gz` = `72a5e244b73a593c09d44aeb7e66812d8acbf9d76a32b03e2b10a36df539a10c` **(exercised: matched)**. `omnigraph-linux-arm64.tar.gz` = `7974ba474c7f0e819e7e1a999d2d158d338327a1e5da299cf77bc8c84f10478d`. |
| Size | The x86_64 archive is about 223 MB; the extracted `omnigraph` binary about 290 MB. Never commit binaries or graph data. |
| TypeScript SDK | `@modernrelay/omnigraph` on npm, MIT, requires Node >= 22. npm `latest` is **0.17.1** (2026-11-28). The SDK repo source targets server 0.18.1, but 0.18.x is **not published on npm**. The SDK only talks to `omnigraph-server` over HTTP. |
| Python SDK | `omnigraph` on PyPI, latest 0.18.0 (2026-12-13), HTTP client. Not needed. |
| crates.io | The crate named `omnigraph` (0.0.1) belongs to an unrelated project (`ielm/omnigraph`). Do not use it. |
| Server | `omnigraph-server` is cluster-only ("It has no single-graph boot mode") and needs a cluster bundle, bootstrap and bearer tokens. Not needed for a local single-user demo. |

**Decision:** drive the real **CLI** against a **local file-backed graph** (`--target ./<dir>.omni`) from a small local Bun server. This needs no server process, no cluster bootstrap, no SDK and no keys, and it was verified end to end. The npm SDK is not used: it needs the cluster server, and npm has no 0.18.x release.

**Release age:** the Omnigraph binary is a GitHub release asset, not a Bun package, so `minimumReleaseAge` does not apply to it; it is pinned by tag and SHA-256 anyway. No npm package from Omnigraph is installed. Any npm dependency must satisfy `minimumReleaseAge = 259200`.

### Local graph commands (all exercised on v0.18.1 unless noted)

| Task | Command | Notes |
| --- | --- | --- |
| Create graph | `omnigraph init --schema ledger.pg ledger.omni` | Creates an empty graph with the schema. |
| Seed / bulk write | `omnigraph load --data seed.jsonl --mode overwrite --target ./ledger.omni` | JSONL: `{"type":"Ticket","data":{...}}` and `{"edge":"Specifies","from":"S-1","to":"T-101"}`. Keyed `slug` values become node ids. |
| Load modes (0.18.1) | `--mode overwrite \| append \| merge` | **(exercised)** 0.18.1 accepts `overwrite`, `append`, `merge`. `upsert` is **rejected** by this CLI even though `main` docs list `upsert \| replace`. `merge` upserts by key. `--branch <b>` writes a branch. |
| Read query | `omnigraph query <name> --query file.gq --params '{...}' --branch <b> --json --target ./ledger.omni` | JSON: `{ query_name, target, row_count, columns, rows, graph_commit_id }`; ranked reads add `ranking`. `--format table\|csv\|jsonl\|json`. |
| Inline query | `omnigraph query -e 'query n() { ... }' n --json ...` | Inline GQ must declare `query <name>` and the name is passed as the positional argument; bare `match { ... }` fails with `Q001 expected query_file`. **(exercised)** |
| Mutation | `omnigraph mutate <name> --query file.gq --params '{...}' --branch <b> --json ...` | GQ `insert`, `upsert`, `update ... set {...} where ...`, `delete`. One mutation publishes one commit; `--json` returns `affected_nodes`, `affected_edges`, `commit.graph_commit_id`. `--if-commit` gives compare-and-swap. |
| Create branch | `omnigraph branch create agent/triage --from main --target ./ledger.omni` | Names may contain letters, digits, `. - _ /`; `main` is reserved; live names must not be path prefixes of each other. |
| List branches | `omnigraph branch list --detailed --json --target ./ledger.omni` | `{ branches: [...], details: [{ name, head, from, from_commit_id, created_at, updated_at, ... }] }`; times are Unix microseconds. |
| Branch diff | `omnigraph query -e 'branch diff "agent/triage" into main' --json --target ./ledger.omni` | Rows `{ kind: node\|edge, type, id, op: insert\|update\|delete, before, after }`; `before`/`after` hold `properties` (edges also `endpoints`). `page` holds `from_commit_id`, `to_commit_id`, `base_commit_id`. Branch diff compares against the merge base. Also `omnigraph diff --from <a> --to <b>`. |
| Merge preview | `omnigraph branch merge <b> --into main --dry-run --json ...` or `omnigraph query -e 'branch merge "agent/triage" into main dry run' --json ...` | Reports the outcome or the conflict list and writes nothing. |
| Merge | `omnigraph branch merge <b> --into main [--delete-branch] --json --target ./ledger.omni` | Outcomes: `already_up_to_date`, `fast_forward`, `merged` (three-way). The source branch stays unless `--delete-branch`. |
| Merge conflict | same | **(exercised)** Two branches that set `T-102.status` differently: the second merge exits 1 with JSON `{ "error": "merge conflicts: node type 'Ticket', entity id 'T-102' (divergent_update)", "code": "conflict", "merge_conflicts": [{ entity_kind, type_name, entity_id, kind, message }] }`. Nothing is published; both sides keep their data. Conflict kinds: `divergent_insert`, `divergent_update`, `delete_vs_update`, `orphan_edge`, `unique_violation`. |
| Export graph | `omnigraph export --branch <b> --target ./ledger.omni` | JSONL of every node and edge on that branch, with `id`, `from`, `to`. Use it to draw the graph view. |
| History | `omnigraph commit list [--branch <b>] --json ...`, `omnigraph commit changes <commit-id> --json` | Merge commits carry `merged_parent_commit_id`. |
| Schema | `omnigraph schema show --target ./ledger.omni` | Prints the stored `.pg`. |

Quote branch names containing `/`, `-` or `.` inside GQ statements, for example `'branch diff "agent/triage" into main'`.

### Parallel branches (exercised)

- Three branches `agent/triage`, `agent/fixer`, `agent/docs` were created from `main`, and three CLI processes wrote to them **at the same time** (a mutation on triage, a load on fixer, a mutation on docs). All succeeded, each branch showed only its own changes, and `main` was unchanged.
- Three rounds of interleaved writes from two processes on two different branches all succeeded with no lost writes (5 runs each landed on the right branch). Two concurrent `merge`-mode loads on the **same** branch also both succeeded.
- Merging the three agent branches into `main` one after another succeeded (`merged`), and `main` then held all three agents' changes.

### Search (exercised unless noted)

- Full-text needs an index on the property: declare `body: String @index` on a node. `bm25($t.body, $q)` ranks, `search($t.body, $q)` filters inside `match`. The analyzer folds case and stems, but `"timeout"` did **not** match `"times out"`.
- Graph + text in one query works:
  ```gq
  query graph_text($q: String) {
    match {
      $s: Spec
      $s specifies $t
    }
    return { $s.slug as spec, $t.slug as ticket, $t.title as title, bm25($t.body, $q) as score }
    order { bm25($t.body, $q) desc }
    limit 10
  }
  ```
  Edge names are written in lower camel case in traversals (`Specifies` → `specifies`, `WorksOn` → `worksOn`). A traversal constrained by a text **ranking** returned rows ranked by BM25, including rows with score 0; use `search(...)` in `match` when only text matches should be returned.
- Loads warn that "declared indexes are not current"; queries still answered correctly by scanning. `omnigraph index build --target ./ledger.omni` built the full-text indexes.
- Vector and hybrid: `nearest($t.embedding, $q)` and `rrf(nearest(...), bm25(...))`. A text argument to `nearest` needs an embedding provider; with none configured it failed with "OPENROUTER_API_KEY or OPENAI_API_KEY is required". `OMNIGRAPH_EMBED_PROVIDER=mock` runs with no key but produces non-semantic vectors. Passing an explicit vector, `rrf(nearest($t.embedding, $v), bm25($t.body, $q))`, worked with no provider and no key.

### Not verified (risks)

- Only Linux x86_64 on Debian 13 was run. An arm64 VM should work with the arm64 archive; a VM with glibc older than 2.39 cannot run the binary (then Mock mode).
- Behaviour under very heavy concurrent writes, and branch creation racing with writes, was not stress-tested.
- Cloud-agent network access to GitHub release downloads was not tested.

## MVP + outs

### MVP

- One page with:
  - a **mode badge**: "Real · Omnigraph <version>" or "Mock · simulated", with a short reason when Mock is used;
  - a **branch bar**: `main` plus the agent branches, each with its head commit (short id), last-updated time and merge state; buttons "Start agents" (create the three branches off `main`), "Reset ledger" (rebuild and reseed the graph);
  - **agent lanes**, one per agent (Triage, Fixer, Docs), each with a "Run next step" and "Run all steps" button and a step log; each step writes only to that agent's branch (creates or updates an `AgentRun`, links it to a ticket with `WorksOn`, changes ticket status/priority, sometimes adds a spec link);
  - a **"Run all agents in parallel"** button that advances every agent concurrently, to show isolation;
  - a **graph view** of the selected branch (tickets, specs, agent runs and their edges), drawn from `omnigraph export`, with nodes changed on that branch highlighted from its branch diff; clicking a branch in the branch bar switches the view;
  - a **diff panel** for the selected branch: rows from `branch diff "<b>" into main` with op (insert/update/delete), type, id and before → after field changes;
  - a **search panel**: text box plus a scope selector (all tickets · tickets linked to a spec · tickets worked on by an agent run), running graph + BM25 queries on the selected branch, showing scores;
  - a **merge panel**: per branch "Preview merge" (dry run), "Merge into main", the outcome (`fast_forward` / `merged` / `already_up_to_date`), and a conflict card when a merge is refused (`divergent_update` on a ticket), plus a "Stage conflict" action that makes two agents edit the same ticket differently so the conflict can be shown.
- Seed data: about 8 tickets, 3 specs, a few `DependsOn` links, written as committed JSONL.
- Local Bun server runs the CLI; `bun run dev` starts everything with one command.
- Real mode whenever the binary works; Mock fallback otherwise.

### Outs

- `omnigraph-server`, clusters, the TypeScript/Python SDKs, MCP, Studio, Cedar policy, S3 storage.
- Real LLM agents: agent steps are scripted, deterministic scenarios. The demo shows Omnigraph's branching and search, not agent reasoning.
- Paid embedding providers and semantic vector search (optional explicit-vector hybrid is deferred).
- Auth, multi-user, conflict-resolution editing UI, schema evolution, time travel UI.

## Architecture

```
Browser (React + shadcn Lyra)
 ├─ Branch bar ─────────────▶ GET  /api/state?branch=<b>      ─▶ { mode, version, branches, graph, diff }
 ├─ Agent lanes ────────────▶ POST /api/agents/start | /api/agents/:id/step | /api/agents/run-parallel
 ├─ Search panel ───────────▶ POST /api/search { branch, q, scope }
 ├─ Merge panel ────────────▶ POST /api/merge/preview | /api/merge { branch } | POST /api/conflict/stage
 └─ Reset ──────────────────▶ POST /api/reset

Local server (Bun.serve, server/index.ts; Vite proxies /api to it, as in gemini-transcribe-studio)
 ├─ server/engine.ts     picks Real or Mock once at startup
 ├─ server/omnigraph.ts  Real: spawns the pinned `omnigraph` CLI with --json, parses stdout/stderr
 ├─ server/mock.ts       Mock: in-memory branch store with the same response shapes
 ├─ server/agents.ts     scripted agent scenarios (shared by Real and Mock)
 └─ graph/*.pg, *.gq, seed.jsonl
```

### Real vs Mock mode

- **Real mode is the default** when a working Omnigraph CLI is found. Locate it in this order: `OMNIGRAPH_BIN`, `apps/omnigraph-agent-ledger/.omnigraph/bin/omnigraph`, then `omnigraph` on `PATH`. Check it with `omnigraph version` and require 0.18.x.
- `scripts/setup-omnigraph.ts` (run by `bun run setup`, and automatically by `bun run dev` when the binary is missing) downloads the pinned **v0.18.1** archive for the current Linux architecture, verifies its SHA-256 against the checksums above, extracts it into `.omnigraph/bin/` (gitignored), and prints the version. Equivalent installer form: `curl -fsSL https://raw.githubusercontent.com/ModernRelay/omnigraph/main/scripts/install.sh | VERSION=v0.18.1 ARCHIVE_SHA256=<digest> INSTALL_DIR="$PWD/.omnigraph/bin" bash`.
- `MODE=mock` forces Mock. If the binary is missing and setup fails (no network, unsupported platform, glibc < 2.39, checksum mismatch), start in Mock and show the reason in the badge and server log.
- On startup in Real mode the server creates `.data/ledger.omni` from `graph/ledger.pg` and loads `graph/seed.jsonl` with `--mode overwrite`. Reset deletes and rebuilds it. Both paths are gitignored.
- The server **serializes CLI calls per branch** (a simple per-branch promise queue) and allows different branches to run in parallel. Cross-branch parallelism is what the demo shows.
- **Never fake Real results with Mock.** If a Real CLI call fails, return the error to the UI and show it; do not fall back to Mock for that request, and never label Mock output as Real. The badge comes from the server's actual engine, reported by `GET /api/config`.
- Mock implements the same engine interface in memory: branches copied from `main`, per-branch writes, a diff against the merge base, simple token-overlap text scoring for search, and three-way merge with `divergent_update` detection. Mock responses use the same shapes the UI parses from Real JSON. The README says Mock is a simulation, not Omnigraph.

### Schema (`graph/ledger.pg`)

```pg
node Ticket {
  slug: String @key
  title: String
  body: String @index
  status: String
  priority: I64?
}

node Spec {
  slug: String @key
  title: String
  body: String @index
}

node AgentRun {
  slug: String @key
  agent: String
  state: String
  summary: String? @index
}

edge Specifies: Spec -> Ticket
edge WorksOn: AgentRun -> Ticket
edge DependsOn: Ticket -> Ticket
```

This schema was initialized, loaded and queried on v0.18.1 during planning.

### Agent scenarios (`server/agents.ts`)

- **Triage** on `agent/triage`: insert `AgentRun` `run-triage-1` (running), set a ticket to `triaged` and raise its priority, insert `WorksOn`, then mark the run `done`.
- **Fixer** on `agent/fixer`: insert a run, link it to a ticket, move the ticket to `in_progress` then `fixed`, mark the run `done`.
- **Docs** on `agent/docs`: insert a run, add a `Spec` and a `Specifies` edge to a ticket, move the ticket to `in_review`.
- **Conflict**: after the merges above, two branches (for example `agent/fixer` and `agent/docs`, recreated from the new `main`) set the same ticket's status differently; merging the first succeeds and merging the second is refused with `divergent_update`.
- Steps are GQ mutations or JSONL loads (`--mode merge` for keyed upserts) on the agent's branch.

### Graph view

Parse `omnigraph export --branch <b>` JSONL into nodes and edges. Lay it out simply (columns by type: Specs · Tickets · Agent runs) with inline SVG; no graph library is needed. Highlight nodes and edges that appear in the branch diff.

### Search scopes

- All tickets: `bm25($t.body, $q)` over `Ticket`.
- Tickets linked to a spec: `$s: Spec` `$s specifies $t`, ranked by `bm25($t.body, $q)`.
- Tickets worked on by an agent run: `$r: AgentRun` `$r worksOn $t`, ranked by `bm25($t.body, $q)`.
- Each scope has a variant that adds `search($t.body, $q)` to keep only text matches (a toggle "Only text matches").

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/omnigraph-agent-ledger --template react-ts`, then move the files into `apps/omnigraph-agent-ledger/`, keeping this `PLAN.md`.
- [ ] Create `apps/omnigraph-agent-ledger/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`, then add Tailwind and shadcn/ui with `style: radix-lyra` (see `apps/gemini-transcribe-studio/components.json` or `apps/gemini-decisions-triage/components.json`).
- [ ] Add `scripts/setup-omnigraph.ts`: pinned v0.18.1 download, SHA-256 check, extract to `.omnigraph/bin/`, version check.
- [ ] Add `graph/ledger.pg`, `graph/seed.jsonl`, `graph/queries.gq` (status lists, search scopes, runs) and `graph/mutations.gq` (agent steps).
- [ ] Add the Real engine (`server/omnigraph.ts`): CLI runner with `--json`, per-branch queue, init/seed/reset, branches, agent writes, export, branch list, branch diff, search, merge preview, merge, conflict parsing.
- [ ] Add the Mock engine (`server/mock.ts`) with the same interface and response shapes.
- [ ] Add engine selection (`MODE`, binary discovery, setup failure → Mock) and `GET /api/config`.
- [ ] Add the local Bun server routes and `scripts/dev.ts` so `bun run dev` runs setup if needed, then the Bun server and Vite together; proxy `/api` in `vite.config.ts`.
- [ ] Add the scripted agent scenarios.
- [ ] Build the UI: mode badge, branch bar, agent lanes with step logs, run-in-parallel, graph view, diff panel, search panel, merge panel with preview, outcome and conflict card, reset.
- [ ] Add `.env.example` (`MODE=`, `OMNIGRAPH_BIN=`), `.gitignore` for `.env`, `.omnigraph/` and `.data/`, and a README with setup, run instructions and the Real/Mock explanation.
- [ ] Write minimal `bun test` tests for critical logic (see Test plan). Real-engine tests run only when the binary is present and are skipped otherwise.
- [ ] Run `bun test` and `bun run build`; both must pass.
- [ ] Capture at least one screenshot and one `.webm` video of the running app with Playwright, in Real mode if the binary works.
- [ ] Open exactly one PR against `main` with the media attached and a clear statement of whether Real Omnigraph was exercised. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/omnigraph-agent-ledger --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `Bun.serve`, `Bun.spawn`, `bun test`).
- **Release-age guard:** `apps/omnigraph-agent-ledger/bunfig.toml` with `[install] minimumReleaseAge = 259200`, created before any install, per `AGENTS.md`.
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos. Cards, badges, buttons, tabs, selects, tables as needed.
- **Bookmarked tech:** Omnigraph **v0.18.1** CLI (MIT), pinned by tag and SHA-256, driving a local file-backed graph. The CLI is used instead of the npm SDK because the SDK needs the cluster-only server and npm has no 0.18.x SDK.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/omnigraph-agent-ledger/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .env.example  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  graph/{ledger.pg, seed.jsonl, queries.gq, mutations.gq}
  scripts/{setup-omnigraph.ts, dev.ts, capture.ts}
  server/{index.ts, engine.ts, omnigraph.ts, mock.ts, agents.ts, parse.ts}
  src/{App.tsx, components/...}
  tests/{cli-args.test.ts, parse.test.ts, agents.test.ts, mock.test.ts, real.test.ts}
  docs/media/{screenshot.png, demo.webm}
  .omnigraph/   (gitignored, downloaded binary)
  .data/        (gitignored, local graph)
```

## Test plan

- CLI argument building: branch flags, quoting of branch names in GQ branch statements, `--json`.
- Parsing: query JSON rows, `branch list --detailed --json`, branch diff rows (insert/update/delete, edge endpoints), merge outcomes, conflict JSON (`code: "conflict"`, `merge_conflicts`), export JSONL into nodes and edges.
- Agent scenarios: each step targets only its agent's branch.
- Mock engine: branch isolation, diff against merge base, merge outcomes, conflict detection.
- Real engine (only if the binary is present): init and seed, three parallel branches with concurrent writes that stay isolated, branch diff, graph + text search, merge into `main`, conflict refused with `divergent_update`.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/omnigraph-agent-ledger/` with no keys.
- Starting agents creates three branches off `main`; running agent steps changes only that agent's branch; running all agents in parallel keeps them isolated.
- The graph view shows the selected branch and highlights its changes; the diff panel lists that branch's changes against its merge base.
- Search returns BM25-ranked tickets, and the spec / agent-run scopes restrict results through graph traversal.
- Merging branches into `main` shows the outcome and updates `main`; the staged conflict is refused and shown with the conflicting ticket.
- The badge truthfully says Real or Mock.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video, and says whether Real Omnigraph was exercised.
- No binaries, graph data or secrets committed; no changes outside `apps/omnigraph-agent-ledger/`.

## Demo capture

Record in **Real mode** if the binary works (otherwise Mock, and say so):

- **Screenshot:** three agent branches with steps run, the graph view of one branch with its changes highlighted, and that branch's diff panel, with the "Real · Omnigraph 0.18.1" badge visible.
- **Video (about 45 to 75 s, `.webm`):** reset the ledger, start the agents, run all agents in parallel, switch between branches to show isolation, open a branch diff, run a graph + text search on a branch and on `main`, preview and merge the branches into `main`, then stage and show the merge conflict.

## Risks and deferred items

### Risks

- The binary download is about 223 MB and needs GitHub release access; if it fails, Mock mode keeps the demo working, and the PR must say Real was not exercised.
- glibc older than 2.39 cannot run the release binary.
- `main` docs are ahead of 0.18.1 in places (load modes `upsert`/`replace`, contract 0.15); follow the exercised 0.18.1 behaviour above.
- BM25 stemming does not match every word variant; pick seed text and demo queries that match.
- Concurrent CLI processes on one graph worked in planning, but serialize per branch to keep results predictable.

### Deferred items

- `omnigraph-server` plus the TypeScript SDK, once an 0.18.x SDK is on npm and a single-graph server path is simple.
- Semantic vector and hybrid `rrf` search with real embeddings (needs a provider key) or with explicit vectors.
- Commit history / time-travel view and `commit changes` per step.
- Conflict resolution UI (editing one side, then merging again).
- Real LLM-driven agents writing to branches.
