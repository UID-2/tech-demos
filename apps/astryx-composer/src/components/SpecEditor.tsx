import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import layoutSchema from "../lib/layout.schema.json";
import { t } from "../lib/i18n.ts";
import type { Locale } from "../lib/types.ts";

type SpecEditorProps = {
  locale: Locale;
  value: string;
  errorPath: string | null;
  errorMessage: string | null;
  onChange: (value: string) => void;
  onReset: () => void;
};

function download(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function SpecEditor({
  locale,
  value,
  errorPath,
  errorMessage,
  onChange,
  onReset,
}: SpecEditorProps) {
  const strings = t(locale);
  return (
    <VStack gap={3} className="json-editor" data-testid="json-panel">
      {errorMessage ? (
        <Banner
          status="error"
          title={strings.jsonInvalid}
          description={`${errorPath ? `${errorPath}: ` : ""}${errorMessage}`}
          collapsible={false}
        />
      ) : null}
      <div dir="ltr" className="json-editor-field">
        <TextArea
          label={strings.jsonPanel}
          value={value}
          onChange={onChange}
          rows={22}
          width="100%"
          hasSpellCheck={false}
        />
      </div>
      <HStack gap={2} wrap="wrap">
        <Button
          label={strings.copyJson}
          variant="secondary"
          onClick={() => {
            void navigator.clipboard.writeText(value);
          }}
        />
        <Button
          label={strings.downloadJson}
          variant="secondary"
          onClick={() => download("layout.json", value, "application/json")}
        />
        <Button
          label={strings.downloadSchema}
          variant="secondary"
          onClick={() =>
            download(
              "layout.schema.json",
              `${JSON.stringify(layoutSchema, null, 2)}\n`,
              "application/json",
            )
          }
        />
        <Button label={strings.resetJson} variant="ghost" onClick={onReset} />
      </HStack>
    </VStack>
  );
}
