# PLAN: Liquid Glass UI v4 Tactile Control Deck (`apps/liquid-glass-v4/`)

- **Approved:** 2026-12-25 by Preston (answered "Approve" to "Should I build the Liquid Glass UI v4 demo?")
- **Source post:** [Liquid Glass UI v4 from @bilalgursen777](https://x.com/bilalgursen777/status/2136130274039828730) (bookmark id `2136130274039828730`), Design bookmarks.
- **Upstream:** https://github.com/bilalgursen/liquid-glass, MIT, "Copyright (c) 2026 Bilal Abdullah Gürşen".
  - Pinned commit checked while planning: `2107a389cc0afecacc98e94c3ebb935123eea4d9` (2026-12-25 12:53 PM ET, "Merge pull request #188 … Glass panels 4.0.5").
  - Docs: https://liquidglass.onemorethink.dev · agent docs: https://liquidglass.onemorethink.dev/llms.txt · skill: `skills/liquid-glass/SKILL.md` in the repo.
- **Checked while planning:** 2026-12-25, about 1:20–1:50 PM ET, in `/workspace/personal-lab/plans/liquid-glass-v4-plan/probe/`. A scratch Bun + Vite + React 19 + TypeScript + Tailwind 4 + shadcn Lyra app installed the real kit from the registry under `minimumReleaseAge = 259200`, built with `bun run build`, and rendered in headless Google Chrome 157 with WebGL2 (SwiftShader).

## Goal

For a single user, this demo shows **Liquid Glass UI v4**: React 19 glass controls drawn in WebGL2, so the glass bends what is behind it like a lens instead of only blurring it, with spring motion from UI SDK (`@ui-sdk/core`, `@ui-sdk/react`). The app is a one-page **Tactile Control Deck** over switchable, animated backdrops (gradient mesh, motion canvas scene, dark grid). It shows the flagship verbs: `GlassActionButton` (droplet merge, Deploy → Deploying → Deployed), `GlassTabs` and `GlassTabBar` (selection travels as a lens), `GlassSlideToConfirm` (drag to confirm, spring back when released early), `GlassDateReel` (drum-wheel date and time), `GlassToaster` (frosted toasts), and `GlassCard` with `live` backdrop refraction, plus a Clear / Tinted material toggle. "It works" means: `bun install && bun run dev` runs the deck with no keys and no backend; every glass control on screen is the real upstream component, copied verbatim; the backdrops keep moving so `live` refraction is visible; `bun test` and `bun run build` pass; and one PR shows a screenshot and a walkthrough video in which the glass is really refracting (not the flat no-WebGL2 fallback).

## Verified Liquid Glass facts

### Install

- Documented command (README and skill): `npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json`. The skill says: keep the CLI version as written, never `@latest`.
- Requirements: React 19, Tailwind CSS v4, an `@/` alias to the source folder. Component files start with `"use client"` (harmless in Vite).
- Registry item `liquid-glass` (`registry:block`, "Liquid Glass (everything)"): `dependencies: ["@ui-sdk/core@0.1.0-beta.13", "@ui-sdk/react@0.1.0-beta.13"]`, 42 files, all written to `components/liquid-glass/` (including `controls/`). No `registryDependencies`, no CSS files, no Tailwind plugin.
- **Verified:** after `bun add -d shadcn` (4.24.1), `bunx shadcn add -y https://liquidglass.onemorethink.dev/r/liquid-glass.json` succeeded, wrote all 42 files to `src/components/liquid-glass/`, and added exactly `@ui-sdk/core` and `@ui-sdk/react` at `0.1.0-beta.13`.
- `bunx shadcn@latest` fails on this box with `error: Script not found "shadcn@latest"`. Use the `shadcn` dev dependency and run `bunx shadcn …`.
- The shadcn CLI drops only the leading comment block of 28 of the 42 files. Everything after that is byte-identical to the registry content, and the registry content is byte-identical to `src/components/liquid-glass/` at commit `2107a389`. Do not "restore" comments or edit these files.
- Per-component items exist and pull in their own dependency files: `/r/action-button.json`, `/r/tabs.json`, `/r/tab-bar.json`, `/r/slide-to-confirm.json`, `/r/date-reel.json`, `/r/toast.json`, `/r/card.json`. Names prefixed `glass-` redirect (301) to the short name, and `/r/glass-tab-bar.json`, `/r/glass-date-reel.json`, `/r/glass-toast.json` return 404. Use the whole-kit item; it is one command and matches the pinned commit.
- Fallback if the registry is unreachable: copy `src/components/liquid-glass/` verbatim from `bilalgursen/liquid-glass` at `2107a389cc0afecacc98e94c3ebb935123eea4d9`, and `bun add @ui-sdk/core@0.1.0-beta.13 @ui-sdk/react@0.1.0-beta.13`.

### 3-day `minimumReleaseAge` guard

| Package | Version used | Published (UTC) | Passes 3-day guard on 2026-12-25 |
| --- | --- | --- | --- |
| `@ui-sdk/core` | `0.1.0-beta.13` (pinned by the registry) | 2026-11-19 12:24 | Yes |
| `@ui-sdk/react` | `0.1.0-beta.13` (pinned by the registry) | 2026-11-19 12:23 | Yes |
| `@ui-sdk/*` latest | `0.1.0-beta.26` | 2026-12-18 | Yes, but do not upgrade: the kit is built on beta.13 and UI SDK is beta |
| `shadcn` | `4.24.1` | 2026-12-04 | Yes |
| `tailwindcss`, `@tailwindcss/vite` | `4.3.5` | — | Yes |
| scaffold `vite` | `8.4.5` | — | Yes |
| `react`, `react-dom` | `19.3.1` | — | Yes |

No install was blocked by the guard in the probe. Never lower `minimumReleaseAge`.

### Verified scaffold and shadcn setup (scratch run)

1. `bun create vite /tmp/liquid-glass-v4 --template react-ts` (React 19.3.1, Vite ^8.4.5, TypeScript ~7.1.2). Note: in this planning environment `/tmp/...` was created relative to the working directory; if that happens, move the generated folder from `./tmp/`.
2. Write `bunfig.toml` with the guard, then `bun install`.
3. `bun add tailwindcss @tailwindcss/vite`; add the Tailwind plugin and the `@` alias in `vite.config.ts` (`path.resolve(import.meta.dirname, "./src")`).
4. `bun add -d shadcn`, then `bunx shadcn init -t vite -b radix -p lyra -y` → `components.json` with `"style": "radix-lyra"`.
5. `paths`: `tsconfig.json` got `paths` at its root `compilerOptions`, but `tsconfig.app.json` did not. Add `"paths": { "@/*": ["./src/*"] }` to `tsconfig.app.json` (no `baseUrl`; TypeScript 7 removed it).
6. `bunx shadcn add -y https://liquidglass.onemorethink.dev/r/liquid-glass.json`.
7. **Required tsconfig change:** the scaffold sets `"erasableSyntaxOnly": true`, and `glass-wave-renderer.ts` (pulled in by the kit, line 512) uses TypeScript parameter properties. `bun run build` failed with `src/components/liquid-glass/glass-wave-renderer.ts(512,5): error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.` Set `"erasableSyntaxOnly": false` in `tsconfig.app.json`. Do not edit the kit file.
8. `bun run build` then passed (`tsc -b && vite build`, 212 modules). Only warning: chunk larger than 500 kB (about 676 kB JS, 231 kB gzip), because the whole kit is bundled. Acceptable for the demo.

### Imports

- From `@/components/liquid-glass`: `GlassButton`, `GlassActionButton`, `GlassTabs`, `GlassSlideToConfirm`, `GlassCard`, `GlassSurfaceProvider`.
- From their own files: `GlassTabBar`, `GlassTabBarPanel` from `@/components/liquid-glass/glass-tab-bar`; `GlassDateReel` from `@/components/liquid-glass/glass-date-reel`; `GlassToaster`, `toast`, `createToaster` from `@/components/liquid-glass/glass-toast`.
- `createDateInputController` from `@ui-sdk/react/date-input` (verified import, builds).
- The kit's own files import only `react`, `react-dom`, and `@ui-sdk/*`. Icons in upstream demos use `@hugeicons/react`; this demo does not need that package. Use `@phosphor-icons/react` (already installed by Lyra) or small inline SVGs for `GlassTabBar` item icons.
- The kit injects its own CSS (`GLASS_CSS`, including `[data-glass-marquee]`). No global CSS from upstream is needed.

### Component APIs used (from `skills/liquid-glass/references/components.md` at the pinned commit)

**GlassActionButton** (index). `children` idle label; `onAction: () => unknown` (return the promise); `onActionError`; `pendingLabel`; `successLabel`; `errorLabel`; `resetAfter` ms (0 = stays merged); `resetKey` (change it to split the droplet off again; do not remount with `key`); `icon`; `sweep` (leave off); `material: 'clear' | 'tinted'` (default clear); `surface`; `size: 'sm' | 'md' | 'lg'` (32/40/48 px). Flow: idle arrow is a separate droplet → press melts it in → pending spinner → success check, stays merged → error splits the droplet off again. Upstream says: no more than one per screen.

**GlassTabs** (index). `options: { value, label, icon?, 'aria-label'? }[]`; `value`; `onValueChange`; `aria-label` (required); `size: 'sm' | 'md' | 'lg'` (segment 28/32/40 px); `surface`; `orientation`; `highlightClassName`. Radiogroup: arrow keys move the selection. Reduced motion: the pill jumps.

**GlassTabBar** (`glass-tab-bar`). `items: { value, label, icon, disabled? }[]` (icons drawn at 28 px, each tab asks for about 86 px); `value` / `defaultValue` / `onValueChange` (fires when the press is let go); `aria-label` (required); `surface`; `lens: 'frosted' | 'liquid'`; `tint`; `blur`; `live` (default false; set `true` over moving backdrops); `className` places the bar. Children: one `GlassTabBarPanel value=…` per item. Dragging the selection past an end stretches the bar and it springs back.

**GlassSlideToConfirm** (index). `children: string` instruction; `onConfirm` (return the promise); `onConfirmError`; `pendingLabel`; `successLabel`; `errorLabel`; `threshold` (0.9); `resetAfter` (0 = stays confirmed); `hint`; `shimmer`; `icon`; `size: 'sm' | 'md' | 'lg' | 'xl'`; `fillClassName`; `fill`; `mirror`; `disabled`; `className` (width). Released below the threshold it springs back. Keyboard: arrows move in tenths, End confirms, Home returns.

**GlassDateReel** (`glass-date-reel`). `mode: 'datetime' | 'date' | 'time'`; `value` / `defaultValue` / `onValueChange` (ISO strings; fires once a wheel comes to rest); `min` / `max`; `minuteStep: 1 | 5 | 10 | 15 | 30`; `hourCycle`; `locale`; `unavailable`; `intro` (default true: wheels turn in when first seen); `controller` (`createDateInputController()`); `name`. Name it with `aria-label` or a label id. The band across the wheels is a flat fill; the drum is DOM text with 3D transforms.

**GlassToaster** (`glass-toast`). Place `<GlassToaster />` once; call `toast()`, `toast.success/info/warning/error/loading`, `toast.promise`, `toast.update`, `toast.dismiss`. `createToaster()` makes a separate queue passed as `toaster`. Props: `side` (`top`/`bottom`), `align` (`start`/`center`/`end`), `gather`, `maxVisible` (3), `expanded`, `title`, `labels`, `offset`, `tint`, `blur`. Toast options: `description`, `duration` (5000), `action: { label, onAction }`.

**GlassCard** (index). `material: 'clear' | 'tinted'` (tinted uses the `bg-*` class); `surface: 'frosted' | 'clear' | 'liquid' | 'hybrid'` (default frosted; `clear` is sharp and bent at the rim); `tintAmount`; `tintColor`; `adaptive` (true); `live` (repaint the backdrop every frame when something moves behind it); `className` for size, padding, corners. Upstream guidance: glass is for controls and small cards, not for a whole page or a sidebar; clear glass needs something to bend, otherwise use tinted.

**GlassSurfaceProvider** (index). `surface: 'liquid' | 'frosted' | 'hybrid'` for everything inside. Not required.

### WebGL2 and headless capture (verified)

- The engine creates `canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })`. Without WebGL2 every component silently falls back to a flat CSS look (plain button with a divider, flat frosted panels). Nothing errors, so a capture can look "fine" while showing no refraction.
- Headless Google Chrome 157 on the planning box, default flags: WebGL2 **available** through SwiftShader (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero))), SwiftShader driver`). Screenshots show real refraction: lens rims on the cards, the droplet beside Deploy, the tab bar lens. 12 canvases, 8 elements marked `[data-glass-ready]`.
- With `--disable-webgl`: `webgl2: false`, `[data-glass-ready]` count 0, and the screenshot shows flat pale panels. Use `[data-glass-ready]` as the check that glass really drew.
- Flags that **removed** WebGL2 here (fallback look): `--disable-webgl`, `--disable-software-rasterizer` (alone or with `--disable-gpu`), `--disable-gpu --disable-software-rasterizer`, `--use-angle=gl`. Do not use them for capture.
- Flags that kept WebGL2: none extra (default), `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, `--use-gl=egl`.
- **Frame-rate gotcha:** with SwiftShader WebGL2 active, `requestAnimationFrame` ran at about 1.5 fps when idle (about 6–7 fps without `live`), and only advanced when the page was composited (for example by taking screenshots). `GlassDateReel` caps its time step at 0.05 s per frame, so with the default `intro` its wheels stayed at the intro start (showing "Jun 18 2018" while the value was Dec 25 2026), and later wheel turns crawled. With `intro={false}` the wheels start on the correct value and stay readable. Without WebGL2, rAF ran at about 60 fps.
- Console: only `GL Driver Message … GPU stall due to ReadPixels` warnings under SwiftShader. No errors.
- **Capture recipe:** launch headless Chrome with default GPU flags (no flag that disables WebGL2). Before capturing, evaluate: WebGL2 context exists, `document.querySelectorAll('[data-glass-ready]').length > 0`, and the Date Reel band text equals the spinbutton `aria-valuetext` values. Record video with Playwright `recordVideo` or CDP screencast; if motion looks frozen, check the frame timestamps and prefer CDP screencast at a fixed interval, and keep `intro={false}` on the reel. If the cloud VM has a hardware GPU, the frame-rate issue may not appear, but the checks still apply.

