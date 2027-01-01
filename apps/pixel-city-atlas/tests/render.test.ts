import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { assembleCity, MODULE_ORDER } from "../src/render/assemble.ts";
import { loadVendorSources } from "../scripts/load-sources.ts";
import { generatePreset } from "../src/scene/generate.ts";
import { PRESETS } from "../src/scene/presets.ts";
import { SAMPLE_PLANS } from "../src/scene/samples.ts";

const root = join(import.meta.dir, "..");

describe("assembled HTML", () => {
  test("modules appear in the required order and samples keep original scenes", async () => {
    const sources = await loadVendorSources(root);
    const generated = assembleCity({
      plan: generatePreset(PRESETS[0]!),
      sceneKind: "generated",
      sources,
      hideChrome: true,
      token: "tok",
    });
    let last = -1;
    for (const name of MODULE_ORDER) {
      const marker =
        name === "scene" ? "function paintCity" : sources.modules[name].slice(0, 40);
      const index = generated.indexOf(marker);
      expect(index).toBeGreaterThan(last);
      last = index;
    }
    expect(generated).toContain("pixelMyBlock");
    expect(generated).toContain("MIT License");
    expect(generated).toContain("NB3 Pixel Craft");

    const luna = assembleCity({
      plan: SAMPLE_PLANS.luna,
      sceneKind: "luna",
      sources,
      standalone: true,
    });
    expect(luna).toContain("LUNA, a fictional contemporary street");
    expect(luna).not.toContain("window.PIXEL_MY_BLOCK_TOKEN");

    const tidewick = assembleCity({
      plan: SAMPLE_PLANS.tidewick,
      sceneKind: "tidewick",
      sources,
      standalone: true,
    });
    expect(tidewick).toContain("Fictional calibration only");
  });

  test("malicious text is escaped", async () => {
    const sources = await loadVendorSources(root);
    const plan = generatePreset(PRESETS[0]!);
    plan.title = "</script><script>alert(1)</script>";
    plan.places[0]!.name = "</script><script>";
    const html = assembleCity({
      plan,
      sceneKind: "generated",
      sources,
    });
    expect(html.includes("</script><script>alert(1)</script>")).toBe(false);
    expect(html).toContain("\\u003c/script>");
  });
});
