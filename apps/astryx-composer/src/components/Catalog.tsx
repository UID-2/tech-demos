import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { CATALOG_SAMPLES, filterCatalog } from "../lib/catalog.ts";
import { t } from "../lib/i18n.ts";
import {
  CATALOG_CATEGORIES,
  type CatalogCategory,
  type LayoutSpec,
  type Locale,
} from "../lib/types.ts";
import { Renderer } from "./Renderer.tsx";

type CatalogProps = {
  locale: Locale;
  query: string;
  category: CatalogCategory | "All";
  insertDisabled: boolean;
  previewWidth: number;
  onQuery: (value: string) => void;
  onCategory: (value: CatalogCategory | "All") => void;
  onInsert: (name: keyof typeof CATALOG_SAMPLES) => void;
  onAction: (label: string) => void;
};

function categoryLabel(locale: Locale, category: CatalogCategory | "All"): string {
  const strings = t(locale);
  switch (category) {
    case "All":
      return strings.catalogAll;
    case "Layout":
      return strings.categoryLayout;
    case "Content":
      return strings.categoryContent;
    case "Actions":
      return strings.categoryActions;
    case "Forms":
      return strings.categoryForms;
    case "Feedback":
      return strings.categoryFeedback;
    default: {
      const exhaustive: never = category;
      return exhaustive;
    }
  }
}

export function Catalog({
  locale,
  query,
  category,
  insertDisabled,
  previewWidth,
  onQuery,
  onCategory,
  onInsert,
  onAction,
}: CatalogProps) {
  const strings = t(locale);
  const entries = filterCatalog(query, category);
  return (
    <VStack gap={4} data-testid="catalog">
      <Heading level={2}>{strings.catalogTitle}</Heading>
      <HStack gap={3} wrap="wrap">
        <TextInput
          label={strings.catalogSearch}
          value={query}
          onChange={onQuery}
          width={280}
        />
        <Selector
          label={strings.catalogCategory}
          value={category}
          onChange={(value) => {
            if (value === "All" || (CATALOG_CATEGORIES as readonly string[]).includes(value ?? "")) {
              onCategory((value ?? "All") as CatalogCategory | "All");
            }
          }}
          options={[
            { value: "All", label: strings.catalogAll },
            ...CATALOG_CATEGORIES.map((item) => ({
              value: item,
              label: categoryLabel(locale, item),
            })),
          ]}
        />
      </HStack>
      {entries.length === 0 ? (
        <EmptyState
          title={strings.catalogEmpty}
          description={strings.catalogEmptyDescription}
        />
      ) : (
        <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
          {entries.map((entry) => {
            const sample = CATALOG_SAMPLES[entry.name];
            const spec: LayoutSpec = {
              version: 1,
              title: entry.name,
              root: sample,
            };
            return (
              <Card key={entry.name} padding={4} data-testid={`catalog-${entry.name}`}>
                <VStack gap={3}>
                  <HStack gap={2} wrap="wrap" align="center">
                    <Heading level={3}>{entry.name}</Heading>
                    <Text type="supporting">{categoryLabel(locale, entry.category)}</Text>
                  </HStack>
                  <Text type="supporting" display="block">
                    <span lang="en">{entry.description}</span>
                  </Text>
                  <Text type="code" display="block">
                    {strings.catalogImport}: {entry.importPath}
                  </Text>
                  <Text type="supporting" display="block">
                    {strings.catalogProps}: {entry.allowedProps.join(", ") || "—"}
                  </Text>
                  <Renderer
                    spec={spec}
                    locale={locale}
                    resetKey={`catalog-${entry.name}-${locale}`}
                    previewWidth={previewWidth}
                    onAction={onAction}
                  />
                  <CodeBlock
                    code={`import {${entry.name}} from '${entry.importPath}';`}
                    language="tsx"
                    hasCopyButton
                    width="100%"
                  />
                  <Button
                    label={strings.catalogInsert}
                    variant="secondary"
                    isDisabled={insertDisabled}
                    onClick={() => onInsert(entry.name)}
                  />
                </VStack>
              </Card>
            );
          })}
        </Grid>
      )}
    </VStack>
  );
}
