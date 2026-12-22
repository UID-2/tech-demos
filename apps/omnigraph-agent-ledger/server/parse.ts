import type {
  BranchDetail,
  DiffRow,
  DiffSide,
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  MergeConflict,
  MergeResult,
  SearchHit,
} from "./types.ts";

export function extractJsonValue(text: string): unknown {
  const trimmed = text.trim();
  const objectStart = trimmed.indexOf("{");
  const arrayStart = trimmed.indexOf("[");
  let start = -1;
  if (objectStart === -1) start = arrayStart;
  else if (arrayStart === -1) start = objectStart;
  else start = Math.min(objectStart, arrayStart);
  if (start === -1) {
    throw new Error(`No JSON value in CLI output: ${trimmed.slice(0, 200)}`);
  }
  return JSON.parse(trimmed.slice(start));
}

export function parseQueryRows(payload: unknown): Record<string, unknown>[] {
  if (!payload || typeof payload !== "object") {
    throw new Error("Query JSON was not an object");
  }
  const rows = (payload as { rows?: unknown }).rows;
  if (!Array.isArray(rows)) {
    throw new Error("Query JSON missing rows");
  }
  return rows.map((row) => {
    if (!row || typeof row !== "object") {
      throw new Error("Query row was not an object");
    }
    return row as Record<string, unknown>;
  });
}

export function parseSearchHits(payload: unknown): SearchHit[] {
  return parseQueryRows(payload).map((row) => ({
    ticket: String(row.ticket ?? ""),
    title: String(row.title ?? ""),
    status: String(row.status ?? ""),
    score: typeof row.score === "number" ? row.score : Number(row.score ?? 0),
    spec: row.spec === undefined ? undefined : String(row.spec),
    run: row.run === undefined ? undefined : String(row.run),
  }));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function parseDiffSide(value: unknown): DiffSide | null {
  const record = asRecord(value);
  if (!record) return null;
  const properties = asRecord(record.properties) ?? undefined;
  const endpointsRecord = asRecord(record.endpoints);
  const endpoints =
    endpointsRecord && typeof endpointsRecord.from === "string" && typeof endpointsRecord.to === "string"
      ? { from: endpointsRecord.from, to: endpointsRecord.to }
      : undefined;
  return { properties, endpoints };
}

function typeName(value: unknown): string {
  if (typeof value === "string") return value;
  const record = asRecord(value);
  if (record && typeof record.name === "string") return record.name;
  return String(value ?? "");
}

export function parseDiffRows(payload: unknown): DiffRow[] {
  const record = asRecord(payload);
  if (!record) throw new Error("Diff JSON was not an object");
  const rows = Array.isArray(record.rows)
    ? record.rows
    : Array.isArray(record.changes)
      ? record.changes
      : null;
  if (!rows) throw new Error("Diff JSON missing rows");
  return rows.map((row) => {
    const item = asRecord(row);
    if (!item) throw new Error("Diff row was not an object");
    const kind = item.kind === "edge" ? "edge" : "node";
    const op = item.op === "update" || item.op === "delete" ? item.op : "insert";
    return {
      kind,
      type: typeName(item.type),
      id: String(item.id ?? ""),
      op,
      before: parseDiffSide(item.before),
      after: parseDiffSide(item.after),
    };
  });
}

export function parseBranchList(payload: unknown): BranchDetail[] {
  const record = asRecord(payload);
  if (!record) throw new Error("Branch list JSON was not an object");
  const details = Array.isArray(record.details) ? record.details : [];
  return details.map((entry) => {
    const item = asRecord(entry);
    if (!item || typeof item.name !== "string") {
      throw new Error("Branch detail missing name");
    }
    const head = asRecord(item.head);
    return {
      name: item.name,
      head: head && typeof head.graph_commit_id === "string" ? head.graph_commit_id : null,
      from: typeof item.from === "string" ? item.from : item.name === "main" ? null : "main",
      fromCommitId: typeof item.from_commit_id === "string" ? item.from_commit_id : null,
      createdAt: typeof item.created_at === "number" ? item.created_at : null,
      updatedAt: typeof item.updated_at === "number" ? item.updated_at : null,
      mergeState: "idle",
    };
  });
}

export function parseMergeConflicts(payload: unknown): MergeConflict[] {
  const record = asRecord(payload);
  const list = record && Array.isArray(record.merge_conflicts) ? record.merge_conflicts : [];
  return list.map((entry) => {
    const item = asRecord(entry) ?? {};
    return {
      entity_kind: String(item.entity_kind ?? ""),
      type_name: String(item.type_name ?? ""),
      entity_id: String(item.entity_id ?? ""),
      kind: String(item.kind ?? ""),
      message: String(item.message ?? ""),
    };
  });
}

export function parseMergeResult(payload: unknown, dryRun: boolean): MergeResult {
  const record = asRecord(payload);
  if (!record) throw new Error("Merge JSON was not an object");
  if (record.code === "conflict" || Array.isArray(record.merge_conflicts)) {
    return {
      source: String(record.source ?? ""),
      target: String(record.target ?? "main"),
      dryRun,
      error: String(record.error ?? "merge conflict"),
      code: String(record.code ?? "conflict"),
      merge_conflicts: parseMergeConflicts(record),
    };
  }
  const outcome = record.outcome;
  if (outcome !== "already_up_to_date" && outcome !== "fast_forward" && outcome !== "merged") {
    throw new Error(`Unexpected merge outcome: ${String(outcome)}`);
  }
  const commit = asRecord(record.commit);
  return {
    source: String(record.source ?? ""),
    target: String(record.target ?? "main"),
    outcome,
    dryRun: Boolean(record.dry_run) || dryRun,
    commitId: commit && typeof commit.graph_commit_id === "string" ? commit.graph_commit_id : null,
  };
}

export function parseExportJsonl(text: string): GraphSnapshot {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    const row = JSON.parse(trimmed) as Record<string, unknown>;
    if (typeof row.edge === "string") {
      edges.push({
        id: String(row.id ?? `${row.edge}:${row.from}:${row.to}`),
        type: row.edge,
        from: String(row.from ?? ""),
        to: String(row.to ?? ""),
        data: asRecord(row.data) ?? {},
      });
      continue;
    }
    if (typeof row.type === "string") {
      const data = asRecord(row.data) ?? {};
      nodes.push({
        id: String(row.id ?? data.slug ?? ""),
        type: row.type,
        data,
      });
    }
  }
  return { nodes, edges };
}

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
  if (row.kind === "edge") {
    const from = row.after?.endpoints ?? row.before?.endpoints;
    if (from) {
      changes.push({ field: "endpoints", before: "—", after: `${from.from} → ${from.to}` });
    }
  }
  return changes;
}
