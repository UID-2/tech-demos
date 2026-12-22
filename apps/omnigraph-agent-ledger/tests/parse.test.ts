import { describe, expect, test } from "bun:test";
import {
  extractJsonValue,
  parseBranchList,
  parseDiffRows,
  parseExportJsonl,
  parseMergeResult,
  parseQueryRows,
  parseSearchHits,
} from "../server/parse.ts";

describe("CLI JSON parsing", () => {
  test("skips the target line before query JSON", () => {
    const payload = extractJsonValue(`target /tmp/g.omni (inline): direct graph
{
  "query_name": "tickets",
  "row_count": 1,
  "rows": [{ "slug": "T-101", "title": "Login timeout on mobile" }]
}`);
    expect(parseQueryRows(payload)).toEqual([{ slug: "T-101", title: "Login timeout on mobile" }]);
  });

  test("parses detailed branch list heads", () => {
    const branches = parseBranchList({
      branches: ["agent/triage", "main"],
      details: [
        {
          name: "agent/triage",
          head: { graph_commit_id: "abc123" },
          from: "main",
          from_commit_id: "base",
          created_at: 10,
          updated_at: 20,
        },
      ],
    });
    expect(branches[0]).toMatchObject({
      name: "agent/triage",
      head: "abc123",
      from: "main",
      fromCommitId: "base",
    });
  });

  test("parses branch diff insert, update, and edge endpoints", () => {
    const rows = parseDiffRows({
      rows: [
        {
          kind: "node",
          type: "Ticket",
          id: "T-101",
          op: "update",
          before: { properties: { status: "open" } },
          after: { properties: { status: "triaged" } },
        },
        {
          kind: "edge",
          type: "WorksOn",
          id: "e1",
          op: "insert",
          after: { properties: {}, endpoints: { from: "run-triage-1", to: "T-101" } },
        },
        {
          kind: "node",
          type: "AgentRun",
          id: "run-triage-1",
          op: "insert",
          after: { properties: { state: "running" } },
        },
      ],
    });
    expect(rows.map((row) => row.op)).toEqual(["update", "insert", "insert"]);
    expect(rows[1]?.after?.endpoints).toEqual({ from: "run-triage-1", to: "T-101" });
  });

  test("parses merge outcomes and conflict JSON", () => {
    expect(
      parseMergeResult({ source: "agent/triage", target: "main", outcome: "fast_forward", dry_run: true }, true),
    ).toMatchObject({ outcome: "fast_forward", dryRun: true });

    const conflict = parseMergeResult(
      {
        error: "merge conflicts: node type 'Ticket', entity id 'T-102' (divergent_update)",
        code: "conflict",
        merge_conflicts: [
          {
            entity_kind: "node",
            type_name: "Ticket",
            entity_id: "T-102",
            kind: "divergent_update",
            message: "divergent update for id 'T-102'",
          },
        ],
      },
      false,
    );
    expect(conflict.code).toBe("conflict");
    expect(conflict.merge_conflicts?.[0]?.entity_id).toBe("T-102");
    expect(conflict.merge_conflicts?.[0]?.kind).toBe("divergent_update");
  });

  test("parses export JSONL into nodes and edges", () => {
    const graph = parseExportJsonl(`target ignored
{"type":"Ticket","id":"T-101","data":{"slug":"T-101","status":"open"}}
{"edge":"Specifies","id":"e1","from":"S-1","to":"T-101","data":{}}
`);
    expect(graph.nodes[0]?.id).toBe("T-101");
    expect(graph.edges[0]).toMatchObject({ type: "Specifies", from: "S-1", to: "T-101" });
  });

  test("parses BM25 search rows", () => {
    const hits = parseSearchHits({
      rows: [{ ticket: "T-101", title: "Login timeout on mobile", status: "open", score: 1.25 }],
    });
    expect(hits[0]?.score).toBe(1.25);
  });
});
