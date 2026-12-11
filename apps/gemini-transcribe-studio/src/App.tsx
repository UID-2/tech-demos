import { useEffect, useState } from "react";
import { fetchServerConfig } from "@/api";
import { FileTab } from "@/components/FileTab";
import { LiveTab } from "@/components/LiveTab";
import { ModeSwitch, type AppMode } from "@/components/ModeSwitch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function App() {
  const [hasKey, setHasKey] = useState(false);
  const [mode, setMode] = useState<AppMode>("mock");

  useEffect(() => {
    let cancelled = false;
    void fetchServerConfig().then((config) => {
      if (!cancelled) setHasKey(config.hasKey);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-5 py-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-medium tracking-tight">Gemini Transcribe Studio</h1>
            <Badge variant={mode === "mock" ? "secondary" : "default"}>
              {mode === "mock" ? "Mock" : "Live"}
            </Badge>
          </div>
          <ModeSwitch
            mode={mode}
            hasKey={hasKey}
            onChange={(next) => {
              if (next === "live" && !hasKey) return;
              setMode(next);
            }}
          />
        </div>
        <p className="text-muted-foreground max-w-3xl">
          Gemini Transcribe Live 1 streams interim captions that firm into final segments. Gemini
          Transcribe 1 turns a file into words with timestamps and speaker labels.
        </p>
        <nav className="flex flex-wrap gap-4">
          <a
            className="underline-offset-2 hover:underline"
            href="https://x.com/smartcoded/status/2131298428080603461"
            target="_blank"
            rel="noreferrer"
          >
            Source post
          </a>
          <a
            className="underline-offset-2 hover:underline"
            href="https://ai.google.dev/gemini-api/docs/transcribe"
            target="_blank"
            rel="noreferrer"
          >
            File transcription docs
          </a>
          <a
            className="underline-offset-2 hover:underline"
            href="https://ai.google.dev/gemini-api/docs/live-api/live-transcribe"
            target="_blank"
            rel="noreferrer"
          >
            Live transcription docs
          </a>
        </nav>
      </header>
      <Separator />
      <Tabs defaultValue="live">
        <TabsList>
          <TabsTrigger value="live">Live</TabsTrigger>
          <TabsTrigger value="file">File</TabsTrigger>
        </TabsList>
        <TabsContent value="live">
          <LiveTab key={mode} mode={mode} />
        </TabsContent>
        <TabsContent value="file">
          <FileTab key={mode} mode={mode} />
        </TabsContent>
      </Tabs>
    </main>
  );
}
