import { describe, expect, test } from "bun:test";
import {
  EMPTY_LIVE_TRANSCRIPT,
  eventsFromServerMessage,
  reduceLiveTranscript,
} from "../live/transcript-reducer.ts";

describe("transcript reducer", () => {
  test("interim updates replace the interim text", () => {
    let state = reduceLiveTranscript(EMPTY_LIVE_TRANSCRIPT, { kind: "interim", text: "Hel" });
    state = reduceLiveTranscript(state, { kind: "interim", text: "Hello" });
    expect(state.interim).toBe("Hello");
    expect(state.finals).toEqual([]);
  });

  test("a final appends and clears the interim", () => {
    let state = reduceLiveTranscript(EMPTY_LIVE_TRANSCRIPT, { kind: "interim", text: "Hello" });
    state = reduceLiveTranscript(state, {
      kind: "final",
      text: "Hello there",
      languageCode: "en-US",
      arrivedAt: 5,
    });
    expect(state.interim).toBe("");
    expect(state.finals).toEqual([
      { text: "Hello there", languageCode: "en-US", arrivedAt: 5 },
    ]);
  });

  test("empty final text clears the interim without appending", () => {
    let state = reduceLiveTranscript(EMPTY_LIVE_TRANSCRIPT, { kind: "interim", text: "more" });
    state = reduceLiveTranscript(state, { kind: "final", text: "   ", arrivedAt: 9 });
    expect(state.interim).toBe("");
    expect(state.finals).toEqual([]);
  });

  test("reads interim then final fields from a server message", () => {
    const events = eventsFromServerMessage({
      serverContent: {
        interimInputTranscription: { text: "rough" },
        inputTranscription: { text: "rough draft", languageCode: "en-US" },
      },
    });
    expect(events).toEqual([
      { kind: "interim", text: "rough" },
      { kind: "final", text: "rough draft", languageCode: "en-US" },
    ]);
  });
});
