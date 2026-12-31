import {
  COMPONENT_NAMES,
  CONTAINER_COMPONENTS,
  LOCALES,
  SPACING,
  isComponentName,
  isContainer,
  type ComponentName,
  type LayoutNode,
  type LayoutSpec,
  type LocalizedText,
  type ValidationFailure,
  type ValidationResult,
} from "./types.ts";

export const MAX_INPUT_BYTES = 50 * 1024;
export const MAX_NODES = 100;
export const MAX_DEPTH = 8;
export const MAX_CHILDREN = 30;
export const MAX_TEXT_LENGTH = 500;
export const ID_PATTERN = /^[a-z][a-z0-9-]{0,39}$/;

const FORBIDDEN_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "href",
  "className",
  "style",
  "dangerouslySetInnerHTML",
  "onClick",
  "onChange",
]);

const ALIGN = new Set(["start", "center", "end", "stretch"]);
const CARD_VARIANTS = new Set([
  "default",
  "transparent",
  "muted",
  "blue",
  "green",
  "purple",
]);
const TEXT_TYPES = new Set(["body", "large", "label", "supporting", "code"]);
const BUTTON_VARIANTS = new Set(["primary", "secondary", "ghost", "destructive"]);
const BADGE_VARIANTS = new Set(["neutral", "info", "success", "warning", "error"]);
const BANNER_STATUSES = new Set(["info", "warning", "error", "success"]);
const HEADING_LEVELS = new Set([1, 2, 3, 4]);
const SPACING_SET = new Set<number>(SPACING);

export const ALLOWED_PROPS: Record<ComponentName, readonly string[]> = {
  VStack: ["gap", "padding", "align"],
  HStack: ["gap", "padding", "align"],
  Grid: ["columns", "gap"],
  Card: ["variant", "padding"],
  Heading: ["text", "level"],
  Text: ["text", "type"],
  Button: ["label", "variant"],
  TextInput: ["label", "defaultValue"],
  TextArea: ["label", "defaultValue"],
  Switch: ["label", "defaultValue"],
  CheckboxInput: ["label", "defaultValue"],
  Badge: ["label", "variant"],
  Banner: ["status", "title", "description"],
  ProgressBar: ["label", "value"],
  Avatar: ["name"],
  Divider: [],
};

export const REQUIRED_PROPS: Record<ComponentName, readonly string[]> = {
  VStack: [],
  HStack: [],
  Grid: [],
  Card: [],
  Heading: ["text", "level"],
  Text: ["text"],
  Button: ["label"],
  TextInput: ["label"],
  TextArea: ["label"],
  Switch: ["label"],
  CheckboxInput: ["label"],
  Badge: ["label"],
  Banner: ["status", "title"],
  ProgressBar: ["label", "value"],
  Avatar: ["name"],
  Divider: [],
};

