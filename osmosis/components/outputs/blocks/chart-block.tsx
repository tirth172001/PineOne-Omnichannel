"use client"

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { whatsAppHeading, type BlockDefinition } from "@/components/outputs/block-definition"
import { CARD_SUB, OUTPUT_PALETTE, PANEL, SECTION_LABEL } from "@/components/outputs/primitives"
import { useOutputSurface } from "@/components/outputs/surface-context"
import type { ChartBlock } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Bar, line, area, donut and split (proportion bar) charts on Recharts via
// the shadcn chart container. Email and WhatsApp draw them like a snapshot:
// no animation and no tooltip.

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 })
const full = new Intl.NumberFormat("en-IN")

export function formatChartValue(value: number | string, format: ChartBlock["format"], short = false) {
  if (typeof value === "string") return value
  const n = short ? compact.format(value) : full.format(value)
  if (format === "currency") return `₹${n}`
  if (format === "percent") return `${n}%`
  return n
}

function seriesColor(block: ChartBlock, index: number) {
  return block.series[index]?.color ?? OUTPUT_PALETTE[index % OUTPUT_PALETTE.length]
}

function sliceColor(block: ChartBlock, index: number) {
  return block.colors?.[index] ?? OUTPUT_PALETTE[index % OUTPUT_PALETTE.length]
}

function LegendDot({ color }: { color: string }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
}

function Header({ block }: { block: ChartBlock }) {
  return (
    <div className="flex flex-col gap-1">
      {block.title ? <p className={SECTION_LABEL}>{block.title}</p> : null}
      {block.total ? (
        <p className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-foreground tabular-nums">{block.total.value}</span>
          {block.total.label ? <span className={CARD_SUB}>{block.total.label}</span> : null}
        </p>
      ) : null}
      {block.description ? <p className={CARD_SUB}>{block.description}</p> : null}
    </div>
  )
}

