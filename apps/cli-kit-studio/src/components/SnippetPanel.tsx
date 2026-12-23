import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  runScript,
  snippetFor,
  type SnippetLang,
  type SnippetTarget,
} from "@/snippets/snippets";
import type { RunStep } from "@/state/run";

const LANGS: { id: SnippetLang; label: string }[] = [
  { id: "node", label: "Node" },
  { id: "python", label: "Python" },
  { id: "plop", label: "Plop" },
  { id: "shell", label: "Shell" },
];

export function SnippetPanel({
  target,
  steps,
}: {
  target: SnippetTarget;
  steps: RunStep[];
}) {
  const [lang, setLang] = useState<SnippetLang>("node");
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1200);
  }

  return (
    <div className="flex flex-col gap-3" data-testid="snippet-panel">
      <Tabs value={lang} onValueChange={(value) => setLang(value as SnippetLang)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            {LANGS.map((item) => (
              <TabsTrigger key={item.id} value={item.id} data-testid={`tab-${item.id}`}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <Button
            type="button"
            size="sm"
            onClick={() => copy(snippetFor(lang, target), "snippet")}
            data-testid="copy-snippet"
          >
            {copied === "snippet" ? "Copied" : "Copy"}
          </Button>
        </div>
        {LANGS.map((item) => (
          <TabsContent key={item.id} value={item.id}>
            <pre className="overflow-x-auto border bg-muted/40 p-3 text-[11px] leading-5 whitespace-pre-wrap">
              {snippetFor(item.id, target)}
            </pre>
          </TabsContent>
        ))}
      </Tabs>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => copy(runScript("node", steps), "run-node")}
          data-testid="copy-run-node"
        >
          {copied === "run-node" ? "Copied" : "Copy run as script (Node)"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => copy(runScript("python", steps), "run-python")}
          data-testid="copy-run-python"
        >
          {copied === "run-python" ? "Copied" : "Copy run as script (Python)"}
        </Button>
      </div>
    </div>
  );
}
