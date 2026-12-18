import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createBlankQuestion } from "@/rubric-defaults";
import type { QuestionType, RubricQuestion } from "@/shared/types";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "noul", label: "Yes / no" },
  { value: "choice", label: "Choice" },
  { value: "score", label: "Score" },
];

function isQuestionType(value: string): value is QuestionType {
  return value === "noul" || value === "choice" || value === "score";
}

function withType(question: RubricQuestion, type: QuestionType): RubricQuestion {
  if (type === "choice" && question.options.length < 2) {
    return {
      ...question,
      type,
      options: [
        { id: "bug", description: "A defect or broken behavior." },
        { id: "other", description: "Anything else." },
      ],
    };
  }
  if (type === "score" && question.levels.filter((level) => level.trim()).length < 2) {
    return {
      ...question,
      type,
      levels: ["Can wait", "Low", "Medium", "High", "Critical"],
    };
  }
  return { ...question, type };
}

export function RubricEditor({
  questions,
  onChange,
}: {
  questions: RubricQuestion[];
  onChange: (questions: RubricQuestion[]) => void;
}) {
  function update(localId: string, next: RubricQuestion) {
    onChange(questions.map((question) => (question.localId === localId ? next : question)));
  }

  return (
    <Card data-testid="rubric-editor">
      <CardHeader>
        <CardTitle>Rubric</CardTitle>
        <CardDescription>One Decisions call scores every question. Edit, add, or remove them, then run again.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {questions.map((question, index) => (
          <section key={question.localId} className="flex flex-col gap-2 border p-3" data-testid={`question-${question.localId}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Question {index + 1}</span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={questions.length === 1}
                onClick={() => onChange(questions.filter((entry) => entry.localId !== question.localId))}
              >
                <TrashIcon />
                Remove
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_9rem]">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${question.localId}-label`}>Label</Label>
                <Input
                  id={`${question.localId}-label`}
                  value={question.label}
                  onChange={(event) => update(question.localId, { ...question, label: event.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Type</Label>
                <Select
                  value={question.type}
                  onValueChange={(value) => {
                    if (isQuestionType(value)) update(question.localId, withType(question, value));
                  }}
                >
                  <SelectTrigger className="w-full" data-testid={`type-${question.localId}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${question.localId}-instructions`}>Instructions</Label>
              <Textarea
                id={`${question.localId}-instructions`}
                rows={2}
                value={question.instructions}
                onChange={(event) => update(question.localId, { ...question, instructions: event.target.value })}
              />
            </div>
            <QuestionFields question={question} onChange={(next) => update(question.localId, next)} />
          </section>
        ))}
        <Button
          type="button"
          variant="outline"
          data-testid="add-question"
          onClick={() => onChange([...questions, createBlankQuestion()])}
        >
          <PlusIcon />
          Add question
        </Button>
      </CardContent>
    </Card>
  );
}

function QuestionFields({
  question,
  onChange,
}: {
  question: RubricQuestion;
  onChange: (question: RubricQuestion) => void;
}) {
  if (question.type === "noul") {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${question.localId}-yes`}>Yes means</Label>
          <Input
            id={`${question.localId}-yes`}
            value={question.trueDescription}
            onChange={(event) => onChange({ ...question, trueDescription: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${question.localId}-no`}>No means</Label>
          <Input
            id={`${question.localId}-no`}
            value={question.falseDescription}
            onChange={(event) => onChange({ ...question, falseDescription: event.target.value })}
          />
        </div>
      </div>
    );
  }
  if (question.type === "choice") {
    return (
      <div className="flex flex-col gap-2">
        {question.options.map((option, index) => (
          <div key={`${question.localId}-option-${index}`} className="grid grid-cols-[8rem_1fr_auto] gap-2">
            <Input
              aria-label={`Option id ${index + 1}`}
              value={option.id}
              onChange={(event) => {
                const options = question.options.map((entry, optionIndex) =>
                  optionIndex === index ? { ...entry, id: event.target.value } : entry,
                );
                onChange({ ...question, options });
              }}
            />
            <Input
              aria-label={`Option description ${option.id}`}
              data-testid={`option-${question.localId}-${option.id}`}
              value={option.description}
              onChange={(event) => {
                const options = question.options.map((entry, optionIndex) =>
                  optionIndex === index ? { ...entry, description: event.target.value } : entry,
                );
                onChange({ ...question, options });
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={question.options.length <= 2}
              aria-label={`Remove option ${option.id}`}
              onClick={() => onChange({ ...question, options: question.options.filter((_, optionIndex) => optionIndex !== index) })}
            >
              <TrashIcon />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            onChange({
              ...question,
              options: [...question.options, { id: `option_${question.options.length + 1}`, description: "" }],
            })
          }
        >
          <PlusIcon />
          Add option
        </Button>
      </div>
    );
  }
  if (question.type === "score") {
    return (
      <div className="flex flex-col gap-2">
        {question.levels.map((level, index) => (
          <div key={`${question.localId}-level-${index}`} className="grid grid-cols-[2rem_1fr_auto] items-center gap-2">
            <span className="text-muted-foreground tabular-nums">{index + 1}</span>
            <Input
              aria-label={`Level ${index + 1}`}
              value={level}
              onChange={(event) => {
                const levels = question.levels.map((entry, levelIndex) => (levelIndex === index ? event.target.value : entry));
                onChange({ ...question, levels });
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={question.levels.length <= 2}
              aria-label={`Remove level ${index + 1}`}
              onClick={() => onChange({ ...question, levels: question.levels.filter((_, levelIndex) => levelIndex !== index) })}
            >
              <TrashIcon />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange({ ...question, levels: [...question.levels, ""] })}
        >
          <PlusIcon />
          Add level
        </Button>
      </div>
    );
  }
  const unexpected: never = question.type;
  return <p>Unsupported question type {String(unexpected)}.</p>;
}
