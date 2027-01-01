import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { MODULE_ORDER, type VendorSources } from "../src/render/assemble.ts";

export async function loadVendorSources(root: string): Promise<VendorSources> {
  const vendor = join(root, "vendor/pixel-city-atlas");
  const modules = {} as VendorSources["modules"];
  for (const name of MODULE_ORDER) {
    modules[name] = await readFile(join(vendor, "assets/studio", `${name}.js`), "utf8");
  }
  return {
    shell: await readFile(join(vendor, "assets/studio/shell.html"), "utf8"),
    modules,
    lunaScene: await readFile(join(vendor, "references/cinema-example.js"), "utf8"),
    tidewickScene: modules.scene,
    generatedScene: await readFile(join(root, "src/render/generated-scene.js"), "utf8"),
    bridge: await readFile(join(root, "src/render/bridge.js"), "utf8"),
    license: await readFile(join(vendor, "LICENSE"), "utf8"),
    nb3Licenses: await readFile(join(vendor, "assets/studio/NB3-LICENSES.txt"), "utf8"),
  };
}
