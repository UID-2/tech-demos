import { Button } from "@/components/ui/button"
import { cn } from "cn"
import type { CallPhase, SpeakingFlags } from "../session/use-call-session.ts"

interface CallControlsProps {
  phase: CallPhase
  statusText: string
  speaking: SpeakingFlags
  onStart: () => void
  onEnd: () => void
}

function Dot({ lit, label }: { lit: boolean; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={cn(
          "size-2.5 border border-foreground",
          lit ? "bg-foreground" : "bg-transparent",
        )}
        aria-hidden
      />
      {label}
    </span>
  )
}

export function CallControls({ phase, statusText, speaking, onStart, onEnd }: CallControlsProps) {
  const inCall = phase === "live" || phase === "connecting"
  const overlap = speaking.user && speaking.agent
  const presence = overlap ? "Overlap" : speaking.user ? "You" : speaking.agent ? "Agent" : "Silence"

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="button" data-testid="start-call" disabled={inCall} onClick={onStart}>
        Start call
      </Button>
      <Button type="button" variant="outline" data-testid="end-call" disabled={!inCall} onClick={onEnd}>
        End call
      </Button>
      <p className="text-sm" data-testid="call-status">
        {statusText}
      </p>
      <div className="ml-auto flex items-center gap-4 text-xs" aria-live="polite">
        <Dot lit={speaking.user} label="You" />
        <Dot lit={speaking.agent} label="Agent" />
        <span className="text-muted-foreground" data-testid="presence">
          {presence}
        </span>
      </div>
    </div>
  )
}