## MVP + outs

### MVP

- One page, **Tactile Control Deck**, usable at 1280 px and at 390 px without sideways page scroll.
- **Backdrop layer:** fixed, full-viewport, behind the deck, `aria-hidden`, pointer-events none, continuously animated (CSS animation or canvas `requestAnimationFrame`), paused under `prefers-reduced-motion`. Three choices:
  1. **Mesh:** large drifting radial gradients (as in the probe).
  2. **Scene:** a canvas scene with moving shapes, stripes or a slow photo-like pan, drawn locally (no network images).
  3. **Grid:** a dark grid with bright moving lines or dots, so lens edges are easy to see.
- **Header:** title "Tactile Control Deck"; a `GlassTabs` "Backdrop" (Mesh / Scene / Grid) that switches the backdrop; a `GlassTabs` "Material" (Clear / Tinted); badge "Real Liquid Glass UI v4 · MIT".
- **Material toggle:** Clear sets `material="clear"` on `GlassActionButton`, the deck's `GlassButton`s and the cards that can take it. Tinted sets `material="tinted"` plus a `bg-*` and `text-*` class (for example `bg-sky-500 text-white`). Cards over moving backdrops use `live`.
- **Deck panels** (plain layout grid; each panel is a `GlassCard live` holding its control, with a short verb label):
  - **Merge · GlassActionButton:** "Deploy" with `pendingLabel="Deploying"`, `successLabel="Deployed"`, `onAction` returning a promise of about 1.6 s. A plain "Start over" text button changes `resetKey`. A "Simulate failure" switch makes the next action reject, showing `errorLabel="Deploy failed, press to retry"`.
  - **Travel · GlassTabs:** a range or view switch (Day / Week / Month) whose lens travels; the selected value is shown as text.
  - **Drag · GlassSlideToConfirm:** "Slide to launch" with `pendingLabel="Launching"`, `successLabel="Launched"`, `resetAfter={3000}`, `onConfirm` returning a promise of about 1.2 s. Releasing early springs back.
  - **Spin · GlassDateReel:** `mode="datetime"`, `minuteStep={5}`, `intro={false}` (see the frame-rate gotcha), `aria-label="Launch at"`, with the chosen value written below once a wheel rests. Optional shortcut `GlassButton`s ("Tomorrow, 9:00") set the value through `createDateInputController()`.
  - **Arrive · GlassToaster:** one `<GlassToaster side="bottom" align="end" />`; `GlassButton`s "Notify", "Success", "Promise" (a `toast.promise` that resolves after about 1.5 s) create toasts, including one with an Undo action.
  - **Hold · GlassCard:** one or two small `live` cards over the moving backdrop (for example a status card), one with `surface="clear"` so the rim bend is visible.
