import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const PINNED_COMMIT = "bd474ef161b18955574a7a60674da7ca4fe59f30";
const REPO = "DanisFabric/pixel-city-atlas";
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${PINNED_COMMIT}/`;

const STUDIO_FILES = [
  "art.js",
  "pixel.js",
  "people.js",
  "trees.js",
  "buildings.js",
  "vehicles.js",
  "streets.js",
  "doors.js",
  "water.js",
  "depth.js",
  "wildlife.js",
  "cruise.js",
  "spill.js",
  "district.js",
  "scene.js",
  "world.js",
  "engine.js",
  "routes.js",
  "controls.js",
  "shell.html",
  "plan.json",
  "NB3-LICENSES.txt",
] as const;

const FILES: { upstream: string; local: string }[] = [
  { upstream: "LICENSE", local: "vendor/pixel-city-atlas/LICENSE" },
  ...STUDIO_FILES.map((name) => ({
    upstream: `assets/studio/${name}`,
    local: `vendor/pixel-city-atlas/assets/studio/${name}`,
  })),
  {
    upstream: "references/cinema-plan.json",
    local: "vendor/pixel-city-atlas/references/cinema-plan.json",
  },
  {
    upstream: "references/cinema-example.js",
    local: "vendor/pixel-city-atlas/references/cinema-example.js",
  },
];

const root = join(import.meta.dir, "..");

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

const files = [];
for (const file of FILES) {
  const data = await download(RAW_BASE + file.upstream);
  const dest = join(root, file.local);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, data);
  files.push({
    upstream: file.upstream,
    path: file.local,
    bytes: data.byteLength,
    sha256: sha256(data),
  });
  console.log(`${file.local} ${data.byteLength} ${sha256(data)}`);
}

const manifest = {
  repository: `https://github.com/${REPO}`,
  commit: PINNED_COMMIT,
  files,
};

await mkdir(join(root, "vendor"), { recursive: true });
await writeFile(
  join(root, "vendor", "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

const licensesDir = join(root, "public", "licenses");
await mkdir(licensesDir, { recursive: true });
for (const name of ["LICENSE", "NB3-LICENSES.txt"] as const) {
  const source =
    name === "LICENSE"
      ? join(root, "vendor/pixel-city-atlas/LICENSE")
      : join(root, "vendor/pixel-city-atlas/assets/studio/NB3-LICENSES.txt");
  const data = await Bun.file(source).arrayBuffer();
  await writeFile(join(licensesDir, name), new Uint8Array(data));
}

console.log(`Wrote vendor/manifest.json with ${files.length} files`);
