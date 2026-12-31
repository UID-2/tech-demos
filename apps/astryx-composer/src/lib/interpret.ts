import { t } from "./i18n.ts";
import { buildPricingSpec, getPreset, starterSpec } from "./presets.ts";
import { MAX_TEXT_LENGTH } from "./validate.ts";
import {
  cloneJson,
  type InterpretResult,
  type LayoutNode,
  type LayoutSpec,
  type Locale,
  type LocalizedText,
  type PresetId,
} from "./types.ts";

const SCREEN_PRIORITY: PresetId[] = [
  "pricing",
  "contact",
  "signin",
  "dashboard",
  "settings",
];

const SCREEN_KEYWORDS: Record<PresetId, string[]> = {
  pricing: [
    "pricing",
    "price",
    "prices",
    "plan",
    "plans",
    "subscription",
    "tarifs",
    "prix",
    "precios",
    "أسعار",
  ],
  contact: ["contact", "message", "support", "contactez", "contacto", "تواصل"],
  signin: [
    "login",
    "log in",
    "sign in",
    "sign-in",
    "signin",
    "connexion",
    "iniciar sesión",
    "تسجيل الدخول",
  ],
  dashboard: [
    "dashboard",
    "project",
    "progress",
    "overview",
    "tableau de bord",
    "panel",
    "لوحة",
  ],
  settings: [
    "settings",
    "preferences",
    "profile",
    "account",
    "paramètres",
    "configuración",
    "ajustes",
    "إعدادات",
  ],
};

const COMPONENT_KEYWORDS: Array<{ component: LayoutNode["component"]; words: string[] }> = [
  { component: "Button", words: ["button", "bouton", "botón", "زر"] },
  { component: "TextInput", words: ["input", "field", "champ", "campo", "حقل"] },
  { component: "Switch", words: ["toggle", "switch", "interrupteur", "interruptor", "مفتاح"] },
  { component: "CheckboxInput", words: ["checkbox", "case", "casilla", "مربع"] },
  { component: "Badge", words: ["badge", "badge", "insignia", "شارة"] },
  { component: "ProgressBar", words: ["progress", "progression", "progreso", "تقدم"] },
];

export function normalizeForMatch(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}+/gu, "");
}

function isUnspacedScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchesKeyword(haystack: string, keyword: string): boolean {
  const needle = normalizeForMatch(keyword);
  if (!needle) return false;
  if (isUnspacedScript(needle) || isUnspacedScript(haystack)) {
    return haystack.includes(needle);
  }
  const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}(?:$|[^\\p{L}\\p{N}])`, "u");
  return pattern.test(haystack);
}

function firstIndex(haystack: string, keyword: string): number {
  const needle = normalizeForMatch(keyword);
  if (isUnspacedScript(needle)) {
    return haystack.indexOf(needle);
  }
  const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}])(${escapeRegExp(needle)})(?:$|[^\\p{L}\\p{N}])`, "u");
  const match = pattern.exec(haystack);
  return match ? match.index : -1;
}

function extractQuotedTitle(original: string): string | null {
  const patterns = [/"([^"]+)"/, /“([^”]+)”/, /«([^»]+)»/];
  for (const pattern of patterns) {
    const match = pattern.exec(original);
    if (match?.[1]?.trim()) return match[1].trim().slice(0, MAX_TEXT_LENGTH);
  }
  return null;
}

function walk(node: LayoutNode, visit: (node: LayoutNode) => void): void {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}

function findFirstHeading(node: LayoutNode): LayoutNode | null {
  if (node.component === "Heading") return node;
  for (const child of node.children ?? []) {
    const found = findFirstHeading(child);
    if (found) return found;
  }
  return null;
}

function collectIds(node: LayoutNode, ids: Set<string>): void {
  ids.add(node.id);
  for (const child of node.children ?? []) collectIds(child, ids);
}

function uniqueId(base: string, ids: Set<string>): string {
  let candidate = base.slice(0, 40);
  let n = 2;
  while (ids.has(candidate) || !/^[a-z][a-z0-9-]{0,39}$/.test(candidate)) {
    const suffix = `-${n}`;
    candidate = `${base.slice(0, 40 - suffix.length)}${suffix}`;
    n += 1;
  }
  ids.add(candidate);
  return candidate;
}

function applyTitle(spec: LayoutSpec, title: string): void {
  const clipped = title.slice(0, MAX_TEXT_LENGTH);
  spec.title = clipped;
  const heading = findFirstHeading(spec.root);
  if (heading) heading.props.text = clipped;
}

function applyCompact(spec: LayoutSpec): void {
  walk(spec.root, (node) => {
    if (node.component === "VStack" || node.component === "HStack" || node.component === "Grid") {
      node.props.gap = 1;
    }
    if (node.component === "Card") {
      node.props.padding = 2;
    }
  });
}

