import { describe, expect, test } from "bun:test";
import { INSTALL, runScript, snippetFor } from "../src/snippets/snippets";
import { defaultRunState } from "../src/state/run";

describe("snippets", () => {
  test("bar snippets use the README APIs and install lines", () => {
    const target = { kind: "bar" as const, name: "hearts", label: "upload" };
    const node = snippetFor("node", target);
    const python = snippetFor("python", target);
    const plop = snippetFor("plop", target);
    const shell = snippetFor("shell", target);
    expect(node).toContain(INSTALL.node);
    expect(node).toContain("track(items, \"hearts\")");
    expect(node).toContain("bar(\"hearts\", done / total)");
    expect(python).toContain(INSTALL.python);
    expect(python).toContain("tqdm(items, style=\"hearts\")");
    expect(python).toContain("track(items, \"hearts\")");
    expect(plop).toContain(INSTALL.plop);
    expect(plop).toContain("cli-kit/plop");
    expect(plop).toContain("track(files, \"hearts\")");
    expect(shell).toContain("cli-kit bar hearts");
  });

  test("spinner snippets use spin and escape quotes", () => {
    const target = {
      kind: "spinner" as const,
      name: "searching",
      detail: 'the "docs"',
      said: "Found it",
    };
    const node = snippetFor("node", target);
    const python = snippetFor("python", target);
    const plop = snippetFor("plop", target);
    const shell = snippetFor("shell", target);
    expect(node).toContain('spin("searching", "the \\"docs\\"")');
    expect(node).toContain('stop("Found it")');
    expect(python).toContain('spin("searching", "the \\"docs\\"", done="Found it")');
    expect(plop).toContain('spin("searching", "the \\"docs\\"")');
    expect(shell).toContain("cli-kit run searching --");
  });

  test("copy run as script includes every step", () => {
    const steps = defaultRunState().steps;
    const node = runScript("node", steps);
    const python = runScript("python", steps);
    expect(node).toContain("spin(");
    expect(node).toContain("track(");
    expect(python).toContain("from cli_kit import spin, track");
    for (const step of steps) {
      expect(node).toContain(step.name);
      expect(python).toContain(step.name);
    }
  });
});
