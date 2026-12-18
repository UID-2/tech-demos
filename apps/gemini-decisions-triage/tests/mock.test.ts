import { describe, expect, test } from "bun:test";
import { createDefaultRubric } from "../src/rubric-defaults.ts";
import { noulVerdict, urgencyDisplay } from "../src/shared/parse.ts";
import { buildQuestions } from "../src/shared/rubric.ts";
import type { ChoiceAnswer, DecideItem, NoulAnswer, ScoreAnswer } from "../src/shared/types.ts";
import { mockDecide } from "../server/mock.ts";

function questionsFor(instructions?: string) {
  const rubric = createDefaultRubric();
  if (instructions) {
    const route = rubric.find((question) => question.localId === "q-route");
    if (route) {
      const bug = route.options.find((option) => option.id === "bug");
      if (bug) bug.description = instructions;
    }
  }
  const built = buildQuestions(rubric);
  if (!built.ok) throw new Error(built.errors.join(" "));
  return built.questions;
}

function sample(id: string, mimeType: string): DecideItem {
  return { name: `${id}.bin`, mimeType, sampleId: id, base64: "YQ==" };
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

describe("mock decisions", () => {
  test("is deterministic and schema-correct for every built-in sample", () => {
    const questions = questionsFor();
    for (const id of ["bug-screenshot", "invoice", "voicemail", "feature-request"]) {
      const mimeType = id === "feature-request" ? "text/plain" : id === "invoice" ? "application/pdf" : "image/png";
      const item =
        id === "feature-request"
          ? { name: "feature-request.txt", mimeType, sampleId: id, text: "Add dark mode." }
          : sample(id, mimeType);
      const first = mockDecide(item, questions);
      const second = mockDecide(item, questions);
      expect(second).toEqual(first);
      expect(first.usage.total_output_tokens).toBe(0);
      expect(first.usage.total_tokens).toBe(first.usage.total_input_tokens);
      for (const answer of Object.values(first.answers)) {
        expect(["noul", "choice", "score"]).toContain(answer.type);
        if (answer.type === "choice" || answer.type === "score") {
          expect(sum(Object.values(answer.probabilities))).toBeCloseTo(1, 2);
        }
      }
    }
  });

  test("routes the bug screenshot to bug with high urgency and no personal info", () => {
    const result = mockDecide(sample("bug-screenshot", "image/png"), questionsFor());
    const action = result.answers.needs_action as NoulAnswer;
    const pii = result.answers.contains_pii as NoulAnswer;
    const route = result.answers.route as ChoiceAnswer;
    const urgency = result.answers.urgency as ScoreAnswer;
    expect(noulVerdict(action.noul)).toBe("Yes");
    expect(noulVerdict(pii.noul)).toBe("No");
    expect(route.choice).toBe("bug");
    expect(route.probabilities.bug).toBeGreaterThan(0.6);
    expect(urgencyDisplay(urgency.score)).toBeGreaterThan(4);
    expect(Object.keys(urgency.probabilities).every((key) => typeof key === "string")).toBe(true);
    const top = Object.entries(urgency.probabilities).sort((left, right) => right[1] - left[1])[0]?.[0];
    expect(top).toBe("4");
  });

  test("routes the invoice to billing and flags personal info", () => {
    const result = mockDecide(sample("invoice", "application/pdf"), questionsFor());
    const pii = result.answers.contains_pii as NoulAnswer;
    const route = result.answers.route as ChoiceAnswer;
    expect(noulVerdict(pii.noul)).toBe("Yes");
    expect(route.choice).toBe("billing");
    expect(pii.noul).toBeGreaterThan(0.8);
  });

  test("shifts probabilities when a rubric description changes", () => {
    const item = sample("bug-screenshot", "image/png");
    const original = mockDecide(item, questionsFor());
    const edited = mockDecide(item, questionsFor("A crash, stack trace, or broken export."));
    const originalRoute = original.answers.route as ChoiceAnswer;
    const editedRoute = edited.answers.route as ChoiceAnswer;
    expect(editedRoute.choice).toBe("bug");
    expect(editedRoute.probabilities.bug).not.toBe(originalRoute.probabilities.bug);
  });
});
