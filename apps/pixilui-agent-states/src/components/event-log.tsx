import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { IconStateWrap } from "@/components/icon-state"
import { STEP_ICONS } from "@/lib/icons"
import type { LogEntry } from "@/hooks/use-run-playback"

export function EventLog({
  entries,
  still,
}: {
  entries: LogEntry[]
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
              const Icon = STEP_ICONS[entry.step]
              return (
                <li key={entry.id} className="flex items-center gap-2">
                  <IconStateWrap state={entry.state}>
                    <Icon size={20} still={still} className="size-5" />
                  </IconStateWrap>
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
