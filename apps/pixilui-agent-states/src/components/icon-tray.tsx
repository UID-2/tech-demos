import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { IconStateWrap } from "@/components/icon-state"
import { ICON_CATALOG, installCommand } from "@/lib/icons"
import { STATE_LABELS, type IconState } from "@/lib/run-machine"

const STATES: IconState[] = ["waiting", "working", "failed", "done"]

export function IconTray({ still }: { still: boolean }) {
  const [trayState, setTrayState] = useState<IconState | "all">("all")
  const [copied, setCopied] = useState<string | null>(null)

  async function copyCommand(slug: string) {
    const command = installCommand(slug)
    try {
      await navigator.clipboard.writeText(command)
    } catch {
      const area = document.createElement("textarea")
      area.value = command
      document.body.append(area)
      area.select()
      document.execCommand("copy")
      area.remove()
    }
    setCopied(slug)
    window.setTimeout(() => {
      setCopied((current) => (current === slug ? null : current))
    }, 1600)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Icon preview tray</CardTitle>
        <CardDescription>
          All 14 installed PixilUI icons in waiting, working, failed, and done. Hover a cell
          to play the hover move. Copy uses the documented shadcn install command.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={trayState}
          onValueChange={(value) => {
            if (value === "all" || value === "waiting" || value === "working" || value === "failed" || value === "done") {
              setTrayState(value)
            }
          }}
          aria-label="Tray state"
          className="flex-wrap"
        >
          <ToggleGroupItem value="all">All states</ToggleGroupItem>
          {STATES.map((state) => (
            <ToggleGroupItem key={state} value={state}>
              {STATE_LABELS[state]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex flex-col gap-3">
          {ICON_CATALOG.map(({ slug, name, Icon }) => {
            const visibleStates = trayState === "all" ? STATES : [trayState]
            return (
              <div
                key={slug}
                className="grid gap-3 border border-border p-3 md:grid-cols-[minmax(0,11rem)_1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="font-heading text-sm">{name}</p>
                  <p className="truncate text-muted-foreground">{slug}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {visibleStates.map((state) => (
                    <div key={state} className="flex flex-col items-center gap-1">
                      <IconStateWrap state={state} className="size-12 border border-border">
                        <Icon size={28} still={still} className="size-7" />
                      </IconStateWrap>
                      <span className="text-[10px] text-muted-foreground">
                        {STATE_LABELS[state]}
                      </span>
                    </div>
                  ))}
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      className="inline-flex size-12 items-center justify-center border border-border bg-background hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring"
                      aria-label={`Hover me: ${name}`}
                    >
                      <Icon size={28} still={still} className="size-7" />
                    </button>
                    <span className="text-[10px] text-muted-foreground">Hover me</span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void copyCommand(slug)
                  }}
                >
                  {copied === slug ? "Copied" : "Copy"}
                </Button>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
