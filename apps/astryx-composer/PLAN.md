# PLAN: Astryx Composer (`apps/astryx-composer/`)

- **Date planned:** 2026-12-31
- **Source post:** [@MetaOpenSource on Astryx](https://x.com/MetaOpenSource/status/2137957706061201774) (bookmark id `2137957706061201774`); write-up: [Astryx: Building a Design System With the Community](https://engineering.fb.com/2026/12/28/open-source/astryx-building-a-design-system-with-the-community/).
- **Upstream:** [meta/astryx](https://github.com/meta/astryx), MIT, Copyright (c) 2026 Meta Platforms, Inc. Docs: [astryx.atmeta.com](https://astryx.atmeta.com). Astryx is still in beta.

## Goal

For a single user, Astryx Composer is a one-page playground showing how a person and an AI agent can build with the same Astryx components and rules. It works when `bun install && bun run dev` opens a page where the user describes a screen or picks a preset and sees the same JSON layout rendered with real Astryx components beside the JSON, together with a live component catalog, a light/dark toggle, and a locale switch, without needing an API key.

## MVP + outs

### MVP

- One page with a description box, preset buttons, a live preview, and an editable JSON panel beside it.
- Five presets: settings page, pricing cards, contact form, sign-in, and project dashboard.
- Deterministic scripted interpreter by default; optional live model through a small local Bun server when a server-side API key is configured.
- Searchable catalog of every component the renderer supports, with live examples and an insert action.
- Light/dark theme toggle and a locale switch covering the shell, presets, and Astryx's built-in component strings.

### Outs

- Authentication, accounts, multi-user editing, databases, persistence across reloads, extra pages, and deployment setup.
- Drag-and-drop editing, executing generated code, arbitrary HTML, and supporting every Astryx component in the layout spec.
- Custom theme authoring and calling a live model during the build or media capture.

## Task list

- [ ] Create `apps/astryx-composer/bunfig.toml` **before any install**, including before scaffolding:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

- [ ] From `apps/astryx-composer/`, run the official scaffold: `bunx create-vite@9.4.2 ./scaffold-tmp --template react-ts`. If the first `bunx` attempt reports that `create-vite@9.4.2` is not found, retry with `bun x --minimum-release-age 259200 create-vite@9.4.2 ./scaffold-tmp --template react-ts`. Decline any offer to install now. Move the generated files, including hidden files such as `.gitignore`, directly into `apps/astryx-composer/`, keeping `PLAN.md` and `bunfig.toml`, and remove the empty scaffold folder. Set the package name to `astryx-composer`. Remove unused scaffold demo files and replace the scaffold CSS, which constrains the page width.
- [ ] Pin every dependency to the exact versions below and run `bun install`. Use exact pins, no `^` or `~`. If an install is blocked by the release-age guard, pin the newest compatible version older than 72 hours and retry. Never lower the limit or add exclusions. Commit `bun.lock`.
- [ ] Set up Astryx CSS and providers as described below. Read component docs with the local CLI before writing UI. Do not run a global or unrestricted `astryx init`.
- [ ] Implement the layout schema, validator, renderer, and presets.
- [ ] Implement the scripted interpreter and the editable JSON panel.
- [ ] Implement the optional live-model server, then the catalog, theme toggle, and locale switch.
- [ ] Add the critical `bun test` tests; run `bun test` and `bun run build`.
- [ ] Write `apps/astryx-composer/README.md`, capture the screenshot and video, and open one PR.

## Stack with rationale

- **Scaffold:** official Vite + React + TypeScript: `bunx create-vite@9.4.2 ./scaffold-tmp --template react-ts`, run from `apps/astryx-composer/`.
- **Runtime:** Bun only. `Bun.serve` and built-in `fetch` handle the optional model call; no server framework or model SDK is needed.
- **UI:** Astryx itself is a complete UI kit, so it replaces shadcn/ui for both the rendered screens and the playground shell. Use the neutral theme, which supports light and dark modes. Do not add shadcn, Tailwind, or `@astryxdesign/build`; Astryx ships prebuilt CSS.
- **Validation:** commit the layout's Draft 2020-12 JSON Schema and implement a small matching TypeScript validator driven by the same component rules. The presets, interpreter, JSON editor, catalog insertion, and live model all use this one validator. Keep the JSON Schema and validator consistent with a test over shared fixtures.
- **Tests:** `bun test`, critical logic only.
- **Media:** Playwright.

Versions checked on npm on 2026-12-31, about 2:53 PM ET. Every chosen version below is the current `latest` release and is at least 72 hours old. All Astryx packages listed are MIT. Pin exact versions.

| Package | Version | Published (ET) |
| --- | --- | --- |
| create-vite | 9.4.2 | 2026-12-21 3:41 AM |
| @astryxdesign/core | 0.7.36 | 2026-12-25 12:35 PM |
| @astryxdesign/theme-neutral | 0.7.36 | 2026-12-25 12:34 PM |
| @astryxdesign/cli | 0.7.36 | 2026-12-25 12:38 PM |
| @stylexjs/stylex | 0.19.2 | 2026-11-11 9:34 PM |
| react | 19.3.1 | 2026-10-14 12:47 PM |
| react-dom | 19.3.1 | 2026-10-14 12:49 PM |
| vite | 8.4.6 | 2026-12-24 12:15 AM |
| @vitejs/plugin-react | 6.4.0 | 2026-12-22 5:20 AM |
| typescript | 7.1.2 | 2026-12-17 4:07 PM |
| @types/bun | 1.5.0 | 2026-12-18 7:06 PM |
| @types/react | 19.3.4 | 2026-12-14 11:42 AM |
| @types/react-dom | 19.3.0 | 2026-09-09 2:07 PM |
| @types/node | 26.6.12 | 2026-12-10 6:38 AM |
| playwright | 1.66.1 | 2026-12-17 6:43 PM |

- **Dependencies:** `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex`, `react`, `react-dom`.
- **Dev dependencies:** `@astryxdesign/cli`, `vite`, `@vitejs/plugin-react`, `typescript`, `@types/bun`, `@types/react`, `@types/react-dom`, `@types/node`, `playwright`.
- **Release-age exclusions:** none. Avoid the newer `0.7.37-canary.*` Astryx builds, other bootstrap-only Astryx packages, and the unrelated unscoped npm package `astryx`. If a newer package version later becomes necessary, still avoid it unless no compatible older version exists; only then may it be listed in `minimumReleaseAgeExcludes`, with the package, version, publish time, and reason documented in this app's README. No such exception is planned.

## Verified Astryx facts

A scratch install of exactly these dependencies on Bun 1.4.4 succeeded with the 72-hour guard and no exclusions (169 packages installed). An audit of all 218 locked package entries, including platform-specific optional packages, found none younger than 72 hours at that time. A scratch production build passed TypeScript checking and `vite build`, and rendered all 16 layout components plus the shell controls in Chrome with no console errors or external requests.

- **Requirements:** React 19 or later. Peers of core: `react >=19.0.0`, `react-dom >=19.0.0`, `@stylexjs/stylex ^0.19.0`. The neutral theme pins `@astryxdesign/core` to exactly `0.7.36`. The optional dev CLI declares Node `>=22.13.0`.
- **CSS:** import in this order in `src/index.css`:

  ```css
  @import '@astryxdesign/theme-neutral/fonts.css';
  @import '@astryxdesign/core/reset.css';
  @import '@astryxdesign/core/astryx.css';
  @import '@astryxdesign/theme-neutral/theme.css';

  body {
    font-family: var(--font-family-body);
  }
  ```

  The fonts ship with the theme package; no CDN is needed.
- **Providers:** use the prebuilt theme and nest the providers like this:

  ```tsx
  import {Theme} from '@astryxdesign/core/theme';
  import {neutralTheme} from '@astryxdesign/theme-neutral/built';
  import {InternationalizationProvider} from '@astryxdesign/core/i18n';
  import {AppShell} from '@astryxdesign/core/AppShell';

  <InternationalizationProvider locale={locale} messages={catalogs}>
    <Theme theme={neutralTheme} mode={mode}>
      <AppShell>{/* page */}</AppShell>
    </Theme>
  </InternationalizationProvider>
  ```

  `Theme` supports `mode="light"`, `"dark"`, and `"system"`. Use the `/built` theme export because this app does not compile StyleX source.
- **Components:** import each component from its own subpath, for example `import {Button} from '@astryxdesign/core/Button'`. `Button` requires `label`. `Heading` requires `level` and `children`. `TextInput`, `TextArea`, `Switch`, and `CheckboxInput` are controlled by `value` and `onChange`; the callback receives the new value as its first argument.
- **Internationalization:** built into core. English is bundled. Other locales need their catalog imported from `@astryxdesign/core/locales/fr-FR.generated.js` (similarly `es-ES.generated.js` and `ar-SA.generated.js`) and passed as `messages={{'fr-FR': frFR}}`. These catalogs translate only Astryx's own strings. `getLocaleDirection(locale)` comes from `@astryxdesign/core/i18n`; the app itself must set the DOM `lang` and `dir`.
- **Agent-facing tooling:** `bun run astryx --json component --list` lists components, and `bun run astryx --json component Button` returns a structured envelope `{apiVersion, type, package, data, meta?}`. Component data includes `name`, `category`, `keywords`, `usage` (description and best practices), `props` (name, type, description, required, default), `examples`, `playground`, `theming`, and `import`. The CLI also offers page templates (`astryx template`), `astryx build "<idea>"`, `astryx manifest --json`, generated agent instructions, and a stdio MCP server (`astryx mcp`). Core ships `.doc.mjs` metadata. These tools describe components and help agents write React code; the docs inspected during planning did not show a runtime JSON-to-layout renderer. The layout spec below is therefore **this demo's own format**, constrained by Astryx's component APIs, not an official Astryx schema.
- **CLI:** add the script `"astryx": "bun node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs"`. Run it only from this app. Skip `init` and read docs directly with the CLI, so no generated agent files are written to the repo root, other locations, or the user profile. If agent instructions are wanted, run the CLI read-only or write only within `apps/astryx-composer/`.

## Layout-spec JSON schema

Commit the schema at `apps/astryx-composer/src/lib/layout.schema.json` as JSON Schema Draft 2020-12, and offer it for download in the playground. Example:

```json
{
  "version": 1,
  "title": {"en": "Settings", "fr-FR": "Paramètres", "es-ES": "Configuración", "ar-SA": "الإعدادات"},
  "root": {
    "id": "root",
    "component": "VStack",
    "props": {"gap": 4},
    "children": [
      {"id": "heading", "component": "Heading", "props": {"text": "Account settings", "level": 2}},
      {
        "id": "account",
        "component": "Card",
        "props": {"padding": 4},
        "children": [
          {
            "id": "account-fields",
            "component": "VStack",
            "props": {"gap": 3},
            "children": [
              {"id": "name", "component": "TextInput", "props": {"label": "Display name", "defaultValue": "Alex"}},
              {"id": "notifications", "component": "Switch", "props": {"label": "Email notifications", "defaultValue": true}},
              {"id": "save", "component": "Button", "props": {"label": "Save changes", "variant": "primary"}}
            ]
          }
        ]
      }
    ]
  }
}
```

Full structure:

- Top level: exactly `version: 1` (required), `title` (required LocalizedText), and `root` (required node). `additionalProperties: false`.
- Every node: required `id` (string matching `^[a-z][a-z0-9-]{0,39}$`, unique across the document), required `component`, and required `props` (may be `{}`). Only containers may have `children`, an optional array of up to 30 nodes.
- `LocalizedText`: either a string of at most 500 characters, or an object with required `en` and optional `fr-FR`, `es-ES`, and `ar-SA` strings of the same length, with no other keys. Missing translations fall back to `en`.
- `spacing`: one of `0, 1, 2, 3, 4, 5, 6, 8, 10`.
- Define `#/$defs/node` as a recursive `oneOf` with one branch per component below. Each branch fixes `component` with `const` and rejects unknown properties on both the node and its `props`. Optional props are marked `?`.

| Component | Children | Props |
| --- | --- | --- |
| VStack | yes | `gap?`: spacing<br>`padding?`: spacing<br>`align?`: "start" | "center" | "end" | "stretch" |
| HStack | yes | `gap?`: spacing<br>`padding?`: spacing<br>`align?`: "start" | "center" | "end" | "stretch" |
| Grid | yes | `columns?`: integer 1–4<br>`gap?`: spacing |
| Card | yes | `variant?`: "default" | "transparent" | "muted" | "blue" | "green" | "purple"<br>`padding?`: spacing |
| Heading | no | `text`: LocalizedText<br>`level`: 1 | 2 | 3 | 4 |
| Text | no | `text`: LocalizedText<br>`type?`: "body" | "large" | "label" | "supporting" | "code" |
| Button | no | `label`: LocalizedText<br>`variant?`: "primary" | "secondary" | "ghost" | "destructive" |
| TextInput | no | `label`: LocalizedText<br>`defaultValue?`: string |
| TextArea | no | `label`: LocalizedText<br>`defaultValue?`: string |
| Switch | no | `label`: LocalizedText<br>`defaultValue?`: boolean |
| CheckboxInput | no | `label`: LocalizedText<br>`defaultValue?`: boolean |
| Badge | no | `label`: LocalizedText<br>`variant?`: "neutral" | "info" | "success" | "warning" | "error" |
| Banner | no | `status`: "info" | "warning" | "error" | "success"<br>`title`: LocalizedText<br>`description?`: LocalizedText |
| ProgressBar | no | `label`: LocalizedText<br>`value`: number 0–100 |
| Avatar | no | `name`: string |
| Divider | no | — |

Additional validator rules: maximum 100 nodes, maximum depth 8 (root is depth 1), maximum input 50 KB, unique IDs, finite numbers. Report errors with JSON paths such as `root.children[1].props.label`. Reject unknown components and props, including event handlers, `href`, `className`, `style`, `dangerouslySetInnerHTML`, `__proto__`, and `constructor`.

Renderer:

- Use a static registry that maps each allowed component name to a real imported Astryx component, with explicit prop mapping. Never spread unvalidated props, dynamically import modules named by JSON, use `eval`, or inject HTML. Render all text through React.
- Map `Heading.text` and `Text.text` to `children`. Translate every LocalizedText for the current locale.
- Defaults: container gap 3, Card padding 4, and Card variant `default`. HStack uses `wrap="wrap"` by default so rows reflow.
- Grid: `columns` defaults to 2. Make grids responsive: use Astryx Grid's `columns={{minWidth: 200}}` when the preview is narrow, or compute a narrower column count from the preview width. Keep the requested count as the upper limit.
- Form controls keep local interactive state initialized from `defaultValue` (empty string or `false`). Store these edits separately from the JSON spec. Reset the control state when a new screen is generated or a preset is loaded; preserve control edits across theme and locale changes.
- Clicking a rendered Button shows a localized status message in the playground (for example, "Demo action: Save changes"). It submits nothing and navigates nowhere.

## Presets

All presets use fictional data and provide `en`, `fr-FR`, `es-ES`, and `ar-SA` text.

1. **Settings page** (initial screen): heading, profile Card with display-name and email TextInputs, a notifications Card with two Switches, and Save / Reset buttons in an HStack.
2. **Pricing card:** heading, optional short intro, and a Grid of one to three Cards. Default to three plans (Starter $0, Pro $12, Team $29). Each has a plan name, price, feature list, an optional "Popular" Badge, a Divider, and a Button. The middle plan is highlighted.
3. **Contact form:** Card with name TextInput, email TextInput, message TextArea, consent CheckboxInput, and Send Button.
4. **Sign-in:** a single Card with heading, email and password TextInputs (password is only a text-input demo; do not collect real credentials), remember-me CheckboxInput, and Sign in Button.
5. **Project dashboard:** heading, info Banner, Grid of three Cards with ProgressBars, and a team Card with Avatars, names, and status Badges.

## Scripted interpreter and JSON editor

- The UI clearly labels the default mode **"Scripted demo — keyword-based, no AI model"**. Provide clickable example prompts.
- `interpret(description, locale)` in `src/lib/interpret.ts` is a pure, deterministic function returning `{spec, notes}`. Do not use randomness or network calls.
- Trim the input. Empty input shows a validation message and leaves the current screen unchanged. Limit input to 1,000 characters.
- Normalize with Unicode NFKC, lowercase, and diacritic removal for matching. Match whole words or phrases for Latin text, and allow unspaced scripts with substring matching only where needed.
- Screen keywords, in this priority order if several screens tie: **pricing** (pricing, price, prices, plan, plans, subscription, tarifs, prix, precios, أسعار), **contact** (contact, message, support, contactez, contacto, تواصل), **sign-in** (login, log in, sign in, sign-in, signin, connexion, iniciar sesión, تسجيل الدخول), **dashboard** (dashboard, project, progress, overview, tableau de bord, panel, لوحة), **settings** (settings, preferences, profile, account, paramètres, configuración, ajustes, إعدادات). Score each screen by the number of distinct matched keywords; choose the highest score. Normalize the keyword list the same way.
- Modifiers applied to the chosen preset:
  - A quoted phrase using `"..."`, `“...”`, or `«...»` becomes the screen title and replaces the main heading.
  - For pricing, a count of 1, 2, or 3 before "card", "plan", or "tier" (singular or plural), or words "one", "two", "three", controls the number of pricing cards. "Pricing card" singular with no count still produces one pricing card unless "cards" or a count requests more; the Pricing preset button itself shows three.
  - For settings, add controls for mentioned fields. "phone" adds a phone TextInput, "language" adds a language TextInput, and "newsletter" adds a newsletter Switch. Avoid duplicates.
  - "with progress" adds a ProgressBar; "with warning" adds a warning Banner; "with banner" or "with notice" adds an info Banner. Add at most one of each.
  - "compact" sets container gaps to 1 and Card padding to 2. Otherwise keep preset spacing.
- If no screen keyword matches, look for component keywords (button, input/field, toggle/switch, checkbox, badge, progress). If any exist, build a VStack containing a heading and those components in the order their keywords first appear, up to eight. Otherwise return a generic starter Card and a note saying the scripted interpreter did not recognize the request and suggesting example prompts.
- Return deep copies of preset data so later edits never mutate the presets.
- Generate on the Generate button or Ctrl/Cmd+Enter.

JSON editor:

- Show the preview and JSON side by side on wide screens and stacked on narrow screens, with the JSON panel updating whenever the screen changes.
- The JSON is editable in an Astryx TextArea with a monospaced presentation if supported, otherwise a styled TextArea using minimal CSS. Validate as the user types.
- If valid, update the preview immediately. If invalid, show the path and error in an Astryx Banner, keep the last valid preview visible, and do not overwrite the user's draft.
- Include Copy JSON, Download JSON, Download JSON Schema, and Reset to the current unedited generated screen. Use Astryx CodeBlock for read-only catalog snippets, with `code`, `language`, and `hasCopyButton`.

## Optional live model

- `bun run dev` runs `scripts/dev.ts`, starting the Bun API on `127.0.0.1:4320` and Vite on `127.0.0.1:5175`, with strict ports and a Vite proxy for `/api`. Stop both processes when either exits or on Ctrl+C. Print the playground URL.
- `bun run start` serves the built `dist/` and the same API from one Bun server on `127.0.0.1:4320`.
- `GET /api/status` returns only `{liveAvailable: boolean}`. Live mode is available only when both server-side `OPENROUTER_API_KEY` and `ASTRYX_COMPOSER_MODEL` are nonempty. Otherwise return `false` and keep the live option unavailable.
- Even when live mode is available, the page starts in scripted mode. The user may explicitly switch to live mode. Only then does submitting a description call `POST /api/generate` with `{description, locale}`. Allow one request at a time; ignore stale responses if the user chooses another screen meanwhile.
- The server validates the request and sends it with `fetch` to the fixed endpoint `https://openrouter.ai/api/v1/chat/completions`, using `Authorization: Bearer <key>` and the configured model. The system message includes the app's layout schema and one preset, and asks for JSON only, with visible text in the selected locale. Send only the user's description and locale, not other environment data.
- Use a 20-second timeout. Parse the response (allowing a surrounding Markdown code fence), validate it with the same validator, and return the spec. On timeout, provider error, or invalid output, retain the previous screen and show a generic error with an action to use the scripted interpreter. Never silently call the live model.
- Static preview: set Vite `base: "./"`. Scripted mode runs entirely in the browser. If the status request returns 404 or HTML, as on a static host, hide live mode without errors. Resolve API URLs relative to the current page directory for production builds.
- Test the live adapter only with injected fake responses.

## Catalog

- A catalog section below the composer on the same page lists all 16 supported components.
- Each entry shows the component name, category (Layout, Content, Actions, Forms, Feedback), a short description, its import path, its allowed props, and a live interactive example rendered by the same renderer from a sample node.
- Search by component name and keyword, and filter by category using Astryx controls. Show a translated empty state when nothing matches.
- **Insert** appends a fresh copy of that sample node to the root VStack, assigning new unique IDs. If the root is not a VStack, wrap it in a new VStack first if limits allow. Update the JSON too. Disable insertion while the JSON draft is invalid, and refuse insertions that exceed the spec limits.
- Generate a committed metadata snapshot at development time with `scripts/catalog.ts`, using the locally installed Astryx CLI `--json component <Name>`: description, category, keywords, import path, and allowed prop names for the 16 components only. Save it to `src/lib/catalog-metadata.json`. The browser and normal runtime use the committed snapshot; they never run the CLI. Translate catalog UI labels. Upstream component descriptions may remain in English; mark them with `lang="en"`.

## Theming and locale

- Default to light mode. A header Button switches between light and dark by changing `Theme` mode. Use Astryx AppShell so the page background follows the theme.
- Support English (`en`, default), French (`fr-FR`), Spanish (`es-ES`), and Arabic (`ar-SA`, to demonstrate right-to-left layout). Use an Astryx Selector with each language's native name.
- Load non-English catalogs with dynamic `import()` to keep the initial bundle smaller, and apply the locale only after its catalog loads. Ignore stale locale requests.
- Keep all shell strings in a typed local dictionary in `src/lib/i18n.ts`. Format prices and numbers with `Intl.NumberFormat`. Store pricing amounts as localized text created with that formatter, so changing locale also changes the displayed price.
- Set `document.documentElement.lang` and `dir` using `getLocaleDirection`. Keep the JSON editor itself left-to-right. Use logical CSS properties for the few app-specific layout rules.
- Changing locale or theme preserves the current screen and user edits. Localized preset objects retranslate in place; plain strings typed by the user or returned by a live model remain unchanged.
- State stays in memory only.

## File tree

```text
apps/astryx-composer/
  PLAN.md
  README.md
  package.json
  bun.lock
  bunfig.toml
  .gitignore                 # node_modules, dist, .env, .env.*, test output
  index.html
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  tsconfig.server.json       # server, scripts, and tests with @types/bun
  vite.config.ts
  server/
    app.ts                   # request handler and optional live adapter
    index.ts                 # production server entry
  src/
    main.tsx
    App.tsx
    index.css
    components/
      Renderer.tsx
      SpecEditor.tsx
      Catalog.tsx
    lib/
      types.ts
      layout.schema.json
      validate.ts
      presets.ts
      interpret.ts
      catalog.ts
      catalog-metadata.json
      i18n.ts
      insert.ts
  scripts/
    dev.ts
    catalog.ts
    capture.ts
  tests/
    validate.test.ts
    interpret.test.ts
    catalog.test.ts
    server.test.ts
  docs/media/
    composer.png
    walkthrough.webm
```

## Tests and build check

Run from `apps/astryx-composer/`. Scripts: `dev`, `start`, `build` (`tsc -b && tsc -p tsconfig.server.json && vite build`), `test: bun test`, `astryx`, and `capture`.

`bun test` covers:

- Every preset in every locale, and every catalog sample, passes validation.
- Validator rejects malformed or wrong-shaped data, unknown components, unsupported props, children on leaf nodes, duplicate IDs, wrong prop types, and specs exceeding size, node, or depth limits. Shared valid and invalid fixtures agree with the committed JSON Schema's declared component and property rules.
- Scripted interpreter is deterministic, maps each screen's keywords to the right preset, applies titles and modifiers, handles non-English keywords, empty input, component-only requests, and unrecognized input, and does not mutate presets.
- Locale fallback and catalog insertion, including fresh unique IDs.
- Server with injected fake fetch: no key means live mode is unavailable and makes no external request; valid mocked output is returned; invalid model output, timeout, bad requests, and cross-origin requests fail safely; responses and errors never contain the fake key.

`bun run build` must pass. Then run `bun run start` and check the production build in a browser in scripted mode for console errors. Check both themes and Arabic RTL.

## Validation and media

- Start a fresh server with `OPENROUTER_API_KEY` unset. Record only scripted mode.
- **Screenshot:** `apps/astryx-composer/docs/media/composer.png`, at least 1280 px wide, showing the preset controls, rendered Astryx preview, JSON spec, theme toggle, and locale switch.
- **Video:** `apps/astryx-composer/docs/media/walkthrough.webm`, about 30–60 seconds. Use real pointer and keyboard input to describe a screen, choose the pricing preset, edit the JSON, insert a component from the catalog, switch to dark mode, and switch to French and Arabic.
- Review both files before committing. Attach both to the PR body.
- Keep media reasonably small (video under about 10 MB). Playwright can use an available system Chrome if its bundled browser is not installed.

## README requirements

`apps/astryx-composer/README.md` documents:

- What the demo shows, with the embedded screenshot.
- Setup and run: `bun install && bun run dev`, plus `bun test`, `bun run build`, `bun run start`, `bun run astryx`, and `bun run capture`.
- The layout spec, presets, and the fact that the default interpreter is scripted and keyword-based.
- The 72-hour `bunfig.toml` guard and that there are no release-age exclusions (or any justified exception).
- Optional live mode: set `OPENROUTER_API_KEY` and `ASTRYX_COMPOSER_MODEL` in the server environment, using placeholders only. Explain that live mode sends the description to OpenRouter and may incur usage charges.
- Credits to Astryx (MIT, Meta) and a statement that this is an independent demo, not affiliated with Meta.
- Do not edit the root README.

## Safety

- Scripted mode is the default and makes no external requests after local assets load.
- Never commit secrets, API keys, `.env` files, real user data, or data from other projects. The optional API key comes only from the server-side environment variable `OPENROUTER_API_KEY`. Never use a `VITE_` variable, expose the key to the browser, log it, or include it in screenshots, video, tests, or snapshots. Ignore `.env` and `.env.*` in the app's `.gitignore`.
- During implementation, run tests and capture media without a real key and without live model calls.
- Bind all servers to `127.0.0.1`. For live requests, accept only POST with `application/json`, reject unexpected Host headers (allow only `127.0.0.1` and `localhost` on the configured ports) and cross-origin browser requests, send no CORS headers, and limit request bodies to 8 KB. Use a fixed upstream URL; do not accept provider URLs from the browser.
- Render specs only through the allowlisted registry. Treat model output and edited JSON as untrusted data.

## Deferred items

- Additional Astryx components in the layout spec, such as Table, Tabs, and Selector fields.
- Switching among Astryx's other brand themes.
- Exporting the current screen as a React component.
- Saving and sharing composed screens.
