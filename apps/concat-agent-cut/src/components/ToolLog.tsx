import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";

export type LogRow = {
  index: number;
  tool: string;
  label: string;
  args?: unknown;
  status: "running" | "ok" | "error";
  durationMs?: number;
  summary?: string;
  result?: unknown;
};

function jsonBlock(value: unknown) {
  return (
    <pre className="max-h-48 overflow-auto bg-muted p-2 text-[11px] leading-snug whitespace-pre-wrap">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function ToolLog({ rows, notes }: { rows: LogRow[]; notes: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tool calls</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {notes.map((note) => (
          <p key={note} className="text-muted-foreground">
            {note}
          </p>
        ))}
        <ScrollArea className="h-96 pr-3">
          <ol className="flex flex-col gap-3">
            {rows.length === 0 ? <li className="text-muted-foreground">The log fills in as each tool runs.</li> : null}
            {rows.map((row) => (
              <li key={row.index} className="border border-border p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{row.label}</span>
                  <code>{row.tool}</code>
                  <Badge variant={row.status === "error" ? "destructive" : row.status === "ok" ? "secondary" : "outline"}>
                    {row.status}
                  </Badge>
                  {row.durationMs !== undefined ? <span className="text-muted-foreground">{row.durationMs} ms</span> : null}
                </div>
                {row.summary ? <p className="mt-1 text-muted-foreground">{row.summary}</p> : null}
                <div className="mt-2 flex flex-col gap-2">
                  <Collapsible>
                    <CollapsibleTrigger className="text-muted-foreground">Arguments</CollapsibleTrigger>
                    <CollapsibleContent>{jsonBlock(row.args ?? {})}</CollapsibleContent>
                  </Collapsible>
                  {row.result !== undefined ? (
                    <Collapsible>
                      <CollapsibleTrigger className="text-muted-foreground">Result</CollapsibleTrigger>
                      <CollapsibleContent>{jsonBlock(row.result)}</CollapsibleContent>
                    </Collapsible>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
