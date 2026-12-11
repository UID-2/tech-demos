import type { LiveSegment } from "../file/types.ts";

export type LiveTranscriptState = {
  finals: LiveSegment[];
  interim: string;
};

export type LiveTranscriptEvent =
  | { kind: "interim"; text: string }
  | { kind: "final"; text: string; languageCode?: string; arrivedAt?: number }
  | { kind: "reset" };

export const EMPTY_LIVE_TRANSCRIPT: LiveTranscriptState = {
  finals: [],
  interim: "",
};

export function reduceLiveTranscript(
  state: LiveTranscriptState,
  event: LiveTranscriptEvent,
): LiveTranscriptState {
  switch (event.kind) {
    case "interim":
      return { ...state, interim: event.text };
    case "final": {
      const text = event.text.trim();
      if (!text) return { ...state, interim: "" };
      return {
        finals: [
          ...state.finals,
          {
            text,
            languageCode: event.languageCode,
            arrivedAt: event.arrivedAt ?? Date.now(),
          },
        ],
        interim: "",
      };
    }
    case "reset":
      return { finals: [], interim: "" };
    default: {
      const unreachable: never = event;
      return unreachable;
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Map a Live API server message onto reducer events. Interim is applied before final. */
export function eventsFromServerMessage(message: unknown): LiveTranscriptEvent[] {
  const root = isRecord(message) ? message : {};
  const server = isRecord(root.serverContent) ? root.serverContent : root;
  const events: LiveTranscriptEvent[] = [];
  const interim = isRecord(server.interimInputTranscription)
    ? server.interimInputTranscription
    : null;
  if (interim && typeof interim.text === "string") {
    events.push({ kind: "interim", text: interim.text });
  }
  const finalText = isRecord(server.inputTranscription) ? server.inputTranscription : null;
  if (finalText && typeof finalText.text === "string") {
    const languageCode =
      typeof finalText.languageCode === "string" ? finalText.languageCode : undefined;
    events.push({ kind: "final", text: finalText.text, languageCode });
  }
  return events;
}
