# AmphionLive barge-in playground

A single-page client for [AmphionLive](https://github.com/AmphionTeam/AmphionLive)'s full-duplex voice protocol. It shows who is speaking, and for each interruption it measures **yield latency** (when the `yield` event arrives) and **stop latency** (when agent audio actually stops playing).

Mock mode is the default. It needs no GPU, no server, and no microphone.

## Run

```bash
cd apps/amphion-barge-in
bun install
bun run dev
```

Open the printed local URL. Leave the mode on **Mock** and the input on **Simulated user**, then press **Start call**. The script asks about the weather, the agent answers, and the user cuts in twice. The timeline marks each barge-in, and the latency panel lists yield and stop latency in milliseconds. Mock numbers are labeled **simulated**.

```bash
bun test
bun run build
```

## Mock and live

| Mode | What it does |
| --- | --- |
| Mock, simulated user | Plays a built-in conversation in the browser. No microphone. |
| Mock, microphone | Your mic drives the same protocol. The mock agent yields after about three loud 80 ms frames, the same rule as upstream's mock server. |
| Live | Connects to a WebSocket you provide and speaks raw PCM. |

Live mode sends `{"type":"session.start","mode":"qa","greeting":false}` first, waits for `session.ready` (16 kHz in, 48 kHz out), then streams 20 ms PCM16 frames continuously, including silence. A `yield` flushes queued playback and ignores later audio until the next `reply.started`.

The server URL is a full `ws://` or `wss://` URL, for example `ws://127.0.0.1:8765` for a raw model server, or `wss://host/v1/realtime` for a gateway. The page does not guess a path. An optional credential stays in memory only and is sent as `?access_token=` because browsers cannot set WebSocket headers.

You can also set the URL before starting the dev server:

```bash
VITE_AMPHION_SERVER_URL=ws://127.0.0.1:8765 bun run dev
```

If that variable or the URL field is empty, the app starts in Mock. If a live connection fails, the page shows the error and offers **Switch to Mock**.

The 0.6B AmphionLive model is GPU only. This demo does not install or run the model. Live mode was not exercised against a real server in this PR.

## Latency

All timestamps use `performance.now()`.

- **User onset** is the first uplink frame the energy gate marks as speech while the agent is audibly playing. Upstream does not send a "user started" event.
- **Yield latency** is `t_yield - t_user_onset`.
- **Stop latency** is `t_agent_stopped - t_user_onset`, where stop is the playback worklet reporting silence after the `yield` flush.

In live mode those numbers include the network round-trip and the server's 80 ms frames. They are not model-only latency. In mock mode the same events are produced in the browser and the UI marks the values as simulated.
