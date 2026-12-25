import { describe, expect, test } from "bun:test";
import { formatUrgency, parseDecisionsResponse, topScoreLevel, urgencyDisplay } from "../src/shared/parse.ts";
import {
  assignKeys,
  buildInput,
  buildQuestions,
  isValidOptionId,
  prepareDecision,
  sanitizeKey,
} from "../src/shared/rubric.ts";
import { MAX_FILE_BYTES, type RubricQuestion } from "../src/shared/types.ts";

function question(overrides: Partial<RubricQuestion> & Pick<RubricQuestion, "label" | "type">): RubricQuestion {
  return {
    localId: overrides.localId ?? overrides.label,
    label: overrides.label,
    type: overrides.type,
    instructions: overrides.instructions ?? "Decide.",
    trueDescription: overrides.trueDescription ?? "Yes.",
    falseDescription: overrides.falseDescription ?? "No.",
    options: overrides.options ?? [
      { id: "bug", description: "A defect." },
      { id: "feature", description: "A request." },
    ],
    levels: overrides.levels ?? ["Low", "High"],
  };
}

describe("rubric keys and validation", () => {
  test("sanitizes labels into unique API keys", () => {
    expect(sanitizeKey("Needs action?")).toBe("needs_action");
    expect(sanitizeKey("Contains PII?")).toBe("contains_pii");
    const keys = assignKeys([
      question({ label: "Needs action?", type: "noul" }),
      question({ label: "Contains PII?", type: "noul" }),
      question({ label: "Route", type: "choice" }),
      question({ label: "Route", type: "choice" }),
      question({ label: "???", type: "noul" }),
    ]);
    expect(keys).toEqual(["needs_action", "contains_pii", "route", "route_2", "question_5"]);
    for (const key of keys) expect(key).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });

  test("rejects empty instructions, short choice lists, bad option ids, and short score scales", () => {
    expect(isValidOptionId("bug report")).toBe(true);
    expect(isValidOptionId(" bug")).toBe(false);
    expect(isValidOptionId("bug ")).toBe(false);
    expect(isValidOptionId("bug\n")).toBe(false);
    expect(isValidOptionId("a".repeat(129))).toBe(false);

    const empty = buildQuestions([question({ label: "Route", type: "choice", instructions: "  " })]);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.errors.join(" ")).toContain("needs instructions");

    const oneOption = buildQuestions([
      question({ label: "Route", type: "choice", options: [{ id: "bug", description: "A defect." }] }),
    ]);
    expect(oneOption.ok).toBe(false);

    const badId = buildQuestions([
      question({
        label: "Route",
        type: "choice",
        options: [
          { id: " bug", description: "Leading space." },
          { id: "feature", description: "A request." },
        ],
      }),
    ]);
    expect(badId.ok).toBe(false);
    if (!badId.ok) expect(badId.errors.join(" ")).toContain("Option id");

    const shortScore = buildQuestions([question({ label: "Urgency", type: "score", levels: ["Only one"] })]);
    expect(shortScore.ok).toBe(false);
    if (!shortScore.ok) expect(shortScore.errors.join(" ")).toContain("non-empty levels");

    expect(buildQuestions([]).ok).toBe(false);
  });
});

describe("request building", () => {
  test("maps text, images, PDFs, and audio onto Decisions content blocks", () => {
    const text = buildInput({ name: "note.txt", mimeType: "text/plain", text: "Please add dark mode." });
    expect(text).toEqual({ ok: true, input: [{ type: "text", text: "Please add dark mode." }] });

    const image = buildInput({ name: "bug.png", mimeType: "image/png", base64: "YQ==" });
    expect(image).toEqual({ ok: true, input: [{ type: "image", data: "YQ==", mime_type: "image/png" }] });

    const pdf = buildInput({ name: "invoice.pdf", mimeType: "application/pdf", base64: "YQ==" });
    expect(pdf).toEqual({
      ok: true,
      input: [{ type: "document", data: "YQ==", mime_type: "application/pdf" }],
    });

    const audio = buildInput({ name: "clip.wav", mimeType: "audio/x-wav", base64: "YQ==" });
    expect(audio).toEqual({ ok: true, input: [{ type: "audio", data: "YQ==", mime_type: "audio/wav" }] });

    const video = buildInput({ name: "clip.mp4", mimeType: "video/mp4", base64: "YQ==" });
    expect(video.ok).toBe(false);

    const empty = buildInput({ name: "note.txt", mimeType: "text/plain", text: "   " });
    expect(empty.ok).toBe(false);
  });

  test("rejects files over 15 MB", () => {
    const base64 = "A".repeat(Math.ceil(((MAX_FILE_BYTES + 16) * 4) / 3));
    const built = buildInput({ name: "huge.png", mimeType: "image/png", base64 });
    expect(built.ok).toBe(false);
    if (!built.ok) expect(built.errors.join(" ")).toContain("15 MB");
  });
});

describe("response parsing", () => {
  test("parses noul, choice, and score answers, including string score indexes", () => {
    const parsed = parseDecisionsResponse({
      answers: {
        needs_action: { type: "noul", noul: 0.94, confidence: 0.94 },
        route: {
          type: "choice",
          choice: "billing",
          probabilities: { billing: 0.99, bug: 0.01 },
          confidence: 0.99,
        },
        urgency: {
          type: "score",
          score: 1.12,
          legend: { "0": "Low", "1": "Medium", "2": "High" },
          probabilities: { "0": 0.03, "1": 0.83, "2": 0.15 },
          confidence: 0.73,
        },
      },
      usage: {
        total_input_tokens: 324,
        input_tokens_by_modality: [{ modality: "text", tokens: 324 }],
        total_output_tokens: 0,
        total_tokens: 324,
      },
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const urgency = parsed.response.answers.urgency;
    expect(urgency?.type).toBe("score");
    if (urgency?.type !== "score") return;
    expect(Object.keys(urgency.probabilities)).toEqual(["0", "1", "2"]);
    expect(urgencyDisplay(urgency.score)).toBeCloseTo(2.12);
    expect(formatUrgency(urgency.score)).toBe("2.12");
    expect(topScoreLevel(urgency).index).toBe(1);
    expect(topScoreLevel(urgency).label).toBe("Medium");
    expect(parsed.response.usage.total_output_tokens).toBe(0);
  });

  test("prepareDecision keeps text and choice criteria together", () => {
    const prepared = prepareDecision(
      { name: "note.txt", mimeType: "text/plain", text: "Add keyboard shortcuts." },
      [question({ label: "Route", type: "choice" })],
    );
    expect(prepared.ok).toBe(true);
    if (!prepared.ok) return;
    expect(prepared.input[0]).toEqual({ type: "text", text: "Add keyboard shortcuts." });
    expect(prepared.questions.route).toMatchObject({ type: "choice" });
  });
});
