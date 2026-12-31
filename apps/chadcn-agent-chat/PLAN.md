# PLAN: chadcn Agent Chat (`apps/chadcn-agent-chat/`)

- **Approved:** 2026-12-31 by Preston (answered "Approve" to "Should I build the chadcn demo?")
- **Source post:** [chadcn from @jasonkneen](https://x.com/jasonkneen/status/2138363946339795307) (bookmark id `2138363946339795307`). Site: [chadcn.dev](https://chadcn.dev).
- **Upstream:** [jasonkneen/chadcn](https://github.com/jasonkneen/chadcn), version 0.1.1, pinned at commit `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814` (2026-12-31, 12:08 PM ET). MIT: `LICENSE` says "Copyright (c) 2026 shadcn-cpp contributors" and `LICENSES/chadcn-MIT.txt` says "Copyright (c) 2026 Jason Kneen". It builds on WhiteHades/shadcn-cpp and is adapted from shadcn/ui; third-party notices live in `LICENSES/`. chadcn is an independent port, not affiliated with shadcn/ui.

## Goal

For a single user, this demo shows chadcn's Agent Chat, a shadcn-style AI chat written in C++23 with Qt Widgets, running in the browser as WebAssembly. It works when `bun install && bun run dev` opens a small Bun-served page that frames the real chadcn Agent Chat with a few controls, and the chat answers with chadcn's built-in simulated replies. No API key, no agent login, no C++ toolchain, and no network access beyond the local dev server are needed to run it.

## Chosen path, fallback, and go/no-go checkpoint

**Default: primary path (vendored WebAssembly).** Research on 2026-12-31 found that chadcn publishes its browser runtime in the repository as `deploy/runtime.zip`, and the same files are served by chadcn.dev. A probe on the planning box served those files unchanged from a local Bun static server and opened `gallery.html#agent-chat` in headless Chrome: the Agent Chat page rendered, offered "Simulated agent · Local simulation · No account needed", and answered "What is in this folder? Answer with a table." with the simulated table reply. The page requested only its own static files plus `/api/agents`, which returns 404 without chadcn's optional local agent bridge; that 404 is what makes chadcn fall back to the simulated agent. So the primary path does not need a Qt or Emscripten install at all.

Facts that shape the path:

- The native `shadcn_agent_chat` target (`examples/agent-chat/main.cpp`) is built only when not using Emscripten, because it starts Claude Code, Codex, or `agent acp` as child processes. In the browser, Agent Chat is the `agent-chat` page of the shared Qt gallery (`shadcn_gallery`), opened with `--page agent-chat` through the URL hash `#agent-chat`.
- `tools/build-qt-wasm.sh` builds that gallery with the Qt `wasm_singlethread` kit. The single-threaded kit needs no cross-origin isolation headers.
- `deploy/runtime.zip` holds `dist/qt/shadcn_gallery.wasm` (23,619,962 bytes; about 8.2 MB deflated), `dist/qt/shadcn_gallery.js` (238,810 bytes), `dist/qt/qtloader.js` (13,775 bytes), `dist/ftlc.wasm` (22,793,098 bytes, the in-browser C++ compiler used only by C++ Studio), and ftlc license texts.

**Go/no-go checkpoint (run before building the shell):**

1. **GO (vendored):** Fetch the pinned upstream files listed under "Vendored runtime", verify the SHA-256 values below, serve them locally, and open `gallery.html#agent-chat` in headless Chrome. GO if the Agent Chat page renders, "Simulated agent" can be chosen, and a prompt gets a simulated reply, with no page errors other than the expected `/api/agents` 404.
2. **GO (rebuilt):** If the vendored files are unavailable or fail the check, run `scripts/build-wasm.sh` (pinned Qt 6.12.0 + Emscripten 5.0.5, installed non-interactively). GO if the rebuilt output passes the same browser check and the size limits below.
3. **NO-GO, fallback:** If neither vendored nor rebuilt output passes within the time budget (about 90 minutes for the rebuild, including toolchain download), build the comparison gallery described under "Fallback path". If a working WASM build exists but is too large to commit, the fallback gallery may still embed it only if it fits the limits; otherwise leave the WASM out.

Record the checkpoint result (which step passed, file hashes, and any failure) in the README and the PR description.

## MVP + outs

### MVP

- One page: a header with the demo name, a "Simulated replies · no API key" badge, and credits, above a framed chadcn Agent Chat (`gallery.html#agent-chat`) that fills the rest of the viewport.
- A few shell controls: **Reload chat** (reloads the frame at `#agent-chat`), **Open Agent Chat** (returns the frame to `#agent-chat` if the user navigated elsewhere inside the gallery), a light/dark toggle for the shell chrome, and an **Open full screen** link to the framed page. Theme and dark mode inside chadcn stay chadcn's own controls.
- A short "Try asking" list of the three prompts chadcn itself suggests, shown as copyable text (the shell cannot type into the Qt canvas).
- Loading and error states for the frame: a note that the first load downloads about 24 MB, and a clear message if the runtime fails to load.
- The vendored chadcn runtime and its license notices checked in, so `bun run dev` needs no C++ toolchain.
- A documented, reproducible script that regenerates the runtime from the pinned chadcn commit.

### Outs

- Real agents, the ACP bridge (`tools/acp-bridge`), Claude Code, Codex, API keys, file access, and command execution.
- C++ Studio's in-browser compiler (`dist/ftlc.wasm`), Agent Composer connections, and any chadcn page other than Agent Chat as a demo target.
- Patching or restyling chadcn's own HTML, JS, or WASM.
- Authentication, persistence, extra pages, hosting setup, and deployment configuration.

## Fallback path (comparison gallery)

Use only if the checkpoint ends in NO-GO.

- A gallery page with rows comparing chadcn and regular shadcn/ui: Agent Chat, Button, Card, Badge, Input, Tabs, Dialog. Each row shows a credited capture of chadcn's own live demo next to the equivalent shadcn React component built in this app.
- chadcn captures: screenshots (and short recordings if practical) taken from chadcn's public live demos at chadcn.dev, or from the vendored runtime if it loads but cannot be shipped. Credit each capture to chadcn (Jason Kneen, MIT) with a link. Do not present captures as this app's own rendering.
- shadcn side: default minimalist-preset components, with a small React chat mock that replays the same simulated replies as static text.
- If the WASM build works and fits the size limits, embed it in one extra row or section; otherwise say in the README why it is absent.

## Task list

- [ ] First create `apps/chadcn-agent-chat/bunfig.toml` as shown below, before any install. Then run the official scaffold from `apps/chadcn-agent-chat/`: `bunx create-vite@9.4.2 /tmp/chadcn-agent-chat --template react-ts`. Decline any offer to install dependencies now. If the generator writes `./tmp/chadcn-agent-chat` relative to the working directory, use that folder. Move the generated files, including hidden files such as `.gitignore`, into `apps/chadcn-agent-chat/`, keeping `PLAN.md` and the existing `bunfig.toml`. Set the package name to `chadcn-agent-chat`. Remove unused scaffold demo files.
- [ ] Confirm `apps/chadcn-agent-chat/bunfig.toml` exists **before any install**:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

  Pin the versions listed below, then run `bun install`. If an install is blocked by minimum-release-age, pin the newest compatible version older than 72 hours and install again. Never lower the limit or add exclusions. Commit `bun.lock`.
- [ ] Run the go/no-go checkpoint and vendor the runtime (or rebuild it) under `public/chadcn/`, with licenses under `public/chadcn/LICENSES/` and `vendor/chadcn-manifest.json`.
- [ ] Add Tailwind and the `@` alias, then initialize shadcn/ui with the minimalist preset using the locally installed CLI: `./node_modules/.bin/shadcn init -t vite -b radix -p lyra -y`. Add `badge button card separator toggle tooltip`. Set `"paths": { "@/*": ["./src/*"] }` in `tsconfig.app.json` without `baseUrl`.
- [ ] Build the shell page: header, badge, controls, framed Agent Chat, prompt list, loading and error states.
- [ ] Add the Bun static server used by `bun run start` and `bun run preview:static`, serving `dist/` with `application/wasm` for `.wasm`.
- [ ] Write `scripts/fetch-vendor.sh` and `scripts/build-wasm.sh`, plus `scripts/check-vendor.ts`.
- [ ] Write `README.md`; run `bun test` and `bun run build`.
- [ ] Capture the screenshot and video, review them, and open one PR that says which path was taken.

## Stack with rationale

- **Scaffold:** `bunx create-vite@9.4.2 /tmp/chadcn-agent-chat --template react-ts`, the official Vite + React + TypeScript template used by existing apps.
- **Runtime:** Bun only. Vite serves the shell and the vendored static runtime in development; a small `Bun.serve` static server serves the production build for checks. No framework is needed because the demo has no API.
- **UI:** shadcn/ui minimalist preset (Radix, Lyra) with Tailwind 4 for the shell around the frame. The framed chat is chadcn's own Qt rendering, which is the point of the demo.
- **Framed app:** chadcn 0.1.1 browser runtime (Qt 6.12.0 WebAssembly, single-threaded), vendored unmodified in an `<iframe>` on the same origin.
- **Tests:** `bun test` for critical logic only.
- **Media:** Playwright with the installed Chrome/Chromium for screenshots and video.

Versions checked on npm on 2026-12-31, about 2:56 PM ET. All chosen versions are at least 72 hours old. Pin exact versions.

| Package | Version | Published (UTC) |
| --- | --- | --- |
| create-vite | 9.4.2 | 2026-12-21 08:41 |
| react, react-dom | 19.3.1 | 2026-10-14 |
| vite | 8.4.6 | 2026-12-24 05:15 |
| @vitejs/plugin-react | 6.4.0 | 2026-12-22 10:20 |
| typescript | 7.1.2 | 2026-12-17 21:07 |
| tailwindcss, @tailwindcss/vite | 4.3.5 | 2026-11-06 |
| shadcn | 4.24.1 | 2026-12-04 |
| radix-ui | 1.10.1 | 2026-12-27 03:58 |
| @phosphor-icons/react | 2.1.10 | 2025-05-22 |
| class-variance-authority | 0.7.1 | 2024-11-26 |
| cn | 0.5.2 | 2026-11-02 |
| tw-animate-css | 1.5.0 | 2026-12-15 |
| @types/bun | 1.5.0 | 2026-12-19 00:06 |
| @types/react | 19.3.4 | 2026-12-14 |
| @types/react-dom | 19.3.0 | 2026-09-09 |
| @types/node | 26.6.12 | 2026-12-10 |
| playwright | 1.64.0 or 1.66.1 | 1.66.1 on 2026-12-17 |

`radix-ui` 1.10.1 is now more than 72 hours old. No exclusions.

Native toolchain, only for regenerating the runtime with `scripts/build-wasm.sh`:

| Tool | Version | Source |
| --- | --- | --- |
| chadcn | 0.1.1 at `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814` | github.com/jasonkneen/chadcn |
| Qt host (linux desktop, gcc_64) | 6.12.0 | aqtinstall, matches upstream's kit |
| Qt wasm_singlethread | 6.12.0 | aqtinstall; upstream README says the local build uses Qt 6.12.0 |
| Emscripten | 5.0.5 | emsdk; upstream README and Qt docs for 6.12 |
| aqtinstall | 3.3.0 | PyPI, non-interactive `aqt install-qt` |
| CMake, Ninja, GCC with C++23 | CMake 3.25+ (Debian 13 has 3.31), GCC 14 | apt |

On the planning box, `aqtinstall` 3.3.0 installed into a Python venv and listed `linux_gcc_64` for desktop 6.12.0 and `wasm_singlethread` for wasm 6.12.0, so the kits can be installed without the Qt online installer or a Qt account. CMake, Ninja, and g++ were not installed there but are available from apt. Estimated rebuild time in a Linux VM: 10–25 minutes to download and unpack the toolchains (a few GB), plus 10–30 minutes to compile the gallery, depending on CPU count. Not measured; treat 90 minutes as the cutoff.

## Vendored runtime

Fetch from `https://raw.githubusercontent.com/jasonkneen/chadcn/ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814/` and place under `public/chadcn/`, keeping chadcn's relative layout so its files work unmodified:

| Upstream path | Destination | Notes |
| --- | --- | --- |
| `examples/wasm/gallery.html` | `public/chadcn/gallery.html` | loads `app.js` |
| `examples/wasm/app.js` | `public/chadcn/app.js` | loads `dist/qt/` runtime, passes `--page` from the hash |
| `examples/wasm/demo-agent.js` | `public/chadcn/demo-agent.js` | simulated agent and replies |
| `examples/wasm/services.js` | `public/chadcn/services.js` | browser services bridge |
| `examples/wasm/acp.js` | `public/chadcn/acp.js` | calls `./api/agents`; 404 means no bridge |
| `examples/wasm/cpp.js` | `public/chadcn/cpp.js` | imported by services.js; compiler loads only on demand |
| `examples/wasm/landing.css`, `examples/wasm/layers.svg` | `public/chadcn/` | gallery styling and loading image |
| `deploy/runtime.zip` → `dist/qt/shadcn_gallery.wasm` | `public/chadcn/dist/qt/` | 23,619,962 bytes |
| `deploy/runtime.zip` → `dist/qt/shadcn_gallery.js` | `public/chadcn/dist/qt/` | 238,810 bytes |
| `deploy/runtime.zip` → `dist/qt/qtloader.js` | `public/chadcn/dist/qt/` | 13,775 bytes |
| `LICENSE`, `LICENSES/*` | `public/chadcn/LICENSE`, `public/chadcn/LICENSES/` | keep every notice |

Do **not** vendor `dist/ftlc.wasm` (22.8 MB, C++ Studio compiler only), `dist/library.json`, `dist/sources.json`, `dist/catalog.json`, the landing page, or the ACP bridge. In the probe, opening Agent Chat requested only `gallery.html`, `landing.css`, `layers.svg`, `app.js`, `demo-agent.js`, `services.js`, `acp.js`, `cpp.js`, the three `dist/qt/` files, and `/api/agents`. `compiler-worker.js` and `wasi.js` are loaded only when Studio compiles, so they are optional; include them only if the browser console shows a missing-module error.

Expected SHA-256 at the pinned commit:

- `shadcn_gallery.wasm`: `269e7484a17a6d6bca51ac6b84de62f30a8a508eb8d11aa7eb513aee8a6ecd97`
- `shadcn_gallery.js`: `81ae583bd7540b582e69c56d892a11a6cc0377332c63798582bc8044033bee2c`
- `qtloader.js`: `a8b2aabe5b81d2e3c82c36162e42c5b09ef2bda3ab359518bb176a91d68250d8`

`scripts/fetch-vendor.sh` downloads these files at the pinned commit, extracts `dist/qt/` from `runtime.zip`, copies licenses, and writes `vendor/chadcn-manifest.json` with the upstream repo, commit, version, each file path, byte size, SHA-256, and license. `scripts/check-vendor.ts` verifies the manifest against the files on disk and fails if `dist/ftlc.wasm` or any file over the size limit is present.

### Size limits

- `shadcn_gallery.wasm` is about 23.6 MB, under GitHub's 50 MB warning threshold and far under the 100 MB hard limit. That is acceptable for this demo.
- Too big: any single vendored file over 50 MB, or a vendored runtime totaling over 60 MB. If a rebuild exceeds that, do not commit it; keep the upstream vendored runtime if it passes, otherwise take the fallback path and leave the oversized file out.
- Do not commit toolchain downloads, chadcn source checkouts, or build directories. Ignore `.tmp/` and `vendor/build/` in the app's `.gitignore`.

## Build script (regenerating the runtime)

`scripts/build-wasm.sh`, run from `apps/chadcn-agent-chat/`, documented in the README:

1. Check for `git`, `python3`, `cmake`, `ninja`, and a C++23 compiler; print install hints (`apt-get install -y cmake ninja-build g++ python3-venv`) instead of installing silently.
2. Clone chadcn into `vendor/build/chadcn` and check out `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814`.
3. Create `vendor/build/venv`, install `aqtinstall==3.3.0`, then run non-interactively:
   - `aqt install-qt linux desktop 6.12.0 linux_gcc_64 -O vendor/build/Qt`
   - `aqt install-qt all_os wasm 6.12.0 wasm_singlethread -O vendor/build/Qt`
4. Clone emsdk into `vendor/build/emsdk`, then `./emsdk install 5.0.5 && ./emsdk activate 5.0.5`.
5. In the chadcn checkout, run `tools/build-qt-wasm.sh` with `QT_WASM_PREFIX=vendor/build/Qt/6.12.0/wasm_singlethread`, `QT_HOST_PATH=vendor/build/Qt/6.12.0/gcc_64`, and `EMSDK=vendor/build/emsdk`. Do not run the full `tools/build-wasm.sh`, which also builds the ftlc WASI compiler that this demo does not ship.
6. Copy `examples/wasm/dist/qt/{shadcn_gallery.wasm,shadcn_gallery.js,qtloader.js}` into `public/chadcn/dist/qt/`, record `"source": "rebuilt"` with the toolchain versions in the manifest, and print sizes and SHA-256 values. Rebuilt hashes may differ from upstream's; that is fine, but the browser check must pass.

The script must not need root if the packages are already present, must not prompt, and must not write outside `apps/chadcn-agent-chat/` except for temporary caches.

## Web shell

- `vite.config.ts`: `base: "./"`, React plugin, `tailwindcss()`, and the `@` alias. Bind the dev server to `127.0.0.1`. Vite serves `.wasm` as `application/wasm`.
- The iframe `src` is `./chadcn/gallery.html#agent-chat`, resolved relative to the page so a static preview under a subpath still works. Use `sandbox="allow-scripts allow-same-origin"` only if the runtime still loads with it; otherwise omit `sandbox`, since the frame is same-origin vendored code. Give the iframe a title, "chadcn Agent Chat".
- **Reload chat** sets the iframe `src` again with a cache-busting query only if needed. **Open Agent Chat** sets the frame location hash to `#agent-chat`.
- Shell theme toggle changes only the shell chrome; it does not try to control chadcn's theme.
- Show a loading hint until the iframe fires `load`, and an error message if the runtime files are missing.
- `server/static.ts`: serves `dist/` on `127.0.0.1:4320` with correct MIME types, including `application/wasm`, and no directory listing outside `dist/`. `bun run start` builds nothing; it serves an existing `dist/`.
- Scripts in `package.json`: `dev` (`vite --host 127.0.0.1`), `build` (`tsc -b && vite build`), `start` (`bun run server/static.ts`), `test` (`bun test`), `vendor` (`bash scripts/fetch-vendor.sh`), `vendor:check` (`bun run scripts/check-vendor.ts`), `wasm:build` (`bash scripts/build-wasm.sh`), `capture` (`bun run scripts/capture.ts`).

## Layout

One page, targeting 1440 × 900 and usable at 1280 × 800:

1. **Header:** "chadcn Agent Chat", badge "Simulated replies · no API key", Reload chat, Open Agent Chat, theme toggle, Open full screen.
2. **Frame:** the chadcn gallery at `#agent-chat`, filling the remaining height.
3. **Side or footer strip:** "Try asking" with chadcn's three suggested prompts as copyable text, a one-line explanation that replies come from chadcn's built-in simulation, and credits.

## File tree

```text
apps/chadcn-agent-chat/
  PLAN.md
  README.md
  package.json
  bun.lock
  bunfig.toml
  .gitignore                  # node_modules, dist, .tmp, vendor/build, .env, .env.*
  components.json
  index.html
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  vite.config.ts
  public/
    chadcn/
      LICENSE
      LICENSES/               # chadcn, shadcn, Werk, Lucide, Geist, and other upstream notices
      gallery.html
      app.js
      demo-agent.js
      services.js
      acp.js
      cpp.js
      landing.css
      layers.svg
      dist/qt/
        qtloader.js
        shadcn_gallery.js
        shadcn_gallery.wasm
  vendor/
    chadcn-manifest.json
  server/
    static.ts
  src/
    main.tsx
    App.tsx
    index.css
    components/ui/            # generated shadcn components
    components/ChatFrame.tsx
    components/ShellHeader.tsx
    components/PromptList.tsx
    fallback/                 # only if the fallback path is taken
    lib/prompts.ts
    lib/vendor-manifest.ts
    lib/utils.ts
  scripts/
    fetch-vendor.sh
    build-wasm.sh
    check-vendor.ts
    capture.ts
  tests/
    vendor.test.ts
    prompts.test.ts
    static.test.ts
  docs/media/
    agent-chat.png
    walkthrough.webm
    fallback/                 # only if the fallback path is taken: credited chadcn captures
```

## Tests and build check

Run from `apps/chadcn-agent-chat/`.

`bun test` covers:

- Vendor manifest: every listed file exists, sizes and SHA-256 values match, `shadcn_gallery.wasm` starts with the WebAssembly magic bytes `\0asm`, no file exceeds 50 MB, the vendored total stays under 60 MB, and `dist/ftlc.wasm` is absent. In the fallback path without WASM, test that the manifest records the fallback instead.
- License files: `public/chadcn/LICENSE` and the upstream `LICENSES/` notices are present.
- Prompt list: the three suggested prompts are non-empty and match the text chadcn shows.
- Static server: serves `.wasm` as `application/wasm`, serves `gallery.html`, returns 404 for missing files, and rejects paths that escape `dist/`.

`bun run build` must pass. Then run `bun run start` and open the production build in a browser: the framed Agent Chat must load, and there must be no console errors other than the expected `/api/agents` 404. Also confirm `bun run dev` works after a clean `bun install` without any C++ toolchain.

## Validation and media

- **Screenshot:** `apps/chadcn-agent-chat/docs/media/agent-chat.png`, at least 1280 px wide, showing the shell header and the framed Agent Chat with a simulated reply visible.
- **Video:** `apps/chadcn-agent-chat/docs/media/walkthrough.webm`, about 30–60 seconds. Show the page loading, choosing "Simulated agent", sending one or two prompts (for example the folder question and the clock prompt), the streamed simulated reply, Reload chat, and the shell theme toggle, using real pointer and keyboard input.
- Fallback path: the screenshot and video show the comparison gallery, with chadcn captures visibly credited.
- Review both files before committing. Attach both to the PR body. Keep the video under about 10 MB.

## README requirements

`apps/chadcn-agent-chat/README.md` documents:

- What the demo shows, and that all replies are chadcn's built-in simulation with no API key and no real agent.
- Which path was taken (vendored WASM, rebuilt WASM, or fallback gallery) and the checkpoint result.
- Setup and run: `bun install && bun run dev`, plus `bun test`, `bun run build`, `bun run start`, `bun run vendor:check`, and `bun run capture`.
- The 72-hour `bunfig.toml` guard.
- Where the vendored runtime comes from (repo, commit, version, sizes, hashes) and how to regenerate it with `bun run wasm:build`, including required system packages and pinned toolchain versions.
- Licenses: credit chadcn (Jason Kneen, MIT) and shadcn/ui, point to `public/chadcn/LICENSE` and `public/chadcn/LICENSES/`, and note that the WebAssembly binary includes Qt 6.12.0, which is available under LGPL-3.0, GPL, or commercial terms; link to Qt's licensing page and to the Qt 6.12.0 source, and link to the chadcn source and build script as the way to rebuild. Note that this is an independent demo, not affiliated with chadcn, shadcn/ui, or Qt.
- The expected `/api/agents` 404 in the browser console when no agent bridge is running.
- Embedded screenshot.
- Do not edit the root README.

## Safety

- Simulated replies only. Do not install, start, or connect to chadcn's ACP bridge, Claude Code, Codex, or any agent, and do not add API keys.
- Vendor only the pinned upstream files, verify their hashes, and do not modify them.
- Never commit secrets, tokens, `.env` files, or local machine paths.
- Bind dev and static servers to `127.0.0.1`.
- The build script downloads only from GitHub (chadcn, emsdk), the Qt download mirrors through aqtinstall, and PyPI (aqtinstall).

## Deferred items

- Rebuilding a smaller Agent Chat-only WebAssembly target instead of the full gallery.
- Shipping C++ Studio's in-browser compiler.
- A control that switches the framed gallery to other chadcn pages.
- Automated browser tests of the Qt canvas.
