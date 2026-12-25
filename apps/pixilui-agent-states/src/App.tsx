import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { EventLog } from "@/components/event-log"
import { FailurePanel } from "@/components/failure-panel"
import { IconStateWrap } from "@/components/icon-state"
import { IconTray } from "@/components/icon-tray"
import { RunControls } from "@/components/run-controls"
import { RunTimeline } from "@/components/run-timeline"
import { IconAgent } from "@/components/pixilui/icons/agent"
import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion"
import { useRunPlayback } from "@/hooks/use-run-playback"
import { STATE_LABELS, STEP_IDS, STEP_LABELS, type StepId } from "@/lib/run-machine"

export default function App() {
  const run = useRunPlayback()
  const osReducedMotion = usePrefersReducedMotion()
  const [stillPreview, setStillPreview] = useState(false)
  const activeStep = run.started ? (run.snapshot.currentPhase?.step ?? null) : null

  return (
    <div className="min-h-svh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
        <header className="flex flex-col gap-4 border border-border bg-card p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
              <IconStateWrap state={run.headerState} className="shrink-0">
                <IconAgent size={48} still={stillPreview} className="size-12" />
              </IconStateWrap>
              <div className="min-w-0">
                <h1 className="font-heading text-xl">Agent Run Inspector</h1>
                <p className="mt-1 text-muted-foreground">
                  PixilUI Icons driven by <code>data-state</code> on a wrapper around each
                  icon. Overall run: {STATE_LABELS[run.headerState]}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge>Simulated agent run</Badge>
                  <Badge variant="outline">Real PixilUI Icons · MIT</Badge>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="reduced-motion-preview"
                  checked={stillPreview}
                  onCheckedChange={setStillPreview}
                />
                <label htmlFor="reduced-motion-preview">Reduced-motion preview</label>
              </div>
              <p className="text-muted-foreground">
                OS reduced motion: {osReducedMotion ? "reduce" : "no-preference"}
              </p>
            </div>
          </div>
        </header>

        <RunControls
          playing={run.playing}
          speed={run.speed}
          phaseIndex={run.started ? run.snapshot.phaseIndex : -1}
          phaseCount={run.timeline.length}
          onTogglePlay={run.togglePlay}
          onBack={run.goBack}
          onForward={run.goForward}
          onReset={() => run.resetRun()}
          onSpeed={run.setSpeed}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span>Jump to step</span>
          <Select
            value={activeStep ?? "idle"}
            onValueChange={(value) => {
              if (value === "idle") {
                return
              }
              run.jump(value as StepId)
            }}
          >
            <SelectTrigger className="w-full sm:w-56" aria-label="Jump to step">
              <SelectValue placeholder="Choose a step" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="idle">Choose a step</SelectItem>
              {STEP_IDS.map((step) => (
                <SelectItem key={step} value={step}>
                  {STEP_LABELS[step]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
          <RunTimeline
            snapshot={run.snapshot}
            displayed={run.displayed}
            overrides={run.overrides}
            still={stillPreview}
            activeStep={activeStep}
            onJump={run.jump}
            onOverride={run.setOverride}
          />
          <div className="flex flex-col gap-4">
            <FailurePanel scenario={run.scenario} onChange={run.changeScenario} />
            <EventLog entries={run.log} still={stillPreview} />
          </div>
        </div>

        <IconTray still={stillPreview} />

        <footer className="border-t border-border pt-4 text-muted-foreground">
          Animated icons by PixilUI, MIT. Agent run is simulated; icons are the real
          registry components.
        </footer>
      </div>
    </div>
  )
}
