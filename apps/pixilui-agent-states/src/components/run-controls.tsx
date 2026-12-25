import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Speed } from "@/lib/run-machine"

export function RunControls({
  playing,
  speed,
  phaseIndex,
  phaseCount,
  onTogglePlay,
  onBack,
  onForward,
  onReset,
  onSpeed,
}: {
  playing: boolean
  speed: Speed
  phaseIndex: number
  phaseCount: number
  onTogglePlay: () => void
  onBack: () => void
  onForward: () => void
  onReset: () => void
  onSpeed: (speed: Speed) => void
}) {
  const phaseLabel =
    phaseIndex < 0 ? `Phase 0 of ${phaseCount}` : `Phase ${phaseIndex + 1} of ${phaseCount}`

  return (
    <div className="flex flex-col gap-3 border border-border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onTogglePlay}>
          {playing ? "Pause" : "Play"}
        </Button>
        <Button type="button" variant="outline" onClick={onBack}>
          Step back
        </Button>
        <Button type="button" variant="outline" onClick={onForward}>
          Step forward
        </Button>
        <Button type="button" variant="outline" onClick={onReset}>
          Reset
        </Button>
      </div>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        value={String(speed)}
        onValueChange={(value) => {
          if (value === "0.5" || value === "1" || value === "2") {
            onSpeed(Number(value) as Speed)
          }
        }}
        aria-label="Playback speed"
      >
        <ToggleGroupItem value="0.5">0.5×</ToggleGroupItem>
        <ToggleGroupItem value="1">1×</ToggleGroupItem>
        <ToggleGroupItem value="2">2×</ToggleGroupItem>
      </ToggleGroup>
      <p className="text-muted-foreground sm:ml-auto">{phaseLabel}</p>
    </div>
  )
}
