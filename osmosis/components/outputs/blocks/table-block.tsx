"use client"

import { whatsAppHeading, type BlockDefinition } from "@/components/outputs/block-definition"
import { BlockHeader, CARD_SUB, SECTION_LABEL, StatusChip, TONE_TEXT } from "@/components/outputs/primitives"
import { useOutputSurface } from "@/components/outputs/surface-context"
import type { TableBlock, TableCell, TableColumn } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// A data table that turns into stacked rows when its container is narrower
// than the table (the Guide panel, phones). Full screen and email show the
// table itself.

const WHATSAPP_ROWS = 5

export function cellText(cell: TableCell | undefined) {
  if (cell === undefined) return ""
  return typeof cell === "object" ? cell.text : String(cell)
}

function Cell({ cell, column }: { cell: TableCell | undefined; column?: TableColumn }) {
  if (cell === undefined) return null
  if (typeof cell !== "object") {
    return <span className={cn(column?.numeric && "tabular-nums")}>{cell}</span>
  }
  if (cell.chip) return <StatusChip tone={cell.tone ?? "neutral"}>{cell.text}</StatusChip>
  return (
    <span
      className={cn(
        column?.numeric && "tabular-nums",
        cell.tone && cell.tone !== "neutral" && TONE_TEXT[cell.tone],
        cell.tone === "neutral" && "text-muted-foreground",
        (cell.strong || (cell.tone && cell.tone !== "neutral")) && "font-medium"
      )}
    >
      {cell.text}
    </span>
  )
}

function StackedRows({ block }: { block: TableBlock }) {
  const stack = block.stack!
  const columnsByKey = Object.fromEntries(block.columns.map((column) => [column.key, column]))
  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
      {block.rows.map((row, index) => {
        const trailing = stack.trailing ? row[stack.trailing.key] : undefined
        return (
          <li key={row.id ?? index} className="flex flex-col gap-1.5 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground">
                {stack.title.map((key, i) => (
                  <span key={key}>
                    {i > 0 ? " · " : null}
                    <Cell cell={row[key]} column={columnsByKey[key]} />
                  </span>
                ))}
              </p>
              {trailing !== undefined ? (
                typeof trailing === "object" && trailing.chip ? (
                  <StatusChip tone={trailing.tone ?? "neutral"}>
                    {stack.trailing?.prefix}
                    {trailing.text}
                  </StatusChip>
                ) : (
                  <span className="shrink-0 text-sm font-medium text-foreground tabular-nums">
                    {stack.trailing?.prefix}
                    {cellText(trailing)}
                  </span>
                )
              ) : null}
            </div>
            {stack.meta?.length ? (
              <p className={CARD_SUB}>{stack.meta.map((key) => cellText(row[key])).filter(Boolean).join(" · ")}</p>
            ) : null}
            {stack.footer ? (
              <p className="text-xs text-muted-foreground">
                <Cell cell={row[stack.footer]} />
              </p>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function Table({ block, className }: { block: TableBlock; className?: string }) {
  const { surface } = useOutputSurface()
  return (
    <div className={cn("overflow-x-auto rounded-xl border border-border bg-card", className)}>
      <table className={cn("w-full text-left text-sm", surface !== "email" && block.stack && "min-w-[640px]")}>
        <thead>
          <tr>
            {block.columns.map((column) => (
              <th
                key={column.key}
                className={cn(SECTION_LABEL, "border-b border-border px-4 py-2.5", column.align === "end" && "text-right")}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, index) => (
            <tr key={row.id ?? index} className="border-b border-border last:border-0">
              {block.columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "px-4 py-3 text-foreground",
                    (column.numeric || column.strong) && "whitespace-nowrap",
                    column.strong && "font-medium",
                    column.align === "end" && "text-right"
                  )}
                >
                  <Cell cell={row[column.key]} column={column} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TableBlockView({ block }: { block: TableBlock }) {
  const { surface } = useOutputSurface()
  const header = <BlockHeader title={block.title} description={block.description} />
  const footnote = block.footnote ? <p className="text-xs text-muted-foreground">{block.footnote}</p> : null

  // Email has no container queries to lean on, so it always gets the table.
  if (!block.stack || surface === "email") {
    return (
      <div className="flex flex-col gap-3">
        {header}
        <Table block={block} />
        {footnote}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {header}
      <div className="@min-[42rem]:hidden">
        <StackedRows block={block} />
      </div>
      <Table block={block} className="hidden @min-[42rem]:block" />
      {footnote}
    </div>
  )
}

export const tableBlock: BlockDefinition<TableBlock> = {
  Component: TableBlockView,
  toWhatsApp: (block) => {
    const titleKeys = block.stack?.title ?? block.columns.slice(0, 1).map((column) => column.key)
    const metaKeys =
      block.stack?.meta ??
      block.columns.map((column) => column.key).filter((key) => !titleKeys.includes(key))
    const trailing = block.stack?.trailing
    const lines = block.rows.slice(0, WHATSAPP_ROWS).map((row) => {
      const title = titleKeys.map((key) => cellText(row[key])).join(" · ")
      const meta = metaKeys.map((key) => cellText(row[key])).filter(Boolean).join(" · ")
      const due = trailing ? ` · ${trailing.prefix ?? ""}${cellText(row[trailing.key])}` : ""
      return `• *${title}*${due}\n   ${meta}`
    })
    const more = block.rows.length > WHATSAPP_ROWS ? `\n+${block.rows.length - WHATSAPP_ROWS} more in the app` : ""
    return [{ kind: "text", text: [whatsAppHeading(block), lines.join("\n")].filter(Boolean).join("\n\n") + more }]
  },
}
