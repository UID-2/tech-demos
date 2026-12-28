import { useCallback, useEffect, useRef, useState } from "react"
import type { UIMessage } from "ai"
import { ApprovalDialog } from "@/components/approval-dialog"
import { CopilotPanel } from "@/components/copilot-panel"
import { SettingsForm } from "@/components/settings-form"
import { Toaster, toast } from "@/components/tahoeui/ui/toast"
import { TahoeProvider } from "@/components/tahoeui/system/provider"
import { setAskPerson } from "@/agent-bridge"
import {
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
  const approvalWait = useRef<((ok: boolean) => void) | null>(null)
  const messagesRef = useRef(messages)

  deskRef.current = desk
  messagesRef.current = messages

  const markPerson = useCallback((label: string, before: unknown, after: unknown) => {
    if (agentActing.current) return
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

  useEffect(() => {
    setAskPerson((confirm) => {
      return new Promise<boolean>((resolve) => {
        approvalWait.current = resolve
        setApproval({ open: true, message: confirm })
      })
    })
    void detectLiveMode().then(setLive)
  }, [])

  const finishApproval = (ok: boolean) => {
    approvalWait.current?.(ok)
    approvalWait.current = null
    setApproval({ open: false, message: "" })
  }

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

  const send = async (text: string) => {
    if (status === "submitted" || status === "streaming") return
    const prior = messagesRef.current
    setMessages((current) => [...current, userMessage(text)])
    agentActing.current = true
    try {
      if (live) {
        await runLive(text, prior, callbacks)
        return
      }
      const script = matchScript(text)
      if (!script) {
        await runUnknown(callbacks)
        return
      }
      await runScripted(script, callbacks)
    } finally {
      agentActing.current = false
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
                if (!agentActing.current) {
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
              onStop={() => setStatus("ready")}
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
