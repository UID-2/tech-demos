import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CityFrame, type CityHandle } from "@/components/CityFrame.tsx";
import { ShopPanel } from "@/components/ShopPanel.tsx";
import { apiUrl, downloadText } from "@/lib/download.ts";
import { assembleCity } from "@/render/assemble.ts";
import { vendorSources } from "@/render/sources.ts";
import {
  defaultScene,
  imaginaryFromQuery,
  resolveOffline,
  type ResolvedScene,
} from "@/scene/generate.ts";
import { PRESETS, SAMPLE_BUTTONS } from "@/scene/presets.ts";
import { SAMPLE_PLANS } from "@/scene/samples.ts";
import { validateScene, type GeneratedScene } from "@/scene/schema.ts";

function followKeyFor(kind: ResolvedScene["kind"]): string {
  switch (kind) {
    case "generated":
      return "route:commuter";
    case "luna":
      return "route:poster";
    case "tidewick":
      return "route:errands";
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function sceneTitle(scene: ResolvedScene["scene"]): string {
  return typeof scene.title === "string" ? scene.title : "Pixel city";
}

export default function App() {
  const initial = useMemo(() => defaultScene(), []);
  const [query, setQuery] = useState(initial.query);
  const [resolved, setResolved] = useState<ResolvedScene>(initial);
  const [status, setStatus] = useState("Showing the Empire State Building preset.");
  const [mood, setMood] = useState<0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [following, setFollowing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [liveAvailable, setLiveAvailable] = useState(false);
  const [useLive, setUseLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [sceneKey, setSceneKey] = useState(0);
  const cityRef = useRef<CityHandle | null>(null);
  const requestId = useRef(0);
  const liveInFlight = useRef(false);

  const registerCity = useCallback((handle: CityHandle | null) => {
    cityRef.current = handle;
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl("/api/status"))
      .then(async (response) => {
        if (!response.ok) return;
        const body = (await response.json()) as { liveAvailable?: boolean };
        if (!cancelled) setLiveAvailable(Boolean(body.liveAvailable));
      })
      .catch(() => {
        if (!cancelled) setLiveAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyResolved = (next: ResolvedScene, message: string) => {
    requestId.current += 1;
    setResolved(next);
    setSelectedId(null);
    setFollowing(false);
    setLoading(true);
    setLiveError(null);
    setStatus(message);
    setSceneKey((value) => value + 1);
  };

  const submitOffline = (value: string) => {
    const result = resolveOffline(value);
    if ("error" in result) {
      requestId.current += 1;
      setStatus(result.error);
      return;
    }
    applyResolved(
      result,
      result.notice ??
        (result.source === "sample"
          ? `Opened the original ${sceneTitle(result.scene)} sample.`
          : `Generated ${sceneTitle(result.scene)} offline.`),
    );
  };

  const submitLive = async (value: string) => {
    if (liveInFlight.current) {
      setStatus("A live request is already running.");
      return;
    }
    liveInFlight.current = true;
    const id = ++requestId.current;
    setStatus("Asking the live model…");
    setLiveError(null);
    try {
      const response = await fetch(apiUrl("/api/generate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: value }),
      });
      const body = (await response.json()) as { scene?: unknown; error?: string };
      if (id !== requestId.current) return;
      if (!response.ok || !body.scene) {
        setLiveError(body.error ?? "Live generation failed.");
        setStatus("Live generation failed. You can use the offline generator.");
        return;
      }
      const checked = validateScene(body.scene, SAMPLE_PLANS);
      if (!checked.ok || checked.kind !== "generated") {
        setLiveError("The live model returned an invalid scene.");
        setStatus("Live generation failed. You can use the offline generator.");
        return;
      }
      applyResolved(
        {
          scene: checked.scene as GeneratedScene,
          kind: "generated",
          source: "live",
          label: "Fictional scene",
          query: value,
        },
        `Generated ${sceneTitle(checked.scene as GeneratedScene)} with the live model.`,
      );
    } catch {
      if (id !== requestId.current) return;
      setLiveError("Live generation failed.");
      setStatus("Live generation failed. You can use the offline generator.");
    } finally {
      liveInFlight.current = false;
      setStatus((current) =>
        current === "A live request is already running."
          ? "The earlier live request finished. Submit again to use the live model."
          : current,
      );
    }
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (useLive && liveAvailable) {
      const trimmed = query.trim();
      if (!trimmed) {
        requestId.current += 1;
        setStatus("Enter a neighborhood or landmark.");
        return;
      }
      if (query.length > 100) {
        requestId.current += 1;
        setStatus("Use 100 characters or fewer.");
        return;
      }
      void submitLive(query);
      return;
    }
    submitOffline(query);
  };

  const followKey = followKeyFor(resolved.kind);

  return (
    <div className="flex min-h-full flex-col bg-background text-foreground">
      <header className="flex flex-col gap-3 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-medium">Pixel My Block</h1>
          <Badge variant="secondary">{useLive && liveAvailable ? "Live model" : "Offline"}</Badge>
          {liveAvailable ? (
            <Button
              type="button"
              size="sm"
              variant={useLive ? "default" : "outline"}
              onClick={() => setUseLive((value) => !value)}
            >
              Use live model
            </Button>
          ) : null}
        </div>
        <form className="flex flex-wrap gap-2" onSubmit={onSubmit}>
          <Input
            aria-label="Neighborhood or landmark"
            placeholder="Neighborhood or landmark"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="max-w-md"
          />
          <Button type="submit">Show city</Button>
        </form>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery(preset.title);
                submitOffline(preset.title);
              }}
            >
              {preset.title}
            </Button>
          ))}
          {SAMPLE_BUTTONS.map((sample) => (
            <Button
              key={sample.id}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery(sample.title);
                submitOffline(sample.title);
              }}
            >
              {sample.title}
            </Button>
          ))}
        </div>
        <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {status}
        </p>
        {resolved.offerImaginary ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => {
              applyResolved(
                imaginaryFromQuery(resolved.query),
                "Made an imaginary block from that name.",
              );
            }}
          >
            Make an imaginary block
          </Button>
        ) : null}
        {liveError ? (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => submitOffline(query)}
          >
            Use offline generator
          </Button>
        ) : null}
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex min-h-[480px] flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
            <div>
              <h2 className="text-sm font-medium">{sceneTitle(resolved.scene)}</h2>
              <p className="text-xs text-muted-foreground">
                {resolved.label} · {resolved.source === "offline" ? "offline" : resolved.source}
              </p>
            </div>
            <ToggleGroup
              type="single"
              value={mood === 0 ? "day" : "dusk"}
              onValueChange={(value) => {
                if (value !== "day" && value !== "dusk") return;
                const next = value === "dusk" ? 1 : 0;
                setMood(next);
                cityRef.current?.setMood(next);
              }}
              variant="outline"
              size="sm"
            >
              <ToggleGroupItem value="day">Day</ToggleGroupItem>
              <ToggleGroupItem value="dusk">Dusk</ToggleGroupItem>
            </ToggleGroup>
            <Button
              type="button"
              size="sm"
              variant={following ? "default" : "outline"}
              onClick={() => {
                if (following) {
                  cityRef.current?.follow(null);
                  setFollowing(false);
                } else {
                  cityRef.current?.follow(followKey);
                  setFollowing(true);
                }
              }}
            >
              {following ? "Stop following" : "Follow commuter"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const next = !paused;
                setPaused(next);
                cityRef.current?.setPaused(next);
              }}
            >
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => cityRef.current?.zoom(1.32)}>
              Zoom in
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => cityRef.current?.zoom(1 / 1.32)}
            >
              Zoom out
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => cityRef.current?.reset()}>
              Reset view
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                downloadText(
                  `${sceneTitle(resolved.scene).replace(/\s+/g, "-").toLowerCase()}.json`,
                  JSON.stringify(resolved.scene, null, 2),
                  "application/json",
                )
              }
            >
              Download JSON
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                downloadText(
                  `${sceneTitle(resolved.scene).replace(/\s+/g, "-").toLowerCase()}.html`,
                  assembleCity({
                    plan: resolved.scene,
                    sceneKind: resolved.kind,
                    sources: vendorSources,
                    hideChrome: false,
                    standalone: true,
                  }),
                  "text/html",
                )
              }
            >
              Download offline HTML
            </Button>
          </div>
          <div className="relative min-h-0 flex-1">
            {loading ? (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70 text-sm">
                Drawing streets…
              </div>
            ) : null}
            <CityFrame
              key={sceneKey}
              plan={resolved.scene}
              sceneKind={resolved.kind}
              mood={mood}
              followKey={followKey}
              register={registerCity}
              onReady={() => {
                setLoading(false);
                cityRef.current?.setMood(mood);
              }}
              onError={(message) => {
                setLoading(false);
                setStatus(message);
              }}
              onShop={(id) => setSelectedId(id)}
              onFollowChange={setFollowing}
              onPausedChange={setPaused}
            />
            {!loading && status.includes("did not finish") ? (
              <div className="absolute bottom-3 left-3">
                <Button type="button" onClick={() => submitOffline("Luna Cinema")}>
                  Open Luna Cinema
                </Button>
              </div>
            ) : null}
          </div>
        </section>
        <aside className="min-h-0 border-t p-3 lg:border-t-0 lg:border-l">
          <ShopPanel
            scene={resolved.scene}
            selectedId={selectedId}
            jsonOpen={jsonOpen}
            onToggleJson={() => setJsonOpen((value) => !value)}
            onSelect={(id) => {
              setSelectedId(id);
              cityRef.current?.locate(id);
            }}
          />
        </aside>
      </main>
    </div>
  );
}
