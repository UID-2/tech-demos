import { mkdir } from "node:fs/promises"
import { resolve } from "node:path"
import { chromium, type Page } from "playwright"

const appRoot = resolve(import.meta.dir, "..")
const mediaDir = resolve(appRoot, "docs/media")
const artifactsDir = "/opt/cursor/artifacts"
const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:4173"
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome"

await mkdir(mediaDir, { recursive: true })
await mkdir(artifactsDir, { recursive: true })

async function glassState(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl2")
    const dbg = gl?.getExtension("WEBGL_debug_renderer_info")
    const month = document.querySelector('[aria-label="Launch at"] [role="spinbutton"][aria-label="month"], [role="spinbutton"]')
    return {
      webgl2: Boolean(gl),
      renderer:
        dbg && gl
          ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : gl
            ? String(gl.getParameter(gl.RENDERER))
            : null,
      glassReady: document.querySelectorAll("[data-glass-ready]").length,
      status: document.querySelector("[data-testid=status-line]")?.textContent ?? null,
      reel: document.querySelector(".deck-readout")?.textContent ?? null,
      month: month?.getAttribute("aria-valuetext") ?? null,
    }
  })
}

async function waitForGlass(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll("[data-glass-ready]").length > 0, null, {
    timeout: 20000,
  })
  await page.waitForTimeout(1200)
}

async function tap(page: Page, role: "radio" | "button" | "tab", name: string, xRatio = 0.5) {
  const locator = page.getByRole(role, { name, exact: true })
  await locator.waitFor({ state: "attached", timeout: 15000 })
  const box = await locator.boundingBox()
  if (!box) throw new Error(`No box for ${role} ${name}`)
  await page.mouse.click(box.x + box.width * xRatio, box.y + box.height / 2)
}

async function slideBoxes(page: Page) {
  return page.evaluate(() => {
    const thumb = document.querySelector('[data-glass-slide="thumb"]') as HTMLElement | null
    const host = thumb?.closest("[data-glass-host]") as HTMLElement | null
    const hostBox = host?.getBoundingClientRect()
    const thumbBox = thumb?.getBoundingClientRect()
    return {
      host: hostBox
        ? { x: hostBox.x, y: hostBox.y, width: hostBox.width, height: hostBox.height }
        : null,
      thumb: thumbBox
        ? { x: thumbBox.x, y: thumbBox.y, width: thumbBox.width, height: thumbBox.height }
        : null,
      value: host?.getAttribute("data-glass-value") ?? null,
      state: host?.getAttribute("data-state") ?? null,
    }
  })
}

async function pumpFrames(page: Page) {
  await page.screenshot({ path: "/tmp/lg-tick.png" })
}

async function waitUntil(page: Page, check: () => boolean, timeout: number, label: string) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await page.evaluate(check)) return
    await pumpFrames(page)
    await page.waitForTimeout(250)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function waitForSlideHome(page: Page) {
  await waitUntil(
    page,
    () => {
      const host = document.querySelector('[data-glass-slide="thumb"]')?.closest("[data-glass-host]")
      const value = Number(host?.getAttribute("data-glass-value") ?? "100")
      return host?.getAttribute("data-state") === "idle" && value <= 10
    },
    45000,
    "slide spring-back",
  )
  await page.waitForTimeout(400)
}

async function dragSlider(page: Page, fraction: number) {
  const boxes = await slideBoxes(page)
  if (!boxes.host || !boxes.thumb) throw new Error("Slide to launch slider missing")
  const y = boxes.thumb.y + boxes.thumb.height / 2
  const startX = boxes.thumb.x + boxes.thumb.width / 2
  const endX =
    fraction >= 1
      ? boxes.host.x + boxes.host.width - 12
      : boxes.host.x + Math.max(boxes.thumb.width, boxes.host.width * fraction)
  await page.mouse.move(startX, y)
  await page.mouse.down()
  const steps = 10
  for (let i = 1; i <= steps; i++) {
    const x = startX + ((endX - startX) * i) / steps
    await page.mouse.move(x, y)
    await page.evaluate(() => document.querySelector("[data-glass-slide='thumb']")?.getBoundingClientRect().x)
  }
  await page.screenshot({ path: "/tmp/lg-slide-drag.png" })
  await page.mouse.up()
  return slideBoxes(page)
}

const browser = await chromium.launch({
  headless: true,
  executablePath: chrome,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
})

