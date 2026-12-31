import metadata from "./catalog-metadata.json";
import type { CatalogCategory, ComponentName, LayoutNode } from "./types.ts";

export type CatalogMetadata = {
  name: ComponentName;
  category: CatalogCategory;
  description: string;
  keywords: string[];
  importPath: string;
  allowedProps: string[];
};

export const CATALOG_METADATA = metadata as CatalogMetadata[];

export const CATALOG_SAMPLES: Record<ComponentName, LayoutNode> = {
  VStack: {
    id: "sample-vstack",
    component: "VStack",
    props: { gap: 2 },
    children: [
      { id: "sample-vstack-a", component: "Text", props: { text: "First row" } },
      { id: "sample-vstack-b", component: "Text", props: { text: "Second row" } },
    ],
  },
  HStack: {
    id: "sample-hstack",
    component: "HStack",
    props: { gap: 2, align: "center" },
    children: [
      { id: "sample-hstack-a", component: "Badge", props: { label: "Alpha", variant: "info" } },
      { id: "sample-hstack-b", component: "Badge", props: { label: "Beta", variant: "neutral" } },
    ],
  },
  Grid: {
    id: "sample-grid",
    component: "Grid",
    props: { columns: 2, gap: 2 },
    children: [
      {
        id: "sample-grid-a",
        component: "Card",
        props: { padding: 3 },
        children: [{ id: "sample-grid-a-text", component: "Text", props: { text: "Left" } }],
      },
      {
        id: "sample-grid-b",
        component: "Card",
        props: { padding: 3 },
        children: [{ id: "sample-grid-b-text", component: "Text", props: { text: "Right" } }],
      },
    ],
  },
  Card: {
    id: "sample-card",
    component: "Card",
    props: { padding: 4, variant: "muted" },
    children: [
      { id: "sample-card-title", component: "Heading", props: { text: "Sample card", level: 4 } },
      { id: "sample-card-text", component: "Text", props: { text: "A fictional catalog example." } },
    ],
  },
  Heading: {
    id: "sample-heading",
    component: "Heading",
    props: { text: "Sample heading", level: 3 },
  },
  Text: {
    id: "sample-text",
    component: "Text",
    props: { text: "Sample body text", type: "body" },
  },
  Button: {
    id: "sample-button",
    component: "Button",
    props: { label: "Sample action", variant: "primary" },
  },
  TextInput: {
    id: "sample-input",
    component: "TextInput",
    props: { label: "Sample field", defaultValue: "Alex Rivera" },
  },
  TextArea: {
    id: "sample-textarea",
    component: "TextArea",
    props: { label: "Sample notes", defaultValue: "Fictional notes" },
  },
  Switch: {
    id: "sample-switch",
    component: "Switch",
    props: { label: "Sample toggle", defaultValue: true },
  },
  CheckboxInput: {
    id: "sample-checkbox",
    component: "CheckboxInput",
    props: { label: "Sample checkbox", defaultValue: false },
  },
  Badge: {
    id: "sample-badge",
    component: "Badge",
    props: { label: "Sample", variant: "success" },
  },
  Banner: {
    id: "sample-banner",
    component: "Banner",
    props: {
      status: "info",
      title: "Sample banner",
      description: "Fictional catalog notice.",
    },
  },
  ProgressBar: {
    id: "sample-progress",
    component: "ProgressBar",
    props: { label: "Sample progress", value: 64 },
  },
  Avatar: {
    id: "sample-avatar",
    component: "Avatar",
    props: { name: "Alex Rivera" },
  },
  Divider: {
    id: "sample-divider",
    component: "Divider",
    props: {},
  },
};

export function catalogSampleSpec(name: ComponentName) {
  return {
    version: 1 as const,
    title: `${name} sample`,
    root: CATALOG_SAMPLES[name],
  };
}

export function filterCatalog(
  query: string,
  category: CatalogCategory | "All",
): CatalogMetadata[] {
  const needle = query.trim().toLowerCase();
  return CATALOG_METADATA.filter((entry) => {
    if (category !== "All" && entry.category !== category) return false;
    if (!needle) return true;
    const haystack = [entry.name, entry.description, entry.importPath, ...entry.keywords]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}
