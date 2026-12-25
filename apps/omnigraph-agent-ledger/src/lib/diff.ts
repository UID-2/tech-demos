import type { DiffRow } from "../types.ts";

export function changedIds(diff: DiffRow[]): { nodes: Set<string>; edges: Set<string> } {
  const nodes = new Set<string>();
  const edges = new Set<string>();
  for (const row of diff) {
    if (row.kind === "node") nodes.add(row.id);
    else edges.add(row.id);
    const endpoints = row.after?.endpoints ?? row.before?.endpoints;
    if (endpoints) {
      nodes.add(endpoints.from);
      nodes.add(endpoints.to);
    }
  }
  return { nodes, edges };
}

export function fieldChanges(row: DiffRow): Array<{ field: string; before: string; after: string }> {
  const before = row.before?.properties ?? {};
  const after = row.after?.properties ?? {};
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changes: Array<{ field: string; before: string; after: string }> = [];
  for (const field of [...keys].sort()) {
    const left = before[field];
    const right = after[field];
    if (JSON.stringify(left) === JSON.stringify(right)) continue;
    changes.push({
      field,
      before: left === undefined ? "—" : String(left),
      after: right === undefined ? "—" : String(right),
    });
  }
  const endpoints = row.after?.endpoints ?? row.before?.endpoints;
  if (row.kind === "edge" && endpoints) {
    changes.push({ field: "endpoints", before: "—", after: `${endpoints.from} → ${endpoints.to}` });
  }
  return changes;
}

export function shortCommit(id: string | null): string {
  if (!id) return "—";
  return id.slice(-8);
}

export function formatMicros(value: number | null): string {
  if (!value) return "—";
  return new Date(value / 1000).toLocaleTimeString();
}
