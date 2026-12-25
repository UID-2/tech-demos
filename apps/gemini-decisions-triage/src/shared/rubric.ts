import type {
  ApiQuestion,
  DecisionBlock,
  DecideItem,
  RubricQuestion,
} from "./types.ts";
import { MAX_FILE_BYTES } from "./types.ts";

const KEY_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function sanitizeKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export function uniqueKey(base: string, used: Set<string>): string {
  const root = base.length > 0 ? base : "question";
  const first = root.slice(0, 64);
  if (!used.has(first)) return first;
  let n = 2;
  while (n < 10_000) {
    const suffix = `_${n}`;
    const next = `${root.slice(0, 64 - suffix.length)}${suffix}`;
    if (!used.has(next)) return next;
    n += 1;
  }
  return `question_${used.size + 1}`.slice(0, 64);
}

export function assignKeys(questions: RubricQuestion[]): string[] {
  const used = new Set<string>();
  return questions.map((question, index) => {
    const sanitized = sanitizeKey(question.label);
    const fallback = sanitized || `question_${index + 1}`;
    const key = uniqueKey(fallback, used);
    used.add(key);
    return key;
  });
}

export function isValidOptionId(id: string): boolean {
  if (id.length < 1 || id.length > 128) return false;
  if (id !== id.trim()) return false;
  for (let i = 0; i < id.length; i += 1) {
    const code = id.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return false;
  }
  return true;
}

export function isValidQuestionKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export function decodedByteLength(base64: string): number {
  const cleaned = base64.replace(/\s/g, "");
  if (cleaned.length === 0) return 0;
  const padding = cleaned.endsWith("==") ? 2 : cleaned.endsWith("=") ? 1 : 0;
  return Math.floor((cleaned.length * 3) / 4) - padding;
}

export function normalizeMime(mimeType: string, filename: string): string | null {
  const mime = mimeType.toLowerCase().split(";")[0]?.trim() ?? "";
  const extension = filename.toLowerCase().split(".").pop() ?? "";
  if (mime.startsWith("video/")) return null;
  if (mime === "image/png" || mime === "image/jpeg" || mime === "image/webp" || mime === "image/gif") {
    return mime;
  }
  if (mime === "image/jpg") return "image/jpeg";
  if (mime === "application/pdf") return "application/pdf";
  if (mime === "audio/wav" || mime === "audio/x-wav" || mime === "audio/wave") return "audio/wav";
  if (mime === "audio/mp3" || mime === "audio/mpeg") return "audio/mpeg";
  if (mime === "audio/m4a" || mime === "audio/mp4" || mime === "audio/x-m4a") return "audio/m4a";
  if (mime === "audio/ogg") return "audio/ogg";
  if (mime === "audio/flac" || mime === "audio/x-flac") return "audio/flac";
  if (mime === "audio/webm") return "audio/webm";
  const byExtension: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    pdf: "application/pdf",
    wav: "audio/wav",
    mp3: "audio/mpeg",
    m4a: "audio/m4a",
    ogg: "audio/ogg",
    flac: "audio/flac",
    webm: "audio/webm",
  };
  return byExtension[extension] ?? null;
}

function blockForMime(mime: string, data: string): DecisionBlock | null {
  if (mime.startsWith("image/")) return { type: "image", data, mime_type: mime };
  if (mime === "application/pdf") return { type: "document", data, mime_type: mime };
  if (mime.startsWith("audio/")) return { type: "audio", data, mime_type: mime };
  return null;
}

