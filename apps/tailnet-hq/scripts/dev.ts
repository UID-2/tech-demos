import { join } from "node:path";
import { createDashboardApp } from "../server/app.ts";

const apiPort = 4318;
const vitePort = 5173;
const hostname = "127.0.0.1";
const root = join(import.meta.dir, "..");

const app = createDashboardApp({
  modeValue: process.env.TAILNET_HQ_MODE,
  apiKey: process.env.TAILSCALE_API_KEY,
  allowedPorts: [apiPort, vitePort],
});

await app.start();

const api = Bun.serve({
  hostname,
  port: apiPort,
  fetch: app.fetch,
});

const vite = Bun.spawn({
  cmd: [
    "bun",
    "run",
    "vite",
    "--host",
    hostname,
    "--port",
    String(vitePort),
    "--strictPort",
  ],
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
});

console.log(`Tailnet HQ dashboard: http://${hostname}:${vitePort}`);

function shutdown(code = 0): void {
  app.stop();
  api.stop();
  vite.kill();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const exitCode = await vite.exited;
console.error(`[tailnet-hq] vite exited (${exitCode})`);
shutdown(exitCode);
