import { useEffect, useRef, useState } from "react";
import { assembleCity } from "@/render/assemble.ts";
import { vendorSources } from "@/render/sources.ts";
import type { SceneKind } from "@/scene/schema.ts";

export type CityHandle = {
  setMood: (mood: 0 | 1) => void;
  setPaused: (paused: boolean) => void;
  follow: (key: string | null) => void;
  zoom: (step: number) => void;
  reset: () => void;
  locate: (id: string) => void;
};

type CityFrameProps = {
  plan: unknown;
  sceneKind: SceneKind;
  mood: 0 | 1;
  followKey: string;
  onReady: () => void;
  onError: (message: string) => void;
  onShop: (id: string) => void;
  onFollowChange: (following: boolean) => void;
  onPausedChange: (paused: boolean) => void;
  register: (handle: CityHandle | null) => void;
};

type FrameMessage = {
  source?: string;
  token?: string;
  type?: string;
  payload?: {
    id?: string;
    name?: string;
    following?: string | null;
    paused?: boolean;
  };
};

export function CityFrame({
  plan,
  sceneKind,
  mood,
  followKey,
  onReady,
  onError,
  onShop,
  onFollowChange,
  onPausedChange,
  register,
}: CityFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const tokenRef = useRef("");
  const moodRef = useRef(mood);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const onShopRef = useRef(onShop);
  const onFollowChangeRef = useRef(onFollowChange);
  const onPausedChangeRef = useRef(onPausedChange);
  const registerRef = useRef(register);
  const [srcDoc, setSrcDoc] = useState("");
  const [token, setToken] = useState("");

  moodRef.current = mood;
  onReadyRef.current = onReady;
  onErrorRef.current = onError;
  onShopRef.current = onShop;
  onFollowChangeRef.current = onFollowChange;
  onPausedChangeRef.current = onPausedChange;
  registerRef.current = register;

  useEffect(() => {
    const nextToken = crypto.randomUUID();
    tokenRef.current = nextToken;
    setToken(nextToken);
    try {
      setSrcDoc(
        assembleCity({
          plan,
          sceneKind,
          sources: vendorSources,
          hideChrome: true,
          token: nextToken,
        }),
      );
    } catch (error) {
      onErrorRef.current(
        error instanceof Error ? error.message : "Could not assemble the city.",
      );
    }
  }, [plan, sceneKind]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !srcDoc) return;
    const timeout = window.setTimeout(() => {
      onErrorRef.current("The city did not finish drawing.");
    }, 15000);

    const send = (type: string, payload: Record<string, unknown> = {}) => {
      iframe.contentWindow?.postMessage(
        { source: "pixel-my-block-parent", token: tokenRef.current, type, payload },
        "*",
      );
    };

    registerRef.current({
      setMood: (next) => send("mood", { mood: next }),
      setPaused: (paused) => send("pause", { paused }),
      follow: (key) => send("follow", { key }),
      zoom: (step) => send("zoom", { step }),
      reset: () => send("reset"),
      locate: (id) => send("locate", { id }),
    });

    const onMessage = (event: MessageEvent<FrameMessage>) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== "pixel-my-block") return;
      if (data.token !== tokenRef.current) return;
      if (data.type === "ready") {
        window.clearTimeout(timeout);
        send("mood", { mood: moodRef.current });
        onReadyRef.current();
      } else if (data.type === "shop" && data.payload?.id) {
        onShopRef.current(data.payload.id);
      } else if (data.type === "state") {
        onFollowChangeRef.current(Boolean(data.payload?.following));
        if (typeof data.payload?.paused === "boolean") {
          onPausedChangeRef.current(data.payload.paused);
        }
      }
    };

    const syncPlayback = () => {
      const state = (
        iframe.contentWindow as unknown as {
          atlas?: { state: () => { following: string | null; paused: boolean } };
        } | null
      )?.atlas?.state();
      if (!state) return;
      onFollowChangeRef.current(Boolean(state.following));
      onPausedChangeRef.current(Boolean(state.paused));
    };

    window.addEventListener("message", onMessage);
    const poll = window.setInterval(() => {
      const atlas = (
        iframe.contentWindow as unknown as { atlas?: unknown } | null
      )?.atlas;
      if (atlas) {
        window.clearTimeout(timeout);
        window.clearInterval(poll);
        send("mood", { mood: moodRef.current });
        onReadyRef.current();
        syncPlayback();
      }
    }, 200);
    const playback = window.setInterval(syncPlayback, 250);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(poll);
      window.clearInterval(playback);
      window.removeEventListener("message", onMessage);
      registerRef.current(null);
    };
  }, [srcDoc]);

  if (!srcDoc) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Drawing streets…
      </div>
    );
  }

  return (
    <iframe
      key={token}
      ref={iframeRef}
      title="Pixel city"
      className="h-full w-full border-0 bg-[#263349]"
      sandbox="allow-scripts allow-same-origin"
      srcDoc={srcDoc}
      data-follow-key={followKey}
    />
  );
}
