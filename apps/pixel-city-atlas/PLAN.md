# PLAN: Pixel My Block (apps/pixel-city-atlas/)

- **Date planned:** 2027-01-01
- **Source post:** [DanisFabric announcing Pixel City Atlas](https://x.com/danis_fabric/status/2138845697621495977) (bookmark id 2138845697621495977).
- **Upstream:** [DanisFabric/pixel-city-atlas](https://github.com/DanisFabric/pixel-city-atlas), MIT, Copyright (c) 2026-2027 DanisFabric, pinned to commit bd474ef161b18955574a7a60674da7ca4fe59f30.

## Goal

For a single user, Pixel My Block demonstrates Pixel City Atlas's offline isometric pixel renderer. It works when bun install && bun run dev opens a page where the user types a neighborhood or landmark, receives a street plan in the skill's JSON format, and explores the resulting isometric city, switching between day and dusk, following a commuter, and clicking shops, without an API key.

## MVP + outs

### MVP

- One page with a search box for a neighborhood or landmark, preset buttons, a large city view, and a collapsible panel showing the generated street plan JSON.
- Four generated presets plus the original Luna Cinema and Tidewick waterfront scenes.
- Deterministic offline generator by default; optional live model only when a server-side environment key is configured.
- Pan, zoom, Day/Dusk toggle, follow a designated commuter, clickable shops with a details card, and pause/resume.
- Download the current street plan as JSON and the current city as a standalone offline HTML file.

### Outs

- Authentication, accounts, multi-user editing, persistence across reloads, extra pages, and deployment.
- Live geocoding, map tiles, OpenStreetMap downloads, browser geolocation, and any real user location.
- Geographically accurate reconstruction of real neighborhoods. Generated scenes are labeled artistic interpretations.
- NB3 tool installation, custom sprite imports, audio, and executing model-generated code.

## Task list

- [ ] Create apps/pixel-city-atlas/bunfig.toml **before any install**, including before scaffolding:

  ```toml
  [install]
  minimumReleaseAge = 259200
  ```

- [ ] From apps/pixel-city-atlas/, run bunx create-vite@9.4.2 ./scaffold-tmp --template react-ts. If that fails with a release-age error, retry with bun x --minimum-release-age 259200 create-vite@9.4.2 ./scaffold-tmp --template react-ts. Decline any offer to install now. Move generated files, including hidden files, into apps/pixel-city-atlas/, keeping PLAN.md and bunfig.toml. Set the package name to pixel-city-atlas and remove unused scaffold demo files and width-constraining CSS.
- [ ] Pin every dependency to an exact version listed below and run bun install. Commit bun.lock.
- [ ] Vendor the pinned upstream Studio renderer and samples, write the manifest, and confirm Luna Cinema renders in headless Chrome before building the rest of the app.
- [ ] Add Tailwind 4 and the @ alias: "@/*" to ["./src/*"] in tsconfig.app.json, without baseUrl. Vite: base "./", React plugin, tailwindcss(). Initialize shadcn/ui with the locally installed CLI: ./node_modules/.bin/shadcn init -t vite -b radix -p lyra -y. Add badge, button, card, input, separator, toggle-group, and scroll-area. Pin any additional dependencies that shadcn installs to exact versions at least 72 hours old.
- [ ] Implement the scene schema, validator, presets, and offline generator.
- [ ] Implement the browser assembler and iframe bridge, then the interaction controls and shop card.
- [ ] Implement downloads and the optional live-model server.
- [ ] Add the critical bun test tests; run bun test and bun run build.
- [ ] Write apps/pixel-city-atlas/README.md, capture the screenshot and video, and open one PR.

## Stack with rationale

- **Scaffold:** official Vite + React + TypeScript, bunx create-vite@9.4.2 ./scaffold-tmp --template react-ts.
- **Runtime:** Bun only. Vite serves development assets; Bun.serve handles the optional model API and serves the production build.
- **UI:** shadcn/ui minimalist preset (Radix, Lyra) with Tailwind 4 for the surrounding controls.
- **Renderer:** vendor the upstream Studio Canvas 2D renderer rather than reimplement it. It already provides detailed pixel art, lighting, people, traffic, doors, and ferries.
- **Validation:** a small TypeScript validator shared by presets, generated scenes, and live-model output; no extra validation dependency.
- **Tests:** bun test for critical logic only.
- **Media:** Playwright 1.66.1.

Versions checked on npm on 2027-01-01. Every version below is the current latest release and is at least 72 hours old.

| Package | Version | Published (UTC date) |
| --- | --- | --- |
| create-vite (scaffold only) | 9.4.2 | 2026-12-21 |
| react | 19.3.1 | 2026-10-14 |
| react-dom | 19.3.1 | 2026-10-14 |
| vite | 8.4.6 | 2026-12-24 |
| @vitejs/plugin-react | 6.4.0 | 2026-12-22 |
| typescript | 7.1.2 | 2026-12-17 |
| tailwindcss, @tailwindcss/vite | 4.3.5 | 2026-11-06 |
| shadcn | 4.24.1 | 2026-12-04 |
| radix-ui | 1.10.1 | 2026-12-27 |
| @phosphor-icons/react | 2.1.10 | 2025-05-22 |
| class-variance-authority | 0.7.1 | 2024-11-26 |
| cn | 0.5.2 | 2026-11-02 |
| tw-animate-css | 1.5.0 | 2026-12-15 |
| @types/bun | 1.5.0 | 2026-12-19 |
| @types/react | 19.3.4 | 2026-12-14 |
| @types/react-dom | 19.3.0 | 2026-09-09 |
| @types/node | 26.6.12 | 2026-12-10 |
| playwright | 1.66.1 | 2026-12-17 |

Avoid packages newer than 72 hours. Add no release-age exclusions. If an install is blocked by minimumReleaseAge, pin the newest compatible version older than 72 hours and retry. Never lower or remove the limit. Only if no compatible older version exists may a package be added to minimumReleaseAgeExcludes, with its version, publish time, and reason documented in the app README.

## Verified upstream facts

- The repository root is the skill: SKILL.md, scripts/atlas.py, assets/{studio,block,waterfront}/, references/, and agents/openai.yaml. Studio is the current renderer; block and waterfront are legacy compact engines.
- A city consists of a plan.json street plan and a scene.js file defining paintCity(sites) and animateCity(t, sites, actors). The JSON alone does not define the buildings; scene.js does.
- scripts/atlas.py build inlines const PLAN=... and the Studio modules into shell.html at <!--ATLAS-->, in this order: art, pixel, people, trees, buildings, vehicles, streets, doors, water, depth, wildlife, cruise, spill, district, scene, world, engine, routes, controls.
- The result is one self-contained Canvas 2D HTML file of about 547 KB. Projection is [a-b, (a+b)/2-z]. The world is baked once and split into 512-pixel tiles.
- District.block(i,j,paint) builds a 736-unit block starting at [736*i,736*j], with roads, paving, traffic, lamps, and pedestrians. Buildings.building and Buildings.office draw buildings and register shop doors.
- The Studio controls expose window.atlas.seek(id,time,mood,zoom,camera?), state(), and inspect(). Moods are 0 day, 1 dusk, 2 night. seek also pauses the scene. Native clicks on pedestrians follow them; native clicks on doors open them.
- Bundled examples: Tidewick (assets/studio/), Lantern Row (assets/block/), Canal Walk (assets/waterfront/), and Luna Cinema. Luna Cinema is references/cinema-plan.json plus references/cinema-example.js, copied over a Studio project's plan.json and scene.js.
- Planning probe: Luna Cinema, Tidewick, and a small data-driven custom scene all rendered offline in headless Chrome at day and dusk, the Follow button worked, and there were no console errors or external requests.

## Vendored renderer

- scripts/fetch-vendor.ts downloads raw files from https://raw.githubusercontent.com/DanisFabric/pixel-city-atlas/bd474ef161b18955574a7a60674da7ca4fe59f30/ and commits them unmodified under vendor/pixel-city-atlas/:
  - every assets/studio/*.js file, assets/studio/shell.html, assets/studio/plan.json, and assets/studio/NB3-LICENSES.txt (about 556 KB total);
  - references/cinema-plan.json and references/cinema-example.js;
  - LICENSE, copied unchanged to vendor/pixel-city-atlas/LICENSE.
- Write vendor/manifest.json with the repository, pinned commit, each upstream path, local path, byte size, and SHA-256. Expected values: LICENSE d946764d6cc179a6291bdb2bb2cdfff82b41a9a842c5013bea49a4eb1f692ca5; cinema-plan.json 0e05f21defe9e70b59923af7aee7d35bb38093ca3c98cb6d8d3eb16ebaff6bce; cinema-example.js 56ae1067601e4aa13d1b8575fd38c4a6b9ba697fd85adbf57f0d78680c48a5e7; art.js 18e1c760dfba0ad744f6293497b03f7edc485d55eee40bf4dd49ff589c2dcba5; engine.js 01ab100fc7099d4adf579cdcb08b336efb0d2b7a616a0b9341f0ea551580f509.
- Do not vendor legacy engines, upstream photos/GIFs, documentation images, or NB3 installer scripts. Do not run nb3.py or install NB3.
- Retain the MIT notice and NB3 notices in the repository, in the distributed build (copy them to dist/licenses/), and as comments in every assembled HTML download. NB3 bundled materials are mainly CC0 pictures and MIT code; preserve the full notice file.
- Normal installs, tests, development, and builds use the committed vendor files and need neither GitHub nor Python.

## Scene schema

Generated scenes use the upstream Studio plan format directly, without a wrapper, so upstream atlas.py check and atlas.py build accept the JSON when combined with the matching scene.js.

- engine: "studio".
- title: nonempty string, at most 80 characters; lang: "en".
- seed: integer from 0 to 2147483647.
- bounds: fixed generated value [-2048, 512, 4096, 2560], the same as Luna Cinema. Upstream requires integer [left, top, width, height], Studio width and height multiples of 512, and at most 16 million pixels.
- street, avenue: short uppercase street labels. busLabel, busLine: transit labels. taxiColor: optional RGB integer.
- start: id of the opening place.
- places: 3–9 objects, each with:
  - id: unique lowercase slug;
  - name: display name;
  - at: [a,b,z], unique ground position, z >= 0;
  - aim: [dx,dy], camera offset;
  - fiction: true for fictional shops and for artistic depictions;
  - signature: short description, shown as the shop or landmark details.
- Upstream also supports real places with geo:[latitude,longitude], sources, and observed instead of fiction:true. A place cannot be both fictional and geolocated. The app does not need geographic coordinates; it generates fiction:true places and names inspired public landmarks only in the title and description.
- Optional upstream routes entries have name, expected, and stops (lists of place ids).

Generated documents add one namespaced extension, pixelMyBlock, ignored by upstream validation:

- subject: {kind:"preset"|"imaginary"|"live", inspiredBy:string, source?:string} describing what public landmark inspired the scene.
- blocks: 6–9 objects, one per occupied grid cell:
  - i, j: integers from 0 to 4, unique pairs;
  - kind: "shops" | "landmark" | "plaza";
  - place: corresponding place id;
  - sign: short uppercase sign, 1–8 characters from A–Z, 0–9, and spaces;
  - floors: integer 1–3;
  - wall, trim: RGB integers;
  - landmark: optional "deco" | "neon" | "station" | "lattice" | "market", required for landmark blocks.
- commuter: {name:string, nodes:[[seconds,a,b,z],...]}. At least three nodes, strictly increasing times, first and last positions equal, and every segment on a sidewalk. Street coordinates use the 736-unit grid.

Validation checks finite numbers, integer fields, ranges, unique ids and anchors, enum values, matching block/place references, route consistency, and that both the anchor and the camera target lie inside bounds. Reject unknown fields in generated and live documents and documents larger than 32 KB. The two bundled sample documents are accepted only through an exact match to the vendored samples.

Example excerpt:

```json
{
  "engine": "studio",
  "title": "Empire State Building",
  "lang": "en",
  "seed": 1931,
  "bounds": [-2048, 512, 4096, 2560],
  "street": "FIFTH",
  "avenue": "34TH",
  "busLabel": "CITY",
  "busLine": "4",
  "start": "landmark",
  "places": [
    {"id":"landmark","name":"Empire State Building","at":[1722,2046,4],"aim":[0,-180],"fiction":true,"signature":"An artistic interpretation of a stepped Art Deco tower"},
    {"id":"shop-1","name":"Corner Café","at":[986,2046,4],"aim":[0,-80],"fiction":true,"signature":"A fictional café with a striped awning"},
    {"id":"shop-2","name":"Lantern Books","at":[1722,1310,4],"aim":[0,-80],"fiction":true,"signature":"A fictional independent bookshop"}
  ],
  "pixelMyBlock": {
    "subject": {"kind":"preset","inspiredBy":"Empire State Building, New York"},
    "blocks": [],
    "commuter": {"name":"Alex","nodes":[]}
  }
}
```

The implementation must populate every block and the commuter route; the empty arrays above are only to shorten the example. Derive each place's at from its building's actual front position rather than copying these illustrative coordinates.

## Offline generator and presets

- Normalize input with NFKC, trimming, case folding, accent removal, and collapsed whitespace. Match preset ids, names, and aliases exactly first, then match whole-word aliases.
- Presets:
  1. **Empire State Building** (aliases: Empire State, Midtown Manhattan, Manhattan, New York, NYC): stepped Art Deco centerpiece, warm stone and brick buildings, yellow taxis; streets named Fifth Avenue and West 34th Street for context.
  2. **Shibuya Crossing** (aliases: Shibuya, Hachiko, Hachikō, Scramble Crossing, Tokyo): dense colorful shopfronts, neon signs, and a central plaza; artistic left-hand traffic via Street.data.leftTraffic .
  3. **Eiffel Tower** (aliases: Eiffel, Paris, Champ de Mars): a stylized lattice tower built from Pixel.line and Pixel.box, cream buildings, tiled roofs, cafés, and a tree-filled plaza. Keep the tower within the camera bounds.
  4. **Fictional Maple Square** (aliases: Maple Square, Maple): low brick and pastel shops, a fountain plaza, and a bakery, bookshop, and café.
- Sample buttons also open **Luna Cinema** (aliases: Luna, Luna Street, Luna Cinema) and **Tidewick** (aliases: Tidewick, West Pier), using the original scenes unchanged.
- Initial view: Empire State Building.
- For generated presets, place the landmark at block (2,2) and fill neighboring blocks with at least four distinct fictional shops and one plaza. Fill the surrounding area with District.row background blocks, as Luna Cinema does.
- Derive secondary choices (colors, floors, shop order) from a small deterministic PRNG using the preset seed. Never mutate preset definitions.
- Create a designated commuter loop along sidewalks within the opening block, with a short pause, using routeWalker format. Use verified sidewalk coordinates near relative 116 or 602 and check visually that the person is not hidden by buildings.
- Empty input: show an inline message and keep the current city. Input over 100 characters: reject with an inline message.
- Unrecognized input: show the **Luna Cinema** fallback and a notice that the offline demo does not know that place. Offer a button, "Make an imaginary block", which hashes the normalized text into a seed and generates a deterministic fictional neighborhood titled with the user's text. Label it entirely fictional.
- Show a persistent label under the city title: "Artistic interpretation" for public-landmark presets, "Fictional scene" for fictional scenes, and the generation source (offline, sample, fallback, or live model).

## Optional live model

- Live mode is disabled unless the server-side environment variable OPENROUTER_API_KEY is nonempty. Also require PIXEL_CITY_MODEL naming the model. There is no key entry in the UI.
- bun run dev runs scripts/dev.ts, starting the Bun API on 127.0.0.1:4321 and Vite on 127.0.0.1:5176 with strict ports and an /api proxy. Stop both when either exits. bun run start serves dist/ and the same API on 127.0.0.1:4321.
- GET /api/status returns only {liveAvailable:boolean}. If the endpoint is absent on a static host, hide live mode quietly. Resolve API URLs from the current page; document that offline static use does not include the API.
- The page always starts offline. When available, the user may explicitly enable "Use live model". Only then does submitting a place call POST /api/generate with {query}.
- The server sends only that query to https://openrouter.ai/api/v1/chat/completions with the configured model. Ask the model to return JSON only, describing a small fictionalized neighborhood or a public landmark: title, theme, street labels, a landmark type, and 4–8 fictional shops with signs, colors, floors, and short descriptions.
- Instruct the model not to locate private homes or people and to use only fictional or public landmark information.
- Validate the model's compact response, then pass it through the same deterministic layout function used by presets, so coordinates and routes are always constructed by app code. Validate the resulting scene with the shared validator.
- Use a 20-second timeout, one request at a time, and ignore stale responses after another selection. Parse plain JSON or a single Markdown code fence. On failure, keep the current city and offer "Use offline generator"; never silently retry the live request.
- Test live mode only with mocked fetch responses.

## Rendering approach

- Use the vendored Studio renderer. Add trusted app-owned source files instead of editing vendored files:
  - src/render/generated-scene.js defines paintCity and animateCity for generated plans by reading PLAN.pixelMyBlock.
  - src/render/bridge.js runs after controls.js and adds camera, mood, follow, and shop hooks.
- src/render/assemble.ts imports the vendored files as raw text and builds a complete HTML string, mirroring atlas.py: shell.html, one classic inline script in strict mode, const PLAN, modules in upstream order, and the bridge. Escape <, U+2028, and U+2029 in serialized JSON as Unicode escapes, and escape closing script tags in code as upstream does.
- Select the scene code by scene kind: generated-scene.js, the original cinema-example.js, or the original Studio scene.js. Never accept scene code from the user or the model.
- Draw generated blocks with District.block. In each shop block put taller or rear buildings at the back and two shops along the front, with front walls at relative b=574 so upstream linkDoors keeps their entrances. Landmark blocks draw their landmark behind a registered shopfront or entrance so the landmark remains clickable. Plazas use Street.fountain, trees, and benches.
- Normalize painted signs to the pixel font's uppercase ASCII characters; the HTML details card shows the full original name. Limit sign length so text fits the storefront.
- Replace background shop names that would suggest another location, and clear unused transit labels or set them to generic values.
- Render each city in an iframe with srcDoc and title "Pixel city". The upstream scripts use shared global declarations, so a fresh iframe per city keeps them isolated. Use sandbox="allow-scripts allow-same-origin" for this trusted local content, and add a Content Security Policy meta tag allowing only inline scripts and styles and data/blob images, with no network connections. Bind communication to postMessage.
- When changing cities, remove the previous iframe and create a new one to release its world buffers. Show a loading state until the bridge reports ready. If rendering fails or does not become ready within 15 seconds, show an error and a button to open Luna Cinema; avoid an automatic fallback loop.
- The bridge checks message event.source against window.parent. The parent checks event.source against the current iframe's contentWindow and validates message types. Use a per-load scene token and ignore messages from previous scenes.
- Hide the iframe's duplicate header and navigation with a small CSS addition, retaining those DOM elements because upstream controls need them. Downloaded standalone HTML keeps the native upstream controls. The bridge must also work when the HTML is opened directly as a file.
- Preserve the selected Day/Dusk mode across city changes by sending it when the new scene is ready.
- Vite uses base "./" so the production build works under a subpath.

## Interactions

Layout: header with the app name, mode badge, and search form; preset row; main city view; side panel with shop list and collapsible street-plan JSON. Target 1440×900, usable at 1280×800, and stack panels on narrow screens.

- **Explore:** drag or use arrow keys inside the focused scene to pan; scroll or use zoom buttons to zoom. "Reset view" returns to the opening place.
- **Day/Dusk:** a two-option toggle sends the mood directly to the renderer and sets dirty without changing the paused state. Do not use atlas.seek for this, because it pauses playback.
- **Follow commuter:** generated scenes draw one commuter with routeWalker('commuter', ...), whose walker key is route:commuter. The bridge calls follow('route:commuter'). For the unmodified samples, follow Luna Cinema's existing route:poster walker or Tidewick's existing route:errands walker. Verify in the browser that each stays visible for its whole loop. Users can also click any pedestrian to follow that person.
- **Stop following:** use the toggle, drag the map, or press Escape to release the camera.
- **Clickable shops:** the bridge extends touch so a click within a recorded shop footprint or on the visible building opens that shop and triggers its door with touchDoor when a door exists. Prefer a pedestrian if the click is directly on one. Keep native behavior for water and ferries. Send the selected place id to the parent, which shows a card with the shop name, description, and "Fictional shop" or landmark label.
  - For generated scenes, record each block's building rectangles during paintCity and test the projected facade area. For bundled samples, map clicks near the sample's door positions and place anchors: Luna Cinema, Exit Arcade, Record Shop; Tidewick's Market and other named places.
  - The side panel lists the same places as accessible buttons. Selecting one moves the camera there while preserving mood and pause state, and opens its card.
- **Pause/resume:** toggle animation. Respect prefers-reduced-motion, which upstream already uses to start paused.
- **Downloads:** "Download JSON" saves the current plan; "Download offline HTML" saves the self-contained assembled page with license comments.
- Show loading, fallback, validation, and live-error messages in an accessible status region.

## File tree

```text
apps/pixel-city-atlas/
  PLAN.md
  README.md
  package.json
  bunfig.toml
  bun.lock
  .gitignore
  index.html
  vite.config.ts
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  tsconfig.server.json
  components.json
  vendor/
    manifest.json
    pixel-city-atlas/
      LICENSE
      assets/studio/            # all upstream .js files, shell.html, plan.json, NB3-LICENSES.txt
      references/               # cinema-plan.json, cinema-example.js
  public/
    licenses/                   # copies of LICENSE and NB3-LICENSES.txt
  src/
    main.tsx
    App.tsx
    index.css
    vite-env.d.ts
    lib/utils.ts
    components/
      ui/                       # shadcn components
      CityFrame.tsx
      ShopPanel.tsx
    scene/
      schema.ts                 # types and validator
      presets.ts
      generate.ts               # layout, aliases, deterministic generation
    render/
      assemble.ts
      generated-scene.js
      bridge.js
  server/
    index.ts                    # API, validation, live model, production static server
  scripts/
    dev.ts
    fetch-vendor.ts
    check-vendor.ts
    capture.ts
  tests/
    scene.test.ts
    render.test.ts
    server.test.ts
  docs/
    media/
      pixel-my-block.png
      walkthrough.webm
```

## Tests and build check

Scripts: dev, start, build (tsc -b && tsc -p tsconfig.server.json && vite build), test (bun test), vendor:check, and capture.

bun test covers critical logic:

- Every preset and a few seeded imaginary scenes pass validation; generation is deterministic; aliases match; empty, oversized, and unknown inputs behave as specified.
- Invalid scenes are rejected: duplicate ids, out-of-bounds places, overlapping blocks, invalid colors, unknown fields, and broken commuter routes.
- Assembled HTML contains the modules in the required order, selects the correct original scene for each sample, includes license notices, and safely escapes malicious text such as <\/script><script>.
- Vendored files match vendor/manifest.json.
- Server with mocked fetch: no key means live mode is unavailable and no external request occurs; valid mocked output becomes a valid scene; invalid output, timeout, oversized requests, and cross-origin requests fail safely; responses do not contain the fake key.

bun run build must pass. Then run bun run start and open the production build in headless Chrome. Check at least one generated preset, Luna Cinema, Day/Dusk, following, and clicking a shop on the canvas itself. Confirm no console errors and no external requests in offline mode. Optionally run upstream atlas.py check from a separate temporary copy against one exported generated JSON file; this is not required for the app.

## Validation and media

- Start a fresh server with OPENROUTER_API_KEY unset and capture offline mode only.
- **Screenshot:** apps/pixel-city-atlas/docs/media/pixel-my-block.png, at least 1280 px wide, showing a generated city, the search and preset controls, and an open shop card.
- **Video:** apps/pixel-city-atlas/docs/media/walkthrough.webm, about 30–60 seconds, recorded with real input: type a preset landmark, show the resulting city and its JSON, follow the commuter, click a shop on the canvas, switch to dusk, and open Luna Cinema. Optionally show an unknown query falling back to Luna Cinema.
- Review both files before committing. Attach at least one screenshot and one video to the PR body.
- Keep the video under about 10 MB. Playwright may use installed system Chrome if its bundled browser is unavailable.

## README requirements

apps/pixel-city-atlas/README.md documents:

- What the demo shows, with the embedded screenshot, controls, presets, and the behavior for unknown places.
- bun install && bun run dev, bun test, bun run build, bun run start, bun run vendor:check, and bun run capture.
- The scene JSON format, the pixelMyBlock extension, and that generated cities are artistic interpretations using fictional shops.
- Optional live mode with placeholder values only for OPENROUTER_API_KEY and PIXEL_CITY_MODEL; explain that enabling it sends the typed place name to OpenRouter and may incur usage charges.
- The 72-hour bunfig.toml guard and any justified release-age exclusion.
- Credit to Pixel City Atlas by DanisFabric, linking the upstream repository at the pinned commit, with its MIT license, and credit to NB3 Pixel Craft by cayden970207 and contributors. State that this is an independent demo.
- Do not edit the root README.

## Safety

- Offline mode is the default and makes no external requests after local assets load.
- Never commit secrets, API keys, .env files, real user data, or data from any other project. The optional key comes only from the server environment. Never use a VITE_ variable for it, send it to the browser, log it, or include it in tests or media. Ignore .env and .env.* in the app's .gitignore.
- Implement, test, and capture media without a real key and without live model calls.
- Never call navigator.geolocation, infer location from IP, store searches, or add analytics. Use only fictional data and well-known public landmarks.
- Bind servers to 127.0.0.1. For the live endpoint, accept only POST with application/json, allow only expected localhost Host headers, reject cross-origin browser requests, send no CORS headers, and limit bodies to 8 KB. Use a fixed upstream URL.
- Treat user and model input as untrusted data. Render text with React text nodes or textContent, never insert it as HTML, and never use eval or execute generated JavaScript.

## Deferred items

- Geocoding and importing real street geometry.
- Additional presets, generated waterfronts and ferries.
- JSON import and editing.
- Sound and custom NB3 sprites.
- Saving and sharing cities.
