import { join } from "node:path";
import { createDashboardApp } from "./app.ts";

const port = 4318;
const hostname = "127.0.0.1";
const staticDir = join(import.meta.dir, "..", "dist");

const app = createDashboardApp({
  modeValue: process.env.TAILNET_HQ_MODE,
  apiKey: process.env.TAILSCALE_API_KEY,
  allowedPorts: [port],
  staticDir,
});

await app.start();

const server = Bun.serve({
  hostname,
  port,
  fetch: app.fetch,
});

console.log(`Tailnet HQ production server at http://${hostname}:${server.port}`);

function shutdown(): void {
  app.stop();
  server.stop();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
