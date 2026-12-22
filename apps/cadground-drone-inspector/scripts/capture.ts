import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const appRoot = resolve(import.meta.dir, "..");
const mediaDir = resolve(appRoot, "docs/media");
const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:5173";

await mkdir(mediaDir, { recursive: true });

const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const browser = await chromium.launch({
  headless: true,
  executablePath: chrome,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  recordVideo: { dir: mediaDir, size: { width: 1440, height: 960 } },
});
const page = await context.newPage();
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForSelector("[data-testid=roof-viewer] canvas", { timeout: 20000 });
await page.waitForTimeout(1200);

const task = page.getByTestId("task-box");
await task.click();
await task.fill("");
await task.type("measure the roof and count the antennas", { delay: 35 });
await page.getByTestId("inspect-button").click();
await page.waitForSelector("[data-testid=inspection-report] table", { timeout: 240000 });
await page.waitForTimeout(800);
await page.screenshot({ path: resolve(mediaDir, "screenshot.png"), fullPage: true });
await page.getByRole("button", { name: "Download report (.md)" }).click();
await page.waitForTimeout(600);

const video = page.video();
await context.close();
await browser.close();
if (video) {
  const recorded = await video.path();
  await Bun.write(resolve(mediaDir, "demo.webm"), Bun.file(recorded));
}
console.log(`Wrote screenshot and video under ${mediaDir}`);
