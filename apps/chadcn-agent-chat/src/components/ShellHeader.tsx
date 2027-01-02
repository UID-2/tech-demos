import { ArrowClockwise, ArrowSquareOut, Moon, Sun } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FULLSCREEN_HREF } from "@/components/ChatFrame";

type ShellHeaderProps = {
  dark: boolean;
  onToggleTheme: (dark: boolean) => void;
  onReload: () => void;
  onOpenAgentChat: () => void;
};

export function ShellHeader({
  dark,
  onToggleTheme,
  onReload,
  onOpenAgentChat,
}: ShellHeaderProps) {
  return (
    <header className="flex flex-none flex-wrap items-center gap-2 border-b px-3 py-1.5">
      <div className="mr-auto flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm font-medium">chadcn Agent Chat</h1>
          <Badge variant="secondary">Simulated replies · no API key</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          chadcn (Jason Kneen, MIT) · shadcn/ui shell · Qt 6.12.0 WebAssembly
        </p>
        <p className="text-xs text-muted-foreground">
          This demo uses Qt 6.12.0 under LGPL-3.0.{" "}
          <a className="underline" href="./chadcn/QT-LGPL.md">
            Qt license and source
          </a>
          {" · "}
          <a className="underline" href="./chadcn/LICENSES/LGPL-3.0.txt">
            LGPL-3.0
          </a>
          {" · "}
          <a className="underline" href="./chadcn/LICENSES/GPL-3.0.txt">
            GPL-3.0
          </a>
        </p>
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="sm" onClick={onReload}>
            <ArrowClockwise data-icon="inline-start" />
            Reload chat
          </Button>
        </TooltipTrigger>
        <TooltipContent>Reload the framed Agent Chat</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="sm" onClick={onOpenAgentChat}>
            Open Agent Chat
          </Button>
        </TooltipTrigger>
        <TooltipContent>Return the frame to Agent Chat</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Toggle
            variant="outline"
            size="sm"
            pressed={dark}
            onPressedChange={onToggleTheme}
            aria-label="Toggle shell theme"
          >
            {dark ? <Sun /> : <Moon />}
          </Toggle>
        </TooltipTrigger>
        <TooltipContent>Toggle the shell theme</TooltipContent>
      </Tooltip>
      <Button variant="outline" size="sm" asChild>
        <a href={FULLSCREEN_HREF} target="_blank" rel="noreferrer">
          Open full screen
          <ArrowSquareOut data-icon="inline-end" />
        </a>
      </Button>
    </header>
  );
}
