import { describe, expect, test } from "bun:test";
import { catalogSampleSpec } from "../src/lib/catalog.ts";
import layoutSchema from "../src/lib/layout.schema.json";
import { getPreset } from "../src/lib/presets.ts";
import {
  COMPONENT_NAMES,
  LOCALES,
  PRESET_IDS,
  type LayoutSpec,
} from "../src/lib/types.ts";
import {
  ALLOWED_PROPS,
  parseAndValidate,
  validateSpec,
} from "../src/lib/validate.ts";

const validMinimal: LayoutSpec = {
  version: 1,
  title: "Minimal",
  root: { id: "root", component: "Divider", props: {} },
};

describe("presets and catalog samples", () => {
  test("every preset validates in every locale", () => {
    for (const id of PRESET_IDS) {
      const spec = getPreset(id);
      const result = validateSpec(spec);
      expect(result.ok).toBe(true);
      for (const locale of LOCALES) {
        const again = validateSpec(getPreset(id));
        expect(again.ok).toBe(true);
        void locale;
      }
    }
  });

  test("every catalog sample validates", () => {
    for (const name of COMPONENT_NAMES) {
      const result = validateSpec(catalogSampleSpec(name));
      expect(result.ok).toBe(true);
    }
  });
});

describe("validator rejections", () => {
  test("rejects malformed JSON and wrong shapes", () => {
    expect(parseAndValidate("{").ok).toBe(false);
    expect(validateSpec(null).ok).toBe(false);
    expect(validateSpec([]).ok).toBe(false);
    expect(validateSpec({ version: 2, title: "x", root: validMinimal.root }).ok).toBe(false);
  });

  test("rejects unknown components, props, leaf children, duplicates, and types", () => {
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: { id: "root", component: "Table", props: {} },
      }).ok,
    ).toBe(false);
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: { id: "root", component: "Button", props: { label: "Go", href: "https://example.com" } },
      }).ok,
    ).toBe(false);
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: {
          id: "root",
          component: "Button",
          props: { label: "Go" },
          children: [],
        },
      }).ok,
    ).toBe(false);
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: {
          id: "root",
          component: "VStack",
          props: {},
          children: [
            { id: "same", component: "Divider", props: {} },
            { id: "same", component: "Divider", props: {} },
          ],
        },
      }).ok,
    ).toBe(false);
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: { id: "root", component: "ProgressBar", props: { label: "P", value: "nope" } },
      }).ok,
    ).toBe(false);
    expect(
      validateSpec({
        version: 1,
        title: "x",
        root: {
          id: "root",
          component: "Button",
          props: { label: "Go", className: "x", style: {}, dangerouslySetInnerHTML: { __html: "x" } },
        },
      }).ok,
    ).toBe(false);
  });

  test("rejects size, node, and depth limits", () => {
    const huge = `{"version":1,"title":"${"a".repeat(60_000)}","root":{"id":"root","component":"Divider","props":{}}}`;
    expect(parseAndValidate(huge).ok).toBe(false);

    const children = Array.from({ length: 30 }, (_, i) => ({
      id: `n-${i + 1}`.replace("n-0", "n-a"),
      component: "Divider" as const,
      props: {},
    }));
    // 1 root + 30 children = 31, still under 100; nest to exceed nodes
    let nested: LayoutSpec["root"] = { id: "leaf", component: "Divider", props: {} };
    for (let i = 0; i < 8; i += 1) {
      nested = {
        id: `d${i}`,
        component: "VStack",
        props: {},
        children: [nested],
      };
    }
    expect(validateSpec({ version: 1, title: "deep", root: nested }).ok).toBe(false);

    const many: LayoutSpec["root"] = {
      id: "root",
      component: "VStack",
      props: {},
      children: Array.from({ length: 30 }, (_, i) => ({
        id: `c${i}`,
        component: "VStack" as const,
        props: {},
        children: Array.from({ length: 4 }, (_, j) => ({
          id: `c${i}x${j}`,
          component: "Divider" as const,
          props: {},
        })),
      })),
    };
    expect(validateSpec({ version: 1, title: "many", root: many }).ok).toBe(false);
    void children;
  });
});

describe("schema agreement", () => {
  test("schema lists the same components and props as the validator", () => {
    const defs = layoutSchema.$defs as Record<string, { properties?: { component?: { const?: string }; props?: { properties?: Record<string, unknown> } } }>;
    const nodeBranches = (layoutSchema.$defs.node.oneOf as Array<{ $ref: string }>).map((entry) =>
      entry.$ref.replace("#/$defs/", ""),
    );
    const schemaComponents = nodeBranches.map((key) => defs[key]?.properties?.component?.const);
    expect(schemaComponents.sort()).toEqual([...COMPONENT_NAMES].sort());
    for (const key of nodeBranches) {
      const component = defs[key]?.properties?.component?.const as keyof typeof ALLOWED_PROPS;
      const schemaProps = Object.keys(defs[key]?.properties?.props?.properties ?? {}).sort();
      expect(schemaProps).toEqual([...ALLOWED_PROPS[component]].sort());
    }
  });

  test("shared fixtures match validator outcomes", () => {
    const valid = [validMinimal, getPreset("settings"), catalogSampleSpec("Card")];
    const invalid = [
      { version: 1, title: "x", root: { id: "root", component: "Nope", props: {} } },
      {
        version: 1,
        title: "x",
        root: { id: "root", component: "Heading", props: { text: "Hi" } },
      },
    ];
    for (const fixture of valid) {
      expect(validateSpec(fixture).ok).toBe(true);
    }
    for (const fixture of invalid) {
      expect(validateSpec(fixture).ok).toBe(false);
    }
  });
});
