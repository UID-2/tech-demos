import { chromium, type Page } from "playwright";
import { mkdirSync, readdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const mediaDir = join(root, "docs/media");
const baseUrl = process.env.CAPTURE_URL ?? "http://127.0.0.1:4320/";

mkdirSync(mediaDir, { recursive: true });

async function waitForComposer(page: Page) {
  await page.waitForSelector("[data-testid=preset-controls]");
  await page.waitForSelector("[data-testid=rendered-spec]");
  await page.waitForTimeout(800);
}

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-gpu-sandbox"],
});

const screenshotContext = await browser.newContext({
  viewport: { width: 1400, height: 1100 },
});
const screenshotPage = await screenshotContext.newPage();
screenshotPage.on("pageerror", (err) => console.error("PAGEERROR", err.message));
await screenshotPage.goto(baseUrl, { waitUntil: "networkidle" });
await waitForComposer(screenshotPage);
await screenshotPage.screenshot({
  path: join(mediaDir, "composer.png"),
  fullPage: false,
});
await screenshotContext.close();

const videoContext = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: mediaDir, size: { width: 1280, height: 800 } },
});
const page = await videoContext.newPage();
page.on("pageerror", (err) => console.error("PAGEERROR", err.message));
await page.goto(baseUrl, { waitUntil: "networkidle" });
await waitForComposer(page);
await page.waitForTimeout(4000);

await page.getByLabel("Describe a screen").click();
await page.keyboard.type("contact form with banner", { delay: 70 });
await page.getByTestId("generate").click();
await page.waitForTimeout(2800);

await page.getByTestId("preset-controls").getByRole("button", { name: "Pricing cards" }).click();
await page.waitForTimeout(2800);

const editor = page.locator(".json-editor-field textarea");
await editor.click();
await page.keyboard.press("Control+A");
const current = await editor.inputValue();
const edited = current.replaceAll("Simple pricing", "Studio pricing");
await editor.fill(edited);
await page.waitForTimeout(2800);

await page.getByLabel("Search components").fill("Badge");
await page.waitForTimeout(1200);
await page.getByTestId("catalog-Badge").getByRole("button", { name: "Insert" }).click();
await page.waitForTimeout(2800);

await page.getByTestId("theme-toggle").click();
await page.waitForTimeout(2500);

await page.getByRole("combobox", { name: "Language" }).click();
await page.getByRole("option", { name: "Français" }).click();
await page.waitForTimeout(2800);

await page.getByRole("combobox", { name: "Langue" }).click();
await page.getByRole("option", { name: "العربية" }).click();
await page.waitForTimeout(5000);

await videoContext.close();
await browser.close();

const recorded = readdirSync(mediaDir)
  .filter((name) => name.endsWith(".webm") && name !== "walkthrough.webm")
  .map((name) => join(mediaDir, name));
if (recorded[0]) {
  renameSync(recorded[0], join(mediaDir, "walkthrough.webm"));
}

console.log("screenshot", join(mediaDir, "composer.png"), statSync(join(mediaDir, "composer.png")).size);
console.log("video", join(mediaDir, "walkthrough.webm"), statSync(join(mediaDir, "walkthrough.webm")).size);
