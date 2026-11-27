"use client"

import * as React from "react"

import { Check } from "@/lib/reicon"
import { whatsAppHeading, type BlockDefinition } from "@/components/outputs/block-definition"
import { BlockHeader, OutputLogo, PANEL, ProgressBar, StatusChip, SUCCESS_TEXT } from "@/components/outputs/primitives"
import { useOutputAction, useOutputSurface } from "@/components/outputs/surface-context"
import type { ListBlock, ListItem } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Rows with a logo, two lines of text and a status. With `reveal`, rows are
// checked one at a time (the evidence collection pattern) and the block
// reports `reveal-done` when the last row lands.

type RowState = "final" | "pending" | "waiting"

function RowStatus({ item, state }: { item: ListItem; state: RowState }) {
  if (state === "pending") {
    return (
      <StatusChip tone="neutral">
        <span className="size-1.5 animate-pulse rounded-full bg-primary" />
        Checking…
      </StatusChip>
    )
  }
  if (state === "waiting") {
    return <span className="inline-flex h-6 shrink-0 items-center px-2.5 text-xs text-muted-foreground/70">Waiting</span>
  }
  if (!item.status) return null
  return (
    <StatusChip tone={item.status.tone}>
      {item.status.icon === "check" ? <Check className="size-3.5" weight="bold" /> : null}
      {item.status.label}
    </StatusChip>
  )
}

function ListBlockView({ block }: { block: ListBlock }) {
  const { isStatic } = useOutputSurface()
  const emit = useOutputAction()
  const animate = Boolean(block.reveal) && !isStatic
  const [revealed, setRevealed] = React.useState(animate ? 0 : block.items.length)
  const doneRef = React.useRef(!animate)
  const emitRef = React.useRef(emit)
  React.useEffect(() => {
    emitRef.current = emit
  }, [emit])

  React.useEffect(() => {
    if (revealed < block.items.length) {
      const timer = window.setTimeout(() => setRevealed((value) => value + 1), block.reveal?.intervalMs ?? 700)
      return () => window.clearTimeout(timer)
    }
    if (!doneRef.current) {
      doneRef.current = true
      emitRef.current("reveal-done", block.id)
    }
  }, [block.id, block.items.length, block.reveal?.intervalMs, revealed])

  const states: RowState[] = block.items.map((_, index) =>
    index < revealed ? "final" : index === revealed ? "pending" : "waiting"
  )
  const count = block.items.filter((item, index) => states[index] === "final" && item.status?.tone === "success").length
  const complete = count === block.items.length
  const hasMedia = block.items.some((item) => item.media)

  return (
    <div className="flex flex-col gap-3">
      <BlockHeader
        title={block.title}
        description={block.description}
        trailing={
          block.reveal ? (
            <p className={cn("shrink-0 text-sm font-semibold tabular-nums", complete ? SUCCESS_TEXT : "text-foreground")}>
              {count} of {block.items.length} {block.reveal.countLabel}
            </p>
          ) : null
        }
      />
      {block.reveal && !complete ? <ProgressBar value={count / block.items.length} /> : null}
      {/* Rows share one subgrid so the logo column is only as wide as the
          widest logo in this card, and the text column stays aligned. */}
      <div
        className={cn(
          PANEL,
          "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 divide-y divide-border",
          hasMedia && "@min-[24rem]:grid-cols-[auto_minmax(0,1fr)_auto]"
        )}
      >
        {block.items.map((item, index) => (
          <div
            key={item.id ?? item.title}
            className="col-span-full grid grid-cols-subgrid items-center px-3 py-2.5 @min-[24rem]:px-4"
          >
            {hasMedia ? (
              <div className="hidden h-7 items-center @min-[24rem]:flex">
                {item.media ? <OutputLogo media={item.media} /> : null}
              </div>
            ) : null}
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className={cn("text-sm font-medium", states[index] === "waiting" ? "text-muted-foreground" : "text-foreground")}>
                {item.title}
              </p>
              {item.subtitle ? <p className="text-xs text-muted-foreground">{item.subtitle}</p> : null}
            </div>
            <RowStatus item={item} state={states[index]} />
          </div>
        ))}
      </div>
    </div>
  )
}

const WHATSAPP_MARK: Record<string, string> = { success: "✅", warning: "⚠️", danger: "❌", neutral: "•" }

export const listBlock: BlockDefinition<ListBlock> = {
  Component: ListBlockView,
  toWhatsApp: (block) => {
    const found = block.items.filter((item) => item.status?.tone === "success").length
    const heading = [
      whatsAppHeading(block),
      block.reveal ? `${found} of ${block.items.length} ${block.reveal.countLabel}` : null,
    ]
      .filter(Boolean)
      .join("\n")
    const lines = block.items.map(
      (item) =>
        `${WHATSAPP_MARK[item.status?.tone ?? "neutral"]} ${item.title}${item.subtitle ? ` _(${item.subtitle})_` : ""}`
    )
    return [{ kind: "text", text: [heading, lines.join("\n")].filter(Boolean).join("\n\n") }]
  },
}
