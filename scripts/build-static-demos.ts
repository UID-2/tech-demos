import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist", "static-demos");
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const SLUGS = [
  "amphion-barge-in",
  "gemini-transcribe-studio",
  "fishbowl-control-room",
  "cli-kit-studio",
  "pixilui-agent-states",
  "liquid-glass-v4",
  "tahoe-agent-desk",
  "tailnet-hq",
  "astryx-composer",
  "chadcn-agent-chat",
  "pixel-city-atlas",
] as const;

const EXCLUDED = [
  "concat-agent-cut",
  "gemini-decisions-triage",
  "omnigraph-agent-ledger",
  "restate-durable-actors",
  "cadground-drone-inspector",
  "omega-agent-team",
  "mentha-agent-ui",
] as const;

const REQUIRED_FILES: Record<(typeof SLUGS)[number], string[]> = {
  "amphion-barge-in": [
    "index.html",
    "LICENSE",
    "NOTICE",
    "THIRD_PARTY_NOTICES.md",
    "worklets/capture-worklet.js",
    "worklets/playback-worklet.js",
  ],
  "gemini-transcribe-studio": [
    "index.html",
    "THIRD_PARTY_NOTICES.md",
    "samples/multi-speaker-sample.wav",
    "worklets/capture-worklet.js",
  ],
  "fishbowl-control-room": [
    "index.html",
    "THIRD_PARTY_NOTICES.md",
    "fishbowl-ui/LICENSE",
    "fishbowl-ui/SOUND-CREDITS.md",
  ],
  "cli-kit-studio": [
    "index.html",
    "THIRD_PARTY_NOTICES.md",
    "cli-kit/LICENSE",
    "cli-kit/spinners.json",
    "fonts/CascadiaCode-OFL.txt",
    "fonts/DejaVu-LICENSE.txt",
  ],
  "pixilui-agent-states": ["index.html", "LICENSE", "THIRD_PARTY_NOTICES.md"],
  "liquid-glass-v4": ["index.html", "THIRD_PARTY_NOTICES.md"],
  "tahoe-agent-desk": ["index.html", "NOTICE.md", "THIRD_PARTY_NOTICES.md"],
  "tailnet-hq": ["index.html", "THIRD_PARTY_NOTICES.md"],
  "astryx-composer": ["index.html", "THIRD_PARTY_NOTICES.md", "Figtree-OFL.txt"],
  "chadcn-agent-chat": [
    "index.html",
    "THIRD_PARTY_NOTICES.md",
    "chadcn/LICENSE",
    "chadcn/QT-LGPL.md",
    "chadcn/LICENSES/LGPL-3.0.txt",
    "chadcn/LICENSES/GPL-3.0.txt",
    "chadcn/LICENSES/Geist-OFL.txt",
    "chadcn/LICENSES/lucide-ISC.txt",
    "chadcn/LICENSES/werk-Apache-2.0.txt",
    "chadcn/dist/qt/shadcn_gallery.wasm",
  ],
  "pixel-city-atlas": [
    "index.html",
    "THIRD_PARTY_NOTICES.md",
    "licenses/LICENSE",
    "licenses/NB3-LICENSES.txt",
  ],
};

const FORBIDDEN_NAMES = new Set([
  ".env",
  ".env.local",
  ".env.production",
  "server",
]);

const MEDIA_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".webm",
]);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(cwd: string, command: string, args: string[]) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: process.env,
  });
  if (result.status !== 0) {
    fail(`${command} ${args.join(" ")} failed in ${cwd}`);
  }
}

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

function writeOutputFile(name: string, contents: string) {
  writeFileSync(join(OUT, name), contents);
}

function landingPage(): string {
  const items = SLUGS.map(
    (slug) =>
      `      <li><a href="./${slug}/">${slug}</a></li>`,
  ).join("\n");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>tech-demos</title>
    <style>
      :root { color-scheme: light dark; }
      body { font: 16px/1.5 system-ui, sans-serif; margin: 2rem auto; max-width: 40rem; padding: 0 1rem; }
      h1 { font-size: 1.5rem; }
      li { margin: 0.35rem 0; }
    </style>
  </head>
  <body>
    <h1>tech-demos</h1>
    <p>Static builds of 11 demos. Each link uses a trailing slash.</p>
    <ul>
${items}
    </ul>
  </body>
</html>
`;
}

function notFoundPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Not found</title>
  </head>
  <body>
    <h1>Not found</h1>
    <p>The requested file is not in this static demo site.</p>
    <p><a href="./">Back to the demo index</a></p>
  </body>
</html>
`;
}

function headersFile(): string {
  return `/*.wasm
  Content-Type: application/wasm

/*.webm
  Content-Type: video/webm

/*.png
  Content-Type: image/png

/*.jpg
  Content-Type: image/jpeg

/*.jpeg
  Content-Type: image/jpeg

/*.webp
  Content-Type: image/webp
`;
}

