import { Button } from "@/components/tahoeui/ui/button"
import { Field, FieldLabel } from "@/components/tahoeui/ui/field"
import { Input } from "@/components/tahoeui/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/tahoeui/ui/select"
import { Slider } from "@/components/tahoeui/ui/slider"
import { Switch } from "@/components/tahoeui/ui/switch"
import { Tabs, TabsItem } from "@/components/tahoeui/ui/tabs"
import { SignupChart } from "@/components/signup-chart"
import type { DeskState } from "@/lib/desk-state"

interface SettingsFormProps {
  state: DeskState
  onName: (name: string) => void
  onVisibility: (visibility: DeskState["visibility"]) => void
  onDigest: () => void
  onWeeks: (weeks: DeskState["weeks"]) => void
  onBudget: (budget: number) => void
  onSave: () => void
}

export function SettingsForm({
  state,
  onName,
  onVisibility,
  onDigest,
  onWeeks,
  onBudget,
  onSave,
}: SettingsFormProps) {
  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-title text-foreground">Project settings</h2>
        <p className="mt-1 text-body text-muted-foreground">
          You and the co-pilot share these Tahoe controls.
        </p>
      </div>

      <Field>
        <FieldLabel htmlFor="project-name">Project name</FieldLabel>
        <Input
          id="project-name"
          value={state.name}
          onChange={(event) => onName(event.target.value)}
        />
      </Field>

      <Field>
        <FieldLabel>Visibility</FieldLabel>
        <Select
          value={state.visibility}
          onValueChange={(value) => {
            if (value === "team" || value === "private") onVisibility(value)
          }}
        >
          <SelectTrigger aria-label="Visibility" placeholder="Visibility" />
          <SelectContent>
            <SelectItem index={0} value="team">
              Team
            </SelectItem>
            <SelectItem index={1} value="private">
              Private
            </SelectItem>
          </SelectContent>
        </Select>
      </Field>

      <Switch
        label="Weekly digest"
        checked={state.digest}
        onToggle={onDigest}
      />

      <div className="flex flex-col gap-3">
        <p className="text-body text-muted-foreground">Period</p>
        <Tabs
          aria-label="Period"
          selectedIndex={state.weeks === 4 ? 0 : 1}
          onSelect={(index) => onWeeks(index === 0 ? 4 : 12)}
        >
          <TabsItem index={0} label="4 weeks" />
          <TabsItem index={1} label="12 weeks" />
        </Tabs>
        <SignupChart weeks={state.weeks} />
      </div>

      <Slider
        label="Budget"
        min={0}
        max={100}
        step={1}
        value={state.budget}
        formatValue={(value) => `${value}`}
        onChange={(value) => onBudget(Array.isArray(value) ? value[0] : value)}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          data-agent-confirm="Saving applies the co-pilot's changes to everyone on the project."
          onClick={onSave}
        >
          Save changes
        </Button>
        {state.saved ? (
          <span className="text-body text-muted-foreground">Saved</span>
        ) : (
          <span className="text-body text-muted-foreground">Unsaved changes</span>
        )}
      </div>
    </section>
  )
}
