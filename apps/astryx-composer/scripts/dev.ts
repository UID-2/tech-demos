import { join } from "node:path";
import { createComposerApp } from "../server/app.ts";

const apiPort = 4320;
const vitePort = 5175;
const hostname = "127.0.0.1";
const root = join(import.meta.dir, "..");

const app = createComposerApp({
  apiKey: process.env.OPENROUTER_API_KEY,
  model: process.env.ASTRYX_COMPOSER_MODEL,
  allowedPorts: [apiPort, vitePort],
});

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

console.log(`Astryx Composer playground: http://${hostname}:${vitePort}`);

function shutdown(code = 0): void {
  api.stop();
  vite.kill();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const exitCode = await vite.exited;
console.error(`[astryx-composer] vite exited (${exitCode})`);
shutdown(exitCode);
