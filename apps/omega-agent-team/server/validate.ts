export const RUN_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
export const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
export const MAX_BODY_BYTES = 16_384;
export const MAX_MEMORY_CHARS = 500;
export const MAX_QUESTION_CHARS = 300;

export function isRunId(value: string): boolean {
  return RUN_ID_PATTERN.test(value);
}

export function isUserId(value: string): boolean {
  return USER_ID_PATTERN.test(value);
}

export class RequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function readJsonObject(
  request: Request,
  allowedKeys: readonly string[],
): Promise<Record<string, unknown>> {
  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader !== null) {
    const length = Number(lengthHeader);
    if (!Number.isFinite(length) || length > MAX_BODY_BYTES) {
      throw new RequestError(413, "Request body is too large");
    }
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) {
    throw new RequestError(413, "Request body is too large");
  }
  if (buffer.byteLength === 0) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    throw new RequestError(400, "Request body must be JSON");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new RequestError(400, "Request body must be a JSON object");
  }

  const body = parsed as Record<string, unknown>;
  for (const key of Object.keys(body)) {
    if (!allowedKeys.includes(key)) {
      throw new RequestError(400, `Unknown field: ${key}`);
    }
  }
  return body;
}

export function readModeField(body: Record<string, unknown>): "local" | "live" {
  if (body.mode === undefined) return "local";
  if (body.mode === "local" || body.mode === "live") return body.mode;
  throw new RequestError(400, "mode must be local or live");
}

export function readRequiredString(
  body: Record<string, unknown>,
  key: string,
  maxChars: number,
): string {
  const value = body[key];
  if (typeof value !== "string") {
    throw new RequestError(400, `${key} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxChars) {
    throw new RequestError(400, `${key} must be 1 to ${maxChars} characters`);
  }
  return trimmed;
}
