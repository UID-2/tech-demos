import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const root = new URL("..", import.meta.url).pathname;
const mediaDir = join(root, "docs", "media");
const base = process.env.LEDGER_URL ?? "http://127.0.0.1:5173";

await mkdir(mediaDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1400 },
  recordVideo: { dir: mediaDir, size: { width: 1440, height: 1400 } },
});
const page = await context.newPage();

async function waitIdle() {
  await page.waitForTimeout(2200);
}

await page.goto(base, { waitUntil: "networkidle" });
await page.getByTestId("mode-badge").waitFor();
await page.getByTestId("reset-ledger").click();
await page.getByTestId("start-agents").click();
await page.getByTestId("branch-agent/triage").waitFor();
await waitIdle();
await page.getByTestId("run-parallel").click();
await page.getByText("4. Finish run").first().waitFor({ timeout: 60_000 });
await waitIdle();

await page.getByTestId("branch-agent/triage").click();
await waitIdle();
await page.getByTestId("branch-agent/fixer").click();
await waitIdle();
await page.getByTestId("branch-agent/docs").click();
await waitIdle();
await page.getByTestId("branch-agent/triage").click();
await waitIdle();
await page.screenshot({ path: join(mediaDir, "screenshot.png"), fullPage: true });

await page.getByTestId("search-query").fill("timeout");
await page.getByTestId("search-run").click();
await page.getByText("Login timeout on mobile").first().waitFor();
await waitIdle();

await page.getByTestId("branch-main").click();
await page.getByTestId("search-run").click();
await waitIdle();

await page.getByTestId("preview-agent/triage").click();
await page.getByTestId("merge-result").waitFor();
await page.getByTestId("merge-agent/triage").click();
await waitIdle();
await page.getByTestId("merge-agent/fixer").click();
await waitIdle();
await page.getByTestId("merge-agent/docs").click();
await waitIdle();

await page.getByTestId("stage-conflict").click();
await page.getByTestId("merge-agent/fixer").click();
await waitIdle();
await page.getByTestId("merge-agent/docs").click();
await page.getByTestId("conflict-card").waitFor({ timeout: 15_000 });
await page.getByTestId("conflict-card").scrollIntoViewIfNeeded();
await page.waitForTimeout(3500);

const video = page.video();
await page.close();
if (video) {
  await video.saveAs(join(mediaDir, "demo.webm"));
}
await context.close();
await browser.close();
console.log(`Wrote ${join(mediaDir, "screenshot.png")} and demo.webm`);
