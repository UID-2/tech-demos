# PLAN: Gemini Transcribe Studio (`apps/gemini-transcribe-studio/`)

- **Approved:** 2026-12-11 by Preston
- **Source post:** [smartcoded on Google's two new speech-to-text models](https://x.com/smartcoded/status/2131298428080603461)
- **Upstream docs:**
  - Audio transcription guide (`gemini-transcribe-1`): https://ai.google.dev/gemini-api/docs/transcribe
  - Live transcription guide (`gemini-transcribe-live-1`): https://ai.google.dev/gemini-api/docs/live-api/live-transcribe
  - Model pages: https://ai.google.dev/gemini-api/docs/models/gemini-transcribe-1 and https://ai.google.dev/gemini-api/docs/models/gemini-transcribe-live-1
  - Interactions API reference: https://ai.google.dev/api-reference/interactions-api/create-interaction
  - Live API WebSocket reference: https://ai.google.dev/api/live
  - Pricing: https://ai.google.dev/gemini-api/docs/pricing · Rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- **Docs checked while planning:** 2026-12-11. `@google/genai` npm `latest` was 3.9.0 (published 2026-12-10 00:17 UTC); 3.8.0 was published 2026-12-08 03:06 UTC.

## Goal

For a single user, this demo shows Google's two new speech-to-text models in the Gemini API. **Gemini Transcribe Live 1** (`gemini-transcribe-live-1`) streams live captions from the microphone: rough interim text that firms up into final segments. **Gemini Transcribe 1** (`gemini-transcribe-1`) transcribes a dropped audio file with word-level timestamps and speaker labels, biased by a custom word list. The app is a small Bun + React app with two tabs, **Live** and **File**, and it exports the transcript to Markdown or SRT. "It works" means: with no `GEMINI_API_KEY`, the app starts in **Mock / Demo mode** and both tabs run fully from a built-in multi-speaker sample (simulated live streaming, clickable word timestamps, speaker colors, word-list highlighting, working `.md` / `.srt` export); with `GEMINI_API_KEY` set on the local dev server, **Live mode** calls the real Gemini API through that server, so the key never reaches the browser or the repo. `bun test` and `bun run build` pass, and one PR shows a screenshot and a video of the app running in Mock mode.

## Verified API / SDK facts

Checked on 2026-12-11 against the Google AI for Developers docs and API reference above, and against the published `@google/genai` package on npm (its `.d.ts` and bundled source). **Both models are publicly documented and listed with free-tier and paid pricing on the Gemini API.** Nothing below was exercised with a real API key, so exact response details that only a real call would show are marked as risks.

### Model IDs and availability

| Item | Finding | Source |
| --- | --- | --- |
| File / batch model | `gemini-transcribe-1`. Model page lists it as **Stable** (`Stable: gemini-transcribe-1`), latest update December 2026. No preview suffix. | model page |
| Streaming model | `gemini-transcribe-live-1`. Listed as **Stable**, latest update December 2026. No preview suffix. | model page |
| Previous generation | `gemini-3.5-transcribe` is listed on the pricing page as the previous-generation model ("We recommend upgrading to Gemini Transcribe 1"). Do not use it. | pricing |
| Live API status | The Live API reference page says "The Live API is in preview." The Transcribe Live 1 model itself is listed as stable. | Live API reference, model page |
| Public callability | Both are documented with public REST / SDK / WebSocket examples and pricing. **Not tested with a key during planning.** | docs |

### `gemini-transcribe-1`: file transcription (Interactions API)

- **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/interactions`, authenticated with the header `x-goog-api-key: $GEMINI_API_KEY`. Poll a background interaction with `GET .../v1beta/interactions/{id}`.
- **SDK:** `@google/genai` (JavaScript). The docs use `new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } })` and `ai.interactions.create({ model, input, generation_config })`. The SDK reads the key from `GEMINI_API_KEY` when no `apiKey` is passed.
- **Audio input:** `input: [{ type: "audio", uri, mime_type }]` after `ai.files.upload({ file, config: { mimeType } })`, or inline base64 in `data` instead of `uri`. Documented options: Files API upload, external HTTP or signed URLs (up to 15 MB), registered GCS URIs (up to 2 GB), or inline base64. The File input methods page says inline data is for files "under 100MB". Files API files are kept 48 hours, up to 2 GB each.
- **Supported audio MIME types:** `audio/wav`, `audio/mp3`, `audio/aiff`, `audio/aac`, `audio/ogg`, `audio/flac`, `audio/mpeg`, `audio/m4a`, `audio/l16;rate=<rate>`, `audio/opus`, `audio/webm`.
- **Configuration** goes in `generation_config.transcription_config`:
  - `language_codes`: BCP-47 array. Omitted or `[]` means automatic detection.
  - `custom_vocabulary`: array of up to 1,000 terms.
  - `mode`: `"verbatim"` (default) or `"smart"`, or an object `{"type": "verbatim", ...}` / `{"type": "smart", "source_text": ...}`.
  - Word timestamps: `mode: { "type": "verbatim", "timestamp_granularities": ["word"] }`.
  - Speaker diarization: `mode: { "type": "verbatim", "diarization_mode": "speaker" }`.
  - Both together (recordings up to 15 minutes): `mode: { "type": "verbatim", "diarization_mode": "speaker", "timestamp_granularities": ["word"] }`.
  - Smart mode cannot be combined with `timestamp_granularities` or `diarization_mode`.
- **Long audio:** for 1–8 hour recordings the docs say to set `background: true` on `interactions.create` and poll `interactions.get(id)` until `status == "completed"`.
- **Response:**
  - Full transcript text in `response.output_text` (SDK convenience field; raw REST puts text in `steps[0].content[0].text`).
  - In verbatim mode the response carries `word_info` annotations on the interaction content. The docs' JS example walks `response.steps[].content[].annotations[]` and keeps entries with `type === "word_info"`.
  - `WordInfo` fields (reference + SDK types): `type: "word_info"`, `text`, `start_offset`, `end_offset`, `speaker`, `language_code`, `start_index`, `end_index`.
  - With `timestamp_granularities: ["word"]`, each `word_info` is one word with `start_offset` and `end_offset`. Without timestamps (plain verbatim or diarization only), each `word_info` spans a whole segment (`text` is the segment text, plus `speaker` and/or `language_code`, no offsets).
  - `start_index` / `end_index` are **UTF-8 byte offsets** into `content.text`.
  - Speaker labels: the guide shows labels like `spk:0` / `spk:1`; the API reference and SDK types show `spk_1` / `spk_2`. Treat the label as an opaque string.
- **Limits:** up to 8 hours per request for transcription and word timestamps; diarization supports up to 8 speakers on recordings up to 15 minutes; custom vocabulary up to 1,000 terms; up to 93 languages. Batch API, Flex, and Priority are not supported.
- **Pricing:** free tier "Free of charge" for input and output (free-tier content may be used to improve Google's products). Paid: $1.25 / 1M audio input tokens, $7.50 / 1M text output tokens, about $0.19 per audio hour by Google's estimate.
- **Rate limits (free tier):** 30 RPM, 100,000 TPM, 300 RPD.

JavaScript shape from the docs, extended with the documented combined mode and vocabulary:

```js
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } }); // key from GEMINI_API_KEY

