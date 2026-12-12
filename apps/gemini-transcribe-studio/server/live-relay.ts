export const LIVE_MODEL = "models/gemini-transcribe-live-1";

const LIVE_ENDPOINT =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";

export const MISSING_KEY_MESSAGE =
  "Set GEMINI_API_KEY on the server to use Live mode. The key is not set.";

export type BrowserSocket = {
  send: (data: string | Uint8Array) => void;
  close: (code?: number, reason?: string) => void;
};

export type UpstreamSocket = {
  send: (data: string) => void;
  close: () => void;
  addEventListener: (
    type: "open" | "message" | "error" | "close",
    handler: (event: { data?: unknown }) => void,
  ) => void;
};

export function liveUpstreamUrl(apiKey: string): string {
  const url = new URL(LIVE_ENDPOINT);
  url.searchParams.set("key", apiKey);
  return url.toString();
}

export function buildLiveSetup(vocabulary: readonly string[]) {
  return {
    setup: {
      model: LIVE_MODEL,
      generationConfig: { responseModalities: ["TEXT"] },
      inputAudioTranscription: {
        languageCodes: [] as string[],
        customVocabulary: [...vocabulary],
        mode: "VERBATIM",
      },
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStartVocabulary(message: unknown): string[] | null {
  if (!isRecord(message) || message.type !== "start" || !Array.isArray(message.customVocabulary)) {
    return null;
  }
  return message.customVocabulary
    .filter((term): term is string => typeof term === "string")
    .slice(0, 1000);
}

function isAudioStreamEnd(message: unknown): boolean {
  if (!isRecord(message) || !isRecord(message.realtimeInput)) return false;
  return message.realtimeInput.audioStreamEnd === true;
}

async function asText(data: unknown): Promise<string> {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(
      new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
    );
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) return data.text();
  return "";
}

function forwardUnchanged(browser: BrowserSocket, data: unknown, text: string): void {
  if (typeof data === "string") {
    browser.send(data);
    return;
  }
  if (data instanceof Uint8Array) {
    browser.send(data);
    return;
  }
  if (data instanceof ArrayBuffer) {
    browser.send(new Uint8Array(data));
    return;
  }
  if (ArrayBuffer.isView(data)) {
    browser.send(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    return;
  }
  if (text) browser.send(text);
}

export class LiveRelaySession {
  private upstream: UpstreamSocket | null = null;
  private ready = false;
  private queue: string[] = [];
  private closed = false;

  constructor(
    private readonly browser: BrowserSocket,
    private readonly apiKey: string | undefined,
    private readonly connect: (url: string) => UpstreamSocket = (url) => new WebSocket(url),
  ) {}

  async onBrowserMessage(message: string | ArrayBuffer | ArrayBufferView): Promise<void> {
    if (this.closed) return;
    if (!this.apiKey) {
      this.browser.send(JSON.stringify({ error: MISSING_KEY_MESSAGE }));
      this.browser.close(4401, "missing api key");
      this.closed = true;
      return;
    }

    const text = await asText(message);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }

    if (!this.upstream) {
      const vocabulary = readStartVocabulary(parsed) ?? [];
      const socket = this.connect(liveUpstreamUrl(this.apiKey));
      this.upstream = socket;
      socket.addEventListener("open", () => {
        socket.send(JSON.stringify(buildLiveSetup(vocabulary)));
      });
      socket.addEventListener("message", (event) => {
        void this.onUpstream(event.data);
      });
      socket.addEventListener("error", () => {
        this.browser.send(
          JSON.stringify({ error: "The live transcription connection failed." }),
        );
      });
      socket.addEventListener("close", () => {
        if (!this.closed) this.browser.close(1000, "upstream closed");
      });
      if (readStartVocabulary(parsed) === null && text) this.queue.push(text);
      return;
    }

    if (readStartVocabulary(parsed) !== null) return;
    if (!this.ready) {
      if (text) this.queue.push(text);
      return;
    }
    this.forwardBrowser(text, parsed);
  }

  close(): void {
    this.closed = true;
    this.upstream?.close();
    this.upstream = null;
  }

  private forwardBrowser(text: string, parsed: unknown): void {
    if (!text || !this.upstream) return;
    this.upstream.send(text);
    if (isAudioStreamEnd(parsed)) this.upstream.close();
  }

  private async onUpstream(data: unknown): Promise<void> {
    const text = await asText(data);
    let complete = false;
    if (text) {
      try {
        const parsed = JSON.parse(text) as unknown;
        complete = isRecord(parsed) && "setupComplete" in parsed;
      } catch {
        complete = false;
      }
    }
    forwardUnchanged(this.browser, data, text);
    if (complete) {
      this.ready = true;
      const pending = this.queue;
      this.queue = [];
      for (const item of pending) {
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(item);
        } catch {
          parsed = null;
        }
        this.forwardBrowser(item, parsed);
      }
    }
  }
}
