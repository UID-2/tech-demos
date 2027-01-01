import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";

const PINNED_COMMIT = "bd474ef161b18955574a7a60674da7ca4fe59f30";
const EXPECTED = {
  "vendor/pixel-city-atlas/LICENSE":
    "d946764d6cc179a6291bdb2bb2cdfff82b41a9a842c5013bea49a4eb1f692ca5",
  "vendor/pixel-city-atlas/references/cinema-plan.json":
    "0e05f21defe9e70b59923af7aee7d35bb38093ca3c98cb6d8d3eb16ebaff6bce",
  "vendor/pixel-city-atlas/references/cinema-example.js":
    "56ae1067601e4aa13d1b8575fd38c4a6b9ba697fd85adbf57f0d78680c48a5e7",
  "vendor/pixel-city-atlas/assets/studio/art.js":
    "18e1c760dfba0ad744f6293497b03f7edc485d55eee40bf4dd49ff589c2dcba5",
  "vendor/pixel-city-atlas/assets/studio/engine.js":
    "01ab100fc7099d4adf579cdcb08b336efb0d2b7a616a0b9341f0ea551580f509",
} as const;

type ManifestFile = {
  upstream: string;
  path: string;
  bytes: number;
  sha256: string;
};

type Manifest = {
  repository: string;
  commit: string;
  files: ManifestFile[];
};

const root = join(import.meta.dir, "..");

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

export async function checkVendor(appRoot = root): Promise<Manifest> {
  const manifest = JSON.parse(
    await readFile(join(appRoot, "vendor", "manifest.json"), "utf8"),
  ) as Manifest;
  if (manifest.commit !== PINNED_COMMIT) {
    throw new Error(`Manifest commit ${manifest.commit} does not match ${PINNED_COMMIT}`);
  }

  const vendorDir = join(appRoot, "vendor", "pixel-city-atlas");
  const onDisk = await walk(vendorDir);
  const listed = new Set(manifest.files.map((file) => file.path));

  for (const file of manifest.files) {
    const path = join(appRoot, file.path);
    const info = await stat(path);
    if (info.size !== file.bytes) {
      throw new Error(`${file.path} size ${info.size} != manifest ${file.bytes}`);
    }
    const hash = sha256(await readFile(path));
    if (hash !== file.sha256) {
      throw new Error(`${file.path} SHA-256 mismatch`);
    }
    const expected = EXPECTED[file.path as keyof typeof EXPECTED];
    if (expected && hash !== expected) {
      throw new Error(`${file.path} does not match the pinned SHA-256`);
    }
  }

  for (const path of onDisk) {
    const rel = relative(appRoot, path).replaceAll("\\", "/");
    if (!listed.has(rel)) {
      throw new Error(`Unlisted vendored file: ${rel}`);
    }
  }

  for (const [path, hash] of Object.entries(EXPECTED)) {
    const file = manifest.files.find((entry) => entry.path === path);
    if (!file || file.sha256 !== hash) {
      throw new Error(`Manifest is missing pinned hash for ${path}`);
    }
  }

  await stat(join(appRoot, "vendor/pixel-city-atlas/LICENSE"));
  await stat(join(appRoot, "vendor/pixel-city-atlas/assets/studio/NB3-LICENSES.txt"));
  await stat(join(appRoot, "public/licenses/LICENSE"));
  await stat(join(appRoot, "public/licenses/NB3-LICENSES.txt"));

  return manifest;
}

if (import.meta.main) {
  const manifest = await checkVendor();
  console.log(
    `Vendor check passed (${manifest.files.length} files, commit ${manifest.commit})`,
  );
}
