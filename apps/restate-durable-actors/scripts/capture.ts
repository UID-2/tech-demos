import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const ROOT = join(import.meta.dir, "..");
const MEDIA = join(ROOT, "docs/media");
const ARTIFACTS = "/opt/cursor/artifacts";
const BASE = process.env.DEMO_URL ?? "http://127.0.0.1:5173";

mkdirSync(MEDIA, { recursive: true });
mkdirSync(ARTIFACTS, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: MEDIA, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();

await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.getByTestId("mode-badge").waitFor();
await page.getByText("Real · Restate 1.8.2-actors").waitFor({ timeout: 20000 });
await page.getByTestId("reset").click();
await page.waitForTimeout(4000);

await page.getByLabel("Grid size").selectOption("12");
await page.getByLabel("Jobs per actor").selectOption("1");
await page.getByLabel("Step duration (ms)").fill("900");
await page.getByTestId("start-swarm").click();
await page.getByTestId("actor-a01").waitFor();
await page.waitForTimeout(1600);

await page.getByTestId("actor-a01").click();
await page.getByTestId("queue-table").waitFor();
await page.waitForTimeout(1000);
await page.getByRole("tab", { name: "Database" }).click();
await page.getByTestId("db-steps").waitFor();
await page.waitForTimeout(1200);

await page.getByTestId("crash-a01").click();
await page.getByTestId("actor-a01").getByText("skip").first().waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
await page.getByTestId("actor-a01").click();
await page.getByRole("tab", { name: "Database" }).click();
await page.screenshot({ path: join(MEDIA, "screenshot.png"), fullPage: true });
await page.screenshot({ path: join(ARTIFACTS, "restate_crash_resume_inspector.png"), fullPage: true });

await page.getByTestId("crash-wave").click();
await page.waitForTimeout(3500);
await page.getByTestId("actor-a03").click();
await page.getByRole("tab", { name: "Queue" }).click();
await page.waitForTimeout(1500);
await page.getByRole("tab", { name: "Database" }).click();
await page.waitForTimeout(4000);
await page.getByTestId("actor-a04").click();
await page.waitForTimeout(2500);

const video = page.video();
await context.close();
await browser.close();

if (!video) throw new Error("Playwright did not record a video");
const recorded = await video.path();
const demoPath = join(MEDIA, "demo.webm");
await Bun.write(demoPath, Bun.file(recorded));
await Bun.write(join(ARTIFACTS, "restate_durable_actors_crash_and_resume.webm"), Bun.file(recorded));
console.log(`screenshot ${join(MEDIA, "screenshot.png")}`);
console.log(`video ${demoPath}`);
