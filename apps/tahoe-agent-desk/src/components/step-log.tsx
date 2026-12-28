import type { LogRow } from "@/lib/copilot"

export function StepLog({ rows }: { rows: LogRow[] }) {
  return (
    <section className="rounded-xl border border-border bg-card p-3" data-testid="step-log">
      <h2 className="mb-2 text-subtitle text-foreground">Step log</h2>
      {rows.length === 0 ? (
        <p className="text-caption text-muted-foreground">
          Bridge steps and hand edits show up here.
        </p>
      ) : (
        <ol className="flex max-h-48 flex-col gap-2 overflow-auto">
          {rows.map((row) => (
            <li key={row.id} className="text-caption text-foreground">
              <span className="text-muted-foreground">{row.who}</span>
              {" · "}
              <span>{row.label}</span>
              {" · "}
              <span>{row.action}</span>
              {" · "}
              <span>{row.detail}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
