# Astryx Composer

Astryx Composer is a single-user playground for composing screens with [Astryx](https://astryx.atmeta.com), Meta's open-source design system. Describe a screen or pick a preset, then inspect the same JSON layout rendered with real Astryx components beside an editable JSON panel. A searchable catalog, light/dark theme toggle, and locale switch for English, French, Spanish, and Arabic are on the same page.

The default interpreter is **scripted and keyword-based**. It does not call an AI model and does not need an API key.

This is an independent demo. It is not affiliated with Meta.

![Astryx Composer playground](docs/media/composer.png)

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5175.

Other scripts:

```bash
bun test
bun run build
bun run start
bun run astryx --json component --list
bun run capture
```

- `bun run dev` starts the Bun API on `127.0.0.1:4320` and Vite on `127.0.0.1:5175`.
- `bun run start` serves the production build and the same API from `127.0.0.1:4320`.
- `bun test` covers the validator, scripted interpreter, catalog helpers, and the live adapter with fake responses.
- `bun run astryx` runs the locally installed Astryx CLI from this app directory.
- `bun run capture` records the scripted-mode screenshot and walkthrough. Start `bun run start` first, or set `CAPTURE_URL`.

## Layout spec and presets

The layout spec is this demo's own JSON format, constrained by Astryx component APIs. It is not an official Astryx schema. The committed Draft 2020-12 schema lives at `src/lib/layout.schema.json`. Specs are validated before render. Unknown components, event handlers, HTML injection, and other unsupported props are rejected.

Five presets ship with fictional data and translations:

- Settings page
- Pricing cards
- Contact form
- Sign-in
- Project dashboard

The scripted interpreter matches keywords in English, French, Spanish, and Arabic, then applies a few modifiers such as a quoted title, pricing-card counts, extra settings fields, banners, progress, and compact spacing.

## 72-hour install guard

`bunfig.toml` sets `minimumReleaseAge = 259200` (3 days). There are no `minimumReleaseAgeExcludes`. Do not lower the limit.

Pinned packages include `@astryxdesign/core`, `@astryxdesign/theme-neutral`, and `@astryxdesign/cli` at `0.7.36`.

## Optional live mode

Live mode is off unless both of these server-side environment variables are nonempty:

```bash
OPENROUTER_API_KEY=your-key-here
ASTRYX_COMPOSER_MODEL=your-model-id
```

Use placeholders only. Never put the key in a `VITE_` variable, commit a `.env` file, or paste a real key into the UI.

Even when live mode is available, the page starts in scripted mode. Live generation runs only after you explicitly switch to the live model. The local Bun server then sends the description and locale to OpenRouter (`https://openrouter.ai/api/v1/chat/completions`). That request may incur usage charges.

If the live model times out, fails, or returns invalid JSON, the previous screen stays visible and you can switch back to the scripted interpreter.

## Safety

- Scripted mode is the default and makes no external requests after local assets load.
- Servers bind to loopback (`127.0.0.1`).
- Specs render only through an allowlisted component registry. Model output and edited JSON are treated as untrusted data. The app never executes code or HTML from a spec.
- Demo content is fictional (`example.com` addresses and sample names).

## Credit

Astryx is MIT-licensed, Copyright (c) 2026 Meta Platforms, Inc. See [meta/astryx](https://github.com/meta/astryx).
