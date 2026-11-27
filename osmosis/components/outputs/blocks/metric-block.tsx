"use client"

import { TrendDown, TrendUp } from "@/lib/reicon"
import { whatsAppHeading, type BlockDefinition } from "@/components/outputs/block-definition"
import { BlockHeader, CARD, InlineMarkdown, PANEL, SECTION_LABEL, TONE_TEXT } from "@/components/outputs/primitives"
import type { MetricBlock, MetricItem } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Tile grids by count. Literal class names so Tailwind emits them; `@sm:`
// style variants don't work in this repo, so widths are spelled out.
const GRID: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 @min-[20rem]:grid-cols-2",
  3: "grid-cols-1 @min-[20rem]:grid-cols-2 @min-[36rem]:grid-cols-3",
  4: "grid-cols-1 @min-[20rem]:grid-cols-2 @min-[44rem]:grid-cols-4",
}

function Delta({ delta }: { delta: NonNullable<MetricItem["delta"]> }) {
  const good = delta.good ?? delta.trend === "up"
  const Icon = delta.trend === "up" ? TrendUp : TrendDown
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", good ? TONE_TEXT.success : TONE_TEXT.danger)}>
      <Icon className="size-3.5" />
      {delta.value}
    </span>
  )
}

function MetricBlockView({ block }: { block: MetricBlock }) {
  if (block.layout === "hero") {
    const item = block.items[0]
    return (
      <div className={cn(CARD, "flex flex-col gap-2 @min-[28rem]:flex-row @min-[28rem]:items-center @min-[28rem]:gap-5")}>
        <p className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">{item.value}</p>
        <p className="text-sm text-foreground">
          <InlineMarkdown text={item.label} />
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <BlockHeader title={block.title} description={block.description} />
      <div className={cn("grid gap-3", GRID[Math.min(block.items.length, 4)] ?? GRID[4])}>
        {block.items.map((item) => (
          <div key={item.label} className={cn(PANEL, "flex flex-col gap-1 p-4")}>
            <p className={SECTION_LABEL}>{item.label}</p>
            <p
              className={cn(
                "font-semibold text-foreground",
                item.valueSize === "sm" ? "text-sm" : "text-2xl tabular-nums"
              )}
            >
              {item.value}
            </p>
            {item.delta || item.hint ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {item.delta ? <Delta delta={item.delta} /> : null}
                {item.hint ? <span className="text-xs text-muted-foreground">{item.hint}</span> : null}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

export const metricBlock: BlockDefinition<MetricBlock> = {
  Component: MetricBlockView,
  toWhatsApp: (block) => {
    if (block.layout === "hero") {
      const item = block.items[0]
      return [{ kind: "text", text: `*${item.value}* ${item.label.replace(/\*\*([^*]+)\*\*/g, "*$1*")}` }]
    }
    const lines = block.items.map((item) => {
      const delta = item.delta ? ` (${item.delta.trend === "up" ? "▲" : "▼"} ${item.delta.value})` : ""
      return `${item.label}: *${item.value}*${delta}`
    })
    return [{ kind: "text", text: [whatsAppHeading(block), ...lines].filter(Boolean).join("\n") }]
  },
}