function fail(path: string, message: string): ValidationFailure {
  return { ok: false, path, message };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasForbiddenKey(key: string): boolean {
  return FORBIDDEN_KEYS.has(key) || key.startsWith("on") || key.startsWith("__");
}

function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

type LocalizedOk = { ok: true; text: LocalizedText };
type PropsOk = { ok: true; props: Record<string, unknown> };
type NodeOk = { ok: true; node: LayoutNode };

function validateLocalizedText(
  value: unknown,
  path: string,
): ValidationFailure | LocalizedOk {
  if (typeof value === "string") {
    if (value.length > MAX_TEXT_LENGTH) {
      return fail(path, `must be at most ${MAX_TEXT_LENGTH} characters`);
    }
    return { ok: true, text: value };
  }
  if (!isPlainObject(value)) {
    return fail(path, "must be a string or localized text object");
  }
  for (const key of Object.keys(value)) {
    if (hasForbiddenKey(key) || !(LOCALES as readonly string[]).includes(key)) {
      return fail(`${path}.${key}`, "unknown localized text key");
    }
  }
  if (typeof value.en !== "string") {
    return fail(`${path}.en`, "required English text is missing");
  }
  if (value.en.length > MAX_TEXT_LENGTH) {
    return fail(`${path}.en`, `must be at most ${MAX_TEXT_LENGTH} characters`);
  }
  for (const locale of LOCALES) {
    if (locale === "en") continue;
    const translated = value[locale];
    if (translated === undefined) continue;
    if (typeof translated !== "string") {
      return fail(`${path}.${locale}`, "must be a string");
    }
    if (translated.length > MAX_TEXT_LENGTH) {
      return fail(`${path}.${locale}`, `must be at most ${MAX_TEXT_LENGTH} characters`);
    }
  }
  return { ok: true, text: value as LocalizedText };
}

function expectSpacing(value: unknown, path: string): ValidationFailure | null {
  if (typeof value !== "number" || !SPACING_SET.has(value)) {
    return fail(path, "must be a spacing step of 0, 1, 2, 3, 4, 5, 6, 8, or 10");
  }
  return null;
}

function validateProps(
  component: ComponentName,
  props: unknown,
  path: string,
): ValidationFailure | PropsOk {
  if (!isPlainObject(props)) {
    return fail(path, "must be an object");
  }
  const allowed = new Set(ALLOWED_PROPS[component]);
  for (const key of Object.keys(props)) {
    if (hasForbiddenKey(key) || !allowed.has(key)) {
      return fail(`${path}.${key}`, `unsupported prop "${key}"`);
    }
  }
  for (const required of REQUIRED_PROPS[component]) {
    if (!(required in props)) {
      return fail(`${path}.${required}`, "required prop is missing");
    }
  }

  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    const propPath = `${path}.${key}`;
    switch (component) {
      case "VStack":
      case "HStack": {
        if (key === "gap" || key === "padding") {
          const error = expectSpacing(value, propPath);
          if (error) return error;
        } else if (key === "align") {
          if (typeof value !== "string" || !ALIGN.has(value)) {
            return fail(propPath, "must be start, center, end, or stretch");
          }
        }
        next[key] = value;
        break;
      }
      case "Grid": {
        if (key === "columns") {
          if (
            typeof value !== "number" ||
            !Number.isInteger(value) ||
            value < 1 ||
            value > 4
          ) {
            return fail(propPath, "must be an integer from 1 to 4");
          }
        } else if (key === "gap") {
          const error = expectSpacing(value, propPath);
          if (error) return error;
        }
        next[key] = value;
        break;
      }
      case "Card": {
        if (key === "variant") {
          if (typeof value !== "string" || !CARD_VARIANTS.has(value)) {
            return fail(propPath, "unsupported card variant");
          }
        } else if (key === "padding") {
          const error = expectSpacing(value, propPath);
          if (error) return error;
        }
        next[key] = value;
        break;
      }
      case "Heading": {
        if (key === "text") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "level") {
          if (typeof value !== "number" || !HEADING_LEVELS.has(value)) {
            return fail(propPath, "must be 1, 2, 3, or 4");
          }
          next[key] = value;
        }
        break;
      }
      case "Text": {
        if (key === "text") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "type") {
          if (typeof value !== "string" || !TEXT_TYPES.has(value)) {
            return fail(propPath, "unsupported text type");
          }
          next[key] = value;
        }
        break;
      }
      case "Button": {
        if (key === "label") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "variant") {
          if (typeof value !== "string" || !BUTTON_VARIANTS.has(value)) {
            return fail(propPath, "unsupported button variant");
          }
          next[key] = value;
        }
        break;
      }
      case "TextInput":
      case "TextArea": {
        if (key === "label") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "defaultValue") {
          if (typeof value !== "string") {
            return fail(propPath, "must be a string");
          }
          next[key] = value;
        }
        break;
      }
      case "Switch":
      case "CheckboxInput": {
        if (key === "label") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "defaultValue") {
          if (typeof value !== "boolean") {
            return fail(propPath, "must be a boolean");
          }
          next[key] = value;
        }
        break;
      }
      case "Badge": {
        if (key === "label") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "variant") {
          if (typeof value !== "string" || !BADGE_VARIANTS.has(value)) {
            return fail(propPath, "unsupported badge variant");
          }
          next[key] = value;
        }
        break;
      }
      case "Banner": {
        if (key === "status") {
          if (typeof value !== "string" || !BANNER_STATUSES.has(value)) {
            return fail(propPath, "unsupported banner status");
          }
          next[key] = value;
        } else if (key === "title" || key === "description") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        }
        break;
      }
      case "ProgressBar": {
        if (key === "label") {
          const text = validateLocalizedText(value, propPath);
          if (!text.ok) return text;
          next[key] = text.text;
        } else if (key === "value") {
          if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
            return fail(propPath, "must be a finite number from 0 to 100");
          }
          next[key] = value;
        }
        break;
      }
      case "Avatar": {
        if (key === "name") {
          if (typeof value !== "string") {
            return fail(propPath, "must be a string");
          }
          next[key] = value;
        }
        break;
      }
      case "Divider":
        break;
      default: {
        const exhaustive: never = component;
        return fail(path, `unknown component ${String(exhaustive)}`);
      }
    }
  }
  return { ok: true, props: next };
}

