import { GoogleGenAI } from "@google/genai";
import type { ApiQuestion, DecisionBlock } from "../src/shared/types.ts";

export const DECISION_MODEL = "gemini-decision-2";

export async function liveDecide(
  input: DecisionBlock[],
  questions: Record<string, ApiQuestion>,
  apiKey: string,
): Promise<unknown> {
  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  return ai.decisions.create({
    model: DECISION_MODEL,
    api_version: "v1beta",
    input,
    questions,
  });
}

export function redactSecrets(message: string, secrets: string[]): string {
  let redacted = message;
  for (const secret of secrets) {
    if (secret.trim().length >= 6) redacted = redacted.split(secret).join("[redacted]");
  }
  return redacted.replace(/AIza[0-9A-Za-z\-_]{10,}/g, "[redacted]");
}

function readStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const record = error as { status?: unknown; code?: unknown };
  if (typeof record.status === "number") return record.status;
  if (typeof record.code === "number") return record.code;
  return undefined;
}

export function mapDecisionError(error: unknown, secrets: string[] = []): string {
  const raw = error instanceof Error ? error.message : String(error);
  const message = redactSecrets(raw, secrets);
  const status = readStatus(error);
  if (status === 429 || /rate limit|resource_exhausted/i.test(message)) {
    return "The Decisions API rate limit was hit. Wait a moment and run again.";
  }
  if (/safety|prohibited_content|blocklist|image_safety|content_blocked/i.test(message)) {
    return `The Decisions API blocked this input for safety. ${message}`;
  }
  if (status === 400 || /\b400\b|invalid_argument/i.test(message)) {
    return `The Decisions API rejected the request. ${message}`;
  }
  return `Decisions API request failed. ${message}`;
}
