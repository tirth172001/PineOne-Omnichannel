"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { toast } from "sonner"

import {
  CopyButton,
  InfoIcon,
  Money,
  StatusBadge,
  TypeCell,
} from "@/components/settlements/settlements-page"
import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { Button } from "@/components/ui/button"
import {
  formatRupees,
  getBreakdown,
  getSettlementTransactions,
  type Settlement,
  type SettlementTransaction,
} from "@/lib/settlements/data"
import { cn } from "@/lib/utils"

// Settlement detail, from the "Pine one Settlements" Figma (node 18:3971):
// the settlement summary and the transactions it includes.

const ICON = "/settlements"

const MODE_ICON: Record<SettlementTransaction["mode"], string> = {
  UPI: `${ICON}/mode-upi.svg`,
  Card: `${ICON}/mode-card.svg`,
  "Net banking": `${ICON}/mode-netbanking.svg`,
}

function DetailRow({
  label,
  info = true,
  children,
}: {
  label: string
  info?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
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

/** ₹2,44,234.00, with a leading minus for amounts taken out. */
function breakdownAmount(value: number, negative = false) {
  const text = `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return negative && value > 0 ? `-${text}` : text
}

function BreakdownRow({
  label,
  value,
  negative,
  items,
}: {
  label: string
  value: number
  negative?: boolean
  items?: { label: string; value: number }[]
}) {
  const [open, setOpen] = React.useState(false)
  const expandable = Boolean(items?.length)
  const amount = (
    <span className="text-sm leading-none font-semibold whitespace-nowrap text-card-foreground tabular-nums">
      {breakdownAmount(value, negative)}
    </span>
  )
  return (
    <div>
      {expandable ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex w-full items-center justify-between rounded-md px-4 py-3 text-left hover:bg-muted/40"
        >
          <span className="flex items-center gap-1 text-sm leading-5 font-medium text-foreground">
            {label}
            <Image
              src={`${ICON}/chevron-down.svg`}
              alt=""
              width={12}
              height={12}
              className={cn(
                "size-3 transition-transform dark:invert",
                open && "rotate-180"
              )}
            />
          </span>
          {amount}
        </button>
      ) : (
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm leading-5 font-medium text-foreground">
            {label}
          </span>
          {amount}
        </div>
      )}
      {expandable && open ? (
        <div className="flex flex-col pb-1">
          {items!.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-2 pr-4 pl-8 text-sm leading-5 text-muted-foreground"
            >
              <span>{item.label}</span>
              <span className="tabular-nums">
                {breakdownAmount(item.value, negative)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function SettlementBreakdownSheet({
  settlement,
  onClose,
}: {
  settlement: Settlement
  onClose: () => void
}) {
  const breakdown = getBreakdown(settlement)
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Settlement breakdown"
    >
      <button
        type="button"
        aria-label="Close settlement breakdown"
        className="absolute inset-0 animate-in bg-[rgba(12,12,9,0.5)] duration-200 fade-in-0"
        onClick={onClose}
      />
      <aside className="absolute inset-y-0 right-0 flex w-[430px] max-w-full animate-in flex-col bg-card duration-200 slide-in-from-right">
        <div className="flex items-start justify-between py-5 pr-3 pl-7">
          <div className="flex min-w-0 flex-col gap-2">
            <h2 className="text-lg leading-7 font-semibold text-foreground">
              Settlement breakdown
            </h2>
            <p className="text-sm leading-5 font-medium text-foreground">
              Batch id - {settlement.batchId}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-muted"
          >
            <Image
              src={`${ICON}/close.svg`}
              alt=""
              width={20}
              height={20}
              className="size-5 dark:invert"
            />
          </button>
        </div>
        <div className="h-px bg-border" />
        <div className="flex flex-col overflow-y-auto pr-4 pb-4 pl-3">
          <BreakdownRow label="Gross settlement" value={settlement.gross} />
          <BreakdownRow
            label="Recoveries"
            value={settlement.recoveries}
            negative
            items={breakdown.recoveries}
          />
          <BreakdownRow
            label="Deductions"
            value={settlement.deductions}
            negative
            items={breakdown.deductions}
          />
          <BreakdownRow
            label="Adjustments"
            value={settlement.adjustments ?? 0}
            negative
          />
          <BreakdownRow label="Net payout" value={settlement.net} />
        </div>
      </aside>
    </div>
  )
}

function SettlementDetailsCard({
  settlement,
  onViewDetails,
}: {
  settlement: Settlement
  onViewDetails: () => void
}) {
  return (
    <section className="flex w-full flex-col overflow-hidden rounded-[18px] border border-muted bg-card lg:w-[552px] lg:shrink-0">
      <div className="flex items-center justify-between py-3 pr-3 pl-4">
        <h2 className="text-lg leading-7 font-medium text-card-foreground">
          Settlement details
        </h2>
        <Button
          variant="secondary"
          className="h-8 bg-accent px-3 text-secondary-foreground hover:bg-accent/80"
          onClick={onViewDetails}
        >
          View details
        </Button>
      </div>
      <div className="h-px bg-muted" />
      <DetailRow label="Gross amount" info={false}>
        <Money value={settlement.gross} />
      </DetailRow>
      <DetailRow label="Recoveries">
        {settlement.recoveries ? "-" : null}
        <Money value={settlement.recoveries} />
      </DetailRow>
      <DetailRow label="Deductions">
        {settlement.deductions ? "-" : null}
        <Money value={settlement.deductions} />
      </DetailRow>
      <DetailRow label="Net payout">
        <Money value={settlement.net} />
      </DetailRow>
      <div className="p-3">
        <div className="flex items-center justify-between gap-3 rounded-md bg-[rgba(29,29,22,0.05)] p-3">
          <span className="flex items-center gap-1 text-sm leading-none text-accent-foreground">
            <Image
              src={`${ICON}/clock-grey.svg`}
              alt=""
              width={19}
              height={19}
              className="size-[19px] shrink-0"
            />
            Settlement initiated on
          </span>
          <span className="flex gap-2 text-sm leading-none font-medium whitespace-nowrap text-foreground">
            <span>{settlement.initiated[0]}</span>
            <span>{settlement.initiated[1]}</span>
          </span>
        </div>
      </div>
    </section>
  )
}

const HEAD =
  "h-10 border-b border-border bg-muted pr-2 pl-3 text-left text-sm font-medium whitespace-nowrap text-muted-foreground"
const CELL =
  "border-b border-border py-3 pr-2 pl-3 align-top text-sm leading-5 text-foreground"
const PAGE_SIZES = [10, 20, 50]

function PagerButton({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: string
  label: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-8 rounded-md border-input bg-background disabled:opacity-50"
    >
      <Image
        src={icon}
        alt=""
        width={16}
        height={16}
        className="size-4 dark:invert"
      />
    </Button>
  )
}

function TransactionsTable({ settlement }: { settlement: Settlement }) {
  const transactions = React.useMemo(
    () => getSettlementTransactions(settlement),
    [settlement]
  )
  const [query, setQuery] = React.useState("")
  const [pageSize, setPageSize] = React.useState(10)
  const [page, setPage] = React.useState(0)

  const filtered = query.trim()
    ? transactions.filter((txn) => txn.id.includes(query.trim()))
    : transactions
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pageCount - 1)
  const rows = filtered.slice(current * pageSize, current * pageSize + pageSize)

  return (
    <section className="flex flex-col gap-5 px-4 pt-6 pb-6 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl leading-8 font-semibold tracking-[-0.4px] text-card-foreground">
          {settlement.count} Transactions included
        </h2>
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
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
            }}
            placeholder="Search by Trxn ID"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      <div className="flex flex-col gap-4">
        <div className="overflow-x-auto rounded-md border border-muted bg-card">
          <table className="w-full min-w-[1100px] border-collapse">
            <thead>
              <tr>
                <th className={cn(HEAD, "w-[133px]")}>Transaction ID</th>
                <th className={cn(HEAD, "w-[143px]")}>Transaction date</th>
                <th className={cn(HEAD, "w-[244px]")}>Store name</th>
                <th className={cn(HEAD, "w-[160px]")}>Payment mode</th>
                <th className={cn(HEAD, "text-right")}>Transaction amount</th>
                <th className={cn(HEAD, "text-right")}>MDR rate</th>
                <th className={cn(HEAD, "text-right")}>Deduction</th>
                <th className={cn(HEAD, "text-right")}>Payout amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((txn, index) => (
                <tr
                  key={`${txn.id}-${index}`}
                  className="last:[&>td]:border-b-0"
                >
                  <td className={cn(CELL, "align-middle")}>{txn.id}</td>
                  <td className={CELL}>
                    <span className="block">{txn.date}</span>
                    <span className="block text-muted-foreground">
                      {txn.time}
                    </span>
                  </td>
                  <td className={cn(CELL, "max-w-[244px]")}>
                    <span className="block truncate">{txn.store}</span>
                    <span className="block truncate text-muted-foreground">
                      {txn.address}
                    </span>
                  </td>
                  <td className={CELL}>
                    <span className="flex gap-2">
                      <span className="p-0.5">
                        <Image
                          src={MODE_ICON[txn.mode]}
                          alt=""
                          width={16}
                          height={16}
                          className="size-4 dark:invert"
                        />
                      </span>
                      <span className="flex flex-col">
                        <span className="font-medium">{txn.mode}</span>
                        <span className="text-muted-foreground">
                          {txn.modeDetail}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className={cn(CELL, "text-right tabular-nums")}>
                    {formatRupees(txn.amount)}
                  </td>
                  <td className={cn(CELL, "text-right tabular-nums")}>
                    {txn.mdrRate.toFixed(2)}%
                  </td>
                  <td className={cn(CELL, "text-right tabular-nums")}>
                    {formatRupees(txn.deduction)}
                  </td>
                  <td className={cn(CELL, "text-right tabular-nums")}>
                    {formatRupees(txn.payout)}
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No transactions match this ID.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p className="text-sm leading-5 text-muted-foreground">
            Total {filtered.length} row(s)
          </p>
          <div className="flex flex-wrap items-center gap-8">
            <label className="flex items-center gap-2 text-sm leading-5 font-medium text-foreground">
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value))
                  setPage(0)
                }}
                className="h-8 w-[70px] rounded-[10px] border border-input bg-background px-2.5 text-sm font-normal"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm leading-5 font-medium text-foreground">
              Page {current + 1} of {pageCount}
            </p>
            <div className="flex items-center gap-2">
              <PagerButton
                icon={`${ICON}/caret-line-left.svg`}
                label="First page"
                disabled={current === 0}
                onClick={() => setPage(0)}
              />
              <PagerButton
                icon={`${ICON}/caret-left.svg`}
                label="Previous page"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              />
              <PagerButton
                icon={`${ICON}/caret-right.svg`}
                label="Next page"
                disabled={current >= pageCount - 1}
                onClick={() => setPage(current + 1)}
              />
              <PagerButton
                icon={`${ICON}/caret-line-right.svg`}
                label="Last page"
                disabled={current >= pageCount - 1}
                onClick={() => setPage(pageCount - 1)}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Back bar; pinned above the page by AppPage. */
export function SettlementDetailHeader() {
  return (
    <div className="flex h-14 items-center gap-2 px-4 sm:px-5">
      <MobileAppNavTrigger />
      <Button
        variant="ghost"
        className="h-8 gap-1.5 px-2"
        render={<Link href="/settlements" />}
        nativeButton={false}
      >
        <Image
          src={`${ICON}/caret-left.svg`}
          alt=""
          width={16}
          height={16}
          className="size-4 dark:invert"
        />
        Back
      </Button>
    </div>
  )
}

export function SettlementDetail({ settlement }: { settlement: Settlement }) {
  const [breakdownOpen, setBreakdownOpen] = React.useState(false)
  const closeBreakdown = React.useCallback(() => setBreakdownOpen(false), [])
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <span className="relative size-12 rounded-lg bg-muted">
            <Image
              src={`${ICON}/hdfc-mark.svg`}
              alt="HDFC Bank"
              width={28}
              height={28}
              className="absolute inset-[20.31%] size-auto -scale-y-100"
            />
          </span>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={settlement.status} />
              <TypeCell type={settlement.type} />
            </div>
            <p className="text-[30px] leading-8 font-semibold tracking-[-0.4px] text-card-foreground tabular-nums">
              ₹{settlement.net.toLocaleString("en-IN")}
            </p>
            <div className="flex flex-col gap-4">
              <dl className="flex flex-col gap-2 text-base leading-6 text-foreground">
                <div className="flex items-center gap-2">
                  <dt>Settled to :</dt>
                  <dd className="font-medium">{settlement.bank}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt>Settlement ID :</dt>
                  <dd className="font-medium">{settlement.id}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt>UTR :</dt>
                  <dd className="font-medium">{settlement.utr ?? "-"}</dd>
                  {settlement.utr ? (
                    <CopyButton value={settlement.utr} />
                  ) : null}
                </div>
              </dl>
              <Button
                className="h-8 w-fit gap-1.5 px-3"
                onClick={() => toast("MPR download started")}
              >
                <Image
                  src={`${ICON}/download-white.svg`}
                  alt=""
                  width={16}
                  height={16}
                  className="size-4"
                />
                Download MPR
              </Button>
            </div>
          </div>
        </div>
        <SettlementDetailsCard
          settlement={settlement}
          onViewDetails={() => setBreakdownOpen(true)}
        />
      </div>

      <TransactionsTable settlement={settlement} />
      {breakdownOpen ? (
        <SettlementBreakdownSheet
          settlement={settlement}
          onClose={closeBreakdown}
        />
      ) : null}
    </div>
  )
}
