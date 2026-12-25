import type {
  ApiQuestion,
  ChoiceQuestionBody,
  DecideItem,
  DecisionAnswer,
  DecisionsResponse,
  NoulQuestionBody,
  ScoreQuestionBody,
} from "../src/shared/types.ts";

type SampleProfile = {
  noul: Record<string, number>;
  choice: Record<string, string>;
  score: Record<string, number>;
};

const SAMPLE_PROFILES: Record<string, SampleProfile> = {
  "bug-screenshot": {
    noul: { needs_action: 0.94, contains_pii: 0.08 },
    choice: { route: "bug" },
    score: { urgency: 4 },
  },
  invoice: {
    noul: { needs_action: 0.9, contains_pii: 0.97 },
    choice: { route: "billing" },
    score: { urgency: 2 },
  },
  voicemail: {
    noul: { needs_action: 0.92, contains_pii: 0.86 },
    choice: { route: "billing" },
    score: { urgency: 3 },
  },
  "feature-request": {
    noul: { needs_action: 0.74, contains_pii: 0.06 },
    choice: { route: "feature" },
    score: { urgency: 1 },
  },
};

function fnv1a(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function unitInterval(seed: string): number {
  return fnv1a(seed) / 4294967296;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function roundToOne(weights: number[]): number[] {
  const rounded = weights.map((weight) => round3(weight));
  const sum = rounded.reduce((total, weight) => total + weight, 0);
  const drift = round3(1 - sum);
  let index = 0;
  for (let i = 1; i < rounded.length; i += 1) {
    if ((rounded[i] ?? 0) > (rounded[index] ?? 0)) index = i;
  }
  rounded[index] = round3((rounded[index] ?? 0) + drift);
  return rounded;
}

function itemSeed(item: DecideItem): string {
  if (item.sampleId) return `sample:${item.sampleId}`;
  if (item.text) return `text:${fnv1a(item.text)}:${item.text.length}`;
  if (item.base64) return `file:${item.mimeType}:${fnv1a(item.base64.slice(0, 4096))}:${item.base64.length}`;
  return `name:${item.name}`;
}

function questionSeed(item: DecideItem, key: string, question: ApiQuestion): string {
  return `${itemSeed(item)}|${key}|${question.type}|${question.instructions}|${JSON.stringify(question.criteria ?? null)}`;
}

function answerNoul(question: NoulQuestionBody, key: string, seed: string, profile?: SampleProfile): DecisionAnswer {
  const base = profile?.noul[key];
  const noul =
    base === undefined
      ? clamp(0.15 + unitInterval(`${seed}:noul`) * 0.75, 0.02, 0.98)
      : clamp(base + (unitInterval(`${seed}:shift`) - 0.5) * 0.16, 0.02, 0.98);
  const rounded = round3(noul);
  return { type: "noul", noul: rounded, confidence: round3(Math.max(rounded, 1 - rounded)) };
}

function answerChoice(
  question: ChoiceQuestionBody,
  key: string,
  seed: string,
  profile?: SampleProfile,
): DecisionAnswer {
  const ids = Object.keys(question.criteria).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const preferred = profile?.choice[key];
  const winner = preferred && ids.includes(preferred) ? preferred : ids[fnv1a(`${seed}:winner`) % ids.length] ?? ids[0] ?? "other";
  const mass = 0.66 + unitInterval(`${seed}:mass`) * 0.24;
  const others = ids.filter((id) => id !== winner);
  const noise = others.map((id) => 0.2 + unitInterval(`${seed}:${id}`));
  const noiseSum = noise.reduce((total, value) => total + value, 0) || 1;
  const raw = ids.map((id) => {
    if (id === winner) return mass;
    const index = others.indexOf(id);
    return ((1 - mass) * (noise[index] ?? 1)) / noiseSum;
  });
  const rounded = roundToOne(raw);
  const probabilities: Record<string, number> = {};
  ids.forEach((id, index) => {
    probabilities[id] = rounded[index] ?? 0;
  });
  const confidence = probabilities[winner] ?? 0;
  return { type: "choice", choice: winner, probabilities, confidence };
}

function answerScore(
  question: ScoreQuestionBody,
  key: string,
  seed: string,
  profile?: SampleProfile,
): DecisionAnswer {
  const count = question.criteria.length;
  const preferred = profile?.score[key];
  const index =
    preferred === undefined ? fnv1a(`${seed}:level`) % count : Math.min(count - 1, Math.max(0, preferred));
  const mass = 0.72 + unitInterval(`${seed}:mass`) * 0.16;
  const weights = question.criteria.map((_, level) => {
    if (level === index) return 0;
    const distance = Math.abs(level - index);
    return (0.2 + unitInterval(`${seed}:l${level}`)) / (distance + 0.25);
  });
  const weightSum = weights.reduce((total, value) => total + value, 0) || 1;
  const raw = weights.map((weight, level) => (level === index ? mass : ((1 - mass) * weight) / weightSum));
  const rounded = roundToOne(raw);
  const probabilities: Record<string, number> = {};
  const legend: Record<string, string> = {};
  let score = 0;
  rounded.forEach((probability, level) => {
    probabilities[String(level)] = probability;
    legend[String(level)] = question.criteria[level] ?? "";
    score += probability * level;
  });
  const sorted = [...rounded].sort((a, b) => b - a);
  const peak = sorted[0] ?? 0;
  const second = sorted[1] ?? 0;
  const confidence = round3(clamp(peak - second * 0.6, 0.05, 0.99));
  return {
    type: "score",
    score: Math.round(score * 100) / 100,
    legend,
    probabilities,
    confidence,
  };
}

function answerFor(
  key: string,
  question: ApiQuestion,
  item: DecideItem,
  profile?: SampleProfile,
): DecisionAnswer {
  const seed = questionSeed(item, key, question);
  if (question.type === "noul") return answerNoul(question, key, seed, profile);
  if (question.type === "choice") return answerChoice(question, key, seed, profile);
  if (question.type === "score") return answerScore(question, key, seed, profile);
  const unexpected: never = question;
  throw new Error(`Unknown question type ${String(unexpected)}`);
}

function estimateUsage(item: DecideItem, questions: Record<string, ApiQuestion>) {
  const questionText = JSON.stringify(questions);
  const textLength = (item.text?.length ?? 0) + questionText.length + item.name.length;
  const textTokens = Math.max(12, Math.ceil(textLength / 4));
  const mediaTokens = item.base64
    ? item.mimeType.startsWith("audio/")
      ? 180
      : item.mimeType === "application/pdf"
        ? 240
        : 160
    : 0;
  const modality = item.mimeType.startsWith("audio/")
    ? "audio"
    : item.mimeType === "application/pdf"
      ? "document"
      : item.mimeType.startsWith("image/")
        ? "image"
        : null;
  const input_tokens_by_modality = [{ modality: "text", tokens: textTokens }];
  if (modality && mediaTokens > 0) input_tokens_by_modality.push({ modality, tokens: mediaTokens });
  const total = textTokens + mediaTokens;
  return {
    total_input_tokens: total,
    input_tokens_by_modality,
    total_output_tokens: 0,
    total_tokens: total,
  };
}

export function mockDecide(item: DecideItem, questions: Record<string, ApiQuestion>): DecisionsResponse {
  const profile = item.sampleId ? SAMPLE_PROFILES[item.sampleId] : undefined;
  const answers: Record<string, DecisionAnswer> = {};
  for (const [key, question] of Object.entries(questions)) {
    answers[key] = answerFor(key, question, item, profile);
  }
  return { answers, usage: estimateUsage(item, questions) };
}
