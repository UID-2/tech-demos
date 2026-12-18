import { useEffect, useState } from "react";
import { fetchServerConfig, runTriage } from "@/api";
import { Intake } from "@/components/Intake";
import { RubricEditor } from "@/components/RubricEditor";
import { VerdictBoard, type VerdictQuestion } from "@/components/VerdictBoard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { createDefaultRubric } from "@/rubric-defaults";
import { parseDecisionsResponse } from "@/shared/parse";
import { assignKeys, prepareDecision } from "@/shared/rubric";
import type { AppMode, DecisionsResponse, RubricQuestion, ServerConfig, TriageItem } from "@/shared/types";

type RunSnapshot = {
  mode: AppMode;
  latencyMs: number;
  response: DecisionsResponse;
  questions: VerdictQuestion[];
};

export default function App() {
  const [config, setConfig] = useState<ServerConfig>({
    hasKey: false,
    mockForced: false,
    defaultMode: "mock",
  });
  const [mode, setMode] = useState<AppMode>("mock");
  const [item, setItem] = useState<TriageItem | null>(null);
  const [questions, setQuestions] = useState<RubricQuestion[]>(() => createDefaultRubric());
  const [run, setRun] = useState<RunSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchServerConfig().then((next) => {
      if (cancelled) return;
      setConfig(next);
      setMode(next.defaultMode);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const liveSelectable = config.hasKey && !config.mockForced;
  const badge = mode === "live" ? "Live · gemini-decision-2" : "Mock · simulated";

  async function runRubric() {
    if (!item) {
      setError("Choose a sample, drop a file, or use a text snippet first.");
      return;
    }
    const decideItem = {
      name: item.name,
      mimeType: item.mimeType,
      ...(item.text !== undefined ? { text: item.text } : {}),
      ...(item.base64 !== undefined ? { base64: item.base64 } : {}),
      ...(item.sampleId !== undefined ? { sampleId: item.sampleId } : {}),
    };
    const prepared = prepareDecision(decideItem, questions);
    if (!prepared.ok) {
      setError(prepared.errors.join(" "));
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const result = await runTriage({ mode, item: decideItem, questions });
      const parsed = parseDecisionsResponse(result.response);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      if (result.mode !== mode) {
        setError(`The server answered in ${result.mode} mode while ${mode} was selected.`);
        return;
      }
      const keys = assignKeys(questions);
      setRun({
        mode: result.mode,
        latencyMs: result.latencyMs,
        response: parsed.response,
        questions: questions.map((question, index) => ({ key: keys[index] ?? `question_${index + 1}`, question })),
      });
    } catch (caught) {
      setRun(null);
      setError(caught instanceof Error ? caught.message : "The triage request failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-medium tracking-tight">Gemini Decisions Triage</h1>
            <Badge data-testid="mode-badge" variant={mode === "mock" ? "secondary" : "default"}>
              {badge}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {liveSelectable ? (
              <div className="flex border">
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "mock" ? "default" : "ghost"}
                  data-testid="live-toggle-mock"
                  onClick={() => setMode("mock")}
                >
                  Mock
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={mode === "live" ? "default" : "ghost"}
                  data-testid="live-toggle-live"
                  onClick={() => setMode("live")}
                >
                  Live
                </Button>
              </div>
            ) : null}
            <Button type="button" data-testid="run-button" disabled={running || !item} onClick={() => void runRubric()}>
              {running ? "Running…" : "Run triage"}
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground max-w-3xl">
          Drop a screenshot, PDF, audio clip, or note. One Gemini Decision 2 call scores the whole rubric and returns calibrated probabilities, with no output tokens.
        </p>
        {!config.hasKey ? (
          <p className="text-muted-foreground">Set GEMINI_API_KEY in .env to enable Live mode.</p>
        ) : null}
        {config.mockForced ? (
          <p className="text-muted-foreground">MODE=mock is set, so every result stays simulated.</p>
        ) : null}
      </header>
      <Separator />
      {error ? (
        <Alert variant="destructive" data-testid="error-alert">
          <AlertTitle>Triage failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Intake
          item={item}
          onItem={(next) => {
            if (item?.previewUrl?.startsWith("blob:") && item.previewUrl !== next.previewUrl) {
              URL.revokeObjectURL(item.previewUrl);
            }
            setItem(next);
            setError(null);
          }}
          onError={setError}
        />
        <RubricEditor questions={questions} onChange={setQuestions} />
      </div>
      {run ? (
        <VerdictBoard mode={run.mode} latencyMs={run.latencyMs} response={run.response} questions={run.questions} />
      ) : (
        <p className="text-muted-foreground">Run the rubric to see verdict cards and probability bars.</p>
      )}
    </main>
  );
}
