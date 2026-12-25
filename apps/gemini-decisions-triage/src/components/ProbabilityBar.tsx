function percent(value: number): string {
  return `${(Math.max(0, Math.min(1, value)) * 100).toFixed(1)}%`;
}

export function ProbabilityBar({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  const width = Math.max(0, Math.min(100, value * 100));
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className={highlight ? "min-w-0 font-medium" : "text-muted-foreground min-w-0"}>{label}</span>
        <span className="shrink-0 tabular-nums">{percent(value)}</span>
      </div>
      <div
        className="bg-muted h-2"
        role="img"
        aria-label={`${label} ${percent(value)}`}
        data-testid="probability-bar"
      >
        <div className={highlight ? "bg-primary h-2" : "bg-foreground/65 h-2"} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function YesNoBar({ yes }: { yes: number }) {
  const yesWidth = Math.max(0, Math.min(100, yes * 100));
  const no = 1 - yes;
  return (
    <div className="flex flex-col gap-1">
      <div
        className="bg-muted flex h-3 overflow-hidden"
        role="img"
        aria-label={`Yes ${percent(yes)}, no ${percent(no)}`}
        data-testid="probability-bar"
      >
        <div className="bg-primary h-full" style={{ width: `${yesWidth}%` }} />
        <div className="bg-foreground/25 h-full" style={{ width: `${100 - yesWidth}%` }} />
      </div>
      <div className="text-muted-foreground flex justify-between tabular-nums">
        <span>Yes {percent(yes)}</span>
        <span>No {percent(no)}</span>
      </div>
    </div>
  );
}
