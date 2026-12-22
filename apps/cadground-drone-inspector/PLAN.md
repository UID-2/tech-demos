# PLAN: CADground Drone Inspector (`apps/cadground-drone-inspector/`)

- **Approved:** 2026-12-22 by Preston ("And CADground", answering the CADground pitch)
- **Source post:** [CADground open-source 3D agent harness launch by @Okendokenn](https://x.com/Okendokenn/status/2132821520988676422) (Agent Examples bookmarks, added 2026-12-16)
- **Approved pitch:** `apps/cadground-drone-inspector/`, a single page with a sample 3D scan in a 3D viewer. You type a task like "measure the roof and count the antennas", and an agent drone flies the route live, drops measurement markers, and puts together a short inspection report. It uses CADground's packages where they can be imported, with a small scripted fallback (badged as simulated) so it runs with `bun install && bun run dev` and no paid API keys.
- **Upstream:**
  - Repo: https://github.com/flatlogic/cadground (default branch `master`)
  - npm: https://www.npmjs.com/package/cadground
  - Site and docs: https://cadground.ai/ and https://cadground.ai/docs/index.html
- **Checked while planning:** 2026-12-22, on this box, against the published `cadground@0.4.1` npm tarball (README, package.json, CLI, MCP tool schemas) and a live local run of its server, browser UI and stdio MCP server. Probe outputs are kept in `/workspace/cadground-plan/probe/` (planning only, not committed).

## Goal

For a single user, this demo shows **CADground**, an open-source 3D agent harness that gives an AI agent a virtual drone and tools to fly around a real-world 3D scan, take inspection pictures, pick scan points and measure them. The app is a one-page **drone inspection console**. A sample roof scan is shown in a 3D viewer. The user types a task such as "measure the roof and count the antennas" (or clicks a preset task) and presses Inspect. An agent drone then flies a route over the scan, taking pictures at waypoints and dropping measurement markers (ridge length, roof width, roof footprint, antenna/chimney count and heights). A live tool-call log shows each step, and a short inspection report lists the measurements, the count, the drone pictures and notes. "It works" means: `bun install && bun run dev` starts the app with no API keys. When the real CADground package, its local server and a renderer browser can run, **Real mode** drives CADground's own MCP tools and shows results that CADground computed, badged "Real · CADground 0.4.1 MCP". Otherwise **Scripted mode** runs the same route, markers and report from a local deterministic engine, always badged "Scripted · simulated". `bun test`, `bun run build` and Playwright capture work in Scripted mode. One PR shows a screenshot and a video of the app running and states whether real CADground was exercised.

## Verified CADground facts

### Package and repo

| Item | Finding | Source |
| --- | --- | --- |
| Repo | https://github.com/flatlogic/cadground, "A joint project by Optelos and Flatlogic". The launch post author @Okendokenn published release 0.4.0. | npm `repository`, GitHub releases |
| npm package | `cadground`, `latest` = **0.4.1**. Versions: 0.0.0-stage, 0.3.0, 0.4.0, 0.4.1. No scoped packages (`@cadground/core`, `cadground-core` do not exist). | npm registry |
| Publish dates | 0.3.0 on 2026-12-02 12:36 UTC; 0.4.0 on 2026-12-14 20:43 UTC; **0.4.1 on 2026-12-17 20:20 UTC** (3:20 PM ET). On 2026-12-22, 0.4.1 is about 4.7 days old, so it passes `minimumReleaseAge = 259200`. Verified: `bun add cadground@0.4.1` succeeded with that bunfig in place. | npm `time`, local install |
| License | **GPL-3.0-only** for CADground-owned source. The README says scans, measurements and reports made with CADground do not become GPL just by using it, but distributing CADground or a covered derivative requires GPL compliance. | package.json, README "Development and licensing" |
| Size | Tarball unpacks to about 123 MB (355 files). A full install with dependencies took about 808 MB on this box (it bundles Playwright, Codex, pdf.js, OpenCascade and others). | npm, local install |
| Runtime | `engines.node >= 24`. **Bun works anyway:** `bun node_modules/cadground/src/local/cli.js --version` printed 0.4.1, and `cadground start` served the UI (HTTP 200) under both Bun 1.4.4 and Node 24.24. | local run |
| Library API | **None.** package.json has no `main` or `exports`; it is an application with one binary, `cadground` (`src/local/cli.js`). Do not import CADground internals. | package.json |
| CLI | `cadground [start]` (local server + UI at http://127.0.0.1:5173/, hub on 5174), `cadground mcp` (stdio MCP server, app must be running), `login`, `setup-poisson`, `setup-reconstruction`. Options: `--data-dir`, `--port`, `--hub-port`, `--provider`, `--no-open`, `--version`. | `cli.js --help` |
| Built-in AI chat | Uses Codex by default and needs a model login. On this box it failed ("Codex App Server exited with exit code 1", no `CODEX_HOME`). **Not used by this demo.** | browser UI, server log |
| Included scans | `scenes/25_public_scans/drone-roof-inspection/mesh.glb` (16.1 MB, "Roof inspection", CC BY 4.0, by Mario Lyubenov on Sketchfab), `scenes/14_scaniverse_room` (9.8 MB PLY, CC BY-SA 4.0), `scenes/10_gabled_building` (676 KB PLY). The transmission-tower survey is an optional 347 MB download with no open redistribution license. | package `scenes/`, LICENSE files |

### MCP tools (the integration surface)

`cadground mcp` exposes **52 tools** over stdio. The full schemas were captured to `probe/cadground-tools.json`. The ones this demo uses, with argument names read from the real schemas:

| Tool | Arguments | What it returns / notes |
| --- | --- | --- |
| `list_workspaces` | none | Workspaces, `browserCount`, `browserConnected`, active scene |
| `get_scene_state` | none | Units (meters, right-handed, Z-up), point count, oriented bounding box (`volume.center`, `halfExtents`), centroid, camera, `drones[]` with poses |
| `spawn_drone` | `name` | New drone, for example `{"id":"drone-2","name":"inspector"}` |
| `select_drone` | `drone_id` | Makes the browser preview that drone |
| `set_viewport` | `mode`: `overview` or `drone` | Switches the CADground page to Drone POV |
| `reset_camera` | `drone_id?` | Back to the initial pose |
| `look_at` | `drone_id`, `target` [x, y, z] | Aims the drone at a scene point |
| `move_camera` | `drone_id`, `forward`, `right`, `up` (meters) | Moves relative to the drone's orientation |
| `rotate_camera` | `drone_id?`, `yaw`, `pitch`, `roll` (degrees) | Relative rotation |
| `take_picture` | `drone_id?`, `view?`, `width?`, `height?`, `include_image?` | `pictureId`, PNG `path`, camera pose, FOV (55°), projection, `geometry.scenePoints` (path to a binary PLY of the scene points) |
| `take_orthographic_picture` | `plane_origin`, `plane_normal`, `image_up?`, `width?`, `height?`, `include_image?` | Top-down or elevation picture with `projection.metersPerPixel`, `imageRight`, `imageUp`, `viewCenter` |
| `pick` | `picture_id` + `x`, `y`, or `pixels` [[x, y], ...] (max 64) | Exact point under the pixel: `pointId`, `worldPoint`. **Never snaps to neighbours.** |
| `pick_nearest_visible` | `picture_id` | Nearest visible point and its pixel |
| `measure` | `anchors`: 2 or 3 × { `picture_id`, `pixel` } | `firstSegment.distance`, `horizontalDistance`, `verticalDelta`, `delta`, azimuth, elevation; a third anchor adds angle A-B-C |

Other tools (CAD construction, fitting, regions, export, project files) are out of scope.

### What was exercised for real (2026-12-22)

- Started `cadground start --no-open --port 5173 --data-dir /tmp/cg-test/data`, opened the UI and loaded the **Roof inspection** demo (112,952 points, 187,699 mesh faces).
- Connected an MCP client (`@modelcontextprotocol/sdk` `Client` + `StdioClientTransport`) to `cadground mcp`.
- `list_workspaces`, `get_scene_state`, `spawn_drone`, `set_viewport`, `reset_camera`, `look_at`, `move_camera`, `take_picture` and `take_orthographic_picture` all succeeded. The top-down orthographic picture shows the whole roof with two raised chimney/antenna-like structures.
- Projecting scene points from the exported PLY into the top-down picture gave exact pixels. `pick` at those pixels returned the expected world points.
- `measure` between the two roof ends returned **20.231 m** (horizontal 20.005 m).

### Pitfalls found

1. **A renderer browser must be open.** MCP scene tools fail with "No CADground browser is connected" or "renderer page disconnected" when no CADground page is open. A **headed** Chromium window (Playwright, `headless: false`, on the VM display, SwiftShader flags `--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`) connected (`browserCount: 1`). A headless Chromium loaded the scene and showed "MCP ready", but `list_workspaces` reported `browserConnected: false`. Treat headless as unreliable.
2. **Exact-pixel picking.** A guessed pixel usually misses ("No visible cloud point was found at pixel"), and a batch fails if any pixel misses. Choose pixels by projecting known scene points (from `geometry.scenePoints` PLY) with the picture's projection, or use points `pick_nearest_visible` returns.
3. **Top-down normal direction.** `plane_normal: [0,0,1]` rendered from below (blank). `plane_normal: [0,0,-1]` gave the top-down view.
4. **Picture IDs belong to the MCP session.** Reuse `pictureId`s only within the same `cadground mcp` connection.
5. **Scene coordinates are offset** (roof centre about [-2.76, -55.57, 5.66]). Always read the centre and extents from `get_scene_state`; never assume the origin.
6. `take_picture` took 2 to 13 s per call and orthographic pictures 5 to 30 s on this box (software rendering). Stream progress to the UI.
7. Loading the demo from the launcher is a UI click ("Preview of Roof inspection", then "Continue with this scene"). Once loaded, the scene URL `/?workspace=default&scene=upload%3Aproject-demo-drone-roof-inspection` reopens it directly.

## MVP + outs

### MVP

- One page with:
  - a **3D viewer** (Three.js) showing the sample scan as a coloured point cloud, with orbit controls;
  - a **task box** prefilled with "measure the roof and count the antennas", plus 2 or 3 preset task chips (for example "measure the roof ridge and width", "count the antennas and measure their heights", "full roof inspection report");
  - an **Inspect** button, and a **mode badge**: "Real · CADground 0.4.1 MCP" or "Scripted · simulated", with a short reason when Scripted is used because Real is unavailable;
  - an **agent drone** drawn in the viewer that flies the route waypoint by waypoint, with a fading flight trail;
  - **measurement markers** dropped in the scene: endpoint spheres plus a labelled line with the distance in metres, and a pin on each detected antenna/chimney with its height;
  - a **drone camera panel** showing the latest inspection picture (CADground's PNG in Real mode, a rendered snapshot in Scripted mode);
  - a **live tool-call log** listing each step (tool name, arguments summary, result summary, duration, and "CADground MCP" or "simulated" tag);
  - an **inspection report** card: task, scan name, mode, measurement table (label, value, unit, source), antenna/chimney count with heights, thumbnails of drone pictures, notes and a "Download report (.md)" button.
- A rule-based task parser and planner (no LLM, no paid keys) that turns the task text into a route and a list of measurements.
- Real mode drives CADground through its MCP server; Scripted mode is the always-available fallback.

### Outs

- LLM-driven planning, CADground built-in chat, Codex/Claude logins, CADground Cloud.
- CAD reconstruction, fitting, regions, STEP/IFC import or export.
- Uploading the user's own scans (one bundled sample only).
- Embedding CADground's own editor UI inside the demo page.
- Persistence, history, auth, multi-user.

## Architecture

```
Browser (React + shadcn Lyra + Three.js)
 ├─ Task box / presets ─▶ POST /api/inspect { task }  ─▶ streams events (SSE) ◀─┐
 ├─ 3D viewer: point cloud + drone + trail + markers                           │
 ├─ Drone camera panel, tool-call log, inspection report                        │
 └─ GET /api/config ─▶ { realAvailable, reason, cadgroundVersion, defaultMode } │
                                                                                │
Local Bun server (server/index.ts; Vite proxies /api)                           │
 ├─ Mode: MODE=scripted forces Scripted. Otherwise Real if the CADground         │
 │  runtime is healthy; else Scripted.                                          │
 ├─ Real engine (server/real/)                                                  │
 │   ├─ spawn: bun node_modules/cadground/src/local/cli.js start --no-open       │
 │   │         --port <free> --data-dir .cadground-data                          │
 │   ├─ renderer: Playwright opens a headed Chromium window on the CADground UI │
 │   │            and loads the Roof inspection demo scene                      │
 │   ├─ MCP client (stdio) ─▶ cadground mcp --data-dir .cadground-data          │
 │   └─ planner steps ─▶ spawn_drone, look_at, move_camera, take_picture,       │
 │                        take_orthographic_picture, pick, measure              │
 │                        ─▶ events: drone pose, picture, marker, log, report ──┘
 └─ Scripted engine (server/scripted/): same event schema, deterministic route,
    measurements computed from the bundled sample points, tagged simulated
```

### Real vs Scripted mode

- **Real mode** uses only results computed by CADground: drone poses from `move_camera`/`look_at`/`get_scene_state`, pictures from `take_picture`/`take_orthographic_picture`, and distances from `measure`. The one exception is choosing *which* pixels to measure and *detecting* raised structures, which the demo's planner does from CADground's exported scene-points PLY; the measurement itself is CADground's `measure`. Say this in the README.
- **Real availability check** at startup and on demand: `cadground` installed, server starts, renderer browser connects (`browserConnected: true`), scene loaded. If any step fails, Real is marked unavailable with the exact reason, and the app runs Scripted.
- **Scripted mode** is the default whenever Real is unavailable, and `MODE=scripted` forces it. It is deterministic, uses the same event and report schema, and is always badged "Scripted · simulated" in the header, the log and the report.
- **Never fake Real with Scripted.** If a Real run fails midway, show the error in the log and report, and offer "Run in Scripted mode" as an explicit user action. Do not silently swap in scripted results under the Real badge.
- The drone flight in the viewer is animated between the poses each step reports, so it looks live in both modes.

### Sample scan

- Do **not** commit CADground's 16 MB roof GLB. At runtime in Real mode, the server reads the scene points from CADground's exported PLY (`geometry.scenePoints.path`, binary little-endian, properties `x, y, z, point_id, red, green, blue`) and serves a downsampled copy to the viewer.
- For Scripted mode and the first paint, generate a small procedural roof point cloud locally with `scripts/make-sample.ts` (a gabled roof about 20 m × 7 m with two antenna/chimney stacks), saved as `public/samples/roof-sample.ply` under 2 MB. Optionally, if the installed package is present, the server may also serve a downsampled version of CADground's `scenes/10_gabled_building/gabled-building.ply` (676 KB) read from `node_modules`, never copied into git.

### Planner (shared, rule-based)

- Parse the task text for intents: `measure` + `roof|ridge|length`, `width`, `area|footprint`, `count` + `antenna|chimney|stack|vent`, `height`, `inspect|report`. Unknown text falls back to the full inspection.
- Route: overview from above → along the ridge → over each detected raised structure → return. Waypoints are computed from the scene bounds.
- Raised-structure detection: grid the top-down points, find cells whose height is well above the local roof plane, and cluster them. Count clusters as antennas/chimneys and take each cluster's top height above the roof.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/cadground-drone-inspector --template react-ts`, then move the files into `apps/cadground-drone-inspector/`, keeping this `PLAN.md`.
- [ ] Create `apps/cadground-drone-inspector/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`, then add `cadground@0.4.1`, `@modelcontextprotocol/sdk@1.32.3`, `three@0.187.0` (+ `@types/three@0.187.0`), `playwright@1.66.1`, Tailwind and shadcn/ui with `style: radix-lyra` (see `apps/gemini-transcribe-studio/components.json` if present on main).
- [ ] Generate the procedural sample roof into `public/samples/roof-sample.ply`.
- [ ] Add shared types and the planner (`src/shared/`): event schema, task parser, route builder, raised-structure detection, PLY reader, report builder (Markdown).
- [ ] Build the Scripted engine (`server/scripted/`) that emits the full event stream deterministically.
- [ ] Build the Real engine (`server/real/`): start CADground, open the renderer browser, connect MCP, run the planner through MCP tools, map results to events, clean up processes on exit.
- [ ] Add the local Bun server (`server/index.ts`): `GET /api/config`, `POST /api/inspect` (SSE stream), `GET /api/scan`, `GET /api/picture/:id`, mode selection.
- [ ] Add `scripts/dev.ts` so `bun run dev` starts the Bun server and Vite together, and proxy `/api` in `vite.config.ts`.
- [ ] Build the UI: 3D viewer with drone, trail and markers; task box and presets; Inspect; mode badge; drone camera panel; tool-call log; inspection report with download.
- [ ] Add `.env.example` (`MODE=`, optional `CADGROUND_PORT=`), `.gitignore` (`.env`, `.cadground-data/`), and a README with run instructions, the Real/Scripted explanation, and CADground's GPL-3.0-only notice (used as an installed dependency, run as a separate process, not modified or vendored).
- [ ] Write minimal `bun test` tests for critical logic (see Test plan).
- [ ] Run `bun test` and `bun run build`; both must pass.
- [ ] Capture at least one screenshot and one `.webm` video of the running app with Playwright (Scripted mode at minimum, Real mode too if it works).
- [ ] Open exactly one PR against `main` with the media attached and a clear statement of whether real CADground was exercised. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/cadground-drone-inspector --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `Bun.serve`, `bun test`). Bun ran CADground's CLI and server in planning.
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos. Cards, badges, buttons, inputs, textareas, scroll areas and tabs as needed.
- **3D viewer:** `three@0.187.0` with `PLYLoader` and `OrbitControls`. Three.js is also what CADground uses. 0.188.0 was published 2026-12-21, under 3 days old, so use 0.187.0 (2026-10-30).
- **Bookmarked tech:** `cadground@0.4.1` (GPL-3.0-only), installed as a dependency and run as a separate local process (`start` and `mcp`). It has no importable library API, so its stdio MCP server is the integration point.
- **MCP client:** `@modelcontextprotocol/sdk@1.32.3` (published 2026-12-17), the client used in planning to talk to `cadground mcp`.
- **Renderer browser:** `playwright@1.66.1` (published 2026-12-17) to open the CADground page that MCP needs as its renderer. Use the system Chrome/Chromium if Playwright's bundled browser is missing.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/cadground-drone-inspector/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .env.example  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  public/samples/roof-sample.ply
  scripts/{dev.ts, make-sample.ts, capture.ts, probe-cadground.ts}
  server/{index.ts, mode.ts}
  server/real/{runtime.ts, mcp-client.ts, engine.ts, projection.ts}
  server/scripted/engine.ts
  src/shared/{types.ts, task-parser.ts, route.ts, detect.ts, ply.ts, report.ts}
  src/{App.tsx, components/..., viewer/...}
  tests/{task-parser.test.ts, route.test.ts, detect.test.ts, scripted.test.ts, mode.test.ts, report.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Task parser: the sample task yields roof measurement + antenna count; presets map to their intents; unknown text falls back to full inspection.
- Route builder: waypoints stay above the scene bounds and visit each detected structure.
- Raised-structure detection: finds exactly two stacks on the procedural sample.
- PLY reader: reads the binary sample and a small fixture.
- Scripted engine: deterministic for the same task, emits drone poses, markers and a report, and every event is tagged simulated.
- Mode selection: `MODE=scripted` forces Scripted; unavailable Real falls back to Scripted with a reason.
- Report builder: Markdown contains the task, mode badge text, measurements with units, and the count.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/cadground-drone-inspector/` with no API keys.
- The sample scan shows in the 3D viewer.
- Typing "measure the roof and count the antennas" and pressing Inspect makes the drone fly the route, drops measurement markers, and produces the inspection report with measurements and the count.
- Scripted results are badged "Scripted · simulated"; Real results are badged as Real and come from CADground MCP.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video, and says whether real CADground was exercised.
- No secrets committed; no CADground binaries, GLBs or data directories committed; no changes outside `apps/cadground-drone-inspector/`.

## Demo capture

- **Screenshot:** the inspection finished, showing the 3D scan with the drone, its flight trail and labelled measurement markers, the drone camera picture, the tool-call log, and the inspection report, with the mode badge visible.
- **Video (about 30 to 60 s, `.webm`):** the 3D scan on load, typing the task "measure the roof and count the antennas", pressing Inspect, the drone flying the route and dropping measurement markers, the pictures arriving in the drone camera panel, the tool-call log filling in, and the generated inspection report (scroll it, and download it if quick). If Real mode works, record it in Real mode and optionally add a short Scripted clip; otherwise record Scripted mode and say so.

## Risks and deferred items

### Risks

- Real mode needs a renderer browser. On the planning box only a headed Chromium connected; headless did not. If the cloud-agent VM cannot open a headed window (no display) or WebGL fails, ship Scripted mode as the working demo and report the exact error.
- Installing `cadground` pulls about 800 MB and runs package install scripts (Playwright, sharp). If install fails, keep it out of `dependencies`, document it as optional, and ship Scripted mode.
- Exact-pixel picking: compute pixels from projected scene points; retry nearby projected points if a pick misses.
- GPL-3.0-only: do not vendor or modify CADground source, and do not commit its files.
- Slow picture calls (up to 30 s): stream progress events so the UI never looks frozen.

### Deferred items

- LLM-driven task planning through an MCP-capable agent (needs a model key).
- CAD reconstruction and scan-to-CAD tools.
- Uploading custom scans (PLY/GLB/E57).
- More sample scenes (Scaniverse room, gabled building).
- Embedding CADground's own editor beside the demo.
- PDF report export.
