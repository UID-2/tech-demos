import { createAgent } from "@ui-sdk/react/agent"

type AskPerson = (confirm: string, signal?: AbortSignal) => Promise<boolean>

let askPerson: AskPerson = async () => false

export const applyingAgent = { current: false }

export function setAskPerson(fn: AskPerson) {
  askPerson = fn
}

export async function withAgentApply<T>(fn: () => Promise<T>): Promise<T> {
  applyingAgent.current = true
  try {
    return await fn()
  } finally {
    await new Promise((resolve) => setTimeout(resolve, 0))
    applyingAgent.current = false
  }
}

export const agent = createAgent({
  allow: (step, context) =>
    step.confirm ? askPerson(step.confirm, context.signal) : true,
})
