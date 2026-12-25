# PixilUI Icons Agent Run Inspector

A one-page inspector for [PixilUI Icons](https://icons.pixilui.com): CSS-only animated icons whose parent element drives them through `waiting`, `working`, `failed`, and `done` with a single `data-state` attribute.

The page plays a **simulated** coding-agent run (Plan, Research, Inspect & Edit, Run Tests, Fix & Retry, Build & Ship). Every icon on screen is the **real** registry component installed with the shadcn CLI. There is no backend, no API key, and no runtime network call.

## Run

```bash
cd apps/pixilui-agent-states
bun install
bun run dev
```

```bash
bun test
bun run build
bun run preview
```

## What it shows

- A run-level `IconAgent` in the header, plus badges **Simulated agent run** and **Real PixilUI Icons · MIT**.
- Six timeline steps, each with its real PixilUI icon in a `data-state` wrapper, a text state label, and a simulated log line.
- Manual controls: play/pause, step back, step forward, reset, speed 0.5× / 1× / 2×, jump to step, and a per-step override (Auto, waiting, working, failed, done).
- Failure injection: which step fails (or none), and Auto-retry vs Terminal failure. Default: Run Tests fails once, retries, then passes.
- A **Reduced-motion preview** switch that passes `still` to every PixilUI icon, plus the current OS `prefers-reduced-motion` setting.
- An event log of simulated transitions.
- An icon preview tray with all 14 installed icons in the four lifecycle states, a hover cell, and a Copy button for the shadcn install command.

## Icons

Installed from the PixilUI registry (source copy, no `@pixilui/icons` package):

| Slug | Component | Used for |
| --- | --- | --- |
| `plan` | `IconPlan` | Step 1 Plan |
| `reasoning` | `IconReasoning` | Tray |
| `web-search` | `IconWebSearch` | Step 2 Research |
| `deep-research` | `IconDeepResearch` | Tray |
| `file` | `IconFile` | Step 3 Inspect & Edit |
| `code` | `IconCode` | Tray |
| `terminal` | `IconTerminal` | Step 4 Run Tests |
| `run-code` | `IconRunCode` | Step 5 Fix & Retry |
| `agent` | `IconAgent` | Run header |
| `subagent` | `IconSubagent` | Tray |
| `approved` | `IconApproved` | Step 6 Build & Ship |
| `tool` | `IconTool` | Tray |
| `memory` | `IconMemory` | Tray |
| `browse` | `IconBrowse` | Tray |

Install one icon:

```bash
npx shadcn@latest add https://icons.pixilui.com/r/terminal.json
```

The MIT license text lives at `src/components/pixilui/icons/LICENSE`.

## `data-state` contract

Set `data-state="waiting" | "working" | "failed" | "done"` on a wrapper **around** the icon, never on the `<svg>` itself. On the SVG the state drawing can appear, but the state animation does not play.

```tsx
<span data-state="working">
  <IconTerminal size={40} />
</span>
```

Hover and keyboard focus play the hover move when the icon sits inside a real `<button>`, `<a>`, `[role=button]`, or `[data-pxi]`. The `still` prop freezes motion and keeps the state drawing, which is how the in-app reduced-motion preview works.

Lyra's Button forces SVGs without a `size-` class to 16 px. Lifecycle icons in this demo sit outside those buttons, or carry a `size-` class.

## Simulated vs real

The agent run, step logs, failure injection, and event log are simulated in the browser. The icons are the real PixilUI registry components. Animated icons by PixilUI, MIT.
