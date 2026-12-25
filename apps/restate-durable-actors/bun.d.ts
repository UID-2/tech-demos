declare const Bun: {
  sleep(ms: number): Promise<void>;
  spawn(options: {
    cmd: string[];
    cwd?: string;
    env?: Record<string, string | undefined>;
    stdout?: "inherit" | "pipe";
    stderr?: "inherit" | "pipe";
  }): {
    pid: number;
    stdout: ReadableStream<Uint8Array> | null;
    stderr: ReadableStream<Uint8Array> | null;
    exited: Promise<number>;
    kill(signal?: string): void;
  };
  serve(options: {
    port: number;
    fetch: (request: Request) => Response | Promise<Response>;
  }): { port: number; stop(): void };
  write(path: string, data: Response | string | Uint8Array): Promise<number>;
};

interface ImportMeta {
  dir: string;
  main: boolean;
}
