import { weeklySignups } from "@/lib/desk-state"

export function SignupChart({ weeks }: { weeks: 4 | 12 }) {
  const rows = weeklySignups(weeks)
  const max = Math.max(...rows.map((row) => row.signups), 1)

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-subtitle text-foreground">Weekly signups</h2>
        <p className="text-caption text-muted-foreground">Last {weeks} weeks</p>
      </div>
      <div
        className="flex h-36 items-end gap-1.5"
        role="img"
        aria-label={`Weekly signups for the last ${weeks} weeks`}
      >
        {rows.map((row) => (
          <div key={row.week} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <div
              className="w-full rounded-t-md bg-highlight"
              style={{ height: `${Math.max(12, Math.round((row.signups / max) * 112))}px` }}
              title={`${row.week}: ${row.signups}`}
            />
            <span className="text-micro text-muted-foreground">{row.week}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
