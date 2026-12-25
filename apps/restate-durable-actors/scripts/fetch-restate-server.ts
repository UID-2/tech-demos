import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { arch } from "node:os";
import { join } from "node:path";
import {
  PINNED_INDEX_DIGEST,
  assertSha256,
  pinnedBinaryDigest,
  pinnedLayerDigests,
  pinnedManifestDigest,
  sha256Digest,
} from "./digest.ts";

const IMAGE = "restatedev/restate";
const TAG = "1.8.2-actors";
const ROOT = join(import.meta.dir, "..");
export const RESTATE_DIR = join(ROOT, ".restate");
export const CACHED_BINARY = join(RESTATE_DIR, "restate-server");

type ManifestList = {
  manifests?: Array<{
    digest: string;
    platform?: { architecture?: string; os?: string; variant?: string };
  }>;
  layers?: Array<{ digest: string; mediaType?: string }>;
};

function machineArch(): "amd64" | "arm64" {
  const value = arch();
  if (value === "x64") return "amd64";
  if (value === "arm64") return "arm64";
  throw new Error(`unsupported architecture: ${value}`);
}

async function run(cmd: string[], cwd?: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const proc = Bun.spawn({
    cmd,
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { code, stdout, stderr };
}

function hashFile(path: string): string {
  return sha256Digest(readFileSync(path));
}

function assertPinnedBinary(path: string): void {
  const expected = pinnedBinaryDigest(machineArch());
  if (!expected) return;
  const actual = hashFile(path);
  if (actual !== expected) {
    throw new Error(`restate-server SHA-256 mismatch: expected ${expected}, got ${actual}`);
  }
}

async function binaryWorks(path: string): Promise<boolean> {
  if (!existsSync(path)) return false;
  try {
    assertPinnedBinary(path);
    const result = await run([path, "--version"]);
    return result.code === 0 && /restate-server/i.test(`${result.stdout} ${result.stderr}`);
  } catch (error) {
    if (error instanceof Error && /SHA-256 mismatch/.test(error.message)) throw error;
    return false;
  }
}

async function ghcrToken(): Promise<string> {
  const response = await fetch(`https://ghcr.io/token?scope=repository:${IMAGE}:pull`);
  if (!response.ok) {
    throw new Error(`GHCR token request failed: ${response.status}`);
  }
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error("GHCR token response had no token");
  return body.token;
}

async function ghcrBytes(token: string, path: string, accept: string): Promise<Uint8Array> {
  const response = await fetch(`https://ghcr.io/v2/${IMAGE}/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: accept,
    },
  });
  if (!response.ok) {
    throw new Error(`GHCR ${path} failed: ${response.status} ${await response.text()}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

async function ghcrJson(token: string, path: string, accept: string, expectedDigest: string): Promise<ManifestList> {
  const bytes = await ghcrBytes(token, path, accept);
  assertSha256(bytes, expectedDigest, `GHCR ${path}`);
  return JSON.parse(new TextDecoder().decode(bytes)) as ManifestList;
}

async function downloadBlob(token: string, digest: string, dest: string): Promise<void> {
  const bytes = await ghcrBytes(token, `blobs/${digest}`, "application/octet-stream");
  assertSha256(bytes, digest, `GHCR blob ${digest}`);
  await Bun.write(dest, bytes);
}

function findBinary(dir: string): string | undefined {
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.name === "restate-server") return path;
    }
  }
  return undefined;
}

async function extractFromDocker(): Promise<string> {
  mkdirSync(RESTATE_DIR, { recursive: true });
  const created = await run(["docker", "create", `ghcr.io/${IMAGE}:${TAG}`]);
  if (created.code !== 0) {
    throw new Error(`docker create failed: ${created.stderr || created.stdout}`);
  }
  const containerId = created.stdout.trim();
  try {
    const copied = await run(["docker", "cp", `${containerId}:/usr/local/bin/restate-server`, CACHED_BINARY]);
    if (copied.code !== 0) {
      throw new Error(`docker cp failed: ${copied.stderr || copied.stdout}`);
    }
  } finally {
    await run(["docker", "rm", "-f", containerId]);
  }
  chmodSync(CACHED_BINARY, 0o755);
  assertPinnedBinary(CACHED_BINARY);
  return CACHED_BINARY;
}

async function extractFromGhcr(): Promise<string> {
  mkdirSync(RESTATE_DIR, { recursive: true });
  const work = join(RESTATE_DIR, "download");
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });

  const token = await ghcrToken();
  const index = await ghcrJson(
    token,
    `manifests/${TAG}`,
    [
      "application/vnd.oci.image.index.v1+json",
      "application/vnd.docker.distribution.manifest.list.v2+json",
      "application/vnd.oci.image.manifest.v1+json",
      "application/vnd.docker.distribution.manifest.v2+json",
    ].join(", "),
    PINNED_INDEX_DIGEST,
  );

  const wanted = machineArch();
  let image = index;
  if (index.manifests?.length) {
    const match = index.manifests.find(
      (item) => item.platform?.os === "linux" && item.platform?.architecture === wanted,
    );
    if (!match) throw new Error(`no GHCR manifest for linux/${wanted}`);
    const expectedManifest = pinnedManifestDigest(wanted);
    if (match.digest !== expectedManifest) {
      throw new Error(
        `GHCR manifest digest mismatch for linux/${wanted}: expected ${expectedManifest}, got ${match.digest}`,
      );
    }
    image = await ghcrJson(
      token,
      `manifests/${match.digest}`,
      "application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json",
      expectedManifest,
    );
  }

  if (!image.layers?.length) throw new Error("GHCR image manifest had no layers");
  const expectedLayers = pinnedLayerDigests(wanted);
  const actualLayers = image.layers.map((layer) => layer.digest);
  if (actualLayers.length !== expectedLayers.length || actualLayers.some((digest, i) => digest !== expectedLayers[i])) {
    throw new Error(
      `GHCR layer digest mismatch for linux/${wanted}: expected ${expectedLayers.join(", ")}, got ${actualLayers.join(", ")}`,
    );
  }

  for (const [i, layer] of image.layers.entries()) {
    const blobName = `layer-${i}-${layer.digest.replace(":", "_")}.tar.gz`;
    const blobPath = join(work, blobName);
    console.log(`[fetch-restate-server] downloading layer ${i + 1}/${image.layers.length}`);
    await downloadBlob(token, layer.digest, blobPath);
    const extractDir = join(work, `layer-${i}`);
    mkdirSync(extractDir, { recursive: true });
    const extracted = await run(["tar", "-xzf", `./${blobName}`, "-C", extractDir], work);
    if (extracted.code !== 0) {
      throw new Error(`tar extract failed: ${extracted.stderr || extracted.stdout}`);
    }
    const found = findBinary(extractDir);
    if (found) {
      assertPinnedBinary(found);
      renameSync(found, CACHED_BINARY);
      chmodSync(CACHED_BINARY, 0o755);
      assertPinnedBinary(CACHED_BINARY);
      rmSync(work, { recursive: true, force: true });
      return CACHED_BINARY;
    }
  }

  throw new Error("restate-server was not found in the GHCR image layers");
}

