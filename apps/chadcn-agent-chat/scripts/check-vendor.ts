import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import {
  EXPECTED_JS_SHA256,
  EXPECTED_LOADER_SHA256,
  EXPECTED_WASM_SHA256,
  MAX_FILE_BYTES,
  MAX_TOTAL_BYTES,
  PINNED_COMMIT,
  REQUIRED_LICENSE_FILES,
  WASM_MAGIC,
  isVendorManifest,
  type VendorManifest,
} from "../src/lib/vendor-manifest.ts";

const root = join(import.meta.dir, "..");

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

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

export async function checkVendor(appRoot = root): Promise<VendorManifest> {
  const manifestPath = join(appRoot, "vendor", "chadcn-manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
  if (!isVendorManifest(manifest)) {
    throw new Error("vendor/chadcn-manifest.json is missing or invalid");
  }
  if (manifest.upstream.commit !== PINNED_COMMIT) {
    throw new Error(
      `Manifest commit ${manifest.upstream.commit} does not match ${PINNED_COMMIT}`,
    );
  }

  const chadcnDir = join(appRoot, "public", "chadcn");
  const onDisk = await walk(chadcnDir);
  if (onDisk.some((path) => path.endsWith("ftlc.wasm"))) {
    throw new Error("dist/ftlc.wasm must not be vendored");
  }

  let total = 0;
  for (const file of manifest.files) {
    const path = join(appRoot, file.path);
    const info = await stat(path);
    if (!info.isFile()) throw new Error(`${file.path} is not a file`);
    if (info.size !== file.bytes) {
      throw new Error(`${file.path} size ${info.size} != manifest ${file.bytes}`);
    }
    if (info.size > MAX_FILE_BYTES) {
      throw new Error(`${file.path} exceeds the 50 MB file limit`);
    }
    const data = await readFile(path);
    const hash = sha256(data);
    if (hash !== file.sha256) {
      throw new Error(`${file.path} SHA-256 mismatch`);
    }
    total += info.size;
  }

  if (total !== manifest.totalBytes) {
    throw new Error(`Manifest totalBytes ${manifest.totalBytes} != ${total}`);
  }
  if (total > MAX_TOTAL_BYTES) {
    throw new Error("Vendored runtime exceeds the 60 MB total limit");
  }

  const listed = new Set(manifest.files.map((file) => file.path));
  for (const path of onDisk) {
    const rel = relative(appRoot, path).replaceAll("\\", "/");
    if (!listed.has(rel)) {
      throw new Error(`Unlisted vendored file: ${rel}`);
    }
  }

  for (const license of REQUIRED_LICENSE_FILES) {
    await stat(join(appRoot, license));
  }

  const wasm = await readFile(
    join(appRoot, "public/chadcn/dist/qt/shadcn_gallery.wasm"),
  );
  if (
    wasm[0] !== WASM_MAGIC[0] ||
    wasm[1] !== WASM_MAGIC[1] ||
    wasm[2] !== WASM_MAGIC[2] ||
    wasm[3] !== WASM_MAGIC[3]
  ) {
    throw new Error("shadcn_gallery.wasm is missing WebAssembly magic bytes");
  }

  if (manifest.source === "vendored") {
    const wasmEntry = manifest.files.find((file) =>
      file.path.endsWith("shadcn_gallery.wasm"),
    );
    const jsEntry = manifest.files.find((file) =>
      file.path.endsWith("shadcn_gallery.js"),
    );
    const loaderEntry = manifest.files.find((file) =>
      file.path.endsWith("qtloader.js"),
    );
    if (wasmEntry?.sha256 !== EXPECTED_WASM_SHA256) {
      throw new Error("Vendored wasm hash does not match the pinned runtime");
    }
    if (jsEntry?.sha256 !== EXPECTED_JS_SHA256) {
      throw new Error("Vendored gallery JS hash does not match the pinned runtime");
    }
    if (loaderEntry?.sha256 !== EXPECTED_LOADER_SHA256) {
      throw new Error("Vendored qtloader hash does not match the pinned runtime");
    }
  }

  return manifest;
}

if (import.meta.main) {
  const manifest = await checkVendor();
  console.log(
    `Vendor check passed (${manifest.source}, ${manifest.files.length} files, ${manifest.totalBytes} bytes)`,
  );
}
