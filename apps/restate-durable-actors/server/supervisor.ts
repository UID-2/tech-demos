import { createConnection } from "node:net";
import { APP_ROOT } from "./paths.ts";

export type SupervisorEvents = {
  onRestart?: (info: { code: number | null; signal: string | null }) => void;
  onLog?: (line: string) => void;
};

async function waitForPort(port: number, timeoutMs: number): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await new Promise<boolean>((resolve) => {
      const socket = createConnection({ host: "127.0.0.1", port }, () => {
        socket.end();
        resolve(true);
      });
      socket.on("error", () => resolve(false));
    });
    if (ok) return;
    await Bun.sleep(100);
  }
  throw new Error(`worker port ${port} did not open`);
}

export class WorkerSupervisor {
  private child: ReturnType<typeof Bun.spawn> | undefined;
  private stopping = false;
  private restarting = false;
  readonly port: number;
  private readonly events: SupervisorEvents;

  constructor(port = 9080, events: SupervisorEvents = {}) {
    this.port = port;
    this.events = events;
  }

  pid(): number | undefined {
    return this.child?.pid;
  }

  async start(): Promise<void> {
    this.stopping = false;
    await this.spawnWorker();
  }

  async stop(): Promise<void> {
    this.stopping = true;
    if (this.child) {
      this.child.kill();
      await this.child.exited;
      this.child = undefined;
    }
  }

  killNow(): void {
    if (!this.child?.pid) return;
    try {
      process.kill(this.child.pid, "SIGKILL");
    } catch {
      this.child.kill();
    }
  }

  private async spawnWorker(): Promise<void> {
    const child = Bun.spawn({
      cmd: ["bun", "run", "server/worker.ts"],
      cwd: APP_ROOT,
      env: {
        ...process.env,
        PORT: String(this.port),
        ACTOR_CRASH: "exit",
      },
      stdout: "inherit",
      stderr: "inherit",
    });
    this.child = child;
    void child.exited.then((code) => {
      void this.handleExit(child, code);
    });
    await waitForPort(this.port, 15_000);
    this.events.onLog?.(`worker listening on ${this.port}`);
  }

  private async handleExit(child: ReturnType<typeof Bun.spawn>, code: number): Promise<void> {
    if (this.child !== child) return;
    this.child = undefined;
    if (this.stopping) return;
    if (this.restarting) return;
    this.restarting = true;
    this.events.onRestart?.({ code, signal: null });
    this.events.onLog?.("worker restarted");
    try {
      await Bun.sleep(150);
      if (!this.stopping) await this.spawnWorker();
    } finally {
      this.restarting = false;
    }
  }
}
