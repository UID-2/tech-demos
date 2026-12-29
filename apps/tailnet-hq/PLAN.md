# PLAN: Tailnet HQ (`apps/tailnet-hq/`)

- **Approved:** 2026-12-29 by Preston (answered "Approve" to "Should I build the Tailscale dashboard demo?")
- **Source post:** [NodeHQ from @TylerScott4499](https://x.com/TylerScott4499/status/2137563220441190402) (bookmark id `2137563220441190402`). Also inspired by @RobbieHodge's similar dashboard with an animated network map and sparklines.
- **Upstream:** [NodeHQ](https://github.com/tylerscott-scott/nodehq), MIT, copyright 2026 Tyler Scott. It is a self-hosted Python/FastAPI app that reads the local Tailscale CLI and also has a sanitized demo preview. This demo is an independent, smaller, read-only Bun implementation; do not copy NodeHQ code.

## Goal

For a single user, Tailnet HQ is a one-page, read-only browser dashboard for the machines on a Tailscale network. It works when `bun install && bun run dev` opens a dashboard that shows fake machines with their status, an animated map of direct and relayed connections, and updating per-node latency sparklines, with no keys, no Tailscale installation, and no external network access.

## MVP + outs

### MVP

- Machine grid: host name, online/offline, OS, Tailscale IPv4 and IPv6, last-seen, and connection type. Search by name and filter by all / online / offline. Selecting a card or a map node highlights that machine in both views.
- Animated mesh map distinguishing direct connections from DERP relay connections.
- Per-node latency sparkline built from repeated pings.
- Sanitized demo mode with fake nodes, used by default and for every screenshot and video.
- Optional live modes, selected only by a server-side environment variable: local `tailscale status --json`, or the Tailscale API with a user-supplied key. Implement these adapters and test them with fake inputs only.

### Outs

- Remote terminal, file browser, Wake-on-LAN, SSH, screen control, clipboard sharing, and any action that changes machines or tailnet settings.
- Authentication, multi-user access, accounts, database, persistence, extra pages, and hosting setup.
- Running either live mode during the build.

## Task list

- [ ] First create `apps/tailnet-hq/bunfig.toml` as shown below, before any install. Then run the official scaffold from `apps/tailnet-hq/`: `bunx create-vite@9.4.2 /tmp/tailnet-hq --template react-ts`. Decline any offer to install dependencies now. If the generator writes `./tmp/tailnet-hq` relative to the working directory, use that folder. Move the generated files, including hidden files such as `.gitignore`, into `apps/tailnet-hq/`, keeping `PLAN.md` and the existing `bunfig.toml`. Set the package name to `tailnet-hq`. Remove unused scaffold demo files.
- [ ] Confirm `apps/tailnet-hq/bunfig.toml` exists **before any install**, including any install the scaffolder offers:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

  Pin the versions listed below in `package.json`, then run `bun install`. Add shadcn's other dependencies as needed. If any install is blocked by minimum-release-age, pin the newest compatible version older than 72 hours and run `bun install` again. Never lower the limit or add exclusions. Commit `bun.lock`.
- [ ] Add Tailwind: put `tailwindcss()` and the `@` alias (`path.resolve(import.meta.dirname, "./src")`) in `vite.config.ts`, and replace `src/index.css` with `@import "tailwindcss";` before initializing shadcn. The Lyra preset uses Phosphor icons; install `@phosphor-icons/react` if shadcn adds it.
- [ ] Initialize shadcn with the locally installed CLI: `./node_modules/.bin/shadcn init -t vite -b radix -p lyra -y`. Expected style: `radix-lyra`. Add `card badge button input tabs sheet alert skeleton` with `./node_modules/.bin/shadcn add -y card badge button input tabs sheet alert skeleton`. Set `"paths": { "@/*": ["./src/*"] }` in `tsconfig.app.json` without `baseUrl` (TypeScript 7 removed it). After adding components, restore any dependency that shadcn changed away from the pinned versions, especially `radix-ui@1.10.0`.
- [ ] Write the normalized data model, fixture, and status normalizer; render the machine grid.
- [ ] Add the mock ping generator and SVG sparklines.
- [ ] Build the animated SVG map with linked selection.
- [ ] Add the Bun server, the single `dev` launcher, and the production `start` server.
- [ ] Add the two optional live adapters with injectable command runner and fetch, and test them only with fakes.
- [ ] Write `README.md`; run `bun test` and `bun run build`.
- [ ] Capture the screenshot and video in demo mode, review them, and open one PR.

## Stack with rationale

- **Scaffold:** `bunx create-vite@9.4.2 /tmp/tailnet-hq --template react-ts`, the official Vite + React + TypeScript template used by existing apps.
- **Runtime:** Bun only. `Bun.serve` provides the small local API, `Bun.spawn` runs the fixed read-only Tailscale commands, and built-in `fetch` calls the Tailscale API. No server framework or Tailscale SDK is needed.
- **UI:** shadcn/ui minimalist preset (Radix, Lyra), with Tailwind 4. Prefer default components; a dark or default neutral theme is fine.
- **Map and charts:** inline SVG and CSS animation. A fixed radial map of about ten nodes does not need a graph or chart library.
- **Tests:** `bun test` for critical logic only.
- **Media:** Playwright for screenshots and video.

Versions checked on npm on 2026-12-29, about 11:03 AM ET. All chosen versions are at least 72 hours old. Pin exact versions.

| Package | Version | Published (ET) |
| --- | --- | --- |
| create-vite | 9.4.2 | 2026-12-21 3:41 AM |
| react, react-dom | 19.3.1 | 2026-10-14 |
| vite | 8.4.6 | 2026-12-24 12:15 AM |
| @vitejs/plugin-react | 6.4.0 | 2026-12-22 5:20 AM |
| typescript | 7.1.2 | 2026-12-17 |
| tailwindcss, @tailwindcss/vite | 4.3.5 | 2026-11-06 |
| shadcn | 4.24.1 | 2026-12-04 |
| radix-ui | 1.10.0 | 2026-12-25 4:30 PM |
| @phosphor-icons/react | 2.1.10 | 2025-05-22 |
| class-variance-authority | 0.7.1 | 2024-11-26 |
| cn | 0.5.2 | 2026-11-02 |
| tw-animate-css | 1.5.0 | 2026-12-15 |
| @types/bun | 1.5.0 | 2026-12-18 7:06 PM |
| @types/react | 19.3.4 | 2026-12-14 |
| @types/react-dom | 19.3.0 | 2026-09-09 |
| @types/node | 26.6.12 | 2026-12-10 |
| playwright | 1.66.1 | 2026-12-17 |

Avoid `radix-ui` 1.10.1 (published 2026-12-26 10:58 PM ET), which was newer than 72 hours when this plan was written. If Tailwind or shadcn needs other small supporting packages, use their newest versions that pass the 72-hour guard. No exclusions.

## Verified Tailscale facts

Sources: [Tailscale status types](https://github.com/tailscale/tailscale/blob/main/ipn/ipnstate/ipnstate.go), [status CLI](https://github.com/tailscale/tailscale/blob/main/cmd/tailscale/cli/status.go), [ping CLI](https://github.com/tailscale/tailscale/blob/main/cmd/tailscale/cli/ping.go), and [Tailscale Go client devices API](https://github.com/tailscale/tailscale-client-go-v2/blob/main/devices.go).

- `tailscale status --json` returns `BackendState`, `Self`, and `Peer`, an object keyed by each peer's public key. `Self` and `Peer` can be null or missing; treat that as empty or as an error if the backend is not running.
- Each node has `ID`, `HostName`, `DNSName`, `OS`, `TailscaleIPs`, `Online`, `LastSeen` (mainly present when offline), `Active`, `CurAddr`, `Relay` (DERP region), and `PeerRelay`. Missing timestamps may be the Go zero time `0001-01-01T00:00:00Z`.
- Connection classification follows the Tailscale CLI: if the peer is offline, mark it offline; otherwise a non-empty `CurAddr` means **direct**, a non-empty `PeerRelay` means **peer relay**, and an empty `CurAddr` with a non-empty `Relay` means **DERP relay**. If none apply, mark it **unknown**. `Relay` can also be present on a direct connection, so it must not override `CurAddr`. Tailscale prints inactive peers as idle; show an active/idle label separately rather than hiding the peer.
- `tailscale ping` prints `pong from <name> (<ip>) via <path> in <duration>`. Go durations can be `µs`, `ms`, or `s`.
- The API's `GET https://api.tailscale.com/api/v2/tailnet/-/devices` returns `{ "devices": [...] }`. `-` is the default tailnet for the credential. Each device has `nodeId`, legacy `id`, `name`, `hostname`, `addresses`, `os`, `connectedToControl`, and `lastSeen` (which may be null while connected). Use default fields, not `fields=all`.
- The official Go client authenticates an API access key with HTTP Basic auth, using the key as the username and an empty password.

## Data model and fake-node fixture

Put shared types in `src/lib/types.ts`:

```ts
type ConnectionKind = "self" | "direct" | "derp" | "peer-relay" | "offline" | "unknown";
type Machine = {
  id: string;              // stable ID; never forward public keys
  name: string;
  os: string;              // linux, macOS, windows, iOS, android, or "unknown"
  online: boolean;
  tailscaleIps: string[];
  lastSeen: string | null; // normalized ISO time, or null
  connection: ConnectionKind;
  relay: string | null;    // DERP region only
  active: boolean;
};
type Link = { from: string; to: string; kind: ConnectionKind; relay: string | null };
type PingSample = { at: string; latencyMs: number | null }; // null = lost ping
type DashboardSnapshot = {
  mode: "demo" | "cli" | "api";
  generatedAt: string;
  selfId: string | null;
  nodes: Machine[];
  links: Link[];
  pings: Record<string, PingSample[]>;
};
```

- `src/lib/demo-status.ts` exports a hand-written fixture shaped like `tailscale status --json`, so demo and CLI modes use the same normalizer. One central machine plus nine peers:
  - `demo-laptop` (macOS, self), `demo-nas`, `demo-build`, and `demo-pi` (Linux, direct), `demo-desktop` (Windows, direct).
  - `demo-phone` (iOS) and `demo-tablet` (Android), relayed through simulated DERP regions labeled `nyc` and `fra`; `demo-media` (Linux, DERP `fra`).
  - `demo-backup` (Linux) and `demo-old-pc` (Windows), offline.
  - That's 10 machines total. One direct peer may also carry a `Relay` value to exercise the precedence rule. One offline peer may have a zero-time last-seen value.
- Use obviously fake identifiers such as `demo-node-1`. Store DNS names under the reserved `.example` domain. For addresses, use documentation-only ranges: IPv4 `192.0.2.10` through `192.0.2.19` and IPv6 `2001:db8::10` and onward; direct endpoint values can use `198.51.100.0/24`. The UI's mode banner says the addresses are simulated. Do not use real device data as a starting point.
- Compute fixture timestamps relative to server start from stored offsets (for example, backup offline for 3 hours, old PC for 2 days), so the relative last-seen text stays sensible.
- Normalize by copying only the fields in `Machine`. Drop public keys, user profiles, auth URLs, endpoints, and other unused data before sending anything to the browser.
- Online nodes show "Now"; offline nodes with a valid time show relative text such as "3 hours ago"; missing or zero times show "Unknown".

## Mock ping and latency generator

- `src/lib/mock-pings.ts`: a small seeded PRNG (mulberry32), default seed `20261229`, so tests are deterministic.
- Each online peer gets a baseline: roughly 8–35 ms for direct links and 65–160 ms for relayed links. Each tick adds bounded jitter of about ±15–25%. Every 12th sample for one relayed peer is a short spike (about 2×), and one other peer records a lost ping every 17th sample, to show a gap in the sparkline.
- Pre-generate 20 samples at startup so the first screen is populated. Generate one new round every 2 seconds in demo mode. Keep only the latest 30 samples per node, in memory.
- Offline nodes record no new pings; show "Offline" and an empty or faded chart. The self node shows "This device" instead of a latency.
- To make the map move between states, every 30 seconds in demo mode switch `demo-tablet` between DERP `fra` and direct, and switch it back on the next cycle. Apply this only to the in-memory demo fixture.
- Sparklines: inline SVG line with a light fill, gaps for lost pings, and a text label with the latest latency in ms. Give each chart an accessible label.

## Server and optional live mode

- `bun run dev` starts one launcher at `scripts/dev.ts`, which starts the Bun API on `127.0.0.1:4318` and Vite on `127.0.0.1:5173` (strict ports; set Vite's `server.proxy` for `/api`). Stop both when either exits or on Ctrl+C. Print the dashboard URL.
- `bun run start` serves the built `dist/` and the same API from one Bun server on `127.0.0.1:4318`, for checking the production build.
- The only data endpoint is `GET /api/dashboard`. Return the current in-memory snapshot with `Cache-Control: no-store`. Avoid overlapping polling cycles. Stop timers on shutdown.
- The browser polls every 2 seconds and skips overlapping requests. A local Pause / Resume button may pause visual updates only.
- Mode is fixed at server startup by `TAILNET_HQ_MODE`:
  - unset, empty, or `demo`: demo mode, even if `TAILSCALE_API_KEY` happens to be set. Demo mode never spawns `tailscale`, never reads the tailnet, and never calls the Tailscale API.
  - `cli`: run `Bun.spawn(["tailscale", "status", "--json"])` every 5 seconds. Ping online peers with `["tailscale", "ping", "-c", "1", "--timeout=2s", <ip>]`, using only an IP taken from the current status and validated as an IP address. Limit to 4 concurrent pings and kill any command that exceeds 5 seconds. Parse the last `in <duration>`; record a lost ping on failure.
  - `api`: require `TAILSCALE_API_KEY` and `GET` the devices endpoint with Basic auth as described above, every 15 seconds, with a 10-second timeout. Map `connectedToControl` to online, `addresses` to IPs, and `hostname` (fallback to `name`) to the name. The API does not report local connection paths or latency, so show those as **unknown / not available**; do not invent data or send pings.
  - Any other value, a missing API key, a missing CLI, or a failed live request: show a clear error. Do not silently switch to another live source.
- Return live-source errors as JSON with status 503. Show those errors in the UI.
- Static preview: this monorepo can publish static previews. Only in a production frontend, if `/api/dashboard` returns 404 or an HTML response (a static host), dynamically load the shared fake fixture and run demo mode in the browser. Never fall back on a 503 or other server error, and never in development. Use Vite's relative asset base (`base: "./"`). In development, fetch `/api/dashboard`. For a production build, resolve the API URL relative to the directory of the current page (append a trailing slash to the page path first if it has none), so a preview served under a subpath still loads.

## Layout

One page, targeting 1280 × 800 and usable on a narrow screen:

1. **Header:** "Tailnet HQ", a prominent badge (`Demo mode — simulated data and addresses`, `Live — local CLI`, or `Live — Tailscale API`), counts for online, offline, direct, and relayed machines, and Pause / Resume.
2. **Map card:** the central self node with peers arranged in a fixed circle. Direct links are solid green with moving animated dashes; DERP links are amber dashed lines routed through a small DERP region node shared by peers using that region; peer relays use a separate dotted style. Offline links are faint gray without animation. Add three simulated peer-to-peer links in demo mode only (for example nas–build, nas–media, build–pi), drawn as thin inner chords, and label them as simulated. Live CLI data shows only the local machine's connections, because `tailscale status` does not report links between other peers. In API mode, show the devices without asserting connection types. Include a legend with text labels so color is not the only distinction. Map nodes are keyboard-focusable buttons or equivalent accessible controls.
3. **Selection:** clicking a node opens no new page; it highlights the node and its card. A Sheet may show read-only details for the selected machine.
4. **Machine grid:** responsive cards, 3–4 columns on desktop, 1 on mobile. Search input and All / Online / Offline tabs above the grid.
5. Respect `prefers-reduced-motion` by disabling animated dashes while keeping live numbers.

## File tree

```text
apps/tailnet-hq/
  PLAN.md
  README.md
  package.json
  bun.lock
  bunfig.toml
  .gitignore                 # node_modules, dist, .env, .env.*, test output
  components.json
  index.html
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  tsconfig.server.json       # server, scripts, and tests with @types/bun
  vite.config.ts
  server/
    app.ts                   # request handler, mode selection, polling state
    sources/demo.ts
    sources/cli.ts
    sources/api.ts
    index.ts                 # production server entry
  src/
    main.tsx
    App.tsx
    index.css
    components/ui/           # generated shadcn components
    components/MachineGrid.tsx
    components/MeshMap.tsx
    components/Sparkline.tsx
    lib/types.ts
    lib/demo-status.ts
    lib/normalize.ts
    lib/mock-pings.ts
    lib/utils.ts
  scripts/
    dev.ts
    capture.ts
  tests/
    normalize.test.ts
    demo.test.ts
    server.test.ts
  docs/media/
    dashboard.png
    walkthrough.webm
```

## Tests and build check

Run from `apps/tailnet-hq/`. Scripts: `dev`, `start`, `build` (`tsc -b && vite build`, with the server tsconfig included or run as an additional `tsc -p tsconfig.server.json`), `test: bun test`, and `capture`.

`bun test` covers:

- Normalizing the fixture: all 10 nodes, direct precedence over `Relay`, DERP, peer relay, offline, null `Peer`, missing IPs, and zero-time last-seen.
- Mock pings: same seed gives the same sequence, history never exceeds 30 samples, offline nodes get no new pings, and relayed baselines are higher than direct ones.
- Mode and safety: no mode or `demo` stays in demo even when a fake API key is present, and never calls the injected command runner or fetch; CLI mode requires explicit selection; API mode missing a key fails; unknown mode fails; non-GET requests are rejected.
- Live adapters with injected fakes: CLI uses exact argument arrays; API issues only a GET to the fixed endpoint; normalized output contains no API key or raw credentials.
- Ping parsing for `ms`, `µs`, `s`, and timeout output.

`bun run build` must pass. Then run `bun run start` and check the production build in a browser for console errors.

## Validation and media

- Start a fresh demo-mode server (`TAILNET_HQ_MODE` unset). Record only demo mode.
- **Screenshot:** `apps/tailnet-hq/docs/media/dashboard.png`, at least 1280 px wide, showing the demo badge, the map legend, and machine cards with sparklines. Use a taller viewport if needed to include all of them.
- **Video:** `apps/tailnet-hq/docs/media/walkthrough.webm`, about 30–60 seconds. Show the animated map and updating sparklines, select a direct and a relayed machine, filter to offline machines, search by name, and clear the filters, using real pointer and keyboard input.
- Review both files before committing. Attach both to the PR body.
- Keep media reasonably small (video under about 10 MB).

## README requirements

`apps/tailnet-hq/README.md` documents:

- What the demo shows and that demo mode is the default.
- Setup and run: `bun install && bun run dev`, plus `bun test`, `bun run build`, `bun run start`, and `bun run capture`.
- The 72-hour `bunfig.toml` guard.
- How a user can enable `cli` and `api` live modes, including `TAILSCALE_API_KEY` supplied only through the environment (use a placeholder, not a real value), and the limitations of API mode.
- That the dashboard is read-only and binds to loopback, and that demo addresses are documentation-only examples.
- Embedded screenshot, and credit to NodeHQ (MIT) and @RobbieHodge as inspiration. State that this is an independent demo, not affiliated with Tailscale.
- Do not edit the root README.

## Safety

- Demo mode is the default. Live mode requires an explicit startup environment variable and cannot be enabled from the browser.
- Never connect to a real tailnet during the build. Do not run `tailscale` commands, call the Tailscale API, scan the local network, or read the machine's network configuration. Use only hand-written fake fixtures.
- Never commit real hostnames, IPs, tailnet names, keys, user data, or live output, including in tests, logs, screenshots, and video.
- The API key comes only from the server-side `TAILSCALE_API_KEY` environment variable. Never use a `VITE_` variable, send the key to the browser, log it, or commit a `.env` file. Live data stays in memory only; do not write it to disk or browser storage.
- Bind all servers to `127.0.0.1`. Reject unexpected Host headers (allow only `127.0.0.1` and `localhost` on the configured ports) and cross-origin browser requests; send no CORS headers, to protect live data from other websites and DNS rebinding.
- Expose no write actions. Use argument arrays without a shell, and allow only the fixed `tailscale status --json` and `tailscale ping` commands. The API adapter performs only the devices GET request.

## Deferred items

- Traffic volume charts from `RxBytes` / `TxBytes`.
- Historical latency persistence and alerts.
- OAuth client support for the Tailscale API.
