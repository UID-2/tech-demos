import { handleConfigRequest, readApiKey } from "./config.ts";
import { LiveRelaySession } from "./live-relay.ts";
import { handleTranscribeRequest } from "./transcribe-file.ts";

type SocketData = {
  relay: LiveRelaySession | null;
};

export function startServer(port = Number(process.env.PORT ?? 3001)) {
  return Bun.serve<SocketData>({
    hostname: "127.0.0.1",
    port,
    fetch(request, server) {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/api/config") {
        return handleConfigRequest();
      }
      if (request.method === "POST" && url.pathname === "/api/transcribe") {
        return handleTranscribeRequest(request);
      }
      if (url.pathname === "/api/live") {
        const upgraded = server.upgrade(request, { data: { relay: null } });
        if (upgraded) return undefined;
        return new Response("Expected WebSocket", { status: 426 });
      }
      return new Response("Not found", { status: 404 });
    },
    websocket: {
      message(ws, message) {
        if (!ws.data.relay) {
          ws.data.relay = new LiveRelaySession(
            {
              send: (data) => ws.send(data),
              close: (code, reason) => ws.close(code, reason),
            },
            readApiKey(),
          );
        }
        void ws.data.relay.onBrowserMessage(message);
      },
      close(ws) {
        ws.data.relay?.close();
      },
    },
  });
}

if (import.meta.main) {
  const server = startServer();
  console.log(
    `[gemini-transcribe-studio] API http://${server.hostname}:${server.port} hasKey=${Boolean(readApiKey())}`,
  );
}
