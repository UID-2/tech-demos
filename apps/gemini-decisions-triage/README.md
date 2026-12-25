# Gemini Decisions Triage

A single-user demo of Google's **Gemini Decisions API** with **Gemini Decision 2** (`gemini-decision-2`). One call scores an editable rubric over a shared screenshot, PDF, audio clip, or text snippet and returns calibrated probabilities plus a confidence for each answer. Decision models emit no output tokens.

The UI is React + Vite with shadcn/ui in the Lyra style (`radix-lyra`). A local Bun server proxies `POST /api/decide` so `GEMINI_API_KEY` stays on the server.

`@google/genai` is pinned to **3.9.0**. At build time that was the newest release older than the three-day `minimumReleaseAge` in `bunfig.toml` (3.10.0 and 3.11.x were newer than three days).

## Run

```bash
bun install
bun run dev
```

Open http://127.0.0.1:5173. One command starts both processes:

- Vite on port 5173
- `server/index.ts` on port 3001 (`GET /api/config`, `POST /api/decide`)

Vite proxies `/api` to the Bun server. The browser never talks to Gemini directly.

`bun test` covers rubric validation, request building, response parsing, the deterministic mock, and mode selection. `bun run build` typechecks and builds the client. `bun run sample` regenerates `public/samples/`.

## Mock and Live

**Mock mode is the default.** It is used when `GEMINI_API_KEY` is unset or blank, when `MODE=mock`, and when `/api/config` cannot be reached. The badge reads **Mock · simulated**, and verdicts carry a **Simulated** badge. Mock responses use the Decisions response schema (`answers` keyed by question, `noul` / `choice` / `score`, string score indexes, `usage.total_output_tokens: 0`). They are generated, not recordings of the API. Built-in samples have stable expected routes, and editing a rubric question changes the probabilities.

**Live mode** is available only when the server has `GEMINI_API_KEY` and `MODE` is not `mock`. Copy `.env.example` to `.env` and set the key. The server calls:

```ts
const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
await ai.decisions.create({
  model: "gemini-decision-2",
  api_version: "v1beta",
  input,
  questions,
});
```

That posts to `https://generativelanguage.googleapis.com/v1beta/decisions`. If the live call fails, the error is shown and mock results are not substituted.

This environment was verified in **Mock mode**. Live mode was not exercised here unless a key was present when the pull request was opened.

## Samples

`bun run sample` writes `public/samples/` locally. Nothing is downloaded.

- `bug-screenshot.png` is a headless Chrome render of a fake "Export failed: TypeError" dialog, with a small PNG rasterizer as fallback.
- `invoice.pdf` is a hand-written PDF invoice for a fictional customer, so the personal-info question has something to see.
- `voicemail.wav` is speech from `espeak-ng`, resampled with ffmpeg. If speech synthesis is unavailable, the script writes a short synthetic tone instead.
- `feature-request.txt` is a short product note.

## Rubric

The default rubric is two yes/no gates (needs action, contains personal info), a choice of Bug / Feature / Billing / Spam, and an urgency score with five levels. Levels are 0-indexed in the API. The board shows urgency as `score + 1`, so the lowest level reads as 1 and the highest as 5. Choice options may come back in alphabetical order; the cards sort bars by probability.
