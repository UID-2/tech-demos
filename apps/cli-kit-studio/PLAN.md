# PLAN: CLI kit Terminal Studio (`apps/cli-kit-studio/`)

- **Approved:** 2026-12-23 by Preston (answered "Approve" to "Should I build the cli-kit demo?")
- **Source post:** [cli kit from @benjix](https://x.com/benjix/status/2135513281288896732), posted 2026-12-22 23:10 UTC (**Dec 22, 6:10 PM ET**). DevRel bookmarks, added by the Dec 23 filler run. Post text: "cli kit: 24 loading states and 23 spinners / open source for python, node, and terminal", with a 24 s video.
- **Upstream:**
  - Repo: https://github.com/benjilx/cli-kit (by Ben Gordon, "Benji", @benjix on X)
  - License: MIT, "Copyright (c) 2026 Ben Gordon"
- **Checked while planning:** 2026-12-23, about 11:20 AM ET. `main` was at commit `af424c59ac1aa477bceca888d74da52eae301af9` (2026-12-22 17:49 -08:00, **Dec 22, 8:49 PM ET**). The primitives were run with Node 24.24.0, Bun 1.4.4 and Python 3.13.5, in a pseudo-terminal, and in headless Google Chrome through Vite dev and `vite preview`.

## Goal

For a single user, this demo shows **CLI kit**: 24 loading states (progress bars) and 23 agent spinners drawn only from typed characters, with no icon fonts. The app is a one-page **Terminal Studio** that looks like a terminal in the browser. It is powered by the real, unchanged upstream `bars.js`, `spinners.js` and `spinners.json`. Preston can audition every loading state and every agent spinner live, scrub or play a bar's progress, chain steps into a simulated multi-step AI agent run (custom labels, speed, progress timing, terminal theme), and copy the matching real Node, Python, Plop or shell snippet in one click. "It works" means: `bun install && bun run dev` runs the studio with no keys, no server and no network beyond the dev server; every glyph on screen comes from the upstream code (nothing redrawn by us); the copied snippets match the upstream README APIs; `bun test` and `bun run build` pass; and one PR shows a screenshot and a video of the studio being used.

## Verified CLI kit facts

Checked on 2026-12-23 against the repo at `af424c5`: `LICENSE`, `README.md`, `package.json`, `pyproject.toml`, `index.js`, `index.d.ts`, `bars.js`, `spinners.js`, `spinners.json`, `cli.js`, `plop.js`, `plop.d.ts`, `cli_kit.py`.

### Repo history and files

- First commit `07eea36` "24 progress bars and 23 agent spinners": 2026-12-22 13:57 -08:00 (**Dec 22, 4:57 PM ET**). Repo created 2026-12-22 21:57 UTC (4:57 PM ET).
- `e0fda6b` renamed `boring` to `classic`. `dbdb54c` added Python, tqdm, terminal and shell support. Last commit `af424c5` "Add Plop support, and give the cursor back after Ctrl-C in Node": Dec 22, 8:49 PM ET.
- No tags and no GitHub releases.

```
LICENSE  README.md  package.json  pyproject.toml  .gitignore
index.js  index.d.ts           entry: exports BARS, bar, track, spinners, frame, spin
bars.js                        24 loading states + bar() + track() + player (node bars.js)
spinners.js  spinners.json     23 agent spinners; frames and speeds live in spinners.json
cli.js                         bin "cli-kit": player, "cli-kit bar", "cli-kit run"
plop.js  plop.d.ts             "cli-kit/plop" for Plop 3 and 4
cli_kit.py                     Python module + CLI (python3 cli_kit.py ...)
previews/                      GIFs for the README (not needed by the app)
```

### License

**MIT**, "Copyright (c) 2026 Ben Gordon". Keep `LICENSE` with any copy. The app README and footer credit "CLI kit by Ben Gordon (@benjix), MIT".

### Package status and `minimumReleaseAge`

| Check | Result |
| --- | --- |
| npm `cli-kit` | Exists, but it is **a different, unrelated package**: Axway/Appcelerator "Everything you need to create awesome command line interfaces" (github.com/appcelerator/cli-kit), latest 3.0.0 published 2026-10-19. **Never `bun add cli-kit`.** |
| npm `@benjilx/cli-kit` | 404 |
| PyPI `cli-kit` | 404 |
| Upstream `package.json` | `"private": true`, version 1.1.0, no runtime dependencies. `pyproject.toml` version 1.0.0, Python >= 3.8. |
| README | "It isn't on the npm or PyPI sites, so use the install lines above exactly as they are." Node: `npm install benjilx/cli-kit`. Python: `python3 -m pip install git+https://github.com/benjilx/cli-kit`, or copy `cli_kit.py`. |
| Git install with Bun | In `/tmp`, with `[install] minimumReleaseAge = 259200`, `bun add github:benjilx/cli-kit` succeeded and resolved `cli-kit@github:benjilx/cli-kit#af424c5`. The installed JS files were byte-identical to the clone (sha256 match). So the release-age guard does not block a GitHub dependency, but a bare `github:` spec follows `main` and is not pinned. |

**Decision: vendor by hand, pinned.** Copy `bars.js`, `spinners.js`, `spinners.json` and `LICENSE` unchanged from commit `af424c5` into `apps/cli-kit-studio/public/cli-kit/`, and record the commit and each file's sha256 in `public/cli-kit/VENDOR.md`. Reasons: it pins the exact commit, needs no network or GitHub access at install time, avoids the `cli-kit` name clash on npm, and lets the browser load the files as classic scripts (see below). Do not vendor the `previews/` GIFs (about 26 MB) or `cli_kit.py`.

| File | Bytes | sha256 |
| --- | --- | --- |
| `bars.js` | 11,699 | `d72d5d62d28ab1644de5a26de28625ad17b9a8a6a68f9e580b588aad4195f8b7` |
| `spinners.js` | 2,822 | `676ace9e925f4d3ab4cc9c5718237f5401bb3619304598be0c934ad4ba46f28e` |
| `spinners.json` | 5,671 | `a04a4287a467d95a94179d067f888afa2c55bc2128b984cc9af8542e6c3b4714` |
| `LICENSE` | 1,067 | `c7eb04dc4bcf3f6a09bddc38b45a70091ba136be22a0f4e335e585c9e24c4e30` |

Other upstream hashes, for reference: `index.js` `83b2268e71b5042826c33034c4252fc899ea7837af188bb4c902489171837af4`, `cli.js` `323809c8cbc71ccf865392fc8b793881b6f4546bb4c818d2af86534774c2b3f7`, `plop.js` `713549beb184858a550499b10191866ab5a23315f5ed29f95ee0e3d992444cb7`, `cli_kit.py` `0c8c7f0f9e2837afc166339c25907497a487051866fc8b128b90af0188ad1a84`.

### Scaffold dependency ages (checked 2026-12-23)

- `bun create vite --template react-ts` (create-vite 9.4.2) writes `"vite": "^8.4.5"`. **vite 8.4.5 was published 2026-12-21 08:26 UTC (2.3 days before planning)**, so the scaffold's own `bun install` failed with "blocked by minimum-release-age". Fix: `bun add -d vite@8.4.4` (published 2026-12-15, 8.2 days old), then `bun install`. Verified: install then succeeded. If a newer vite older than 3 days exists at build time, it is fine too. **Never lower `minimumReleaseAge`.**
- `@vitejs/plugin-react` latest 6.4.0 (Dec 22) is also under 3 days; the scaffold's `^6.3.1` resolved to 6.3.1. `oxlint` latest 1.99.0 (Dec 21) is under 3 days; the scaffold's `^1.98.0` resolved to 1.98.0.
- Old enough: react/react-dom 19.3.1, typescript 7.1.2, tailwindcss and @tailwindcss/vite 4.3.5, shadcn 4.24.1, playwright 1.66.1, @fontsource/dejavu (check at build time).

### The 24 loading states (exact, in upstream order)

`smooth, fade, water, bricks, snake, train, domino, zip, mow, lights, fuse, almost, pacman, classic, pong, decode, fish, hearts, barcode, battery, disco, bowling, popcorn, volume`

This matches `index.d.ts` `LoadingState`, `Object.keys(BARS)` in Node, and `BARS` in `cli_kit.py`. **Count: 24, matching the X post and README.**

Each bar is `BARS[name](p, w, f, h)` and returns **pieces** `[text, tone][]`, where tone `1` is bright, `0` is dim, and `'red'` is red (only `barcode` uses red, for its scan line `│` after 100%). Arguments, from the source comment: `p` = 0 to 1, `w` = width in characters, `f` = a tick that goes up 30 times a second, `h` = 0 to 1 during the hold after it reaches 100%.

- `bar(name, p, w = 26, f = Math.floor(Date.now() / 1000 * 30), h = 0)` clamps `p` to 0..1 and joins the pieces with ANSI codes: dim is `\x1b[2m…\x1b[22m`, red is `\x1b[31m…\x1b[39m`. An unknown name throws `BARS[name] is not a function`.
- Default width is 26. README: "Use 20 or more. `almost` and `decode` spell out a sentence, so they look best at 26."
- Finale animations driven by `h` after 100%: `fuse` ("*  · boom ·  *"), `bowling` (pins fall, then " strike! "), `lights` (twinkles), `barcode` (red scan line).
- Upstream preview timing, `BAR_RUN[name] = [seconds, offset]`: `smooth [12,.50], fade [4,.30], water [12,.44], bricks [12,.36], snake [6,.52], train [6,.60], domino [4,.42], zip [6,.30], mow [6,.24], lights [12,.62], fuse [12,.46], almost [12,.56], pacman [12,.42], classic [12,.30], pong [12,.36], decode [6,.40], fish [12,.52], hearts [6,.48], barcode [6,.42], battery [6,.56], disco [12,.60], bowling [4,.34], popcorn [6,.30], volume [4,.50]`. `barAt(name, t)` computes `u = (t / secs + off) % 1`, then `p = min(1, u / .86)`, `h = max(0, (u - .86) / .14)`. So each preview loop spends 86% of its time filling and 14% holding at 100%.
- Sample output at width 26, tick 17 (ANSI stripped), p = 0 / .25 / .5 / .75 / 1 (the p = 1 samples use h = .5):

```
smooth   ·························· | ██████▌··················· | █████████████············· | ███████████████████▌······ | ██████████████████████████
fade     ·························· | ████▓▒░··················· | ███████████▓▒░············ | ██████████████████▓▒░····· | ██████████████████████████
water    ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁ | ▃▂▂▂▃▃▄▄▃▂▁▁▁▁▂▃▄▅▅▄▃▂▂▂▃▄ | ▅▄▃▄▄▅▆▆▅▄▃▂▂▃▄▅▆▇▆▆▅▄▄▄▄▅ | ▆▅▅▅▆▇▇▇▇▆▅▄▄▄▅▇███▇▇▆▅▆▆▇ | ██████████████████████████
bricks                          █▌ | █▌█▌█▌                █▌   | █▌█▌█▌█▌█▌█▌       █▌      | █▌█▌█▌█▌█▌█▌█▌█▌█▌ █▌      | █▌█▌█▌█▌█▌█▌█▌█▌█▌█▌█▌█▌█▌
snake    @ •  •  •  •  •  •  •  •   | ~-~-~-@ •  •  •  •  •  •   | ~-~-~-~-~-~-~@•  •  •  •   | ~-~-~-~-~-~-~-~-~-~@•  •   | ~-~-~-~-~-~-~-~-~-~-~-~-~@
train    ────────────────────────── | o]-[##>─────────────────── | oo]-[oo]-[##>───────────── | -[oo]-[oo]-[oo]-[##>────── | ]-[oo]-[oo]-[oo]-[oo]-[##>
domino   |||||||||||||||||||||||||| | ▁▁▁▁▁//||||||||||||||||||| | ▁▁▁▁▁▁▁▁▁▁▁▁//|||||||||||| | ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁//||||| | ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁
zip      ◆::::::::::::::::::::::::: | ╪╪╪╪╪╪◆::::::::::::::::::: | ╪╪╪╪╪╪╪╪╪╪╪╪╪◆:::::::::::: | ╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪◆:::::: | ╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪╪
mow      """""""""""""""""""""""""" | ..\o=o"""""""""""""""""""" | .........\o=o""""""""""""" | ...............\o=o""""""" | ..........................
lights   ─○─○─○─○─○─○─○─○─○─○─○─○─○ | ─●─●─●─○─○─○─○─○─○─○─○─○─○ | ─●─●─●─●─●─●─○─○─○─○─○─○─○ | ─●─●─●─●─●─●─●─●─●─○─○─○─○ | ─●─●─○─●─●─○─●─●─○─●─●─○─●
fuse     *────────────────────────● |       *──────────────────● |             *────────────● |                   *──────● |       *  · boom ·  *
almost   █························· | i said █·················· | i said i was █············ | i said i was almost █····· | i said i was almost there.
pacman   c•  •  •  •  •  •  •  •  • | ------c•  •  •  •  •  •  • | -------------c  •  •  •  • | -------------------c  •  • | -------------------------C
classic  [------------------------] | [######------------------] | [############------------] | [##################------] | [########################]
pong              o               | | ██████         o         | | ████████████         o   | | ██████████████████   o   | | █████████████████████████|
decode   %>/+<*>$<?&<*%$>%*!>#&!%$* | worth >$<?&<*%$>%*!>#&!%$* | worth every s%$>%*!>#&!%$* | worth every second >#&!%$* | worth every second of it..
fish     --~~~---~~~---~~~---~~~--- | >-(((º>-~~~---~~~---~~~--- | --~~~->-(((º>-~~~---~~~--- | --~~~---~~~-->-(((º>~~~--- | --~~~---~~~---~~~-->-(((º>
hearts   ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡  | ♥ ♥ ♥ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡ ♡  | ♥ ♥ ♥ ♥ ♥ ♥ ♡ ♡ ♡ ♡ ♡ ♡ ♡  | ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♡ ♡ ♡ ♡  | ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥ ♥
barcode  ·························· | ▌▏█▌▎▌···················· | ▌▏█▌▎▌▏██▌▏▎█············· | ▌▏█▌▎▌▏██▌▏▎█▌▌▏█▎▌······· | ▌▏█▌▎▌▏██▌▏▎█▌▌▏│▎▌██▏▌▎█▌
battery  [░░ ░░ ░░ ░░ ░░ ░░ ░░ ░░]▪ | [██ ██ ░░ ░░ ░░ ░░ ░░ ░░]▪ | [██ ██ ██ ██ ░░ ░░ ░░ ░░]▪ | [██ ██ ██ ██ ██ ██ ░░ ░░]▪ | [██ ██ ██ ██ ██ ██ ██ ██]▪
disco    ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁ | ▂▄▃▂▆█▅▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁ | ▂▄▃▂▆█▅▅▅▂▁▆▆▁▁▁▁▁▁▁▁▁▁▁▁▁ | ▂▄▃▂▆█▅▅▅▂▁▆▆▅▇▆▁▂▅▃▁▁▁▁▁▁ | ▂▄▃▂▆█▅▅▅▂▁▆▆▅▇▆▁▂▅▃▅█▆▃▄▄
bowling  ●____________________iiiii | _____●_______________iiiii | __________●__________iiiii | _______________●_____iiiii | ________ strike! _________
popcorn  .......................... | *.O....O..............o.oO | o.O*O..O..o..O.....O.OoooO | ooOoOO.O..o.oO..*.oOOOoooO | ooOoOOoOoOoOoOoOoOoOOOoooO
volume   ▁▁▁▁▂▂▂▃▃▃▄▄▄▅▅▅▅▆▆▆▇▇▇███ | ▁▁▁▁▂▂▂▃▃▃▄▄▄▅▅▅▅▆▆▆▇▇▇███ | ▁▁▁▁▂▂▂▃▃▃▄▄▄▅▅▅▅▆▆▆▇▇▇███ | ▁▁▁▁▂▂▂▃▃▃▄▄▄▅▅▅▅▆▆▆▇▇▇███ | ▁▁▁▁▂▂▂▃▃▃▄▄▄▅▅▅▅▆▆▆▇▇▇███
```

(The `volume` bar draws the same rising shape at every `p`; progress only decides how much of it is bright and how much is dim.)

- **JS vs Python parity:** 18,144 combinations (every bar, widths 20/26/40, p 0..1 step .05, ticks 0/7/33, h 0/.2/.4/.6). The printed text was identical in all 18,144. The piece lists differed in 756, all `lights`, where Python adds one empty trailing piece `['', 0]` that prints nothing. Node and Bun output matched except the wording of the unknown-name error.

### The 23 agent spinners (exact, in upstream order)

| name | verb | interval (ms) | frames |
| --- | --- | --- | --- |
| `thinking` | Thinking | 200 | 8 |
| `searching` | Searching | 100 | 8 |
| `reading` | Reading | 200 | 5 |
| `writing` | Writing | 100 | 16 |
| `installing` | Installing | 100 | 16 |
| `compiling` | Compiling | 100 | 8 |
| `runningTests` | Running tests | 200 | 8 |
| `retrying` | Retrying | 100 | 16 |
| `thinkingDeeper` | Thinking deeper | 400 | 4 |
| `waitingForYou` | Waiting for you | 500 | 2 |
| `deploying` | Deploying | 100 | 20 |
| `planning` | Planning | 100 | 10 |
| `randomSelection` | Random selection | 100 | 80 |
| `streaming` | Streaming | 100 | 8 |
| `spinningUp` | Spinning up | 100 | 4 |
| `undoing` | Undoing | 100 | 5 |
| `handingOff` | Handing off | 100 | 20 |
| `compacting` | Compacting | 100 | 20 |
| `reviewing` | Reviewing | 200 | 10 |
| `connecting` | Connecting | 100 | 8 |
| `findingTheBug` | Finding the bug | 100 | 20 |
| `rateLimited` | Rate limited | 500 | 4 |
| `done` | Done | 1000 | 1 (`✔`) |

**Count: 23, matching the X post and README.** `spinners.json` and the Python `SPINNERS` table hold the same frames.

- `frame(name, ms)` = `frames[Math.floor(ms / interval) % frames.length]`. Verified: `frame('searching', 0)` = `●···`, `frame('searching', 350)` = `···●`, `frame('randomSelection', 5000)` = `○●○○`.
- `spin(name, detail = '')` starts the spinner and returns `stop(said = 'Done', mark = '✔')`, which prints `✔  <said>`. On screen it writes `\r\x1b[2K` + frame + two spaces + verb + space + dim detail. Unknown name throws `No spinner called "nope". Try one of these: …`.
- Without a TTY, `spin` just prints `<verb> <detail>` and the stop prints the said text; `track` yields without drawing.

### APIs for the snippet panel (from README and source)

**Node** (`npm install benjilx/cli-kit`; ESM or CJS):
```js
import { track, spin, bar } from 'cli-kit';
for await (const file of track(files, 'hearts')) await upload(file);
const stop = spin('searching', 'the docs');
await search();
stop('Found it');
process.stdout.write('\r' + bar('battery', done / total));
```
`track(items, name = 'classic', width = 26)` is an async generator. It draws on stderr and adds the percent after the bar, padded to 4 (`"  4%"`, `" 50%"`, `"100%"`).

**Python** (`python3 -m pip install git+https://github.com/benjilx/cli-kit`, or copy `cli_kit.py`):
```python
from cli_kit import tqdm            # needs tqdm
for x in tqdm(items, style='hearts'): work(x)

from cli_kit import track           # track(items, name='classic', total=None, width=26, out=None)
for x in track(items, 'popcorn'): work(x)

from cli_kit import spin            # context manager; spin(name, detail='', done='Done', out=None)
with spin('searching', 'the docs', done='Found it'): search()

from cli_kit import bar             # bar(name, progress, width=26, tick=None, after=0, color=True)
print('\r' + bar('battery', done / total), end='', flush=True)
```
Python exports: `BARS, SPINNERS, bar, spin, track, tqdm`.

**Plop** (Plop 3 and 4; `npm install --save-dev plop benjilx/cli-kit`):
```js
import cliKit from 'cli-kit/plop';
export default async function (plop) {
  const { track, spin } = await cliKit(plop, { spinner: 'writing' });
  // inside actions: for await (const file of track(files, 'hearts')) await copy(file);
  // spin('installing', 'packages') changes the spinner Plop shows from here on
}
```

**Shell / terminal:**
```bash
cli-kit run installing -- brew install ffmpeg     # spinner around a command; prints its output after; passes on the exit code
for i in $(seq 0 5 100); do
  printf '\r%s %s%%' "$(cli-kit bar hearts $i)" "$i"
  sleep 0.1
done
echo
```
With npm the README says to write `npx cli-kit`; with nothing installed, `python3 cli_kit.py` works the same way. Verified without a TTY: `node cli.js run searching -- echo hi` printed "Searching echo hi", "Done", "hi" (exit 0); a failing command printed "Failed" and exited 3; `cli-kit bar` with a bad name or bad number prints usage and exits 1.

### Browser loading (the key integration finding)

- `bars.js` is an IIFE that takes `window` when it exists. Loaded as a **classic** `<script>`, it sets `window.BARS` (24), `window.BAR_RUN` and `window.barAt`. It does **not** put `bar` or `track` on `window`; those are Node-only exports. That is fine: the studio calls `BARS[name](p, w, f, h)` and renders the pieces with CSS tones instead of ANSI codes.
- `spinners.js` is CommonJS: it starts with `const spinners = require('./spinners.json')` and ends with `module.exports`. As a classic script it fails with `Uncaught ReferenceError: require is not defined`. (`spin` still shows up on `window` because function declarations attach to `window`, but it cannot work.)
- Importing the vendored files from app code (`import '../vendor/cli-kit/spinners.js'`) worked in `vite` dev only after adding a CommonJS shim. **The production build failed**: Rolldown wraps the CommonJS file and gives it its own `exports`, so `globalThis.module.exports` stayed `{}` and the page threw `Cannot convert undefined or null to object`. Do not import these files from `src/`.
- **Working approach, verified in Vite dev and in `vite preview` of the production build:** serve the unchanged files from `public/cli-kit/` and load them with classic scripts in `index.html`:
  1. `<script src="/cli-kit/bars.js"></script>`
  2. a tiny first-party classic script `/cli-kit/cjs-shim.js` that defines `window.require` (returns the parsed `spinners.json` for `'./spinners.json'`), `window.module = { exports: {} }`, and a stub `window.process = { stdout: { isTTY: false, write() {} } }`
  3. `<script src="/cli-kit/spinners.js"></script>`
  4. `/cli-kit/cjs-capture.js`, which saves `window.module.exports` to `window.CliKitSpinners` (`{ spinners, frame, spin }`).
  
  The shim can get the JSON without blocking: `spinners.json` may be fetched asynchronously, and `spinners.js` is then injected after it. Or use the synchronous `XMLHttpRequest` form that was probed. Either way the React app waits until `window.BARS` and `window.CliKitSpinners` exist. Probed result: `bars: 24`, `exports: [spinners, frame, spin]`, `spinners: 23`, frames correct, `BARS.hearts(0.5, 26, 17, 0)` returned `[["♥ ♥ ♥ ♥ ♥ ♥ ",1],["♡ ♡ ♡ ♡ ♡ ♡ ♡ ",0]]`.
- Never call upstream `spin()` or `track()` in the browser. They write to `process.stdout`/`stderr` and expect a terminal. Use `frame()` and `BARS` only.
- TypeScript: side-effect imports of these `.js` files would also need declarations, which is another reason to keep them as classic scripts. Declare `window.BARS`, `window.BAR_RUN`, `window.barAt` and `window.CliKitSpinners` in `src/cli-kit/cli-kit.d.ts`.

### Fonts and glyphs

The bars and spinners use 109 distinct characters: block elements (`█▉▊▋▌▍▎▏▐░▒▓▀▁▂▃▄▅▆▇▔`), box drawing (`─│╍╪`), shapes (`●○◌◎◉◐◓◑◒◴◵◶◷◆◀▪▬›•·`), braille (`⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏`), `♡♥✔✘`, and ASCII. No installed monospace font has all of them: DejaVu Sans Mono lacks the 10 braille glyphs, JetBrains Mono lacks 25, Geist Mono 27. DejaVu Sans (proportional) has all of them, so the browser fills gaps by fallback, which can change character widths. Plan: bundle a monospace webfont with broad coverage (for example `@fontsource/cascadia-code` 5.3.1, published 2026-12-06, which lacks only `♡✔✘`; `@fontsource/dejavu-sans-mono` does not exist on npm; or copy `DejaVuSansMono.ttf` from the build machine, which is permissively licensed, and add DejaVu Sans for braille), set the stack to that font, then `"DejaVu Sans Mono"`, `"DejaVu Sans"`, `monospace`, and check the screenshot for tofu or misaligned columns. If the chosen font package is younger than 3 days, pick another; never lower `minimumReleaseAge`.

### X post vs repo

- Counts match: 24 loading states and 23 spinners in the post, README, `index.d.ts`, JS and Python.
- The post says "open source for python, node, and terminal". The repo also supports **Plop** (added in `af424c5`, Dec 22, 8:49 PM ET, after the 6:10 PM ET post) and shell scripts.
- The repo is named "CLI kit" in the README; the package name is `cli-kit`.

## MVP + outs

### MVP

- One page, **CLI kit Terminal Studio**, with a terminal-window look (title bar with three dots, monospace body). shadcn/ui Lyra for the controls around the terminal. Works at 1280 px and at 390 px without sideways scroll (terminal lines may scroll horizontally inside the terminal).
- **Real engine badge:** "Real · CLI kit af424c5" once `window.BARS` and `window.CliKitSpinners` load. If they fail to load, show an error. There is no mock mode, and frames are never redrawn by us.
- **Loading states gallery:** all 24 bars as live rows (name + animated bar + percent), animated with the upstream preview timing through `window.barAt(name, t * speed)` and tick `f = Math.floor(t * 30)`. Click a row to select it.
- **Agent spinners gallery:** all 23 spinners as live rows (frame + verb + dim name), each using upstream `frame(name, ms * speed)` at its own interval. Click a row to select it.
- **Inspector for the selection:**
  - A large terminal view of the selected bar or spinner.
  - For a bar: Play/Pause, a progress scrubber (0 to 100%), a speed control (0.25x to 3x), a width control (20 to 60, default 26), and a "loop like the upstream preview" toggle that includes the hold after 100% so the `fuse`, `bowling`, `lights` and `barcode` finales show. Show the percent exactly as `track` formats it: `(Math.floor(p * 100 + 1e-9) + '%').padStart(4)`.
  - For a spinner: Play/Pause, speed, and an editable detail text (default empty), drawn as `<frame>  <verb> <detail>` with the detail dim, like upstream.
  - Pieces render as spans: bright = theme foreground, dim = foreground at about 50% opacity (ANSI dim), red = theme red.
- **Agent run builder:** a simulated multi-step AI agent run in the terminal.
  - A default run of about 7 steps, for example spinner `planning` → spinner `reading` "src/" → bar `decode` "indexing" → spinner `searching` "the docs" → spinner `writing` "fix.ts" → spinner `runningTests` → bar `smooth` "tests", ending on the `✔` finish lines. Use only verified names.
  - Each step has: kind (spinner or bar), name (dropdown of the verified names), label/detail text, duration in seconds, and for spinner steps an optional finish line text (default "Done", printed as `✔  <text>`, like `stop()`).
  - Add, remove, reorder (up/down), and edit steps. Run, pause, resume, reset. Speed control for the whole run. Optional: a bar step's progress can run linearly over its duration.
  - Finished steps stay in the terminal scrollback (`✔  <text>` for spinners; the full bar with `100%` for bars), and the active step animates on the last line.
  - Presets: "Agent run", "Install and build", "Rate limited then retry".
- **Terminal themes:** at least four: Dark (default), Light, Green phosphor, Amber. Themes only change colours (background, bright, dim, red, cursor), never the characters.
- **Snippet panel:** tabs **Node**, **Python**, **Plop**, **Shell**, each with a **Copy** button (`navigator.clipboard.writeText`, with a "Copied" state). The snippet follows the current selection, or the selected run step:
  - Bar selected: Node `track(items, '<name>')` and `bar('<name>', done / total)`; Python `track`/`tqdm(style=...)`/`bar`; Plop `track(files, '<name>')`; Shell `cli-kit bar <name> <pct>` loop.
  - Spinner selected: Node `spin('<name>', '<detail>')` … `stop('<said>')`; Python `with spin('<name>', '<detail>', done='<said>'):`; Plop `spin('<name>', '<detail>')`; Shell `cli-kit run <name> -- <command>`.
  - Include the install line for that language, exactly as the README gives it.
  - "Copy run as script" for the agent run: a Node script that plays the steps in order with `spin`/`track`, and a Python version.
- Footer credit: "CLI kit by Ben Gordon (@benjix), MIT · vendored at af424c5".
- State lives in memory only.

### Outs

- No backend, no API keys, no accounts, no persistence.
- No real AI agent, no real Plop run, no running shell commands from the browser. The agent run is a simulation drawn with the real frames, and it is labelled "Simulated agent run".
- No Python or Plop execution; those appear only as copied snippets.
- No editing or re-implementing of upstream frames. No mock mode.
- No vendoring of preview GIFs.
- No mobile-specific layout beyond not scrolling sideways at 390 px.

## Architecture

```
index.html ── classic <script> ──▶ /cli-kit/bars.js          → window.BARS, window.BAR_RUN, window.barAt
           ── classic <script> ──▶ /cli-kit/cjs-shim.js      → window.require / window.module / window.process
           ── classic <script> ──▶ /cli-kit/spinners.js      → window.module.exports = { spinners, frame, spin }
           ── classic <script> ──▶ /cli-kit/cjs-capture.js   → window.CliKitSpinners

React app (Vite, shadcn Lyra for chrome)
 ├─ src/cli-kit/cli-kit.d.ts     window typings (Tone, Piece, BARS, BAR_RUN, barAt, CliKitSpinners)
 ├─ src/cli-kit/loadCliKit.ts    waits for the globals; reports load errors
 ├─ src/cli-kit/render.ts        pieces → spans; percent text; spinner line text
 ├─ src/cli-kit/clock.ts         requestAnimationFrame clock with speed, pause, scrub
 ├─ src/state/run.ts             pure reducer for the agent run: steps, order, playback position
 ├─ src/snippets/snippets.ts     pure snippet builders for Node, Python, Plop, Shell, and run scripts
 ├─ src/theme/themes.ts          terminal themes (colours only)
 └─ src/components/              TerminalWindow, BarsGallery, SpinnersGallery, Inspector, RunBuilder, SnippetPanel
```

- One animation clock drives all live rows, so 47 animations share one `requestAnimationFrame` loop.
- Galleries use `barAt` for preview timing; the inspector uses either preview timing or the manual scrubber.
- Run playback: elapsed run time → current step and progress within the step; each bar step maps its own progress 0→1 across its duration and then holds briefly so finales can show.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/cli-kit-studio --template react-ts`, then move the generated files into `apps/cli-kit-studio/`, keeping this `PLAN.md`.
- [ ] Create `apps/cli-kit-studio/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] If `bun install` fails because `vite@^8.4.5` is blocked by minimum-release-age, run `bun add -d vite@8.4.4` (or a newer vite older than 3 days), then `bun install`. Never lower `minimumReleaseAge`.
- [ ] Add Tailwind and shadcn/ui with `style: radix-lyra` (see another demo's `components.json`, for example `apps/omnigraph-agent-ledger/` or `apps/restate-durable-actors/`), plus a monospace font with broad glyph coverage.
- [ ] Vendor CLI kit: clone https://github.com/benjilx/cli-kit into `/tmp`, `git checkout af424c59ac1aa477bceca888d74da52eae301af9`, copy `bars.js`, `spinners.js`, `spinners.json` and `LICENSE` unchanged into `public/cli-kit/`, check the sha256 values against the table above, and write `public/cli-kit/VENDOR.md` (source URL, commit, sha256 per file, MIT note).
- [ ] Add `public/cli-kit/cjs-shim.js` and `public/cli-kit/cjs-capture.js`, and the classic script tags in `index.html` in the order above. Confirm in `bun run dev` and in `bun run build && bun run preview` that `window.BARS` has 24 keys and `window.CliKitSpinners.spinners` has 23.
- [ ] Add `cli-kit.d.ts`, `loadCliKit.ts`, `render.ts` (tones, percent), the shared clock, and the engine badge / load-error state.
- [ ] Build the loading states gallery (24 live rows) and the agent spinners gallery (23 live rows), with selection.
- [ ] Build the inspector: play/pause, scrubber, speed, width, preview-loop toggle for bars; detail text for spinners.
- [ ] Build the agent run builder: default run, presets, add/remove/reorder/edit steps, run/pause/resume/reset, speed, scrollback with `✔  <text>` finish lines, "Simulated agent run" label.
- [ ] Add terminal themes (Dark, Light, Green phosphor, Amber).
- [ ] Build the snippet panel with Node, Python, Plop and Shell tabs, Copy buttons, install lines, and "Copy run as script".
- [ ] Write `apps/cli-kit-studio/README.md`: run instructions, what the studio does, vendoring and pinned commit, loading approach, license credit, font note. Do not edit the root `README.md` (`AGENTS.md` forbids root changes).
- [ ] Write minimal `bun test` tests (see Test plan), including the vendored-file hash check.
- [ ] Run `bun test` and `bun run build`; both must pass. Check `dist/cli-kit/` has `bars.js`, `spinners.js`, `spinners.json`, `LICENSE`, `VENDOR.md` and the two shim scripts.
- [ ] Capture at least one screenshot and one `.webm` video of the running app with Playwright, using real pointer and keyboard input.
- [ ] Open exactly one PR against `main` with the media attached. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/cli-kit-studio --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `bun test`). No server is needed; `bun run dev` is Vite.
- **Install guard:** `bunfig.toml` with `[install] minimumReleaseAge = 259200`, created before any install, per `AGENTS.md`. Pin `vite@8.4.4` if 8.4.5 is still blocked.
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos, for controls around the terminal (tabs, selects, sliders, buttons, badges).
- **Bookmarked tech:** CLI kit, vendored unchanged from commit `af424c5` and loaded as classic scripts from `public/cli-kit/`, because it is not on npm (the npm name `cli-kit` is an unrelated Axway package), it is under a day old, and `spinners.js` is CommonJS that only works in the browser behind a small shim.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/cli-kit-studio/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  public/cli-kit/{bars.js, spinners.js, spinners.json, LICENSE, VENDOR.md}
  public/cli-kit/{cjs-shim.js, cjs-capture.js}
  scripts/capture.ts
  src/cli-kit/{cli-kit.d.ts, loadCliKit.ts, render.ts, clock.ts}
  src/state/run.ts
  src/snippets/snippets.ts
  src/theme/themes.ts
  src/components/{TerminalWindow, BarsGallery, SpinnersGallery, Inspector, RunBuilder, SnippetPanel}.tsx
  src/{App.tsx, index.css, components/ui/...}
  tests/{render.test.ts, run.test.ts, snippets.test.ts, vendor.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Vendor check: the four vendored files exist in `public/cli-kit/` and their sha256 matches the table above and `VENDOR.md`.
- Names: load `bars.js` in `bun test` (it runs as CommonJS) and check `BARS` has exactly the 24 names in order; read `spinners.json` and check exactly the 23 names in order, with the verbs and intervals in the table.
- Render: pieces map to bright/dim/red classes; percent text matches `(Math.floor(p * 100 + 1e-9) + '%').padStart(4)` for 0, 0.045, 0.5, 1; spinner line is `frame + '  ' + verb` plus dim detail.
- Preview timing: `barAt`-style mapping keeps `p` within 0..1 and `h` 0 until 86% of the loop.
- Run reducer: add, remove, reorder, edit; playback picks the right step at a given elapsed time and speed; reset returns to the start; finish lines default to "Done".
- Snippets: each language tab contains the selected name and the README API (`track`, `spin`, `bar`, `tqdm(style=...)`, `cli-kit/plop`, `cli-kit run`, `cli-kit bar`) and the correct install line; labels with quotes are escaped.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/cli-kit-studio/` with no keys.
- All 24 loading states and all 23 agent spinners animate live, drawn by the upstream code, in dev and in the production build.
- Selecting a bar or spinner updates the inspector; scrubber, speed, width, detail and preview loop work.
- The agent run plays the steps in order with custom labels, speed and durations; steps can be added, removed, reordered and edited; themes change colours only.
- Copy puts the matching Node, Python, Plop or Shell snippet on the clipboard.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video.
- Vendored files unchanged, `LICENSE` included; no changes outside `apps/cli-kit-studio/`.

## Demo capture

- **Screenshot:** the studio with both galleries animating, a bar selected in the inspector (for example `hearts` or `fuse` mid-finale), the snippet panel on the Node tab, and the "Real · CLI kit af424c5" badge visible.
- **Video (about 40 to 75 s, `.webm`):** scroll or scan the 24 loading states; select `fuse` and let it reach the boom finale, then scrub `popcorn` or `barcode` with the progress slider; change width and speed; scan the 23 spinners and select `searching`, typing a detail like "the docs"; switch the snippet tabs Node → Python → Plop → Shell and press Copy; build or edit the agent run (change a label, reorder a step), run it to the end, and switch terminal themes.
- Use real mouse and keyboard input. The animations use wall-clock time, so software rendering should not slow them, but check the recording.

## Risks and deferred items

### Risks

- **Production bundling:** importing the vendored CommonJS files from `src/` breaks the production build. Load them as classic scripts from `public/cli-kit/` only.
- **Shim globals:** the shim sets `window.require`, `window.module` and `window.process`. Keep them minimal, and capture `module.exports` right after `spinners.js`.
- **Glyph coverage:** missing glyphs fall back to another font and can shift columns. Check the screenshot; see Fonts and glyphs.
- **Clipboard in headless capture:** `navigator.clipboard` may need permission; grant `clipboard-write` to the Playwright context, and show the "Copied" state.
- **Unknown names throw** in upstream code; only offer verified names in dropdowns.
- Upstream is under a day old and may change on `main`; stay pinned to `af424c5`.

### Deferred items

- Running the real Node CLI or Python module on a server and streaming its terminal output (would need a backend and a pseudo-terminal).
- A real Plop project demo.
- Exporting a run as an animated GIF or text recording.
- Saving runs or themes across reloads; shareable URLs.
- Mobile layout tuning and Safari/Firefox checks.
