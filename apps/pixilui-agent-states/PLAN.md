# PLAN: PixilUI Icons Agent Run Inspector (`apps/pixilui-agent-states/`)

- **Approved:** 2026-12-25 by Preston (answered "Approve" to "Should I build the PixilUI Icons demo?")
- **Source post:** [PixilUI Icons from @HeyAnantJ](https://x.com/HeyAnantJ/status/2135724370534510595), Design bookmarks. Pitch: a free MIT set of 1,490 animated icons for AI products, CSS-only motion, installed one icon at a time with shadcn, driven by `data-state` = waiting, working, failed or done on the element around the icon.
- **Upstream:**
  - Site and registry: https://icons.pixilui.com (docs: https://icons.pixilui.com/docs, agent docs: https://icons.pixilui.com/llms.txt, index: https://icons.pixilui.com/icons.json)
  - Source: https://github.com/pixilui/pixilui-icons (MIT, created 2026-12-22)
  - License: MIT, "Copyright (c) 2026 PixilUI". The `brand-*` logos are not covered and are not used here.
- **Checked while planning:** 2026-12-25, about 1:30 AM ET. Every registry URL below returned HTTP 200. The 14 chosen icons were installed with the shadcn CLI into a scratch Vite + React 19 + Tailwind 4 + shadcn Lyra app, built with `bun run build`, and rendered in headless Google Chrome in every state, on hover, with `prefers-reduced-motion: reduce`, and with the `still` prop.

## Goal

For a single user, this demo shows **PixilUI Icons**: CSS-only animated icons whose parent element drives them through the agent lifecycle states `waiting`, `working`, `failed` and `done` with one `data-state` attribute. The app is a one-page **Agent Run Inspector**. A simulated multi-step coding-agent run (Plan, Research, Inspect & Edit, Run Tests, Fix & Retry, Build & Ship) drives the real PixilUI icons live through those states. Preston can scrub the run by hand, inject a failure and choose whether it retries or stops, preview reduced motion, and browse all installed icons in all four states plus hover, with the copyable shadcn install command for each. "It works" means: `bun install && bun run dev` runs the inspector with no keys and no backend; every PixilUI icon on screen is the real registry component (nothing redrawn); the run is clearly badged as simulated while the icons are badged as real; `bun test` and `bun run build` pass; and one PR shows a screenshot and a video of the inspector in use.

## Verified PixilUI Icons facts

### Registry item schema

`GET https://icons.pixilui.com/r/<slug>.json` returns a shadcn registry item:

```
$schema: https://ui.shadcn.com/schema/registry-item.json
name: "icon-<slug>"        type: "registry:ui"      title, description
dependencies: []          registryDependencies: []   (nothing else is installed)
files[0]: path "pixilui/icons/<slug>.tsx", type "registry:ui", target "components/pixilui/icons/<slug>.tsx", content = the React component
files[1]: path "pixilui/icons/LICENSE", type "registry:file", target "components/pixilui/icons/LICENSE", content = MIT text
categories: ["icons"]
meta: { tier: "free", kind: "icon", status: "ready", since: "0.1.0", group, bundle, states: [...], aria: [...], working: <bool> }
```

- `meta.states` lists the `data-state` values the icon supports. `meta.working: true` means the icon also loops while `data-working` or `aria-busy="true"` is set.
- Install with `bunx shadcn add -y https://icons.pixilui.com/r/<slug>.json` (the docs show `npx shadcn@latest add ...`). Verified: it writes `src/components/pixilui/icons/<slug>.tsx` and `LICENSE`, and adds no npm dependency.
- The shadcn CLI drops the leading block comment of each component. The rest of the file is byte-identical to the registry `content`. That is expected; do not "restore" or edit the files.
- Import: `import { IconTerminal } from "@/components/pixilui/icons/terminal"`.

### Which icons support the agent lifecycle states

`icons.json` lists 1,653 entries (1,490 icons plus 163 brand logos). Only **24 icons support all four of `waiting`, `working`, `done`, `failed`**:

`tool, permission, chat, file, voice-mode, reasoning, plan, mcp, connector, approved, generate-image, agent, subagent, browse, query, terminal, code, schedule, memory, mail, deep-research, web-search, computer-use, run-code`

Most other icons are hover-only. Checked and confirmed **hover-only (no `waiting|working|failed|done`)**: `retry`, `bug`, `bug-fix`, `deploy`, `test`, `test-suite`, `build`, `git-commit`, `git-push`, `pull-request`, `edit`, `file-edit`, `check`, `search`, `ai-brain`, `ship`. `warning` only supports `data-state="warning"`; `done` and `step-done` only `done`; `failed` only `failed`. There is no `rocket`, `sparkles`, `refresh` or `alert` slug. So the lifecycle steps and the state tray use only icons from the 24.

### Chosen icons (all verified)

Every URL returned HTTP 200, `meta.states` and the CSS both contain `waiting`, `working`, `done`, `failed`, `dependencies` is empty, and the MIT LICENSE file is included. Each installed component rendered the correct layer for each state in Chrome (computed opacity of the `.q0`, `.wa`, `.wo`, `.do`, `.fa` layers).

| Slug | Registry URL | Component | Group | Motion (icons.json) | Used for |
| --- | --- | --- | --- | --- | --- |
| `plan` | https://icons.pixilui.com/r/plan.json | `IconPlan` | AI jobs | Builds itself | Step 1 Plan |
| `reasoning` | https://icons.pixilui.com/r/reasoning.json | `IconReasoning` | AI jobs | Wires draw, nodes pop | Step 1 companion / tray |
| `web-search` | https://icons.pixilui.com/r/web-search.json | `IconWebSearch` | AI | The world turns inside the lens | Step 2 Research |
| `deep-research` | https://icons.pixilui.com/r/deep-research.json | `IconDeepResearch` | AI | Lens plunges, comes back with it | Tray |
| `file` | https://icons.pixilui.com/r/file.json | `IconFile` | Everyday | Lift, lines | Step 3 Inspect & Edit |
| `code` | https://icons.pixilui.com/r/code.json | `IconCode` | AI tools and ops | Snap, spin | Step 3 companion / tray |
| `terminal` | https://icons.pixilui.com/r/terminal.json | `IconTerminal` | AI tools and ops | Prompt runs, types | Step 4 Run Tests |
| `run-code` | https://icons.pixilui.com/r/run-code.json | `IconRunCode` | AI | Brackets squeeze, play shoots through | Step 5 Fix & Retry |
| `agent` | https://icons.pixilui.com/r/agent.json | `IconAgent` | AI actions | Tilt, blink, antenna | Run header (overall run state) |
| `subagent` | https://icons.pixilui.com/r/subagent.json | `IconSubagent` | AI tools and ops | Branches grow | Tray |
| `approved` | https://icons.pixilui.com/r/approved.json | `IconApproved` | AI jobs | Badge spins, draws | Step 6 Build & Ship |
| `tool` | https://icons.pixilui.com/r/tool.json | `IconTool` | Everyday | Turn | Tray |
| `memory` | https://icons.pixilui.com/r/memory.json | `IconMemory` | Developer | Pushes into its slot, chips wake | Tray |
| `browse` | https://icons.pixilui.com/r/browse.json | `IconBrowse` | AI tools and ops | Squeeze, spin | Tray |

Install all 14 in one command:

```
bunx shadcn add -y https://icons.pixilui.com/r/plan.json https://icons.pixilui.com/r/reasoning.json https://icons.pixilui.com/r/web-search.json https://icons.pixilui.com/r/deep-research.json https://icons.pixilui.com/r/file.json https://icons.pixilui.com/r/code.json https://icons.pixilui.com/r/terminal.json https://icons.pixilui.com/r/run-code.json https://icons.pixilui.com/r/agent.json https://icons.pixilui.com/r/subagent.json https://icons.pixilui.com/r/approved.json https://icons.pixilui.com/r/tool.json https://icons.pixilui.com/r/memory.json https://icons.pixilui.com/r/browse.json
```

sha256 of each registry `content` at planning time (the installed file differs only by the removed leading comment):

| File | sha256 |
| --- | --- |
| plan.tsx | 4d9db3ff3d815954e5efa5382d5aa09d5d62c0a7e46a667face1b0a6cdcfafb9 |
| reasoning.tsx | c26f37d3a79e5f5a4ca51277ca84225e1fcd879c23b29b2aa6aa6101e737c1f2 |
| web-search.tsx | 722cb308e1c29af06fdf29c780108fb23618a1f8b70b5e8020298cad731cf07f |
| deep-research.tsx | 0eb1656463c2123175c6d2ae605e57cc77ba636af22a09f6971520dade4dedd0 |
| file.tsx | bceb759c8b009f8c7fc0241a9716a30492b6749e4b9f1ac1ac4186abf271fed6 |
| code.tsx | 9b14d8f0aef3d24b4a6aa81d669d51a1a8ee16887559d93a1d3738ade2f3e85d |
| terminal.tsx | 103a00679657ec823391d64b7a9b81c60673a20789fe96045b9e698c62e6995f |
| run-code.tsx | 1d759590cf3d53830f345c080062c877d893d6a353ad6cec3b25726c1b8b3780 |
| agent.tsx | ec8c404ca52e473494287cd36a83bd268aed3902d51726814dec692dbc1dd4e7 |
| subagent.tsx | 501da943efd5007835163d2b02ca77cb5c8682c9a257927d7c89c0073cd9a7c8 |
| approved.tsx | beba837a0b8aa110fc4f86b02a861ce5b2e56d7bc7acbe0105d071506cc706c8 |
| tool.tsx | bbf76bf93e41624d7f264c98128ad6db6cb5b5e087521713bea1e825405cba19 |
| memory.tsx | 78d114efdb204cc38d2c261b31b993bec313d65acb3823db9112063220c83d1c |
| browse.tsx | 9d93fa286791d930ebee9772043f75543b303914629527af1dc39fbb1267a3f0 |
| LICENSE | 622d0f069520a10676eeff31bdec1676bf0a887283c77c13dd93b598bcbbdde3 |

If a hash differs at build time, upstream changed. Keep the freshly installed file if it still supports the four states, and note the difference in the PR.

### CSS and attribute contract (from the component source and docs)

- **The parent drives the icon, never the icon itself.** Put `data-state="waiting" | "working" | "failed" | "done"` on an element **around** the icon (a `span`, `div`, `li` or `button`).
  - `[data-state=waiting]` sets `--pxi-re:0; --pxi-wa:1; --pxi-wo:0; --pxi-do:0; --pxi-fa:0` (and likewise for the other three). These custom properties inherit into the SVG, and the layers `.q0` (rest), `.wa`, `.wo`, `.do`, `.fa`, `.dofa` switch opacity from them.
  - The state animations are written as descendant selectors, for example `[data-state=working] .pxi-terminal .qr { animation: ... }`. **Verified gotcha:** putting `data-state="done"` on the `<svg>` itself (via props) shows the done drawing, because the variables apply, but plays **no** state animation. Always set it on a wrapper.
  - No `data-state` means the rest drawing (`.q0`).
- **States:** `working` loops (a dashed ring runs around the icon plus icon-specific motion). `done` and `failed` play a short draw of a check or cross and hold it. `waiting` shows a dashed outline; only `terminal` (cursor blink) and `agent` (dots) animate while waiting. The other 12 chosen icons hold a static waiting drawing.
- **Hover / keyboard focus:** plays the hover move once when the icon is inside a hovered or `:focus-visible` `button`, `a`, `[role=button]` or `[data-pxi]`. `[data-pxi-play]` on an ancestor forces the hover move. Verified: hovering a plain `<button>` around each icon started its hover animations.
- **Loops:** `data-working` or `aria-busy="true"` loops icons whose `meta.working` is true. `[data-pxi-paused]` on an ancestor pauses animations.
- **Reduced motion:** inside `@media (prefers-reduced-motion: no-preference)` only, so with reduced motion nothing moves, and each state still shows its own drawing. Verified in Chrome with `reducedMotion: "reduce"`: zero running animations, and done shows the check, failed the cross.
- **`still` prop:** `<IconTerminal still />` adds `data-pxi-still` and a shared rule `.pxi[data-pxi-still] *{animation:none!important;transition:none!important}`. Verified: same result as reduced motion, state drawings kept. This is how the in-app reduced-motion preview works without changing OS settings.
- **Look:** `size` prop (default 24) sets width and height; the icon strokes with `currentColor`, so Tailwind text color classes work; `--pxi-stroke` (default 1.5) sets stroke width, for example `className="[--pxi-stroke:2]"`.
- **CSS delivery:** each component renders `<style href="pxi-<slug>" precedence="pixilui-icons">`. React 19 hoists and dedupes it. Verified: 14 icons × many instances produced exactly 14 hoisted `<style>` tags and no console errors. No Tailwind plugin, no global CSS file and no animation library are needed.
- **Other states:** some icons add their own (`approved` adds `approved`, `chat` adds `new`, `mcp`/`connector` add `connected`, `permission` adds `unlocked`). Not needed for this demo.

### Integration gotchas

- **shadcn Button shrinks icons.** Lyra's `button.tsx` has `[&_svg:not([class*='size-'])]:size-4`, which forces any SVG without a `size-` class to 16 px and overrides the `size` prop. For icons inside shadcn buttons, add a class containing `size-` (for example `className="size-5"`) or keep the lifecycle icons outside shadcn buttons.
- **Don't put lifecycle `data-state` on Radix/shadcn roots that manage their own `data-state`** (toggles use `on`, tooltips use `delayed-open`). Use a plain wrapper `span`/`div` with `data-state`.
- **Tailwind preflight** makes `svg` `display: block`. Wrap icon + label in `inline-flex items-center gap-2`.
- **npm `@pixilui/icons` 1.0.0 was published 2026-12-23 11:41 UTC (6:41 AM ET)**, less than 3 days before planning, so `minimumReleaseAge = 259200` would block it. Do not install it. Use the shadcn registry URLs, which copy source and add no package.
- **Scaffold install:** the Vite scaffold asks for `vite@^8.4.5`. On 2026-12-25 a scratch install with the guard resolved `vite@8.4.5` (8.4.6, published Dec 24, was skipped) and succeeded. If a future scaffold asks for a version that is blocked, pin the newest vite older than 3 days. Never lower `minimumReleaseAge`.
- **TypeScript 7:** `baseUrl` is removed. Set `"paths": { "@/*": ["./src/*"] }` in `tsconfig.json` and `tsconfig.app.json` without `baseUrl`. In `vite.config.ts` use `path.resolve(import.meta.dirname, "./src")` to avoid the `__dirname` warning.
- **bunx and shadcn:** on this box `bunx shadcn@latest` failed with "Script not found". Install the CLI as a dev dependency (`bun add -d shadcn`) and run `bunx shadcn ...`, or use `bunx --bun`/`npx`. shadcn 4.24.1 (Dec 4) is old enough.
- **Accessibility:** icons are `aria-hidden` unless given `aria-label`. Give icon-only buttons an `aria-label`, and show each state as text too, not only by the icon.

### Verified scaffold and shadcn setup (scratch run, 2026-12-25)

1. `bun create vite /tmp/pixilui-agent-states --template react-ts` (React 19.3.1, Vite ^8.4.5, TypeScript ~7.1.2).
2. Write `bunfig.toml` with the guard, then `bun install`.
3. `bun add tailwindcss @tailwindcss/vite`, add the Tailwind Vite plugin and `@` alias, add `paths`, set `src/index.css` to `@import "tailwindcss";`.
4. `bun add -d shadcn`, then `bunx shadcn init -t vite -b radix -p lyra -y` → `components.json` with `"style": "radix-lyra"`.
5. `bunx shadcn add -y <registry urls>` and `bunx shadcn add -y badge card slider switch toggle-group select tabs tooltip separator`.
6. `bun run build` passed.

## MVP + outs

### MVP

- One page, **Agent Run Inspector**, shadcn/ui Lyra, usable at 1280 px and 390 px without sideways page scroll.
- **Header:** title, the run-level `IconAgent` showing the overall run state, and two badges: **"Simulated agent run"** and **"Real PixilUI Icons · MIT"**.
- **Run timeline:** six steps, each a row/card with its real PixilUI icon inside a wrapper that carries `data-state`, the step name, a text state label, attempt count, and a short simulated log line.
  1. Plan: `IconPlan`
  2. Research: `IconWebSearch`
  3. Inspect & Edit: `IconFile`
  4. Run Tests: `IconTerminal`
  5. Fix & Retry: `IconRunCode`
  6. Build & Ship: `IconApproved`
- **Simulated run engine:** a pure, deterministic state machine. Steps not yet reached are `waiting`; the active step is `working`; finished steps are `done`. Default scenario: Run Tests fails once, the run retries (Fix & Retry works, Run Tests runs again and passes), then Build & Ship finishes. Each phase lasts a fixed simulated duration divided by speed.
- **Manual state-scrubber controls:** Play/Pause, Step back, Step forward (one phase at a time), Reset, speed (0.5×, 1×, 2×), jump to a step (click a step or a select), and a per-step override control that sets that step directly to `waiting`, `working`, `failed`, `done` or "Auto" (follow the run).
- **Failure injection controls:** choose which step fails (or none), and choose **Auto-retry** (the failed step shows `failed`, then Fix & Retry runs, then the step runs again and ends `done`) or **Terminal failure** (the step stays `failed`, later steps stay `waiting`, the run ends failed). Changing these resets the run to the start with the new scenario.
- **Reduced-motion preview toggle:** a switch "Reduced-motion preview" that passes `still` to every PixilUI icon, so animated and static per-state drawings can be compared. Also show whether the OS currently requests reduced motion (`matchMedia("(prefers-reduced-motion: reduce)")`).
- **Event log:** the last ~12 simulated transitions ("Run Tests → failed (attempt 1)", "Fix & Retry → working"), so the video shows state changes clearly.
- **Icon preview tray:** all 14 installed icons in a grid. Each row shows the icon in `waiting`, `working`, `failed` and `done` (each in its own `data-state` wrapper), a hover preview cell (a real `<button>` with the icon, labelled "Hover me"), the slug and component name, and a Copy button for `npx shadcn@latest add https://icons.pixilui.com/r/<slug>.json`. A tray-wide state selector can set all tray icons to one state at once (optional if time is short; the four fixed columns are required).
- **Footer:** "Animated icons by PixilUI, MIT. Agent run is simulated; icons are the real registry components." Keep `src/components/pixilui/icons/LICENSE`.
- `README.md` in the app folder: what it shows, run instructions, the icon list and contract, and the simulated-vs-real note.

### Outs

- No real agent, model calls, API keys, backend, shell execution or network calls at runtime.
- No Vue/Svelte/plain-HTML variants, no brand logos, no hover-only icons in the state tray.
- No editing or regenerating PixilUI source, no custom icon drawings, no animation library.
- No persistence, shareable URLs, auth, multi-user features or extra pages.
- No root monorepo file changes.

## Design

### Run model (`src/lib/run-machine.ts`, pure TypeScript, no React)

```ts
export type IconState = "waiting" | "working" | "failed" | "done"
export type StepId = "plan" | "research" | "edit" | "tests" | "fix" | "ship"
export type FailureMode = "retry" | "terminal"
export interface Scenario { failStep: StepId | null; failureMode: FailureMode }
export interface Phase { step: StepId; state: IconState; attempt: number; durationMs: number; log: string }
export interface RunConfig extends Scenario { speed: 0.5 | 1 | 2 }
```

- `buildTimeline(scenario): Phase[]` expands the scenario into ordered phases:
  - normal step: `working` for its duration, then `done`;
  - failing step with `retry`: `working`, `failed` (short hold, about 900 ms), Fix & Retry `working` then `done`, failing step `working` (attempt 2), `done`. If the chosen failing step is `fix` itself, retry means Fix & Retry fails, then runs again and succeeds;
  - failing step with `terminal`: `working`, `failed`, and the timeline ends there.
  - Default scenario: `failStep: "tests"`, `failureMode: "retry"`.
- `stateAt(timeline, elapsedMs)` returns the phase index and each step's displayed state: steps before the active one are `done` (except a step that is being retried), the active step shows its phase state, later steps are `waiting`. After the end: all `done`, or the failed step `failed` and the rest `waiting` for a terminal failure.
- `runState(timeline, elapsedMs)` gives the header `IconAgent` state: `waiting` before start, `working` while running (also during a retry), `failed` after a terminal failure, `done` when finished.
- Overrides: `applyOverrides(states, overrides)` replaces a step's displayed state when its override is not "Auto". Overrides never change the timeline.
- Scrubbing: `stepForward`/`stepBack` move to the next/previous phase boundary; `jumpToStep` moves to the first phase of that step; playback advances `elapsedMs` by real elapsed time × speed while playing, and pauses at the end.
- Durations are simulated constants (for example 1,800 ms working per step). Nothing here reads the clock; the React hook supplies elapsed time.

### Screen layout

- **Top bar:** `IconAgent` in a `data-state` wrapper for the run state, title "Agent Run Inspector", badges "Simulated agent run" and "Real PixilUI Icons · MIT", and the reduced-motion preview switch.
- **Left / main column:** timeline of the six steps. Each step: wrapper `<div data-state={displayed}>` holding the icon at `size={40}` (plus `still` when preview is on), step name, state label (Waiting / Working / Failed / Done), attempt badge when > 1, and the per-step override `ToggleGroup` (Auto, Waiting, Working, Failed, Done). Clicking the step body jumps to it. The active step gets a subtle ring.
- **Controls bar:** Play/Pause, Step back, Step forward, Reset, speed `ToggleGroup`, and a progress indicator (phase n of m).
- **Failure panel (shadcn Card):** "Fail at step" `Select` (None + six steps) and "On failure" `ToggleGroup` (Auto-retry, Terminal failure).
- **Event log (shadcn Card):** newest first, with the step icon in its state.
- **Icon preview tray:** below or to the right, 14 rows as described in MVP.
- Colors: rely on the icon drawings (dashed outline, ring, check, cross) for state; text labels carry the state as well. Optional small text color per state using Lyra tokens.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/pixilui-agent-states --template react-ts`, then move the generated files into `apps/pixilui-agent-states/`, keeping this `PLAN.md`.
- [ ] Create `apps/pixilui-agent-states/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`. If the scaffold's vite range is blocked by minimum-release-age, pin the newest vite older than 3 days and install again. Never lower the guard.
- [ ] Add Tailwind 4 (`@tailwindcss/vite`), the `@` alias and `paths` (no `baseUrl`), then `bun add -d shadcn` and `bunx shadcn init -t vite -b radix -p lyra -y`. Confirm `components.json` says `"style": "radix-lyra"`.
- [ ] Add shadcn components: badge, card, slider (optional), switch, toggle-group, select, tabs (optional), tooltip, separator.
- [ ] Install the 14 real PixilUI icons with the one-line `bunx shadcn add -y ...` command above. Confirm `src/components/pixilui/icons/LICENSE` exists. Do not `bun add @pixilui/icons`. Do not edit the icon files.
- [ ] Write `src/lib/run-machine.ts` (timeline, stateAt, runState, overrides, scrubbing).
- [ ] Write `bun test` tests for the run machine (see Testing surface).
- [ ] Build the timeline, header with run-level `IconAgent`, badges, and controls bar.
- [ ] Add per-step overrides and jump-to-step.
- [ ] Add failure injection (step select, retry vs terminal).
- [ ] Add the reduced-motion preview switch (`still` prop) and OS reduced-motion indicator.
- [ ] Add the event log.
- [ ] Build the icon preview tray: 14 icons × 4 states, hover cell, copyable install command with "Copied" feedback.
- [ ] Write `apps/pixilui-agent-states/README.md`.
- [ ] `bun test` and `bun run build` pass; check `bun run preview` in a browser: states change, hover works in the tray, no console errors.
- [ ] Capture at least one screenshot (`.png`) and one video (`.webm`) of the running app, attach both to the PR, and save copies under `apps/pixilui-agent-states/docs/media/`.
- [ ] Open exactly one PR against `main`. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/pixilui-agent-states --template react-ts`, moved into `apps/pixilui-agent-states/`. The repo's established scaffold; React 19 is needed for the icons' hoisted `<style precedence>`.
- **Runtime and install guard:** Bun only, with `bunfig.toml` `[install] minimumReleaseAge = 259200` created before any install, per `AGENTS.md`.
- **UI:** shadcn/ui Lyra (`radix-lyra`) on Tailwind 4, matching the other demos, for buttons, badges, cards, selects, switches and toggle groups.
- **Bookmarked library:** PixilUI Icons, installed as source from the verified registry URLs with the shadcn CLI. MIT, zero dependencies, CSS-only motion, no animation library. Not the npm package, which is younger than 3 days.
- **State engine:** plain TypeScript module driven by `requestAnimationFrame` or `setInterval` in a small hook. No state library needed.
- **Tests:** `bun test` on the pure run machine only. No UI tests.

## Testing surface

`bun test` in `apps/pixilui-agent-states/`:

- Timeline with no failure: every step goes `waiting` → `working` → `done`, in order, and the run ends `done`.
- Default scenario (Run Tests fails, auto-retry): Run Tests shows `failed` on attempt 1, Fix & Retry runs, Run Tests attempt 2 ends `done`, and later steps continue.
- Terminal failure: the chosen step ends `failed`, later steps stay `waiting`, run state is `failed`.
- Failure at the first and last step, and failing Fix & Retry itself.
- Speed scales elapsed time (2× reaches the end in half the time).
- Step forward/back land on phase boundaries and clamp at start and end; jump to step lands on that step's first phase.
- Overrides replace only the chosen step's displayed state and "Auto" restores the run's state.
- Every step maps to one of the 14 verified slugs, and the install command builder returns `npx shadcn@latest add https://icons.pixilui.com/r/<slug>.json`.

Plus `bun run build` (`tsc -b && vite build`).

## Media for the PR

- **Screenshot (`.png`):** the inspector mid-run, with at least one step `working`, one `done`, and the badges visible.
- **Video (about 40 to 70 s, `.webm`):** play the default run through the Run Tests failure and retry to Build & Ship; pause, step back and forward, change speed; override one step to `failed` and back to Auto; inject a terminal failure on another step and replay; turn Reduced-motion preview on and off; scroll the tray, hover a few icons, switch tray states if present, and copy one install command.
- Use real pointer and keyboard input. Save copies under `apps/pixilui-agent-states/docs/media/`.

## Risks and deferred items

### Risks

- Upstream registry files can change; compare hashes and note differences.
- Setting `data-state` on the SVG instead of a wrapper silently drops the state animation.
- shadcn Button's `size-4` rule can shrink icons.
- Reduced-motion users see static state drawings; the preview toggle shows the same.
- Clipboard may need permission in headless capture; show the "Copied" state.

### Deferred items

- The other 10 four-state icons (`permission`, `chat`, `voice-mode`, `mcp`, `connector`, `generate-image`, `query`, `schedule`, `mail`, `computer-use`) and hover-only icons: tray stays at the 14 verified icons.
- Extra PixilUI states (`approved`, `connected`, `new`, `unlocked`) and `data-working` loops.
- Driving the icons from a real agent event stream.
- Vue, Svelte and plain-HTML output snippets.
- Persisting scenarios or exporting a run as a GIF.
