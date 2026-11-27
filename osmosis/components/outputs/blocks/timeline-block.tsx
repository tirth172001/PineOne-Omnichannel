"use client"

import { whatsAppHeading, type BlockDefinition } from "@/components/outputs/block-definition"
import { CARD_SUB, PANEL, SECTION_LABEL } from "@/components/outputs/primitives"
import type { TimelineBlock, TimelineStep } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Horizontal steps with neutral progress bars ("What happens next").

function StepBar({ step }: { step: TimelineStep }) {
  if (step.state === "done") return <div className="h-1.5 rounded-full bg-muted-foreground" />
  if (step.state === "active") {
    return (
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-muted-foreground/50" style={{ width: `${Math.round((step.progress ?? 0.35) * 100)}%` }} />
      </div>
    )
  }
  return <div className="h-1.5 rounded-full bg-muted" />
}

/** The steps and footnote, without a container; status blocks embed this. */
export function TimelineSteps({ timeline }: { timeline: Omit<TimelineBlock, "type"> }) {
  return (
    <>
      {timeline.title ? <p className={SECTION_LABEL}>{timeline.title}</p> : null}
      <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${timeline.steps.length}, minmax(0, 1fr))` }}>
        {timeline.steps.map((step) => (
          <div key={step.label} className="flex flex-col gap-2">
            <StepBar step={step} />
            <p
              className={cn(
                "text-xs font-medium @min-[28rem]:text-sm",
                step.state === "upcoming" ? "text-muted-foreground" : "text-foreground"
              )}
            >
              {step.label}
            </p>
          </div>
        ))}
      </div>
      {timeline.footnote ? <p className={CARD_SUB}>{timeline.footnote}</p> : null}
    </>
  )
}

function TimelineBlockView({ block }: { block: TimelineBlock }) {
  return (
    <div className={cn(PANEL, "flex flex-col gap-3 p-4")}>
      <TimelineSteps timeline={block} />
    </div>
  )
}

export function timelineToWhatsApp(timeline: Omit<TimelineBlock, "type">) {
  const mark = { done: "✅", active: "⏳", upcoming: "◻️" }
  return [
    whatsAppHeading(timeline),
    timeline.steps.map((step) => `${mark[step.state]} ${step.label}`).join("\n"),
    timeline.footnote ?? null,
  ]
    .filter(Boolean)
    .join("\n")
}

export const timelineBlock: BlockDefinition<TimelineBlock> = {
  Component: TimelineBlockView,
  toWhatsApp: (block) => [{ kind: "text", text: timelineToWhatsApp(block) }],
}
