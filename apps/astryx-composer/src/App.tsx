import { AppShell } from "@astryxdesign/core/AppShell";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import {
  InternationalizationProvider,
  getLocaleDirection,
  type ProviderMessagesByLocale,
} from "@astryxdesign/core/i18n";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Theme } from "@astryxdesign/core/theme";
import { TopNav } from "@astryxdesign/core/TopNav";
import { VStack } from "@astryxdesign/core/VStack";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { useEffect, useMemo, useRef, useState } from "react";
import { Catalog } from "./components/Catalog.tsx";
import { Renderer } from "./components/Renderer.tsx";
import { SpecEditor } from "./components/SpecEditor.tsx";
import { examplePrompts, LOCALE_NATIVE_NAMES, t } from "./lib/i18n.ts";
import { insertSample } from "./lib/insert.ts";
import { interpret } from "./lib/interpret.ts";
import { getPreset } from "./lib/presets.ts";
import {
  cloneJson,
  isLocale,
  LOCALES,
  type CatalogCategory,
  type LayoutSpec,
  type Locale,
  type PresetId,
} from "./lib/types.ts";
import { parseAndValidate } from "./lib/validate.ts";
import { CATALOG_SAMPLES } from "./lib/catalog.ts";

type Mode = "light" | "dark";
type InterpreterMode = "scripted" | "live";

