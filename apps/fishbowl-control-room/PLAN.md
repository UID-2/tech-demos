# PLAN: Fishbowl UI Aquarium Control Room (`apps/fishbowl-control-room/`)

- **Approved:** 2026-12-22 by Preston ("Approve the Fishbowl UI demo")
- **Source post:** [fishbowl-ui from @crtvTeknologist](https://x.com/crtvTeknologist/status/2135153341860610055) (Design bookmarks, added by the Dec 22 filler run)
- **Upstream:**
  - Repo: https://github.com/finktheartist/fishbowl-ui (by Justin Finkelman)
  - Live gallery: https://fishbowl-ui.vercel.app
  - Agent notes: https://github.com/finktheartist/fishbowl-ui/blob/main/llms.txt and `skills/fishbowl-ui/SKILL.md` ("Wire it in")
- **Checked while planning:** 2026-12-22. Repo `main` was at commit `291f92eb39772772f7fc56a7cd3cb651861ddbf9` (2026-12-21 18:07 ET). There is no `package.json`, no tags and no releases. All nine built control files were loaded together in headless Chrome on this box and their events were exercised (details below).

## Goal

For a single user, this demo shows **Fishbowl UI**: nine ordinary UI controls, each drawn as a glass tank with simulated water and live goldfish, each shipped as one dependency-free classic script that registers a custom element. The app is a one-page **Aquarium Control Room** desk that wires all nine real controls into one working tank: `<fishbowl-switch lights>` turns the page from day to night, `<fishbowl-stepper>` sets how many goldfish live in the tank (0 to 6), `<fishbowl-slider>` sets water clarity (algae scraped off the glass), `<fishbowl-search>` filters tank presets and care notes live, `<fishbowl-tabs>` switches between three scenes (Reef, Kelp, Lagoon), three `<fishbowl-checkbox>`es form a daily care checklist, `<fishbowl-button>` runs a feeding, `<fishbowl-progress>` fills as care tasks are done, and `<fishbowl-delete>` resets the whole desk on a full hold, with Undo. "It works" means: `bun install && bun run dev` runs the desk with no keys, no server and no network beyond the dev server; every control is the real upstream component (nothing redrawn or simulated by us); each control changes the desk state shown in a log panel; `bun test` and `bun run build` pass; and one PR shows a screenshot and a video of the desk being used.

## Verified Fishbowl UI facts

Checked on 2026-12-22 against the repo at `291f92e`: `LICENSE`, `README.md`, `SOUND-CREDITS.md`, `llms.txt`, `registry.json`, each control's `README.md` and `index.html`, `src/core/control.js`, `src/core/engine.js`, `src/controls/*.js`, and the built files. Runtime checks: a probe page loaded all nine built files as classic scripts in headless Google Chrome (Playwright) and drove them with real clicks, typing and pointer holds.

### Repo files

```
LICENSE  README.md  SOUND-CREDITS.md  llms.txt  registry.json  index.html  vercel.json  .gitignore  .vercelignore
switch/switch.js      stepper/stepper.js    slider/slider.js    search/search.js    tabs/tabs.js
checkbox/checkbox.js  button/button.js      progress/progress.js  delete/delete.js
  (each control folder also has README.md and index.html, its own demo page)
art/      calico.webp calico-front.webp orange.webp orange-front.webp sarasa.webp sarasa-front.webp
          gravel.webp marimo.webp plant.webp room.webp fish.json
sounds/   clunk dart done drip fizz flop gulp leap net off on plop shake sink tap tick (.mp3), drain pour scrape (.wav)
fonts/    gabarito.woff2 Gabarito-OFL.txt      (gallery only; controls use the page font)
gallery/  index.html items.js page.css page.js icon.svg poster.jpg
src/core/ control.js engine.js fish.js sound.js
src/controls/ button.js checkbox.js delete.js progress.js search.js slider.js stepper.js switch.js tabs.js
tools/    build.mjs docs.mjs shot.mjs spec.mjs test.mjs
skills/fishbowl-ui/  SKILL.md core.js look.mjs starter.html art/
making-of/  README.md prompts.md concept/*.webp
```

### License and credits

- **Code: MIT**, "Copyright (c) 2026 Justin Finkelman". The MIT notice must be kept with copies.
- **Embedded audio is excluded from MIT.** `SOUND-CREDITS.md`: "SFX by elevenlabs.io … Use the effects as part of the controls. Keep this credit with the experience and do not extract or redistribute the recordings as standalone audio." Every built file's header repeats this.
- Art: fish, plant, moss and gravel pictures were generated for the project; the reflected room is Poly Haven "Small Empty Room 1" (CC0). The gallery font Gabarito is SIL OFL and is not needed by the controls.
- So the vendored copy must include `LICENSE` and `SOUND-CREDITS.md`, and the app README and footer must credit "Fishbowl UI by Justin Finkelman (MIT)" and "SFX by elevenlabs.io".

### Install or vendoring

- **Not on npm.** `npm view` returns 404 for `fishbowl-ui`, `@finktheartist/fishbowl-ui` and `@fishbowl-ui/fishbowl`.
- The documented install is the shadcn CLI from the GitHub registry: `npx shadcn add finktheartist/fishbowl-ui/<name>`, which puts the file in `public/fishbowl-ui/`. `registry.json` lists nine `registry:file` items with target `~/public/fishbowl-ui/<name>.js`.
- The README also allows copying the file by hand.
- **Decision: vendor by hand.** Copy the nine built files from the pinned commit into `apps/fishbowl-control-room/public/fishbowl-ui/`, unchanged, with `LICENSE` and `SOUND-CREDITS.md` beside them, and record the commit and sha256 of each file in `public/fishbowl-ui/VENDOR.md`. This avoids a network fetch at build time and pins the exact version. Do not run the shadcn registry add (it needs network and is unpinned).

| File | Bytes | sha256 |
| --- | --- | --- |
| `switch/switch.js` | 455,134 | `9b8540c0f69cf5606dce3f9c7da2e41ca035c199b50bf90c35f6ef10823038bb` |
| `stepper/stepper.js` | 1,407,645 | `726b0233ff7a52e34b1978e9dc59417ac8f291f4b15245d69cc19e89303790eb` |
| `slider/slider.js` | 907,855 | `c77ed6405e62b1480480630dd76702560e8a20fa548528223808df929eb807c2` |
| `search/search.js` | 451,254 | `efd42319a9ac05b0ee635308899c179941571c0c47581ee175cf640d4f187489` |
| `tabs/tabs.js` | 768,412 | `bf9826506c40dd8f3cc538f5114addf70c9bf7245c23edb36e2f06c78f11b1ca` |
| `checkbox/checkbox.js` | 196,830 | `e1408fc9b2f4c307d012ab246d77161a79bf50024b1cdd13f2aea10a5b70a7b5` |
| `button/button.js` | 708,622 | `df201593bd4cc8d48e176f7cc720461ca33f5a91c9246edfbe5303c8f7a556b3` |
| `progress/progress.js` | 797,349 | `ecde0058d09b5ee4e603ea16fbf13626c3a3e88fa8fc2497ae0a9fadfd12a91c` |
| `delete/delete.js` | 894,730 | `f24c0b2d804c137d0d8c488c7d8d47cc9a7ec034ada742190931155d1a584ba4` |

Total about 6.6 MB of vendored scripts. The largest file is 1.4 MB, under the roughly 2 MB per-file guideline used by earlier demos. They are committed as-is because upstream says not to split or rewrite them (pictures and sounds are inlined as data).

### Loading rules (from upstream)

- Each file is a **classic script**, not a module: load with `<script src="/fishbowl-ui/switch.js"></script>`, never `type="module"`, and never `import` it. Files in Vite's `public/` are served as-is at the root in dev and copied to `dist/` on build, so plain script tags in `index.html` work for both.
- Each file carries the shared core. The first one loaded sets `window.Fishbowl`; the others join it, so the page has one WebGL 2 context, one clock and one sound switch.
- `Fishbowl.define(name, class)` registers `'fishbowl-' + name` and skips registration if the tag already exists, so loading twice is safe.
- Size: a control fills its width up to its own limit (120 to 378 px). The shadow reaches about 60 px outside the element, so no `overflow: hidden` on parents; in grid or flex cells add `min-width: 0`.
- Look: no cards or frames behind a control. The glass reads the background colour behind it and tints itself; on a dark page it starts at night. Words use the page font.
- Night: `Fishbowl.night = 1` turns lights off for every tank, `0` turns them on. The library puts class `fishbowl-night` and CSS variable `--fishbowl-night` (0 to 1, eased) on `<html>`, and fires `fishbowl-night` on `window` with `detail` 0 or 1. `<fishbowl-switch lights>` does this itself.
- Sound plays only after a tap or key press. `Fishbowl.muted = true` silences all controls.
- Forms: the base `Control` is form-associated (`static formAssociated = true`, `attachInternals()`); switch, stepper, slider, search, tabs and checkbox call `setFormValue`, so with a `name` they submit and reset with a form.
- Events are dispatched by the base `fire(type, detail)` as `new CustomEvent(type, { bubbles: true, composed: true, detail })`, so they bubble out of the shadow root and can be caught on the host element. Each control also fires `ready` when its glass has first drawn.
- Without WebGL 2 every control still works, drawn as a plain tinted shape. First start takes a few seconds while the glass compiles. `prefers-reduced-motion` holds water and fish still except briefly on use.
- Upstream tested only in headless Chromium; not Safari, Firefox, real phones or screen readers.

### The nine components (exact)

All were confirmed registered in the probe (`customElements.get('fishbowl-<name>')` true for all nine), and the listed events were observed unless marked otherwise.

| Control | File | Tag | Attributes (default) | Properties | Events (`detail`) | Keys | Max width |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Switch | `switch.js` | `<fishbowl-switch>` | `checked` (off), `lights` (off), `name`, `value` (`on`), `label` (Switch), `disabled` | `checked` boolean, `value` | `input`, `change` (`{ checked }`) | Space, Enter; `role="switch"` | 148 px |
| Stepper | `stepper.js` | `<fishbowl-stepper>` | `value` (`min`), `min`/`max` (0, 6; never outside 0 to 6), `unit` (fish), `unit-one` (same as unit), `name`, `label` (How many fish), `disabled` | `value` number, `min`, `max` | `input`, `change` (`{ value }`) | Tab to minus/plus, Space or Enter | 300 px |
| Slider | `slider.js` | `<fishbowl-slider>` | `value` (halfway), `min`/`max`/`step` (0, 100, 1), `name`, `label` (Slider), `disabled` | `value` number | `input` while moving, `change` on release (`{ value }`) | Real `<input type=range>`: arrows, Page Up/Down, Home, End | 344 px |
| Search | `search.js` | `<fishbowl-search>` | `value` (empty), `placeholder` (Search), `name`, `label` (Search), `disabled` | `value` string | `input`, `change`, `search` on Enter (`{ value }`) | Real `<input type=search>`; Enter does not submit a form | 360 px |
| Tabs | `tabs.js` | `<fishbowl-tabs>` | `tabs` (One,Two,Three; two or three comma-separated names), `value` (0), `name`, `label` (Tabs), `disabled` | `value` index from 0, `label` string, `tabs` | `input`, `change` (`{ value, label }`) | Left/Right, Home, End; `tablist`/`tab` | 378 px |
| Checkbox | `checkbox.js` | `<fishbowl-checkbox>` | `checked` (off), `name`, `value` (`on`), `label` (Checkbox), `disabled`; **label text goes inside the element** | `checked` boolean, `value` | `input`, `change` (`{ checked }`) | Space; real `<input type=checkbox>` | 360 px |
| Button | `button.js` | `<fishbowl-button>` | `busy` (off), `busy-label` (Eating), `done-label` (Fed), `label` (its text), `disabled`; **button text goes inside the element** | `busy` boolean | `click`; `done` when it stops being busy (documented; not captured in the probe) | Space, Enter; `aria-busy` while eating | 248 px |
| Progress | `progress.js` | `<fishbowl-progress>` | `value` (0), `max` (100), `label` (Progress) | `value`, `max` | `complete` once the water reaches the top (documented; not captured in the probe) | none; `role="progressbar"` | 120 px |
| Delete | `delete.js` | `<fishbowl-delete>` | `label` (Hold to delete), `label-hold` (Keep holding), `label-look` (It can see you), `label-last` (Last chance), `label-done` (Deleted. The fish is fine.), `label-undo` (Undo), `disabled` | `gone` boolean, `undo(quiet?)` method | `confirm` after a full 2.6 s hold; `undo` from the Undo link | Hold Space or Enter | 248 px |

Probe observations:
- Clicking `<fishbowl-switch lights checked>` fired `input` and `change` with `{ checked: false }`, set `window.Fishbowl.night` to 1, fired `fishbowl-night` on `window`, and added class `fishbowl-night` to `<html>`.
- Stepper buttons in the shadow root are labelled "Take one out" and "Add one". Clicking "Add one" moved `value` from 3 to 4 and fired `input`/`change` with `{ value: 4 }`.
- Slider `input`/`change` carried `{ value: 80 }`. Search `input` carried the typed text; `search` fired on Enter.
- Tabs with `tabs="Reef,Kelp,Lagoon"` rendered 3 `role=tab` elements; picking the third fired `{ value: 2, label: "Lagoon" }`.
- Clicking the checkbox (or its text) fired `input`/`change` with `{ checked: true }`. Clicking the button set `busy = true` on its own for a few seconds while the fish eat.
- Delete: on its own demo page, a real pointer hold confirmed after about 3 s (`gone = true`, `confirm` fired, Undo link shown), and clicking Undo fired `undo` and restored the fish.
- `window.Fishbowl` keys: `Control, Tank, Fish, net, pill, trough, bowl, scene, tanks, sound, clamp, lerp, rnd, frame, add, define, muted, night`.

### Rendering speed on software graphics (capture risk, measured)

The engine caps each frame's time step at 34 ms (`src/core/engine.js`: `Math.min(0.034, …)`). On a slow software renderer, animation and the delete hold therefore run in slow motion relative to wall-clock time.

| Page | SwiftShader (Chrome headless default here) | llvmpipe (`--use-gl=angle --use-angle=gl`) |
| --- | --- | --- |
| Delete alone | about 3 to 4 fps | about 26 to 35 fps; full hold confirmed in about 3 s |
| All nine on one page | about 0.5 fps | about 3 to 4 fps on the probe page; hold reached only 39% after 10 s |

Consequences for the build: prefer the llvmpipe flags for headless capture; keep the desk compact and avoid oversized canvases; in capture, hold delete until `confirm` actually fires (poll `el.gone`), not for a fixed 3 s; and if the cloud VM is still slow, keep all nine controls visible and report the measured frame rate in the PR. Never fake the interaction.

### React and TypeScript mounting

- React 19 (current `react-ts` scaffold) renders custom elements and supports refs on them. Do not rely on React's `onChange`/`onInput` for these elements' custom events.
- Put a small wrapper per control in `src/fishbowl/`: render the element with a ref, and in `useEffect` attach `addEventListener` for its events on the host and remove them on cleanup (needed under StrictMode double effects). Read values from `event.detail` or from the element's property.
- Attributes for the starting state only (`checked`, `value`, `tabs`, `lights`, labels). Later changes from app state (presets, reset, undo) go through the element **property** via the ref (`el.value = …`, `el.checked = …`), because upstream says setting a property animates without firing an event.
- Declare the tags for TSX in `src/fishbowl/fishbowl.d.ts`:

```ts
import type * as React from "react";

type FishbowlBase = React.HTMLAttributes<HTMLElement> & {
  name?: string;
  label?: string;
  disabled?: boolean | "";
  ref?: React.Ref<FishbowlElement>;
};

export interface FishbowlElement extends HTMLElement {
  value?: number | string;
  checked?: boolean;
  busy?: boolean;
  max?: number;
  gone?: boolean;
  undo?(quiet?: boolean): void;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "fishbowl-switch": FishbowlBase & { checked?: boolean | ""; lights?: boolean | ""; value?: string };
      "fishbowl-stepper": FishbowlBase & { value?: number | string; min?: number | string; max?: number | string; unit?: string; "unit-one"?: string };
      "fishbowl-slider": FishbowlBase & { value?: number | string; min?: number | string; max?: number | string; step?: number | string };
      "fishbowl-search": FishbowlBase & { value?: string; placeholder?: string };
      "fishbowl-tabs": FishbowlBase & { tabs?: string; value?: number | string };
      "fishbowl-checkbox": FishbowlBase & { checked?: boolean | ""; value?: string };
      "fishbowl-button": FishbowlBase & { busy?: boolean | ""; "busy-label"?: string; "done-label"?: string };
      "fishbowl-progress": FishbowlBase & { value?: number | string; max?: number | string };
      "fishbowl-delete": FishbowlBase & { "label-hold"?: string; "label-look"?: string; "label-last"?: string; "label-done"?: string; "label-undo"?: string };
    }
  }
}

declare global {
  interface Window {
    Fishbowl?: { night: number; muted: boolean; [k: string]: unknown };
  }
}
```

  (If the scaffold ships React 18 types, use the global `JSX` namespace instead of `declare module "react"`.)
- Tabs live in a shadow root, so `aria-controls` cannot point at app panels. Give each scene panel `role="tabpanel"` and its own `aria-label`.
- Load the nine scripts with plain tags in `index.html`, before the app module:

```html
<script src="/fishbowl-ui/switch.js"></script>
<script src="/fishbowl-ui/stepper.js"></script>
<script src="/fishbowl-ui/slider.js"></script>
<script src="/fishbowl-ui/search.js"></script>
<script src="/fishbowl-ui/tabs.js"></script>
<script src="/fishbowl-ui/checkbox.js"></script>
<script src="/fishbowl-ui/button.js"></script>
<script src="/fishbowl-ui/progress.js"></script>
<script src="/fishbowl-ui/delete.js"></script>
```

- **No mock mode.** All nine real components run in the browser with no keys, no server and no network. Everything on screen is the real library.

## MVP + outs

### MVP

- One page, "Aquarium Control Room", laid out as a desk with generous spacing (about 60 px around each control, no clipping, `min-width: 0` in grid cells), working at 1280 px and 390 px without sideways scroll.
- **Lights:** `<fishbowl-switch lights checked label="Tank lights">`. Off turns every tank and the page to night; the page follows `html.fishbowl-night` / `--fishbowl-night` for its own background and text colours. A small shadcn label beside it reads "Day" or "Night".
- **Population:** `<fishbowl-stepper value="3" min="0" max="6" unit="fish">`. The desk status shows "N goldfish".
- **Clarity:** `<fishbowl-slider value="35" label="Water clarity">`. The desk shows the number itself ("Clarity 35%") because the slider draws none, and tints a small water swatch from murky to clear.
- **Scenes:** `<fishbowl-tabs tabs="Reef,Kelp,Lagoon" label="Scene">` switches a scene panel (name, short description, accent tint on the page background that the glass then picks up).
- **Presets and notes:** `<fishbowl-search placeholder="Search presets and notes">` filters a local list of about 8 presets and care notes as you type (`input`), and Enter (`search`) logs the query. Picking a preset applies its scene, population, clarity and lights through element properties.
- **Care checklist:** three `<fishbowl-checkbox>`es ("Feed the fish", "Change a third of the water", "Check the filter"), each with its text inside.
- **Feeding:** `<fishbowl-button busy-label="Feeding" done-label="Fed">Feed</fishbowl-button>`. On click, set `busy = true` for about 3 s, then `false`; on `done`, tick "Feed the fish" and log it.
- **Care progress:** `<fishbowl-progress max="3" label="Daily care">` with `value` = number of ticked checklist items, and the number shown beside it ("2 of 3"). Log when `complete` fires.
- **Reset:** `<fishbowl-delete label="Hold to reset tank" label-done="Tank reset">`. On `confirm`, snapshot the desk state and restore defaults. On `undo`, restore the snapshot. Leave about 60 px under it for the Undo link.
- **Event log** panel (shadcn) listing the last ~12 events with control name, event and value, so the video shows the real events firing.
- **Sound toggle** (shadcn button) that sets `Fishbowl.muted`.
- Footer credit: "Fishbowl UI by Justin Finkelman, MIT. SFX by elevenlabs.io."
- State lives in memory only.

### Outs

- No backend, no API keys, no accounts, no persistence (no localStorage needed).
- No redrawing, restyling or editing of the Fishbowl files, and no new fishbowl-style controls from the upstream skill.
- No mobile-specific layout beyond not scrolling sideways at 390 px.
- No form submission demo (the controls are form-associated, but the desk does not need a form).

## Architecture

```
index.html ── plain <script> tags ──▶ /fishbowl-ui/{switch,stepper,slider,search,tabs,checkbox,button,progress,delete}.js
                                          │ registers fishbowl-* and window.Fishbowl
React app (Vite, shadcn Lyra for chrome only)
 ├─ src/fishbowl/loadFishbowl.ts     waits for customElements.whenDefined for all nine
 ├─ src/fishbowl/useFishbowlEvent.ts ref + addEventListener helper (cleanup-safe)
 ├─ src/fishbowl/*Control.tsx        one thin wrapper per control
 ├─ src/fishbowl/fishbowl.d.ts       TSX declarations
 ├─ src/state/desk.ts                pure reducer: lights, population, clarity, scene, query, checklist, feeding, reset/undo snapshot, log
 ├─ src/state/presets.ts             preset + note data and filter function
 └─ src/App.tsx                      desk layout, status readouts, event log, sound toggle, credits
```

- Desk state is the single source of truth for readouts. User actions on a control update state from its events. App-driven changes (preset applied, reset, undo, feed ticking the checklist) write properties on the elements through refs.
- Day/night page styling: CSS on `html` using `--fishbowl-night`, for example `background: color-mix(in srgb, <night colour> calc(var(--fishbowl-night, 0) * 100%), <day colour>)`, so the page fades with the tanks.
- Scene accent: each scene sets a slightly different page background in day mode.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/fishbowl-control-room --template react-ts`, then move the files into `apps/fishbowl-control-room/`, keeping this `PLAN.md`.
- [ ] Create `apps/fishbowl-control-room/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`, then add Tailwind and shadcn/ui with `style: radix-lyra` (see `apps/gemini-transcribe-studio/components.json`).
- [ ] Vendor Fishbowl UI: fetch `finktheartist/fishbowl-ui` at `291f92eb39772772f7fc56a7cd3cb651861ddbf9` (for example `git clone` into `/tmp` and `git checkout` that commit), copy the nine built `<name>/<name>.js` files unchanged into `public/fishbowl-ui/`, plus `LICENSE` and `SOUND-CREDITS.md`. Write `public/fishbowl-ui/VENDOR.md` with the source URL, commit and sha256 of each file, and check the hashes against the table above. Add the nine plain script tags to `index.html`.
- [ ] Add `src/fishbowl/fishbowl.d.ts`, `loadFishbowl.ts`, `useFishbowlEvent.ts` and the nine wrappers.
- [ ] Add pure desk state (`src/state/desk.ts`) and presets/notes plus filtering (`src/state/presets.ts`).
- [ ] Build the desk UI: lights switch, stepper, slider with clarity readout, tabs with scene panels, search with filtered list and preset apply, three care checkboxes, feed button, care progress bowl with count, hold-to-delete reset with undo, event log, sound toggle, credits footer. Day/night page colours follow `--fishbowl-night`.
- [ ] Write the README: run instructions, what each control does on the desk, vendoring and pinned commit, license and sound credit, and the software-rendering note.
- [ ] Write minimal `bun test` tests for critical logic (see Test plan), including a vendored-file hash check.
- [ ] Run `bun test` and `bun run build`; both must pass. Check `dist/fishbowl-ui/` contains all nine files.
- [ ] Capture at least one screenshot and one `.webm` video of the running app with Playwright, using real pointer and keyboard input.
- [ ] Open exactly one PR against `main` with the media attached. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/fishbowl-control-room --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `bun test`). No server is needed; `bun run dev` is Vite.
- **Install guard:** `bunfig.toml` with `[install] minimumReleaseAge = 259200`, created before any install, per `AGENTS.md`.
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos, used only for page chrome (labels, badges, event log, sound toggle, preset list). Fishbowl controls sit on the plain page background with no card behind them, as upstream asks.
- **Bookmarked tech:** Fishbowl UI, vendored as nine unchanged single-file classic scripts from commit `291f92e`, because it is not on npm and upstream supports copying the files.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/fishbowl-control-room/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  public/fishbowl-ui/{switch,stepper,slider,search,tabs,checkbox,button,progress,delete}.js
  public/fishbowl-ui/{LICENSE,SOUND-CREDITS.md,VENDOR.md}
  scripts/capture.ts
  src/fishbowl/{fishbowl.d.ts, loadFishbowl.ts, useFishbowlEvent.ts, *Control.tsx}
  src/state/{desk.ts, presets.ts}
  src/{App.tsx, index.css, components/...}
  tests/{desk.test.ts, presets.test.ts, vendor.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Desk reducer: each control event updates the right field; checklist count drives progress 0 to 3; feed `done` ticks "Feed the fish"; reset snapshots and restores defaults; undo restores the snapshot; applying a preset sets scene, population, clarity and lights.
- Preset/note filter: case-insensitive match on name and text, empty query returns all, no match returns an empty list.
- Log: keeps only the last ~12 entries, newest first.
- Vendor check: all nine files exist in `public/fishbowl-ui/` and their sha256 matches `VENDOR.md`; `LICENSE` and `SOUND-CREDITS.md` are present.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/fishbowl-control-room/` with no keys.
- All nine real Fishbowl controls render as glass tanks (WebGL 2) and respond to pointer and keyboard.
- Switch off turns the page and tanks to night; stepper changes the fish count readout; slider changes clarity readout; tabs switch scenes; search filters presets and notes live; checkboxes update care progress; Feed runs busy then done; full hold on delete resets the desk and Undo restores it.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video.
- Vendored files unchanged, license and sound credit included; no changes outside `apps/fishbowl-control-room/`.

## Demo capture

- **Screenshot:** the full desk in day mode with the Reef scene, 3 or more fish, some clarity, one or two care items ticked, and the event log showing recent events.
- **Video (about 40 to 75 s, `.webm`):** toggle the lights switch to night and back to day; drag the slider to scrape algae and change clarity; press the stepper plus and minus to drop in and net out fish; switch scenes with the leaping tabs; type in search to filter presets and pick one; tick care checkboxes and watch the progress bowl fill; press Feed; hold delete until it confirms and the desk resets, then press Undo.
- Use real mouse and keyboard input. Hold delete until `confirm` fires. Prefer `--use-gl=angle --use-angle=gl` (llvmpipe) over SwiftShader for headless Chrome, and note the measured frame rate in the PR if animation looks slowed down.

## Risks and deferred items

### Risks

- **Slow software rendering** makes animations and the delete hold run in slow motion (see measurements above). Hold until confirmed; report frame rate.
- Loading the scripts as ES modules or importing them would break them; they must be classic script tags.
- A parent with `overflow: hidden` clips shadows and the delete Undo link.
- React re-renders must not reset element attributes after the user interacts; drive later changes through properties.
- `done` (button) and `complete` (progress) are documented but were not captured in the planning probe; verify them in the browser during the build.
- Upstream is only tested in Chromium.

### Deferred items

- Form submit/reset demo using the form-associated controls.
- Saving desk presets or state across reloads.
- Building a new fishbowl-style control with the upstream skill.
- Mobile layout tuning and Safari/Firefox checks.
