#!/usr/bin/env bash
# Fetch chadcn's published browser runtime at the pinned commit and vendor it unmodified.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMMIT="ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814"
REPO="https://github.com/jasonkneen/chadcn"
RAW="https://raw.githubusercontent.com/jasonkneen/chadcn/${COMMIT}"
DEST="${ROOT}/public/chadcn"
TMP="${ROOT}/.tmp/vendor"
MANIFEST="${ROOT}/vendor/chadcn-manifest.json"

EXPECTED_WASM="269e7484a17a6d6bca51ac6b84de62f30a8a508eb8d11aa7eb513aee8a6ecd97"
EXPECTED_JS="81ae583bd7540b582e69c56d892a11a6cc0377332c63798582bc8044033bee2c"
EXPECTED_LOADER="a8b2aabe5b81d2e3c82c36162e42c5b09ef2bda3ab359518bb176a91d68250d8"

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required command: $1" >&2
    exit 1
  }
}

need curl
need unzip
need sha256sum
need python3

rm -rf "$TMP"
mkdir -p "$TMP" "$DEST/dist/qt" "$DEST/LICENSES" "${ROOT}/vendor"

download() {
  local src="$1"
  local dest="$2"
  mkdir -p "$(dirname "$dest")"
  curl -fsSL --retry 4 --retry-delay 2 -o "$dest" "${RAW}/${src}"
}

echo "Fetching chadcn ${COMMIT} gallery files..."
for file in gallery.html app.js demo-agent.js services.js acp.js cpp.js landing.css layers.svg; do
  download "examples/wasm/${file}" "${DEST}/${file}"
done

download "LICENSE" "${DEST}/LICENSE"

LICENSES=(
  Geist-OFL.txt
  chadcn-MIT.txt
  lucide-ISC.txt
  shadcn-MIT.txt
  tailwindcss-MIT.txt
  ui-components-MIT.txt
  werk-Apache-2.0.txt
  werk-notice.txt
)
for file in "${LICENSES[@]}"; do
  download "LICENSES/${file}" "${DEST}/LICENSES/${file}"
done

echo "Fetching deploy/runtime.zip..."
download "deploy/runtime.zip" "${TMP}/runtime.zip"
unzip -l "${TMP}/runtime.zip"

mkdir -p "${TMP}/runtime"
unzip -o "${TMP}/runtime.zip" -d "${TMP}/runtime"

find_runtime_file() {
  local name="$1"
  local found
  found="$(find "${TMP}/runtime" -type f -path "*/dist/qt/${name}" | head -n 1)"
  if [[ -z "$found" ]]; then
    found="$(find "${TMP}/runtime" -type f -name "$name" | head -n 1)"
  fi
  if [[ -z "$found" ]]; then
    echo "runtime.zip is missing ${name}" >&2
    exit 1
  fi
  printf '%s\n' "$found"
}

cp "$(find_runtime_file shadcn_gallery.wasm)" "${DEST}/dist/qt/shadcn_gallery.wasm"
cp "$(find_runtime_file shadcn_gallery.js)" "${DEST}/dist/qt/shadcn_gallery.js"
cp "$(find_runtime_file qtloader.js)" "${DEST}/dist/qt/qtloader.js"

if find "${DEST}" -name 'ftlc.wasm' | grep -q .; then
  echo "Refusing to vendor dist/ftlc.wasm" >&2
  exit 1
fi

hash_of() {
  sha256sum "$1" | awk '{print $1}'
}

WASM_HASH="$(hash_of "${DEST}/dist/qt/shadcn_gallery.wasm")"
JS_HASH="$(hash_of "${DEST}/dist/qt/shadcn_gallery.js")"
LOADER_HASH="$(hash_of "${DEST}/dist/qt/qtloader.js")"

if [[ "$WASM_HASH" != "$EXPECTED_WASM" ]]; then
  echo "shadcn_gallery.wasm SHA-256 mismatch: ${WASM_HASH}" >&2
  exit 1
fi
if [[ "$JS_HASH" != "$EXPECTED_JS" ]]; then
  echo "shadcn_gallery.js SHA-256 mismatch: ${JS_HASH}" >&2
  exit 1
fi
if [[ "$LOADER_HASH" != "$EXPECTED_LOADER" ]]; then
  echo "qtloader.js SHA-256 mismatch: ${LOADER_HASH}" >&2
  exit 1
fi

python3 - "$ROOT" "$REPO" "$COMMIT" "$MANIFEST" <<'PY'
import hashlib
import json
import os
import sys

root, repo, commit, manifest_path = sys.argv[1:5]
chadcn = os.path.join(root, "public", "chadcn")
files = []
total = 0
for dirpath, _, filenames in os.walk(chadcn):
    for name in sorted(filenames):
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, root).replace(os.sep, "/")
        data = open(path, "rb").read()
        size = len(data)
        total += size
        files.append({
            "path": rel,
            "bytes": size,
            "sha256": hashlib.sha256(data).hexdigest(),
            "license": "MIT (chadcn) with third-party notices in public/chadcn/LICENSES/",
        })
files.sort(key=lambda item: item["path"])
manifest = {
    "source": "vendored",
    "upstream": {
        "repo": repo,
        "commit": commit,
        "version": "0.1.1",
    },
    "files": files,
    "totalBytes": total,
    "excluded": ["dist/ftlc.wasm"],
    "license": "MIT",
}
os.makedirs(os.path.dirname(manifest_path), exist_ok=True)
with open(manifest_path, "w", encoding="utf-8") as handle:
    json.dump(manifest, handle, indent=2)
    handle.write("\n")
print(f"Wrote {manifest_path} ({len(files)} files, {total} bytes)")
PY

echo "Vendored chadcn runtime:"
ls -l "${DEST}/dist/qt"
echo "SHA-256:"
echo "  shadcn_gallery.wasm ${WASM_HASH}"
echo "  shadcn_gallery.js   ${JS_HASH}"
echo "  qtloader.js         ${LOADER_HASH}"
