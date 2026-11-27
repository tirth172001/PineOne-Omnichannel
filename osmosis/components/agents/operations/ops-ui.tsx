"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CaretLeft, CaretRight } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Small controls shared by the agent operations screens (My agents and
// each agent's dashboard), in the Settlements card language.

export const OPS_CARD = "rounded-[18px] border border-muted bg-card"
// Tables match the Settlements tables: a bordered container, a muted head
// row and separators that run the full width of the table.
export const OPS_TABLE =
  "overflow-x-auto rounded-md border border-muted bg-card"
export const OPS_HEAD =
  "h-10 bg-muted pr-2 pl-3 text-left text-sm font-medium whitespace-nowrap text-muted-foreground"
export const OPS_CELL =
  "border-b border-border py-3 pr-2 pl-3 align-middle text-sm leading-5 text-foreground"

export function OpsSelect<T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder,
  disabled,
  className,
}: {
  value: T | ""
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
  /** Shown when nothing is picked, e.g. "Bulk action". */
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  const selected = options.find((option) => option.value === value)
  return (
    <Select
      value={value || null}
      onValueChange={(next) => {
        if (next) onChange(next as T)
      }}
      disabled={disabled}
    >
      <SelectTrigger
        aria-label={label}
        className={cn("h-8 min-w-36 bg-background", className)}
      >
        <span className={cn("truncate", !selected && "text-foreground")}>
          {selected?.label ?? placeholder}
        </span>
      </SelectTrigger>
      <SelectContent
        align="end"
        alignItemWithTrigger={false}
        className="min-w-40"
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Segmented control, the same as the Today / Yesterday switch. */
export function OpsSegmented<T extends string>({
  value,
  options,
  onChange,
  stretch,
  className,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  /** Fill the row, splitting it evenly between the options. */
  stretch?: boolean
  className?: string
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className={cn("gap-0", className)}
    >
      <TabsList className={cn("h-8 gap-1 rounded-md p-1", stretch && "h-10 w-full rounded-lg")}>
        {options.map((option) => (
          <TabsTrigger
            key={option.value}
            value={option.value}
            className={cn(
              "h-6 min-h-0 rounded-md border border-transparent px-1.5 py-1 data-[active]:bg-white data-[active]:shadow-sm dark:data-[active]:bg-input/30",
              stretch && "h-8 flex-1"
            )}
          >
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "live" | "inactive" | "warning" | "success" | "neutral"
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        tone === "live" && "border border-border bg-background text-foreground",
        tone === "inactive" &&
          "border border-border bg-muted text-muted-foreground",
        tone === "warning" &&
          "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
        tone === "success" &&
          "border border-border bg-background text-foreground",
        tone === "neutral" && "bg-muted text-foreground"
      )}
    >
      {tone === "warning" ? (
        <span className="size-1.5 rounded-full bg-amber-500" />
      ) : null}
      {children}
    </span>
  )
}

export function IconAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="size-7 rounded-md bg-background"
    >
      {children}
    </Button>
  )
}

/** Numbered pager: 1 2 3 4 … 7 with previous / next. */
export function OpsPagination({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
}) {
  if (pageCount <= 1) return null
  const pages: (number | "gap")[] = []
  for (let index = 0; index < pageCount; index += 1) {
    if (index < 4 || index === pageCount - 1 || Math.abs(index - page) <= 1)
      pages.push(index)
    else if (pages[pages.length - 1] !== "gap") pages.push("gap")
  }
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1 pt-4"
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        <CaretLeft className="size-4" />
      </Button>
      {pages.map((item, index) =>
        item === "gap" ? (
          <span
            key={`gap-${index}`}
            className="px-2 text-sm text-muted-foreground"
          >
            …
          </span>
        ) : (
          <Button
            key={item}
            variant={item === page ? "outline" : "ghost"}
            size="icon-sm"
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            className="tabular-nums"
          >
            {item + 1}
          </Button>
        )
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Next page"
        disabled={page >= pageCount - 1}
        onClick={() => onChange(page + 1)}
      >
        <CaretRight className="size-4" />
      </Button>
    </nav>
  )
}

/** Section heading used by every section on these pages, with optional controls on the right. */
export function OpsSectionHeader({
  title,
  actions,
}: {
  title: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg leading-7 font-medium text-card-foreground">
        {title}
      </h2>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}

/** Line-style tabs, as in the Settlements card and the marketplace filters. */
export function OpsLineTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="gap-0"
    >
      <TabsList
        variant="line"
        className="h-auto gap-4 border-b-0 bg-transparent p-0"
      >
        {options.map((option) => (
          <TabsTrigger
            key={option.value}
            value={option.value}
            variant="line"
            className="text-sm font-medium"
          >
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
