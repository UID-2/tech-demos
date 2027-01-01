export const MODULE_ORDER = [
  "art",
  "pixel",
  "people",
  "trees",
  "buildings",
  "vehicles",
  "streets",
  "doors",
  "water",
  "depth",
  "wildlife",
  "cruise",
  "spill",
  "district",
  "scene",
  "world",
  "engine",
  "routes",
  "controls",
] as const;

export type SceneKind = "generated" | "luna" | "tidewick";

export type VendorSources = {
  shell: string;
  modules: Record<(typeof MODULE_ORDER)[number], string>;
  lunaScene: string;
  tidewickScene: string;
  generatedScene: string;
  bridge: string;
  license: string;
  nb3Licenses: string;
};

export type AssembleOptions = {
  plan: unknown;
  sceneKind: SceneKind;
  sources: VendorSources;
  hideChrome?: boolean;
  token?: string;
  standalone?: boolean;
};

const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; font-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

export function serializePlan(plan: unknown): string {
  return JSON.stringify(plan)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function escapeScript(code: string): string {
  return code.replace(/<\/script/gi, (match) => `<\\/${match.slice(2)}`);
}

function sceneCode(kind: SceneKind, sources: VendorSources): string {
  switch (kind) {
    case "generated":
      return sources.generatedScene;
    case "luna":
      return sources.lunaScene;
    case "tidewick":
      return sources.tidewickScene;
    default: {
      const exhaustive: never = kind;
      throw new Error(`Unknown scene kind: ${String(exhaustive)}`);
    }
  }
}

function licenseComments(sources: VendorSources): string {
  const mit = sources.license.trim();
  const nb3 = sources.nb3Licenses.trim();
  return [
    "<!--",
    "Pixel City Atlas renderer vendored from DanisFabric/pixel-city-atlas",
    "commit bd474ef161b18955574a7a60674da7ca4fe59f30 (MIT).",
    "",
    mit,
    "",
    "NB3 Pixel Craft notices:",
    nb3,
    "-->",
  ].join("\n");
}

export function assembleCity(options: AssembleOptions): string {
  const { plan, sceneKind, sources, hideChrome = false, token, standalone = false } =
    options;
  const marker = "<!--ATLAS-->";
  if (sources.shell.split(marker).length !== 2) {
    throw new Error("Expected one atlas marker in shell.html");
  }

  const modules = MODULE_ORDER.map((name) => {
    if (name === "scene") return sceneCode(sceneKind, sources);
    return sources.modules[name];
  }).join("\n");

  const bridge = standalone ? "" : `;\n${sources.bridge}\n`;
  const tokenLine = token
    ? `window.PIXEL_MY_BLOCK_TOKEN=${serializePlan(token)};\n`
    : "";
  const js = `${tokenLine}const PLAN=${serializePlan(plan)};\n${modules}${bridge}`;
  const escaped = escapeScript(js);

  let html = sources.shell.replace(
    marker,
    `<script>\n"use strict";\n${escaped}\n</script>`,
  );

  const csp = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
  html = html.replace("<head>", `<head>\n${csp}`);

  if (hideChrome) {
    html = html.replace(
      "</style>",
      "header,nav,#hint{display:none!important}</style>",
    );
  }

  const comments = licenseComments(sources);
  if (html.startsWith("<!doctype html>")) {
    html = html.replace("<!doctype html>", `<!doctype html>\n${comments}`);
  } else {
    html = `${comments}\n${html}`;
  }

  return html;
}
