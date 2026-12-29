import { agentTools } from "@ui-sdk/core/agent"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { Plugin } from "vite"

interface ChatMessage {
  role: string
  content: string
}

interface ToolCallRecord {
  id: string
  name: string
  arguments: unknown
}

interface ToolResult {
  id: string
  name: string
  arguments: unknown
  output: unknown
}

interface ToolTurn {
  toolCalls: ToolCallRecord[]
  results: ToolResult[]
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)))
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")))
    req.on("error", reject)
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader("Content-Type", "application/json")
  res.end(JSON.stringify(body))
}

function liveKey(): { provider: "openrouter" | "openai"; key: string } | null {
  const openrouter = process.env.OPENROUTER_API_KEY?.trim()
  if (openrouter) return { provider: "openrouter", key: openrouter }
  const openai = process.env.OPENAI_API_KEY?.trim()
  if (openai) return { provider: "openai", key: openai }
  return null
}

function pageTools() {
  return agentTools
    .filter(({ name }) => name === "snapshot" || name === "act" || name === "query")
    .map(({ name, description, inputSchema }) => ({
      type: "function" as const,
      function: {
        name,
        description,
        parameters: inputSchema,
      },
    }))
}

async function complete(messages: ChatMessage[], turns: ToolTurn[]) {
  const auth = liveKey()
  if (!auth) {
    return { error: "No model key is set." }
  }

  const url =
    auth.provider === "openrouter"
      ? "https://openrouter.ai/api/v1/chat/completions"
      : "https://api.openai.com/v1/chat/completions"
  const model =
    auth.provider === "openrouter"
      ? (process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini")
      : (process.env.OPENAI_MODEL ?? "gpt-4o-mini")

  const payloadMessages: Record<string, unknown>[] = [
    {
      role: "system",
      content:
        "You operate a project settings desk through UI SDK tools. Call snapshot first, then act one step at a time. Save needs the person's approval. Reply briefly when done.",
    },
    ...messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  ]

  for (const turn of turns) {
    payloadMessages.push({
      role: "assistant",
      content: null,
      tool_calls: turn.toolCalls.map((call) => ({
        id: call.id,
        type: "function",
        function: {
          name: call.name,
          arguments: JSON.stringify(call.arguments ?? {}),
        },
      })),
    })
    for (const result of turn.results) {
      payloadMessages.push({
        role: "tool",
        tool_call_id: result.id,
        content: JSON.stringify(result.output),
      })
    }
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${auth.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: payloadMessages,
      tools: pageTools(),
    }),
  })

  if (!response.ok) {
    return { error: `Model request failed (${response.status}).` }
  }

  const data = (await response.json()) as {
    choices?: {
      message?: {
        content?: string | null
        tool_calls?: { id: string; function: { name: string; arguments: string } }[]
      }
    }[]
  }
  const message = data.choices?.[0]?.message
  const toolCalls = message?.tool_calls?.map((call) => ({
    id: call.id,
    name: call.function.name,
    arguments: call.function.arguments ? JSON.parse(call.function.arguments) : {},
  }))

  return {
    text: message?.content ?? "",
    toolCalls,
  }
}

async function handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = req.url ?? ""
  if (url === "/api/mode" && req.method === "GET") {
    sendJson(res, 200, { live: liveKey() !== null })
    return
  }
  if (url === "/api/chat" && req.method === "POST") {
    if (!liveKey()) {
      sendJson(res, 404, { error: "Live model is off." })
      return
    }
    try {
      const body = JSON.parse(await readBody(req)) as {
        messages?: ChatMessage[]
        turns?: ToolTurn[]
      }
      const result = await complete(body.messages ?? [], body.turns ?? [])
      sendJson(res, 200, result)
    } catch {
      sendJson(res, 500, { error: "Live model request failed." })
    }
    return
  }
  next()
}

export function liveModelPlugin(): Plugin {
  return {
    name: "tahoe-live-model",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void handle(req, res, next)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void handle(req, res, next)
      })
    },
  }
}
