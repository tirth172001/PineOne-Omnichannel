"use client"

import * as React from "react"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CaretDown } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Overview cards for the home page, from the "Pine one Settlements" Figma
// (Home, node 18:1678). Each card switches between today's and yesterday's
// figures; the transactions card also splits its total by where it settles.

export type Day = "today" | "yesterday"

export const CARD = "relative flex min-w-0 flex-col overflow-hidden rounded-[18px] bg-card"
const CARD_TITLE = "text-lg leading-7 text-card-foreground"
export const DIVIDER = "h-px w-full shrink-0 bg-muted"

/** ₹1,84,567.72 with the paise greyed out, as in the design. */
export function Amount({ value, size = "lg" }: { value: number; size?: "lg" | "md" }) {
  const [rupees, paise] = value.toFixed(2).split(".")
  const grouped = Number(rupees).toLocaleString("en-IN")
  return (
    <p
      className={cn(
        "flex items-center gap-0.5 pl-1.5 leading-9 whitespace-nowrap text-card-foreground tabular-nums",
        size === "lg" ? "text-4xl" : "text-2xl"
      )}
    >
      <span className="font-normal">₹</span>
      <span className="font-semibold">{grouped}.</span>
      <span className="font-semibold text-[#cecece] dark:text-muted-foreground/50">{paise}</span>
    </p>
  )
}

/** "324 Transactions" with the soft green fade behind it. */
export function CountChip({ count, label }: { count: number; label: string }) {
  return (
    <span className="relative inline-flex items-center gap-1 pr-[7px] text-sm leading-5 whitespace-nowrap">
      <span
        aria-hidden="true"
        className="absolute top-1/2 -left-2.5 h-6 w-[84px] -translate-y-1/2 rounded-l-[4px] bg-gradient-to-r from-[rgba(57,251,118,0.15)] to-[rgba(57,251,118,0)]"
      />
      <span className="relative font-semibold text-[#090b0c] tabular-nums dark:text-foreground">{count}</span>
      <span className="relative text-[#6d6d6b] dark:text-muted-foreground">{label}</span>
    </span>
  )
}

