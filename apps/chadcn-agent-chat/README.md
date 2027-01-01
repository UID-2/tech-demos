# chadcn Agent Chat

This demo frames chadcn's Agent Chat, a shadcn-style AI chat written in C++23 with Qt Widgets, running in the browser as WebAssembly. A small React shell adds a header, a few controls, and chadcn's suggested prompts around the real gallery page.

All replies are chadcn's built-in simulation. The demo needs no API key, no agent login, and no C++ toolchain to run. It does not start Claude Code, Codex, `agent acp`, or chadcn's ACP bridge.

This is an independent demo. It is not affiliated with chadcn, shadcn/ui, or Qt.

## Checkpoint result

**Path taken: vendored WASM.**

On 2026-12-31 the go/no-go checkpoint fetched chadcn 0.1.1 at commit `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814`, verified the pinned SHA-256 values, and opened `gallery.html#agent-chat` in headless Chrome:

- Agent Chat rendered.
- **Simulated agent** (`Local simulation · No account needed`) could be chosen.
- The prompt `What is in this folder? Answer with a table.` produced the simulated table reply (`This is a simulated workspace. No local files were read.`).
- The only browser console errors were the expected `/api/agents` 404 responses. That 404 is what makes chadcn fall back to the simulated agent when no local bridge is running.

Vendored runtime hashes:

| File | Bytes | SHA-256 |
| --- | --- | --- |
| `shadcn_gallery.wasm` | 23,619,962 | `269e7484a17a6d6bca51ac6b84de62f30a8a508eb8d11aa7eb513aee8a6ecd97` |
| `shadcn_gallery.js` | 238,810 | `81ae583bd7540b582e69c56d892a11a6cc0377332c63798582bc8044033bee2c` |
| `qtloader.js` | 13,775 | `a8b2aabe5b81d2e3c82c36162e42c5b09ef2bda3ab359518bb176a91d68250d8` |

The vendored tree is about 23.9 MB, under the 50 MB per-file and 60 MB total limits. `dist/ftlc.wasm` (C++ Studio's in-browser compiler) is not shipped.

The rebuilt-WASM path and the fallback comparison gallery were not used.

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173.

Other scripts:

```bash
bun test
bun run build
bun run start
bun run vendor
bun run vendor:check
bun run wasm:build
bun run capture
```

- `bun run dev` serves the shell and the vendored runtime on `127.0.0.1`.
- `bun run start` serves an existing `dist/` on `127.0.0.1:4320`. Run `bun run build` first.
- `bun test` checks the vendor manifest, license files, prompt list, and static server.
- `bun run vendor` re-downloads the pinned upstream runtime.
- `bun run vendor:check` verifies hashes, sizes, licenses, and that `ftlc.wasm` is absent.
- `bun run capture` records `docs/media/agent-chat.png` and `docs/media/walkthrough.webm`. Start `bun run start` first, or set `CAPTURE_URL`.

Choose **Simulated agent** inside the framed chat, then send one of the prompts under **Try asking**. The shell cannot type into the Qt canvas, so the prompts are copyable text.

## 72-hour install guard

`bunfig.toml` sets `minimumReleaseAge = 259200` (3 days). Bun will refuse package versions published more recently than that. Do not lower the limit or add exclusions.

## Vendored runtime

The browser runtime comes from [jasonkneen/chadcn](https://github.com/jasonkneen/chadcn) version 0.1.1 at commit `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814`. Gallery HTML, JS, and CSS are copied from `examples/wasm/`. The Qt files come from `deploy/runtime.zip`. Licenses are copied from `LICENSE` and `LICENSES/`. `vendor/chadcn-manifest.json` records each file's path, size, and SHA-256.

The files are vendored unmodified under `public/chadcn/`.

## Regenerating the runtime

`bun run wasm:build` rebuilds the Qt gallery from the same pinned commit. It does not need root if the packages below are already installed, and it does not prompt.

Required system packages:

```bash
sudo apt-get install -y cmake ninja-build g++ python3-venv git
```

Pinned toolchain:

| Tool | Version |
| --- | --- |
| chadcn | 0.1.1 at `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814` |
| Qt host (`linux_gcc_64`) | 6.12.0 |
| Qt `wasm_singlethread` | 6.12.0 |
| Emscripten | 5.0.5 |
| aqtinstall | 3.3.0 |

The script clones chadcn and emsdk into `vendor/build/`, installs the Qt kits with aqtinstall, runs chadcn's `tools/build-qt-wasm.sh` (not the full `tools/build-wasm.sh`, which also builds the ftlc compiler), and copies `shadcn_gallery.wasm`, `shadcn_gallery.js`, and `qtloader.js` into `public/chadcn/dist/qt/`. Rebuilt hashes may differ from upstream's. After a rebuild, run the same browser check: Agent Chat should offer **Simulated agent** and answer with a simulated reply.

Allow about 90 minutes for toolchain download and compile. Do not commit `vendor/build/` or `.tmp/`.

## Licenses

- chadcn is MIT. See [`public/chadcn/LICENSE`](public/chadcn/LICENSE) (copyright 2026 shadcn-cpp contributors) and [`public/chadcn/LICENSES/`](public/chadcn/LICENSES/), including [`chadcn-MIT.txt`](public/chadcn/LICENSES/chadcn-MIT.txt) (copyright 2026 Jason Kneen). Third-party notices for shadcn, Werk, Lucide, Geist, Tailwind CSS, and UI Components live in the same folder.
- The shell uses [shadcn/ui](https://ui.shadcn.com) (MIT) with the minimalist Lyra preset.
- The WebAssembly binary includes Qt 6.12.0, which is available under LGPL-3.0, GPL, or commercial terms. This demo uses Qt 6.12.0 under LGPL-3.0. See [`public/chadcn/QT-LGPL.md`](public/chadcn/QT-LGPL.md), [`LGPL-3.0.txt`](public/chadcn/LICENSES/LGPL-3.0.txt), [`GPL-3.0.txt`](public/chadcn/LICENSES/GPL-3.0.txt), [Qt licensing](https://www.qt.io/licensing/), and the [Qt 6.12.0 source](https://download.qt.io/archive/qt/6.12/6.12.0/single/). Rebuild from the [chadcn source](https://github.com/jasonkneen/chadcn/tree/ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814) with `tools/build-qt-wasm.sh`, or with `bun run wasm:build` in this app. Relinking material that would exceed the static host's 25 MiB file limit is published with this source tree. Reverse engineering for debugging modifications of the LGPL library is permitted.

## Browser console

When no agent bridge is running, the framed gallery requests `/api/agents` and the static server returns 404. That error is expected. chadcn then offers the simulated agent.

## Screenshot

![chadcn Agent Chat with a simulated reply](docs/media/agent-chat.png)
