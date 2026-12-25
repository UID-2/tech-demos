import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const root = new URL("..", import.meta.url).pathname;
const mediaDir = join(root, "docs/media");
const artifactsDir = "/opt/cursor/artifacts";
await mkdir(mediaDir, { recursive: true });
await mkdir(artifactsDir, { recursive: true });

const baseUrl = process.env.CAPTURE_URL ?? "http://127.0.0.1:5173";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: "/tmp/gemini-decisions-video", size: { width: 1280, height: 800 } },
});
const page = await context.newPage();
const routeCard = () => page.locator('[data-testid="verdict-card"][data-question-key="route"]');

let recorded = "";
try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByTestId("mode-badge").waitFor();
  const badge = await page.getByTestId("mode-badge").innerText();
  if (!badge.includes("Mock")) throw new Error(`Expected Mock mode, saw: ${badge}`);
  await page.waitForTimeout(1500);

  await page.getByTestId("sample-bug-screenshot").click();
  await page.getByTestId("current-item").waitFor();
  await page.getByTestId("current-item").scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  await page.getByTestId("run-button").click();
  await page.getByTestId("verdict-summary").waitFor();
  await routeCard().waitFor();
  const bugRoute = await routeCard().innerText();
  if (!bugRoute.toLowerCase().includes("bug")) throw new Error(`Bug sample did not route to bug: ${bugRoute}`);
  await page.getByTestId("verdict-summary").scrollIntoViewIfNeeded();
  await page.waitForTimeout(4500);
  await page.screenshot({ path: join(mediaDir, "screenshot.png"), fullPage: true });
  await page.screenshot({ path: join(artifactsDir, "gemini-decisions-triage.png"), fullPage: true });

  const option = page.getByTestId("option-q-route-bug");
  await option.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(1200);
  await option.click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("A crash, stack trace, or broken export.", { delay: 55 });
  await page.waitForTimeout(2000);
  await page.getByTestId("run-button").click();
  await routeCard().waitFor();
  const editedRoute = await routeCard().innerText();
  if (editedRoute === bugRoute) throw new Error("Editing the route rubric did not change the verdict card.");
  await page.getByTestId("verdict-summary").scrollIntoViewIfNeeded();
  await page.waitForTimeout(4000);

  await page.getByTestId("sample-invoice").scrollIntoViewIfNeeded();
  await page.getByTestId("sample-invoice").click();
  await page.getByTestId("current-item").waitFor();
  await page.getByTestId("current-item").scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);
  await page.getByTestId("run-button").click();
  await routeCard().waitFor();
  const invoiceRoute = await routeCard().innerText();
  if (!invoiceRoute.toLowerCase().includes("billing")) {
    throw new Error(`Invoice sample did not route to billing: ${invoiceRoute}`);
  }
  await page.getByTestId("verdict-summary").scrollIntoViewIfNeeded();
  await page.waitForTimeout(4000);
} finally {
  const video = page.video();
  await context.close();
  await browser.close();
  if (video) recorded = await video.path();
}
if (!recorded) throw new Error("Playwright did not record a video.");
const demoPath = join(mediaDir, "demo.webm");
const artifactPath = join(artifactsDir, "gemini-decisions-triage-demo.webm");
const compress = Bun.spawn({
  cmd: ["ffmpeg", "-y", "-i", recorded, "-an", "-c:v", "libvpx-vp9", "-b:v", "500k", "-crf", "36", demoPath],
  stdout: "pipe",
  stderr: "pipe",
});
const code = await compress.exited;
if (code !== 0) {
  const stderr = await new Response(compress.stderr).text();
  throw new Error(`ffmpeg failed to compress the video: ${stderr.slice(-500)}`);
}
await Bun.write(artifactPath, Bun.file(demoPath));
const demo = Bun.file(demoPath);
const shot = Bun.file(join(mediaDir, "screenshot.png"));
console.log(`[gemini-decisions-triage] screenshot ${shot.size} bytes, video ${demo.size} bytes`);
