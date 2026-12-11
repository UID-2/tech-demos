import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type AppMode = "mock" | "live";

export function ModeSwitch({
  mode,
  hasKey,
  onChange,
}: {
  mode: AppMode;
  hasKey: boolean;
  onChange: (mode: AppMode) => void;
}) {
  return (
    <div className="flex flex-col items-end gap-1">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={mode}
        onValueChange={(value) => {
          if (value === "mock" || value === "live") onChange(value);
        }}
        aria-label="Transcription mode"
      >
        <ToggleGroupItem value="mock">Mock</ToggleGroupItem>
        <ToggleGroupItem value="live" disabled={!hasKey}>
          Live
        </ToggleGroupItem>
      </ToggleGroup>
      {!hasKey ? (
        <p className="text-muted-foreground text-right">Set GEMINI_API_KEY in .env to enable Live mode</p>
      ) : null}
    </div>
  );
}
