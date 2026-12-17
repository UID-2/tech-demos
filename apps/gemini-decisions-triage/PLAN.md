# PLAN: Gemini Decisions Triage (`apps/gemini-decisions-triage/`)

- **Approved:** 2026-12-17 by Preston
- **Source post:** [Philipp Schmid's Gemini Decisions API recap](https://x.com/_philschmid/status/2133468323325325703) (Product Demos bookmarks)
- **Upstream docs:**
  - Decisions API guide: https://aistudio.google.com/docs/decisions-api
  - Getting started (Philipp Schmid, Jack Wotherspoon): https://aistudio.google.com/learn/getting-started-with-gemini-decisions-api
  - Model pages: https://ai.google.dev/gemini-api/docs/models/gemini-decision-2 and https://ai.google.dev/gemini-api/docs/models/gemini-decision-1
  - Pricing: https://ai.google.dev/gemini-api/docs/pricing · Rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- **Docs checked while planning:** 2026-12-17. `@google/genai` npm `latest` was 3.11.1 (published 2026-12-16 23:47 UTC). 3.9.0 was published 2026-12-10 00:17 UTC; 3.10.0 on 2026-12-15 20:41 UTC.

## Goal

For a single user, this demo shows Google's **Gemini Decisions API** with **Gemini Decision 2** (`gemini-decision-2`): one call that scores typed yes/no, fixed-choice and rubric-score questions over shared text, image, PDF, audio or video input, and returns calibrated probabilities and a confidence for each answer with **zero output tokens**. The app is a one-page "drop anything, get a verdict" **triage board**. The user drops in a screenshot, PDF, audio clip or text snippet (or clicks a built-in sample), and one Decisions call runs an editable rubric: two yes/no gates ("Needs action?", "Contains personal info?"), a fixed-choice routing question (Bug / Feature / Billing / Spam) and an ordered urgency score (1 to 5). Results appear as verdict cards with probability bars. The user can edit, add or remove rubric questions live and re-run. "It works" means: with no `GEMINI_API_KEY` (or with `MODE=mock`), the app starts in **Mock mode**, every sample and rubric edit produces schema-correct simulated verdicts clearly badged as simulated, and `bun test`, `bun run build`, `bun run dev` and Playwright capture all work with no key; with `GEMINI_API_KEY` in `.env`, **Live mode** calls the real Decisions API through the local Bun server, so the key never reaches the browser or the repo. One PR shows a screenshot and a video of the app running and states whether Live mode was exercised.

## Verified API / SDK facts

Checked on 2026-12-17 against the Decisions API guide, the getting-started article, the Gemini Decision 2 and 1 model pages, the pricing and rate-limit pages, and the published `@google/genai` package on npm (its `dist/genai.d.ts` and `dist/index.mjs`). **Nothing below was exercised with a real API key**, so behaviour that only a real call would show is listed under "Not verified".

### Endpoint, auth and model IDs

| Item | Finding | Source |
| --- | --- | --- |
| REST endpoint | `POST https://generativelanguage.googleapis.com/v1beta/decisions` | Decision 2 model page (REST quickstart), getting-started article |
| Auth | Header `x-goog-api-key: $GEMINI_API_KEY` plus `Content-Type: application/json` | Decision 2 model page |
| API version | **v1beta only** ("Available on the Gemini Developer API (v1beta) with Gemini Decision models only"). The JS SDK defaults the Gemini API to `v1`, so pass `apiVersion: "v1beta"`. | Decisions API guide (Limitations), SDK source |
| JS SDK | `@google/genai` supports it: `new GoogleGenAI({ apiVersion: "v1beta" })` then `await ai.decisions.create({ model, input, questions })`. The SDK posts to `/{api_version}/decisions`. | Decision 2 model page (JS quickstart), SDK `genai.d.ts` |
| SDK minimum version | Docs: "Requires SDK 3.2 or later (`pip install -U google-genai` or `npm install @google/genai@latest`)". Checked on npm: `decisions` is present in 3.2.0 and in every later version checked (3.3.0, 3.7.0, 3.8.0, 3.10.0, 3.11.0, 3.11.1). | getting-started article, npm tarballs |
| Models | `gemini-decision-2` (latest; recommended) and `gemini-decision-1`. General-purpose Gemini text models are not supported. | Decisions API guide |
| Decision 2 vs 1 | Decision 2: `noul` covers the full [0, 1] range and `score` confidence is spread-aware. Decision 1: `noul` is 0.01 to 0.99 and `score` confidence is `max(probabilities)`. | Decisions API guide, model pages |
| Pricing | Decision 2 paid tier: $0.10 per 1M input tokens, $0 output tokens; free tier in Google AI Studio. Shared input is billed once per request. | getting-started article, pricing page |
| Rate limits | Decision 2 free tier: 200 RPM, 50,000 TPM, 10,000 RPD. Tier 1: 4,500 RPM, 3M TPM, 150,000 RPD. | rate-limits page |
| Not supported | Context caching, Batch API, Flex or Priority inference, `gs://` URIs, conversation history / thought / tool-call blocks as input. | Decisions API guide |

### Request shape

```json
{
  "model": "gemini-decision-2",
  "input": "text, or one content block, or an array of content blocks",
  "questions": {
    "needs_action": { "type": "noul", "instructions": "Does this item need action from the team?",
                      "criteria": { "true_description": "...", "false_description": "..." } },
    "route": { "type": "choice", "instructions": "Which queue should handle this item?",
               "criteria": { "bug": "...", "feature": "...", "billing": "...", "spam": "..." } },
    "urgency": { "type": "score", "instructions": "How urgent is this item?",
                 "criteria": ["...", "...", "...", "...", "..."] }
  }
}
```

- `model`, `input` and `questions` are all required. `questions` holds 1 to 1,000 questions; keys are caller-chosen, 1 to 64 ASCII characters matching `[A-Za-z0-9_-]+`, and answers come back under the same keys.
- Every question has `type` (`noul`, `choice`, `score`) and `instructions` (text only: string, one text block, or text blocks). The model never sees question keys, so the full question goes in `instructions`.
- `noul`: `criteria` is optional, `{ "true_description"?, "false_description"? }`.
- `choice`: `criteria` is required, a map of option ID to description (use `""` when the ID is self-explanatory), 2 to 255 options. Option IDs are 1 to 128 characters; internal ASCII spaces allowed, no leading or trailing spaces or control characters. The API sorts option keys alphabetically (UTF-8 byte order) before scoring, and exact ties break to the alphabetically first key. A choice always spreads probability over the given options even when none fits; add a catch-all such as `other` if needed.
- `score`: `criteria` is required, an array of 2 to 255 non-empty level descriptions, lowest to highest, **indexed from 0** (2 to 10 recommended).
- Questions are scored in parallel and never see each other. On Decision 2, adding or removing sibling questions can cause small numeric shifts (batch packing).
- `input` is `string | Content | Content[]` with blocks `text`, `image`, `audio`, `video`, `document`, the same content-block schema as the Interactions API. Input can't be empty. Adjacent text blocks are joined with **no separator**, so add your own `\n`. Serialize JSON as text.
- Exceeding a limit or failing key validation returns HTTP 400 with a message naming the rule.

### Response shape

```json
{
  "answers": {
    "needs_action": { "type": "noul", "noul": 0.94, "confidence": 0.94 },
    "route": { "type": "choice", "choice": "billing",
               "probabilities": { "billing": 0.99, "shipping": 0.004, "other": 0.003, "technical": 0.002 },
               "confidence": 0.99 },
    "urgency": { "type": "score", "score": 1.12,
                 "legend": { "0": "...", "1": "...", "2": "..." },
                 "probabilities": { "0": 0.03, "1": 0.83, "2": 0.15 },
                 "confidence": 0.73 }
  },
  "usage": { "total_input_tokens": 324,
             "input_tokens_by_modality": [{ "modality": "text", "tokens": 324 }],
             "total_output_tokens": 0, "total_tokens": 324 }
}
```

- `noul`: calibrated probability of yes; probability of no is `1 - noul`. Confidence is `max(noul, 1 - noul)`.
- `choice`: winning option ID, per-option probabilities summing to 1, confidence = winning probability.
- `score`: probability-weighted average of the level indices (can fall between levels), `legend` mapping index to description, per-level probabilities keyed by index as strings, and confidence.
- There are **no logprobs**; the calibrated probabilities and `confidence` are what the API returns.
- The SDK types also allow an optional `prompt_feedback` (`block_reason`, `block_reason_message`). The docs say safety-blocked input returns HTTP 400 with `{ "error": { "code": "safety" | "prohibited_content" | "blocklist" | "image_safety" | "content_blocked", "message": "..." } }`.

### Multimodal input

| Block | `mime_type` values | Notes |
| --- | --- | --- |
| `text` | n/a | `{ "type": "text", "text": "..." }` |
| `image` | png, jpeg, webp, heic, heif, gif, bmp, tiff | optional `resolution`: low, medium, high, ultra_high |
| `audio` | wav, mp3, mpeg, aiff, aac, ogg, flac, m4a, opus, webm, l16, alaw, mulaw | no resolution setting; model hears words, pacing and tone without transcription |
| `video` | mp4, mpeg, mov, avi, webm, wmv, x-flv, 3gpp | optional `resolution`: low, medium, high (`ultra_high` is a 400) |
| `document` | `application/pdf` | optional `resolution` (low, medium, high) and `processing` |

- Media uses either `data` (inline base64: up to 100 MB per request, 50 MB for PDFs) or `uri` (Files API URI, public YouTube URL for video, public or signed HTTPS URL up to 15 MB per URL). No `gs://`.
- Always send the real MIME type; generic octet-stream and mismatched content are rejected.
- Media per request: "Same as the Interactions API". Context window: 262,144 tokens across shared input and all questions.

### SDK version and `minimumReleaseAge`

At planning time, 3.10.0 (Dec 15), 3.11.0 and 3.11.1 (Dec 16) are younger than 3 days, so `minimumReleaseAge = 259200` will refuse them. **Pin `@google/genai@3.9.0`** (published Dec 10) unless a newer version older than 3 days exists at build time. Never lower `minimumReleaseAge`.

### Not verified (risks)

- No real call was made. Whether a default `.env` key can call `gemini-decision-2`, and the exact live response field set, are unconfirmed.
- The SDK default API version is `v1`; if `apiVersion: "v1beta"` is omitted, the call may 404. The plan sets it explicitly.
- Whether `prompt_feedback` ever appears on a successful response is undocumented in the guide.

## MVP + outs

### MVP

- One page with:
  - a **drop zone** that accepts a screenshot (PNG/JPEG/WebP/GIF), a PDF, an audio clip (WAV/MP3/M4A/OGG/WebM/FLAC) or pasted/typed text, plus a text box for snippets;
  - **four built-in sample items** (a bug screenshot, a billing invoice PDF, a voicemail-style audio clip, and a feature-request text) that run with one click and zero setup;
  - an **editable rubric** panel, prefilled with: `needs_action` (noul), `contains_pii` (noul), `route` (choice: bug, feature, billing, spam) and `urgency` (score: 5 levels). Users can edit instructions, option descriptions and levels, change type, add questions, and remove questions, then re-run;
  - a **verdict summary** (route, urgency, action / PII flags, lowest confidence) and one **result card per question** with probability bars (yes/no bar for noul, one bar per option for choice, one bar per level for score), the answer value, and confidence;
  - a **mode badge**: "Mock · simulated" or "Live · gemini-decision-2", plus latency and input token usage.
- One Decisions API call per run, carrying the whole rubric.
- Local Bun server keeps `GEMINI_API_KEY` server-side.
- Mock mode by default; Live mode when a key is set and Mock is not forced.

### Outs

- Auth, multi-user, persistence, history database, batch processing of many items.
- Video input (the API supports it; not in the agreed scope).
- Files API uploads (samples and drops are sent inline and kept small).
- Gemini Decision 1 comparison, threshold calibration tooling, export.

## Architecture

```
Browser (React + shadcn Lyra)
 ├─ Drop zone / text box / sample buttons ─▶ Item { kind, name, mimeType, text? | base64? }
 ├─ Rubric editor ─▶ RubricQuestion[]  (noul | choice | score)
 └─ Run ─▶ POST /api/decide { item, questions } ─▶ DecisionsResponse + { mode, latencyMs }
                                                      ▼
                               verdict cards: noul / choice / score probability bars

Local server (Bun.serve, server/index.ts; Vite proxies /api to it, as in gemini-transcribe-studio)
 ├─ GET  /api/config  ─▶ { hasKey, mockForced, defaultMode }   (never returns the key)
 └─ POST /api/decide  ─▶ validate rubric ─▶ Mock: mockDecide(item, questions)
                                          └▶ Live: @google/genai ai.decisions.create(...) ─▶ v1beta/decisions
```

### Mock vs Live mode

- `MODE=mock` forces Mock even when a key is present. Otherwise the server is in Mock when `GEMINI_API_KEY` is unset or blank, and Live is available when it is set. Bun loads `.env` automatically.
- On load the browser calls `GET /api/config`. With no key, the mode badge reads "Mock · simulated" and a hint says "Set GEMINI_API_KEY in .env to enable Live mode". With a key, a Mock / Live toggle appears and Live is the default unless `MODE=mock`.
- If `/api/config` can't be reached, treat it as Mock.
- Mock responses use the **exact Decisions response schema** (`answers` keyed by question key, `type` discriminators, `legend`, string index keys for score probabilities, `usage` with `total_output_tokens: 0`) and pass through the same client parser as Live responses. They are always badged "Simulated", and the README says they are generated, not recorded.
- Mock is deterministic: a seeded hash of the item (sample id or content hash) plus each question's instructions and criteria produces plausible probabilities that sum to 1. Built-in samples have hand-tuned expected answers (for example the bug screenshot routes to `bug` with high urgency and no PII; the invoice PDF routes to `billing` and flags PII), and rubric edits shift the output so re-running after an edit visibly changes something.

### Request building and validation (`src/shared/rubric.ts`)

- Convert `RubricQuestion[]` into the `questions` map. Auto-generate keys from labels, sanitized to `[A-Za-z0-9_-]{1,64}`, unique.
- Validate before sending: 1 to 1,000 questions; choice 2 to 255 options with valid option IDs; score 2 to 255 non-empty levels; non-empty instructions.
- Build `input`: text items become `[{ "type": "text", "text": ... }]`; files become one block with `data` (base64) and the real `mime_type` (`image`, `document` for PDF, `audio`). Reject unsupported types and files over 15 MB in the UI.

### Live call (`server/decisions.ts`)

```ts
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, apiVersion: "v1beta" });
const result = await ai.decisions.create({ model: "gemini-decision-2", input, questions });
```

- Map upstream errors (400 validation, safety block, 429 rate limit) to a readable message in the UI. Never log or return the key.
- If Live fails, show the error and keep the app usable; do not silently substitute mock results.

### Result cards

- **noul:** "Yes"/"No" from `noul >= 0.5`, a two-part bar for P(yes) and P(no), and confidence.
- **choice:** winning option highlighted, one bar per option sorted by probability, confidence.
- **score:** display as urgency **1 to 5** by showing `score + 1` (levels are 0-indexed), the legend label of the most probable level, one bar per level, confidence.
- Summary flags low confidence (for example < 0.6) with a "Review" badge.

### Samples

Generate all samples locally with scripts in `scripts/` (no downloaded media):
- `bug-screenshot.png`: an SVG rendered to PNG (for example with a headless browser or a small rasterizer) showing a fake app error such as "Export failed: TypeError".
- `invoice.pdf`: a tiny hand-written or library-generated PDF invoice with a fake customer name and address (so "Contains personal info?" is meaningful).
- `voicemail.wav`: generated with ffmpeg. If no speech synthesizer is available, use a short spoken-style clip only if one can be generated; otherwise ship a clearly described synthetic clip and rely on Mock for audio. Keep every sample under 1 MB.
- `feature-request.txt`: a short text snippet.

## Task list

- [ ] Read `AGENTS.md`, `skills/project-planning/SKILL.md` and this plan.
- [ ] Scaffold: `bun create vite /tmp/gemini-decisions-triage --template react-ts`, then move the files into `apps/gemini-decisions-triage/`, keeping this `PLAN.md`.
- [ ] Create `apps/gemini-decisions-triage/bunfig.toml` with `[install]` and `minimumReleaseAge = 259200` **before** any install.
- [ ] `bun install`, then add `@google/genai@3.9.0` (or a newer version older than 3 days), Tailwind and shadcn/ui with `style: radix-lyra` (see `apps/gemini-transcribe-studio/components.json`).
- [ ] Add the shared types and rubric helpers (`src/shared/`): request building, validation, response parsing, urgency display.
- [ ] Add the local Bun server (`server/`): `GET /api/config`, `POST /api/decide`, mode selection (`MODE`, `GEMINI_API_KEY`), Live call with `apiVersion: "v1beta"`, error mapping.
- [ ] Add the deterministic Mock engine that returns schema-correct Decisions responses.
- [ ] Add `scripts/dev.ts` so `bun run dev` starts the Bun server and Vite together (same pattern as `apps/gemini-transcribe-studio/scripts/dev.ts`), and proxy `/api` in `vite.config.ts`.
- [ ] Generate the four samples into `public/samples/`.
- [ ] Build the UI: drop zone, text box, sample buttons, rubric editor (edit / add / remove / change type), Run button, verdict summary, result cards with probability bars, mode badge, error state.
- [ ] Add `.env.example` (`GEMINI_API_KEY=`, `MODE=`), `.gitignore` for `.env`, and a README with run instructions and the Mock/Live explanation.
- [ ] Write minimal `bun test` tests for critical logic (see Test plan).
- [ ] Run `bun test` and `bun run build`; both must pass.
- [ ] Capture at least one screenshot and one `.webm` video of the running app in Mock mode with Playwright.
- [ ] Open exactly one PR against `main` with the media attached and a clear statement of whether Live mode was exercised. Do not merge.

## Stack with rationale

- **Scaffold:** `bun create vite /tmp/gemini-decisions-triage --template react-ts`, the repo's established scaffold.
- **Runtime:** Bun only (`bun install`, `bun run`, `Bun.serve`, `bun test`).
- **UI:** shadcn/ui in the Lyra style (`radix-lyra`), Tailwind, matching the other demos. Cards, badges, buttons, inputs, selects, progress bars, tabs as needed.
- **Bookmarked tech:** Gemini Decisions API via `@google/genai@3.9.0` (`ai.decisions.create`, `apiVersion: "v1beta"`), model `gemini-decision-2`. The SDK is used instead of raw `fetch` because it is the documented JS path.
- **Tests:** `bun test`, critical logic only.

## File layout

```
apps/gemini-decisions-triage/
  PLAN.md  README.md  package.json  bunfig.toml  bun.lock  .env.example  .gitignore
  components.json  index.html  vite.config.ts  tsconfig*.json
  public/samples/{bug-screenshot.png, invoice.pdf, voicemail.wav, feature-request.txt}
  scripts/{dev.ts, make-samples.ts, capture.ts}
  server/{index.ts, config.ts, decisions.ts, mock.ts}
  src/shared/{types.ts, rubric.ts, parse.ts}
  src/{App.tsx, components/...}
  tests/{rubric.test.ts, mock.test.ts, mode.test.ts}
  docs/media/{screenshot.png, demo.webm}
```

## Test plan

- Rubric validation: key sanitizing and uniqueness, choice option count and ID rules, score level count, empty instructions.
- Request building: text vs image vs PDF vs audio items map to the right block type and MIME type.
- Response parsing: noul / choice / score answers parse, score index keys handled as strings, urgency display = `score + 1`.
- Mock engine: deterministic, schema-correct, probabilities sum to ~1, usage has `total_output_tokens: 0`.
- Mode selection: `MODE=mock` forces Mock; no key means Mock; key present means Live available.

## Acceptance criteria

- `bun install && bun run dev` works from `apps/gemini-decisions-triage/` with no key, in Mock mode.
- Clicking any sample and pressing Run shows verdict cards with probability bars for all rubric questions.
- Editing, adding or removing a rubric question and re-running updates the cards.
- Dropping a supported file or pasting text works.
- Mock results are badged as simulated.
- `bun test` and `bun run build` pass.
- The PR has at least one screenshot and one video, and says whether Live mode was exercised.
- No secrets committed; no changes outside `apps/gemini-decisions-triage/`.

## Demo capture

Record in **Mock mode**:

- **Screenshot:** a sample run (for example the bug screenshot) showing the item preview, the rubric, the verdict summary and result cards with probability bars, with the "Mock · simulated" badge visible.
- **Video (about 30 to 60 s, `.webm`):** click a sample, run the rubric, show the probability-bar verdict cards, edit a rubric question (for example change a route option or add a yes/no gate), re-run, and switch to another sample type (PDF or audio).

## Risks and deferred items

### Risks

- Live mode is untested against the real API. If a real call fails, keep Mock as the working demo and report the exact error in the PR.
- Forgetting `apiVersion: "v1beta"` may route to `v1`.
- Score levels are 0-indexed; the UI must not show "0" as the lowest urgency.
- Choice options are sorted alphabetically by the API; don't rely on request order.
- `@google/genai` 3.10.0 and newer are younger than 3 days at planning time; use 3.9.0.

### Deferred items

- Video input and Files API uploads for large media.
- Comparing `gemini-decision-1` and `gemini-decision-2`.
- Saving rubric presets and run history.
- Threshold calibration UI.
