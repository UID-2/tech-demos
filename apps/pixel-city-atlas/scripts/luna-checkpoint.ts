import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import {
  assembleCity,
  MODULE_ORDER,
  type VendorSources,
} from "../src/render/assemble.ts";

const root = join(import.meta.dir, "..");
const vendor = join(root, "vendor/pixel-city-atlas");

async function text(path: string): Promise<string> {
  return readFile(path, "utf8");
}

const modules = {} as VendorSources["modules"];
for (const name of MODULE_ORDER) {
  modules[name] = await text(join(vendor, "assets/studio", `${name}.js`));
}

const sources: VendorSources = {
  shell: await text(join(vendor, "assets/studio/shell.html")),
  modules,
  lunaScene: await text(join(vendor, "references/cinema-example.js")),
  tidewickScene: modules.scene,
  generatedScene: await text(join(root, "src/render/generated-scene.js")),
  bridge: await text(join(root, "src/render/bridge.js")),
  license: await text(join(vendor, "LICENSE")),
  nb3Licenses: await text(join(vendor, "assets/studio/NB3-LICENSES.txt")),
};

const plan = JSON.parse(await text(join(vendor, "references/cinema-plan.json")));
const html = assembleCity({
  plan,
  sceneKind: "luna",
  sources,
  hideChrome: false,
  standalone: true,
});

const outDir = join(root, ".tmp");
await mkdir(outDir, { recursive: true });
const htmlPath = join(outDir, "luna-cinema.html");
await writeFile(htmlPath, html);

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-gpu-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors: string[] = [];
const requests: string[] = [];
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("request", (req) => {
  const url = req.url();
  if (!url.startsWith("file:") && !url.startsWith("data:") && !url.startsWith("blob:")) {
    requests.push(url);
  }
});

await page.goto(`file://${htmlPath}`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => Boolean((window as unknown as { atlas?: unknown }).atlas), {
  timeout: 20000,
});
const title = await page.title();
const state = await page.evaluate(() =>
  (window as unknown as { atlas: { state: () => unknown } }).atlas.state(),
);
await page.screenshot({ path: join(outDir, "luna-cinema.png") });
await browser.close();

console.log(JSON.stringify({ title, state, errors, requests }, null, 2));
if (errors.length) {
  throw new Error(`Luna Cinema console errors: ${errors.join("; ")}`);
}
if (requests.length) {
  throw new Error(`Luna Cinema external requests: ${requests.join("; ")}`);
}
if (title !== "Luna Street") {
  throw new Error(`Unexpected title: ${title}`);
}
console.log("Luna Cinema rendered in headless Chrome");