export function buildQuestions(
  questions: RubricQuestion[],
): { ok: true; questions: Record<string, ApiQuestion>; keys: string[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (questions.length < 1) errors.push("Add at least one question.");
  if (questions.length > 1000) errors.push("A rubric can include at most 1000 questions.");
  const keys = assignKeys(questions);
  const built: Record<string, ApiQuestion> = {};

  questions.forEach((question, index) => {
    const name = question.label.trim() || `Question ${index + 1}`;
    const key = keys[index] ?? `question_${index + 1}`;
    if (!isValidQuestionKey(key)) errors.push(`Question "${name}" has an invalid key.`);
    if (question.instructions.trim().length === 0) {
      errors.push(`Question "${name}" needs instructions.`);
    }
    if (question.type === "noul") {
      const criteria: { true_description?: string; false_description?: string } = {};
      if (question.trueDescription.trim()) criteria.true_description = question.trueDescription.trim();
      if (question.falseDescription.trim()) criteria.false_description = question.falseDescription.trim();
      built[key] = {
        type: "noul",
        instructions: question.instructions.trim(),
        ...(Object.keys(criteria).length > 0 ? { criteria } : {}),
      };
      return;
    }
    if (question.type === "choice") {
      const ids = question.options.map((option) => option.id);
      if (ids.length < 2 || ids.length > 255) {
        errors.push(`Question "${name}" needs 2 to 255 options.`);
      }
      const seen = new Set<string>();
      for (const option of question.options) {
        if (!isValidOptionId(option.id)) {
          errors.push(
            `Option id "${option.id}" must be 1 to 128 characters, with no leading or trailing spaces or control characters.`,
          );
          continue;
        }
        if (seen.has(option.id)) errors.push(`Option id "${option.id}" is duplicated.`);
        seen.add(option.id);
      }
      const criteria: Record<string, string> = {};
      for (const option of question.options) {
        if (isValidOptionId(option.id) && !Object.hasOwn(criteria, option.id)) {
          criteria[option.id] = option.description;
        }
      }
      built[key] = { type: "choice", instructions: question.instructions.trim(), criteria };
      return;
    }
    if (question.type === "score") {
      const levels = question.levels.map((level) => level.trim());
      if (levels.length < 2 || levels.length > 255 || levels.some((level) => level.length === 0)) {
        errors.push(`Question "${name}" needs 2 to 255 non-empty levels.`);
      }
      built[key] = { type: "score", instructions: question.instructions.trim(), criteria: levels };
      return;
    }
    const unexpected: never = question.type;
    errors.push(`Question "${name}" has an unknown type ${String(unexpected)}.`);
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, questions: built, keys };
}

export function buildInput(
  item: DecideItem,
): { ok: true; input: DecisionBlock[] } | { ok: false; errors: string[] } {
  const hasText = item.text !== undefined && item.base64 === undefined;
  if (hasText) {
    if (!item.text || item.text.trim().length === 0) {
      return { ok: false, errors: ["Add text or a file before running."] };
    }
    return { ok: true, input: [{ type: "text", text: item.text }] };
  }
  if (!item.base64) return { ok: false, errors: ["Add text or a file before running."] };
  if (item.mimeType.toLowerCase().startsWith("video/")) {
    return { ok: false, errors: ["Video files are not part of this demo."] };
  }
  const mime = normalizeMime(item.mimeType, item.name);
  if (!mime) {
    return {
      ok: false,
      errors: ["Unsupported file type. Use a PNG, JPEG, WebP, GIF, PDF, or audio clip."],
    };
  }
  if (decodedByteLength(item.base64) > MAX_FILE_BYTES) {
    return { ok: false, errors: ["Files must be 15 MB or smaller."] };
  }
  const block = blockForMime(mime, item.base64);
  if (!block) {
    return {
      ok: false,
      errors: ["Unsupported file type. Use a PNG, JPEG, WebP, GIF, PDF, or audio clip."],
    };
  }
  return { ok: true, input: [block] };
}

export function coerceRubric(value: unknown): RubricQuestion[] | null {
  if (!Array.isArray(value)) return null;
  const questions: RubricQuestion[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return null;
    const record = entry as Record<string, unknown>;
    if (record.type !== "noul" && record.type !== "choice" && record.type !== "score") return null;
    if (typeof record.label !== "string" || typeof record.instructions !== "string") return null;
    const options = Array.isArray(record.options)
      ? record.options.flatMap((option) => {
          if (typeof option !== "object" || option === null) return [];
          const item = option as Record<string, unknown>;
          if (typeof item.id !== "string") return [];
          return [{ id: item.id, description: typeof item.description === "string" ? item.description : "" }];
        })
      : [];
    const levels = Array.isArray(record.levels)
      ? record.levels.filter((level): level is string => typeof level === "string")
      : [];
    questions.push({
      localId: typeof record.localId === "string" ? record.localId : "question",
      label: record.label,
      type: record.type,
      instructions: record.instructions,
      trueDescription: typeof record.trueDescription === "string" ? record.trueDescription : "",
      falseDescription: typeof record.falseDescription === "string" ? record.falseDescription : "",
      options,
      levels,
    });
  }
  return questions;
}

export function prepareDecision(
  item: DecideItem,
  rubric: RubricQuestion[],
):
  | { ok: true; input: DecisionBlock[]; questions: Record<string, ApiQuestion>; keys: string[] }
  | { ok: false; errors: string[] } {
  const builtQuestions = buildQuestions(rubric);
  const builtInput = buildInput(item);
  const errors = [
    ...(builtQuestions.ok ? [] : builtQuestions.errors),
    ...(builtInput.ok ? [] : builtInput.errors),
  ];
  if (!builtQuestions.ok || !builtInput.ok) return { ok: false, errors };
  return {
    ok: true,
    input: builtInput.input,
    questions: builtQuestions.questions,
    keys: builtQuestions.keys,
  };
}