function mediaSourceDirs(slug: string): string[] {
  return [
    join(ROOT, "apps", slug, "docs", "media"),
    join(ROOT, "apps", slug, "media"),
    join(ROOT, "docs", "media", slug),
    join(ROOT, "docs", "media"),
  ];
}

function collectMediaFiles(slug: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const dir of mediaSourceDirs(slug)) {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    for (const file of walk(dir)) {
      const ext = extname(file).toLowerCase();
      if (!MEDIA_EXTENSIONS.has(ext)) continue;
      // Repo-level docs/media is shared; only take files named for this slug.
      if (dir === join(ROOT, "docs", "media") && !basename(file).includes(slug)) {
        continue;
      }
      const name = basename(file);
      if (seen.has(name)) continue;
      seen.add(name);
      found.push(file);
    }
  }
  return found.sort((a, b) => basename(a).localeCompare(basename(b)));
}

function copyDemoMedia(slug: string): string[] {
  const sources = collectMediaFiles(slug);
  const destDir = join(OUT, slug, "media");
  mkdirSync(destDir, { recursive: true });
  const published: string[] = [];
  for (const source of sources) {
    const name = basename(source);
    copyFileSync(source, join(destDir, name));
    published.push(`${slug}/media/${name}`);
  }
  return published;
}

function redirectsFile(): string {
  return SLUGS.map((slug) => `/${slug}  /${slug}/  301`).join("\n") + "\n";
}

if (SLUGS.some((slug) => (EXCLUDED as readonly string[]).includes(slug))) {
  fail("A class C or excluded demo was included in the static build list");
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const slug of SLUGS) {
  const appDir = join(ROOT, "apps", slug);
  if (!existsSync(join(appDir, "bunfig.toml"))) {
    fail(`${slug} is missing bunfig.toml`);
  }
  if (!existsSync(join(appDir, "bun.lock"))) {
    fail(`${slug} is missing bun.lock`);
  }
  console.log(`\n== ${slug} ==`);
  run(appDir, "bun", ["install", "--frozen-lockfile"]);
  run(appDir, "bun", ["run", "build"]);
  const dist = join(appDir, "dist");
  if (!existsSync(join(dist, "index.html"))) {
    fail(`${slug} build did not produce dist/index.html`);
  }
  const appFolder = basename(appDir);
  if (appFolder !== slug) {
    fail(`Output slug ${slug} does not match apps/${appFolder}`);
  }
  cpSync(dist, join(OUT, slug), { recursive: true });
}

const mediaIndex: Record<string, string[]> = {};
for (const slug of SLUGS) {
  mediaIndex[slug] = copyDemoMedia(slug);
}

writeOutputFile("index.html", landingPage());
writeOutputFile("404.html", notFoundPage());
writeOutputFile("_headers", headersFile());
writeOutputFile("_redirects", redirectsFile());
writeOutputFile(".nojekyll", "");
writeOutputFile("media-index.json", `${JSON.stringify(mediaIndex, null, 2)}\n`);

for (const slug of EXCLUDED) {
  if (existsSync(join(OUT, slug))) {
    fail(`Excluded demo leaked into output: ${slug}`);
  }
}

let largest = { path: "", bytes: 0 };
if (!existsSync(join(OUT, "media-index.json"))) {
  fail("Missing media-index.json");
}

for (const slug of SLUGS) {
  const demoDir = join(OUT, slug);
  if (basename(demoDir) !== slug) {
    fail(`Output folder ${demoDir} is not named ${slug}`);
  }
  if (!existsSync(join(ROOT, "apps", slug))) {
    fail(`apps/${slug} is missing`);
  }
  for (const required of REQUIRED_FILES[slug]) {
    if (!existsSync(join(demoDir, required))) {
      fail(`Missing required file ${slug}/${required}`);
    }
  }
  for (const mediaPath of mediaIndex[slug] ?? []) {
    if (!existsSync(join(OUT, mediaPath))) {
      fail(`Missing copied media file ${mediaPath}`);
    }
  }
  for (const file of walk(demoDir)) {
    const rel = relative(OUT, file);
    const name = rel.split("/").at(-1) ?? "";
    if (FORBIDDEN_NAMES.has(name) || name.startsWith(".env")) {
      fail(`Forbidden file in static output: ${rel}`);
    }
    const bytes = statSync(file).size;
    if (bytes > largest.bytes) largest = { path: rel, bytes };
    if (bytes > MAX_FILE_BYTES) {
      fail(`${rel} is ${bytes} bytes, over Cloudflare Pages' 25 MiB limit`);
    }
  }
}

console.log("\nStatic demo site written to dist/static-demos");
console.log(
  `Largest file: ${largest.path} (${largest.bytes} bytes, ${(largest.bytes / (1024 * 1024)).toFixed(2)} MiB)`,
);