const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: mediaDir, size: { width: 1280, height: 800 } },
})
const page = await context.newPage()
page.setDefaultTimeout(60000)
const consoleErrors: string[] = []
page.on("pageerror", (error) => consoleErrors.push(String(error)))
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text())
})

await page.goto(base, { waitUntil: "domcontentloaded" })
await waitForGlass(page)

const before = await glassState(page)
if (!before.webgl2 || before.glassReady < 1) {
  throw new Error(`WebGL2 glass missing: ${JSON.stringify(before)}`)
}

await page.screenshot({ path: resolve(mediaDir, "screenshot.png") })
await page.screenshot({ path: resolve(artifactsDir, "liquid_glass_v4_deck.png") })

await tap(page, "radio", "Scene")
await page.waitForTimeout(900)
await tap(page, "radio", "Grid")
await page.waitForTimeout(900)
await tap(page, "radio", "Mesh")
await page.waitForTimeout(700)

await tap(page, "radio", "Tinted")
await page.waitForTimeout(800)
await tap(page, "radio", "Clear")
await page.waitForTimeout(700)

await tap(page, "button", "Deploy", 0.32)
await waitUntil(page, () => document.body.innerText.includes("Deployed"), 45000, "Deployed")
await page.waitForTimeout(900)
await tap(page, "button", "Start over")
await page.waitForTimeout(800)

await tap(page, "radio", "Day")
await page.waitForTimeout(500)
await tap(page, "radio", "Month")
await page.waitForTimeout(500)
await tap(page, "radio", "Week")
await page.waitForTimeout(600)

await dragSlider(page, 0.45)
await page.waitForTimeout(800)
await waitForSlideHome(page)
const afterFullDrag = await dragSlider(page, 1)
console.log("afterFullDrag", afterFullDrag)
if (Number(afterFullDrag.value ?? "0") < 90) {
  await page.getByRole("slider", { name: "Slide to launch" }).focus()
  await page.keyboard.press("End")
}
await waitUntil(
  page,
  () => {
    const host = document.querySelector('[data-glass-slide="thumb"]')?.closest("[data-glass-host]")
    return (
      host?.getAttribute("data-glass-value") === "100" ||
      document.body.innerText.includes("Launched") ||
      document.body.innerText.includes("Launching")
    )
  },
  45000,
  "Launched",
)
await page.waitForTimeout(1600)
await page.screenshot({ path: "/tmp/lg-slide-launched.png" })

const reel = page.getByRole("group", { name: "Launch at" })
const reelBox = await reel.boundingBox()
if (reelBox) {
  const x = reelBox.x + reelBox.width * 0.28
  const y = reelBox.y + reelBox.height * 0.55
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 70, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(1200)
}

await tap(page, "button", "Notify")
await page.waitForTimeout(500)
await tap(page, "button", "Success")
await page.waitForTimeout(500)
await tap(page, "button", "Promise")
await page.waitForTimeout(1800)
const toastRegion = page.locator("[data-glass-ready]").last()
await toastRegion.click({ timeout: 2000 }).catch(() => undefined)
await page.mouse.click(1180, 700)
await page.waitForTimeout(800)

const activityTab = page.getByRole("tab", { name: "Activity" })
await tap(page, "tab", "Schedule")
await page.waitForTimeout(800)
await tap(page, "tab", "Activity")
await page.waitForTimeout(800)

const activityBox = await activityTab.boundingBox()
if (activityBox) {
  const y = activityBox.y + activityBox.height / 2
  await page.mouse.move(activityBox.x + activityBox.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(activityBox.x + activityBox.width + 70, y, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(900)
}
await tap(page, "tab", "Deck")
await page.waitForTimeout(800)

await page.keyboard.press("Tab")
await page.waitForTimeout(300)

const after = await glassState(page)
const video = page.video()
await context.close()
await browser.close()

if (video) {
  const recorded = await video.path()
  await Bun.write(resolve(mediaDir, "demo.webm"), Bun.file(recorded))
  await Bun.write(resolve(artifactsDir, "liquid_glass_v4_walkthrough.webm"), Bun.file(recorded))
}

const report = { before, after, consoleErrors }
await Bun.write(resolve(mediaDir, "capture-report.json"), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
if (!after.webgl2 || after.glassReady < 1) {
  throw new Error("Glass lost during capture")
}
