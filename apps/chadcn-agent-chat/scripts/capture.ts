import { mkdir, rename, stat } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Page } from "playwright";

const root = join(import.meta.dir, "..");
const mediaDir = join(root, "docs", "media");
const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:4320";

async function enableQtAccessibility(page: Page) {
  const frame = page.frameLocator('iframe[title="chadcn Agent Chat"]');
  await frame.locator("#gallery").waitFor({ timeout: 120_000 });
  await frame.locator("#status").waitFor({ state: "hidden", timeout: 120_000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const iframe = document.querySelector(
      'iframe[title="chadcn Agent Chat"]',
    ) as HTMLIFrameElement | null;
    const doc = iframe?.contentDocument;
    const host = doc?.getElementById("qt-shadow-container");
    const button = host?.shadowRoot?.querySelector(
      "button.hidden-visually-read-by-screen-reader",
    ) as HTMLButtonElement | null;
    button?.click();
  });
}

async function clickNamed(page: Page, name: string) {
  const frame = page.frameLocator('iframe[title="chadcn Agent Chat"]');
  const target = frame.getByRole("button", { name, exact: true });
  await target.waitFor({ timeout: 30_000 });
  const box = await target.boundingBox();
  if (!box) throw new Error(`No bounding box for ${name}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function waitForReply(page: Page, text: string) {
  await page.waitForFunction(
    (needle) => {
      const iframe = document.querySelector(
        'iframe[title="chadcn Agent Chat"]',
      ) as HTMLIFrameElement | null;
      const content = iframe?.contentDocument
        ?.getElementById("qt-shadow-container")
        ?.shadowRoot?.textContent;
      return Boolean(content?.includes(needle));
    },
    text,
    { timeout: 30_000 },
  );
}

await mkdir(mediaDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  channel: "chrome",
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: mediaDir, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();

await page.goto(base, { waitUntil: "domcontentloaded" });
await page.getByRole("heading", { name: "chadcn Agent Chat" }).waitFor();
await page.getByText("Simulated replies · no API key").waitFor();
await page.waitForTimeout(2000);
await enableQtAccessibility(page);
await page.waitForTimeout(3000);

await clickNamed(page, "Simulated agent");
await page.waitForTimeout(2500);

await clickNamed(page, "What is in this folder? Answer with a table.");
await page.waitForTimeout(400);
await page.keyboard.press("Enter");
await waitForReply(page, "simulated workspace");
await page.waitForTimeout(4000);

await page.screenshot({
  path: join(mediaDir, "agent-chat.png"),
  fullPage: false,
});

await clickNamed(page, "New chat");
await page.waitForTimeout(1200);
await clickNamed(page, "Simulated agent");
await page.waitForTimeout(1500);
await clickNamed(
  page,
  "Make a single-file HTML page called clock.html with an animated analogue clock.",
);
await page.waitForTimeout(400);
await page.keyboard.press("Enter");
await waitForReply(page, "sample program");
await page.waitForTimeout(5000);

await page.getByRole("button", { name: "Reload chat" }).click();
await enableQtAccessibility(page);
await page.waitForTimeout(3500);

await page.getByRole("button", { name: "Toggle shell theme" }).click();
await page.waitForTimeout(2500);
await page.getByRole("button", { name: "Toggle shell theme" }).click();
await page.waitForTimeout(2500);

const video = page.video();
await page.close();
if (video) {
  const rawPath = await video.path();
  const dest = join(mediaDir, "walkthrough.webm");
  await rename(rawPath, dest);
  const info = await stat(dest);
  console.log(`Wrote walkthrough.webm (${info.size} bytes)`);
}
await context.close();
await browser.close();
console.log(`Wrote ${join(mediaDir, "agent-chat.png")}`);
