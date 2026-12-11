export type LiveStatus = "idle" | "connecting" | "listening" | "stopped";

export type LiveStartOptions = {
  vocabulary: string[];
};

export interface LiveTranscriber {
  start(options: LiveStartOptions): Promise<void>;
  sendAudio(pcm16: ArrayBuffer): void;
  stop(): Promise<void>;
  onInterim(handler: (text: string) => void): void;
  onFinal(handler: (text: string, languageCode?: string) => void): void;
  onStatus(handler: (status: LiveStatus) => void): void;
  onError(handler: (message: string) => void): void;
}