type WalkState = {
  ids: Set<string>;
  nodes: number;
};

function validateNode(
  value: unknown,
  path: string,
  depth: number,
  state: WalkState,
): ValidationFailure | NodeOk {
  if (depth > MAX_DEPTH) {
    return fail(path, `exceeds maximum depth of ${MAX_DEPTH}`);
  }
  if (!isPlainObject(value)) {
    return fail(path, "must be an object");
  }
  for (const key of Object.keys(value)) {
    if (key !== "id" && key !== "component" && key !== "props" && key !== "children") {
      return fail(`${path}.${key}`, `unknown node property "${key}"`);
    }
    if (hasForbiddenKey(key) && key !== "children") {
      return fail(`${path}.${key}`, `unknown node property "${key}"`);
    }
  }
  if (typeof value.id !== "string" || !ID_PATTERN.test(value.id)) {
    return fail(`${path}.id`, "must match ^[a-z][a-z0-9-]{0,39}$");
  }
  if (state.ids.has(value.id)) {
    return fail(`${path}.id`, `duplicate id "${value.id}"`);
  }
  state.ids.add(value.id);
  state.nodes += 1;
  if (state.nodes > MAX_NODES) {
    return fail(path, `exceeds maximum of ${MAX_NODES} nodes`);
  }
  if (typeof value.component !== "string" || !isComponentName(value.component)) {
    return fail(`${path}.component`, "unknown component");
  }
  const props = validateProps(value.component, value.props, `${path}.props`);
  if (!props.ok) return props;

  const node: LayoutNode = {
    id: value.id,
    component: value.component,
    props: props.props,
  };

  if ("children" in value) {
    if (!isContainer(value.component)) {
      return fail(`${path}.children`, "leaf components cannot have children");
    }
    if (!Array.isArray(value.children)) {
      return fail(`${path}.children`, "must be an array");
    }
    if (value.children.length > MAX_CHILDREN) {
      return fail(`${path}.children`, `must have at most ${MAX_CHILDREN} children`);
    }
    const children: LayoutNode[] = [];
    for (let i = 0; i < value.children.length; i += 1) {
      const child = validateNode(
        value.children[i],
        `${path}.children[${i}]`,
        depth + 1,
        state,
      );
      if (!child.ok) return child;
      children.push(child.node);
    }
    node.children = children;
  }

  return { ok: true, node };
}

export function validateSpec(input: unknown): ValidationResult {
  if (!isPlainObject(input)) {
    return fail("", "spec must be an object");
  }
  for (const key of Object.keys(input)) {
    if (key !== "version" && key !== "title" && key !== "root") {
      return fail(key, `unknown top-level property "${key}"`);
    }
  }
  if (input.version !== 1) {
    return fail("version", "must be 1");
  }
  const title = validateLocalizedText(input.title, "title");
  if (!title.ok) return title;
  const root = validateNode(input.root, "root", 1, { ids: new Set(), nodes: 0 });
  if (!root.ok) return root;
  const spec: LayoutSpec = {
    version: 1,
    title: title.text,
    root: root.node,
  };
  return { ok: true, spec };
}

export function parseAndValidate(text: string): ValidationResult {
  if (utf8Bytes(text) > MAX_INPUT_BYTES) {
    return fail("", `input exceeds ${MAX_INPUT_BYTES} bytes`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text, (key, value) => {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        throw new Error("forbidden key");
      }
      return value;
    });
  } catch {
    return fail("", "invalid JSON");
  }
  return validateSpec(parsed);
}

export function schemaComponentNames(): string[] {
  return [...COMPONENT_NAMES];
}

export function schemaContainerNames(): string[] {
  return [...CONTAINER_COMPONENTS];
}
