import type { ReactNode } from "react"
import type { IconState } from "@/lib/run-machine"
import { cn } from "@/lib/utils"

export function IconStateWrap({
  state,
  className,
  children,
}: {
  state: IconState
  className?: string
  children: ReactNode
}) {
  return (
    <span
      data-state={state}
      className={cn("inline-flex items-center justify-center text-foreground", className)}
    >
      {children}
    </span>
  )
}
