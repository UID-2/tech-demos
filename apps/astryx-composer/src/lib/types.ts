export const LOCALES = ["en", "fr-FR", "es-ES", "ar-SA"] as const;
export type Locale = (typeof LOCALES)[number];

export const SPACING = [0, 1, 2, 3, 4, 5, 6, 8, 10] as const;
export type Spacing = (typeof SPACING)[number];

export type LocalizedText =
  | string
  | {
      en: string;
      "fr-FR"?: string;
      "es-ES"?: string;
      "ar-SA"?: string;
    };

export const COMPONENT_NAMES = [
  "VStack",
  "HStack",
  "Grid",
  "Card",
  "Heading",
  "Text",
  "Button",
  "TextInput",
  "TextArea",
  "Switch",
  "CheckboxInput",
  "Badge",
  "Banner",
  "ProgressBar",
  "Avatar",
  "Divider",
] as const;

export type ComponentName = (typeof COMPONENT_NAMES)[number];

export const CONTAINER_COMPONENTS = ["VStack", "HStack", "Grid", "Card"] as const;
export type ContainerComponent = (typeof CONTAINER_COMPONENTS)[number];

export type Align = "start" | "center" | "end" | "stretch";

export type LayoutNode = {
  id: string;
  component: ComponentName;
  props: Record<string, unknown>;
  children?: LayoutNode[];
};

export type LayoutSpec = {
  version: 1;
  title: LocalizedText;
  root: LayoutNode;
};

export type ValidationSuccess = { ok: true; spec: LayoutSpec };
export type ValidationFailure = { ok: false; path: string; message: string };
export type ValidationResult = ValidationSuccess | ValidationFailure;

export type InterpretResult = {
  spec: LayoutSpec;
  notes: string[];
};

export const PRESET_IDS = [
  "settings",
  "pricing",
  "contact",
  "signin",
  "dashboard",
] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export const CATALOG_CATEGORIES = [
  "Layout",
  "Content",
  "Actions",
  "Forms",
  "Feedback",
] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function isComponentName(value: string): value is ComponentName {
  return (COMPONENT_NAMES as readonly string[]).includes(value);
}

export function isContainer(component: ComponentName): component is ContainerComponent {
  return (CONTAINER_COMPONENTS as readonly string[]).includes(component);
}

export function cloneJson<T>(value: T): T {
  return structuredClone(value);
}
