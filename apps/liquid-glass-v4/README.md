# Liquid Glass UI v4 Tactile Control Deck

A single-user demo of [Liquid Glass UI v4](https://liquidglass.onemorethink.dev): React 19 glass controls drawn in WebGL2, so the glass bends what is behind it like a lens. The page is a **Tactile Control Deck** over three locally generated animated backdrops (Mesh, Scene, Grid).

It shows the kit's flagship verbs:

- **Merge:** `GlassActionButton` Deploy → Deploying → Deployed
- **Travel:** `GlassTabs` for backdrop, material, and Day / Week / Month
- **Drag:** `GlassSlideToConfirm` Slide to launch
- **Spin:** `GlassDateReel` date and time wheels
- **Arrive:** `GlassToaster` with Notify, Success, and `toast.promise`
- **Hold:** live `GlassCard` panels, including one `surface="clear"`
- **Navigate:** `GlassTabBar` Deck / Schedule / Activity

Clear / Tinted sets `material` on the action button, glass buttons, and cards. Tinted adds `bg-sky-500 text-white`.

## Run

```bash
bun install
bun run dev
```

Open the URL Vite prints (usually http://127.0.0.1:5173). No API keys, backend, or network images.

```bash
bun test
bun run build
bun run preview
```

## Install the kit

After the Vite + Tailwind 4 + shadcn Lyra scaffold:

```bash
bun add -d shadcn
bunx shadcn add -y https://liquidglass.onemorethink.dev/r/liquid-glass.json
```

That registry item installs the kit sources into `src/components/liquid-glass/` and pins `@ui-sdk/core@0.1.0-beta.13` and `@ui-sdk/react@0.1.0-beta.13`. Do not use `bunx shadcn@latest`.

## Components used

From `@/components/liquid-glass`: `GlassButton`, `GlassActionButton`, `GlassTabs`, `GlassSlideToConfirm`, `GlassCard`.

From their own files: `GlassTabBar`, `GlassTabBarPanel`, `GlassDateReel`, `GlassToaster`, `toast`.

Shortcut: `createDateInputController` from `@ui-sdk/react/date-input`.

The files in `src/components/liquid-glass/` are the real kit, copied by the shadcn CLI. They are not restyled or edited here.

## Build note: `erasableSyntaxOnly`

The kit's `glass-wave-renderer.ts` uses TypeScript parameter properties. The Vite scaffold sets `"erasableSyntaxOnly": true`, and `tsc -b` then fails with TS1294. This app sets `"erasableSyntaxOnly": false` in `tsconfig.app.json`. The kit file is left unchanged.

`tsconfig.app.json` also maps `@/*` to `./src/*` without `baseUrl`.

## WebGL2

The engine asks for a WebGL2 context. Without WebGL2 every component silently falls back to a flat CSS look. Confirm refraction with `document.querySelectorAll('[data-glass-ready]').length > 0`. The status line on the deck reports whether that attribute is present.

Headless capture should use Chrome's default GPU flags. Flags such as `--disable-webgl`, `--disable-software-rasterizer`, `--disable-gpu --disable-software-rasterizer`, and `--use-angle=gl` remove WebGL2. `GlassDateReel` uses `intro={false}` so the wheels stay readable if `requestAnimationFrame` is slow under software rendering.

## License

Glass components by Liquid Glass UI, Copyright (c) 2026 Bilal Abdullah Gürşen, MIT. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). Backdrops are generated locally.
