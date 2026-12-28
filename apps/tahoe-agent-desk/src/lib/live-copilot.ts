import type { UIMessage } from "ai"
import { agent } from "../agent-bridge"
import type { CopilotCallbacks } from "./copilot"

interface LiveToolCall {
  id: string
  name: string
  arguments: unknown
}

interface LiveTurn {
  text?: string
  toolCalls?: LiveToolCall[]
  error?: string
}

function nextId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

function historyFrom(messages: UIMessage[]) {
  return messages.map((message) => ({
    role: message.role,
    content: message.parts
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("\n"),
  }))
}

async function postTurn(body: unknown): Promise<LiveTurn> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    return { error: `Live model request failed (${response.status}).` }
  }
  return (await response.json()) as LiveTurn
}

async function runTool(call: LiveToolCall): Promise<unknown> {
  switch (call.name) {
    case "snapshot":
      return agent.snapshot()
    case "query":
      return agent.query(
        (call.arguments ?? {}) as {
          text?: string
          within?: string
          kind?: string
          closed?: boolean
        },
      )
    case "act":
      return agent.act(call.arguments as Parameters<typeof agent.act>[0])
    default:
      return { error: `Unknown tool ${call.name}` }
  }
}

export async function detectLiveMode(): Promise<boolean> {
  try {
    const response = await fetch("/api/mode")
    if (!response.ok) return false
    const data = (await response.json()) as { live?: boolean }
    return Boolean(data.live)
  } catch {
    return false
  }
}

export async function runLive(
  text: string,
  prior: UIMessage[],
  callbacks: CopilotCallbacks,
): Promise<void> {
  callbacks.setStatus("streaming")
  const reply: UIMessage = {
    id: nextId("assistant"),
    role: "assistant",
    parts: [],
  }
  callbacks.appendMessage(reply)

  const transcript = [
    ...historyFrom(prior),
    { role: "user" as const, content: text },
  ]
  const toolResults: { id: string; name: string; output: unknown }[] = []

  for (let turn = 0; turn < 8; turn += 1) {
    const result = await postTurn({ messages: transcript, toolResults })
    if (result.error) {
      callbacks.updateMessage(reply.id, (message) => ({
        ...message,
        parts: [...message.parts, { type: "text", text: result.error ?? "Live model failed." }],
      }))
      callbacks.setStatus("ready")
      return
    }

    if (result.toolCalls && result.toolCalls.length > 0) {
      for (const call of result.toolCalls) {
        callbacks.updateMessage(reply.id, (message) => ({
          ...message,
          parts: [
            ...message.parts,
            {
              type: "dynamic-tool",
              toolName: call.name,
              toolCallId: call.id,
              state: "input-available",
              input: call.arguments ?? {},
            },
          ],
        }))
        const output = await runTool(call)
        toolResults.push({ id: call.id, name: call.name, output })
        callbacks.updateMessage(reply.id, (message) => ({
          ...message,
          parts: message.parts.map((part) =>
            part.type === "dynamic-tool" && part.toolCallId === call.id
              ? {
                  type: "dynamic-tool",
                  toolName: call.name,
                  toolCallId: call.id,
                  state: "output-available",
                  input: call.arguments ?? {},
                  output,
                }
              : part,
          ),
        }))
        if (call.name === "act" && output && typeof output === "object" && "steps" in output) {
          const steps = (output as { steps?: { ref?: string; changes?: { label?: string; key: string; value: unknown }[] }[] }).steps ?? []
          for (const step of steps) {
            const change = step.changes?.[0]
            callbacks.appendLog({
              id: nextId("log"),
              label: change?.label ?? step.ref ?? "control",
              action: "act",
              detail: change
                ? `${change.label ?? change.key} → ${String(change.value)}`
                : "act",
              who: "co-pilot",
            })
            if (change?.label) callbacks.markActor(change.label, "co-pilot")
          }
        }
      }
      continue
    }

    callbacks.updateMessage(reply.id, (message) => ({
      ...message,
      parts: [
        ...message.parts,
        { type: "text", text: result.text?.trim() || "Done." },
      ],
    }))
    callbacks.setStatus("ready")
    return
  }

  callbacks.updateMessage(reply.id, (message) => ({
    ...message,
    parts: [
      ...message.parts,
      { type: "text", text: "The live model stopped after too many tool calls." },
    ],
  }))
  callbacks.setStatus("ready")
}
