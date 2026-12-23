import type { ReactNode } from "react";
import type { TerminalTheme } from "@/theme/themes";

export function TerminalWindow({
  title,
  theme,
  children,
  className = "",
}: {
  title: string;
  theme: TerminalTheme;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`terminal-window overflow-hidden ${className}`}
      style={{
        background: theme.background,
        color: theme.foreground,
        borderColor: theme.border,
        ["--term-bg" as string]: theme.background,
        ["--term-fg" as string]: theme.foreground,
        ["--term-dim" as string]: theme.dim,
        ["--term-red" as string]: theme.red,
        ["--term-cursor" as string]: theme.cursor,
      }}
    >
      <header
        className="flex items-center gap-2 border-b px-3 py-2"
        style={{ background: theme.titlebar, borderColor: theme.border }}
      >
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 truncate text-[11px] opacity-80">{title}</span>
      </header>
      <div className="terminal-body overflow-x-auto p-3 text-[13px] leading-5">{children}</div>
    </section>
  );
}
