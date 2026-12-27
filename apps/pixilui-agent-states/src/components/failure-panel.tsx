import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  STEP_IDS,
  STEP_LABELS,
  type FailureMode,
  type Scenario,
  type StepId,
} from "@/lib/run-machine"

export function FailurePanel({
  scenario,
  onChange,
}: {
  scenario: Scenario
  onChange: (scenario: Scenario) => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Failure injection</CardTitle>
        <CardDescription>
          Choose which simulated step fails, and whether the run retries or stops. Changing
          either control resets the run.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span>Fail at step</span>
          <Select
            value={scenario.failStep ?? "none"}
            onValueChange={(value) => {
              const failStep = value === "none" ? null : (value as StepId)
              onChange({ ...scenario, failStep })
            }}
          >
            <SelectTrigger className="w-full" aria-label="Fail at step">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {STEP_IDS.map((step) => (
                <SelectItem key={step} value={step}>
                  {STEP_LABELS[step]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <div className="flex flex-col gap-1">
          <span>On failure</span>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={scenario.failureMode}
            onValueChange={(value) => {
              if (value === "retry" || value === "terminal") {
                onChange({ ...scenario, failureMode: value as FailureMode })
              }
            }}
            aria-label="On failure"
          >
            <ToggleGroupItem value="retry">Auto-retry</ToggleGroupItem>
            <ToggleGroupItem value="terminal">Terminal failure</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </CardContent>
    </Card>
  )
}
