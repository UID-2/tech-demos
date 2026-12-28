# PLAN: Tahoe UI Co-pilot Desk (`apps/tahoe-agent-desk/`)

- **Approved:** 2026-12-28 by Preston (answered "Approve" to "Should I build the Tahoe UI demo?")
- **Source post:** [Tahoe UI from @z1hanhuang](https://x.com/z1hanhuang/status/2136941203300212798) (bookmark id `2136941203300212798`), Design bookmarks.
- **Upstream:** https://github.com/bravohenry/tahoeui, MIT, by Zihan Huang (https://www.z1han.com). npm: `tahoeui` (CLI only, latest `0.1.4`).
  - Pinned commit checked while planning: `04f4508633bd43fc7047da271103ad752090348d` (2026-12-27 10:46 PM ET, "Release Tahoe UI 0.1.4 with fluid hover and touch fixes for grouped controls").
  - Docs: https://www.z1han.com/tahoeui · agent bridge: https://www.z1han.com/tahoeui/ui-sdk · chat: https://www.z1han.com/tahoeui/ai-sdk · board demo: https://www.z1han.com/tahoeui/board
- **Checked while planning:** 2026-12-28, about 12:00–12:40 PM ET, in `/workspace/personal-lab/plans/tahoe-agent-desk-plan/probe/`. A scratch Bun + Vite + React 19 + TypeScript + Tailwind 4 app ran `tahoeui init` and `tahoeui add`, built with `bun run build`, rendered in headless Google Chrome, and let the UI SDK agent bridge change the real controls.

## Goal

For a single user, this demo shows **Tahoe UI** (`bravohenry/tahoeui` 0.1.4): an MIT React 19 design system whose controls are built on Vercel Labs' UI SDK, so a person and an AI agent can operate the same controls on the same screen, plus chat components built for the AI SDK's `useChat`. The app is a one-page **Co-pilot Desk**: a project-settings form and a small dashboard made of real Tahoe components on the left, and a Tahoe chat panel on the right. The agent panel changes those same controls live through UI SDK's agent bridge (`createAgent` from `@ui-sdk/react/agent`: `snapshot`, `query`, `act`), filling fields, flipping switches, moving tabs and sliders, and asking before it saves, while a step log shows each bridge call and what it changed. By default the agent is scripted and uses mock data, so no key or backend is needed; a real model is optional and only used when an API key is set. "It works" means: `bun install && bun run dev` runs the desk; every control and chat piece on screen is the real Tahoe source installed by the `tahoeui` CLI; a scripted request visibly changes the Tahoe controls through `agent.act`, and the person can change them back by hand; Save waits for the person; `bun test` and `bun run build` pass; and one PR shows a screenshot and a walkthrough video.

## Verified Tahoe UI facts

### What the package is

- `tahoeui` on npm is a **CLI**, not an importable component library. `package.json` has only `bin: { "tahoeui": "tahoeui.mjs" }`, no `main`/`exports`, no dependencies. It copies editable source into the app and installs the packages that source imports.
- Commands: `tahoeui init` (theme + provider), `tahoeui add <names...>` (components plus everything they need), `tahoeui list` (26 components), `tahoeui update` (overwrites installed files; do not run it after editing). `--dir <path>` overrides the target. Default target is `src/components/tahoeui` when `src/` exists and there is no `app/` or `pages/`.
- Requirements from the README: React 19, Tailwind CSS 4, Node.js 20.11+.
- The 26 components: scroll-area, tooltip, button, dropdown, select, dialog, tabs, combobox, popover, toast, input, textarea, field, input-group, input-copy, checkbox, checkbox-group, radio-group, switch, slider, conversation, message, composer, tool-call, reasoning, response.
- The board template "is online only and can't be installed yet" (README). Build the desk from individual components.

### Install flow (verified)

1. `bunx tahoeui@0.1.4 …` fails with `error: File not found "tahoeui@0.1.4"`, and `bunx tahoeui` fails with `error: Script not found "tahoeui"` when the package is not installed. Install the CLI as a dev dependency pinned to `0.1.4`, then run `bunx tahoeui …`.
2. `npx -y tahoeui@0.1.4 list` works, but the repo is Bun only; prefer the dev dependency.
3. With `bun.lock` present, the CLI detects Bun and runs `bun add <packages>` itself.
4. Verified sequence in the probe:
   - `bun add -d tahoeui@0.1.4`
   - `bunx tahoeui init` → `provider: 31 files written to src/components/tahoeui`, then it installs `@invar-ui/icons@^0.1.4 clsx@^2.1.1 tailwind-merge@^3.6.0 motion@^14.1.0 @ui-sdk/react@0.1.0-beta.26 @ui-sdk/core@0.1.0-beta.26`.
   - `bunx tahoeui add tabs select input field switch slider checkbox radio-group button dialog toast message composer` → 26 more files, then `bun add class-variance-authority@^0.7.1 streamdown@^2.8.4 ai@^7.1.20`.
   - `message` and `composer` pull in conversation, step, response, reasoning, tool-call, icon-swap, button and tooltip.
5. `@ui-sdk/core` and `@ui-sdk/react` are installed at the exact version `0.1.0-beta.26` (UI SDK is beta; each component pins the version it was tested with). Do not upgrade or change them.
6. `motion` resolved to `14.14.0` (the 14.x line; `latest` is 15.x but the range is `^14.1.0`). `ai` resolved to `7.1.20`.

### 3-day `minimumReleaseAge` guard

Checked 2026-12-28 12:00 PM ET (17:00 UTC). The cutoff is 72 hours earlier: 2026-12-25 17:00 UTC.

| Package | Version | Published (UTC) | Passes 3-day guard on 2026-12-28 |
| --- | --- | --- | --- |
| `tahoeui` (CLI, dev dependency) | `0.1.4` | 2026-12-28 03:49 | **No**, about 13 hours old |
| `@invar-ui/icons` | `^0.1.4` resolves to `0.1.6` | 0.1.4: 2026-12-27 01:18 · 0.1.5: 2026-12-27 05:14 · 0.1.6: 2026-12-28 01:30 | **No**. Every version that satisfies `^0.1.4` is newer than 72 hours (0.1.3 is also under 72 hours and does not satisfy the range) |
| `@ui-sdk/core` | `0.1.0-beta.26` (exact) | 2026-12-18 01:54 | Yes |
| `@ui-sdk/react` | `0.1.0-beta.26` (exact) | 2026-12-18 01:52 | Yes |
| `ai` | `^7.1.20` resolves to `7.1.20` | 2026-12-23 22:13 (7.1.21 on 2026-12-27 is newer than 72 hours, so Bun picks 7.1.20) | Yes |
| `streamdown` | `2.8.4` | 2026-12-22 17:01 | Yes |
| `motion` | `14.14.0` | 2026-11-13 | Yes |
| `tailwindcss`, `@tailwindcss/vite` | `4.3.5` | 2026-12-09 | Yes |
| `clsx`, `tailwind-merge`, `class-variance-authority` | 2.1.1, 3.7.3, 0.7.1 | older | Yes |

**Required `bunfig.toml` in `apps/tahoe-agent-desk/`** (keep the guard, add only these two excludes):

```toml
[install]
minimumReleaseAge = 259200
minimumReleaseAgeExcludes = ["tahoeui", "@invar-ui/icons"]
```

Verified failures without the excludes:

- `bun add -d tahoeui@0.1.4` → `error: No version matching "0.1.4" found for specifier "tahoeui" (blocked by minimum-release-age: 259200 seconds)`.
- `bunx tahoeui init` writes the 31 files, then its `bun add` fails with `error: No version matching "^0.1.4" found for specifier "@invar-ui/icons" (blocked by minimum-release-age: 259200 seconds)` and prints "The files are in place, but not every package was installed."
- A fresh `bun install` with no lockfile and no excludes fails on both packages.

Verified successes:

- With `minimumReleaseAgeExcludes = ["@invar-ui/icons"]`, `init` installed `@invar-ui/icons` 0.1.6 and the rest.
- With both names excluded, `bun add -d tahoeui@0.1.4` installed it and `bunx tahoeui list` ran.
- With both names excluded and no lockfile, a fresh `bun install` succeeded (203 packages).
- With the lockfile present, `bun install` also succeeded even without excludes, but do not rely on that: the first resolution and any `bun add` need the excludes. Commit `bun.lock`.

Never lower `minimumReleaseAge`, and do not exclude anything else. If a scaffold range is blocked, pin the newest version older than 3 days instead.

### Verified scaffold and setup (scratch run)

1. `bun create vite /tmp/tahoe-agent-desk --template react-ts` (React 19.3.1, Vite resolved to 8.4.6, TypeScript 7.1.2). If the generator writes `./tmp/...` relative to the working directory, move it from there.
2. Write `apps/tahoe-agent-desk/bunfig.toml` as above **before** any install, then `bun install`.
3. `bun add tailwindcss @tailwindcss/vite` (4.3.5). Add the Tailwind plugin and the `@` alias in `vite.config.ts` (`path.resolve(import.meta.dirname, "./src")`).
4. Add `"paths": { "@/*": ["./src/*"] }` to `tsconfig.app.json` (no `baseUrl`; TypeScript 7 removed it). The CLI prints `@/` imports, so the alias is required.
5. `bun add -d tahoeui@0.1.4`, `bunx tahoeui init`, then `bunx tahoeui add …` as above.
6. Replace the scaffold's `src/index.css` with a plain `@import "tailwindcss";` (the scaffold CSS constrains `#root` to 1126 px and centers text). Import the Tahoe stylesheet **after** it.
7. **Required tsconfig change:** `src/components/tahoeui/ui/tool-call.tsx` (line 66) has an intentional `case "input-available":` fallthrough marked `// falls through`, and TypeScript 7.1.2 still reports `src/components/tahoeui/ui/tool-call.tsx(64,5): error TS7029: Fallthrough case in switch.` `bun run build` fails until `"noFallthroughCasesInSwitch": false` is set in `tsconfig.app.json`. Do not edit the Tahoe file.
8. `"erasableSyntaxOnly": true` caused no error with Tahoe 0.1.4. Leave it.
9. `bun run build` then passed (`tsc -b && vite build`, 1266 modules). Warnings only: chunks over 500 kB (about 879 kB main JS, 296 kB gzip, plus a 595 kB markdown chunk from `streamdown`). Acceptable for the demo.

### Root layout (Vite)

```tsx
// src/main.tsx
import "./index.css"
import "@/components/tahoeui/styles.css"
import "./agent-bridge" // creates the agent bridge before anything renders
```

```tsx
<div className="tahoeui min-h-dvh bg-background text-foreground" data-accent="lake">
  <TahoeProvider>{/* desk */}</TahoeProvider>
</div>
```

- `TahoeProvider` is exported from `@/components/tahoeui/system/provider` (also exports `TahoeRegion`).
- Put `className="tahoeui"` and `data-accent="lake"` on the app root. Tahoe writes nothing to `:root` and scopes its styles to `.tahoeui`.
- The docs load Switzer from `https://api.fontshare.com/v2/css?f[]=switzer@1&display=swap`. That is optional. In the probe, without the link, the computed font stack still started with Switzer and fell back to the system sans. Do not make the demo depend on that network request; set `--tahoeui-font-sans` only if needed.
- Dark mode follows the tokens (`data-theme="dark"` or `.dark`). Not required for the MVP.
- No shadcn install is needed. Tahoe is itself a UI kit and uses the standard shadcn token names, so it replaces shadcn here (the planning skill allows this exception).

### Component APIs used (from the installed 0.1.4 source)

- **Tabs** (`ui/tabs`): `Tabs` takes `selectedIndex: number`, `onSelect: (index: number) => void`, `aria-label`, optional `size`, `activeLabel`. Children are `TabsItem` with `index` and `label` (optional `icon`). Controlled by index.
- **Input** (`ui/input`): normal input props plus optional `size`. Use `value` and `onChange`.
- **Field** (`ui/field`): `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, and friends, around one input.
- **Select** (`ui/select`): `Select` takes `value`, `defaultValue`, `onValueChange`. `SelectTrigger` takes `placeholder`, `aria-label`. `SelectContent` holds `SelectItem` with `index` and `value`. Also `SelectGroup`, `SelectLabel`, `SelectSeparator`.
- **Switch** (`ui/switch`): `label: string`, `checked: boolean`, `onToggle: () => void`. Always controlled; it never flips itself.
- **Slider** (`ui/slider`): `value`, `onChange`, `min`, `max`, `step`, `label`, `formatValue`. `onChange` receives `number | [number, number]`, so narrow it: `(v) => setBudget(Array.isArray(v) ? v[0] : v)`. The probe failed `tsc` until it did.
- **Checkbox**, **RadioGroup** + **RadioItem**: available for small extras; not required.
- **Button** (`ui/button`): `variant` primary, solid, secondary, tertiary, ghost, destructive; `loading`; icon slots.
- **Dialog** (`ui/dialog`): `open`, `onOpenChange`, with title, description, body and actions. Use it for the save confirmation.
- **Toast** (`ui/toast`): `toast` and `<Toaster side align />`. Optional.
- **Conversation** (`ui/conversation`): the scrolling thread. Give it a parent with a fixed height.
- **Message** (`ui/message`): `message: UIMessage` (from `ai`), optional `tools`, `onApproval`, `onRegenerate`, `renderPart`. Also exports `Pending`, `ReplyError`, `isAsking`.
- **Composer** (`ui/composer`): `status: ChatStatus`, `onSend: (text: string) => void`, `onStop: () => void`, optional `blocked`, `placeholder`. It does not need `useChat`; the app can feed it.
- **ToolCall** (`ui/tool-call`): renders a tool part from `message.parts` in its states, including the approval card.
- Chat components import types and helpers from `ai` only. `useChat` lives in `@ai-sdk/react`, which is **not** installed by the CLI. The docs add `npm install ai @ai-sdk/react zod`. The scripted MVP does not need `@ai-sdk/react`. If the optional live model uses `useChat`, pin `@ai-sdk/react@4.0.216` (published 2026-12-23, depends on `ai` 7.1.20). `@ai-sdk/react` 4.0.217 (2026-12-27) is newer than 72 hours and depends on `ai` 7.1.21.

### Agent bridge (verified in headless Chrome)

```ts
// src/agent-bridge.ts — import this from main.tsx before render
import { createAgent } from "@ui-sdk/react/agent"

export const agent = createAgent({
  allow: (step) => (step.confirm ? askPerson(step.confirm) : true), // askPerson resolves from the Tahoe Dialog
})
```

- `createAgent` must be created **before the controls render**; it hears components as they are made. `@ui-sdk/react/agent` re-exports `createAgent`, `agentTools` and `registerTools` from `@ui-sdk/core/agent`.
- `agent.snapshot()` lists the controls with `ref`, `component`, `label`, current state, and `actions`.
- `agent.query({ text?, within?, kind?, closed? })` finds controls and list items.
- `await agent.act({ steps: [{ ref, action, args }] })` runs steps in order. `ref` can be the snapshot ref (`"c1"`) or the control's label. It returns `{ ok, steps: [{ step, ref, changes, result }], values, appeared, error? }`.
- `agent.subscribe(listener)` reports changes. In the probe an agent change arrived as `{ component: "input", key: "value", value: "Atlas", previous: "Northwind", source: "agent", label: "Project name" }`. A person clicking the Switch changed the state but produced no subscribe event in the probe, so do not build the "changed by you" log on `subscribe`; record person edits from the React state setters instead.
- `data-agent-confirm="…"` on a control makes the agent's step wait for a person. `allow` decides; without `allow`, the step fails. `data-agent-hidden` hides an element from the agent; `data-agent-secret` redacts its value.
- Verified snapshot of the probe form: input "Project name" (`setValue`, `clear`), select "Visibility" (`setValue`, items team/private), switch "Weekly digest" (`setChecked`), tabs "Period" (`setValue`, items `"0"` = 4 weeks, `"1"` = 12 weeks), slider "Budget" (`setValue`, value reported as `[40]`), button "Save changes" (`press`, `confirm` text). The composer showed a disabled "Send" button and a "Copy reply" button, which the agent can see; mark decorative chat controls `data-agent-hidden` if they clutter snapshots.
- Verified acts, each `ok: true` and visible on screen: `Project name` → `Atlas`; `Weekly digest` `setChecked [true]`; `Period` `setValue ["1"]` (tabs take the item value as a string); `Visibility` `setValue ["private"]`; `Budget` `setValue [70]`.
- Verified confirmation: pressing "Save changes" with `data-agent-confirm` opened the browser confirm. Dismissing it returned `ok: false`, `"The person said no to …"`, and the form was not saved. Accepting it pressed the button and saved.
- The bridge calls the component APIs directly, so React state must be controlled for the change to stick. Every control above was controlled in the probe and updated.

### Headless rendering (verified)

- Tahoe is DOM and CSS (Motion springs), not WebGL. Headless Google Chrome with default flags rendered the lake accent, switches, tabs, slider, select and chat correctly. No special GPU flags are needed.
- Motion is spring-based; give each step a short pause (about 600–900 ms) in the scripted run so the video shows each change.

## MVP + outs

### MVP

- One page, **Co-pilot Desk**, usable at 1280 px and at 390 px without sideways page scroll.
- **Header:** title "Co-pilot Desk"; badge "Tahoe UI 0.1.4 · MIT"; a small mode label "Scripted agent" (or "Live model" only when the optional key path is enabled).
- **Left, settings form** (real Tahoe components, all controlled React state):
  - `Field` + `Input` "Project name" (starts "Northwind").
  - `Select` "Visibility": Team / Private.
  - `Switch` "Weekly digest".
  - `Tabs` "Period": 4 weeks / 12 weeks, switching a small mock weekly-signups bar chart drawn with plain SVG or divs from local mock data.
  - `Slider` "Budget" 0–100.
  - `Button` "Save changes" with `data-agent-confirm="Saving applies the co-pilot's changes to everyone on the project."`, and a "Saved" state.
- **Right, co-pilot panel** (real Tahoe chat components):
  - `Conversation` with `Message` for each user and assistant message, including a `ToolCall` part for each bridge call (`snapshot`, `act`) so the tool states are visible.
  - `Composer` to type a request. Suggested prompt buttons (Tahoe `Button` secondary): "Make it private and send me the weekly digest", "Rename it to Atlas and save", "Show the last 12 weeks".
  - **Step log** under or beside the thread: one row per bridge step with the control label, action, before → after, and who made the last change to that control ("co-pilot" or "you").
- **Scripted agent (default):** a small matcher maps the suggested prompts and close typed variants to a list of bridge steps, runs `agent.snapshot()` first, then `agent.act()` step by step with pauses, and writes the assistant reply and tool parts. Every change goes through the bridge, never by setting React state directly from the agent.
- **Shared control:** after the agent changes something, the person can change it back by hand, and the log marks it "you".
- **Approval:** when the agent presses Save, `allow` opens a Tahoe `Dialog` ("Apply these changes?") with Approve and Decline. Approve lets the press run; Decline returns the refusal and the chat says the save was declined. Do not use `window.confirm` in the demo.
- **Optional live model:** off by default. If `OPENROUTER_API_KEY` (or another provider key supported by a local Bun endpoint in the app folder) is set, a small local endpoint can pass `agentTools` (`snapshot`, `act`, optionally `query`) to the model as tools without `execute`, and the browser runs the calls through the same bridge, as the UI SDK docs show. Without a key, the scripted agent is used and nothing calls the network. Never commit a key or a real `.env`; document the variable name in the README only.
- `README.md` in the app folder: what it shows, `bun install && bun run dev`, the CLI commands and the `bunfig.toml` excludes, components used, the `noFallthroughCasesInSwitch` note, the optional model variable, and the MIT credit.

### Outs

- No installable board template (upstream says it can't be installed yet).
- No other Tahoe components beyond small supporting ones (no combobox, dropdown menus, popovers, checkbox groups, input copy).
- No edits to files under `src/components/tahoeui/`.
- No auth, persistence, database, multi-user features, or extra pages.
- No API key required to run, and no network calls in the default scripted mode.
- No root monorepo file changes, no `tracking/` changes by the build agent.

## Design

### Desk state (`src/lib/desk-state.ts`, pure TypeScript, no React)

```ts
export interface DeskState {
  name: string
  visibility: "team" | "private"
  digest: boolean
  weeks: 4 | 12
  budget: number
  saved: boolean
}
export const INITIAL: DeskState
export type ScriptName = "private-digest" | "rename-save" | "twelve-weeks"
export function matchScript(text: string): ScriptName | null
export function scriptSteps(name: ScriptName): { ref: string; action: string; args?: unknown[] }[]
export function describeChange(change: { label?: string; key: string; value: unknown; previous?: unknown }): string
export function weeklySignups(weeks: 4 | 12): { week: string; signups: number }[]
```

- `matchScript` is case-insensitive and ignores punctuation; unknown text returns null, and the co-pilot replies with the three things it can do.
- `scriptSteps("private-digest")` → Visibility `setValue ["private"]`, Weekly digest `setChecked [true]`.
- `scriptSteps("rename-save")` → Project name `setValue ["Atlas"]`, Save changes `press`.
- `scriptSteps("twelve-weeks")` → Period `setValue ["1"]`.

### Scripted runner (`src/lib/copilot.ts`)

- Takes the bridge, the matched script, and callbacks that append chat messages, tool parts and log rows.
- Calls `agent.snapshot()`, logs it, then runs each step with `agent.act({ steps: [step] })` so each change is visible, waiting about 700 ms between steps.
- Uses the `changes` in each result for the log. A failed step (declined save) stops the script and posts the reason.

### Screen layout (1280 × 800 target)

- Header across the top.
- Two columns: left about 60% settings form above the weekly chart; right about 40% co-pilot panel with the thread, suggestions, composer, and step log.
- Approval `Dialog` centered over the desk.
- At 390 px the columns stack, form first, co-pilot second.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md`, and `apps/tahoe-agent-desk/PLAN.md`.
- [ ] Scaffold with `bun create vite /tmp/tahoe-agent-desk --template react-ts`, move into `apps/tahoe-agent-desk/` (keep `PLAN.md`).
- [ ] Create `apps/tahoe-agent-desk/bunfig.toml` with `minimumReleaseAge = 259200` and `minimumReleaseAgeExcludes = ["tahoeui", "@invar-ui/icons"]` before any install; `bun install`.
- [ ] Add Tailwind 4, the `@` alias, `paths` in `tsconfig.app.json`, and set `noFallthroughCasesInSwitch: false` in `tsconfig.app.json`.
- [ ] `bun add -d tahoeui@0.1.4`, `bunx tahoeui init`, `bunx tahoeui add tabs select input field switch slider button dialog toast message composer`. Confirm `@ui-sdk/core` and `@ui-sdk/react` are `0.1.0-beta.26`. Do not edit installed files.
- [ ] Wire `main.tsx`: `index.css`, then `@/components/tahoeui/styles.css`, then `./agent-bridge`. Root `className="tahoeui"` and `data-accent="lake"`, wrapped in `TahoeProvider`.
- [ ] `bun run build` passes with Tahoe installed before feature work.
- [ ] Build `src/lib/desk-state.ts` and the controlled settings form, chart, and Save button with `data-agent-confirm`.
- [ ] Create the bridge in `src/agent-bridge.ts` with an `allow` that opens the approval `Dialog`.
- [ ] Build the co-pilot panel with `Conversation`, `Message`, `ToolCall` parts, `Composer`, and suggestion buttons.
- [ ] Build the scripted runner and the step log, including person edits marked "you".
- [ ] Optional: live-model endpoint behind an env key, falling back to scripted when absent.
- [ ] Write `bun test` tests for `desk-state.ts`.
- [ ] Write `apps/tahoe-agent-desk/README.md`.
- [ ] `bun test` and `bun run build` pass; check `bun run preview` in a browser: Tahoe styling present, agent changes visible, approval dialog works, no console errors.
- [ ] Capture at least one screenshot (`.png`) and one video (`.webm`), attach both to the PR, save copies under `apps/tahoe-agent-desk/docs/media/`.
- [ ] Open exactly one PR against `main`. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/tahoe-agent-desk --template react-ts`, moved into `apps/tahoe-agent-desk/`. The repo's established scaffold, and Tahoe requires React 19.
- **Runtime and install guard:** Bun only, with `bunfig.toml` `minimumReleaseAge = 259200` created before any install, plus `minimumReleaseAgeExcludes = ["tahoeui", "@invar-ui/icons"]` because both are newer than 72 hours and no older version satisfies the required ranges.
- **UI:** Tahoe UI itself, installed as source by its CLI (`tahoeui@0.1.4`). It is the bookmarked UI kit and uses shadcn token names, so it replaces the shadcn/ui preset.
- **Agent bridge:** UI SDK `createAgent` from `@ui-sdk/react/agent` (`0.1.0-beta.26`, installed by the CLI). This is the documented way for an agent to operate Tahoe controls.
- **Chat:** Tahoe `Conversation`, `Message`, `Composer`, `ToolCall`, fed by the scripted runner. `ai@7.1.20` provides the `UIMessage` types.
- **Chart:** small inline SVG or div bars from local mock data. No chart library.
- **Tests:** `bun test` on the pure desk-state helpers only.

## Testing surface

`bun test` in `apps/tahoe-agent-desk/`:

- `matchScript` recognizes each of the three suggested prompts and returns null for unrelated text.
- `scriptSteps` returns the expected refs, actions and args for each script, and the save step is last in "rename-save".
- `describeChange` formats a before → after line.
- `weeklySignups(4)` has 4 rows and `weeklySignups(12)` has 12.

Plus `bun run build` (`tsc -b && vite build`).

## Media for the PR

- **Screenshot (`.png`, 1280 px wide):** the desk after "Make it private and send me the weekly digest", with Visibility Private, Weekly digest on, the co-pilot thread showing the tool calls, and the step log listing the changes.
- **Video (about 40–70 s, `.webm`):** load the desk; run "Make it private and send me the weekly digest" and watch the controls change one at a time; change Weekly digest back by hand and show the log mark it "you"; run "Show the last 12 weeks" and watch the tabs and chart change; run "Rename it to Atlas and save", decline the approval once, then run it again and approve; type one request in the composer. Use real pointer and keyboard input.
- Save copies under `apps/tahoe-agent-desk/docs/media/`. In the PR description, state that the changes were made through `agent.act` and that the Tahoe files are the unmodified CLI output.

## Risks and deferred items

### Risks

- `tahoeui` 0.1.4 and `@invar-ui/icons` ^0.1.4 are blocked by the 3-day guard unless both are listed in `minimumReleaseAgeExcludes`. Without the lockfile, `bun install` fails otherwise.
- `bunx tahoeui@0.1.4` is not found as a script; install `tahoeui@0.1.4` as a dev dependency and run `bunx tahoeui`.
- `tool-call.tsx` fallthrough fails `tsc` until `noFallthroughCasesInSwitch` is false.
- `Slider` `onChange` can pass a tuple; narrow it.
- `createAgent` after first render can miss controls; import the bridge from `main.tsx` first.
- `subscribe` did not report the person's switch click in the probe; track person edits in React state.
- The agent can see chat buttons such as "Send" and "Copy reply"; hide decorative ones with `data-agent-hidden` if snapshots get noisy.
- Upstream releases often (0.1.0 to 0.1.4 in about two days). Pin `0.1.4` and note differences in the PR if the CLI output changes.

### Deferred items

- Live model as the default, streaming replies, and `useChat` wiring through `@ai-sdk/react`.
- Other Tahoe components (combobox, dropdown, popover, checkbox group, radio group, input copy).
- Dark mode toggle, accent switching, compact size and pill corners.
- Persisting the desk state, and WebMCP `registerTools`.
