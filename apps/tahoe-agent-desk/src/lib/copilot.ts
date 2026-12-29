import type { AgentChange, AgentComponent } from "@ui-sdk/react/agent"
import type { UIMessage } from "ai"
import { agent, withAgentApply } from "../agent-bridge"
import {
  describeChange,
  scriptReply,
  scriptSteps,
  unknownReply,
  type BridgeStep,
  type ScriptName,
} from "./desk-state"

export type ChatStatus = "ready" | "submitted" | "streaming" | "error"

export interface LogRow {
  id: string
  label: string
  action: string
  detail: string
  who: "co-pilot" | "you"
}

export interface CopilotCallbacks {
  appendMessage: (message: UIMessage) => void
  updateMessage: (id: string, updater: (message: UIMessage) => UIMessage) => void
  appendLog: (row: LogRow) => void
  setStatus: (status: ChatStatus) => void
  markActor: (label: string, who: "co-pilot" | "you") => void
}

function pause(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Stopped", "AbortError"))
      return
    }
    const timer = setTimeout(() => resolve(), ms)
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        reject(signal.reason ?? new DOMException("Stopped", "AbortError"))
      },
      { once: true },
    )
  })
}

export function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError"
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("Stopped", "AbortError")
  }
}

function nextId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

export function userMessage(text: string): UIMessage {
  return {
    id: nextId("user"),
    role: "user",
    parts: [{ type: "text", text }],
  }
}

function assistantShell(): UIMessage {
  return {
    id: nextId("assistant"),
    role: "assistant",
    parts: [],
  }
}

function toolPart(
  toolName: string,
  toolCallId: string,
  state: "input-available" | "output-available" | "output-error",
  input: unknown,
  output?: unknown,
  errorText?: string,
): UIMessage["parts"][number] {
  if (state === "output-error") {
    return {
      type: "dynamic-tool",
      toolName,
      toolCallId,
      state,
      input,
      errorText: errorText ?? "The tool failed.",
    }
  }
  if (state === "output-available") {
    return {
      type: "dynamic-tool",
      toolName,
      toolCallId,
      state,
      input,
      output,
    }
  }
  return {
    type: "dynamic-tool",
    toolName,
    toolCallId,
    state,
    input,
  }
}

function snapshotSummary(components: AgentComponent[]): string {
  const named = components
    .filter((item) => item.label)
    .map((item) => `${item.label} (${item.component})`)
  return named.length > 0 ? named.join(", ") : "No labeled controls"
}

function controlValue(component: AgentComponent | undefined): unknown {
  if (!component) return undefined
  if ("checked" in component) return component.checked
  if ("value" in component) return component.value
  return undefined
}

function changeDetail(
  step: BridgeStep,
  changes: AgentChange[] | undefined,
  previous: unknown,
): string {
  if (changes && changes.length > 0) {
    return changes
      .map((change) =>
        describeChange({
          label: change.label ?? step.ref,
          key: change.key,
          value: change.value,
          previous,
        }),
      )
      .join("; ")
  }
  if (step.args && step.args.length > 0) {
    return describeChange({
      label: step.ref,
      key: step.action,
      previous,
      value: step.args[0],
    })
  }
  return `${step.ref} ${step.action}`
}

export async function runScripted(
  script: ScriptName,
  callbacks: CopilotCallbacks,
  pauseMs = 700,
  signal?: AbortSignal,
): Promise<void> {
  callbacks.setStatus("streaming")
  const reply = assistantShell()
  callbacks.appendMessage(reply)

  const snapshotId = nextId("tool")
  callbacks.updateMessage(reply.id, (message) => ({
    ...message,
    parts: [
      ...message.parts,
      toolPart("snapshot", snapshotId, "input-available", {}),
    ],
  }))
  await pause(pauseMs, signal)

  const snapshot = agent.snapshot()
  callbacks.updateMessage(reply.id, (message) => ({
    ...message,
    parts: message.parts.map((part) =>
      part.type === "dynamic-tool" && part.toolCallId === snapshotId
        ? toolPart("snapshot", snapshotId, "output-available", {}, snapshot)
        : part,
    ),
  }))
  callbacks.appendLog({
    id: nextId("log"),
    label: "Page",
    action: "snapshot",
    detail: snapshotSummary(snapshot),
    who: "co-pilot",
  })

  const steps = scriptSteps(script)
  let declined = false

  for (const step of steps) {
    await pause(pauseMs, signal)
    const toolCallId = nextId("tool")
    callbacks.updateMessage(reply.id, (message) => ({
      ...message,
      parts: [
        ...message.parts,
        toolPart("act", toolCallId, "input-available", { steps: [step] }),
      ],
    }))

    const before = agent.snapshot().find((item) => item.label === step.ref)
    const previous = controlValue(before)
    const result = await withAgentApply(() =>
      agent.act({ steps: [step] }, { signal }),
    )
    throwIfAborted(signal)
    callbacks.updateMessage(reply.id, (message) => ({
      ...message,
      parts: message.parts.map((part) =>
        part.type === "dynamic-tool" && part.toolCallId === toolCallId
          ? result.ok
            ? toolPart("act", toolCallId, "output-available", { steps: [step] }, result)
            : toolPart(
                "act",
                toolCallId,
                "output-error",
                { steps: [step] },
                undefined,
                result.error?.message ?? "The step failed.",
              )
          : part,
      ),
    }))

    const changes = result.steps[0]?.changes
    callbacks.appendLog({
      id: nextId("log"),
      label: step.ref,
      action: step.action,
      detail: result.ok
        ? changeDetail(step, changes, previous)
        : (result.error?.message ?? "The step failed."),
      who: "co-pilot",
    })

    if (result.ok) {
      callbacks.markActor(step.ref, "co-pilot")
    } else {
      declined = /said no|declin/i.test(result.error?.message ?? "")
      callbacks.updateMessage(reply.id, (message) => ({
        ...message,
        parts: [
          ...message.parts,
          { type: "text", text: scriptReply(script, declined) },
        ],
      }))
      callbacks.setStatus("ready")
      return
    }
  }

  callbacks.updateMessage(reply.id, (message) => ({
    ...message,
    parts: [...message.parts, { type: "text", text: scriptReply(script, false) }],
  }))
  callbacks.setStatus("ready")
}

export async function runUnknown(
  callbacks: CopilotCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) {
    throw signal.reason ?? new DOMException("Stopped", "AbortError")
  }
  callbacks.setStatus("streaming")
  callbacks.appendMessage({
    id: nextId("assistant"),
    role: "assistant",
    parts: [{ type: "text", text: unknownReply() }],
  })
  callbacks.setStatus("ready")
}
