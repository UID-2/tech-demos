import type { ComponentType } from "react"
import { IconAgent } from "@/components/pixilui/icons/agent"
import { IconApproved } from "@/components/pixilui/icons/approved"
import { IconBrowse } from "@/components/pixilui/icons/browse"
import { IconCode } from "@/components/pixilui/icons/code"
import { IconDeepResearch } from "@/components/pixilui/icons/deep-research"
import { IconFile } from "@/components/pixilui/icons/file"
import { IconMemory } from "@/components/pixilui/icons/memory"
import { IconPlan } from "@/components/pixilui/icons/plan"
import { IconReasoning } from "@/components/pixilui/icons/reasoning"
import { IconRunCode } from "@/components/pixilui/icons/run-code"
import { IconSubagent } from "@/components/pixilui/icons/subagent"
import { IconTerminal } from "@/components/pixilui/icons/terminal"
import { IconTool } from "@/components/pixilui/icons/tool"
import { IconWebSearch } from "@/components/pixilui/icons/web-search"
import { installCommand, type StepId } from "@/lib/run-machine"

export type PixilIconProps = {
  size?: number | string
  still?: boolean
  className?: string
  "aria-label"?: string
}

export type PixilIcon = ComponentType<PixilIconProps>

export const ICON_SLUGS = [
  "plan",
  "reasoning",
  "web-search",
  "deep-research",
  "file",
  "code",
  "terminal",
  "run-code",
  "agent",
  "subagent",
  "approved",
  "tool",
  "memory",
  "browse",
] as const

export type IconSlug = (typeof ICON_SLUGS)[number]

export interface IconEntry {
  slug: IconSlug
  name: string
  Icon: PixilIcon
}

export const ICON_CATALOG: IconEntry[] = [
  { slug: "plan", name: "IconPlan", Icon: IconPlan },
  { slug: "reasoning", name: "IconReasoning", Icon: IconReasoning },
  { slug: "web-search", name: "IconWebSearch", Icon: IconWebSearch },
  { slug: "deep-research", name: "IconDeepResearch", Icon: IconDeepResearch },
  { slug: "file", name: "IconFile", Icon: IconFile },
  { slug: "code", name: "IconCode", Icon: IconCode },
  { slug: "terminal", name: "IconTerminal", Icon: IconTerminal },
  { slug: "run-code", name: "IconRunCode", Icon: IconRunCode },
  { slug: "agent", name: "IconAgent", Icon: IconAgent },
  { slug: "subagent", name: "IconSubagent", Icon: IconSubagent },
  { slug: "approved", name: "IconApproved", Icon: IconApproved },
  { slug: "tool", name: "IconTool", Icon: IconTool },
  { slug: "memory", name: "IconMemory", Icon: IconMemory },
  { slug: "browse", name: "IconBrowse", Icon: IconBrowse },
]

export const STEP_ICONS: Record<StepId, PixilIcon> = {
  plan: IconPlan,
  research: IconWebSearch,
  edit: IconFile,
  tests: IconTerminal,
  fix: IconRunCode,
  ship: IconApproved,
}

export { installCommand }
