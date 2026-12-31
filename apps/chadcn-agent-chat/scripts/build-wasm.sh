#!/usr/bin/env bash
# Rebuild chadcn's Qt WebAssembly gallery from the pinned commit.
# Downloads stay under apps/chadcn-agent-chat/vendor/build except toolchain caches.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMMIT="ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814"
BUILD="${ROOT}/vendor/build"
CHADCN="${BUILD}/chadcn"
VENV="${BUILD}/venv"
QT_DIR="${BUILD}/Qt"
EMSDK_DIR="${BUILD}/emsdk"
DEST="${ROOT}/public/chadcn/dist/qt"
MANIFEST="${ROOT}/vendor/chadcn-manifest.json"

hint_and_exit() {
  echo "$1" >&2
  echo "Install hints: apt-get install -y cmake ninja-build g++ python3-venv git" >&2
  exit 1
}

need() {
  command -v "$1" >/dev/null 2>&1 || hint_and_exit "Missing required command: $1"
}

need git
need python3
need cmake
need ninja
need sha256sum

if ! command -v g++ >/dev/null 2>&1 && ! command -v c++ >/dev/null 2>&1; then
  hint_and_exit "Missing a C++23 compiler (g++)"
fi

python3 -c "import venv" >/dev/null 2>&1 || hint_and_exit "Missing python3-venv"

mkdir -p "$BUILD" "$DEST" "${ROOT}/vendor"

if [[ ! -d "${CHADCN}/.git" ]]; then
  git clone https://github.com/jasonkneen/chadcn.git "$CHADCN"
fi
git -C "$CHADCN" fetch --depth 1 origin "$COMMIT"
git -C "$CHADCN" checkout --force "$COMMIT"

if [[ ! -x "${VENV}/bin/aqt" ]]; then
  python3 -m venv "$VENV"
  "${VENV}/bin/pip" install --disable-pip-version-check "aqtinstall==3.3.0"
fi

if [[ ! -f "${QT_DIR}/6.12.0/gcc_64/lib/cmake/Qt6/Qt6Config.cmake" ]]; then
  "${VENV}/bin/aqt" install-qt linux desktop 6.12.0 linux_gcc_64 -O "$QT_DIR"
fi
if [[ ! -f "${QT_DIR}/6.12.0/wasm_singlethread/lib/cmake/Qt6/qt.toolchain.cmake" ]]; then
  "${VENV}/bin/aqt" install-qt all_os wasm 6.12.0 wasm_singlethread -O "$QT_DIR"
fi

if [[ ! -d "${EMSDK_DIR}/.git" ]]; then
  git clone https://github.com/emscripten-core/emsdk.git "$EMSDK_DIR"
fi
"${EMSDK_DIR}/emsdk" install 5.0.5
"${EMSDK_DIR}/emsdk" activate 5.0.5

export QT_WASM_PREFIX="${QT_DIR}/6.12.0/wasm_singlethread"
export QT_HOST_PATH="${QT_DIR}/6.12.0/gcc_64"
export EMSDK="$EMSDK_DIR"

(
  cd "$CHADCN"
  bash tools/build-qt-wasm.sh
)

SRC_DIST="${CHADCN}/examples/wasm/dist/qt"
for file in shadcn_gallery.wasm shadcn_gallery.js qtloader.js; do
  if [[ ! -f "${SRC_DIST}/${file}" ]]; then
    echo "Rebuild did not produce ${file}" >&2
    exit 1
  fi
  cp "${SRC_DIST}/${file}" "${DEST}/${file}"
done

if find "${ROOT}/public/chadcn" -name 'ftlc.wasm' | grep -q .; then
  echo "Refusing to keep dist/ftlc.wasm" >&2
  exit 1
fi

python3 - "$ROOT" "$COMMIT" "$MANIFEST" <<'PY'
import hashlib
import json
import os
import subprocess
import sys

root, commit, manifest_path = sys.argv[1:4]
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

def version(cmd):
    try:
        return subprocess.check_output(cmd, text=True).strip().splitlines()[0]
    except Exception:
        return "unknown"

manifest = {
    "source": "rebuilt",
    "upstream": {
        "repo": "https://github.com/jasonkneen/chadcn",
        "commit": commit,
        "version": "0.1.1",
    },
    "toolchain": {
        "qt": "6.12.0",
        "qtHost": "linux_gcc_64",
        "qtWasm": "wasm_singlethread",
        "emscripten": "5.0.5",
        "aqtinstall": "3.3.0",
        "cmake": version(["cmake", "--version"]),
        "compiler": version(["g++", "--version"]),
    },
    "files": files,
    "totalBytes": total,
    "excluded": ["dist/ftlc.wasm"],
    "license": "MIT",
}
with open(manifest_path, "w", encoding="utf-8") as handle:
    json.dump(manifest, handle, indent=2)
    handle.write("\n")
print(f"Wrote {manifest_path} ({len(files)} files, {total} bytes)")
PY

echo "Rebuilt chadcn runtime:"
ls -l "$DEST"
echo "SHA-256:"
sha256sum "$DEST/shadcn_gallery.wasm" "$DEST/shadcn_gallery.js" "$DEST/qtloader.js"
