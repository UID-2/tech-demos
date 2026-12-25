# Fishbowl UI Aquarium Control Room

A one-page desk that wires all nine [Fishbowl UI](https://github.com/finktheartist/fishbowl-ui) controls into a single aquarium: day/night lights, goldfish population, water clarity, scene tabs, preset search, a care checklist, feeding, progress, and hold-to-reset with Undo.

No API keys, no server, and no mock mode. Every tank is the real upstream component.

## Run

```bash
cd apps/fishbowl-control-room
bun install
bun run dev
```

Then open the URL Vite prints. `bun test` and `bun run build` also run from this directory.

## What each control does

| Control | On this desk |
| --- | --- |
| `<fishbowl-switch lights>` | Turns tank lights and the page between day and night. The page follows `--fishbowl-night`. |
| `<fishbowl-stepper>` | Sets how many goldfish live in the tank (0 to 6). |
| `<fishbowl-slider>` | Scrapes algae and sets water clarity. The number is shown beside the slider. |
| `<fishbowl-search>` | Filters presets and care notes as you type. Enter logs the query. |
| `<fishbowl-tabs>` | Switches Reef, Kelp, and Lagoon scenes. |
| `<fishbowl-checkbox>` | Three daily care items. |
| `<fishbowl-button>` | Feed: busy while the fish eat, then `done` ticks "Feed the fish". |
| `<fishbowl-progress max="3">` | Fills as care items are ticked. |
| `<fishbowl-delete>` | Hold to reset the desk. Undo restores the snapshot. |

A shadcn event log records the last 12 control events. The sound toggle sets `Fishbowl.muted`.

## Vendoring

Fishbowl UI is not on npm. The nine built scripts were copied unchanged from [finktheartist/fishbowl-ui](https://github.com/finktheartist/fishbowl-ui) at commit `291f92eb39772772f7fc56a7cd3cb651861ddbf9` into `public/fishbowl-ui/`, with `LICENSE`, `SOUND-CREDITS.md`, and `VENDOR.md` (sha256 of each file). They load as classic scripts, not modules.

## Credits

- Fishbowl UI by Justin Finkelman (MIT)
- SFX by elevenlabs.io — keep this credit; do not extract the embedded recordings as standalone audio

## Software rendering

The engine caps each frame at 34 ms. On a slow software renderer, water, fish, and the 2.6 s delete hold run in slow motion relative to wall-clock time. Headless capture should prefer `--use-gl=angle --use-angle=gl` and hold delete until `confirm` fires.
