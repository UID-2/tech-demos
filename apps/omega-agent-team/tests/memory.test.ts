import { describe, expect, test } from "bun:test";
import { askMemory, putMemory } from "../server/memory.ts";

describe("memory", () => {
  test("ada recalls a stored fact and bob does not; the audit log records record.put", async () => {
    const stored = await putMemory("ada", "Ada prefers aisle seats.");
    expect(stored.operations.some((operation) => operation.kind === "record.put")).toBe(true);

    const ada = await askMemory("ada", "Which seats do I like?", "local");
    expect(ada.memoriesRecalled).toContain("Ada prefers aisle seats.");

    const bob = await askMemory("bob", "Which seats do I like?", "local");
    expect(bob.memoriesRecalled).toEqual([]);
  });
});
