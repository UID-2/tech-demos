import { chromium, type Page } from "playwright";
import { mkdirSync, readdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const mediaDir = join(root, "docs/media");
const baseUrl = process.env.CAPTURE_URL ?? "http://127.0.0.1:4318/";

mkdirSync(mediaDir, { recursive: true });

async function waitForDashboard(page: Page) {
  await page.waitForSelector("[data-testid=mode-badge]");
  await page.waitForSelector("[data-machine='demo-laptop']");
  await page.waitForTimeout(1200);
}

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-gpu-sandbox"],
});

const screenshotContext = await browser.newContext({
  viewport: { width: 1400, height: 1600 },
});
const screenshotPage = await screenshotContext.newPage();
screenshotPage.on("pageerror", (err) => console.error("PAGEERROR", err.message));
await screenshotPage.goto(baseUrl, { waitUntil: "networkidle" });
await waitForDashboard(screenshotPage);
await screenshotPage.screenshot({
  path: join(mediaDir, "dashboard.png"),
  fullPage: true,
});
await screenshotContext.close();

const videoContext = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: mediaDir, size: { width: 1280, height: 800 } },
});
const page = await videoContext.newPage();
page.on("pageerror", (err) => console.error("PAGEERROR", err.message));
await page.goto(baseUrl, { waitUntil: "networkidle" });
await waitForDashboard(page);

await page.waitForTimeout(8000);

await page.getByRole("button", { name: /demo-nas/i }).first().click();
await page.waitForTimeout(2500);
await page.keyboard.press("Escape");
await page.waitForTimeout(800);

await page.getByRole("button", { name: /demo-phone/i }).first().click();
await page.waitForTimeout(2500);
await page.keyboard.press("Escape");
await page.waitForTimeout(800);

await page.getByRole("tab", { name: "Offline" }).click();
await page.waitForTimeout(3000);

await page.getByRole("tab", { name: "All" }).click();
await page.getByLabel("Search machines by name").click();
await page.keyboard.type("tablet", { delay: 90 });
await page.waitForTimeout(3000);

await page.getByRole("button", { name: "Clear filters" }).click();
await page.waitForTimeout(8000);

await videoContext.close();
await browser.close();

const recorded = readdirSync(mediaDir)
  .filter((name) => name.endsWith(".webm") && name !== "walkthrough.webm")
  .map((name) => join(mediaDir, name));
if (recorded[0]) {
  renameSync(recorded[0], join(mediaDir, "walkthrough.webm"));
}

const videoPath = join(mediaDir, "walkthrough.webm");
const screenshotPath = join(mediaDir, "dashboard.png");
console.log("screenshot", screenshotPath, statSync(screenshotPath).size);
console.log("video", videoPath, statSync(videoPath).size);
