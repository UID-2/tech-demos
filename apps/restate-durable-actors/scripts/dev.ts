import { APP_ROOT } from "../server/paths.ts";

const control = Bun.spawn({
  cmd: ["bun", "run", "server/control.ts"],
  cwd: APP_ROOT,
  env: { ...process.env, CONTROL_PORT: process.env.CONTROL_PORT ?? "3001" },
  stdout: "inherit",
  stderr: "inherit",
});

const vite = Bun.spawn({
  cmd: ["bun", "run", "vite", "--host", "127.0.0.1", "--port", "5173", "--strictPort"],
  cwd: APP_ROOT,
  stdout: "inherit",
  stderr: "inherit",
});

function shutdown(code = 0): void {
  control.kill();
  vite.kill();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const exited = await Promise.race([
  control.exited.then((code) => ({ name: "control", code })),
  vite.exited.then((code) => ({ name: "vite", code })),
]);

console.error(`[restate-durable-actors] ${exited.name} exited (${exited.code ?? "signal"})`);
shutdown(typeof exited.code === "number" ? exited.code : 1);
