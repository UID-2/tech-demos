import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const FRAME_PATH = "./chadcn/gallery.html";
const FRAME_HASH = "#agent-chat";

type FrameStatus = "checking" | "loading" | "ready" | "error";

type ChatFrameProps = {
  reloadKey: number;
  openAgentChatKey: number;
};

function frameSrc(reloadKey: number): string {
  const cacheBust = reloadKey > 0 ? `?reload=${reloadKey}` : "";
  return `${FRAME_PATH}${cacheBust}${FRAME_HASH}`;
}

export function ChatFrame({ reloadKey, openAgentChatKey }: ChatFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const handledOpenKey = useRef(0);
  const [seenReloadKey, setSeenReloadKey] = useState(reloadKey);
  const [status, setStatus] = useState<FrameStatus>("checking");
  const [error, setError] = useState<string | null>(null);
  const [activeSrc, setActiveSrc] = useState<string | null>(null);

  if (reloadKey !== seenReloadKey) {
    setSeenReloadKey(reloadKey);
    setStatus("checking");
    setError(null);
    setActiveSrc(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function checkRuntime() {
      try {
        const [gallery, wasm] = await Promise.all([
          fetch("./chadcn/gallery.html", { method: "HEAD" }),
          fetch("./chadcn/dist/qt/shadcn_gallery.wasm", { method: "HEAD" }),
        ]);
        if (!gallery.ok || !wasm.ok) {
          throw new Error(
            "The vendored chadcn runtime is missing. Run bun run vendor, then reload.",
          );
        }
        if (!cancelled) {
          setActiveSrc(frameSrc(reloadKey));
          setStatus("loading");
        }
      } catch (cause) {
        if (!cancelled) {
          setActiveSrc(null);
          setStatus("error");
          setError(
            cause instanceof Error
              ? cause.message
              : "The chadcn runtime failed to load.",
          );
        }
      }
    }

    void checkRuntime();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (openAgentChatKey === 0 || openAgentChatKey === handledOpenKey.current) {
      return;
    }
    if (status !== "ready") return;
    const frame = iframeRef.current;
    if (!frame) return;
    handledOpenKey.current = openAgentChatKey;
    try {
      const location = frame.contentWindow?.location;
      if (location) {
        location.hash = "agent-chat";
        return;
      }
    } catch {
      // Same-origin vendored frame; fall through to a full reload if needed.
    }
    if (activeSrc) frame.src = activeSrc;
  }, [openAgentChatKey, status, activeSrc]);

  return (
    <div className="relative min-h-0 min-w-0 flex-1 bg-muted/40">
      {status === "checking" || status === "loading" ? (
        <div className="absolute inset-x-0 top-0 z-10 border-b bg-background/95 px-4 py-2 text-xs text-muted-foreground">
          Loading chadcn Agent Chat. The first visit downloads about 24 MB of
          WebAssembly.
        </div>
      ) : null}
      {status === "error" ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="max-w-md text-sm text-destructive">{error}</p>
          <Button
            variant="outline"
            onClick={() => {
              window.location.reload();
            }}
          >
            Retry
          </Button>
        </div>
      ) : activeSrc ? (
        <iframe
          key={activeSrc}
          ref={iframeRef}
          title="chadcn Agent Chat"
          src={activeSrc}
          className="h-full w-full border-0 bg-background"
          onLoad={() => {
            setStatus("ready");
          }}
          onError={() => {
            setStatus("error");
            setError("The chadcn Agent Chat frame failed to load.");
          }}
        />
      ) : null}
    </div>
  );
}

export const FULLSCREEN_HREF = `${FRAME_PATH}${FRAME_HASH}`;