function SplitChart({ block }: { block: ChartBlock }) {
  const key = block.series[0].key
  const total = block.data.reduce((sum, row) => sum + Number(row[key] ?? 0), 0)
  return (
    <>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {block.data.map((row, index) => (
          <div
            key={String(row[block.xKey])}
            style={{ width: `${(Number(row[key]) / total) * 100}%`, backgroundColor: sliceColor(block, index) }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {block.data.map((row, index) => (
          <span key={String(row[block.xKey])} className="flex items-center gap-1.5">
            <LegendDot color={sliceColor(block, index)} />
            <span className="text-muted-foreground">{row[block.xKey]}</span>
            <span className="font-medium text-foreground tabular-nums">{formatChartValue(row[key], block.format)}</span>
          </span>
        ))}
      </div>
    </>
  )
}

function DonutChart({ block, isStatic }: { block: ChartBlock; isStatic: boolean }) {
  const key = block.series[0].key
  const config = Object.fromEntries(
    block.data.map((row, index) => [String(row[block.xKey]), { label: String(row[block.xKey]), color: sliceColor(block, index) }])
  ) satisfies ChartConfig
  return (
    <div className="flex flex-col items-center gap-4 @min-[24rem]:flex-row">
      <ChartContainer config={config} className="aspect-square h-[148px] shrink-0">
        <PieChart>
          {isStatic ? null : <ChartTooltip content={<ChartTooltipContent hideLabel nameKey={block.xKey} />} />}
          <Pie
            data={block.data}
            dataKey={key}
            nameKey={block.xKey}
            innerRadius={46}
            outerRadius={70}
            strokeWidth={2}
            isAnimationActive={!isStatic}
          >
            {block.data.map((row, index) => (
              <Cell key={String(row[block.xKey])} fill={sliceColor(block, index)} stroke="var(--card)" />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="flex w-full min-w-0 flex-col gap-2.5">
        {block.data.map((row, index) => (
          <div key={String(row[block.xKey])} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-1.5">
              <LegendDot color={sliceColor(block, index)} />
              <span className="truncate text-foreground">{row[block.xKey]}</span>
            </span>
            <span className="font-semibold text-foreground tabular-nums">{formatChartValue(row[key], block.format)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CartesianChart({ block, isStatic, tall }: { block: ChartBlock; isStatic: boolean; tall: boolean }) {
  const config = Object.fromEntries(
    block.series.map((series, index) => [series.key, { label: series.label, color: seriesColor(block, index) }])
  ) satisfies ChartConfig
  const axes = (
    <>
      <CartesianGrid vertical={false} />
      {/* A few categories all keep their label, even on a phone. */}
      <XAxis dataKey={block.xKey} tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} interval={block.data.length <= 6 ? 0 : undefined} />
      <YAxis
        tickLine={false}
        axisLine={false}
        width={44}
        tickFormatter={(value: number) => formatChartValue(value, block.format, true)}
      />
      {isStatic ? null : (
        <ChartTooltip
          cursor={block.kind === "bar" ? { fill: "var(--muted)" } : true}
          content={
            <ChartTooltipContent
              indicator={block.kind === "bar" ? "dot" : "line"}
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">{config[String(name)]?.label ?? name}</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatChartValue(Number(value), block.format)}
                  </span>
                </div>
              )}
            />
          }
        />
      )}
    </>
  )
  const stackId = block.stacked ? "stack" : undefined

  return (
    <ChartContainer config={config} className={cn("aspect-auto w-full", tall ? "h-[300px]" : "h-[200px]")}>
      {block.kind === "bar" ? (
        <BarChart data={block.data} margin={{ left: 0, right: 4, top: 4 }}>
          {axes}
          {block.series.map((series, index) => (
            <Bar
              key={series.key}
              dataKey={series.key}
              stackId={stackId}
              fill={`var(--color-${series.key})`}
              radius={block.stacked && index < block.series.length - 1 ? 0 : [4, 4, 0, 0]}
              isAnimationActive={!isStatic}
            />
          ))}
        </BarChart>
      ) : block.kind === "line" ? (
        <LineChart data={block.data} margin={{ left: 0, right: 8, top: 8 }}>
          {axes}
          {block.series.map((series) => (
            <Line
              key={series.key}
              dataKey={series.key}
              type="monotone"
              stroke={`var(--color-${series.key})`}
              strokeWidth={2}
              dot={false}
              isAnimationActive={!isStatic}
            />
          ))}
        </LineChart>
      ) : (
        <AreaChart data={block.data} margin={{ left: 0, right: 8, top: 8 }}>
          {axes}
          {block.series.map((series) => (
            <Area
              key={series.key}
              dataKey={series.key}
              type="monotone"
              stackId={stackId}
              stroke={`var(--color-${series.key})`}
              fill={`var(--color-${series.key})`}
              fillOpacity={0.15}
              strokeWidth={2}
              isAnimationActive={!isStatic}
            />
          ))}
        </AreaChart>
      )}
    </ChartContainer>
  )
}

function ChartBlockView({ block }: { block: ChartBlock }) {
  const { surface, isStatic } = useOutputSurface()
  const showLegend = block.series.length > 1 && (block.kind === "bar" || block.kind === "line" || block.kind === "area")
  return (
    <div className={cn(PANEL, "flex min-w-0 flex-col gap-3 p-4")}>
      <Header block={block} />
      {block.kind === "split" ? (
        <SplitChart block={block} />
      ) : block.kind === "donut" ? (
        <DonutChart block={block} isStatic={isStatic} />
      ) : (
        <CartesianChart block={block} isStatic={isStatic} tall={surface === "fullscreen"} />
      )}
      {showLegend ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {block.series.map((series, index) => (
            <span key={series.key} className="flex items-center gap-1.5">
              <LegendDot color={seriesColor(block, index)} />
              <span className="text-muted-foreground">{series.label}</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export const chartBlock: BlockDefinition<ChartBlock> = {
  Component: ChartBlockView,
  toWhatsApp: (block) => {
    const caption = [whatsAppHeading(block), block.total ? `*${block.total.value}* ${block.total.label ?? ""}`.trim() : null]
      .filter(Boolean)
      .join("\n")
    const parts: ReturnType<NonNullable<BlockDefinition<ChartBlock>["toWhatsApp"]>> = [
      { kind: "image", block, caption: caption || undefined },
    ]
    if (block.kind === "donut" || block.kind === "split") {
      const key = block.series[0].key
      parts.push({
        kind: "text",
        text: block.data.map((row) => `• ${row[block.xKey]}: *${formatChartValue(row[key], block.format)}*`).join("\n"),
      })
    }
    return parts
  },
}