const audioFile = await ai.files.upload({ file, config: { mimeType } });
const response = await ai.interactions.create({
  model: "gemini-transcribe-1",
  input: [{ type: "audio", uri: audioFile.uri, mime_type: audioFile.mimeType }],
  generation_config: {
    transcription_config: {
      custom_vocabulary: ["Kubernetes", "BigQuery"],
      mode: { type: "verbatim", diarization_mode: "speaker", timestamp_granularities: ["word"] },
    },
  },
});
// response.output_text; word_info annotations in response.steps[].content[].annotations[]
```

### `gemini-transcribe-live-1`: streaming transcription (Live API over WebSockets)

- **Endpoint (API key):** `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${GEMINI_API_KEY}` (from the docs' raw WebSocket example).
- **Endpoint (ephemeral token):** `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${EPHEMERAL_TOKEN}`. Tokens are created server-side (`POST /v1beta/auth_tokens`; SDK `authTokens`). The docs recommend ephemeral tokens for browser apps so the API key is not exposed in client code. Connecting to plain `BidiGenerateContent` with a token fails with `WS 1008`.
- **Setup (first message):**
  ```json
  { "setup": {
      "model": "models/gemini-transcribe-live-1",
      "generationConfig": { "responseModalities": ["TEXT"] },
      "inputAudioTranscription": { "languageCodes": [], "customVocabulary": ["Gemini"] }
  } }
  ```
  Wait for `setupComplete` before sending audio. `inputAudioTranscription.mode` is `"VERBATIM"` (default) or `"SMART"`.
- **Audio:** raw 16-bit PCM, mono, little-endian, at 16 kHz or 8 kHz. Recommended 100 ms chunks. Sent as
  `{"realtimeInput": {"audio": {"data": "<base64 PCM>", "mimeType": "audio/pcm;rate=16000"}}}`.
  End of stream: `{"realtimeInput": {"audioStreamEnd": true}}` (only when automatic activity detection is on, which is the default). Manual VAD uses `realtimeInput.activityStart` / `activityEnd` with `realtimeInputConfig.automaticActivityDetection.disabled: true`.
- **Responses:** inside `serverContent`:
  - `interimInputTranscription`: low-latency, speculative partial text while the speaker talks (the "rough" text). The docs say to use it for live preview captions.
  - `inputTranscription`: the finalized text, with `languageCode` when detected. In `VERBATIM` mode it is the current speech segment and the client **appends** it. In `SMART` mode it is the cumulative cleaned transcript and the client **replaces** its buffer.
  - Other fields: `setupComplete`, `goAway`, `usageMetadata`, `voiceActivity`.
- **Limits:** sessions up to 10 minutes of continuous streaming; 88 languages; custom vocabulary up to 1,000 terms; **no speaker diarization and no word-level timestamps** in live sessions (`word_timestamp` or `diarization` set on the Live API returns `400 INVALID_ARGUMENT`).
- **Inactivity:** the Live API closes a session with `1008` after 120 seconds without client messages.
- **Pricing:** free tier "Free of charge". Paid: $2.50 / 1M audio input tokens, $15.00 / 1M text output tokens, about $0.38 per hour by Google's estimate.
- **Rate limits (free tier):** 50,000 TPM; RPM and RPD "Not set".

### SDK version and `minimumReleaseAge`

- `@google/genai` 3.8.0 and 3.9.0 both contain the Interactions client (`ai.interactions.create`, `ai.interactions.get`), `generation_config.transcription_config` with `custom_vocabulary`, verbatim `timestamp_granularities` / `diarization_mode`, `WordInfo`, and the Live `inputAudioTranscription` / `interimInputTranscription` / `inputTranscription` types.
- 3.9.0 was about 39 hours old at planning time, so the 3-day `minimumReleaseAge = 259200` will hold it back. **3.8.0 was about 84 hours old and is fine.** Use `@google/genai@3.8.0` (exact) if the resolver does not pick a suitable older version by itself. Do not weaken `minimumReleaseAge`.
- The SDK's browser build uses the same `GoogleGenAI` class, but this plan keeps the SDK on the server only (see Architecture), so the browser bundle never needs it.

### Not verified (risks)

- The exact string format of `start_offset` / `end_offset` on `word_info` (for example `"1.5s"` vs another duration form) is not shown in the docs. The SDK describes a similar offset elsewhere as "a decimal number of seconds followed by an 's' suffix". The parser must be tolerant (see File pipeline).
- The exact speaker label format (`spk:0` vs `spk_1`) differs between the guide and the reference.
- Whether the Live API sends server messages as text or binary WebSocket frames. The SDK handles both (`Blob` and `ArrayBuffer`), so the relay must too.
- Whether a real key can call both models without extra allow-listing. The docs list them as stable and priced, but no live call was made while planning.
- Inline base64 audio through the Interactions API for `gemini-transcribe-1` is listed by the guide ("inline base64 audio"), but the JS examples use Files API upload.

## MVP + outs

### MVP

- **One page, two tabs: Live and File.** A header with a **Mock** / **Live** mode badge and a mode switch.
- **Mock / Demo mode (default):** used whenever the local server reports that no `GEMINI_API_KEY` is set, and always selectable with the switch. No key, no mic, and no network needed.
  - A built-in **multi-speaker sample** (two or three speakers, about 30–45 s) with a scripted transcript: words with start/end times, speaker labels, and a default custom word list (for example `Kubernetes`, `Gemini`, `BigQuery`).
  - **Live tab (mock):** "Play sample" streams the sample script as timed `interim` → `final` events through the same live-transcript reducer the real path uses, so rough interim text appears and is replaced by final segments.
  - **File tab (mock):** "Load sample" (or dropping any file while in Mock) shows the sample transcript with clickable words, speaker colors, word-list highlights, and a working audio player for the sample.
- **Live mode (only when the server has `GEMINI_API_KEY`):**
  - **Live tab:** microphone → 16 kHz PCM16 → local WebSocket relay → `gemini-transcribe-live-1`. Interim text is shown greyed/italic; each finalized segment is appended.
  - **File tab:** dropped file → local server → `gemini-transcribe-1` with word timestamps, speaker diarization, and the custom word list.
- **File tab features (both modes):** click any word to seek the audio player to that word's start; the word under the playhead is highlighted during playback; speakers are color-coded with a legend; a custom word list box (comma- or newline-separated, max 1,000 terms) that highlights matching words, and in Live mode is sent as `custom_vocabulary` on the next transcription.
- **Export:** **Markdown** and **SRT** downloads for the current transcript in both tabs.
- **Key handling:** the key lives only in the local dev server's environment (`GEMINI_API_KEY`, for example from `apps/gemini-transcribe-studio/.env`, which the root `.gitignore` already ignores via `.env*`). The browser never sees it.
- **Minimal tests** (`bun test`) for critical logic only: Interactions response parsing, offset parsing, speaker turns, Markdown/SRT export, the live interim/final reducer, vocabulary matching, and the relay's key handling.

### Outs

- Smart transcription and voice editing (`mode: "smart"` / `"SMART"`, `source_text`). The demo uses verbatim so timestamps and speakers are available.
- Live-tab speaker labels or timestamps (not supported by `gemini-transcribe-live-1`).
- Files longer than 15 minutes with diarization, background-mode polling for multi-hour files, and chunked uploads (deferred).
- Ephemeral tokens in the browser (deferred; the local relay keeps the key server-side without them).
- Translation, summarization, editing transcripts in place, saving to disk or a database, accounts, deployment, mobile polish.

## Architecture

```
Browser (React + shadcn Lyra)
 ├─ Mode: Mock (default if server has no key) | Live (only if server has key)
 ├─ Live tab
 │   ├─ Mock: sample script player ── timed interim/final events ─┐
 │   └─ Live: mic ─ AudioWorklet ─ 16 kHz PCM16 (100 ms) ─ ws /api/live ─┐
 │                                                        ▼
 │                                       live reducer: { finals[], interim }
 ├─ File tab
 │   ├─ Mock: sample audio + sample word_info fixture ─┐
 │   └─ Live: dropped file ─ POST /api/transcribe ─────┤
 │                                                     ▼
 │                         normalized words [{text,start,end,speaker}] ─▶ clickable transcript
 └─ Export: toMarkdown(words) / toSrt(words) ─▶ download .md / .srt

