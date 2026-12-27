import { chromium } from "playwright"

const base = process.env.CAPTURE_URL ?? "http://127.0.0.1:4173"
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome"

const browser = await chromium.launch({
  headless: true,
  executablePath: chrome,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
})

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto(base, { waitUntil: "domcontentloaded" })
await page.waitForTimeout(2500)

const result = await page.evaluate(() => {
  const canvas = document.createElement("canvas")
  const gl = canvas.getContext("webgl2")
  const dbg = gl?.getExtension("WEBGL_debug_renderer_info")
  return {
    webgl2: Boolean(gl),
    renderer: dbg && gl ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER) ?? null,
    glassReady: document.querySelectorAll("[data-glass-ready]").length,
    canvases: document.querySelectorAll("canvas").length,
    status: document.querySelector("[data-testid=status-line]")?.textContent ?? null,
  }
})

console.log(JSON.stringify(result, null, 2))
await page.screenshot({ path: "/tmp/lg-webgl-probe.png" })
await browser.close()
