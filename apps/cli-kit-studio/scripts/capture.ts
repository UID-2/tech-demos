import { copyFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.STUDIO_URL ?? "http://127.0.0.1:4173/";
const OUT = process.env.CAPTURE_DIR ?? "/opt/cursor/artifacts";

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 900 } },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByTestId("engine-badge").waitFor();
await page.waitForTimeout(1500);

await page.screenshot({ path: `${OUT}/cli-kit-studio.png` });
await page.screenshot({ path: `${OUT}/cli-kit-studio-full.png`, fullPage: true });

// Scan all 24 loading states.
await page.getByTestId("bars-gallery").scrollIntoViewIfNeeded();
for (const name of [
  "smooth",
  "fade",
  "water",
  "bricks",
  "snake",
  "train",
  "domino",
  "zip",
  "mow",
  "lights",
  "fuse",
  "almost",
  "pacman",
  "classic",
  "pong",
  "decode",
  "fish",
  "hearts",
  "barcode",
  "battery",
  "disco",
  "bowling",
  "popcorn",
  "volume",
]) {
  await page.locator(`[data-bar="${name}"]`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(180);
}
await page.waitForTimeout(800);

// Fuse finale, then scrub popcorn/barcode and change width/speed.
await page.locator('[data-bar="fuse"]').click();
await page.getByTestId("inspector-view").scrollIntoViewIfNeeded();
await page.waitForTimeout(3500);
await page.locator('[data-bar="popcorn"]').click();
await page.getByTestId("inspector-progress").click();
await page.keyboard.press("Home");
await page.waitForTimeout(300);
for (let i = 0; i < 12; i += 1) {
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(90);
}
await page.locator('[data-bar="barcode"]').click();
await page.getByTestId("inspector-progress").click();
await page.keyboard.press("End");
await page.waitForTimeout(900);

await page.getByTestId("inspector-width").click();
for (let i = 0; i < 6; i += 1) await page.keyboard.press("ArrowRight");
await page.waitForTimeout(500);
const speedSlider = page.getByTestId("inspector-speed");
await speedSlider.scrollIntoViewIfNeeded();
await speedSlider.click();
await page.keyboard.press("End");
await page.waitForTimeout(900);

// Scan all 23 spinners and type a detail.
await page.getByTestId("spinners-gallery").scrollIntoViewIfNeeded();
for (const name of [
  "thinking",
  "searching",
  "reading",
  "writing",
  "installing",
  "compiling",
  "runningTests",
  "retrying",
  "thinkingDeeper",
  "waitingForYou",
  "deploying",
  "planning",
  "randomSelection",
  "streaming",
  "spinningUp",
  "undoing",
  "handingOff",
  "compacting",
  "reviewing",
  "connecting",
  "findingTheBug",
  "rateLimited",
  "done",
]) {
  await page.locator(`[data-spinner="${name}"]`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(160);
}
await page.locator('[data-spinner="searching"]').click();
await page.getByTestId("spinner-detail").click();
await page.keyboard.type("the docs", { delay: 80 });
await page.waitForTimeout(800);

// Snippet tabs and copy.
await page.getByTestId("snippet-panel").scrollIntoViewIfNeeded();
for (const tab of ["node", "python", "plop", "shell"]) {
  await page.getByTestId(`tab-${tab}`).click();
  await page.waitForTimeout(700);
}
await page.getByTestId("tab-node").click();
await page.getByTestId("copy-snippet").click();
await page.waitForTimeout(800);

// Edit and run the simulated agent run.
await page.getByTestId("run-builder").scrollIntoViewIfNeeded();
await page.getByRole("button", { name: /2\. spinner reading/ }).click();
await page.getByTestId("step-label").click();
await page.keyboard.press("Control+A");
await page.keyboard.type("src/app.ts", { delay: 50 });
await page.waitForTimeout(400);
await page.getByTestId("step-up").click();
await page.waitForTimeout(500);
await page.getByTestId("run-start").click();
await page.getByTestId("run-scrollback").scrollIntoViewIfNeeded();
await page.waitForTimeout(14000);

// Themes.
await page.getByTestId("theme-switch").scrollIntoViewIfNeeded();
for (const theme of ["Light", "Green phosphor", "Amber", "Dark"]) {
  await page.getByRole("radio", { name: theme }).click();
  await page.waitForTimeout(900);
}

await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/cli-kit-studio-end.png`, fullPage: true });

const video = page.video();
const videoPath = video ? await video.path() : null;
await page.close();
await context.close();
await browser.close();
if (videoPath) {
  copyFileSync(videoPath, `${OUT}/cli-kit-studio.webm`);
}
console.log("captured", OUT);
