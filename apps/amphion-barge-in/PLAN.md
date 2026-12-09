# PLAN: AmphionLive barge-in playground (`apps/amphion-barge-in/`)

- **Approved:** 2026-12-09 by Preston
- **Source post:** [AmphionLive: open-source full-duplex voice agent](https://x.com/realamphion/status/2130316384693547288)
- **Upstream:** https://github.com/AmphionTeam/AmphionLive (Apache-2.0). Upstream commit inspected while planning: `eb6a817` (2026-12-09).

## Goal

For a single user, this demo shows AmphionLive's full-duplex barge-in: the model listens while it speaks, and when the user cuts in it sends a `yield` and stops talking. The app is a small Bun + React web app. It holds a live voice call with an AmphionLive server (the small 0.6B model, or any other size), and it draws a two-lane timeline of who spoke when. For every interruption it measures the **barge-in latency**: the time from when the user starts talking over the agent to when the agent's audio actually stops playing. When no server URL is set, the app runs in **mock mode** by default. Mock mode needs no GPU and no server. It simulates the agent's speech and the interruptions with the same protocol events, so the PR screenshot and video can be recorded anywhere.

## MVP + outs

### MVP

- **One screen**, the playground, with:
  - a mode badge that says **Mock** or **Live**, and a mode switch;
  - a server URL field for Live mode, plus an optional credential;
  - **Start call** and **End call** buttons;
  - a live "who is speaking" status (You / Agent / Overlap / Silence);
  - live captions of the agent's reply text;
  - a two-lane timeline (You, Agent) with barge-in markers;
  - a barge-in latency readout: the latest value plus a list of all interruptions in the call.
- **Mock mode (default):** runs entirely in the browser with no server and no GPU. It has two input sources:
  - **Simulated user (default in mock):** a built-in script plays a conversation with two barge-ins, so the demo works with no microphone.
  - **Microphone:** the real mic drives the mock agent, which "yields" when the user talks over it, the same way upstream's own mock server does.
- **Live mode:** connects to a configurable AmphionLive WebSocket URL and speaks the documented protocol (see [AmphionLive integration](#amphionlive-integration-real-vs-mock)). Microphone audio goes up at 16 kHz and agent audio comes down at 48 kHz.
- **Timeline:** user-speech segments come from a client-side energy gate on the mic or the simulated input. Agent-speech segments come from the agent's audio as it is actually played out in the browser. Barge-ins are marked from the `yield` event.
- **Barge-in latency** is computed per interruption from client timestamps. It shows two numbers: the time until the `yield` event arrives (**yield latency**) and the time until audible playback stops (**stop latency**).
- **Minimal tests** (Bun test) for the critical logic only: the energy gate, timeline segment building, and barge-in latency math.

### Outs

- Delegation to coding agents, tool calls, and `task.update` / `confirm.*` UI. The demo uses `mode: "qa"` only.
- Opus transport (`livecode.opus.v1`). The demo uses raw PCM only.
- Account sign-in, SK management, and the ws-ticket browser-auth flow (Live mode therefore targets a raw model server or a local tunnel; see the endpoint table in the integration section).
- Running or installing the AmphionLive model or its GPU server from this repo.
- Recording, saving, or exporting sessions. There is no persistence, and the URL and credential stay in memory only.
- Voice selection, voice cloning, scenes, and typed-text input (`input.text`).
- Multi-user features, mobile layout polish, and deployment.

## Task list

- [ ] Scaffold: `bun create vite /tmp/amphion-barge-in --template react-ts`. Then move the generated files into `apps/amphion-barge-in/`, keeping the existing `PLAN.md`, and delete the scratch directory. (Scaffolding straight into `apps/amphion-barge-in/` fails because the directory already holds `PLAN.md`; create-vite cancels on a non-empty directory.)
- [ ] Before any install, create `apps/amphion-barge-in/bunfig.toml`:
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- [ ] `bun install`, then check that `bun run dev` serves the scaffold.
- [ ] Add shadcn/ui with the minimalist preset (see [Stack](#stack-with-rationale)) and add the needed components: `button`, `input`, `label`, `badge`, `card`, `switch`, `toggle-group`, `alert`, `separator`.
- [ ] Write `src/protocol/types.ts`: the TypeScript types for the documented AmphionLive events the demo uses (see the integration section). Only include events that upstream documents.
- [ ] Write `src/protocol/transport.ts`: the `VoiceTransport` adapter interface, implemented by `WebSocketTransport` (Live) and `MockTransport` (Mock). Everything above this layer is transport-agnostic.
- [ ] Audio capture: an `AudioWorklet` that takes mic audio, resamples it to 16 kHz mono PCM16, and emits 20 ms (640-byte) frames. It keeps sending silence when there is nothing to send, because upstream says "the microphone is the model's clock". In mock mode with the simulated user, a scripted generator replaces the mic and produces both the PCM and the "user speaking" flag.
- [ ] Audio playback: a playback `AudioWorklet` for 48 kHz PCM16 that queues incoming agent audio, **flushes the queue on `yield`** and ignores later audio until the next `reply.started`, as upstream's client does. It reports the output level and whether the speaker is currently playing out audio (about every 20–50 ms) so the timeline can show when the agent audibly stops.
- [ ] Energy gate (`src/metrics/energy-gate.ts`): user-speech onset and offset from the RMS of the 16 kHz uplink frames, with a threshold, hysteresis, and a short hangover. It works the same on mic audio and simulated audio.
- [ ] Timeline model (`src/metrics/timeline.ts`): builds You and Agent segments on one monotonic clock (`performance.now()`), marks overlaps, and places barge-in markers.
- [ ] Barge-in latency (`src/metrics/barge-in.ts`): for each user onset that falls inside an agent-speaking segment, record `t_user_onset`, `t_yield` (when the `yield` event is received) and `t_agent_stopped` (when playout reports silence after the flush). Compute `yield_latency = t_yield - t_user_onset` and `stop_latency = t_agent_stopped - t_user_onset`.
- [ ] `MockTransport` (`src/transport/mock.ts`): an in-browser server simulator that speaks the same events (see the mock design below) and emits 48 kHz audio the playback worklet can play (generated PCM, for example a speech-like formant tone, so it also works in headless browsers).
- [ ] `WebSocketTransport` (`src/transport/websocket.ts`): connect, send `{"type":"session.start","mode":"qa","greeting":false}`, wait for `session.ready` and check `input_sample_rate` 16000 / `output_sample_rate` 48000, stream binary uplink frames, handle binary downlink audio and JSON events, send `{"type":"session.end"}` on End call. Map `error` events and close codes to readable messages. Ignore unknown event types.
- [ ] Build the UI (see [UI](#ui)) with shadcn components: header and mode controls, call controls, status and captions, timeline canvas, latency panel.
- [ ] Mode selection: if `VITE_AMPHION_SERVER_URL` (or the URL field) is empty, start in Mock. If a URL is set, Live is available, but mock stays the safe fallback if the connection fails.
- [ ] Tests: `bun test` for the energy gate, the timeline builder, and the barge-in math, using synthetic frame sequences (including a scripted barge-in with known timestamps).
- [ ] Write `apps/amphion-barge-in/README.md`: how to run (`bun install && bun run dev`), mock vs live, the server URL format, and the latency definitions.
- [ ] Record the PR media in mock mode: at least one screenshot (timeline with a barge-in marker and a latency value visible) and at least one video (the simulated conversation running, showing a barge-in where the agent lane stops and the latency appears). Attach both to the PR.
- [ ] Open exactly one PR that touches only `apps/amphion-barge-in/`.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/amphion-barge-in --template react-ts` (create-vite v9, Vite 8, React 19 as of planning). It is the official Vite React + TypeScript scaffold, it runs on Bun, and it is enough for a single-page audio app. Move the result into `apps/amphion-barge-in/`.
- **Runtime and package manager:** Bun only (`bun install`, `bun run dev`, `bun test`), with `bunfig.toml` `minimumReleaseAge = 259200` created before the first install.
- **UI:** shadcn/ui with the minimalist preset, using its default components and layout. Initialize it with Bun against the Vite project, for example `bunx --bun shadcn@latest init` and pick the minimalist preset, or apply the preset afterwards with `bunx --bun shadcn@latest apply <preset>`. If the CLI has no preset literally named "minimalist", use the sharp, boxy **Lyra** style, which shadcn describes as its minimalist style, and note the choice in the PR.
- **Bookmarked tech:** AmphionLive (https://github.com/AmphionTeam/AmphionLive). The demo is a client of its documented WebSocket protocol. It does not vendor AmphionLive code. Upstream's browser client (`harness/hosts/web/client.js`) and mock server (`harness/hosts/web/mock_server.mjs`) are the references for protocol behavior.
- **Audio:** native browser APIs only: `getUserMedia`, `AudioContext`, and `AudioWorklet` for capture, resampling, and playback. No audio library is needed.
- **Timeline rendering:** a `<canvas>` drawn with plain 2D calls. It is simple, and it updates smoothly while audio streams.
- **Tests:** `bun test` for the critical logic only (energy gate, timeline, barge-in math). No UI or scaffold tests.

## File layout

```
apps/amphion-barge-in/
  PLAN.md                         # this file
  README.md                       # run instructions, mock vs live, latency definitions
  package.json
  bunfig.toml                     # [install] minimumReleaseAge = 259200
  bun.lock
  components.json                 # shadcn
  index.html
  vite.config.ts
  public/
    worklets/
      capture-worklet.js          # mic -> 16 kHz mono PCM16, 20 ms frames
      playback-worklet.js         # 48 kHz PCM16 queue, flush on yield, playout level/active reports
  src/
    main.tsx
    App.tsx
    index.css
    components/
      ui/                         # shadcn components
      ModeControls.tsx            # Mock/Live switch, server URL, optional credential, input source
      CallControls.tsx            # Start / End call, status
      Captions.tsx                # agent reply text (reply.text deltas, reply.done text)
      Timeline.tsx                # two-lane canvas: You / Agent, overlap, barge-in markers
      LatencyPanel.tsx            # latest + list of barge-in latencies
    protocol/
      types.ts                    # documented AmphionLive event types (subset used here)
      transport.ts                # VoiceTransport interface (adapter boundary)
    transport/
      websocket.ts                # Live: real AmphionLive server
      mock.ts                     # Mock: in-browser protocol simulator
      mock-script.ts              # scripted conversation with barge-ins
    audio/
      capture.ts                  # worklet wiring, resample to 16 kHz
      playback.ts                 # worklet wiring, flush, playout state
    metrics/
      energy-gate.ts              # user speech onset/offset
      timeline.ts                 # segments, overlaps
      barge-in.ts                 # latency computation
    metrics/__tests__/
      energy-gate.test.ts
      timeline.test.ts
      barge-in.test.ts
```

## AmphionLive integration (real vs mock)

### What upstream documents

Sources (upstream commit `eb6a817`):

- Integration guide (realtime voice API): https://github.com/AmphionTeam/AmphionLive/blob/main/harness/hosts/web/api-guide.html
- Browser client with "PROTOCOL NOTES": https://github.com/AmphionTeam/AmphionLive/blob/main/harness/hosts/web/client.js
- Upstream mock server (same protocol): https://github.com/AmphionTeam/AmphionLive/blob/main/harness/hosts/web/mock_server.mjs
- Python realtime example: https://github.com/AmphionTeam/AmphionLive/blob/main/harness/hosts/web/realtime_client.py
- Model server WebSocket protocol table: https://github.com/AmphionTeam/AmphionLive/blob/main/model_serving/README.md#websocket-protocol
- 0.6B model: https://huggingface.co/AmphionLive/AmphionLive-1.0-0.6B and the Colab notebook https://github.com/AmphionTeam/AmphionLive/blob/main/examples/colab/AmphionLive-0.6B.ipynb

The WebSocket protocol **is documented**. Summary of the parts this demo uses:

- **Transport:** one bidirectional WebSocket per conversation. JSON text messages carry control events, and binary messages carry audio. Use raw PCM, meaning no Opus subprotocol. Upstream says "Omit the audio subprotocol to stream raw PCM."
- **Audio:** uplink is 16 kHz mono PCM16 little-endian. The guide says to send 640 bytes (20 ms) every 20 ms. Downlink is 48 kHz mono PCM16 little-endian, in chunks of any size. The live server sends 80 ms messages (7680 bytes), and older notes say 160 ms.
- **The mic is the clock:** "one 80 ms frame runs per 80 ms of audio received". The client must keep sending audio, or silence, continuously after `session.ready`.
- **Client → server:**
  - `{"type":"session.start","mode":"qa"}`, which must be the first message. Optional fields: `greeting`, `show_prompt`, `instructions`, `base_prompt`.
  - Binary microphone audio.
  - `{"type":"session.end"}`, then close.
- **Server → client:**
  - `{"type":"session.ready","input_sample_rate":16000,"output_sample_rate":48000,"frame_ms":80}`
  - `{"type":"queue","position":n}` while a gateway holds the socket
  - Binary assistant speech
  - `{"type":"reply.started","frame":n}`
  - `{"type":"reply.text","frame":n,"delta":"..."}`
  - `{"type":"reply.done","frame":n,"reason":"eos|yield|next_reply|session_end","text":"..."}`
  - `{"type":"yield","frame":n,"prob":p}`: "user barged in: drop every unplayed sample now, and ignore audio until the next reply.started"
  - `{"type":"stats",...}` about every 2 s
  - `{"type":"error","message":"...","code"?:"..."}`
  - Optional: `user.text` captions of the user's words, on servers with user ASR enabled.
- **Barge-in is decided by the model:** upstream says interruptions are controlled by the model's yield prediction. The browser's own loudness check only updates a "listening" indicator. Only a model `yield` clears playback.

### Endpoints and auth (two documented shapes)

| Server kind | WebSocket URL | Auth |
| --- | --- | --- |
| Raw model server (`model_serving/`) | `ws://127.0.0.1:8765` (binds 127.0.0.1 only; reached through an SSH tunnel) | none documented |
| Gateway / API | `wss://<host>/v1/realtime` (also `/`) | `Authorization: Bearer <SK>` for non-browser clients. Browsers cannot set headers, so they use `POST /auth/ws-ticket` and then `?ticket=<one-time ticket>`, or `?access_token=<token>` |

The server URL field accepts a full `ws://` or `wss://` URL, for example `ws://127.0.0.1:8765` or `wss://host/v1/realtime`. The demo does not guess paths.

### Adapter boundary

Everything above `src/protocol/transport.ts` talks to one interface:

```ts
interface VoiceTransport {
  readonly kind: "mock" | "live";
  connect(): Promise<void>;                 // resolves after session.ready
  sendAudio(pcm16k: ArrayBuffer): void;     // 16 kHz mono PCM16 uplink frame
  end(): Promise<void>;                     // session.end, then close
  onEvent(cb: (e: ServerEvent) => void): void;   // JSON events (reply.*, yield, error, ...)
  onAudio(cb: (pcm48k: ArrayBuffer) => void): void; // agent speech
  onState(cb: (s: TransportState) => void): void;   // connecting | ready | queued | closed | error
}
```

- **`WebSocketTransport` (Live)** implements this over a real AmphionLive WebSocket using the documented messages above.
- **`MockTransport` (Mock)** implements the same interface in the browser and emits the same events and audio, so the timeline, captions, playback flush and latency code are identical in both modes.

### Mock design

- Emits `session.ready` (16000 / 48000 / 80), then `reply.started`, binary 48 kHz agent audio in 80 ms chunks, `reply.text` deltas, and `reply.done`.
- **Barge-in:** when the user input (simulated or mic) is loud during an agent reply for about 3 × 80 ms frames, it sends `{"type":"yield","frame":n,"prob":0.9}` and ends the reply with `reply.done` `reason:"yield"`. This matches upstream `mock_server.mjs` ("Loud input for 3 frames during a reply yields").
- **Scripted conversation** (default input in mock, no mic needed), about 20–30 s and loopable:
  1. The user asks something. The agent starts a long answer.
  2. Mid-answer the user cuts in. The agent yields and stops. The UI shows barge-in #1 and its latency.
  3. The agent answers the new question.
  4. The user cuts in again. Barge-in #2.
  5. The call ends.
- The simulated agent's audio is generated PCM (a speech-like tone), so playback, the playout-stop detection, and the flush all run for real in mock mode. If audio output is blocked by autoplay rules, the timeline still advances from the script clock, and the PR video is still meaningful because it is visual.

### Barge-in latency definition

All times use the browser's monotonic clock (`performance.now()`):

- `t_user_onset`: start of the first uplink frame (mic or simulated) that the energy gate marks as speech **while the agent is audibly speaking**. This is a client-side estimate. Upstream sends no "user started talking" event, and `user.text` captions are optional and lag.
- `t_yield`: when the `yield` JSON event is received.
- `t_agent_stopped`: when the playback worklet reports that it is no longer playing agent audio after the flush.
- **Yield latency** = `t_yield - t_user_onset`. **Stop latency** = `t_agent_stopped - t_user_onset`. The UI labels both, and marks mock-mode values as "simulated".

In Live mode the numbers include network round-trip and server frame time (80 ms frames). Say this in the README, and do not present them as model-only latency.

## UI

Single page, shadcn minimalist defaults:

1. **Header:** "AmphionLive · Barge-in playground", a **Mock** / **Live** badge, and a link to the source post and upstream repo.
2. **Setup card:**
   - Mode `ToggleGroup` (Mock | Live).
   - Live: server URL `Input` (placeholder `ws://127.0.0.1:8765`), optional credential `Input` (password type, in memory only).
   - Mock: input source `ToggleGroup` (Simulated user | Microphone).
3. **Call controls:** **Start call** / **End call**, and a status line (Connecting, Queued, Listening, Agent speaking, You interrupted, Ended, plus error text).
4. **Speaking indicator:** two small labeled dots, **You** and **Agent**, lit when each is active, with an **Overlap** state while the user talks over the agent.
5. **Captions:** the agent's current reply text. It is struck through or faded after a `yield`.
6. **Timeline:** a scrolling canvas with two lanes, **You** on top and **Agent** below, over the last ~30 s. Overlaps are shaded. Each barge-in gets a vertical marker at `t_user_onset` and a second tick at `t_agent_stopped`, labeled with the stop latency in ms.
7. **Latency panel:** a big "Last barge-in" number (stop latency), the yield latency underneath, and a small table of all barge-ins in this call (#, time, yield latency, stop latency).

## Acceptance criteria

- `cd apps/amphion-barge-in && bun install && bun run dev` starts the app, and `bunfig.toml` with `minimumReleaseAge = 259200` exists.
- With no server URL, the app starts in **Mock** mode and the badge says Mock.
- In mock mode with the simulated user, pressing **Start call** plays the scripted conversation without a microphone. The timeline shows You and Agent segments, at least two barge-in markers appear, and the latency panel shows yield and stop latency in ms for each.
- In mock mode, a `yield` flushes queued agent audio, and the agent lane ends at the playout stop, not at some later scripted time.
- Live mode can be selected and a server URL entered. The client sends `session.start` with `mode: "qa"` first, waits for `session.ready`, streams 16 kHz PCM16 uplink frames continuously (silence when the user is quiet), plays 48 kHz downlink audio, and handles `reply.*`, `yield`, `error` and close codes without crashing. When the server is unreachable, it shows a readable error and offers to switch to Mock.
- Both transports go through the `VoiceTransport` interface. The UI and metrics code do not import WebSocket specifics.
- `bun test` passes for the energy gate, timeline and barge-in math.
- No secrets are committed. The credential field is never persisted or logged.
- One PR, touching only `apps/amphion-barge-in/`, with at least one screenshot and one video of the running app (mock mode is fine).

## PR requirements

- Exactly **one** pull request for this demo, in `UID-2/tech-demos`. Never create a new repository.
- The PR changes **only** files under `apps/amphion-barge-in/`. It does not touch the repo root, `skills/`, `tracking/`, or other apps.
- The PR description attaches **at least one screenshot AND at least one video** of the running app. Mock mode with the simulated user is acceptable and expected. The screenshot should show the timeline with a barge-in marker and a latency value. The video should show the conversation playing and at least one barge-in where the agent stops.
- The PR description says whether Live mode was tested against a real AmphionLive server. If it was not, it says so plainly.

## Deferred items

- Delegation and coding-agent hand-off visualization (`task.update`, `confirm.request`).
- Opus transport (`livecode.opus.v1`).
- Browser ticket auth (`POST /auth/ws-ticket`) and a same-origin Bun proxy that adds `Authorization` server-side for gateway deployments.
- Using upstream `user.text` captions to show the user's words, and comparing energy-gate onsets against them.
- Exporting the timeline and latency log (JSON/CSV).
- Comparing model sizes (0.6B vs 1.7B/4B/9B) on barge-in latency.