- **Navigate · GlassTabBar:** floating at the bottom, `live`, items Deck / Schedule / Activity (icon + one word). Its panels scroll the matching deck area into view or highlight it; keep every flagship control visible on the Deck panel at 1280 px so one screenshot shows them all.
- **Status line:** small text showing the current backdrop, material, and whether WebGL2 glass drew (`[data-glass-ready]` present), so the video and screenshot prove refraction is real.
- **Footer:** "Glass components by Liquid Glass UI (Bilal Abdullah Gürşen), MIT. Backdrops are generated locally." Include the MIT notice text in `apps/liquid-glass-v4/THIRD_PARTY_NOTICES.md` or in the README.
- `README.md` in the app folder: what it shows, `bun install && bun run dev`, the install command used, component list, the `erasableSyntaxOnly` note, and the WebGL2 capture note.

### Outs

- No other kit components beyond small supporting `GlassButton`s (no dialogs, menus, selects, search, accordion, carousel, sweep).
- No `sweep` page turn on the action button.
- No custom shaders, no edits to `src/components/liquid-glass/`, no CSS blur imitation of the glass.
- No backend, API keys, network images, persistence, auth, or extra pages.
- No root monorepo file changes, no `tracking/` changes.

## Design

### Deck state (`src/lib/deck-state.ts`, pure TypeScript, no React)

