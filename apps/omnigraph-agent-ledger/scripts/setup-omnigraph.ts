import { createHash } from "node:crypto";
import { chmod, mkdir, mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const VERSION = "v0.18.1";
const RELEASE_BASE = `https://github.com/ModernRelay/omnigraph/releases/download/${VERSION}`;

const ARCHIVES = {
  x64: {
    file: "omnigraph-linux-x86_64.tar.gz",
    sha256: "72a5e244b73a593c09d44aeb7e66812d8acbf9d76a32b03e2b10a36df539a10c",
  },
  arm64: {
    file: "omnigraph-linux-arm64.tar.gz",
    sha256: "7974ba474c7f0e819e7e1a999d2d158d338327a1e5da299cf77bc8c84f10478d",
  },
} as const;

const appRoot = new URL("..", import.meta.url).pathname;
const binDir = join(appRoot, ".omnigraph", "bin");
const binPath = join(binDir, "omnigraph");

export function pinnedArchive(arch = process.arch): {
  file: string;
  sha256: string;
} {
  if (arch === "x64") return ARCHIVES.x64;
  if (arch === "arm64") return ARCHIVES.arm64;
  throw new Error(`Unsupported architecture ${arch}; Omnigraph ships Linux x86_64 and arm64 binaries.`);
}

async function sha256File(path: string): Promise<string> {
  const hasher = createHash("sha256");
  hasher.update(Buffer.from(await Bun.file(path).arrayBuffer()));
  return hasher.digest("hex");
}

async function binaryWorks(path: string): Promise<string | null> {
  try {
    const proc = Bun.spawn({
      cmd: [path, "version"],
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    if (code !== 0) return null;
    const text = `${stdout}\n${stderr}`.trim();
    return text || null;
  } catch {
    return null;
  }
}

async function findExtractedBinary(dir: string): Promise<string | null> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await findExtractedBinary(path);
      if (nested) return nested;
    } else if (entry.name === "omnigraph") {
      return path;
    }
  }
  return null;
}

export async function setupOmnigraph(options?: { force?: boolean }): Promise<{
  bin: string;
  version: string;
}> {
  if (process.platform !== "linux") {
    throw new Error(`Omnigraph setup supports Linux only (got ${process.platform}).`);
  }

  if (!options?.force) {
    const existing = await binaryWorks(binPath);
    if (existing) {
      return { bin: binPath, version: existing };
    }
  }

  const archive = pinnedArchive();
  await mkdir(binDir, { recursive: true });
  const work = await mkdtemp(join(tmpdir(), "omnigraph-setup-"));
  const archivePath = join(work, archive.file);

  try {
    console.log(`[setup-omnigraph] downloading ${archive.file} (${VERSION})`);
    const response = await fetch(`${RELEASE_BASE}/${archive.file}`);
    if (!response.ok) {
      throw new Error(`Download failed: HTTP ${response.status} for ${archive.file}`);
    }
    await Bun.write(archivePath, response);

    const digest = await sha256File(archivePath);
    if (digest !== archive.sha256) {
      throw new Error(
        `Checksum mismatch for ${archive.file}: expected ${archive.sha256}, got ${digest}`,
      );
    }
    console.log(`[setup-omnigraph] SHA-256 verified`);

    const extract = Bun.spawn({
      cmd: ["tar", "-xzf", archivePath, "-C", work],
      stdout: "inherit",
      stderr: "inherit",
    });
    const extractCode = await extract.exited;
    if (extractCode !== 0) {
      throw new Error(`Failed to extract ${archive.file}`);
    }

    const extracted = await findExtractedBinary(work);
    if (!extracted) {
      throw new Error(`Archive ${archive.file} did not contain an omnigraph binary`);
    }

    await Bun.write(binPath, Buffer.from(await Bun.file(extracted).arrayBuffer()));
    await chmod(binPath, 0o755);

    const version = await binaryWorks(binPath);
    if (!version) {
      throw new Error("Extracted omnigraph binary failed `omnigraph version`");
    }
    console.log(`[setup-omnigraph] ${version}`);
    return { bin: binPath, version };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export async function omnigraphBinaryPresent(): Promise<boolean> {
  try {
    const info = await stat(binPath);
    if (!info.isFile()) return false;
  } catch {
    return false;
  }
  return (await binaryWorks(binPath)) !== null;
}

if (import.meta.main) {
  try {
    const result = await setupOmnigraph();
    console.log(result.version);
  } catch (error) {
    console.error(`[setup-omnigraph] ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
