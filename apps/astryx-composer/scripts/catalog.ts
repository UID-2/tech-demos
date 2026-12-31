import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_PROPS } from "../src/lib/validate.ts";
import { COMPONENT_NAMES, type CatalogCategory, type ComponentName } from "../src/lib/types.ts";

const root = join(import.meta.dir, "..");
const cli = join(root, "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs");

const CATEGORY_MAP: Record<string, CatalogCategory> = {
  Layout: "Layout",
  Container: "Layout",
  Content: "Content",
  Action: "Actions",
  Actions: "Actions",
  "Form Controls": "Forms",
  Forms: "Forms",
  "Feedback & Status": "Feedback",
  Feedback: "Feedback",
};

const FALLBACK_CATEGORY: Record<ComponentName, CatalogCategory> = {
  VStack: "Layout",
  HStack: "Layout",
  Grid: "Layout",
  Card: "Layout",
  Heading: "Content",
  Text: "Content",
  Button: "Actions",
  TextInput: "Forms",
  TextArea: "Forms",
  Switch: "Forms",
  CheckboxInput: "Forms",
  Badge: "Feedback",
  Banner: "Feedback",
  ProgressBar: "Feedback",
  Avatar: "Content",
  Divider: "Layout",
};

type CliEnvelope = {
  data?: {
    name?: string;
    category?: string;
    description?: string;
    keywords?: string[];
    import?: string;
    usage?: { description?: string };
    props?: Array<{ name?: string }>;
  };
};

async function readComponent(name: ComponentName) {
  const proc = Bun.spawn({
    cmd: ["bun", cli, "--json", "component", name],
    cwd: root,
    stdout: "pipe",
    stderr: "pipe",
  });
  const stdout = await new Response(proc.stdout).text();
  const code = await proc.exited;
  if (code !== 0) {
    const stderr = await new Response(proc.stderr).text();
    throw new Error(`astryx component ${name} failed: ${stderr}`);
  }
  return JSON.parse(stdout) as CliEnvelope;
}

const snapshot = [];
for (const name of COMPONENT_NAMES) {
  const envelope = await readComponent(name);
  const data = envelope.data ?? {};
  snapshot.push({
    name,
    category: CATEGORY_MAP[data.category ?? ""] ?? FALLBACK_CATEGORY[name],
    description: data.usage?.description || data.description || `${name} component`,
    keywords: Array.isArray(data.keywords) ? data.keywords : [name.toLowerCase()],
    importPath: data.import || `@astryxdesign/core/${name}`,
    allowedProps: [...ALLOWED_PROPS[name]],
  });
}

const out = join(root, "src/lib/catalog-metadata.json");
writeFileSync(out, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`wrote ${out} (${snapshot.length} components)`);
