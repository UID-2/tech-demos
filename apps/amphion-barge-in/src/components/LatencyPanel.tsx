import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { stopLatencyMs, yieldLatencyMs, type BargeInRecord } from "../metrics/barge-in.ts"
import { formatLatency, formatOffset } from "../metrics/format.ts"

interface LatencyPanelProps {
  barges: BargeInRecord[]
  callStart: number | null
  simulated: boolean
}

export function LatencyPanel({ barges, callStart, simulated }: LatencyPanelProps) {
  const latest = barges.length > 0 ? barges[barges.length - 1] : undefined
  const stop = latest ? stopLatencyMs(latest) : null
  const yieldMs = latest ? yieldLatencyMs(latest) : null
  const origin = callStart ?? 0

  return (
    <Card size="sm" data-testid="latency-panel">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Last barge-in
          {simulated ? <Badge variant="secondary">simulated</Badge> : null}
        </CardTitle>
        <CardDescription>
          {simulated
            ? "Yield is when the yield event arrived. Stop is when playback went silent. These mock values are simulated."
            : "Yield is when the yield event arrived. Stop is when playback went silent. Live numbers include the network round-trip and the server's 80 ms frames."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <p className="text-3xl font-medium tabular-nums" data-testid="stop-latency">
            {formatLatency(stop)}
          </p>
          <p className="text-muted-foreground text-xs" data-testid="yield-latency">
            Yield {formatLatency(yieldMs)}
            {simulated ? " · simulated" : ""}
          </p>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-medium">#</th>
              <th className="py-1 pr-2 font-medium">Time</th>
              <th className="py-1 pr-2 font-medium">Yield</th>
              <th className="py-1 font-medium">Stop</th>
            </tr>
          </thead>
          <tbody>
            {barges.length === 0 ? (
              <tr>
                <td className="text-muted-foreground py-2" colSpan={4}>
                  No barge-in yet.
                </td>
              </tr>
            ) : (
              barges.map((barge) => (
                <tr key={barge.id} className="border-border border-t" data-testid={`barge-row-${barge.id}`}>
                  <td className="py-1.5 pr-2 tabular-nums">{barge.id}</td>
                  <td className="py-1.5 pr-2 tabular-nums">{formatOffset(barge.tUserOnset - origin)}</td>
                  <td className="py-1.5 pr-2 tabular-nums">{formatLatency(yieldLatencyMs(barge))}</td>
                  <td className="py-1.5 tabular-nums">{formatLatency(stopLatencyMs(barge))}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
