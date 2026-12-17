import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProbabilityBar, YesNoBar } from "@/components/ProbabilityBar";
import { formatUrgency, lowestConfidence, noulVerdict, topScoreLevel } from "@/shared/parse";
import type { AppMode, ChoiceAnswer, DecisionAnswer, DecisionsResponse, NoulAnswer, RubricQuestion, ScoreAnswer } from "@/shared/types";
import { LOW_CONFIDENCE } from "@/shared/types";

export type VerdictQuestion = {
  key: string;
  question: RubricQuestion;
};

function answerOf<T extends DecisionAnswer["type"]>(
  answer: DecisionAnswer | undefined,
  type: T,
): Extract<DecisionAnswer, { type: T }> | null {
  if (!answer || answer.type !== type) return null;
  return answer as Extract<DecisionAnswer, { type: T }>;
}

export function VerdictBoard({
  mode,
  latencyMs,
  response,
  questions,
}: {
  mode: AppMode;
  latencyMs: number;
  response: DecisionsResponse;
  questions: VerdictQuestion[];
}) {
  const needsAction = answerOf(response.answers.needs_action, "noul");
  const containsPii = answerOf(response.answers.contains_pii, "noul");
  const route = answerOf(response.answers.route, "choice");
  const urgency = answerOf(response.answers.urgency, "score");
  const low = lowestConfidence(response);

  return (
    <section className="flex flex-col gap-3" data-testid="verdict-summary">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-medium">Verdict</h2>
        {mode === "mock" ? <Badge variant="secondary">Simulated</Badge> : <Badge>Live</Badge>}
        {low < LOW_CONFIDENCE ? <Badge variant="outline">Review</Badge> : null}
        <span className="text-muted-foreground">
          {latencyMs < 1 ? "<1 ms" : `${latencyMs} ms`} · {response.usage.total_input_tokens} input tokens ·{" "}
          {response.usage.total_output_tokens} output tokens
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStat label="Needs action?" value={needsAction ? noulVerdict(needsAction.noul) : "—"} />
        <SummaryStat label="Contains personal info?" value={containsPii ? noulVerdict(containsPii.noul) : "—"} />
        <SummaryStat label="Route" value={route ? route.choice : "—"} />
        <SummaryStat
          label="Urgency"
          value={urgency ? `${formatUrgency(urgency.score)} · ${topScoreLevel(urgency).label}` : "—"}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {questions.map((entry) => (
          <VerdictCard key={entry.key} entry={entry} answer={response.answers[entry.key]} />
        ))}
      </div>
    </section>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border px-3 py-2">
      <div className="text-muted-foreground">{label}</div>
      <div className="font-medium leading-snug">{value}</div>
    </div>
  );
}

function VerdictCard({ entry, answer }: { entry: VerdictQuestion; answer: DecisionAnswer | undefined }) {
  const confidence = answer?.confidence;
  return (
    <Card size="sm" data-testid="verdict-card" data-question-key={entry.key}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="truncate">{entry.question.label || entry.key}</span>
          <span className="flex items-center gap-1">
            {confidence !== undefined && confidence < LOW_CONFIDENCE ? <Badge variant="outline">Review</Badge> : null}
            <Badge variant="secondary">{entry.question.type === "noul" ? "Yes / no" : entry.question.type === "choice" ? "Choice" : "Score"}</Badge>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {answer ? <AnswerBody answer={answer} /> : <p className="text-muted-foreground">No answer returned for this question.</p>}
        {confidence !== undefined ? (
          <p className="text-muted-foreground mt-2">Confidence {(confidence * 100).toFixed(1)}%</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function AnswerBody({ answer }: { answer: DecisionAnswer }) {
  if (answer.type === "noul") return <NoulBody answer={answer} />;
  if (answer.type === "choice") return <ChoiceBody answer={answer} />;
  if (answer.type === "score") return <ScoreBody answer={answer} />;
  const unexpected: never = answer;
  return <p>Unsupported answer {String(unexpected)}.</p>;
}

function NoulBody({ answer }: { answer: NoulAnswer }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-lg font-medium">{noulVerdict(answer.noul)}</p>
      <YesNoBar yes={answer.noul} />
    </div>
  );
}

function ChoiceBody({ answer }: { answer: ChoiceAnswer }) {
  const bars = Object.entries(answer.probabilities).sort((left, right) => {
    if (right[1] !== left[1]) return right[1] - left[1];
    return left[0] < right[0] ? -1 : left[0] > right[0] ? 1 : 0;
  });
  return (
    <div className="flex flex-col gap-2">
      <p className="text-lg font-medium">{answer.choice}</p>
      {bars.map(([option, probability]) => (
        <ProbabilityBar key={option} label={option} value={probability} highlight={option === answer.choice} />
      ))}
    </div>
  );
}

function ScoreBody({ answer }: { answer: ScoreAnswer }) {
  const top = topScoreLevel(answer);
  const indexes = Object.keys(answer.probabilities)
    .map((key) => Number(key))
    .filter((index) => Number.isInteger(index))
    .sort((left, right) => left - right);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-lg font-medium">{formatUrgency(answer.score)}</p>
      <p className="text-muted-foreground">{top.label}</p>
      {indexes.map((index) => (
        <ProbabilityBar
          key={index}
          label={`${index + 1}. ${answer.legend[String(index)] ?? ""}`}
          value={answer.probabilities[String(index)] ?? 0}
          highlight={index === top.index}
        />
      ))}
    </div>
  );
}
