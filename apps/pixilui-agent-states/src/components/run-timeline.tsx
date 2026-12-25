import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { IconStateWrap } from "@/components/icon-state"
import { STEP_ICONS } from "@/lib/icons"
import {
  STATE_LABELS,
  STEP_IDS,
  STEP_LABELS,
  type IconState,
  type Snapshot,
  type StepId,
  type StepOverride,
} from "@/lib/run-machine"
import { cn } from "@/lib/utils"

const OVERRIDE_VALUES: StepOverride[] = ["auto", "waiting", "working", "failed", "done"]

function overrideLabel(value: StepOverride): string {
  switch (value) {
    case "auto":
      return "Auto"
    case "waiting":
      return "Waiting"
    case "working":
      return "Working"
    case "failed":
      return "Failed"
    case "done":
      return "Done"
    default: {
      const exhaustive: never = value
      return exhaustive
    }
  }
}

export function RunTimeline({
  snapshot,
  displayed,
  overrides,
  still,
  activeStep,
  onJump,
  onOverride,
}: {
  snapshot: Snapshot
  displayed: Record<StepId, IconState>
  overrides: Partial<Record<StepId, StepOverride>>
  still: boolean
  activeStep: StepId | null
  onJump: (step: StepId) => void
  onOverride: (step: StepId, value: StepOverride) => void
}) {
  return (
    <ol className="flex flex-col gap-3">
      {STEP_IDS.map((step, index) => {
        const Icon = STEP_ICONS[step]
        const view = snapshot.steps[step]
        const state = displayed[step]
        const override = overrides[step] ?? "auto"
        const active = activeStep === step
        return (
          <li key={step}>
            <div
              className={cn(
                "flex flex-col gap-3 border border-border bg-card p-3 sm:flex-row sm:items-center",
                active && "ring-1 ring-foreground/40",
              )}
            >
              <button
                type="button"
                onClick={() => onJump(step)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <IconStateWrap state={state} className="mt-0.5 shrink-0">
                  <Icon size={40} still={still} className="size-10" />
                </IconStateWrap>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm">
                      {index + 1}. {STEP_LABELS[step]}
                    </span>
                    <Badge variant={state === "failed" ? "destructive" : "outline"}>
                      {STATE_LABELS[state]}
                    </Badge>
                    {view.attempt > 1 ? (
                      <Badge variant="secondary">Attempt {view.attempt}</Badge>
                    ) : null}
                    {override !== "auto" ? (
                      <Badge variant="secondary">Override</Badge>
                    ) : null}
                  </span>
                  <span className="mt-1 block text-muted-foreground">{view.log}</span>
                </span>
              </button>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={0}
                value={override}
                onValueChange={(value) => {
                  if (!value) {
                    return
                  }
                  onOverride(step, value as StepOverride)
                }}
                aria-label={`${STEP_LABELS[step]} override`}
                className="flex-wrap"
              >
                {OVERRIDE_VALUES.map((value) => (
                  <ToggleGroupItem key={value} value={value} aria-label={overrideLabel(value)}>
                    {overrideLabel(value)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
