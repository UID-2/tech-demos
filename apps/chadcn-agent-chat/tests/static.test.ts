import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  resolveDistPath,
  serveStatic,
  startStaticServer,
} from "../server/static.ts";

const fixture = join(import.meta.dir, "..", ".tmp", "static-fixture");
await mkdir(join(fixture, "chadcn"), { recursive: true });
await writeFile(join(fixture, "index.html"), "<!doctype html><title>shell</title>");
await writeFile(join(fixture, "chadcn", "gallery.html"), "<!doctype html><title>gallery</title>");
await writeFile(
  join(fixture, "chadcn", "demo.wasm"),
  new Uint8Array([0x00, 0x61, 0x73, 0x6d]),
);

const server = startStaticServer({
  distDir: fixture,
  hostname: "127.0.0.1",
  port: 0,
});

afterAll(() => {
  server.stop(true);
});

describe("static server", () => {
  test("serves wasm as application/wasm", async () => {
    const response = await fetch(
      `http://127.0.0.1:${server.port}/chadcn/demo.wasm`,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/wasm");
  });

  test("serves gallery.html", async () => {
    const response = await fetch(
      `http://127.0.0.1:${server.port}/chadcn/gallery.html`,
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("gallery");
  });

  test("returns 404 for missing files", async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/missing.js`);
    expect(response.status).toBe(404);
  });

  test("rejects paths that escape dist", async () => {
    expect(resolveDistPath(fixture, "/../package.json")).toBeNull();
    expect(resolveDistPath(fixture, "/chadcn/../../package.json")).toBeNull();
    const escaped = await serveStatic(
      fixture,
      new Request("http://127.0.0.1/chadcn/gallery.html"),
    );
    expect(escaped.status).toBe(200);

    const curl = Bun.spawn(
      [
        "curl",
        "-sS",
        "-o",
        "-",
        "-w",
        "\n%{http_code}",
        "--path-as-is",
        `http://127.0.0.1:${server.port}/chadcn/../../package.json`,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    const output = await new Response(curl.stdout).text();
    const status = Number(output.trim().split("\n").at(-1));
    expect(status === 403 || status === 404).toBe(true);
    expect(output).not.toContain("chadcn-agent-chat");
  });
});
