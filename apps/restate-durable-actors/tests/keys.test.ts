import { expect, test } from "bun:test";
import { requireKnownActorKey, UnknownActorKeyError } from "../server/keys.ts";

test("unknown actor keys are rejected", () => {
  const keys = ["a01", "a02", "a03"];
  expect(requireKnownActorKey("a01", keys)).toBe("a01");
  expect(() => requireKnownActorKey("a99", keys)).toThrow(UnknownActorKeyError);
  expect(() => requireKnownActorKey("a01' OR '1'='1", keys)).toThrow(UnknownActorKeyError);
  expect(() => requireKnownActorKey("../etc/passwd", keys)).toThrow(UnknownActorKeyError);
  expect(() => requireKnownActorKey("a01/../../admin", keys)).toThrow(UnknownActorKeyError);
  expect(() => requireKnownActorKey("a01", [])).toThrow(UnknownActorKeyError);
});