function PlainCount({ count, label }: { count: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm leading-5 whitespace-nowrap">
      <span className="font-semibold text-foreground tabular-nums">{count}</span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

/** Segmented Today / Yesterday control. */
function DayTabs({ value, onChange }: { value: Day; onChange: (day: Day) => void }) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as Day)} className="gap-0">
      <TabsList className="h-8 gap-1 rounded-full p-1">
        {(["today", "yesterday"] as const).map((day) => (
          <TabsTrigger
            key={day}
            value={day}
            className="h-6 min-h-0 rounded-full border border-transparent px-2.5 py-1 data-[active]:bg-white data-[active]:shadow-sm dark:data-[active]:bg-input/30"
          >
            {day === "today" ? "Today" : "Yesterday"}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export function CardHeader({
  title,
  day,
  onDayChange,
  className,
}: {
  title: string
  day: Day
  onDayChange: (day: Day) => void
  className?: string
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className={CARD_TITLE}>{title}</h2>
      <DayTabs value={day} onChange={onDayChange} />
    </div>
  )
}

/** Card illustration: an 86px window that crops the 3D render. */
export function Illustration({ src, imageClassName }: { src: string; imageClassName: string }) {
  return (
    <div className="pointer-events-none absolute top-1/2 right-[51px] hidden size-[86px] -translate-y-1/2 overflow-hidden sm:block">
      <Image src={src} alt="" width={240} height={232} className={cn("absolute max-w-none object-cover", imageClassName)} />
    </div>
  )
}

type TransactionRoute = "pinelabs" | "partner"

const TRANSACTION_ROUTES: { route: TransactionRoute; label: string }[] = [
  { route: "pinelabs", label: "Pine Labs" },
  { route: "partner", label: "partner bank" },
]

// The total splits by where each transaction settles. The route is known per
// transaction; these are gross amounts, before MDR and GST.
const TRANSACTIONS: Record<
  Day,
  {
    total: number
    count: number
    split: Record<TransactionRoute, number>
    rows: { icon: string; mode: string; amount: string; time: string; route: TransactionRoute; failed?: boolean }[]
  }
> = {
  today: {
    total: 184567.72,
    count: 324,
    split: { pinelabs: 141387.22, partner: 43180.5 },
    rows: [
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹31,450", time: "17 Dec 2026 • 3:32 PM", route: "pinelabs" },
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹12,840", time: "17 Dec 2026 • 3:28 PM", route: "partner", failed: true },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹4,250", time: "17 Dec 2026 • 3:14 PM", route: "pinelabs" },
    ],
  },
  yesterday: {
    total: 162310.4,
    count: 298,
    split: { pinelabs: 124850.65, partner: 37459.75 },
    rows: [
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹12,840", time: "16 Dec 2026 • 8:14 PM", route: "partner" },
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹27,999", time: "16 Dec 2026 • 6:02 PM", route: "pinelabs" },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹4,250", time: "16 Dec 2026 • 5:47 PM", route: "pinelabs" },
    ],
  },
}

export function TransactionsCard() {
  const [day, setDay] = React.useState<Day>("today")
  const [open, setOpen] = React.useState(false)
  const data = TRANSACTIONS[day]
  const failed = data.rows.filter((row) => row.failed).length
  return (
    <section className={CARD}>
      <CardHeader title="Transactions" day={day} onDayChange={setDay} className="px-6 pt-5 pb-2" />
      <div className="relative flex flex-col gap-4 px-6 py-10">
        <Amount value={data.total} />
        <div className="px-3">
          <CountChip count={data.count} label="Transactions" />
        </div>
        <Illustration src="/home/cash-stack.png" imageClassName="top-1/2 left-1/2 h-[109px] w-[113px] -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className={DIVIDER} />
      <div className="flex flex-col gap-3 px-6 py-4">
        {TRANSACTION_ROUTES.map(({ route, label }) => (
          <div key={route} className="flex items-center justify-between gap-3 text-sm leading-5">
            <span className="min-w-0 text-muted-foreground">Settles via {label}</span>
            <span className="shrink-0 font-medium text-card-foreground tabular-nums">
              ₹{data.split[route].toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        ))}
      </div>
      <div className={DIVIDER} />
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center justify-between gap-3 px-6 py-3.5 text-left transition-colors hover:bg-muted/40"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm leading-5 font-medium text-card-foreground">Recent transactions</span>
          {/* The open rows carry their own status, so the counts only show while folded. */}
          {open ? null : (
            <span className="flex items-center gap-2 text-xs leading-4 whitespace-nowrap text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span className="size-[5px] rounded-full bg-[#22c55e]" />
                {data.rows.length - failed} Success
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-[5px] rounded-full bg-red-600" />
                {failed} Failed
              </span>
            </span>
          )}
        </span>
        <CaretDown className={cn("size-4 shrink-0 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <div className={DIVIDER} />
          <ul className="flex flex-col gap-5 py-6 pr-5 pl-6">
            {data.rows.map((row) => (
              <li key={row.time} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Image
                    src={row.icon}
                    alt={row.mode}
                    width={20}
                    height={20}
                    className={cn("size-5 shrink-0 dark:invert", row.icon.includes("wifi") && "rotate-90")}
                  />
                  <span className="w-[70px] text-sm leading-none font-medium text-card-foreground tabular-nums">{row.amount}</span>
                  <span className="inline-flex h-5 items-center gap-1 rounded-[32px] border border-muted pr-[9px] pl-[7px]">
                    <span className={cn("size-[5px] rounded-full", row.failed ? "bg-red-600" : "bg-[#22c55e]")} />
                    <span className="text-[10px] leading-none font-medium text-card-foreground uppercase">{row.failed ? "Failed" : "Success"}</span>
                  </span>
                </div>
                <span className="flex shrink-0 flex-col items-end gap-1 text-sm leading-none text-muted-foreground">
                  <span>
                    <span className="hidden sm:inline">{row.time}</span>
                    <span className="sm:hidden">{row.time.split(" • ")[1]}</span>
                  </span>
                  {row.failed ? null : (
                    <span className="text-xs leading-none">via {TRANSACTION_ROUTES.find(({ route }) => route === row.route)?.label}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={DIVIDER} />
      <div className="flex items-center justify-between py-3 pr-4 pl-6">
        <p className="text-base leading-6 font-medium text-card-foreground">Transaction history</p>
        <Button variant="ghost" className="h-9 px-3">
          View all
        </Button>
      </div>
    </section>
  )
}

// Settlements are T+1: today's pay out yesterday's transactions (₹1,62,310.40
// across 298), and yesterday's paid out 15 Dec's.
const SETTLEMENTS: Record<Day, { total: number; transactions: number; settlements: number; last: [string, string] }> = {
  today: { total: 162310.4, transactions: 298, settlements: 10, last: ["17 Dec", "3:00 PM"] },
  yesterday: { total: 149872.3, transactions: 276, settlements: 9, last: ["16 Dec", "3:00 PM"] },
}

export function SettlementsCard() {
  const [day, setDay] = React.useState<Day>("today")
  const data = SETTLEMENTS[day]
  return (
    <section className={CARD}>
      <CardHeader title="Settlements" day={day} onDayChange={setDay} className="px-6 pt-5 pb-2" />
      <div className="relative flex flex-col gap-4 px-6 py-10">
        <Amount value={data.total} />
        <div className="flex items-start gap-3 px-3">
          <CountChip count={data.transactions} label="Transactions" />
          <PlainCount count={data.settlements} label="Settlements" />
        </div>
        <Illustration src="/home/coins.png" imageClassName="top-[calc(50%+2.77px)] left-1/2 h-[91px] w-[94px] -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className={DIVIDER} />
      <div className="flex items-center justify-between gap-3 pt-4 pr-4 pb-6 pl-6">
        {/* A short label keeps the time and View all on one row on phones. */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 rounded-md bg-[rgba(37,99,235,0.05)] px-2.5 py-3 sm:min-w-[303px] sm:flex-nowrap sm:justify-between sm:gap-6 sm:p-3">
          <span className="flex items-center gap-1 text-sm leading-none whitespace-nowrap text-accent-foreground">
            <Image src="/home/icons/clock.svg" alt="" width={19} height={19} className="size-[19px] shrink-0" />
            Last settled
          </span>
          <span className="flex gap-1 text-sm leading-none font-semibold whitespace-nowrap text-[#2563eb]">
            <span>{data.last[0]}</span>
            <span>{data.last[1]}</span>
          </span>
        </div>
        <Button variant="ghost" className="h-9 shrink-0 px-2 sm:px-3">
          View all
        </Button>
      </div>
    </section>
  )
}

const REFUNDS: Record<Day, { total: number; count: number }> = {
  today: { total: 3567, count: 324 },
  yesterday: { total: 2890, count: 211 },
}

export function RefundsCard() {
  const [day, setDay] = React.useState<Day>("today")
  const data = REFUNDS[day]
  return (
    <section className={CARD}>
      <CardHeader title="Refunds" day={day} onDayChange={setDay} className="pt-5 pr-5 pb-2 pl-6" />
      <div className="flex flex-col gap-4 px-6 pt-6 pb-8">
        <Amount value={data.total} size="md" />
        <div className="px-3">
          <CountChip count={data.count} label="Transactions" />
        </div>
      </div>
      <div className={DIVIDER} />
      <a href="#" className="flex items-center justify-between py-3 pr-3 pl-6 transition-colors hover:bg-muted/40">
        <span className="text-base leading-6 font-medium text-card-foreground">View all refunds</span>
        <span className="grid size-9 place-items-center">
          <Image src="/home/icons/caret-right.svg" alt="" width={16} height={16} className="size-4 dark:invert" />
        </span>
      </a>
    </section>
  )
}
