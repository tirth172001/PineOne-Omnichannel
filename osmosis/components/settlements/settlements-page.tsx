"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  PageHeader,
  PageHeaderDivider,
  PageHeaderMeta,
} from "@/components/home/page-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  formatRupees,
  SETTLEMENTS,
  type SettlementStatus,
  type SettlementType,
} from "@/lib/settlements/data"
import { ArrowsClockwise, Bank } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Settlements page, from the "Pine one Settlements" Figma (node 18:3137):
// settlement cycle and accounts, Settled / Yet to settle summaries, filters
// and the settlements table.

const ICON = "/settlements"

/** ₹1,84,567 with the paise in the border colour, as in the design. */
export function Money({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const [rupees, paise] = value.toFixed(2).split(".")
  return (
    <span
      className={cn(
        "inline-flex items-baseline whitespace-nowrap tabular-nums",
        className
      )}
    >
      <span>₹{Number(rupees).toLocaleString("en-IN")}</span>
      <span className="text-border">.{paise}</span>
    </span>
  )
}

export function InfoIcon({ size = 14 }: { size?: 14 | 16 }) {
  return (
    <Image
      src={size === 16 ? `${ICON}/info-16.svg` : `${ICON}/info-14.svg`}
      alt=""
      width={size}
      height={size}
      className="shrink-0 dark:invert"
      style={{ width: size, height: size }}
    />
  )
}

function SegmentedTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  /** desktopOnly options are dropped on phones, as in the mobile Figma. */
  options: { value: T; label: string; desktopOnly?: boolean }[]
  onChange: (value: T) => void
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="gap-0"
    >
      <TabsList className="h-8 gap-1 rounded-md p-1">
        {options.map((option) => (
          <TabsTrigger
            key={option.value}
            value={option.value}
            className={cn(
              "h-6 min-h-0 rounded-md border border-transparent px-1.5 py-1 data-[active]:bg-white data-[active]:shadow-sm dark:data-[active]:bg-input/30",
              option.desktopOnly && "hidden sm:inline-flex"
            )}
          >
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

function SummaryRow({
  label,
  info = true,
  children,
  className,
}: {
  label: string
  info?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn("flex items-center justify-between px-4 py-3", className)}
    >
      <span className="flex items-center gap-1 text-sm leading-5 font-medium text-foreground">
        {label}
        {info ? <InfoIcon /> : null}
      </span>
      <span className="text-base leading-none font-semibold text-card-foreground">
        {children}
      </span>
    </div>
  )
}

const CARD =
  "flex min-w-0 flex-1 flex-col overflow-hidden rounded-[18px] border border-muted bg-card"

type SettledRange = "today" | "yesterday" | "week"
const SETTLED: Record<
  SettledRange,
  {
    total: number
    transactions: number
    settlements: number
    deductions: number
  }
> = {
  today: {
    total: 184567,
    transactions: 236,
    settlements: 8,
    deductions: 14234,
  },
  yesterday: {
    total: 162340,
    transactions: 211,
    settlements: 7,
    deductions: 12810,
  },
  week: {
    total: 1148920,
    transactions: 1604,
    settlements: 52,
    deductions: 88412,
  },
}

function SettledCard() {
  const [range, setRange] = React.useState<SettledRange>("today")
  const data = SETTLED[range]
  return (
    <section className={CARD}>
      <div className="flex items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2">
          <span className="hidden size-7 place-items-center sm:grid">
            <Image
              src={`${ICON}/bill-check.svg`}
              alt=""
              width={24}
              height={24}
              className="size-6 dark:invert"
            />
          </span>
          <h2 className="flex items-center gap-[7px] text-lg leading-7 font-medium text-card-foreground">
            Settled
            <span className="hidden sm:contents">
              <InfoIcon size={16} />
            </span>
          </h2>
        </div>
        <SegmentedTabs
          value={range}
          onChange={setRange}
          options={[
            { value: "today", label: "Today" },
            { value: "yesterday", label: "Yesterday" },
            { value: "week", label: "Last week", desktopOnly: true },
          ]}
        />
      </div>
      <div className="h-px bg-muted" />
      <div className="flex flex-col items-center gap-2 px-4 py-8">
        <Money
          value={data.total}
          className="text-2xl leading-9 font-semibold text-card-foreground"
        />
        <p className="text-xs leading-4 text-foreground">
          {data.transactions} Transactions
        </p>
      </div>
      <div className="h-px bg-muted" />
      <SummaryRow label="No. of settlements" info={false}>
        <span className="tabular-nums">{data.settlements}</span>
      </SummaryRow>
      <SummaryRow label="Deductions">
        <Money value={data.deductions} />
      </SummaryRow>
      <div className="mt-auto p-3">
        <div className="flex items-center justify-between gap-3 rounded-md bg-[rgba(37,99,235,0.05)] p-3">
          <span className="flex items-center gap-1 text-sm leading-none whitespace-nowrap text-accent-foreground">
            <Image
              src={`${ICON}/clock.svg`}
              alt=""
              width={19}
              height={19}
              className="size-[19px] shrink-0"
            />
            Last settlement time
          </span>
          <span className="flex gap-1 text-sm leading-none font-semibold whitespace-nowrap text-[#2563eb]">
            <span>4 Aug</span>
            <span>03:00 PM</span>
          </span>
        </div>
      </div>
    </section>
  )
}

type PendingRange = "30d" | "4m"
const PENDING: Record<
  PendingRange,
  {
    total: number
    transactions: number
    today: number
    processing: number
    failed: number
    hold: number
  }
> = {
  "30d": {
    total: 311567,
    transactions: 236,
    today: 244234,
    processing: 14134,
    failed: 324,
    hold: 1126.8,
  },
  "4m": {
    total: 948210,
    transactions: 812,
    today: 244234,
    processing: 52890,
    failed: 2140,
    hold: 8420.5,
  },
}

function YetToSettleCard() {
  const [range, setRange] = React.useState<PendingRange>("30d")
  const data = PENDING[range]
  return (
    <section className={CARD}>
      <div className="flex items-center justify-between gap-3 p-3">
        <h2 className="flex items-center gap-2 text-lg leading-7 font-medium whitespace-nowrap text-card-foreground">
          <Image
            src={`${ICON}/history.svg`}
            alt=""
            width={24}
            height={24}
            className="hidden size-6 sm:block dark:invert"
          />
          Yet to settle
        </h2>
        <SegmentedTabs
          value={range}
          onChange={setRange}
          options={[
            { value: "30d", label: "Last 30 days" },
            { value: "4m", label: "Last 4 months" },
          ]}
        />
      </div>
      <div className="h-px bg-muted" />
      <div className="flex flex-col items-center gap-2 px-4 py-8">
        <Money
          value={data.total}
          className="text-2xl leading-9 font-semibold text-card-foreground"
        />
        <p className="text-sm leading-none text-foreground">
          {data.transactions} transactions
        </p>
      </div>
      <div className="h-px bg-muted" />
      <SummaryRow label="To be settled today">
        <Money value={data.today} />
      </SummaryRow>
      <SummaryRow label="To be processed">
        <Money value={data.processing} />
      </SummaryRow>
      <SummaryRow label="Failed to settle">
        <Money value={data.failed} />
      </SummaryRow>
      <SummaryRow label="Risk on hold" className="pb-4">
        <Money value={data.hold} />
      </SummaryRow>
    </section>
  )
}

export function CopyButton({ value }: { value: string }) {
  return (
    <button
      type="button"
      aria-label={`Copy ${value}`}
      className="grid size-5 shrink-0 place-items-center rounded hover:bg-muted"
      onClick={(event) => {
        event.stopPropagation()
        void navigator.clipboard?.writeText(value)
        toast("Copied")
      }}
    >
      <Image
        src={`${ICON}/copy.svg`}
        alt=""
        width={16}
        height={16}
        className="size-4 dark:invert"
      />
    </button>
  )
}

export function TypeCell({ type }: { type: SettlementType }) {
  if (type === "on-demand") {
    return (
      <span className="flex items-center gap-2 text-sm leading-5 text-[#4f46e5]">
        <Image
          src={`${ICON}/lightning.svg`}
          alt=""
          width={16}
          height={16}
          className="size-4"
        />
        On Demand
      </span>
    )
  }
  if (type === "same-day") {
    return (
      <span className="flex items-center gap-2 text-sm leading-5 text-[#059669]">
        <Image
          src={`${ICON}/fast-forward.svg`}
          alt=""
          width={16}
          height={16}
          className="size-4"
        />
        Same Day
      </span>
    )
  }
  return <span className="text-sm leading-5 text-foreground">T+1Day</span>
}

const STATUS_DOT: Record<SettlementStatus, string> = {
  Initiated: `${ICON}/dot-initiated.svg`,
  Settled: `${ICON}/dot-settled.svg`,
  Failed: `${ICON}/dot-failed.svg`,
}

export function StatusBadge({ status }: { status: SettlementStatus }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background py-1.5 pr-3 pl-2 text-xs leading-none text-foreground">
      <Image
        src={STATUS_DOT[status]}
        alt=""
        width={12}
        height={12}
        className="size-3"
      />
      {status}
    </span>
  )
}

const HEAD =
  "h-10 bg-muted pr-2 pl-3 text-left text-sm font-medium whitespace-nowrap text-muted-foreground"
const CELL =
  "border-b border-border py-3 pr-2 pl-3 align-top text-sm leading-5 text-foreground"

function FilterButton({
  icon,
  children,
  onClick,
}: {
  icon?: string
  children: React.ReactNode
  onClick?: () => void
}) {
  return (
    <Button
      variant="outline"
      className="h-8 gap-1.5 rounded-md border-input px-3 shadow-xs"
      onClick={onClick}
    >
      {icon ? (
        <Image
          src={icon}
          alt=""
          width={16}
          height={16}
          className="size-4 dark:invert"
        />
      ) : null}
      {children}
    </Button>
  )
}

const STATUS_FILTERS: (SettlementStatus | "All")[] = [
  "All",
  "Initiated",
  "Settled",
  "Failed",
]

function SettlementsTable() {
  const [query, setQuery] = React.useState("")
  const [status, setStatus] = React.useState<SettlementStatus | "All">("All")
  const [statusOpen, setStatusOpen] = React.useState(false)
  const router = useRouter()
  const rows = SETTLEMENTS.filter(
    (row) =>
      (status === "All" || row.status === status) &&
      (!query.trim() ||
        row.id.includes(query.trim()) ||
        row.utr?.includes(query.trim()))
  )

  return (
    <div className="flex flex-col gap-5 px-4 pt-1 pb-5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-8 w-[229px] items-center gap-1.5 rounded-md border border-input bg-background pr-1.5 pl-2 dark:bg-input/30">
            <Image
              src={`${ICON}/search.svg`}
              alt=""
              width={16}
              height={16}
              className="size-4 dark:invert"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by any ID"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-border sm:block"
          />
          <FilterButton icon={`${ICON}/calendar.svg`}>Today</FilterButton>
          <div className="relative">
            <FilterButton onClick={() => setStatusOpen((open) => !open)}>
              {status === "All" ? "Status" : status}
              <Image
                src={`${ICON}/caret-down.svg`}
                alt=""
                width={16}
                height={16}
                className="size-4 dark:invert"
              />
            </FilterButton>
            {statusOpen ? (
              <div className="absolute top-full left-0 z-20 mt-1 flex min-w-36 flex-col rounded-md border border-border bg-popover p-1 shadow-md">
                {STATUS_FILTERS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={cn(
                      "rounded px-2 py-1.5 text-left text-sm hover:bg-muted",
                      option === status && "font-medium"
                    )}
                    onClick={() => {
                      setStatus(option)
                      setStatusOpen(false)
                    }}
                  >
                    {option === "All" ? "All statuses" : option}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <FilterButton>
            More filters
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-muted px-1 text-xs font-medium tabular-nums">
              3
            </span>
            <Image
              src={`${ICON}/caret-down.svg`}
              alt=""
              width={16}
              height={16}
              className="size-4 dark:invert"
            />
          </FilterButton>
        </div>
        <FilterButton
          icon={`${ICON}/download.svg`}
          onClick={() => toast("Download started")}
        >
          Download filtered
        </FilterButton>
      </div>

      <div className="overflow-x-auto rounded-md border border-muted bg-card">
        <table className="w-full min-w-[1000px] border-collapse">
          <thead>
            <tr>
              <th className={cn(HEAD, "w-[169px]")}>Settlement ID</th>
              <th className={HEAD}>Type</th>
              <th className={HEAD}>Status</th>
              <th className={HEAD}>UTR</th>
              <th className={cn(HEAD, "text-right")}>Gross amount</th>
              <th className={cn(HEAD, "text-right")}>Deductions</th>
              <th className={cn(HEAD, "text-right")}>Net settlement</th>
              <th className={HEAD}>Settled date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="cursor-pointer transition-colors hover:bg-muted/30"
                onClick={() => router.push(`/settlements/${row.id}`)}
              >
                <td className={CELL}>
                  <span className="flex items-center gap-2">
                    {row.id}
                    {row.copyId ? <CopyButton value={row.id} /> : null}
                  </span>
                  <span className="text-muted-foreground">
                    {row.count} {row.countLabel}
                  </span>
                </td>
                <td className={cn(CELL, "align-middle")}>
                  <TypeCell type={row.type} />
                </td>
                <td className={cn(CELL, "align-middle")}>
                  <StatusBadge status={row.status} />
                </td>
                <td className={CELL}>
                  {row.utr ? (
                    <span className="flex items-center gap-2">
                      {row.utr}
                      <CopyButton value={row.utr} />
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className={cn(CELL, "text-right tabular-nums")}>
                  {formatRupees(row.gross)}
                </td>
                <td className={cn(CELL, "text-right tabular-nums")}>
                  {formatRupees(row.deductions)}
                </td>
                <td className={cn(CELL, "text-right tabular-nums")}>
                  {row.net === 0 ? "₹0" : formatRupees(row.net)}
                </td>
                <td className={CELL}>
                  {row.date ? (
                    <>
                      <span className="block">{row.date[0]}</span>
                      <span className="block text-muted-foreground">
                        {row.date[1]}
                      </span>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No settlements match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BankStack() {
  const logo =
    "relative size-5 rounded-full border-[0.83px] border-background bg-muted"
  return (
    <span className="relative inline-flex h-5 w-[76px] shrink-0">
      <span className={cn(logo, "absolute left-0")}>
        <Image
          src={`${ICON}/hdfc.svg`}
          alt="HDFC Bank"
          width={12}
          height={12}
          className="absolute inset-[20%] size-auto"
        />
      </span>
      <span className={cn(logo, "absolute left-[15.7px]")}>
        <Image
          src={`${ICON}/icici.svg`}
          alt="ICICI Bank"
          width={12}
          height={13}
          className="absolute top-[17%] right-[19%] bottom-[16%] left-[19%] size-auto"
        />
      </span>
      <span
        className={cn(logo, "absolute left-[31.4px]")}
        aria-label="Axis Bank"
      >
        <Image
          src={`${ICON}/axis-g878.svg`}
          alt=""
          width={7}
          height={5}
          className="absolute top-[51%] right-[15%] bottom-[26%] left-[50%] size-auto"
        />
        <Image
          src={`${ICON}/axis-g882.svg`}
          alt=""
          width={9}
          height={12}
          className="absolute top-[14%] right-[39%] bottom-[25%] left-[16%] size-auto"
        />
      </span>
      <span className="absolute left-[47px] flex h-5 items-center rounded-full border border-background bg-muted px-[7px] text-xs leading-4 font-medium text-foreground">
        +5
      </span>
    </span>
  )
}

export function SettlementsHeader() {
  return (
    <PageHeader
      title="Settlements"
      guideLabel="Settlements"
      meta={
        <>
          <PageHeaderMeta
            icon={<ArrowsClockwise />}
          >
            Settlement cycle: T+1 day
          </PageHeaderMeta>
          <PageHeaderDivider />
          <PageHeaderMeta
            icon={<Bank />}
          >
            Settlement account:
            <span className="flex items-center gap-0.5">
              <BankStack />8 accounts added
            </span>
          </PageHeaderMeta>
        </>
      }
    />
  )
}

export function SettlementsPage() {
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row">
        <SettledCard />
        <YetToSettleCard />
      </div>
      <SettlementsTable />
    </div>
  )
}
