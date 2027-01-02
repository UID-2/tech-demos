import { parseInteraction } from "./file/parse-interaction.ts";
import type { TranscriptWord } from "./file/types.ts";

export type ServerConfig = {
  hasKey: boolean;
};

export async function fetchServerConfig(): Promise<ServerConfig> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}api/config`);
    if (!response.ok) return { hasKey: false };
    const body = (await response.json()) as { hasKey?: unknown };
    return { hasKey: body.hasKey === true };
  } catch {
    return { hasKey: false };
  }
}

export async function requestTranscription(
  file: File,
  vocabulary: readonly string[],
): Promise<TranscriptWord[]> {
  const form = new FormData();
  form.set("file", file);
  form.set("vocabulary", vocabulary.join("\n"));
  const response = await fetch(`${import.meta.env.BASE_URL}api/transcribe`, { method: "POST", body: form });
  const body = (await response.json()) as { message?: string; interaction?: unknown };
  if (!response.ok) {
    throw new Error(body.message || "Transcription failed.");
  }
  return parseInteraction(body.interaction);
}
