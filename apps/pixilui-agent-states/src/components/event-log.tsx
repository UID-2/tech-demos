import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { IconStateWrap } from "@/components/icon-state"
import { STEP_ICONS } from "@/lib/icons"
import { STEP_IDS, STEP_LABELS, type Snapshot } from "@/lib/run-machine"
import type { LogEntry } from "@/hooks/use-run-playback"

function stepFromLog(text: string) {
  return STEP_IDS.find((step) => text.startsWith(STEP_LABELS[step]))
}

export function EventLog({
  entries,
  snapshot,
  still,
}: {
  entries: LogEntry[]
  snapshot: Snapshot
  still: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Event log</CardTitle>
        <CardDescription>Last simulated transitions, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-muted-foreground">Press Play or Step forward to start the run.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {entries.map((entry) => {
              const step = stepFromLog(entry.text)
              const Icon = step ? STEP_ICONS[step] : null
              const state = step ? snapshot.steps[step].state : "waiting"
              return (
                <li key={entry.id} className="flex items-center gap-2">
                  {Icon ? (
                    <IconStateWrap state={state}>
                      <Icon size={20} still={still} className="size-5" />
                    </IconStateWrap>
                  ) : null}
                  <span>{entry.text}</span>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
