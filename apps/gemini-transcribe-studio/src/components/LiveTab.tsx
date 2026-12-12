import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ExportButtons } from "@/components/ExportButtons";
import { LiveTranscript } from "@/components/LiveTranscript";
import type { AppMode } from "@/components/ModeSwitch";
import { VocabInput } from "@/components/VocabInput";
import { downloadText } from "@/export/download";
import { toMarkdownFromLive } from "@/export/markdown";
import { toSrtFromLive } from "@/export/srt";
import type { LiveSegment } from "@/file/types";
import { parseVocabList } from "@/file/vocab";
import { startMicCapture } from "@/live/capture";
import { MockLiveTranscriber } from "@/live/mock-live";
import { RelayLiveTranscriber } from "@/live/relay-live";
import {
  EMPTY_LIVE_TRANSCRIPT,
  reduceLiveTranscript,
  type LiveTranscriptState,
} from "@/live/transcript-reducer";
import type { LiveStatus, LiveTranscriber } from "@/live/transport";
import { DEFAULT_VOCAB } from "@/mock/conversation";

function statusLabel(status: LiveStatus): string {
  switch (status) {
    case "idle":
      return "Idle";
    case "connecting":
      return "Connecting";
    case "listening":
      return "Listening";
    case "stopped":
      return "Stopped";
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

export function LiveTab({ mode }: { mode: AppMode }) {
  const [status, setStatus] = useState<LiveStatus>("idle");
  const [transcript, setTranscript] = useState<LiveTranscriptState>(EMPTY_LIVE_TRANSCRIPT);
  const [error, setError] = useState<string | null>(null);
  const [vocabText, setVocabText] = useState(DEFAULT_VOCAB.join(", "));
  const [language, setLanguage] = useState("");
  const [originMs, setOriginMs] = useState<number | null>(null);
  const transcriberRef = useRef<LiveTranscriber | null>(null);
  const stopCaptureRef = useRef<(() => Promise<void>) | null>(null);
  const running = status === "connecting" || status === "listening";

  useEffect(() => {
    return () => {
      void stopCaptureRef.current?.();
      void transcriberRef.current?.stop();
    };
  }, []);

  async function stop() {
    await stopCaptureRef.current?.();
    stopCaptureRef.current = null;
    await transcriberRef.current?.stop();
    transcriberRef.current = null;
    setStatus("stopped");
  }

  async function start() {
    setError(null);
    setLanguage("");
    setTranscript(EMPTY_LIVE_TRANSCRIPT);
    setOriginMs(Date.now());
    const transcriber: LiveTranscriber =
      mode === "live" ? new RelayLiveTranscriber() : new MockLiveTranscriber();
    transcriberRef.current = transcriber;
    transcriber.onStatus(setStatus);
    transcriber.onError((message) => setError(message));
    transcriber.onInterim((text) => {
      setTranscript((state) => reduceLiveTranscript(state, { kind: "interim", text }));
    });
    transcriber.onFinal((text, languageCode) => {
      if (languageCode) setLanguage(languageCode);
      const arrivedAt = Date.now();
      setTranscript((state) =>
        reduceLiveTranscript(state, { kind: "final", text, languageCode, arrivedAt }),
      );
    });
    try {
      await transcriber.start({ vocabulary: parseVocabList(vocabText) });
      if (mode === "live") {
        stopCaptureRef.current = await startMicCapture((pcm) => transcriber.sendAudio(pcm));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start transcription.");
      setStatus("stopped");
      await stopCaptureRef.current?.();
      stopCaptureRef.current = null;
    }
  }

  const segments: LiveSegment[] = transcript.finals;
  const exportOrigin = originMs ?? segments[0]?.arrivedAt ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "mock" ? "Live sample" : "Microphone"}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {mode === "mock" ? <p className="text-muted-foreground">Demo data (simulated)</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => void (running ? stop() : start())}>
            {running ? "Stop" : mode === "mock" ? "Play sample" : "Start"}
          </Button>
          <p>
            Status: <span className="font-medium">{error ? "Error" : statusLabel(status)}</span>
          </p>
        </div>
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Live transcription failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="detected-language">Detected language</label>
          <Input id="detected-language" readOnly value={language} placeholder="Shown when the model reports one" />
        </div>
        <VocabInput id="live-vocab" value={vocabText} onChange={setVocabText} />
        <LiveTranscript state={transcript} />
        <p className="text-muted-foreground">
          Live captions have no word timestamps. SRT times are approximate, taken when each final segment arrived.
        </p>
        <ExportButtons
          disabled={segments.length === 0}
          onMarkdown={() =>
            downloadText("live-transcript.md", toMarkdownFromLive(segments), "text/markdown")
          }
          onSrt={() =>
            downloadText(
              "live-transcript.srt",
              toSrtFromLive(segments, exportOrigin),
              "application/x-subrip",
            )
          }
        />
      </CardContent>
    </Card>
  );
}
