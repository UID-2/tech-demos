import { describe, expect, test } from "bun:test";
import { handleConfigRequest } from "../../server/config.ts";
import { LiveRelaySession, type UpstreamSocket } from "../../server/live-relay.ts";
import { handleTranscribeRequest, type TranscribeClient } from "../../server/transcribe-file.ts";

class FakeUpstream implements UpstreamSocket {
  sent: string[] = [];
  private listeners = new Map<string, Array<(event: { data?: unknown }) => void>>();

  constructor(readonly url: string) {
    queueMicrotask(() => this.emit("open"));
  }

  addEventListener(type: "open" | "message" | "error" | "close", handler: (event: { data?: unknown }) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(handler);
    this.listeners.set(type, list);
  }

  emit(type: string, data?: unknown): void {
    for (const handler of this.listeners.get(type) ?? []) handler({ data });
  }

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.emit("close");
  }
}

describe("server config", () => {
  test("reports hasKey false and never returns a key", async () => {
    const response = handleConfigRequest({ GEMINI_API_KEY: "" });
    expect(await response.json()).toEqual({ hasKey: false });

    const secret = "super-secret-key";
    const withKey = handleConfigRequest({ GEMINI_API_KEY: secret });
    const text = await withKey.text();
    expect(text).toContain('"hasKey":true');
    expect(text).not.toContain(secret);
  });
});

describe("live relay", () => {
  test("refuses the session when no key is set", async () => {
    const sent: Array<string | Uint8Array> = [];
    let closed = false;
    let connections = 0;
    const session = new LiveRelaySession(
      {
        send: (data) => sent.push(data),
        close: () => {
          closed = true;
        },
      },
      undefined,
      () => {
        connections += 1;
        return new FakeUpstream("unused");
      },
    );

    await session.onBrowserMessage(JSON.stringify({ type: "start", customVocabulary: [] }));
    expect(closed).toBe(true);
    expect(connections).toBe(0);
    expect(JSON.stringify(sent)).toContain("GEMINI_API_KEY");
    expect(JSON.stringify(sent)).not.toContain("wss://");
  });

  test("keeps the key on the upstream socket and forwards setup", async () => {
    const secret = "super-secret-key";
    const browser: Array<string | Uint8Array> = [];
    const sockets: FakeUpstream[] = [];
    const session = new LiveRelaySession(
      {
        send: (data) => browser.push(data),
        close: () => undefined,
      },
      secret,
      (url) => {
        const socket = new FakeUpstream(url);
        sockets.push(socket);
        return socket;
      },
    );

    await session.onBrowserMessage(
      JSON.stringify({ type: "start", customVocabulary: ["Gemini"] }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    const upstream = sockets[0];
    expect(upstream).toBeDefined();
    expect(upstream?.url).toContain(`key=${secret}`);
    expect(upstream?.url).toContain("BidiGenerateContent");
    const setup = JSON.parse(upstream?.sent[0] ?? "{}") as {
      setup: {
        model: string;
        generationConfig: { responseModalities: string[] };
        inputAudioTranscription: { mode: string; customVocabulary: string[]; languageCodes: string[] };
      };
    };
    expect(setup.setup.model).toBe("models/gemini-transcribe-live-1");
    expect(setup.setup.generationConfig.responseModalities).toEqual(["TEXT"]);
    expect(setup.setup.inputAudioTranscription.mode).toBe("VERBATIM");
    expect(setup.setup.inputAudioTranscription.languageCodes).toEqual([]);
    expect(setup.setup.inputAudioTranscription.customVocabulary).toEqual(["Gemini"]);

    const audio = JSON.stringify({
      realtimeInput: { audio: { data: "aaaa", mimeType: "audio/pcm;rate=16000" } },
    });
    await session.onBrowserMessage(audio);
    expect(upstream?.sent).not.toContain(audio);

    upstream?.emit(
      "message",
      new TextEncoder().encode(JSON.stringify({ setupComplete: {} })),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(upstream?.sent).toContain(audio);

    const end = JSON.stringify({ realtimeInput: { audioStreamEnd: true } });
    await session.onBrowserMessage(end);
    expect(upstream?.sent).toContain(end);
    expect(JSON.stringify(browser.map((item) => (typeof item === "string" ? item : new TextDecoder().decode(item))))).not.toContain(secret);
  });
});

describe("file transcription request", () => {
  test("builds the documented gemini-transcribe-1 request", async () => {
    const calls: unknown[] = [];
    const client: TranscribeClient = {
      files: {
        upload: async () => ({ uri: "https://example.test/audio", mimeType: "audio/wav" }),
      },
      interactions: {
        create: async (params) => {
          calls.push(params);
          return { output_text: "hi", steps: [] };
        },
      },
    };
    const form = new FormData();
    form.set("file", new File([new Uint8Array([1, 2, 3])], "clip.wav", { type: "audio/wav" }));
    form.set("vocabulary", "Kubernetes, Gemini");
    const request = new Request("http://127.0.0.1/api/transcribe", { method: "POST", body: form });
    const response = await handleTranscribeRequest(request, { client, apiKey: "test-key" });
    expect(response.status).toBe(200);
    const body = calls[0] as {
      model: string;
      input: Array<{ type: string; uri?: string; mime_type: string }>;
      generation_config: {
        transcription_config: {
          custom_vocabulary: string[];
          mode: { type: string; diarization_mode: string; timestamp_granularities: string[] };
        };
      };
    };
    expect(body.model).toBe("gemini-transcribe-1");
    expect(body.input[0]).toEqual({
      type: "audio",
      uri: "https://example.test/audio",
      mime_type: "audio/wav",
    });
    expect(body.generation_config.transcription_config.custom_vocabulary).toEqual([
      "Kubernetes",
      "Gemini",
    ]);
    expect(body.generation_config.transcription_config.mode).toEqual({
      type: "verbatim",
      diarization_mode: "speaker",
      timestamp_granularities: ["word"],
    });
    const payload = await response.json();
    expect(JSON.stringify(payload)).not.toContain("test-key");
  });
});
