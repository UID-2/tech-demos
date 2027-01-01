import type { UIMessage } from "ai"
import { agent, withAgentApply } from "../agent-bridge"
import { throwIfAborted, type CopilotCallbacks } from "./copilot"

interface LiveToolCall {
  id: string
  name: string
  arguments: unknown
}

interface LiveToolResult {
  id: string
  name: string
  arguments: unknown
  output: unknown
}

interface LiveTurnRecord {
  toolCalls: LiveToolCall[]
  results: LiveToolResult[]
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

function actFailed(output: unknown): string | null {
  if (!output || typeof output !== "object") return null
  if ("ok" in output && output.ok === false) {
    const error = "error" in output ? output.error : undefined
    if (error && typeof error === "object" && "message" in error) {
      return String(error.message)
    }
    return "The step failed."
  }
  if ("error" in output && typeof output.error === "string") {
    return output.error
  }
  return null
}

async function postTurn(body: unknown, signal?: AbortSignal): Promise<LiveTurn> {
  const response = await fetch(`${import.meta.env.BASE_URL}api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    return { error: `Live model request failed (${response.status}).` }
  }
  return (await response.json()) as LiveTurn
}

async function runTool(call: LiveToolCall, signal?: AbortSignal): Promise<unknown> {
  throwIfAborted(signal)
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
      return withAgentApply(() =>
        agent.act(call.arguments as Parameters<typeof agent.act>[0], { signal }),
      )
    default:
      return { error: `Unknown tool ${call.name}` }
  }
}

export async function detectLiveMode(): Promise<boolean> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}api/mode`)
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
  signal?: AbortSignal,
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
  const turns: LiveTurnRecord[] = []

  for (let turn = 0; turn < 8; turn += 1) {
    throwIfAborted(signal)
    const result = await postTurn({ messages: transcript, turns }, signal)
    throwIfAborted(signal)
    if (result.error) {
      callbacks.updateMessage(reply.id, (message) => ({
        ...message,
        parts: [...message.parts, { type: "text", text: result.error ?? "Live model failed." }],
      }))
      callbacks.setStatus("ready")
      return
    }

    if (result.toolCalls && result.toolCalls.length > 0) {
      const record: LiveTurnRecord = { toolCalls: result.toolCalls, results: [] }
      for (const call of result.toolCalls) {
        throwIfAborted(signal)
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
        const output = await runTool(call, signal)
        throwIfAborted(signal)
        record.results.push({
          id: call.id,
          name: call.name,
          arguments: call.arguments ?? {},
          output,
        })
        const failure = call.name === "act" ? actFailed(output) : null
        callbacks.updateMessage(reply.id, (message) => ({
          ...message,
          parts: message.parts.map((part) =>
            part.type === "dynamic-tool" && part.toolCallId === call.id
              ? failure
                ? {
                    type: "dynamic-tool",
                    toolName: call.name,
                    toolCallId: call.id,
                    state: "output-error",
                    input: call.arguments ?? {},
                    errorText: failure,
                  }
                : {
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
              detail: failure
                ? failure
                : change
                  ? `${change.label ?? change.key} → ${String(change.value)}`
                  : "act",
              who: "co-pilot",
            })
            if (change?.label) callbacks.markActor(change.label, "co-pilot")
          }
        }
      }
      turns.push(record)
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
