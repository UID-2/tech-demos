# PLAN: Mentha agent-UI playground (`apps/mentha-agent-ui/`)

- **Approved:** 2026-12-10 by Preston
- **Source post:** [pqoqubbw on Mintlify's mentha design system](https://x.com/pqoqubbw/status/2130697851332370751)
- **Upstream docs:** https://www.mintlify.design (every page is also Markdown at `<page URL>.md`; index at https://www.mintlify.design/llms.txt; agent pages at https://www.mintlify.design/agents/index.md)
- **Docs version inspected while planning:** "Documents @mintlify/mentha 0.1.184", skill revision 1 (2026-12-10)
- **Status: blocked on package access.** `@mintlify/mentha` is **not installable from the public npm registry** (see [Verified facts](#verified-facts-about-mentha)). Do not start scaffolding until the access question in [Build gate](#build-gate-package-access) is answered by Preston.

## Goal

For a single user, this demo shows two things Mentha claims to do for agent-built UI. First, you can **brand it in one color**: a brand color goes into `createTheme`, `themeToCss` turns it into CSS, and a small dashboard built only from Mentha components (table, dialog, buttons, form) re-themes live, in both light and dark mode. Second, the **agent guardrail**: a panel shows the Oxlint result of the `mentha/no-restyle` rule for a restyled component next to a clean one, so you can see the lint catch a restyle. "It works" means the real `@mintlify/mentha` package drives both panels, `bun test` and `bun run build` pass, and one PR shows a screenshot and a video of it running. If the package cannot be installed, the demo is not built with a look-alike. See the build gate.

## Verified facts about Mentha

Checked on 2026-12-10 against the site's Markdown pages, the public npm registry, and GitHub.

| Topic | Finding | Source |
| --- | --- | --- |
| **Install / availability** | **Private.** The Install page says: "The package is private to Mintlify for now. Your npm token needs access to the `@mintlify` org." The agent setup page says: "restricted npm package: needs an npm token for the `@mintlify` org". Install commands listed: `pnpm add @mintlify/mentha`, `npm install @mintlify/mentha`, `yarn add @mintlify/mentha`, `bun add @mintlify/mentha`. | https://www.mintlify.design/get-started/install.md, https://www.mintlify.design/agents/setup.md |
| Public registry | `https://registry.npmjs.org/@mintlify/mentha` returns **404 Not Found** (checked with curl and `npm view`). npm.pkg.github.com and registry.yarnpkg.com also return 404. | registry checks, 2026-12-10 |
| Public GitHub repo | **None found** for Mentha. `github.com/mintlify/components` is an older, separate package (`@mintlify/components`, MIT) and is not Mentha. The skill refers to an internal "design-system repo" (`packages/components`). | GitHub search, skill frontmatter |
| License | **Not stated** on the site or in the public skill. Unknown. | — |
| Package name and module format | `@mintlify/mentha`. ESM only. TypeScript needs `moduleResolution: "bundler"` or `"node16"` to resolve subpaths. Every release is a patch, including prop renames, so pin the exact version. | setup.md |
| Peer / runtime deps | Peers: `react` and `react-dom` ^19. Depends on `@base-ui/react` ^1.9. The data **Table** needs `@base-ui-private/mosaic ^0.4.0` from the private MUI registry (`https://npm.mui.com/`). The **docs table** (`@mintlify/mentha/docs-table`) needs no extra peer. | setup.md, table page |
| Imports | One subpath per component, for example `import { Button } from "@mintlify/mentha/button"`, `import { Dialog } from "@mintlify/mentha/dialog"`, `import { ColorPicker } from "@mintlify/mentha/color-picker"`, `import { Input } from "@mintlify/mentha/input"`, `import { SegmentedControl } from "@mintlify/mentha/segmented-control"`. Do not import from the root. | install.md, skill |
| CSS | The JavaScript imports no CSS. For a Tailwind v4 app (Tailwind v4.1+): `@import "tailwindcss";` then `@import "@mintlify/mentha/tailwind.css";`. Use `tailwind.additive.css` if the app keeps Tailwind's default scales. Never import `styles.css` into a Tailwind app (utilities are emitted twice). No entry ships Preflight. No `postcss-import`, no `prefix()`. | install.md, setup.md |
| Fonts | Mentha ships no fonts. `theme.css` expects `--font-inter` and `--font-paper-mono` and falls back to `system-ui` / `ui-monospace` without them. | install.md, setup.md |
| `cn` | Use `export { cn } from "@mintlify/mentha/cn";`. A plain clsx + tailwind-merge `cn` drops token classes such as `text-14-regular`. | install.md |
| Theming API | `import { createTheme, themeToCss } from "@mintlify/mentha/theming";` then `const css = themeToCss(createTheme({ brand: { light: "#3e63dd" } }));`, applied by putting `data-mentha-theme` on `<html>`. "The brand fill keeps your exact color. Text tokens move until they reach 4.5:1 on the surfaces they sit on, and icon tokens and the focus ring until they reach 3:1." A `dark` key next to `light` is suggested by the shape but **not documented**. | https://www.mintlify.design/foundations/color.md |
| Dark mode | Class-based: `class="dark"` on `<html>` **or any ancestor**. No `prefers-color-scheme` fallback. Also set `color-scheme`. | install.md, setup.md |
| Lint preset | Oxlint plugin at `@mintlify/mentha/oxlint`. TypeScript config: `import { preset } from "@mintlify/mentha/oxlint"; import { defineConfig } from "oxlint"; export default defineConfig({ extends: [preset] });` (`oxlint.config.ts`, Node 22.18+). JSON config: `.oxlintrc.json` with `{ "extends": ["./node_modules/@mintlify/mentha/dist/oxlint.preset.json"] }`. Ten rules: `mentha/avatar-parts`, `icon-button-needs-label`, `no-list-child-spacing`, `no-loading-and-disabled`, `no-onclick-navigation`, `no-redundant-props`, `no-restyle`, `no-scroll-area-in-list`, `table-cell-align`, `tooltip-no-interactive-content`. It "runs at development time only and adds no runtime dependencies". | https://www.mintlify.design/get-started/for-agents.md, setup.md, agents/review.md |
| `mentha/no-restyle` | "A per-part className contract for every component, with an error message that names what the part accepts." On a component, `className` takes width, margins, and position. Padding, color, or radius classes fail. It does not see classes on your own `<div>`, `<span>`, `<svg>`, or router links. Options can widen a contract, for example `"mentha/no-restyle": ["warn", { "contracts": { "Button": { "allow": ["placement"] } } }]`. | for-agents.md, setup.md, skill |
| Agent skill | Installed from the site, not the package: `npx skills add mintlify.design -a cursor` (also `-a claude-code`, `-a codex`). Archive at https://www.mintlify.design/.well-known/agent-skills/mentha.tar.gz. It is documentation only. | for-agents.md |
| Components | 59 components on the site (Accordion through Video). The dashboard needs Button, Dialog, Input, docs table, Card, Badge, Color picker, Segmented control. | llms.txt |

## Build gate: package access

The first build step is this check, and nothing is scaffolded before it passes:

1. Run `npm view @mintlify/mentha version` (or `bun pm view @mintlify/mentha version`). As of planning it returns 404.
2. If it is still not on public npm, **stop and report back**. Do not:
   - add an npm token, `.npmrc` auth, or any credential to the repo or the environment to reach Mintlify's private package;
   - vendor, copy, or reconstruct Mentha components or CSS from the docs site, the skill archive, or screenshots;
   - build a look-alike "Mentha-style" UI and present it as Mentha.
3. Preston then picks one of these:
   - **Wait** until Mintlify publishes `@mintlify/mentha` publicly, then build exactly as planned below.
   - **Provide sanctioned access** (a Mintlify-issued npm token for the `@mintlify` org, stored outside the repo), then build as planned.
   - **Rescope** to a docs-only explainer that shows Mentha's published docs and examples without installing the package. That is a different demo and needs its own approval and plan change.

The rest of this plan assumes the package is installable.

## MVP + outs

### MVP

- **One page, two panels.**
- **Panel 1: "Brand it in one color".**
  - A brand color control using Mentha's `ColorPicker` (`@mintlify/mentha/color-picker`, output is uppercase `#RRGGBB`), plus a few preset swatches.
  - The dashboard is built only from Mentha components: a **docs table** of sample rows (`@mintlify/mentha/docs-table`, which avoids the private Mosaic peer), a **Dialog** (for example "Invite member" with a form), **Buttons** in a few documented variants, and a small **form** (`Input` fields plus one submit button). Card and Badge are optional.
  - The dashboard is shown **twice side by side, light and dark**. Each copy sits in its own wrapper, and the dark one has `class="dark"` (documented: dark works on any ancestor). The generated theme CSS is injected once, and `data-mentha-theme` goes on `<html>`.
  - Changing the color re-runs `createTheme({ brand: { light } })` and `themeToCss(...)` in the browser and replaces the injected `<style>` text, so both copies update live. There is a toggle to show or hide the generated CSS.
- **Panel 2: "Agent guardrail" (`mentha/no-restyle`).**
  - Two fixture files, each a small component:
    - `restyled.tsx`: a Mentha `Button` with a paint class the part does not accept (for example a background color, padding, or radius class).
    - `clean.tsx`: the same button using a documented `variant` and only placement classes (for example `w-full`).
  - A script runs real Oxlint with the Mentha preset on both fixtures and writes the diagnostics to a generated JSON file that is committed.
  - The panel shows both source files side by side with their Oxlint output: the rule id `mentha/no-restyle`, the message (which names what the part accepts), and line and column. The clean file shows "no problems".
  - `bun test` re-runs the same lint and checks that the committed JSON is still current, so the panel cannot drift from what the linter really says.
- **Minimal tests** (Bun test) for the critical logic only: theme CSS generation and the lint result check.

### Outs

- Any recreation, vendor copy, or look-alike of Mentha if the package is private.
- The data `Table` from `@mintlify/mentha/table` (needs the private Mosaic peer from the MUI registry). Use the docs table.
- Running Oxlint inside the browser. Lint results are precomputed by a script.
- Installing the Mentha agent skill into the repo, or editing the root `AGENTS.md`.
- Shipping Inter or Paper Mono font files (licensing and size). Use the documented system fallbacks.
- RTL, print, strict-CSP nonce wiring, and reduced-motion demos.
- Extra pages, auth, persistence (the chosen color is not saved), multi-user features, deployment.

## Task list

- [ ] **Gate:** check that `@mintlify/mentha` installs from public npm (see [Build gate](#build-gate-package-access)). If it does not, stop and report. Do not continue.
- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md`, and this plan. Optionally install the Mentha skill for reading only (`npx skills add mintlify.design -a cursor`), or read https://www.mintlify.design/agents/setup.md with `curl -fsSL`.
- [ ] Scaffold: `bun create vite /tmp/mentha-agent-ui --template react-ts`. Then move the generated files into `apps/mentha-agent-ui/`, keeping the existing `PLAN.md`, and delete the scratch directory. (Scaffolding straight into `apps/mentha-agent-ui/` fails because the directory already holds `PLAN.md`; create-vite cancels on a non-empty directory.)
- [ ] Before any install, create `apps/mentha-agent-ui/bunfig.toml`:
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- [ ] `bun install`, then check that `bun run dev` serves the scaffold. Confirm React and React DOM are ^19 (Mentha's peers).
- [ ] Add Mentha, pinned exactly: `bun add --exact @mintlify/mentha@<version>`. Record the installed version in the README and PR. Add Tailwind v4.1+ and its Vite plugin as the setup page describes (`@tailwindcss/vite`).
- [ ] Global CSS (`src/index.css`): `@import "tailwindcss";` then `@import "@mintlify/mentha/tailwind.css";`. Do not add `postcss-import`, `prefix()`, or `styles.css`.
- [ ] Root layout (`src/App.tsx`): add the documented pre-paint scripts and providers that apply to a client-only Vite app (`HairlineScript`, `KbdPlatformScript`, `TooltipProvider`). Put `data-mentha-theme` on `<html>`.
- [ ] Verify the installed API before writing feature code: open `node_modules/@mintlify/mentha/package.json` `exports` and the `.d.ts` for `@mintlify/mentha/theming` and `@mintlify/mentha/oxlint`. Confirm `createTheme` / `themeToCss` signatures, whether `createTheme` accepts `brand.dark`, and the preset export. If the installed types disagree with this plan, the types win. Note the difference in the PR.
- [ ] Write `src/theme/brand-theme.ts`: `buildBrandCss(hex: string): string` wraps `themeToCss(createTheme({ brand: { light: hex } }))`. Validate the hex input and fall back to the default brand on invalid input.
- [ ] Write `src/theme/use-brand-theme.ts`: inject or update one `<style id="mentha-brand-theme">` in `<head>` and set `data-mentha-theme` on `<html>`.
- [ ] Build the dashboard (`src/components/Dashboard.tsx`) with Mentha Button, Dialog (with an Input form), docs table, and optionally Card and Badge. Use Mentha props (`variant`, `size`) for looks. Put only placement classes on components.
- [ ] Build the side-by-side preview (`src/components/ThemePreview.tsx`): two wrappers, the second with `class="dark"` and `style={{ colorScheme: "dark" }}`, each rendering `<Dashboard />`.
- [ ] Build the brand color control (`src/components/BrandColorControl.tsx`) with Mentha `ColorPicker` and preset swatches.
- [ ] Write the lint fixtures `lint-fixtures/restyled.tsx` and `lint-fixtures/clean.tsx`, and `.oxlintrc.json` with `{ "extends": ["./node_modules/@mintlify/mentha/dist/oxlint.preset.json"] }` (the JSON form avoids the Node 22.18+ requirement of `oxlint.config.ts`). Add `oxlint` as a dev dependency, respecting `minimumReleaseAge`.
- [ ] Write `scripts/generate-lint-results.ts`: run Oxlint (the CLI via `bunx oxlint`, or its JS API if available) with `--format json` on the fixtures, normalize the output (file, rule, severity, message, line, column), and write `src/generated/lint-results.json`. Add a `bun run lint:samples` script.
- [ ] Build the guardrail panel (`src/components/GuardrailPanel.tsx`): show both fixture sources (imported with `?raw`) with their diagnostics from the generated JSON.
- [ ] Tests: `bun test` for `buildBrandCss` (valid hex produces CSS containing `--` custom properties and the brand selector; invalid input falls back) and for the lint check (re-run the generator in memory; the restyled fixture has at least one `mentha/no-restyle` diagnostic, the clean fixture has none, and the committed JSON matches).
- [ ] Run `bun run lint:samples`, `bun test`, and `bun run build`. All must pass.
- [ ] Write `apps/mentha-agent-ui/README.md`: how to run (`bun install && bun run dev`), the Mentha version used, how the theme is generated, and how the lint panel is precomputed and checked.
- [ ] Record the PR media: at least one screenshot and one video (see [Demo capture](#demo-capture)).
- [ ] Open exactly one PR that touches only `apps/mentha-agent-ui/`.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/mentha-agent-ui --template react-ts` (Vite + React + TypeScript). It is the official scaffold, runs on Bun, and gives React 19, which matches Mentha's peer range. Move the result into `apps/mentha-agent-ui/`.
- **Runtime and package manager:** Bun only (`bun install`, `bun run dev`, `bun test`), with `bunfig.toml` `minimumReleaseAge = 259200` created before the first install.
- **UI:** **Mentha replaces shadcn/ui** for this demo, because Mentha is the technology being demonstrated. No shadcn setup. If some small piece truly needs shadcn, use the Lyra style (shadcn's minimalist style) and say why in the PR.
- **Styling:** Tailwind CSS v4.1+ with `@tailwindcss/vite`, using Mentha's `@mintlify/mentha/tailwind.css` entry, as the setup page requires.
- **Bookmarked tech:** `@mintlify/mentha` (private as of planning). Use only documented subpaths: `theming`, `oxlint`, `button`, `dialog`, `input`, `docs-table`, `color-picker`, `segmented-control`, `card`, `badge`, `cn`, `hairline`, `kbd`, `tooltip/provider`.
- **Lint:** `oxlint` with the Mentha preset through `.oxlintrc.json`.
- **Tests:** `bun test` for critical logic only (theme CSS generation, lint result check). No UI or scaffold tests.

## Architecture

```
BrandColorControl (Mentha ColorPicker) ──hex──▶ buildBrandCss(hex)
                                                 createTheme({ brand: { light: hex } })
                                                 themeToCss(theme)  ──css──▶ <style id="mentha-brand-theme">
<html data-mentha-theme>
  ThemePreview
    ├─ <div>              Dashboard (light): docs table · dialog + form · buttons
    └─ <div class="dark"> Dashboard (dark) : same component

lint-fixtures/restyled.tsx ─┐
lint-fixtures/clean.tsx ────┼─▶ scripts/generate-lint-results.ts ─▶ src/generated/lint-results.json ─▶ GuardrailPanel
.oxlintrc.json (Mentha preset)┘                 ▲
                                   bun test re-runs and compares
```

- **Theming is data, not restyling.** No component gets color classes. The brand comes only from the generated theme CSS plus `data-mentha-theme`, which is the point Mentha makes: "You never override a component's classes to do it."
- **Light and dark on one page.** Dark mode is class-based on any ancestor, so two wrappers show both modes at once without toggling the whole page.
- **Lint results are precomputed.** The browser never runs Oxlint. A script runs the real linter at build or commit time and saves normalized JSON. A test keeps that JSON honest.

## File layout

```
apps/mentha-agent-ui/
  PLAN.md                          # this file
  README.md                        # run instructions, Mentha version, theme and lint notes
  package.json
  bunfig.toml                      # [install] minimumReleaseAge = 259200
  bun.lock
  .oxlintrc.json                   # extends ./node_modules/@mintlify/mentha/dist/oxlint.preset.json
  index.html
  vite.config.ts                   # @tailwindcss/vite
  lint-fixtures/
    restyled.tsx                   # Mentha Button with a refused paint class
    clean.tsx                      # same Button, documented variant + placement only
  scripts/
    generate-lint-results.ts       # runs oxlint on lint-fixtures, writes normalized JSON
  src/
    main.tsx
    App.tsx                        # page layout: header, two panels, root scripts/providers
    index.css                      # @import "tailwindcss"; @import "@mintlify/mentha/tailwind.css";
    components/
      BrandColorControl.tsx        # Mentha ColorPicker + preset swatches
      ThemePreview.tsx             # light + dark wrappers side by side
      Dashboard.tsx                # docs table, dialog with form, buttons
      GuardrailPanel.tsx           # fixture sources + lint diagnostics
      GeneratedCssViewer.tsx       # optional: show the CSS themeToCss produced
    theme/
      brand-theme.ts               # buildBrandCss(hex)
      use-brand-theme.ts           # inject <style>, set data-mentha-theme
    generated/
      lint-results.json            # committed, produced by the script
    theme/__tests__/
      brand-theme.test.ts
    lint/__tests__/
      lint-results.test.ts
```

## Test plan

- `brand-theme.test.ts`:
  - `buildBrandCss("#3E63DD")` returns a non-empty CSS string that contains `:root[data-mentha-theme]` or another brand-theme selector and CSS custom properties. Assert only on things the docs state; do not assert exact token values.
  - Invalid input (for example `"nope"`) falls back to the default brand without throwing.
- `lint-results.test.ts`:
  - Run Oxlint with the Mentha preset on `lint-fixtures/` (same code path as the script).
  - The restyled fixture reports at least one `mentha/no-restyle` diagnostic. The clean fixture reports none.
  - The committed `src/generated/lint-results.json` equals the freshly normalized output. If it differs, the test fails with "run `bun run lint:samples`".
- Commands: `bun run lint:samples && bun test && bun run build`. All must pass.

## Acceptance criteria

- The build gate passed: `@mintlify/mentha` was installed from a sanctioned source, and the exact version is recorded in the README and PR. No npm token or `.npmrc` credential is committed.
- `cd apps/mentha-agent-ui && bun install && bun run dev` starts the app, and `bunfig.toml` with `minimumReleaseAge = 259200` exists.
- Picking a brand color (picker or preset) visibly re-themes the dashboard (brand buttons, focus ring, selected states) **in both the light and the dark copy** without a reload.
- The dashboard uses real Mentha components: docs table, Dialog with a form, Buttons. The Dialog opens and closes (Esc, close button).
- No Mentha component carries paint classes. The brand comes only from `createTheme` / `themeToCss` and `data-mentha-theme`.
- The guardrail panel shows the restyled fixture with a real `mentha/no-restyle` diagnostic and the clean fixture with no problems.
- `bun test` and `bun run build` pass.
- One PR, touching only `apps/mentha-agent-ui/`, with at least one screenshot and one video of the running app.

## Demo capture

- **Screenshot:** the full page. The brand color control shows a non-default color, and the light and dark dashboards show the new brand. The guardrail panel shows the restyled vs clean lint results.
- **Video (about 15–30 s):** pick two or three brand colors and show both mode copies update live. Open and close the Dialog. Scroll to or switch to the guardrail panel and point out the `mentha/no-restyle` message on the restyled fixture next to the clean one.
- Attach both to the single PR.

## PR requirements

- Exactly **one** pull request for this demo, in `UID-2/tech-demos`, against `main`. Never create a new repository.
- The PR changes **only** files under `apps/mentha-agent-ui/`. It does not touch the repo root, `skills/`, `tracking/`, or other apps.
- The PR description attaches **at least one screenshot AND at least one video** of the running app, states the installed `@mintlify/mentha` version, and lists any place where the installed types differed from this plan.
- Never commit secrets.

## Risks

- **Blocker: the package is private.** `@mintlify/mentha` is not on public npm (404 on 2026-12-10), and Mintlify says it is "private to Mintlify for now". The demo cannot use real Mentha until it is published or sanctioned access exists. See the build gate.
- **License unknown.** No license is stated for Mentha. Even with access, redistributing Mentha files in this repo would be unclear. Depend on the package; do not vendor it.
- **Private Table peer.** The data `Table` needs `@base-ui-private/mosaic` from the private MUI registry. The plan uses the docs table instead.
- **Unverified theming details.** The `createTheme` input shape beyond `{ brand: { light } }`, whether a separate `dark` brand color exists, and the exact CSS selectors `themeToCss` emits are not documented publicly. Check the installed `.d.ts`.
- **Unverified lint output format.** The exact Oxlint JSON diagnostic shape and the exact `mentha/no-restyle` message text are not documented. The normalizer should keep only file, rule, severity, message, line, column.
- **`minimumReleaseAge`.** If Mentha becomes public less than 3 days before the build, Bun may refuse that version. Do not weaken `minimumReleaseAge`. Report it instead.
- **Fixture lint vs app lint.** Running the Mentha preset over the whole app may flag things outside the fixtures. Scope `lint:samples` to `lint-fixtures/`, and fix real findings in app code rather than suppressing them (the docs say never silence the rule).
- **Fonts.** Without Inter and Paper Mono, text uses system fallbacks. This is acceptable for the demo.

## Deferred items

- A separate dark-mode brand color, if `createTheme` supports `brand.dark`.
- Showing the solved contrast ratios (4.5:1 text, 3:1 icons and ring) for the chosen brand.
- The interactive data `Table` (once Mosaic is publicly available).
- Live in-browser linting (for example with an Oxlint WASM build), and letting the user edit the fixture.
- Installing the Mentha agent skill and adding its AGENTS.md note.
- Brand-colored text selection (`selection.css`), radius control (`--mint-border-radius`), RTL.
