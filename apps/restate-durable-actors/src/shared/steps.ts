export const STEP_COUNT = 5;

export const STEP_NAMES = ["ingest", "validate", "transform", "persist", "publish"] as const;

export type StepName = (typeof STEP_NAMES)[number];

export function actorKey(index: number): string {
  return `a${String(index + 1).padStart(2, "0")}`;
}

export function jobId(index: number): string {
  return `job-${index + 1}`;
}
