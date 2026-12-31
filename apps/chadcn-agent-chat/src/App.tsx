import { useEffect, useState } from "react";
import { ChatFrame } from "@/components/ChatFrame";
import { PromptList } from "@/components/PromptList";
import { ShellHeader } from "@/components/ShellHeader";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function App() {
  const [dark, setDark] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [openAgentChatKey, setOpenAgentChatKey] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <TooltipProvider>
      <div className="flex h-svh flex-col bg-background text-foreground">
        <ShellHeader
          dark={dark}
          onToggleTheme={setDark}
          onReload={() => {
            setReloadKey((value) => value + 1);
          }}
          onOpenAgentChat={() => {
            setOpenAgentChatKey((value) => value + 1);
          }}
        />
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <ChatFrame reloadKey={reloadKey} openAgentChatKey={openAgentChatKey} />
          <PromptList />
        </div>
      </div>
    </TooltipProvider>
  );
}
