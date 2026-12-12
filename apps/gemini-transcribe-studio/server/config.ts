export function readApiKey(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const key = env.GEMINI_API_KEY?.trim();
  return key ? key : undefined;
}

export function configBody(env?: Record<string, string | undefined>): { hasKey: boolean } {
  return { hasKey: Boolean(readApiKey(env)) };
}

export function handleConfigRequest(env?: Record<string, string | undefined>): Response {
  return Response.json(configBody(env));
}
