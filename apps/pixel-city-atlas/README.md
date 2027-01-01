# Pixel My Block

Pixel My Block is a single-user demo of Pixel City Atlas. Type a neighborhood or landmark and the page builds a street plan in the skill's JSON format, then renders it as an explorable isometric pixel city. The default path is a deterministic offline generator. No API key is required.

Generated cities are artistic interpretations. Public landmarks inspire the scene title and centerpiece; the shops are fictional. The demo does not geocode, download map tiles, or use the browser's location.

![Pixel My Block showing a generated city and an open shop card](docs/media/pixel-my-block.png)

## What it shows

- A search box, preset buttons, a large city view, and a side panel of shops plus the street-plan JSON.
- Four generated presets: Empire State Building, Shibuya Crossing, Eiffel Tower, and Fictional Maple Square.
- The original Luna Cinema and Tidewick samples, unchanged.
- Pan, zoom, Day/Dusk, follow a commuter, clickable shops, pause/resume, and downloads for JSON and standalone HTML.

Unknown places fall back to Luna Cinema with a notice. **Make an imaginary block** hashes the typed text into a deterministic fictional neighborhood labeled as entirely fictional.

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5176.

Other scripts:

```bash
bun test
bun run build
bun run start
bun run vendor:check
bun run capture
```

- `bun run dev` starts the Bun API on `127.0.0.1:4321` and Vite on `127.0.0.1:5176`.
- `bun run start` serves the production build and the same API on `127.0.0.1:4321`. Run `bun run build` first.
- `bun test` covers scene validation, generation, HTML assembly, the vendor manifest, and the mocked live-model server.
- `bun run vendor:check` verifies the vendored Pixel City Atlas files against `vendor/manifest.json`.
- `bun run capture` records `docs/media/pixel-my-block.png` and `docs/media/walkthrough.webm`. Start `bun run start` first, or set `CAPTURE_URL`.

A static host can serve `dist/` without the API. Offline static use does not include live generation. The page hides live mode when `/api/status` is missing.

## Scene JSON

Generated scenes use the upstream Studio plan format directly:

- `engine`: `"studio"`
- `title`, `lang`, `seed`, `bounds`, street and transit labels
- `places`: fictional stops with `id`, `name`, `at`, `aim`, `fiction: true`, and `signature`
- `start`: the opening place

This demo adds one namespaced extension, `pixelMyBlock`, which upstream validation ignores:

- `subject`: what public landmark or fictional name inspired the scene
- `blocks`: occupied 736-unit grid cells, signs, colors, and landmark kinds
- `commuter`: a closed sidewalk loop for the person the Follow button tracks

The two bundled samples, Luna Cinema and Tidewick, are accepted only as exact copies of the vendored files.

## Optional live mode

Live mode stays off unless both server environment variables are nonempty:

```bash
OPENROUTER_API_KEY=your-key-here
PIXEL_CITY_MODEL=your-model-id
```

There is no key field in the UI. The page always starts offline. When the server reports that live mode is available, **Use live model** appears. Enabling it and submitting a place sends only that typed name to OpenRouter and may incur usage charges. The model is asked for a compact fictional neighborhood description. App code then builds the coordinates and routes, and the shared validator checks the result. Failed live requests keep the current city and offer **Use offline generator**.

Do not put the key in a `VITE_` variable, commit a `.env` file, or send the key to the browser.

## 72-hour install guard

`bunfig.toml` sets `minimumReleaseAge = 259200` (3 days). Bun refuses package versions published more recently than that. This app adds no release-age exclusions.

## Credits

Pixel City Atlas is by DanisFabric, MIT licensed, vendored at commit [`bd474ef161b18955574a7a60674da7ca4fe59f30`](https://github.com/DanisFabric/pixel-city-atlas/tree/bd474ef161b18955574a7a60674da7ca4fe59f30). The Studio renderer, Luna Cinema sample, Tidewick sample, `LICENSE`, and `NB3-LICENSES.txt` are copied unmodified under `vendor/pixel-city-atlas/`.

NB3 Pixel Craft is by cayden970207 and contributors. The bundled notices are mainly CC0 pictures and MIT code; the full notice file is kept in the repository, in `dist/licenses/`, and in downloaded HTML.

This is an independent demo. It is not affiliated with DanisFabric or NB3 Pixel Craft.