```ts
export type BackdropId = "mesh" | "scene" | "grid"
export type MaterialId = "clear" | "tinted"
export interface DeckState { backdrop: BackdropId; material: MaterialId; section: "deck" | "schedule" | "activity"; deployRun: number; failNext: boolean }
export const BACKDROPS: { value: BackdropId; label: string }[]
export const MATERIALS: { value: MaterialId; label: string }[]
export function materialProps(material: MaterialId, tintClass?: string): { material: MaterialId; className?: string }
export function formatReelValue(iso: string | null, locale?: string): string
export function deployAction(opts: { fail: boolean; ms: number }): () => Promise<void>
```

- `materialProps("clear")` → `{ material: "clear" }`; `materialProps("tinted")` → `{ material: "tinted", className: tintClass ?? "bg-sky-500 text-white" }`.
- `deployAction` resolves after `ms`, or rejects when `fail` is true.
- `formatReelValue` returns "" for null and a readable local date-time otherwise.

### Screen layout (1280 × 800 target)

- Backdrop fills the viewport.
- Top bar: title left; Backdrop `GlassTabs` and Material `GlassTabs` right; badge beside the title.
- Middle: 3-column grid of `GlassCard live` panels: Deploy + range Tabs | Slide to confirm + Date Reel | status `GlassCard` + toast buttons. Verb labels in small caps above each control.
- Bottom center: `GlassTabBar`.
- Below or beside: status line and footer.
- At 390 px the grid becomes one column; the tab bar stays at the bottom.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md`, and `apps/liquid-glass-v4/PLAN.md`.
- [ ] Scaffold with `bun create vite /tmp/liquid-glass-v4 --template react-ts`, move into `apps/liquid-glass-v4/` (keep `PLAN.md`).
- [ ] Create `apps/liquid-glass-v4/bunfig.toml` with `[install] minimumReleaseAge = 259200` before any install; `bun install`.
- [ ] Add Tailwind 4, `@` alias, `paths` in `tsconfig.app.json`, and set `erasableSyntaxOnly: false` in `tsconfig.app.json`.
- [ ] `bun add -d shadcn`, `bunx shadcn init -t vite -b radix -p lyra -y`.
- [ ] `bunx shadcn add -y https://liquidglass.onemorethink.dev/r/liquid-glass.json`; confirm `@ui-sdk/core` and `@ui-sdk/react` are `0.1.0-beta.13`; do not edit installed files.
- [ ] `bun run build` passes with the kit installed before feature work.
- [ ] Build the three animated backdrops and the backdrop switch.
- [ ] Build `src/lib/deck-state.ts` and the material toggle.
- [ ] Add the panels: GlassActionButton, GlassTabs, GlassSlideToConfirm, GlassDateReel (`intro={false}`), GlassToaster, live GlassCards.
- [ ] Add the GlassTabBar and status line, footer credit.
- [ ] Write `bun test` tests for `deck-state.ts`.
- [ ] Write `apps/liquid-glass-v4/README.md`.
- [ ] `bun test` and `bun run build` pass; check `bun run preview` in a browser with WebGL2: refraction visible, `[data-glass-ready]` present, no console errors.
- [ ] Capture at least one screenshot (`.png`) and one video (`.webm`) with real WebGL2 glass, attach both to the PR, save copies under `apps/liquid-glass-v4/docs/media/`.
- [ ] Open exactly one PR against `main`. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/liquid-glass-v4 --template react-ts`, moved into `apps/liquid-glass-v4/`. The repo's established scaffold, and React 19 is required by the kit.
- **Runtime and install guard:** Bun only, with `bunfig.toml` `[install] minimumReleaseAge = 259200` created before any install, per `AGENTS.md`.
- **UI:** shadcn/ui Lyra (`radix-lyra`) on Tailwind 4 for plain chrome only (layout, labels). The glass controls are the bookmarked kit, which is itself a UI kit, so it replaces shadcn for the controls.
- **Bookmarked library:** Liquid Glass UI v4, installed as source from `https://liquidglass.onemorethink.dev/r/liquid-glass.json` with shadcn 4.24.1 (verified). Pulls `@ui-sdk/core@0.1.0-beta.13` and `@ui-sdk/react@0.1.0-beta.13`, both older than 3 days.
- **Backdrops:** CSS gradients and a small canvas scene written in the app. No image downloads.
- **Tests:** `bun test` on the pure deck-state helpers only.

