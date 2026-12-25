export type AppMode = "mock" | "live";

export type QuestionType = "noul" | "choice" | "score";

export type RubricOption = {
  id: string;
  description: string;
};

export type RubricQuestion = {
  localId: string;
  label: string;
  type: QuestionType;
  instructions: string;
  trueDescription: string;
  falseDescription: string;
  options: RubricOption[];
  levels: string[];
};

export type DecideItem = {
  name: string;
  mimeType: string;
  text?: string;
  base64?: string;
  sampleId?: string;
};

export type TriageItem = DecideItem & {
  previewUrl?: string;
};

export type NoulQuestionBody = {
  type: "noul";
  instructions: string;
  criteria?: {
    true_description?: string;
    false_description?: string;
  };
};

export type ChoiceQuestionBody = {
  type: "choice";
  instructions: string;
  criteria: Record<string, string>;
};

export type ScoreQuestionBody = {
  type: "score";
  instructions: string;
  criteria: string[];
};

export type ApiQuestion = NoulQuestionBody | ChoiceQuestionBody | ScoreQuestionBody;

export type TextBlock = { type: "text"; text: string };
export type ImageBlock = { type: "image"; data: string; mime_type: string };
export type DocumentBlock = { type: "document"; data: string; mime_type: string };
export type AudioBlock = { type: "audio"; data: string; mime_type: string };
export type DecisionBlock = TextBlock | ImageBlock | DocumentBlock | AudioBlock;

export type NoulAnswer = {
  type: "noul";
  noul: number;
  confidence: number;
};

export type ChoiceAnswer = {
  type: "choice";
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
};

export type ScoreAnswer = {
  type: "score";
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
};

export type DecisionAnswer = NoulAnswer | ChoiceAnswer | ScoreAnswer;

export type ModalityTokens = {
  modality: string;
  tokens: number;
};

export type DecisionUsage = {
  total_input_tokens: number;
  input_tokens_by_modality: ModalityTokens[];
  total_output_tokens: number;
  total_tokens: number;
};

export type DecisionsResponse = {
  answers: Record<string, DecisionAnswer>;
  usage: DecisionUsage;
};

export type ServerConfig = {
  hasKey: boolean;
  mockForced: boolean;
  defaultMode: AppMode;
};

export type DecideSuccess = {
  response: DecisionsResponse;
  mode: AppMode;
  latencyMs: number;
};

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const LOW_CONFIDENCE = 0.6;
