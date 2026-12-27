const root = new URL("..", import.meta.url).pathname;

const api = Bun.spawn({
  cmd: ["bun", "run", "server/index.ts"],
  cwd: root,
  env: {
    ...process.env,
    PORT: process.env.PORT ?? "3001",
    OMEGA_TELEMETRY: "0",
    DO_NOT_TRACK: "1",
    OMEGA_FI_TRACING: "off",
  },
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

console.error(`[omega-agent-team] ${exited.name} exited (${exited.code ?? "signal"})`);
shutdown(typeof exited.code === "number" ? exited.code : 1);
