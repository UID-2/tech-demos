import { LIVE_SCRIPT } from "../mock/live-script.ts";
import type { LiveStartOptions, LiveStatus, LiveTranscriber } from "./transport.ts";

export class MockLiveTranscriber implements LiveTranscriber {
  private timers: ReturnType<typeof setTimeout>[] = [];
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

  async start(_options: LiveStartOptions): Promise<void> {
    this.clearTimers();
    if (LIVE_SCRIPT.length === 0) {
      this.errorHandler?.("The sample script is empty.");
      this.statusHandler?.("stopped");
      return;
    }
    this.statusHandler?.("connecting");
    this.statusHandler?.("listening");
    for (const event of LIVE_SCRIPT) {
      const timer = setTimeout(() => {
        if (event.kind === "interim") this.interimHandler?.(event.text);
        else this.finalHandler?.(event.text, event.languageCode);
      }, event.atMs);
      this.timers.push(timer);
    }
    const last = LIVE_SCRIPT[LIVE_SCRIPT.length - 1];
    const endAt = (last?.atMs ?? 0) + 400;
    this.timers.push(
      setTimeout(() => {
        this.statusHandler?.("stopped");
      }, endAt),
    );
  }

  sendAudio(_pcm16: ArrayBuffer): void {}

  async stop(): Promise<void> {
    this.clearTimers();
    this.statusHandler?.("stopped");
  }

  private clearTimers(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers = [];
  }
}
