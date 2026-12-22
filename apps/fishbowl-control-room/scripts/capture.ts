import { chromium, type Page } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const mediaDir = join(root, "docs/media");
const baseUrl = process.env.CAPTURE_URL ?? "http://127.0.0.1:5173/";

mkdirSync(mediaDir, { recursive: true });

async function waitForDesk(page: Page) {
  await page.waitForSelector("fishbowl-delete");
  await page.waitForFunction(() => {
    const tags = [
      "fishbowl-switch",
      "fishbowl-stepper",
      "fishbowl-slider",
      "fishbowl-search",
      "fishbowl-tabs",
      "fishbowl-checkbox",
      "fishbowl-button",
      "fishbowl-progress",
      "fishbowl-delete",
    ];
    return tags.every((tag) => {
      const el = document.querySelector(tag);
      return Boolean(el?.shadowRoot?.querySelector("canvas") || el?.shadowRoot?.querySelector(".plain"));
    });
  }, undefined, { timeout: 30000 });
  await page.waitForTimeout(1500);
}

async function measureFps(page: Page): Promise<number> {
  return page.evaluate(() => {
    return new Promise<number>((resolve) => {
      let frames = 0;
      const start = performance.now();
      const tick = (now: number) => {
        frames += 1;
        if (now - start >= 2000) resolve(frames / ((now - start) / 1000));
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
}

async function holdDeleteUntilConfirm(page: Page) {
  const handle = page.locator("fishbowl-delete");
  await handle.scrollIntoViewIfNeeded();
  const box = await page.evaluate(() => {
    const el = document.querySelector("fishbowl-delete");
    const btn = el?.shadowRoot?.querySelector(".main") ?? el;
    const r = btn?.getBoundingClientRect();
    return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  });
  if (!box) throw new Error("delete control has no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForFunction(() => {
    const el = document.querySelector("fishbowl-delete") as HTMLElement & { gone?: boolean };
    return Boolean(el?.gone);
  }, undefined, { timeout: 90000 });
  await page.mouse.up();
}

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=gl",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--disable-gpu-sandbox",
  ],
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  recordVideo: { dir: mediaDir, size: { width: 1280, height: 900 } },
});
const page = await context.newPage();
page.on("pageerror", (err) => console.error("PAGEERROR", err.message));

await page.goto(baseUrl, { waitUntil: "networkidle" });
await waitForDesk(page);

const fps = await measureFps(page);
console.log(`measured fps: ${fps.toFixed(2)}`);

const webgl = await page.evaluate(() => {
  const canvas = document.createElement("canvas");
  const gl2 = Boolean(canvas.getContext("webgl2"));
  const tags = [
    "fishbowl-switch",
    "fishbowl-stepper",
    "fishbowl-slider",
    "fishbowl-search",
    "fishbowl-tabs",
    "fishbowl-checkbox",
    "fishbowl-button",
    "fishbowl-progress",
    "fishbowl-delete",
  ];
  const live = tags.map((tag) => {
    const els = [...document.querySelectorAll(tag)];
    return {
      tag,
      count: els.length,
      live: els.every((el) => Boolean(el.shadowRoot?.querySelector("canvas") && el.shadowRoot.querySelector(".live"))),
    };
  });
  return { gl2, live };
});
console.log("webgl", JSON.stringify(webgl));

// Screenshot setup: tick two care items so the log and progress show activity.
await page.locator("fishbowl-checkbox").nth(1).click();
await page.locator("fishbowl-checkbox").nth(2).click();
await page.waitForTimeout(800);
await page.screenshot({ path: join(mediaDir, "screenshot.png"), fullPage: true });

// Video sequence from current desk: lights, slider, stepper, tabs, search, care, feed, delete/undo.
const lights = page.locator("fishbowl-switch");
await lights.scrollIntoViewIfNeeded();
await lights.click();
await page.waitForTimeout(900);
await lights.click();
await page.waitForTimeout(900);

const slider = page.locator("fishbowl-slider");
await slider.scrollIntoViewIfNeeded();
const sliderBox = await slider.boundingBox();
if (!sliderBox) throw new Error("slider has no box");
await page.mouse.move(sliderBox.x + sliderBox.width * 0.35, sliderBox.y + sliderBox.height * 0.45);
await page.mouse.down();
await page.mouse.move(sliderBox.x + sliderBox.width * 0.82, sliderBox.y + sliderBox.height * 0.45, { steps: 18 });
await page.mouse.up();
await page.waitForTimeout(700);

const stepper = page.locator("fishbowl-stepper");
await stepper.scrollIntoViewIfNeeded();
await stepper.locator("button[aria-label='Add one']").click();
await page.waitForTimeout(800);
await stepper.locator("button[aria-label='Take one out']").click();
await page.waitForTimeout(800);

const tabs = page.locator("fishbowl-tabs");
await tabs.scrollIntoViewIfNeeded();
await tabs.locator("[role=tab]").nth(1).click();
await page.waitForTimeout(900);
await tabs.locator("[role=tab]").nth(2).click();
await page.waitForTimeout(900);
await tabs.locator("[role=tab]").nth(0).click();
await page.waitForTimeout(700);

const search = page.locator("fishbowl-search");
await search.scrollIntoViewIfNeeded();
await search.locator("input").click();
await page.keyboard.type("kelp", { delay: 80 });
await page.waitForTimeout(500);
await page.locator("[data-catalog] button").first().click();
await page.waitForTimeout(800);

await page.locator("fishbowl-checkbox").nth(0).scrollIntoViewIfNeeded();
if (!(await page.evaluate(() => (document.querySelector("fishbowl-checkbox") as HTMLElement & { checked?: boolean }).checked))) {
  await page.locator("fishbowl-checkbox").nth(0).click();
}
await page.waitForTimeout(600);

const feedDone = page.evaluate(() => {
  return new Promise<boolean>((resolve) => {
    const el = document.querySelector("fishbowl-button");
    const timer = window.setTimeout(() => resolve(false), 30000);
    el?.addEventListener(
      "done",
      () => {
        window.clearTimeout(timer);
        resolve(true);
      },
      { once: true },
    );
  });
});
await page.locator("fishbowl-button").scrollIntoViewIfNeeded();
await page.locator("fishbowl-button").click();
const doneFired = await feedDone;
console.log(`done fired: ${doneFired}`);
await page.waitForTimeout(800);

const completeFired = await page.evaluate(() => {
  return new Promise<boolean>((resolve) => {
    const log = document.querySelector("[data-event-log]")?.textContent ?? "";
    if (log.includes("complete")) {
      resolve(true);
      return;
    }
    const el = document.querySelector("fishbowl-progress");
    const timer = window.setTimeout(() => resolve(false), 30000);
    el?.addEventListener(
      "complete",
      () => {
        window.clearTimeout(timer);
        resolve(true);
      },
      { once: true },
    );
  });
});
console.log(`complete fired: ${completeFired}`);

await holdDeleteUntilConfirm(page);
await page.waitForTimeout(800);
const undo = page.locator("fishbowl-delete").locator("text=Undo");
await undo.click();
await page.waitForTimeout(1200);

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto(baseUrl, { waitUntil: "networkidle" });
await waitForDesk(mobile);
const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
console.log(`mobile sideways scroll: ${overflow}`);
await mobile.close();

await context.close();
await browser.close();

const recorded = readdirSync(mediaDir)
  .filter((name) => name.endsWith(".webm") && name !== "demo.webm" && name !== "demo-raw.webm")
  .map((name) => join(mediaDir, name));
if (recorded[0]) {
  renameSync(recorded[0], join(mediaDir, "demo-raw.webm"));
}
console.log("wrote", join(mediaDir, "screenshot.png"), recorded[0] ?? "no video");