Local server (Bun.serve, server/index.ts; dev: Vite middleware or proxy)
 ├─ GET  /api/config        ─▶ { hasKey: boolean }   (never returns the key)
 ├─ POST /api/transcribe    ─▶ @google/genai on the server ─▶ gemini-transcribe-1 (Interactions API)
 └─ WS   /api/live          ─▶ relay to wss://…BidiGenerateContent?key=GEMINI_API_KEY (gemini-transcribe-live-1)
```

### Mock vs Live mode

- On load the browser calls `GET /api/config`. If `hasKey` is false, the app is in **Mock** and the Live option is disabled with the hint "Set GEMINI_API_KEY in .env to enable Live mode". If `hasKey` is true, Mock stays the default and the user can switch to Live.
- If `bun run dev` cannot reach `/api/config` (for example a static preview), treat it as Mock.
- Mock events and fixtures use the **same normalized shapes** as the Live path, so the reducer, transcript view, and exporters are identical in both modes.
- Everything Mock shows is labeled "Demo data (simulated)".

### Live tab transport

- **Adapter:** `LiveTranscriber` interface with `start()`, `sendAudio(pcm16: ArrayBuffer)`, `stop()`, and events `interim(text)`, `final(text)`, `status`, `error`. Implemented by `RelayLiveTranscriber` (Live) and `MockLiveTranscriber` (Mock).
- **Capture (Live):** `getUserMedia({ audio: true })` → `AudioContext` → `AudioWorklet` that downsamples to 16 kHz mono, converts to PCM16 little-endian, and posts ~100 ms chunks (3,200 bytes). The main thread base64-encodes each chunk and sends it to `/api/live` as the documented `realtimeInput.audio` JSON.
- **Relay (`server/live-relay.ts`):** accepts the browser WebSocket on `/api/live`. On the first browser message it opens the upstream socket to `BidiGenerateContent?key=...`, sends the setup message for `models/gemini-transcribe-live-1` with `responseModalities: ["TEXT"]`, `languageCodes: []`, optional `customVocabulary`, and `mode: "VERBATIM"`, waits for `setupComplete`, then forwards browser `realtimeInput` messages upstream and upstream messages back to the browser unchanged. It accepts text and binary upstream frames. It never sends the key or the upstream URL to the browser, and never logs the key. When the browser sends `audioStreamEnd` or closes, it closes upstream cleanly. If no key is set, it refuses with a clear error.
- **Reducer (`src/live/transcript-reducer.ts`):** `interimInputTranscription.text` replaces the current interim text; `inputTranscription.text` appends a final segment and clears the interim. Show the detected `languageCode` if present.

### File tab transport

- **Mock:** load `src/mock/sample-transcript.json` (a fixture shaped like the documented Interactions response: `output_text` plus `steps[].content[].annotations[]` with `word_info`) and parse it with the same parser used for real responses. The sample audio is a committed WAV in `public/samples/` whose length matches the fixture timings. Generate it with a script (for example simple tones or synthesized speech under a permissive license); state its origin in the README.
- **Live:** browser sends the file bytes and the word list to `POST /api/transcribe` (multipart). The server maps the browser MIME type to a supported one, uploads with `ai.files.upload` (or sends inline base64 for small files), calls `ai.interactions.create` with `gemini-transcribe-1`, verbatim mode, `timestamp_granularities: ["word"]`, `diarization_mode: "speaker"` and `custom_vocabulary`, then returns the raw interaction JSON to the browser. The browser parses it. Server errors (401/403 bad key, 429 quota, 400 bad audio or file over 15 minutes with diarization) are returned as readable messages.
- **Parser (`src/file/parse-interaction.ts`):** collect `word_info` annotations; parse offsets to seconds; if a `word_info` has no offsets, split its segment text into words with unknown times; normalize speaker labels to display names ("Speaker 1", "Speaker 2", …) in order of first appearance; keep words without a speaker as "Unknown".
- **Offset parsing (`parseOffset`):** accept `"<number>s"`, plain numeric strings, and `{seconds, nanos}` objects; return `null` otherwise. Never throw on an unexpected format.
- **Click to seek:** clicking a word sets `audio.currentTime = word.start` and plays. During playback, find the active word by binary search on start times.

### Export

- **Markdown:** title, then one paragraph per speaker turn: `**Speaker 1** [00:00:01.200] text…`. Words from the custom list can be bolded.
- **SRT:** cues grouped by speaker turn, split at about 42 characters or 6 seconds, or at gaps over 1 s. Timestamps `HH:MM:SS,mmm`. Prefix cue text with `[Speaker N]` when speakers are known. Words without timestamps are skipped with a note, or fall back to one cue.
- **Live tab export:** live segments have no timestamps (the Live model returns none), so Live SRT uses client arrival times of final segments and the UI labels them "approximate". Markdown for Live is plain paragraphs.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md`, and this plan.
- [ ] Scaffold: `bun create vite /tmp/gemini-transcribe-studio --template react-ts`. Move the generated files into `apps/gemini-transcribe-studio/`, keeping the existing `PLAN.md`, and delete the scratch directory. (Scaffolding straight into `apps/gemini-transcribe-studio/` fails because the directory already holds `PLAN.md`; create-vite cancels on a non-empty directory.)
- [ ] Before any install, create `apps/gemini-transcribe-studio/bunfig.toml`:
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- [ ] `bun install`, then check that `bun run dev` serves the scaffold.
- [ ] Add shadcn/ui in the Lyra style (`style: radix-lyra`; shadcn has no preset named "minimalist"). Add `tabs`, `button`, `input`, `textarea`, `badge`, `card`, `switch`, `toggle-group`, `alert`, `separator`, `progress`.
- [ ] Add the server dependency: `bun add @google/genai@3.8.0` (exact), unless a newer version older than 3 days is available by then. Record the installed version in the README.
- [ ] Write `server/index.ts` (`Bun.serve`): `GET /api/config` → `{ hasKey }`; `POST /api/transcribe`; WebSocket `/api/live`. In dev, serve the Vite app through the same server (Vite in middleware mode) or run Vite with a proxy for `/api` to the Bun server; pick one and document it. `bun run dev` must start everything with one command.
- [ ] Write `server/transcribe-file.ts`: upload or inline the audio, call `gemini-transcribe-1` with the documented config, return the interaction JSON or a readable error. Keep the key only in server memory from `process.env.GEMINI_API_KEY`.
- [ ] Write `server/live-relay.ts`: the WebSocket relay described above, including `setupComplete` handling, text/binary frames, `audioStreamEnd`, and clean close.
- [ ] Add `.env.example` with `GEMINI_API_KEY=` (empty) and a comment. Never create or commit a real `.env` with a key.
- [ ] Write `public/worklets/capture-worklet.js`: mic → 16 kHz mono PCM16, ~100 ms chunks.
- [ ] Create the Mock sample: `scripts/make-sample.ts` (or a committed asset) producing `public/samples/multi-speaker-sample.wav`, the fixture `src/mock/sample-transcript.json` in the documented response shape, and `src/mock/live-script.ts` (timed interim/final events for the same conversation).
- [ ] Write `src/live/transport.ts` (`LiveTranscriber`), `src/live/relay-live.ts`, `src/live/mock-live.ts`, and `src/live/transcript-reducer.ts`.
- [ ] Write `src/file/parse-interaction.ts`, `src/file/offsets.ts`, `src/file/speakers.ts`, and `src/file/vocab.ts` (parse the word list, max 1,000 terms, case-insensitive match ignoring surrounding punctuation).
- [ ] Write `src/export/markdown.ts` and `src/export/srt.ts`, plus a small download helper.
- [ ] Build the UI (see [UI](#ui)).
- [ ] Mode selection from `GET /api/config`, defaulting to Mock.
- [ ] Tests: `bun test` as listed in [Test plan](#test-plan).
- [ ] Run `bun test` and `bun run build`; both must pass.
- [ ] Write `apps/gemini-transcribe-studio/README.md`: run steps (`bun install && bun run dev`), Mock vs Live, where to put `GEMINI_API_KEY`, sample audio origin, export formats, and known limits.
- [ ] Record the PR media in Mock mode: at least one screenshot and one video (see [Demo capture](#demo-capture)). Attach both to the PR.
- [ ] Open exactly one PR that touches only `apps/gemini-transcribe-studio/`. In the PR description, state whether Live mode was tested against the real Gemini API.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/gemini-transcribe-studio --template react-ts` (official Vite + React + TypeScript scaffold, runs on Bun). Move the result into `apps/gemini-transcribe-studio/`.
- **Runtime and package manager:** Bun only (`bun install`, `bun run dev`, `bun test`). `Bun.serve` provides the local HTTP + WebSocket server with no extra framework. `bunfig.toml` with `minimumReleaseAge = 259200` is created before the first install.
- **UI:** shadcn/ui in the Lyra style (`style: radix-lyra`), the minimalist style, with default components and layout.
- **Bookmarked tech:** Gemini Transcribe 1 and Transcribe Live 1 through the official `@google/genai` SDK on the server (file transcription) and the documented raw Live API WebSocket protocol through a server relay (streaming). Pin `@google/genai@3.8.0` to satisfy `minimumReleaseAge` (see SDK version above).
- **Audio:** native browser APIs only (`getUserMedia`, `AudioContext`, `AudioWorklet`, `<audio>` for file playback).
- **Tests:** `bun test`, critical logic only. Server tests call the handlers directly without a real key or network.

## File layout

```
apps/gemini-transcribe-studio/
  PLAN.md                          # this file
  README.md
  package.json                     # dev: starts server (+ Vite) with one command
  bunfig.toml                      # [install] minimumReleaseAge = 259200
  bun.lock
  .env.example                     # GEMINI_API_KEY=  (empty placeholder only)
  components.json                  # shadcn, style radix-lyra
  index.html
  vite.config.ts
  public/
    samples/multi-speaker-sample.wav
    worklets/capture-worklet.js    # mic -> 16 kHz mono PCM16, ~100 ms chunks
  scripts/
    make-sample.ts                 # optional: generates the sample WAV
  server/
    index.ts                       # Bun.serve: /api/config, /api/transcribe, /api/live, static/Vite
    transcribe-file.ts             # gemini-transcribe-1 via @google/genai (server only)
    live-relay.ts                  # browser WS <-> Gemini Live API WS (key stays on server)
  src/
    main.tsx
    App.tsx                        # header, mode switch, tabs
    index.css
    components/
      ui/                          # shadcn components
      ModeSwitch.tsx
      LiveTab.tsx
      LiveTranscript.tsx           # final segments + greyed interim text
      FileTab.tsx
      DropZone.tsx
      WordTranscript.tsx           # clickable words, speaker colors, vocab highlight, active word
      SpeakerLegend.tsx
      VocabInput.tsx
      ExportButtons.tsx
    live/
      transport.ts                 # LiveTranscriber interface
      relay-live.ts                # Live: talks to /api/live
      mock-live.ts                 # Mock: plays live-script.ts
      transcript-reducer.ts
    file/
      parse-interaction.ts
      offsets.ts
      speakers.ts
      vocab.ts
    export/
      markdown.ts
      srt.ts
      download.ts
    mock/
      sample-transcript.json       # documented Interactions response shape
      live-script.ts
    __tests__/
      parse-interaction.test.ts
      offsets.test.ts
      speakers.test.ts
      vocab.test.ts
      transcript-reducer.test.ts
      markdown.test.ts
      srt.test.ts
      server.test.ts
```

## UI

Single page, shadcn Lyra defaults:

1. **Header:** "Gemini Transcribe Studio", a **Mock** / **Live** badge, the mode switch, and links to the source post and the Google docs.
2. **Tabs:** **Live** | **File**.
3. **Live tab:** **Start** / **Stop** (mic in Live mode, "Play sample" in Mock), a status line (Idle, Connecting, Listening, Stopped, error), the transcript area with final segments in normal text and the current interim text greyed and italic, and **Export .md** / **Export .srt**. An optional custom word list box for Live mode.
4. **File tab:** drop zone (or "Load sample" in Mock), custom word list box, **Transcribe** button, `<audio>` player, speaker legend, the clickable word transcript grouped by speaker turns, and **Export .md** / **Export .srt**.
5. **Mock labels:** a small "Demo data (simulated)" note wherever Mock output is shown.

## Test plan

`bun test`, critical logic only:

- **`offsets.test.ts`:** `"1.5s"` → 1.5, `"0s"` → 0, numeric string, `{seconds, nanos}`, and garbage → `null`.
- **`parse-interaction.test.ts`:** a fixture in the documented shape yields ordered words with times and speakers; segment-level `word_info` without offsets is handled; missing `annotations` falls back to `output_text`.
- **`speakers.test.ts`:** labels in first-appearance order map to "Speaker 1", "Speaker 2"; missing labels map to "Unknown"; turns group consecutive words of the same speaker.
- **`vocab.test.ts`:** splits comma/newline lists, trims, drops empties, caps at 1,000, matches case-insensitively and ignores punctuation.
- **`transcript-reducer.test.ts`:** interim updates replace the interim text; a final appends and clears interim; empty final text is handled.
- **`markdown.test.ts` / `srt.test.ts`:** speaker turns, timestamp formatting (`HH:MM:SS,mmm` for SRT), cue numbering and splitting, and Live-tab approximate timings.
- **`server.test.ts`:** `/api/config` returns `hasKey: false` without a key and never includes the key value; the relay refuses when no key is set; `/api/transcribe` builds the documented request body (model, verbatim mode, word timestamps, diarization, custom vocabulary) using a stubbed SDK client.

## Acceptance criteria

- `bun install && bun run dev` starts the app with one command; `bun test` and `bun run build` pass.
- With no `GEMINI_API_KEY`, the app opens in Mock mode and:
  - Live tab plays the sample script with interim text that is replaced by final segments;
  - File tab shows the sample transcript; clicking a word seeks the player; the active word follows playback; speakers are color-coded; word-list terms are highlighted;
  - both exports download valid `.md` and `.srt` files.
- With `GEMINI_API_KEY` set on the server, Live mode is selectable and uses the real `gemini-transcribe-live-1` (Live tab) and `gemini-transcribe-1` (File tab) through the local server. The key never appears in browser code, network responses to the browser, logs, or the repo.
- `bunfig.toml` exists with `minimumReleaseAge = 259200`, and shadcn uses the Lyra style.
- Exactly one PR against `main` in `UID-2/tech-demos`, changing only `apps/gemini-transcribe-studio/`, with at least one screenshot and one video. The PR states whether Live mode was tested against the real API.
- No secrets committed; no changes to other apps, `tracking/`, root files, or other repos.

## Demo capture

Record in **Mock mode** so no key or mic is needed:

- **Screenshot:** the File tab with the sample loaded, showing color-coded speakers, at least one highlighted custom-word-list term, the audio player, and the export buttons. The Mock badge is visible.
- **Video (about 30–60 s):** start on the Live tab, press "Play sample", and show interim text firming into final segments. Switch to the File tab, load the sample, click a word to jump playback, edit the custom word list to change highlights, then export Markdown and SRT.

## Risks and deferred items

### Risks

- Live mode is untested against the real API during planning. If a real call fails (model access, request shape, response shape), keep Mock as the working demo and report the exact error in the PR.
- Offset and speaker-label formats are not pinned down by the docs; the tolerant parser covers this.
- Live API frames may be binary; the relay handles text and binary.
- Browser autoplay rules may block audio until a click; the click-to-seek path starts playback from a user gesture.
- `@google/genai` 3.9.0 is younger than 3 days at planning time; use 3.8.0 unless a newer eligible version exists at build time.
- Mic capture needs `localhost` or HTTPS for `getUserMedia`; the dev server runs on localhost.
- Files over 15 minutes with diarization are rejected by the API; show the documented limit in the error message.

### Deferred items

- Smart transcription and voice editing.
- Ephemeral-token browser connections to the Live API.
- Background mode for multi-hour files, and splitting files over 15 minutes for diarization.
- Live session reconnect after the 10-minute limit or `goAway`.
- Editing transcripts in the UI, and more export formats (VTT, JSON).
