import { existsSync } from "node:fs";
import { join } from "node:path";
import { omnigraphBinaryPresent, setupOmnigraph } from "./setup-omnigraph.ts";

const root = new URL("..", import.meta.url).pathname;
const forcedMock = (process.env.MODE ?? "").trim().toLowerCase() === "mock";

if (!forcedMock) {
  const localBin = join(root, ".omnigraph", "bin", "omnigraph");
  const present = existsSync(localBin) && (await omnigraphBinaryPresent());
  if (!present) {
    try {
      await setupOmnigraph();
    } catch (error) {
      console.error(
        `[omnigraph-agent-ledger] setup failed, starting in Mock if the CLI cannot run: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

const api = Bun.spawn({
  cmd: ["bun", "run", "server/index.ts"],
  cwd: root,
  env: { ...process.env, PORT: process.env.PORT ?? "3001" },
  stdout: "inherit",
  stderr: "inherit",
});

const vite = Bun.spawn({
  cmd: ["bun", "run", "vite", "--host", "127.0.0.1", "--port", "5173", "--strictPort"],
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
});

function shutdown(code = 0): void {
  api.kill();
  vite.kill();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const exited = await Promise.race([
  api.exited.then((code) => ({ name: "api", code })),
  vite.exited.then((code) => ({ name: "vite", code })),
]);

console.error(`[omnigraph-agent-ledger] ${exited.name} exited (${exited.code ?? "signal"})`);
shutdown(typeof exited.code === "number" ? exited.code : 1);