function pricingCount(normalized: string): 1 | 2 | 3 | null {
  const counted = normalized.match(
    /(?:^|[^\p{L}\p{N}])([123]|one|two|three|un|une|deux|trois|uno|dos|tres)(?:\s+\p{L}+){0,3}\s+(cards?|plans?|tiers?|cartes?|tarjetas?)(?:$|[^\p{L}\p{N}])/u,
  );
  if (counted) {
    const token = counted[1];
    if (token === "1" || token === "one" || token === "un" || token === "une" || token === "uno") return 1;
    if (token === "2" || token === "two" || token === "deux" || token === "dos") return 2;
    return 3;
  }
  if (matchesKeyword(normalized, "pricing card") && !matchesKeyword(normalized, "pricing cards")) {
    return 1;
  }
  if (/\bcards\b/.test(normalized) || /\bcartes\b/.test(normalized) || /\btarjetas\b/.test(normalized)) {
    return 3;
  }
  return null;
}

function addSettingsFields(spec: LayoutSpec, normalized: string): void {
  const ids = new Set<string>();
  collectIds(spec.root, ids);
  const profile = findById(spec.root, "profile-fields") ?? spec.root;
  if (!profile.children) profile.children = [];
  if (matchesKeyword(normalized, "phone") || matchesKeyword(normalized, "téléphone") || matchesKeyword(normalized, "telefono") || matchesKeyword(normalized, "هاتف")) {
    if (!findById(spec.root, "phone")) {
      profile.children.push({
        id: uniqueId("phone", ids),
        component: "TextInput",
        props: {
          label: {
            en: "Phone",
            "fr-FR": "Téléphone",
            "es-ES": "Teléfono",
            "ar-SA": "الهاتف",
          } satisfies LocalizedText,
          defaultValue: "+1 555 0100",
        },
      });
    }
  }
  if (matchesKeyword(normalized, "language") || matchesKeyword(normalized, "langue") || matchesKeyword(normalized, "idioma") || matchesKeyword(normalized, "لغة")) {
    if (!findById(spec.root, "language")) {
      profile.children.push({
        id: uniqueId("language", ids),
        component: "TextInput",
        props: {
          label: {
            en: "Language",
            "fr-FR": "Langue",
            "es-ES": "Idioma",
            "ar-SA": "اللغة",
          } satisfies LocalizedText,
          defaultValue: "English",
        },
      });
    }
  }
  const notify = findById(spec.root, "notify-fields") ?? spec.root;
  if (!notify.children) notify.children = [];
  if (matchesKeyword(normalized, "newsletter") || matchesKeyword(normalized, "infolettre") || matchesKeyword(normalized, "boletín") || matchesKeyword(normalized, "نشرة")) {
    if (!findById(spec.root, "newsletter")) {
      notify.children.push({
        id: uniqueId("newsletter", ids),
        component: "Switch",
        props: {
          label: {
            en: "Newsletter",
            "fr-FR": "Newsletter",
            "es-ES": "Boletín",
            "ar-SA": "النشرة",
          } satisfies LocalizedText,
          defaultValue: false,
        },
      });
    }
  }
}

