import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { requestTranscription } from "@/api";
import { DropZone } from "@/components/DropZone";
import { ExportButtons } from "@/components/ExportButtons";
import type { AppMode } from "@/components/ModeSwitch";
import { SpeakerLegend } from "@/components/SpeakerLegend";
import { VocabInput } from "@/components/VocabInput";
import { WordTranscript } from "@/components/WordTranscript";
import { downloadText } from "@/export/download";
import { toMarkdownFromWords } from "@/export/markdown";
import { toSrtFromWords } from "@/export/srt";
import { findActiveWordIndex } from "@/file/active-word";
import { parseInteraction } from "@/file/parse-interaction";
import type { TranscriptWord } from "@/file/types";
import { parseVocabList } from "@/file/vocab";
import { DEFAULT_VOCAB } from "@/mock/conversation";
import sampleTranscript from "../mock/sample-transcript.json" with { type: "json" };

const SAMPLE_AUDIO = `${import.meta.env.BASE_URL}samples/multi-speaker-sample.wav`;

export function FileTab({ mode }: { mode: AppMode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [words, setWords] = useState<TranscriptWord[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [ownedUrl, setOwnedUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [vocabText, setVocabText] = useState(DEFAULT_VOCAB.join(", "));
  const [highlightVocab, setHighlightVocab] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    return () => {
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [ownedUrl]);

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => {
      setProgress((value) => (value >= 90 ? value : value + 8));
    }, 180);
    return () => clearInterval(timer);
  }, [busy]);

  function rememberUrl(next: string | null, owned: boolean) {
    if (ownedUrl && ownedUrl !== next) URL.revokeObjectURL(ownedUrl);
    setAudioUrl(next);
    setOwnedUrl(owned ? next : null);
  }

  function loadSample() {
    setError(null);
    setFile(null);
    setDemo(true);
    setWords(parseInteraction(sampleTranscript));
    rememberUrl(SAMPLE_AUDIO, false);
    setCurrentTime(0);
  }

  function takeFile(next: File) {
    if (mode === "mock") {
      loadSample();
      return;
    }
    setDemo(false);
    setFile(next);
    setWords([]);
    rememberUrl(URL.createObjectURL(next), true);
    setCurrentTime(0);
  }

  async function transcribe() {
    if (!file) return;
    setBusy(true);
    setProgress(12);
    setError(null);
    try {
      const transcript = await requestTranscription(file, parseVocabList(vocabText));
      setWords(transcript);
      setDemo(false);
      setProgress(100);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Transcription failed.");
    } finally {
      setBusy(false);
    }
  }

  function seek(word: TranscriptWord) {
    const audio = audioRef.current;
    if (!audio || word.start === null) return;
    audio.currentTime = word.start;
    setCurrentTime(word.start);
    void audio.play();
  }

  const vocabulary = parseVocabList(vocabText);
  const activeIndex = findActiveWordIndex(words, currentTime);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "mock" ? "Sample recording" : "Audio file"}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {demo ? <p className="text-muted-foreground">Demo data (simulated)</p> : null}
        <DropZone onFile={takeFile} filename={demo ? "multi-speaker-sample.wav" : file?.name ?? null} />
        <VocabInput id="file-vocab" value={vocabText} onChange={setVocabText} />
        <div className="flex flex-wrap items-center gap-3">
          {mode === "mock" ? (
            <Button type="button" onClick={loadSample}>
              Load sample
            </Button>
          ) : (
            <Button type="button" disabled={!file || busy} onClick={() => void transcribe()}>
              {busy ? "Transcribing" : "Transcribe"}
            </Button>
          )}
          <ExportButtons
            disabled={words.length === 0}
            onMarkdown={() =>
              downloadText(
                "transcript.md",
                toMarkdownFromWords(words, vocabulary),
                "text/markdown",
              )
            }
            onSrt={() => downloadText("transcript.srt", toSrtFromWords(words), "application/x-subrip")}
          />
          <label className="flex items-center gap-2">
            <Switch checked={highlightVocab} onCheckedChange={setHighlightVocab} />
            Highlight word list
          </label>
        </div>
        {busy ? <Progress value={progress} /> : null}
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Transcription failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <audio
          ref={audioRef}
          controls
          src={audioUrl ?? undefined}
          className="w-full"
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onSeeked={(event) => setCurrentTime(event.currentTarget.currentTime)}
        />
        <SpeakerLegend speakers={words.map((word) => word.speaker)} />
        <WordTranscript
          words={words}
          activeIndex={activeIndex}
          vocabulary={vocabulary}
          highlightVocab={highlightVocab}
          onSeek={seek}
        />
      </CardContent>
    </Card>
  );
}
