"use client"

import type { BlockDefinition } from "@/components/outputs/block-definition"
import { timelineToWhatsApp, TimelineSteps } from "@/components/outputs/blocks/timeline-block"
import { CARD, CARD_SUB, CARD_TITLE, PANEL, SUCCESS_SURFACE } from "@/components/outputs/primitives"
import type { OutputTone, StatusBlock } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// The outcome of an action (submitted, failed, needs attention), optionally
// with what happens next.

const SURFACE: Record<OutputTone, string> = {
  success: cn(SUCCESS_SURFACE, "border-0"),
  warning: "border-0 bg-amber-50 dark:bg-amber-500/10",
  danger: "border-0 bg-destructive/5 dark:bg-destructive/10",
  neutral: "",
}

function StatusBlockView({ block }: { block: StatusBlock }) {
  return (
    <div className={cn(CARD, SURFACE[block.tone], "flex flex-col gap-4")}>
      <div className="flex min-w-0 flex-col gap-1">
        <p className={CARD_TITLE}>{block.title}</p>
        {block.detail ? <p className={CARD_SUB}>{block.detail}</p> : null}
      </div>
      {block.timeline ? (
        <div className={cn(PANEL, "flex flex-col gap-3 border-0 p-4")}>
          <TimelineSteps timeline={block.timeline} />
        </div>
      ) : null}
    </div>
  )
}

const MARK: Record<OutputTone, string> = { success: "✅", warning: "⚠️", danger: "❌", neutral: "ℹ️" }

export const statusBlock: BlockDefinition<StatusBlock> = {
  Component: StatusBlockView,
  toWhatsApp: (block) => [
    {
      kind: "text",
      text: [
        `${MARK[block.tone]} *${block.title}*`,
        block.detail ?? null,
        block.timeline ? `\n${timelineToWhatsApp(block.timeline)}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ],
}
