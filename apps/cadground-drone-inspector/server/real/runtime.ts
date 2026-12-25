import { chromium, type Browser, type Page } from "playwright";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { CadgroundMcpClient, cadgroundCliPath } from "./mcp-client.ts";

export type RealRuntimeStatus = {
  available: boolean;
  starting: boolean;
  reason: string | null;
  version: string | null;
  port: number | null;
  browserConnected: boolean;
  sceneLoaded: boolean;
};

type Proc = ReturnType<typeof Bun.spawn>;

function findChrome(): string | undefined {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter((value): value is string => Boolean(value));
  return candidates.find((path) => existsSync(path));
}

async function freePort(start: number): Promise<number> {
  for (let port = start; port < start + 40; port++) {
    const open = await new Promise<boolean>((resolvePort) => {
      const server = createServer();
      server.once("error", () => resolvePort(false));
      server.listen(port, "127.0.0.1", () => {
        server.close(() => resolvePort(true));
      });
    });
    if (open) return port;
  }
  throw new Error(`No free port found starting at ${start}.`);
}

async function waitForHttp(url: string, timeoutMs: number): Promise<void> {
  const started = Date.now();
  let last = "no response";
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
      last = `HTTP ${res.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await Bun.sleep(250);
  }
  throw new Error(`CADground UI did not become ready at ${url}: ${last}`);
}

async function clickIfVisible(page: Page, name: string | RegExp): Promise<boolean> {
  const locator = page.getByRole("button", { name }).or(page.getByText(name, { exact: false }));
  try {
    const first = locator.first();
    if (await first.isVisible({ timeout: 1500 })) {
      await first.click({ timeout: 3000 });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export class CadgroundRuntime {
  status: RealRuntimeStatus = {
    available: false,
    starting: false,
    reason: "Real mode has not been checked yet.",
    version: null,
    port: null,
    browserConnected: false,
    sceneLoaded: false,
  };

  mcp: CadgroundMcpClient | null = null;
  scanPlyPath: string | null = null;

  private proc: Proc | null = null;
  private browser: Browser | null = null;
  private page: Page | null = null;
  private startPromise: Promise<void> | null = null;
  readonly appRoot: string;
  readonly dataDir: string;
  readonly cliPath: string;
  port = 0;
  hubPort = 0;

  constructor(appRoot: string) {
    this.appRoot = appRoot;
    this.dataDir = resolve(appRoot, ".cadground-data");
    this.cliPath = cadgroundCliPath(appRoot);
  }

  async ensureStarted(): Promise<RealRuntimeStatus> {
    if (this.status.available) return this.status;
    if (!this.startPromise) this.startPromise = this.startInternal();
    await this.startPromise;
    return this.status;
  }

  private async startInternal(): Promise<void> {
    this.status = { ...this.status, starting: true, reason: "Starting CADground runtime…" };
    try {
      if (!existsSync(this.cliPath)) {
        throw new Error("cadground@0.4.1 is not installed (missing node_modules/cadground).");
      }
      const versionProc = Bun.spawn({
        cmd: ["bun", this.cliPath, "--version"],
        stdout: "pipe",
        stderr: "pipe",
      });
      const version = (await new Response(versionProc.stdout).text()).trim();
      await versionProc.exited;
      this.status.version = version || "0.4.1";

      await mkdir(this.dataDir, { recursive: true });
      const requested = Number(process.env.CADGROUND_PORT ?? "5180");
      this.port = await freePort(Number.isFinite(requested) ? requested : 5180);
      this.hubPort = this.port + 1;
      this.status.port = this.port;

      this.proc = Bun.spawn({
        cmd: [
          "bun",
          this.cliPath,
          "start",
          "--no-open",
          "--port",
          String(this.port),
          "--hub-port",
          String(this.hubPort),
          "--data-dir",
          this.dataDir,
        ],
        cwd: this.appRoot,
        stdout: "pipe",
        stderr: "pipe",
        env: { ...process.env, CADGROUND_DATA_DIR: this.dataDir },
      });

      const ui = `http://127.0.0.1:${this.port}/`;
      await waitForHttp(ui, 45000);

      const chrome = findChrome();
      this.browser = await chromium.launch({
        headless: false,
        executablePath: chrome,
        args: [
          "--use-gl=swiftshader",
          "--enable-unsafe-swiftshader",
          "--ignore-gpu-blocklist",
          "--no-sandbox",
          "--disable-dev-shm-usage",
        ],
      });
      const context = await this.browser.newContext({ viewport: { width: 1400, height: 900 } });
      this.page = await context.newPage();
      await this.page.goto(ui, { waitUntil: "domcontentloaded", timeout: 30000 });
      await this.loadRoofDemo(this.page, ui);

      this.mcp = new CadgroundMcpClient({
        cliPath: this.cliPath,
        dataDir: this.dataDir,
        port: this.port,
        hubPort: this.hubPort,
      });
      await this.mcp.connect();

      const connected = await this.waitForBrowser(20000);
      if (!connected) {
        throw new Error("Renderer browser did not connect (list_workspaces browserConnected=false).");
      }
      this.status.browserConnected = true;

      const scene = await this.mcp.call("get_scene_state");
      const pointCount = readPointCount(scene.json);
      if (!pointCount) {
        throw new Error("Roof inspection scene is not loaded (get_scene_state reported no points).");
      }
      const preview = await this.mcp.call("take_picture", {
        width: 640,
        height: 360,
        view: "mesh-points",
      });
      const previewJson = preview.json && typeof preview.json === "object" ? (preview.json as Record<string, unknown>) : {};
      const geometry = previewJson.geometry && typeof previewJson.geometry === "object"
        ? (previewJson.geometry as Record<string, unknown>)
        : {};
      const scenePoints = geometry.scenePoints && typeof geometry.scenePoints === "object"
        ? (geometry.scenePoints as Record<string, unknown>)
        : {};
      if (typeof scenePoints.path === "string") this.scanPlyPath = scenePoints.path;
      this.status.sceneLoaded = true;
      this.status.available = true;
      this.status.starting = false;
      this.status.reason = null;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.status = {
        available: false,
        starting: false,
        reason: message,
        version: this.status.version,
        port: this.status.port,
        browserConnected: this.status.browserConnected,
        sceneLoaded: this.status.sceneLoaded,
      };
      await this.stop();
    }
  }

  private async loadRoofDemo(page: Page, ui: string): Promise<void> {
    const sceneUrl = `${ui}?workspace=default&scene=${encodeURIComponent("upload:project-demo-drone-roof-inspection")}`;
    await page.goto(sceneUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(1500);

    const labels = [
      /Preview of Roof inspection/i,
      /Roof inspection/i,
      /Use this demo/i,
      /Continue with this scene/i,
    ];
    for (const label of labels) {
      await clickIfVisible(page, label);
      await page.waitForTimeout(400);
    }
    await clickIfVisible(page, /Continue with this scene/i);
    await clickIfVisible(page, /Use this demo/i);

    const deadline = Date.now() + 25000;
    while (Date.now() < deadline) {
      const body = await page.locator("body").innerText().catch(() => "");
      if (/MCP ready/i.test(body) || /112,?952/.test(body) || /Roof inspection/i.test(body)) {
        await page.waitForTimeout(1200);
        return;
      }
      await page.waitForTimeout(500);
    }
  }

  private async waitForBrowser(timeoutMs: number): Promise<boolean> {
    if (!this.mcp) return false;
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      try {
        const result = await this.mcp.call("list_workspaces");
        if (workspaceConnected(result.json)) return true;
      } catch {
        // keep polling until timeout
      }
      await Bun.sleep(500);
    }
    return false;
  }

  async stop(): Promise<void> {
    try {
      await this.mcp?.close();
    } catch {
      // ignore
    }
    this.mcp = null;
    try {
      await this.page?.close();
    } catch {
      // ignore
    }
    try {
      await this.browser?.close();
    } catch {
      // ignore
    }
    this.page = null;
    this.browser = null;
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }
}

function workspaceConnected(json: unknown): boolean {
  if (!json || typeof json !== "object") return false;
  const workspaces = (json as { workspaces?: unknown }).workspaces;
  if (!Array.isArray(workspaces)) {
    return Boolean((json as { browserConnected?: boolean }).browserConnected);
  }
  return workspaces.some((item) => {
    if (!item || typeof item !== "object") return false;
    const row = item as { browserConnected?: boolean; browserCount?: number };
    return row.browserConnected === true || (row.browserCount ?? 0) > 0;
  });
}

function readPointCount(json: unknown): number {
  if (!json || typeof json !== "object") return 0;
  const cloud = (json as { pointCloud?: { pointCount?: number } }).pointCloud;
  return Number(cloud?.pointCount ?? 0);
}

let singleton: CadgroundRuntime | null = null;

export function getRuntime(appRoot: string): CadgroundRuntime {
  if (!singleton) singleton = new CadgroundRuntime(appRoot);
  return singleton;
}
