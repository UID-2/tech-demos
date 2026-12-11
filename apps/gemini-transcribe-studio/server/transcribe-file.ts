import { GoogleGenAI } from "@google/genai";
import { parseVocabList } from "../src/file/vocab.ts";
import { readApiKey } from "./config.ts";
import { isSupportedAudioMime, normalizeMime } from "./mime.ts";

export const TRANSCRIBE_MODEL = "gemini-transcribe-1";

export type InteractionRequest = {
  model: typeof TRANSCRIBE_MODEL;
  input: Array<{
    type: "audio";
    uri?: string;
    data?: string;
    mime_type: string;
  }>;
  generation_config: {
    transcription_config: {
      custom_vocabulary: string[];
      mode: {
        type: "verbatim";
        diarization_mode: "speaker";
        timestamp_granularities: ["word"];
      };
    };
  };
};

export type TranscribeClient = {
  files: {
    upload: (params: {
      file: Blob;
      config: { mimeType: string; displayName?: string };
    }) => Promise<{ uri?: string; mimeType?: string }>;
  };
  interactions: {
    create: (params: InteractionRequest) => Promise<unknown>;
  };
};

export function buildInteractionRequest(args: {
  mimeType: string;
  vocabulary: string[];
  uri?: string;
  data?: string;
}): InteractionRequest {
  const audio: InteractionRequest["input"][number] = {
    type: "audio",
    mime_type: args.mimeType,
  };
  if (args.uri) audio.uri = args.uri;
  else if (args.data) audio.data = args.data;
  return {
    model: TRANSCRIBE_MODEL,
    input: [audio],
    generation_config: {
      transcription_config: {
        custom_vocabulary: args.vocabulary,
        mode: {
          type: "verbatim",
          diarization_mode: "speaker",
          timestamp_granularities: ["word"],
        },
      },
    },
  };
}

export function createGenAIClient(apiKey: string): TranscribeClient {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta" },
  });
  return {
    files: {
      upload: (params) => ai.files.upload(params),
    },
    interactions: {
      create: (params) => ai.interactions.create(params),
    },
  };
}

function statusFromError(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

export function readableTranscribeError(
  error: unknown,
  apiKey?: string,
): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : "Transcription failed.";
  const message = apiKey && raw.includes(apiKey) ? raw.split(apiKey).join("[redacted]") : raw;
  const status = statusFromError(error);
  if (status === 401 || status === 403 || /api key|unauth|permission denied/i.test(message)) {
    return {
      status: status === 403 ? 403 : 401,
      message: "Gemini rejected the API key. Check GEMINI_API_KEY on the server.",
    };
  }
  if (status === 429 || /quota|rate limit|\b429\b/i.test(message)) {
    return { status: 429, message: "Gemini quota or rate limit was hit. Try again later." };
  }
  if (/15 minute|diarization/i.test(message)) {
    return {
      status: 400,
      message: "Speaker diarization supports recordings up to 15 minutes. Try a shorter file.",
    };
  }
  return { status: status && status >= 400 && status < 600 ? status : 400, message };
}

export async function handleTranscribeRequest(
  request: Request,
  options?: { client?: TranscribeClient; apiKey?: string },
): Promise<Response> {
  const apiKey = options && "apiKey" in options ? options.apiKey : readApiKey();
  if (!apiKey && !options?.client) {
    return Response.json(
      { message: "Set GEMINI_API_KEY on the server to transcribe files in Live mode." },
      { status: 400 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ message: "Expected a multipart audio upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ message: "Choose an audio file to transcribe." }, { status: 400 });
  }

  const vocabulary = parseVocabList(String(form.get("vocabulary") ?? ""));
  const mimeType = normalizeMime(file.type, file.name);
  if (!isSupportedAudioMime(mimeType)) {
    return Response.json(
      {
        message: `Unsupported audio type "${mimeType || "unknown"}". Use wav, mp3, aiff, aac, ogg, flac, m4a, opus, or webm.`,
      },
      { status: 400 },
    );
  }

  try {
    const client = options?.client ?? createGenAIClient(apiKey ?? "");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await client.files.upload({
      file: new Blob([bytes], { type: mimeType }),
      config: { mimeType, displayName: file.name || "audio" },
    });
    const interactionRequest = uploaded.uri
      ? buildInteractionRequest({
          mimeType: uploaded.mimeType || mimeType,
          vocabulary,
          uri: uploaded.uri,
        })
      : buildInteractionRequest({
          mimeType,
          vocabulary,
          data: Buffer.from(bytes).toString("base64"),
        });
    const interaction = await client.interactions.create(interactionRequest);
    return Response.json({ interaction: JSON.parse(JSON.stringify(interaction)) as unknown });
  } catch (error) {
    const readable = readableTranscribeError(error, apiKey);
    return Response.json({ message: readable.message }, { status: readable.status });
  }
}