function apiUrl(path: string): string {
  const cleaned = path.replace(/^\//, "");
  return new URL(cleaned, new URL(".", window.location.href)).href;
}

function pretty(spec: LayoutSpec): string {
  return `${JSON.stringify(spec, null, 2)}\n`;
}

async function loadLocaleCatalog(locale: Locale): Promise<ProviderMessagesByLocale> {
  switch (locale) {
    case "en":
      return {};
    case "fr-FR": {
      const catalog = await import("@astryxdesign/core/locales/fr-FR.generated.js");
      return { "fr-FR": catalog.default };
    }
    case "es-ES": {
      const catalog = await import("@astryxdesign/core/locales/es-ES.generated.js");
      return { "es-ES": catalog.default };
    }
    case "ar-SA": {
      const catalog = await import("@astryxdesign/core/locales/ar-SA.generated.js");
      return { "ar-SA": catalog.default };
    }
    default: {
      const exhaustive: never = locale;
      return exhaustive;
    }
  }
}

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [messages, setMessages] = useState<ProviderMessagesByLocale>({});
  const [mode, setMode] = useState<Mode>("light");
  const [interpreter, setInterpreter] = useState<InterpreterMode>("scripted");
  const [liveAvailable, setLiveAvailable] = useState(false);
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [status, setStatus] = useState<
    { kind: "warning"; message: string } | { kind: "demo"; label: string } | null
  >(null);
  const [liveError, setLiveError] = useState(false);
  const [busy, setBusy] = useState(false);
  const initial = useMemo(() => getPreset("settings"), []);
  const [spec, setSpec] = useState<LayoutSpec>(initial);
  const [generated, setGenerated] = useState<LayoutSpec>(initial);
  const [draft, setDraft] = useState(pretty(initial));
  const [draftError, setDraftError] = useState<{ path: string; message: string } | null>(null);
  const [resetKey, setResetKey] = useState("settings-0");
  const [previewWidth, setPreviewWidth] = useState(800);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CatalogCategory | "All">("All");
  const previewRef = useRef<HTMLDivElement | null>(null);
  const localeRequest = useRef(0);
  const generateRequest = useRef(0);
  const strings = t(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = getLocaleDirection(locale);
  }, [locale]);

  useEffect(() => {
    const node = previewRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? node.clientWidth;
      setPreviewWidth(width);
    });
    observer.observe(node);
    setPreviewWidth(node.clientWidth);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl("api/status"))
      .then(async (response) => {
        const type = response.headers.get("content-type") ?? "";
        if (!response.ok || !type.includes("application/json")) {
          if (!cancelled) setLiveAvailable(false);
          return;
        }
        const body = (await response.json()) as { liveAvailable?: boolean };
        if (!cancelled) setLiveAvailable(body.liveAvailable === true);
      })
      .catch(() => {
        if (!cancelled) setLiveAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function changeLocale(next: Locale) {
    const requestId = localeRequest.current + 1;
    localeRequest.current = requestId;
    const catalog = await loadLocaleCatalog(next);
    if (localeRequest.current !== requestId) return;
    setMessages(catalog);
    setLocale(next);
  }

  function applySpec(next: LayoutSpec, nextNotes: string[], resetControls: boolean) {
    const copy = cloneJson(next);
    setSpec(copy);
    setGenerated(cloneJson(copy));
    setDraft(pretty(copy));
    setDraftError(null);
    setNotes(nextNotes);
    setLiveError(false);
    setStatus(null);
    if (resetControls) setResetKey(`${Date.now()}`);
  }

  function invalidateLiveRequest() {
    generateRequest.current += 1;
    setBusy(false);
  }

  function loadPreset(id: PresetId) {
    invalidateLiveRequest();
    applySpec(getPreset(id), [], true);
  }

  async function generate() {
    const trimmed = description.trim();
    if (!trimmed) {
      setStatus({ kind: "warning", message: strings.emptyDescription });
      return;
    }
    if (description.length > 1000) {
      setStatus({ kind: "warning", message: strings.descriptionTooLong });
      return;
    }
    if (interpreter === "live" && liveAvailable) {
      const requestId = generateRequest.current + 1;
      generateRequest.current = requestId;
      setBusy(true);
      setLiveError(false);
      try {
        const response = await fetch(apiUrl("api/generate"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description: trimmed, locale }),
        });
        const body = (await response.json()) as { spec?: LayoutSpec; error?: string };
        if (generateRequest.current !== requestId) return;
        if (!response.ok || !body.spec) {
          setLiveError(true);
          return;
        }
        const validated = parseAndValidate(JSON.stringify(body.spec));
        if (!validated.ok) {
          setLiveError(true);
          return;
        }
        applySpec(validated.spec, [], true);
      } catch {
        if (generateRequest.current === requestId) setLiveError(true);
      } finally {
        if (generateRequest.current === requestId) setBusy(false);
      }
      return;
    }
    invalidateLiveRequest();
    const result = interpret(trimmed, locale);
    applySpec(result.spec, result.notes, true);
  }

  function onDraftChange(value: string) {
    invalidateLiveRequest();
    setDraft(value);
    const result = parseAndValidate(value);
    if (!result.ok) {
      setDraftError({ path: result.path, message: result.message });
      return;
    }
    setDraftError(null);
    setSpec(result.spec);
  }

  const page = (
    <AppShell
      height="auto"
      contentPadding={4}
      topNav={
        <TopNav
          label={strings.appTitle}
          heading={<Heading level={3}>{strings.appTitle}</Heading>}
          endContent={
            <HStack gap={2} wrap="wrap" align="center">
              <Selector
                label={strings.localeLabel}
                isLabelHidden
                value={locale}
                onChange={(value) => {
                  if (value && isLocale(value)) void changeLocale(value);
                }}
                options={LOCALES.map((item) => ({
                  value: item,
                  label: LOCALE_NATIVE_NAMES[item],
                }))}
              />
              <Button
                label={mode === "light" ? strings.themeDark : strings.themeLight}
                variant="secondary"
                onClick={() => setMode((current) => (current === "light" ? "dark" : "light"))}
                data-testid="theme-toggle"
              />
            </HStack>
          }
        />
      }
    >
      <VStack gap={5} className="composer-page">
        <VStack gap={2}>
          <Text type="supporting" display="block">
            {strings.appSubtitle}
          </Text>
          <HStack gap={2} wrap="wrap" align="center">
            <Badge
              label={interpreter === "scripted" ? strings.scriptedMode : strings.liveMode}
              variant={interpreter === "scripted" ? "info" : "warning"}
            />
            {liveAvailable ? (
              <Selector
                label={strings.modeLabel}
                value={interpreter}
                onChange={(value) => {
                  if (value === "scripted" || value === "live") setInterpreter(value);
                }}
                options={[
                  { value: "scripted", label: strings.scriptedMode },
                  { value: "live", label: strings.liveMode },
                ]}
              />
            ) : null}
          </HStack>
        </VStack>

        <Card padding={4}>
          <VStack gap={3}>
            <div
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  void generate();
                }
              }}
            >
              <TextArea
                label={strings.descriptionLabel}
                placeholder={strings.descriptionPlaceholder}
                value={description}
                onChange={setDescription}
                rows={3}
                width="100%"
              />
            </div>
            {status?.kind === "warning" ? (
              <Banner status="warning" title={status.message} collapsible={false} />
            ) : null}
            {liveError ? (
              <Banner
                status="error"
                title={strings.liveError}
                collapsible={false}
                endContent={
                  <Button
                    label={strings.useScripted}
                    variant="secondary"
                    onClick={() => {
                      setInterpreter("scripted");
                      setLiveError(false);
                      invalidateLiveRequest();
                      const result = interpret(description.trim(), locale);
                      applySpec(result.spec, result.notes, true);
                    }}
                  />
                }
              />
            ) : null}
            <HStack gap={2} wrap="wrap">
              <Button
                label={busy ? strings.generating : strings.generate}
                variant="primary"
                onClick={() => {
                  void generate();
                }}
                data-testid="generate"
              />
            </HStack>
            <Text type="label">{strings.examplePrompts}</Text>
            <HStack gap={2} wrap="wrap">
              {examplePrompts(locale).map((prompt) => (
                <Button
                  key={prompt}
                  label={prompt}
                  variant="ghost"
                  onClick={() => setDescription(prompt)}
                />
              ))}
            </HStack>
            <Text type="label">{strings.presets}</Text>
            <HStack gap={2} wrap="wrap" data-testid="preset-controls">
              <Button label={strings.presetSettings} variant="secondary" onClick={() => loadPreset("settings")} />
              <Button label={strings.presetPricing} variant="secondary" onClick={() => loadPreset("pricing")} />
              <Button label={strings.presetContact} variant="secondary" onClick={() => loadPreset("contact")} />
              <Button label={strings.presetSignin} variant="secondary" onClick={() => loadPreset("signin")} />
              <Button label={strings.presetDashboard} variant="secondary" onClick={() => loadPreset("dashboard")} />
            </HStack>
            {notes.length > 0 ? (
              <Banner status="info" title={strings.notes} description={notes.join(" ")} collapsible={false} />
            ) : null}
          </VStack>
        </Card>

        <div className="composer-split">
          <Card padding={4}>
            <VStack gap={3}>
              <Heading level={2}>{strings.preview}</Heading>
              <Text type="supporting">{resolveTitle(spec, locale)}</Text>
              <div ref={previewRef} className="preview-pane">
                <Renderer
                  spec={spec}
                  locale={locale}
                  resetKey={resetKey}
                  previewWidth={previewWidth}
                  onAction={(label) => setStatus({ kind: "demo", label })}
                />
              </div>
            </VStack>
          </Card>
          <Card padding={4}>
            <SpecEditor
              locale={locale}
              value={draft}
              errorPath={draftError?.path ?? null}
              errorMessage={draftError?.message ?? null}
              onChange={onDraftChange}
              onReset={() => {
                invalidateLiveRequest();
                setDraft(pretty(generated));
                setSpec(cloneJson(generated));
                setDraftError(null);
              }}
            />
          </Card>
        </div>

        {status?.kind === "demo" ? (
          <Banner
            status="success"
            title={`${strings.demoAction}: ${status.label}`}
            collapsible={false}
          />
        ) : null}

        <Catalog
          locale={locale}
          query={query}
          category={category}
          insertDisabled={draftError !== null}
          previewWidth={previewWidth}
          onQuery={setQuery}
          onCategory={setCategory}
          onAction={(label) => setStatus({ kind: "demo", label })}
          onInsert={(name) => {
            const result = insertSample(spec, CATALOG_SAMPLES[name]);
            if (!result.ok) {
              setStatus({ kind: "warning", message: result.message });
              return;
            }
            invalidateLiveRequest();
            setSpec(result.spec);
            setGenerated(cloneJson(result.spec));
            setDraft(pretty(result.spec));
            setDraftError(null);
          }}
        />
      </VStack>
    </AppShell>
  );

  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <Theme theme={neutralTheme} mode={mode}>
        {page}
      </Theme>
    </InternationalizationProvider>
  );
}

function resolveTitle(spec: LayoutSpec, locale: Locale): string {
  if (typeof spec.title === "string") return spec.title;
  return spec.title[locale] || spec.title.en;
}