function findById(node: LayoutNode, id: string): LayoutNode | null {
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

function addModifiers(spec: LayoutSpec, normalized: string): void {
  const ids = new Set<string>();
  collectIds(spec.root, ids);
  if (!spec.root.children) spec.root.children = [];
  const rootChildren = spec.root.component === "VStack" ? spec.root.children : spec.root.children;

  if (normalized.includes("with progress") || normalized.includes("avec progression") || normalized.includes("con progreso")) {
    rootChildren.push({
      id: uniqueId("added-progress", ids),
      component: "ProgressBar",
      props: {
        label: {
          en: "Progress",
          "fr-FR": "Progression",
          "es-ES": "Progreso",
          "ar-SA": "التقدم",
        } satisfies LocalizedText,
        value: 40,
      },
    });
  }
  if (normalized.includes("with warning") || normalized.includes("avec avertissement") || normalized.includes("con advertencia")) {
    rootChildren.unshift({
      id: uniqueId("added-warning", ids),
      component: "Banner",
      props: {
        status: "warning",
        title: {
          en: "Warning",
          "fr-FR": "Avertissement",
          "es-ES": "Advertencia",
          "ar-SA": "تحذير",
        } satisfies LocalizedText,
      },
    });
  } else if (
    normalized.includes("with banner") ||
    normalized.includes("with notice") ||
    normalized.includes("avec banniere") ||
    normalized.includes("con aviso")
  ) {
    rootChildren.unshift({
      id: uniqueId("added-banner", ids),
      component: "Banner",
      props: {
        status: "info",
        title: {
          en: "Notice",
          "fr-FR": "Avis",
          "es-ES": "Aviso",
          "ar-SA": "تنبيه",
        } satisfies LocalizedText,
      },
    });
  }
}

function scoreScreens(normalized: string): { id: PresetId; score: number } | null {
  let best: { id: PresetId; score: number } | null = null;
  for (const id of SCREEN_PRIORITY) {
    const matched = new Set<string>();
    for (const keyword of SCREEN_KEYWORDS[id]) {
      if (matchesKeyword(normalized, keyword)) matched.add(normalizeForMatch(keyword));
    }
    const score = matched.size;
    if (score === 0) continue;
    if (!best || score > best.score) {
      best = { id, score };
    }
  }
  return best;
}

function componentOnlySpec(normalized: string, locale: Locale): LayoutSpec | null {
  const found: Array<{ component: LayoutNode["component"]; index: number }> = [];
  for (const entry of COMPONENT_KEYWORDS) {
    let earliest = -1;
    for (const word of entry.words) {
      const index = firstIndex(normalized, word);
      if (index >= 0 && (earliest < 0 || index < earliest)) earliest = index;
    }
    if (earliest >= 0) found.push({ component: entry.component, index: earliest });
  }
  if (found.length === 0) return null;
  found.sort((a, b) => a.index - b.index);
  const children: LayoutNode[] = [
    {
      id: "heading",
      component: "Heading",
      props: {
        text: {
          en: "Generated components",
          "fr-FR": "Composants générés",
          "es-ES": "Componentes generados",
          "ar-SA": "مكوّنات منشأة",
        } satisfies LocalizedText,
        level: 2,
      },
    },
  ];
  found.slice(0, 8).forEach((entry, index) => {
    const id = `item-${index + 1}`;
    switch (entry.component) {
      case "Button":
        children.push({
          id,
          component: "Button",
          props: {
            label: { en: "Continue", "fr-FR": "Continuer", "es-ES": "Continuar", "ar-SA": "متابعة" },
            variant: "primary",
          },
        });
        break;
      case "TextInput":
        children.push({
          id,
          component: "TextInput",
          props: {
            label: { en: "Field", "fr-FR": "Champ", "es-ES": "Campo", "ar-SA": "حقل" },
            defaultValue: "",
          },
        });
        break;
      case "Switch":
        children.push({
          id,
          component: "Switch",
          props: {
            label: { en: "Toggle", "fr-FR": "Interrupteur", "es-ES": "Interruptor", "ar-SA": "مفتاح" },
            defaultValue: false,
          },
        });
        break;
      case "CheckboxInput":
        children.push({
          id,
          component: "CheckboxInput",
          props: {
            label: { en: "Checkbox", "fr-FR": "Case", "es-ES": "Casilla", "ar-SA": "مربع اختيار" },
            defaultValue: false,
          },
        });
        break;
      case "Badge":
        children.push({
          id,
          component: "Badge",
          props: {
            label: { en: "Badge", "fr-FR": "Badge", "es-ES": "Insignia", "ar-SA": "شارة" },
            variant: "neutral",
          },
        });
        break;
      case "ProgressBar":
        children.push({
          id,
          component: "ProgressBar",
          props: {
            label: { en: "Progress", "fr-FR": "Progression", "es-ES": "Progreso", "ar-SA": "التقدم" },
            value: 35,
          },
        });
        break;
      default:
        break;
    }
  });
  void locale;
  return {
    version: 1,
    title: children[0]?.props.text as LocalizedText,
    root: { id: "root", component: "VStack", props: { gap: 3 }, children },
  };
}

export function interpret(description: string, locale: Locale): InterpretResult {
  const strings = t(locale);
  const trimmed = description.trim().slice(0, 1000);
  if (!trimmed) {
    return { spec: starterSpec(), notes: [strings.emptyInterpret] };
  }
  const normalized = normalizeForMatch(trimmed);
  const scoringText = normalized
    .replace(/\bwith progress\b/g, " ")
    .replace(/\bwith warning\b/g, " ")
    .replace(/\bwith banner\b/g, " ")
    .replace(/\bwith notice\b/g, " ")
    .replace(/\bavec progression\b/g, " ")
    .replace(/\bavec avertissement\b/g, " ")
    .replace(/\bavec banniere\b/g, " ")
    .replace(/\bcon progreso\b/g, " ")
    .replace(/\bcon advertencia\b/g, " ")
    .replace(/\bcon aviso\b/g, " ");
  const quoted = extractQuotedTitle(trimmed);
  const scored = scoreScreens(scoringText);
  const notes: string[] = [];

  let spec: LayoutSpec;
  if (scored) {
    if (scored.id === "pricing") {
      const count = pricingCount(normalized) ?? 3;
      spec = buildPricingSpec(count);
    } else {
      spec = getPreset(scored.id);
    }
    if (scored.id === "settings") addSettingsFields(spec, normalized);
  } else {
    const components = componentOnlySpec(normalized, locale);
    if (components) {
      spec = components;
    } else {
      spec = starterSpec();
      notes.push(strings.unrecognized);
    }
  }

  spec = cloneJson(spec);
  if (quoted) applyTitle(spec, quoted);
  addModifiers(spec, normalized);
  if (matchesKeyword(normalized, "compact") || normalized.includes("compact")) {
    applyCompact(spec);
  }
  return { spec, notes };
}