## Testing surface

`bun test` in `apps/liquid-glass-v4/`:

- `BACKDROPS` lists mesh, scene, grid in order; `MATERIALS` lists clear, tinted.
- `materialProps("clear")` has no tint class; `materialProps("tinted")` returns `material: "tinted"` and the tint class (default and custom).
- `deployAction({ fail: false })` resolves; `deployAction({ fail: true })` rejects.
- `formatReelValue(null)` is ""; a fixed ISO value formats to a string containing the day and time.

Plus `bun run build` (`tsc -b && vite build`).

## Media for the PR

- **Screenshot (`.png`, 1280 px wide):** the deck on the Mesh or Grid backdrop, Clear material, Deploy idle with its droplet separated, the tab bar visible, refraction visible at glass edges. Confirm `[data-glass-ready]` is present before shooting.
- **Video (about 40–70 s, `.webm`):** switch backdrops with the Backdrop tabs (lens travels); toggle Tinted and back to Clear; press Deploy and watch the droplet merge through Deploying → Deployed, then Start over; change the range Tabs; drag Slide to launch part-way and release (spring back), then all the way (Launching → Launched); flick a Date Reel wheel; fire two or three toasts and open the pile; click and drag the tab bar selection, including past an end.
- Use real pointer and keyboard input. Save copies under `apps/liquid-glass-v4/docs/media/`. In the PR description, state the WebGL2 renderer string and that `[data-glass-ready]` was present.

## Risks and deferred items

### Risks

- Headless Chrome without WebGL2 silently shows flat fallbacks. Check `[data-glass-ready]` and the renderer string; avoid flags that disable WebGL2.
- SwiftShader can throttle `requestAnimationFrame`; Date Reel intro can appear stuck. Use `intro={false}` and check video frame timing.
- `erasableSyntaxOnly` breaks the build until turned off in `tsconfig.app.json`.
- `bunx shadcn@latest` is not found; use the dev dependency.
- Registry content can change after the pinned commit; note differences in the PR.
- Many `live` glass surfaces cost frames under software rendering; keep the number of `live` surfaces modest (cards and the tab bar).

### Deferred items

- Other kit components (menus, dialogs, selects, search, accordion, inputs, slider, switch, checkbox, carousel, sweep).
- `sweep` on the action button.
- Surface switching (`liquid` / `frosted` / `hybrid`) through `GlassSurfaceProvider`.
- Light theme, mobile-specific layout polish, and persisting the chosen backdrop.
