import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "cn"
import type { CaptionLine } from "../session/use-call-session.ts"

export function Captions({ lines }: { lines: CaptionLine[] }) {
  const visible = lines.slice(-3)
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Agent</CardTitle>
      </CardHeader>
      <CardContent className="min-h-16" data-testid="captions">
        {visible.length === 0 ? (
          <p className="text-muted-foreground">The agent's words will show up here.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {visible.map((line) => (
              <p
                key={line.id}
                className={cn(
                  "text-sm leading-relaxed",
                  line.yielded && "text-muted-foreground line-through",
                )}
              >
                {line.text || "…"}
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
