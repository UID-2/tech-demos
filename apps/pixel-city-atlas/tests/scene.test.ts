import { describe, expect, test } from "bun:test";
import {
  generateImaginary,
  generatePreset,
  matchPreset,
  matchSample,
  resolveOffline,
} from "../src/scene/generate.ts";
import { PRESETS } from "../src/scene/presets.ts";
import { SAMPLE_PLANS } from "../src/scene/samples.ts";
import { validateScene, type GeneratedScene } from "../src/scene/schema.ts";
import { checkVendor } from "../scripts/check-vendor.ts";

describe("scene generation", () => {
  test("every preset and seeded imaginary scenes pass validation", () => {
    for (const preset of PRESETS) {
      const scene = generatePreset(preset);
      const result = validateScene(scene, SAMPLE_PLANS);
      expect(result.ok).toBe(true);
    }
    for (const seedText of ["cedar lane", "blue heron market", "paper moon"]) {
      const scene = generateImaginary(seedText);
      expect(validateScene(scene, SAMPLE_PLANS).ok).toBe(true);
    }
  });

  test("generation is deterministic", () => {
    const first = generatePreset(PRESETS[0]!);
    const second = generatePreset(PRESETS[0]!);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(JSON.stringify(generateImaginary("maple wind"))).toBe(
      JSON.stringify(generateImaginary("maple wind")),
    );
  });

  test("aliases match presets and samples", () => {
    expect(matchPreset("NYC")?.id).toBe("empire-state-building");
    expect(matchPreset("hachiko")?.id).toBe("shibuya-crossing");
    expect(matchPreset("Champ de Mars")?.id).toBe("eiffel-tower");
    expect(matchPreset("Maple")?.id).toBe("maple-square");
    expect(matchSample("Luna Street")).toBe("luna");
    expect(matchSample("West Pier")).toBe("tidewick");
  });

  test("empty, oversized, and unknown inputs behave as specified", () => {
    expect(resolveOffline("")).toEqual({ error: "Enter a neighborhood or landmark." });
    expect(resolveOffline("x".repeat(101))).toEqual({
      error: "Use 100 characters or fewer.",
    });
    const unknown = resolveOffline("Atlantis Boardwalk");
    expect("error" in unknown).toBe(false);
    if ("error" in unknown) return;
    expect(unknown.kind).toBe("luna");
    expect(unknown.source).toBe("fallback");
    expect(unknown.offerImaginary).toBe(true);
  });

  test("invalid scenes are rejected", () => {
    const scene = generatePreset(PRESETS[0]!) as GeneratedScene;
    const duplicate = structuredClone(scene);
    duplicate.places[1]!.id = duplicate.places[0]!.id;
    expect(validateScene(duplicate, SAMPLE_PLANS).ok).toBe(false);

    const oob = structuredClone(scene);
    oob.places[0]!.at = [90000, 90000, 4];
    expect(validateScene(oob, SAMPLE_PLANS).ok).toBe(false);

    const overlap = structuredClone(scene);
    overlap.pixelMyBlock.blocks[1]!.i = overlap.pixelMyBlock.blocks[0]!.i;
    overlap.pixelMyBlock.blocks[1]!.j = overlap.pixelMyBlock.blocks[0]!.j;
    expect(validateScene(overlap, SAMPLE_PLANS).ok).toBe(false);

    const color = structuredClone(scene);
    color.pixelMyBlock.blocks[0]!.wall = 0x1ffffff;
    expect(validateScene(color, SAMPLE_PLANS).ok).toBe(false);

    const unknown = { ...scene, mystery: true };
    expect(validateScene(unknown, SAMPLE_PLANS).ok).toBe(false);

    const route = structuredClone(scene);
    route.pixelMyBlock.commuter.nodes = [
      [0, 10, 10, 4],
      [1, 20, 20, 4],
      [2, 10, 10, 4],
    ];
    expect(validateScene(route, SAMPLE_PLANS).ok).toBe(false);
  });

  test("vendored files match vendor/manifest.json", async () => {
    const manifest = await checkVendor();
    expect(manifest.files.length).toBe(25);
  });
});
