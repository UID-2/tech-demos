import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SUGGESTED_PROMPTS } from "@/lib/prompts";

export function PromptList() {
  const [copied, setCopied] = useState<string | null>(null);

  async function copyPrompt(prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(prompt);
      window.setTimeout(() => {
        setCopied((current) => (current === prompt ? null : current));
      }, 1500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <Card
      size="sm"
      className="flex-none rounded-none ring-0 border-t lg:w-80 lg:border-t-0 lg:border-l"
    >
      <CardHeader className="gap-1">
        <CardTitle>Try asking</CardTitle>
        <CardDescription>
          Copy a prompt into the framed chat. Replies come from chadcn&apos;s
          built-in simulation. No files are read and no commands run.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pb-3">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <div key={prompt} className="flex flex-col gap-2 border px-2 py-2">
            <p className="min-w-0 text-xs">{prompt}</p>
            <Button
              variant="outline"
              size="xs"
              className="self-start"
              onClick={() => {
                void copyPrompt(prompt);
              }}
            >
              {copied === prompt ? "Copied" : "Copy"}
            </Button>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Independent demo. Not affiliated with chadcn, shadcn/ui, or Qt.
        </p>
      </CardContent>
    </Card>
  );
}
