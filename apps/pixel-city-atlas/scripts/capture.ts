import { mkdir, rename, stat } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Page } from "playwright";

const root = join(import.meta.dir, "..");
const mediaDir = join(root, "docs", "media");
const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:4321/";

async function waitForCity(page: Page) {
  await page.waitForFunction(() => {
    const iframe = document.querySelector(
      'iframe[title="Pixel city"]',
    ) as HTMLIFrameElement | null;
    const overlay = Array.from(document.querySelectorAll("div")).some(
      (node) => node.textContent === "Drawing streets…" && node.className.includes("absolute"),
    );
    return Boolean(
      iframe?.contentWindow &&
        (iframe.contentWindow as unknown as { atlas?: unknown }).atlas &&
        !overlay,
    );
  }, { timeout: 30000 });
}

async function clickLandmark(page: Page) {
  const point = await page.evaluate(() => {
    const iframe = document.querySelector(
      'iframe[title="Pixel city"]',
    ) as HTMLIFrameElement;
    const win = iframe.contentWindow as unknown as {
      pixelMyBlock?: { shops: { id?: string; x0: number; x1: number; y0: number; y1: number }[] };
      PIXEL_MY_BLOCK_SHOPS?: { id?: string; x0: number; x1: number; y0: number; y1: number }[];
      atlas: { state: () => { L: number; T: number; W: number; H: number } };
    };
    const shops = win.pixelMyBlock?.shops ?? win.PIXEL_MY_BLOCK_SHOPS ?? [];
    const shop = shops.find((item) => item.id === "landmark") ?? shops[0];
    if (!shop) throw new Error("No shop recorded");
    const state = win.atlas.state();
    const canvas = iframe.contentDocument?.querySelector("canvas");
    if (!canvas) throw new Error("No canvas");
    const iframeRect = iframe.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const cx = (shop.x0 + shop.x1) / 2;
    const cy = (shop.y0 + shop.y1) / 2;
    return {
      x: iframeRect.left + rect.left + ((cx - state.L) * rect.width) / state.W,
      y: iframeRect.top + rect.top + ((cy - state.T) * rect.height) / state.H,
    };
  });
  await page.mouse.click(point.x, point.y);
}

await mkdir(mediaDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-gpu-sandbox"],
});

const screenshotContext = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const screenshotPage = await screenshotContext.newPage();
await screenshotPage.goto(base, { waitUntil: "networkidle" });
await screenshotPage.getByRole("heading", { name: "Pixel My Block" }).waitFor();
await waitForCity(screenshotPage);
await clickLandmark(screenshotPage);
await screenshotPage.getByTestId("shop-card").waitFor();
await screenshotPage.screenshot({
  path: join(mediaDir, "pixel-my-block.png"),
  fullPage: false,
});
await screenshotContext.close();

const videoContext = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: mediaDir, size: { width: 1280, height: 800 } },
});
const page = await videoContext.newPage();
await page.goto(base, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Pixel My Block" }).waitFor();
await waitForCity(page);
await page.waitForTimeout(2000);

const search = page.getByLabel("Neighborhood or landmark");
await search.click();
await search.fill("");
await search.type("Shibuya Crossing", { delay: 70 });
await page.getByRole("button", { name: "Show city" }).click();
await page.getByRole("heading", { name: "Shibuya Crossing" }).waitFor();
await waitForCity(page);
await page.waitForTimeout(1500);

await page.getByRole("button", { name: "Show street plan JSON" }).click();
await page.getByTestId("street-plan-json").waitFor();
await page.waitForTimeout(2000);

await page.getByRole("button", { name: "Follow commuter" }).click();
await page.waitForTimeout(3500);
await page.getByRole("button", { name: "Stop following" }).click();
await page.getByRole("button", { name: "Reset view" }).click();
await page.getByRole("button", { name: "Hide street plan JSON" }).click();
await page.waitForTimeout(800);

await clickLandmark(page);
try {
  await page.getByTestId("shop-card").waitFor({ timeout: 4000 });
} catch {
  await clickLandmark(page);
  await page.getByTestId("shop-card").waitFor({ timeout: 8000 });
}
await page.waitForTimeout(2000);

await page.getByText("Dusk", { exact: true }).click();
await page.waitForTimeout(2000);

await page.getByRole("button", { name: "Luna Cinema" }).click();
await waitForCity(page);
await page.waitForTimeout(2000);

await search.click();
await search.fill("");
await search.type("Atlantis Boardwalk", { delay: 60 });
await page.getByRole("button", { name: "Show city" }).click();
await waitForCity(page);
await page.getByText("The offline demo does not know that place.").waitFor();
await page.waitForTimeout(3500);

const video = page.video();
await page.close();
if (video) {
  const rawPath = await video.path();
  const dest = join(mediaDir, "walkthrough.webm");
  await rename(rawPath, dest);
  const info = await stat(dest);
  console.log(`Wrote walkthrough.webm (${info.size} bytes)`);
}
await videoContext.close();
await browser.close();
console.log(`Wrote ${join(mediaDir, "pixel-my-block.png")}`);
