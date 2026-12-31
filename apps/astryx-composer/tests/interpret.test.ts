import { describe, expect, test } from "bun:test";
import { interpret } from "../src/lib/interpret.ts";
import { getPreset, listPresets } from "../src/lib/presets.ts";
import { resolveLocalizedText } from "../src/lib/i18n.ts";
import { insertSample } from "../src/lib/insert.ts";
import { CATALOG_SAMPLES } from "../src/lib/catalog.ts";
import { validateSpec } from "../src/lib/validate.ts";

function titleOf(description: string, locale: "en" | "fr-FR" | "es-ES" | "ar-SA" = "en") {
  const result = interpret(description, locale);
  return resolveLocalizedText(result.spec.title, "en");
}

describe("scripted interpreter", () => {
  test("is deterministic and maps screen keywords", () => {
    const a = interpret("pricing plans", "en");
    const b = interpret("pricing plans", "en");
    expect(a).toEqual(b);
    expect(titleOf("pricing")).toBe("Simple pricing");
    expect(titleOf("contact support")).toBe("Contact us");
    expect(titleOf("please sign in")).toBe("Sign in");
    expect(titleOf("project dashboard")).toBe("Project dashboard");
    expect(titleOf("account settings")).toBe("Account settings");
    expect(titleOf("design in progress")).toBe("Project dashboard");
  });

  test("handles non-English keywords", () => {
    expect(titleOf("tarifs", "fr-FR")).toBe("Simple pricing");
    expect(titleOf("contacto", "es-ES")).toBe("Contact us");
    expect(titleOf("connexion", "fr-FR")).toBe("Sign in");
    expect(titleOf("إعدادات", "ar-SA")).toBe("Account settings");
    expect(titleOf("لوحة", "ar-SA")).toBe("Project dashboard");
  });

  test("applies titles and modifiers", () => {
    const quoted = interpret('settings "Studio prefs"', "en");
    expect(quoted.spec.title).toBe("Studio prefs");
    const oneCard = interpret("pricing card", "en");
    const grid = oneCard.spec.root.children?.find((node) => node.component === "Grid");
    expect(grid?.children?.length).toBe(1);
    const three = interpret("pricing cards", "en");
    const gridThree = three.spec.root.children?.find((node) => node.component === "Grid");
    expect(gridThree?.children?.length).toBe(3);
    const two = interpret("two pricing cards", "en");
    const gridTwo = two.spec.root.children?.find((node) => node.component === "Grid");
    expect(gridTwo?.children?.length).toBe(2);
    const twoPlans = interpret("2 pricing plans", "en");
    const gridPlans = twoPlans.spec.root.children?.find((node) => node.component === "Grid");
    expect(gridPlans?.children?.length).toBe(2);
    const longTitle = interpret(`settings "${"A".repeat(600)}"`, "en");
    expect(typeof longTitle.spec.title === "string" ? longTitle.spec.title.length : 0).toBe(500);
    expect(validateSpec(longTitle.spec).ok).toBe(true);
    const settings = interpret("settings with phone language newsletter", "en");
    const json = JSON.stringify(settings.spec);
    expect(json.includes("phone")).toBe(true);
    expect(json.includes("language")).toBe(true);
    expect(json.includes("newsletter")).toBe(true);
    const compact = interpret("compact contact form", "en");
    expect(compact.spec.root.props.gap).toBe(1);
    const warned = interpret("contact with warning", "en");
    expect(JSON.stringify(warned.spec).includes("warning")).toBe(true);
  });

  test("handles empty, component-only, and unrecognized input", () => {
    const empty = interpret("   ", "en");
    expect(empty.notes.length).toBeGreaterThan(0);
    const components = interpret("add a button and a checkbox", "en");
    expect(components.spec.root.component).toBe("VStack");
    const kinds = (components.spec.root.children ?? []).map((node) => node.component);
    expect(kinds.includes("Button")).toBe(true);
    expect(kinds.includes("CheckboxInput")).toBe(true);
    const unknown = interpret("xyzzy plugh", "en");
    expect(unknown.notes.some((note) => note.toLowerCase().includes("recognize") || note.includes("reconnu") || note.length > 0)).toBe(true);
  });

  test("does not mutate presets", () => {
    const before = JSON.stringify(listPresets());
    interpret("settings with phone", "en");
    interpret("pricing card", "en");
    getPreset("settings").root.props.gap = 10;
    expect(JSON.stringify(listPresets())).toBe(before);
  });
});

describe("locale fallback and insertion", () => {
  test("falls back to English when a translation is missing", () => {
    expect(resolveLocalizedText({ en: "Hello" }, "fr-FR")).toBe("Hello");
    expect(resolveLocalizedText({ en: "Hello", "fr-FR": "Bonjour" }, "fr-FR")).toBe("Bonjour");
    expect(resolveLocalizedText("Plain", "ar-SA")).toBe("Plain");
  });

  test("inserts catalog samples with fresh unique IDs", () => {
    const spec = getPreset("settings");
    const first = insertSample(spec, CATALOG_SAMPLES.Badge);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = insertSample(first.spec, CATALOG_SAMPLES.Badge);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const ids = JSON.stringify(second.spec).match(/"id":"/g) ?? [];
    const unique = new Set(
      [...JSON.stringify(second.spec).matchAll(/"id":"([^"]+)"/g)].map((match) => match[1]),
    );
    expect(unique.size).toBe(ids.length);
    expect(unique.has("sample-badge")).toBe(false);
  });
});
