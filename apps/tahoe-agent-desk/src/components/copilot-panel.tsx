import type { UIMessage } from "ai"
import { Button } from "@/components/tahoeui/ui/button"
import { Composer } from "@/components/tahoeui/ui/composer"
import { Conversation } from "@/components/tahoeui/ui/conversation"
import { Message } from "@/components/tahoeui/ui/message"
import { StepLog } from "@/components/step-log"
import type { ChatStatus, LogRow } from "@/lib/copilot"
import { SUGGESTED_PROMPTS } from "@/lib/desk-state"

interface CopilotPanelProps {
  messages: UIMessage[]
  status: ChatStatus
  log: LogRow[]
  onSend: (text: string) => void
  onStop: () => void
}

export function CopilotPanel({
  messages,
  status,
  log,
  onSend,
  onStop,
}: CopilotPanelProps) {
  const busy = status === "submitted" || status === "streaming"

  return (
    <section
      className="flex min-h-[32rem] min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 lg:min-h-0"
      data-agent-hidden
    >
      <div>
        <h2 className="text-title text-foreground">Co-pilot</h2>
        <p className="mt-1 text-body text-muted-foreground">
          Requests run through the UI SDK agent bridge.
        </p>
      </div>

      <div className="h-72 min-h-0 overflow-hidden rounded-xl border border-border bg-background">
        <Conversation className="h-full">
          {messages.map((message, index) => (
            <Message
              key={message.id}
              message={message}
              active={busy && index === messages.length - 1 && message.role === "assistant"}
            />
          ))}
        </Conversation>
      </div>

      <div className="flex flex-col gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <Button
            key={prompt}
            variant="secondary"
            disabled={busy}
            onClick={() => onSend(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </div>

      <Composer
        status={status}
        onSend={onSend}
        onStop={onStop}
        blocked={busy}
        placeholder="Ask the co-pilot"
      />

      <StepLog rows={log} />
    </section>
  )
}
