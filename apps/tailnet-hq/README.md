# Tailnet HQ

Tailnet HQ is a single-user, read-only browser dashboard for machines on a Tailscale network. It shows a machine grid, an animated mesh map of direct and DERP-relayed connections, and per-node latency sparklines.

**Demo mode is the default.** With no extra configuration, `bun run dev` serves a sanitized tailnet of fake machines. Demo addresses use documentation-only ranges (`192.0.2.0/24`, `198.51.100.0/24`, and `2001:db8::/32`) and `.example` DNS names. Screenshots and video for this demo use that fake data only.

This is an independent demo. It is not affiliated with Tailscale.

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
bun run capture
```

- `bun run dev` starts the Bun API on `127.0.0.1:4318` and Vite on `127.0.0.1:5173`.
- `bun run start` serves the production build and the same API from `127.0.0.1:4318`.
- `bun test` covers status normalization, mock pings, mode safety, and live adapters with fake inputs.
- `bun run capture` records the demo-mode screenshot and walkthrough. Start `bun run start` first, or set `CAPTURE_URL`.

## 72-hour install guard

`bunfig.toml` sets `minimumReleaseAge = 259200` (3 days). Bun will refuse package versions published more recently than that. Do not lower the limit or add exclusions.

## Optional live modes

Live modes are selected only by the server-side `TAILNET_HQ_MODE` environment variable at startup. The browser cannot switch modes. Demo mode never runs `tailscale` and never calls the Tailscale API, even if a key is present.

### Local CLI

```bash
TAILNET_HQ_MODE=cli bun run dev
```

This reads `tailscale status --json` and pings online peers with `tailscale ping`. Tailscale must already be installed and logged in on the machine running the server.

### Tailscale API

```bash
TAILSCALE_API_KEY=tskey-api-xxxxxxxx bun run start
```

Set `TAILNET_HQ_MODE=api` as well. Supply the key only through the environment. Do not put it in a `VITE_` variable, commit a `.env` file, or paste a real key into the UI.

API mode lists devices from `GET https://api.tailscale.com/api/v2/tailnet/-/devices`. That endpoint does not report local connection paths or latency, so the dashboard shows those as unknown / not available and does not send pings.

If a live mode is selected and the CLI, key, or request fails, the dashboard shows an error. It does not silently switch to another source.

## Safety

- The dashboard is read-only. It has no remote terminal, file browser, Wake-on-LAN, or other actions that change machines.
- Servers bind to loopback (`127.0.0.1`).
- Demo addresses are documentation-only examples, not a real tailnet.

## Credit

Inspired by [NodeHQ](https://github.com/tylerscott-scott/nodehq) (MIT, copyright 2026 Tyler Scott) and by @RobbieHodge's dashboard with an animated network map and sparklines. This repository does not copy NodeHQ code.

![Tailnet HQ demo dashboard](docs/media/dashboard.png)
