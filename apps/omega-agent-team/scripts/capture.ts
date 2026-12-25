import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = process.env.DEMO_URL ?? "http://127.0.0.1:5173";
const outDir = process.env.CAPTURE_DIR ?? "/opt/cursor/artifacts";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  recordVideo: { dir: outDir, size: { width: 1440, height: 1100 } },
});
const page = await context.newPage();
page.setDefaultTimeout(20_000);

await page.goto(base, { waitUntil: "networkidle" });
await page.getByTestId("mode-badge").waitFor();
await page.waitForTimeout(2500);

await page.getByTestId("run-team").click();
await page.getByTestId("accepted-cause").filter({ hasText: "d-4812" }).waitFor();
await page.getByTestId("rejection-reason").filter({ hasText: "after the first 500" }).waitFor();
await page.getByTestId("helper-team").filter({ hasText: "told why" }).waitFor();
await page.getByTestId("debugger-current").filter({ hasText: "agent.society.expanded" }).waitFor();
await page.waitForTimeout(3000);
await page.screenshot({ path: `${outDir}/omega_incident_team_final.png`, fullPage: true });

await page.getByTestId("debugger-prev").click();
await page.waitForTimeout(600);
await page.getByTestId("debugger-next").click();
await page.waitForTimeout(600);
await page.getByTestId("debugger-play").click();
await page.waitForTimeout(5000);
await page.getByTestId("debugger-play").click();
await page.waitForTimeout(800);

await page.getByTestId("run-crew").click();
await page.getByTestId("crew-result").filter({ hasText: "lookup_fact" }).waitFor();
await page.waitForTimeout(1500);

await page.getByTestId("store-memory").click();
await page.getByTestId("memory-state").filter({ hasText: "ada: Ada prefers aisle seats." }).waitFor();
await page.waitForTimeout(800);
await page.getByTestId("ask-ada").click();
await page.getByTestId("memories-recalled").filter({ hasText: "Ada prefers aisle seats." }).waitFor();
await page.waitForTimeout(1200);
await page.getByTestId("ask-bob").click();
await page.getByTestId("memories-recalled").filter({ hasText: "(none)" }).waitFor();
await page.waitForTimeout(1200);

await page.getByTestId("durable-submit").scrollIntoViewIfNeeded();
await page.getByTestId("durable-submit").click();
await page.getByTestId("durable-state").filter({ hasText: "Status: queued" }).waitFor();
await page.waitForTimeout(800);
await page.getByTestId("durable-start").click();
await page.getByTestId("durable-state").filter({ hasText: "Status: running" }).waitFor();
await page.waitForTimeout(1000);
await page.getByTestId("durable-crash").click();
await page.getByTestId("durable-state").filter({ hasText: "Worker alive: false" }).waitFor();
await page.getByTestId("durable-state").filter({ hasText: "Status: running" }).waitFor();
await page.waitForTimeout(1200);
await page.getByTestId("durable-recover").click();
await page.getByTestId("durable-state").filter({ hasText: "Status: succeeded" }).waitFor();
await page.getByTestId("durable-state").filter({ hasText: "recoveredAt:" }).waitFor();
await page.getByTestId("durable-state").scrollIntoViewIfNeeded();
await page.waitForTimeout(4000);

const video = page.video();
await context.close();
await browser.close();

if (!video) throw new Error("Playwright did not record a video");
const recorded = await video.path();
await Bun.write(`${outDir}/omega_incident_team_demo_walkthrough.webm`, Bun.file(recorded));
console.log(`screenshot ${outDir}/omega_incident_team_final.png`);
console.log(`video ${outDir}/omega_incident_team_demo_walkthrough.webm`);