export async function fetchRestateServer(): Promise<string> {
  const fromEnv = process.env.RESTATE_SERVER?.trim();
  if (fromEnv) {
    if (!(await binaryWorks(fromEnv))) {
      throw new Error(`RESTATE_SERVER is set but ${fromEnv} did not run`);
    }
    return fromEnv;
  }

  if (existsSync(CACHED_BINARY)) {
    assertPinnedBinary(CACHED_BINARY);
    if (await binaryWorks(CACHED_BINARY)) return CACHED_BINARY;
  }

  const docker = await run(["bash", "-lc", "command -v docker"]);
  if (docker.code === 0 && docker.stdout.trim()) {
    try {
      const path = await extractFromDocker();
      if (await binaryWorks(path)) return path;
    } catch (error) {
      console.warn(`[fetch-restate-server] docker extract failed: ${error instanceof Error ? error.message : error}`);
    }
  }

  const path = await extractFromGhcr();
  if (!(await binaryWorks(path))) {
    throw new Error("downloaded restate-server did not run");
  }
  const size = statSync(path).size;
  console.log(`[fetch-restate-server] cached ${path} (${Math.round(size / 1024 / 1024)} MB)`);
  return path;
}

if (import.meta.main) {
  const path = await fetchRestateServer();
  const version = await run([path, "--version"]);
  console.log(version.stdout.trim() || version.stderr.trim());
  console.log(path);
}
