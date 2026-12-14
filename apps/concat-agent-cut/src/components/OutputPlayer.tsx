import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

function seconds(value: number): string {
  return `${value.toFixed(2)}s`;
}

export function OutputPlayer({
  url,
  originalDuration,
  outputDuration,
  codec,
  progress,
}: {
  url: string | null;
  originalDuration: number | null;
  outputDuration: number | null;
  codec: string | null;
  progress: { value: number; message: string } | null;
}) {
  const shorter =
    originalDuration !== null && outputDuration !== null && outputDuration < originalDuration - 0.05;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Export</CardTitle>
        <CardDescription>
          {originalDuration !== null && outputDuration !== null
            ? `${seconds(originalDuration)} in, ${seconds(outputDuration)} out${codec ? ` · ${codec}` : ""}${shorter ? " · shorter than the source" : ""}`
            : "The MP4 appears here when export_wait finishes."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {progress ? (
          <div className="flex flex-col gap-1">
            <Progress value={progress.value} />
            <span className="text-muted-foreground">{progress.message || "Exporting"}</span>
          </div>
        ) : null}
        {url ? (
          <>
            <video key={url} className="w-full bg-black" src={url} controls playsInline />
            <a className="underline" href={url} download="concat-agent-cut.mp4">
              Download MP4
            </a>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
