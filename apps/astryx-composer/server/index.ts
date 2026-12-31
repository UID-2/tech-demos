import { join } from "node:path";
import { createComposerApp } from "./app.ts";

const port = 4320;
const hostname = "127.0.0.1";
const staticDir = join(import.meta.dir, "..", "dist");

const app = createComposerApp({
  apiKey: process.env.OPENROUTER_API_KEY,
  model: process.env.ASTRYX_COMPOSER_MODEL,
  allowedPorts: [port],
  staticDir,
});

const server = Bun.serve({
  hostname,
  port,
  fetch: app.fetch,
});

console.log(`Astryx Composer: http://${hostname}:${server.port}`);

function shutdown(): void {
  server.stop();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
