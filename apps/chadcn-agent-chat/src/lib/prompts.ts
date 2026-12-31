export const SUGGESTED_PROMPTS = [
  "Plan it as steps first, then write hello.cpp that prints a multiplication table, and run it.",
  "Make a single-file HTML page called clock.html with an animated analogue clock.",
  "What is in this folder? Answer with a table.",
] as const;

export type SuggestedPrompt = (typeof SUGGESTED_PROMPTS)[number];
