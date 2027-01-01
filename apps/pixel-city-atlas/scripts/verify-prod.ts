import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:4321/";
const outDir = join(import.meta.dir, "..", ".tmp");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--disable-gpu-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors: string[] = [];
const external: string[] = [];
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("request", (req) => {
  const url = req.url();
  if (
    !url.startsWith("http://127.0.0.1:4321") &&
    !url.startsWith("data:") &&
    !url.startsWith("blob:")
  ) {
    external.push(url);
  }
});

await page.goto(base, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Pixel My Block" }).waitFor();
await page.waitForFunction(() => {
  const iframe = document.querySelector('iframe[title="Pixel city"]') as HTMLIFrameElement | null;
  return Boolean(iframe?.contentWindow && (iframe.contentWindow as unknown as { atlas?: unknown }).atlas);
}, { timeout: 20000 });
await page.getByText("Drawing streets…").waitFor({ state: "hidden", timeout: 20000 });

const title = await page.locator("h2").first().textContent();
await page.screenshot({ path: join(outDir, "verify-empire.png") });

await page.getByText("Dusk", { exact: true }).click();
await page.waitForTimeout(400);
const duskMood = await page.evaluate(() => {
  const iframe = document.querySelector('iframe[title="Pixel city"]') as HTMLIFrameElement;
  return (iframe.contentWindow as unknown as { atlas: { state: () => { mood: number } } }).atlas.state()
    .mood;
});

await page.getByRole("button", { name: "Follow commuter" }).click();
await page.waitForTimeout(800);
const following = await page.evaluate(() => {
  const iframe = document.querySelector('iframe[title="Pixel city"]') as HTMLIFrameElement;
  return (iframe.contentWindow as unknown as { atlas: { state: () => { following: string | null } } }).atlas.state()
    .following;
});
await page.screenshot({ path: join(outDir, "verify-follow.png") });
await page.getByRole("button", { name: "Stop following" }).click();
await page.getByRole("button", { name: "Reset view" }).click();
await page.waitForTimeout(400);
const shopClicked = await page.evaluate(() => {
  const iframe = document.querySelector('iframe[title="Pixel city"]') as HTMLIFrameElement;
  const win = iframe.contentWindow as unknown as {
    pixelMyBlock?: { shops: { id?: string; x0: number; x1: number; y0: number; y1: number }[] };
    PIXEL_MY_BLOCK_SHOPS?: { id?: string; x0: number; x1: number; y0: number; y1: number }[];
    atlas: { state: () => { L: number; T: number; W: number; H: number; scale: number } };
  };
  const shops = win.pixelMyBlock?.shops ?? win.PIXEL_MY_BLOCK_SHOPS ?? [];
  const shop = shops.find((item) => item.id === "landmark") ?? shops[0];
  if (!shop) return { ok: false, reason: "no shops recorded", count: shops.length };
  const state = win.atlas.state();
  const canvas = iframe.contentDocument?.querySelector("canvas");
  if (!canvas) return { ok: false, reason: "no canvas", count: shops.length };
  const iframeRect = iframe.getBoundingClientRect();
  const rect = canvas.getBoundingClientRect();
  const cx = (shop.x0 + shop.x1) / 2;
  const cy = (shop.y0 + shop.y1) / 2;
  const x = iframeRect.left + rect.left + ((cx - state.L) * rect.width) / state.W;
  const y = iframeRect.top + rect.top + ((cy - state.T) * rect.height) / state.H;
  return { ok: true, x, y, count: shops.length, shop };
});

if (shopClicked.ok && shopClicked.x !== undefined && shopClicked.y !== undefined) {
  await page.mouse.click(shopClicked.x, shopClicked.y);
  await page.waitForTimeout(400);
}
const cardVisible = await page.getByTestId("shop-card").isVisible().catch(() => false);
await page.screenshot({ path: join(outDir, "verify-shop.png") });

await page.getByRole("button", { name: "Luna Cinema" }).click();
await page.waitForFunction(() => {
  const iframe = document.querySelector('iframe[title="Pixel city"]') as HTMLIFrameElement | null;
  return Boolean(iframe?.contentWindow && (iframe.contentWindow as unknown as { atlas?: unknown }).atlas);
}, { timeout: 20000 });
await page.waitForTimeout(500);
const lunaTitle = await page.locator("h2").first().textContent();
await page.screenshot({ path: join(outDir, "verify-luna.png") });

await browser.close();

const report = {
  title,
  duskMood,
  following,
  shopClicked,
  cardVisible,
  lunaTitle,
  errors,
  external,
};
console.log(JSON.stringify(report, null, 2));
if (errors.length) throw new Error(`console errors: ${errors.join("; ")}`);
if (external.length) throw new Error(`external requests: ${external.join("; ")}`);
if (duskMood !== 1) throw new Error("dusk toggle failed");
if (!following) throw new Error("follow commuter failed");
if (!cardVisible) throw new Error("shop card did not open from canvas click");
if (lunaTitle !== "Luna Street") throw new Error(`unexpected luna title ${lunaTitle}`);
