import { describe, expect, test } from "bun:test";
import {
  branchDiffStatement,
  branchMergeDryRunStatement,
  isSupportedVersion,
  loadArgs,
  mutateFileArgs,
  parseVersionNumber,
  queryFileArgs,
  quoteBranch,
} from "../server/cli-args.ts";

describe("CLI argument building", () => {
  test("quotes branch names that contain slashes", () => {
    expect(quoteBranch("agent/triage")).toBe('"agent/triage"');
    expect(branchDiffStatement("agent/triage")).toBe('branch diff "agent/triage" into main');
    expect(branchMergeDryRunStatement("agent/fixer")).toBe(
      'branch merge "agent/fixer" into main dry run',
    );
  });

  test("query and mutate calls pass branch flags and JSON", () => {
    expect(
      queryFileArgs({
        name: "search_tickets",
        file: "graph/queries.gq",
        target: "./.data/ledger.omni",
        branch: "agent/docs",
        params: { q: "timeout" },
      }),
    ).toEqual([
      "query",
      "search_tickets",
      "--query",
      "graph/queries.gq",
      "--json",
      "--target",
      "./.data/ledger.omni",
      "--branch",
      "agent/docs",
      "--params",
      '{"q":"timeout"}',
    ]);

    expect(
      mutateFileArgs({
        name: "set_ticket_status",
        file: "graph/mutations.gq",
        target: "./.data/ledger.omni",
        branch: "agent/fixer",
        params: { slug: "T-105", status: "fixed" },
      }),
    ).toContain("--branch");
  });

  test("load uses 0.18.1 modes", () => {
    expect(loadArgs({ data: "graph/seed.jsonl", mode: "overwrite", target: "./g.omni" })).toContain(
      "overwrite",
    );
    expect(loadArgs({ data: "x.jsonl", mode: "merge", target: "./g.omni", branch: "agent/docs" })).toEqual(
      [
        "load",
        "--data",
        "x.jsonl",
        "--mode",
        "merge",
        "--json",
        "--target",
        "./g.omni",
        "--branch",
        "agent/docs",
      ],
    );
  });

  test("accepts Omnigraph 0.18.x versions", () => {
    expect(parseVersionNumber("omnigraph 0.18.1\ninternal-schema 20")).toBe("0.18.1");
    expect(isSupportedVersion("omnigraph 0.18.1")).toBe(true);
    expect(isSupportedVersion("omnigraph 0.17.1")).toBe(false);
  });
});
