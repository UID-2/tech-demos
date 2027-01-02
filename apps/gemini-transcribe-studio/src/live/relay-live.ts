import { eventsFromServerMessage } from "./transcript-reducer.ts";
import type { LiveStartOptions, LiveStatus, LiveTranscriber } from "./transport.ts";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const step = 0x8000;
  for (let index = 0; index < bytes.length; index += step) {
    binary += String.fromCharCode(...bytes.subarray(index, index + step));
  }
  return btoa(binary);
}

async function messageText(data: unknown): Promise<string> {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) return data.text();
  return "";
}

export class RelayLiveTranscriber implements LiveTranscriber {
  private socket: WebSocket | null = null;
  private interimHandler: ((text: string) => void) | null = null;
  private finalHandler: ((text: string, languageCode?: string) => void) | null = null;
  private statusHandler: ((status: LiveStatus) => void) | null = null;
  private errorHandler: ((message: string) => void) | null = null;

  onInterim(handler: (text: string) => void): void {
    this.interimHandler = handler;
  }

  onFinal(handler: (text: string, languageCode?: string) => void): void {
    this.finalHandler = handler;
  }

  onStatus(handler: (status: LiveStatus) => void): void {
    this.statusHandler = handler;
  }

  onError(handler: (message: string) => void): void {
    this.errorHandler = handler;
  }

  async start(options: LiveStartOptions): Promise<void> {
    this.statusHandler?.("connecting");
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const liveUrl = new URL("api/live", new URL(import.meta.env.BASE_URL, location.href));
    const socket = new WebSocket(`${protocol}//${liveUrl.host}${liveUrl.pathname}`);
    this.socket = socket;
    socket.addEventListener("message", (event) => {
      void this.handleMessage(event.data);
    });
    socket.addEventListener("close", () => {
      this.statusHandler?.("stopped");
    });
    socket.addEventListener("error", () => {
      this.errorHandler?.("Could not connect to the live relay.");
    });
    await new Promise<void>((resolve, reject) => {
      const onOpen = () => {
        socket.send(
          JSON.stringify({
            type: "start",
            customVocabulary: options.vocabulary,
          }),
        );
        resolve();
      };
      socket.addEventListener("open", onOpen, { once: true });
      socket.addEventListener(
        "error",
        () => reject(new Error("Could not connect to the live relay.")),
        { once: true },
      );
    });
  }

  sendAudio(pcm16: ArrayBuffer): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(
      JSON.stringify({
        realtimeInput: {
          audio: {
            data: arrayBufferToBase64(pcm16),
            mimeType: "audio/pcm;rate=16000",
          },
        },
      }),
    );
  }

  async stop(): Promise<void> {
    const socket = this.socket;
    this.socket = null;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
      socket.close();
    }
    this.statusHandler?.("stopped");
  }

  private async handleMessage(data: unknown): Promise<void> {
    const text = await messageText(data);
    if (!text) return;
    let message: unknown;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (message && typeof message === "object" && "error" in message) {
      const error = (message as { error?: unknown }).error;
      if (typeof error === "string") this.errorHandler?.(error);
      return;
    }
    if (message && typeof message === "object" && "setupComplete" in message) {
      this.statusHandler?.("listening");
    }
    for (const event of eventsFromServerMessage(message)) {
      if (event.kind === "interim") this.interimHandler?.(event.text);
      if (event.kind === "final") this.finalHandler?.(event.text, event.languageCode);
    }
  }
}
