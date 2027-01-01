export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 60 * 1024 * 1024;
export const WASM_MAGIC = [0x00, 0x61, 0x73, 0x6d] as const;
export const PINNED_COMMIT = "ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814";
export const EXPECTED_WASM_SHA256 =
  "269e7484a17a6d6bca51ac6b84de62f30a8a508eb8d11aa7eb513aee8a6ecd97";
export const EXPECTED_JS_SHA256 =
  "81ae583bd7540b582e69c56d892a11a6cc0377332c63798582bc8044033bee2c";
export const EXPECTED_LOADER_SHA256 =
  "a8b2aabe5b81d2e3c82c36162e42c5b09ef2bda3ab359518bb176a91d68250d8";

export const REQUIRED_LICENSE_FILES = [
  "public/chadcn/LICENSE",
  "public/chadcn/LICENSES/Geist-OFL.txt",
  "public/chadcn/LICENSES/chadcn-MIT.txt",
  "public/chadcn/LICENSES/lucide-ISC.txt",
  "public/chadcn/LICENSES/shadcn-MIT.txt",
  "public/chadcn/LICENSES/tailwindcss-MIT.txt",
  "public/chadcn/LICENSES/ui-components-MIT.txt",
  "public/chadcn/LICENSES/werk-Apache-2.0.txt",
  "public/chadcn/LICENSES/werk-notice.txt",
  "public/chadcn/LICENSES/LGPL-3.0.txt",
  "public/chadcn/LICENSES/GPL-3.0.txt",
  "public/chadcn/QT-LGPL.md",
] as const;

export type VendorFile = {
  path: string;
  bytes: number;
  sha256: string;
  license: string;
};

export type VendorManifest = {
  source: "vendored" | "rebuilt" | "fallback";
  upstream: {
    repo: string;
    commit: string;
    version: string;
  };
  files: VendorFile[];
  totalBytes: number;
  excluded: string[];
  license: string;
};

export function isVendorManifest(value: unknown): value is VendorManifest {
  if (!value || typeof value !== "object") return false;
  const manifest = value as VendorManifest;
  return (
    (manifest.source === "vendored" ||
      manifest.source === "rebuilt" ||
      manifest.source === "fallback") &&
    typeof manifest.upstream?.repo === "string" &&
    typeof manifest.upstream?.commit === "string" &&
    Array.isArray(manifest.files)
  );
}
