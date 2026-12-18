import type {
  ChoiceAnswer,
  DecisionAnswer,
  DecisionsResponse,
  NoulAnswer,
  ScoreAnswer,
} from "./types.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProbabilityMap(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false;
  return Object.values(value).every((entry) => typeof entry === "number" && Number.isFinite(entry));
}

function isStringMap(value: unknown): value is Record<string, string> {
  if (!isRecord(value)) return false;
  return Object.values(value).every((entry) => typeof entry === "string");
}

export function urgencyDisplay(score: number): number {
  return score + 1;
}

export function formatUrgency(score: number): string {
  return urgencyDisplay(score).toFixed(2);
}

export function noulVerdict(noul: number): "Yes" | "No" {
  return noul >= 0.5 ? "Yes" : "No";
}

export function topScoreLevel(answer: ScoreAnswer): {
  index: number;
  label: string;
  probability: number;
} {
  let bestIndex = 0;
  let bestProbability = -1;
  for (const [key, probability] of Object.entries(answer.probabilities)) {
    if (probability > bestProbability) {
      bestProbability = probability;
      bestIndex = Number(key);
    }
  }
  return {
    index: bestIndex,
    label: answer.legend[String(bestIndex)] ?? "",
    probability: bestProbability,
  };
}

function parseAnswer(value: unknown): DecisionAnswer | null {
  if (!isRecord(value) || typeof value.type !== "string") return null;
  if (value.type === "noul") {
    if (typeof value.noul !== "number" || typeof value.confidence !== "number") return null;
    const answer: NoulAnswer = { type: "noul", noul: value.noul, confidence: value.confidence };
    return answer;
  }
  if (value.type === "choice") {
    if (typeof value.choice !== "string" || typeof value.confidence !== "number") return null;
    if (!isProbabilityMap(value.probabilities)) return null;
    const answer: ChoiceAnswer = {
      type: "choice",
      choice: value.choice,
      probabilities: value.probabilities,
      confidence: value.confidence,
    };
    return answer;
  }
  if (value.type === "score") {
    if (typeof value.score !== "number" || typeof value.confidence !== "number") return null;
    if (!isProbabilityMap(value.probabilities) || !isStringMap(value.legend)) return null;
    const answer: ScoreAnswer = {
      type: "score",
      score: value.score,
      legend: value.legend,
      probabilities: value.probabilities,
      confidence: value.confidence,
    };
    return answer;
  }
  return null;
}

export function parseDecisionsResponse(
  value: unknown,
): { ok: true; response: DecisionsResponse } | { ok: false; error: string } {
  if (!isRecord(value) || !isRecord(value.answers)) {
    return { ok: false, error: "The Decisions API returned no answers." };
  }
  const answers: Record<string, DecisionAnswer> = {};
  for (const [key, answer] of Object.entries(value.answers)) {
    const parsed = parseAnswer(answer);
    if (!parsed) return { ok: false, error: `The answer for "${key}" did not match the Decisions schema.` };
    answers[key] = parsed;
  }
  if (Object.keys(answers).length === 0) {
    return { ok: false, error: "The Decisions API returned no answers." };
  }
  const usageRecord = isRecord(value.usage) ? value.usage : {};
  const modalities = Array.isArray(usageRecord.input_tokens_by_modality)
    ? usageRecord.input_tokens_by_modality.flatMap((entry) => {
        if (!isRecord(entry) || typeof entry.modality !== "string" || typeof entry.tokens !== "number") {
          return [];
        }
        return [{ modality: entry.modality, tokens: entry.tokens }];
      })
    : [];
  const totalInput = typeof usageRecord.total_input_tokens === "number" ? usageRecord.total_input_tokens : 0;
  const totalOutput = typeof usageRecord.total_output_tokens === "number" ? usageRecord.total_output_tokens : 0;
  const totalTokens = typeof usageRecord.total_tokens === "number" ? usageRecord.total_tokens : totalInput + totalOutput;
  return {
    ok: true,
    response: {
      answers,
      usage: {
        total_input_tokens: totalInput,
        input_tokens_by_modality: modalities,
        total_output_tokens: totalOutput,
        total_tokens: totalTokens,
      },
    },
  };
}

export function lowestConfidence(response: DecisionsResponse): number {
  const values = Object.values(response.answers).map((answer) => answer.confidence);
  return values.length === 0 ? 0 : Math.min(...values);
}
