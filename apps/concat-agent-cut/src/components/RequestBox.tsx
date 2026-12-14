import { Play } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export function RequestBox({
  request,
  busy,
  disabled,
  onRequest,
  onRun,
}: {
  request: string;
  busy: boolean;
  disabled: boolean;
  onRequest: (value: string) => void;
  onRun: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Request</CardTitle>
        <CardDescription>
          Captions come from the transcript sidecar. Concat&apos;s MCP server has no transcription tool, so this app does not pretend the editor heard the clip.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Textarea
          value={request}
          disabled={busy}
          rows={4}
          onChange={(event) => onRequest(event.target.value)}
        />
        <Button type="button" disabled={disabled || busy} onClick={onRun}>
          <Play size={14} weight="fill" />
          {busy ? "Running" : "Run"}
        </Button>
      </CardContent>
    </Card>
  );
}
