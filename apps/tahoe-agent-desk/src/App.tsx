import { useCallback, useEffect, useRef, useState } from "react"
import type { UIMessage } from "ai"
import { ApprovalDialog } from "@/components/approval-dialog"
import { CopilotPanel } from "@/components/copilot-panel"
import { SettingsForm } from "@/components/settings-form"
import { Toaster, toast } from "@/components/tahoeui/ui/toast"
import { TahoeProvider } from "@/components/tahoeui/system/provider"
import { applyingAgent, setAskPerson } from "@/agent-bridge"
import {
  isAbortError,
  runScripted,
  runUnknown,
  userMessage,
  type ChatStatus,
  type CopilotCallbacks,
  type LogRow,
} from "@/lib/copilot"
import { INITIAL, matchScript, type DeskState } from "@/lib/desk-state"
import { detectLiveMode, runLive } from "@/lib/live-copilot"

export default function App() {
  const [desk, setDesk] = useState<DeskState>(INITIAL)
  const [messages, setMessages] = useState<UIMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>("ready")
  const [log, setLog] = useState<LogRow[]>([])
  const [live, setLive] = useState(false)
  const [approval, setApproval] = useState<{
    open: boolean
    message: string
  }>({ open: false, message: "" })

  const deskRef = useRef(desk)
  const agentActing = useRef(false)
  const runId = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const approvalWait = useRef<((ok: boolean) => void) | null>(null)
  const messagesRef = useRef(messages)

  deskRef.current = desk
  messagesRef.current = messages

  const markPerson = useCallback((label: string, before: unknown, after: unknown) => {
    if (applyingAgent.current) return
    setLog((rows) => [
      ...rows,
      {
        id: `you-${crypto.randomUUID()}`,
        label,
        action: "edit",
        detail: `${String(before)} → ${String(after)}`,
        who: "you",
      },
    ])
  }, [])

  const updateDesk = useCallback(
    (label: string, patch: Partial<DeskState>, before: unknown, after: unknown) => {
      setDesk((current) => ({ ...current, ...patch, saved: false }))
      markPerson(label, before, after)
    },
    [markPerson],
  )

  const finishApproval = useCallback((ok: boolean) => {
    approvalWait.current?.(ok)
    approvalWait.current = null
    setApproval({ open: false, message: "" })
  }, [])

  useEffect(() => {
    setAskPerson((confirm, signal) => {
      return new Promise<boolean>((resolve) => {
        const settle = (ok: boolean) => {
          signal?.removeEventListener("abort", onAbort)
          resolve(ok)
        }
        const onAbort = () => {
          approvalWait.current = null
          setApproval({ open: false, message: "" })
          settle(false)
        }
        approvalWait.current = settle
        setApproval({ open: true, message: confirm })
        if (signal?.aborted) {
          onAbort()
          return
        }
        signal?.addEventListener("abort", onAbort, { once: true })
      })
    })
    void detectLiveMode().then(setLive)
  }, [])

  const callbacks: CopilotCallbacks = {
    appendMessage: (message) => setMessages((current) => [...current, message]),
    updateMessage: (id, updater) =>
      setMessages((current) =>
        current.map((message) => (message.id === id ? updater(message) : message)),
      ),
    appendLog: (row) => setLog((rows) => [...rows, row]),
    setStatus,
    markActor: () => undefined,
  }

  const stop = () => {
    abortRef.current?.abort()
    abortRef.current = null
    finishApproval(false)
    setStatus("ready")
  }

  const send = async (text: string) => {
    if (agentActing.current) return
    const prior = messagesRef.current
    const id = ++runId.current
    const controller = new AbortController()
    abortRef.current = controller
    setMessages((current) => [...current, userMessage(text)])
    agentActing.current = true
    try {
      if (live) {
        await runLive(text, prior, callbacks, controller.signal)
        return
      }
      const script = matchScript(text)
      if (!script) {
        await runUnknown(callbacks, controller.signal)
        return
      }
      await runScripted(script, callbacks, 700, controller.signal)
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) {
        if (runId.current === id) {
          setMessages((current) => [
            ...current,
            {
              id: `assistant-stop-${crypto.randomUUID()}`,
              role: "assistant",
              parts: [{ type: "text", text: "Stopped." }],
            },
          ])
        }
        return
      }
      throw error
    } finally {
      if (runId.current === id) {
        agentActing.current = false
        abortRef.current = null
        setStatus("ready")
      }
    }
  }

  return (
    <div
      className="tahoeui min-h-dvh bg-background text-foreground"
      data-accent="lake"
      style={{ ["--tahoeui-font-sans" as string]: "ui-sans-serif, system-ui, sans-serif" }}
    >
      <TahoeProvider>
        <div className="mx-auto flex min-h-dvh w-full max-w-[1280px] flex-col gap-4 px-4 py-4">
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="text-title text-foreground">Co-pilot Desk</h1>
            <span className="rounded-full border border-border bg-card px-2.5 py-1 text-caption text-muted-foreground">
              Tahoe UI 0.1.4 · MIT
            </span>
            <span className="rounded-full border border-border bg-card px-2.5 py-1 text-caption text-muted-foreground">
              {live ? "Live model" : "Scripted agent"}
            </span>
          </header>

          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <SettingsForm
              state={desk}
              onName={(name) =>
                updateDesk("Project name", { name }, deskRef.current.name, name)
              }
              onVisibility={(visibility) =>
                updateDesk(
                  "Visibility",
                  { visibility },
                  deskRef.current.visibility,
                  visibility,
                )
              }
              onDigest={() =>
                updateDesk(
                  "Weekly digest",
                  { digest: !deskRef.current.digest },
                  deskRef.current.digest,
                  !deskRef.current.digest,
                )
              }
              onWeeks={(weeks) =>
                updateDesk("Period", { weeks }, deskRef.current.weeks, weeks)
              }
              onBudget={(budget) =>
                updateDesk("Budget", { budget }, deskRef.current.budget, budget)
              }
              onSave={() => {
                setDesk((current) => ({ ...current, saved: true }))
                if (!applyingAgent.current) {
                  markPerson("Save changes", "unsaved", "saved")
                }
                toast("Changes saved")
              }}
            />
            <CopilotPanel
              messages={messages}
              status={status}
              log={log}
              onSend={(text) => {
                void send(text)
              }}
              onStop={stop}
            />
          </div>
        </div>

        <ApprovalDialog
          open={approval.open}
          message={approval.message}
          onApprove={() => finishApproval(true)}
          onDecline={() => finishApproval(false)}
        />
        <Toaster side="bottom" align="end" />
      </TahoeProvider>
    </div>
  )
}
