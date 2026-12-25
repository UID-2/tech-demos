import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function Filmstrip({
  frames,
}: {
  frames: { index: number; label: string; url?: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Preview frames</CardTitle>
      </CardHeader>
      <CardContent>
        {frames.length === 0 ? (
          <p className="text-muted-foreground">Frames show up after each preview_frame call.</p>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-3">
            {frames.map((frame) => (
              <li key={frame.index} className="flex flex-col gap-2">
                <div className="flex aspect-video items-center justify-center bg-muted">
                  {frame.url ? (
                    <img src={frame.url} alt={frame.label} className="h-full w-full object-contain" />
                  ) : (
                    <span className="text-muted-foreground">Waiting</span>
                  )}
                </div>
                <span>
                  {frame.index}. {frame.label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
