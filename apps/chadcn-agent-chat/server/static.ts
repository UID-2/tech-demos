import { extname, join, normalize, resolve, sep } from "node:path";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 4320;

export function contentTypeFor(filePath: string): string {
  return MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}

export function resolveDistPath(distDir: string, pathname: string): string | null {
  const decoded = decodeURIComponent(pathname);
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const resolved = resolve(distDir, normalize(relative));
  const root = resolve(distDir);
  if (resolved !== root && !resolved.startsWith(root + sep)) {
    return null;
  }
  return resolved;
}

export async function serveStatic(
  distDir: string,
  request: Request,
): Promise<Response> {
  const url = new URL(request.url);
  const filePath = resolveDistPath(distDir, url.pathname);
  if (!filePath) {
    return new Response("Forbidden", { status: 403 });
  }

  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return new Response("Not found", { status: 404 });
  }

  const stats = await file.stat();
  if (stats?.isDirectory()) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(file, {
    headers: {
      "content-type": contentTypeFor(filePath),
    },
  });
}

export function startStaticServer(options?: {
  distDir?: string;
  hostname?: string;
  port?: number;
}) {
  const distDir = options?.distDir ?? join(import.meta.dir, "..", "dist");
  const hostname = options?.hostname ?? DEFAULT_HOST;
  const port = options?.port ?? DEFAULT_PORT;

  return Bun.serve({
    hostname,
    port,
    fetch(request) {
      return serveStatic(distDir, request);
    },
  });
}

if (import.meta.main) {
  const server = startStaticServer();
  console.log(
    `chadcn Agent Chat production server at http://${server.hostname}:${server.port}`,
  );
}
