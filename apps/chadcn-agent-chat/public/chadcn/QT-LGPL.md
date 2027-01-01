# Qt 6.12.0 (LGPL-3.0)

This demo uses Qt 6.12.0 under the GNU Lesser General Public License v3.0.

- Qt 6.12.0 source: https://download.qt.io/archive/qt/6.12/6.12.0/single/
- Qt licensing: https://www.qt.io/licensing/
- chadcn source at commit `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814`:
  https://github.com/jasonkneen/chadcn/tree/ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814
- Full LGPL-3.0 text: [LICENSES/LGPL-3.0.txt](./LICENSES/LGPL-3.0.txt)
- Full GPL-3.0 text: [LICENSES/GPL-3.0.txt](./LICENSES/GPL-3.0.txt)

## Relinking and corresponding source

The WebAssembly binary statically includes Qt. Object files and a relinkable
Qt kit are larger than this host's 25 MiB per-file limit, so that material is
published alongside the demo source rather than inside the static site:

- Demo and rebuild instructions: this repository, `apps/chadcn-agent-chat/`
- `bun run wasm:build` rebuilds the gallery from the pinned chadcn commit
- chadcn's `tools/build-qt-wasm.sh` is the upstream Qt WebAssembly build

You may rebuild the application and combine it with a modified Qt 6.12.0.
This notice does not restrict reverse engineering for debugging such
modifications.

## Rebuild

See the app README section "Regenerating the runtime" and
`scripts/build-wasm.sh`. The pinned toolchain is Qt 6.12.0, Emscripten 5.0.5,
and chadcn 0.1.1 at `ce6a01bec61b8a19ac15c2c6054c6c6ef5fb2814`.
