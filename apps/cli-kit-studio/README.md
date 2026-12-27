# CLI kit Terminal Studio

A one-page studio for [CLI kit](https://github.com/benjilx/cli-kit): 24 loading states and 23 agent spinners drawn only from typed characters. Every frame on screen comes from the real upstream `bars.js`, `spinners.js`, and `spinners.json`. There is no mock mode.

## Run

```bash
cd apps/cli-kit-studio
bun install
bun run dev
```

Open the printed local URL. No API keys, no backend, and no network beyond the Vite server.

```bash
bun test
bun run build
bun run preview
```

## What the studio does

- Live galleries of all 24 loading states and all 23 agent spinners. Click a row to inspect it.
- Inspector: play/pause, progress scrubber, speed, width (20 to 60, default 26), and a preview-loop toggle so bar finales (`fuse`, `bowling`, `lights`, `barcode`) can show. Spinners have play/pause, speed, and an editable detail.
- **Simulated agent run**: presets, editable steps, run/pause/resume/reset, speed, and scrollback with `✔  <text>` finish lines. This is a simulation drawn with the real frames. It does not call a model or run a shell.
- Terminal themes: Dark, Light, Green phosphor, Amber. Themes change colours only.
- Snippet panel: Node, Python, Plop, and Shell tabs, one-click Copy, README install lines, and **Copy run as script**.

The badge reads **Real · CLI kit af424c5** after the vendored files load. If they fail, the page shows an error.

## Vendoring

CLI kit is not on npm or PyPI. The npm package named `cli-kit` is an unrelated Axway library. This app vendors the upstream files by hand from commit `af424c59ac1aa477bceca888d74da52eae301af9`:

- `public/cli-kit/bars.js`
- `public/cli-kit/spinners.js`
- `public/cli-kit/spinners.json`
- `public/cli-kit/LICENSE`

Hashes are recorded in `public/cli-kit/VENDOR.md`. The files are not edited, bundled, or imported from `src/`. Preview GIFs are not vendored.

## Browser loading

`index.html` loads classic scripts in this order:

1. `/cli-kit/bars.js` — sets `window.BARS`, `window.BAR_RUN`, and `window.barAt`
2. `/cli-kit/cjs-shim.js` — first-party `window.require`, `window.module`, and a stub `window.process`
3. `/cli-kit/spinners.js` — CommonJS spinner frames
4. `/cli-kit/cjs-capture.js` — saves `module.exports` as `window.CliKitSpinners`

The studio draws bars with `window.BARS[name](p, w, f, h)` and spinners with `window.CliKitSpinners.frame(name, ms)`. It uses `window.barAt` for upstream preview timing. It never calls upstream `spin()` or `track()` in the browser.

## Fonts

The terminal stack is `"Cascadia Code", "DejaVu Sans Mono", "DejaVu Sans", monospace`. Cascadia Code covers braille, blocks, box drawing, and `♥`. `♡`, `✔`, and `✘` fall back to DejaVu Sans Mono, which is still monospace. DejaVu Sans is the last-resort fallback.

## License

CLI kit by Ben Gordon (@benjix), MIT · vendored at af424c5. See `public/cli-kit/LICENSE`.
