import { createAgent } from "@ui-sdk/react/agent"

type AskPerson = (confirm: string) => Promise<boolean>

let askPerson: AskPerson = async () => false

export function setAskPerson(fn: AskPerson) {
  askPerson = fn
}

export const agent = createAgent({
  allow: (step) => (step.confirm ? askPerson(step.confirm) : true),
})
