"use client"

import * as React from "react"
import Image from "next/image"

import { Amount, CARD, CardHeader, CountChip, DIVIDER, Illustration, TransactionsCard, type Day } from "@/components/home/home-overview-cards"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CaretDown } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Temporary: five ways to show how the consolidated transaction total splits
// between Pine Labs and the partner bank. See app/transaction-split/page.tsx.

type Route = "pinelabs" | "partner"

type Row = { icon: string; mode: string; amount: string; time: string; route: Route; failed?: boolean }

const ROUTE_LABEL: Record<Route, string> = { pinelabs: "Pine Labs", partner: "partner bank" }
const ROUTES = ["pinelabs", "partner"] as const

const DATA: Record<Day, { split: Record<Route, { total: number; count: number }>; rows: Row[] }> = {
  today: {
    split: {
      pinelabs: { total: 141387.22, count: 248 },
      partner: { total: 43180.5, count: 76 },
    },
    rows: [
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹31,450", time: "17 Dec 2026 • 3:32 PM", route: "pinelabs" },
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹12,840", time: "17 Dec 2026 • 3:28 PM", route: "partner", failed: true },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹4,250", time: "17 Dec 2026 • 3:14 PM", route: "pinelabs" },
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹27,999", time: "17 Dec 2026 • 2:51 PM", route: "partner" },
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹1,180", time: "17 Dec 2026 • 2:36 PM", route: "pinelabs" },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹8,600", time: "17 Dec 2026 • 2:12 PM", route: "partner" },
    ],
  },
  yesterday: {
    split: {
      pinelabs: { total: 124850.65, count: 230 },
      partner: { total: 37459.75, count: 68 },
    },
    rows: [
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹12,840", time: "16 Dec 2026 • 8:14 PM", route: "partner" },
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹27,999", time: "16 Dec 2026 • 6:02 PM", route: "pinelabs" },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹4,250", time: "16 Dec 2026 • 5:47 PM", route: "pinelabs" },
      { icon: "/home/icons/card.svg", mode: "Card", amount: "₹6,320", time: "16 Dec 2026 • 5:10 PM", route: "partner" },
      { icon: "/home/icons/scan-barcode.svg", mode: "UPI", amount: "₹2,145", time: "16 Dec 2026 • 4:38 PM", route: "pinelabs" },
      { icon: "/home/icons/wifi-square.svg", mode: "Tap to pay", amount: "₹9,410", time: "16 Dec 2026 • 3:55 PM", route: "partner" },
    ],
  },
}

const ROUTE_SWATCH: Record<Route, string> = {
  pinelabs: "bg-[#6cc400]",
  partner: "bg-[#c8c8c4] dark:bg-muted-foreground/50",
}

function totals(day: Day) {
  const { pinelabs, partner } = DATA[day].split
  return { total: pinelabs.total + partner.total, count: pinelabs.count + partner.count }
}

function money(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function Hero({ total, count }: { total: number; count: number }) {
  return (
    <div className="relative flex flex-col gap-4 px-6 py-10">
      <Amount value={total} />
      <div className="px-3">
        <CountChip count={count} label="Transactions" />
      </div>
      <Illustration src="/home/cash-stack.png" imageClassName="top-1/2 left-1/2 h-[109px] w-[113px] -translate-x-1/2 -translate-y-1/2" />
    </div>
  )
}

function RecentRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col gap-5 py-6 pr-5 pl-6">
      {rows.slice(0, 3).map((row) => (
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
          </span>
        </li>
      ))}
    </ul>
  )
}

function HistoryFooter() {
  return (
    <div className="flex items-center justify-between py-3 pr-4 pl-6">
      <p className="text-base leading-6 font-medium text-card-foreground">Transaction history</p>
      <Button variant="ghost" className="h-9 px-3">
        View all
      </Button>
    </div>
  )
}

/** The proportion bar and a labelled row per route. Bar segments ease when the day changes. */
function SplitBar({ day }: { day: Day }) {
  const { split } = DATA[day]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-2 gap-0.5" aria-hidden="true">
        {ROUTES.map((route) => (
          <span
            key={route}
            className={cn("min-w-1 rounded-[2px] transition-[flex-grow] duration-500 ease-out", ROUTE_SWATCH[route])}
            style={{ flexGrow: split[route].total, flexBasis: 0 }}
          />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {ROUTES.map((route) => (
          <div key={route} className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <span className={cn("mt-1 size-2.5 shrink-0 rounded-[3px]", ROUTE_SWATCH[route])} />
              <div className="min-w-0">
                <p className="text-sm leading-[18px] text-card-foreground">Via {ROUTE_LABEL[route]}</p>
                <p className="text-xs leading-4 text-muted-foreground tabular-nums">{split[route].count} transactions</p>
              </div>
            </div>
            <span className="shrink-0 text-sm leading-[18px] font-medium text-card-foreground tabular-nums">{money(split[route].total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** The split as two plain rows. */
function SplitRows({ day }: { day: Day }) {
  return (
    <div className="flex flex-col gap-3 px-6 py-4">
      {ROUTES.map((route) => (
        <div key={route} className="flex items-center justify-between gap-3 text-sm leading-5">
          <span className="min-w-0 text-muted-foreground">Settles via {ROUTE_LABEL[route]}</span>
          <span className="shrink-0 font-medium text-card-foreground tabular-nums">{money(DATA[day].split[route].total)}</span>
        </div>
      ))}
    </div>
  )
}

function OptionA() {
  const [day, setDay] = React.useState<Day>("today")
  const { total, count } = totals(day)
  return (
    <section className={CARD}>
      <CardHeader title="Transactions" day={day} onDayChange={setDay} className="px-6 pt-5 pb-2" />
      <Hero total={total} count={count} />
      <div className="px-6 pb-6">
        <SplitBar day={day} />
      </div>
      <div className={DIVIDER} />
      <RecentRows rows={DATA[day].rows} />
      <div className={DIVIDER} />
      <HistoryFooter />
    </section>
  )
}

function OptionB() {
  const [day, setDay] = React.useState<Day>("today")
  const { total, count } = totals(day)
  return (
    <section className={CARD}>
      <CardHeader title="Transactions" day={day} onDayChange={setDay} className="px-6 pt-5 pb-2" />
      <Hero total={total} count={count} />
      <div className={DIVIDER} />
      <SplitRows day={day} />
      <div className={DIVIDER} />
      <RecentRows rows={DATA[day].rows} />
      <div className={DIVIDER} />
      <HistoryFooter />
    </section>
  )
}

/** Tabs in the Settlements card's style; they filter the total and the rows together. */
function OptionC() {
  const [day, setDay] = React.useState<Day>("today")
  const [filter, setFilter] = React.useState<"all" | Route>("all")
  const shown = filter === "all" ? totals(day) : DATA[day].split[filter]
  const rows = filter === "all" ? DATA[day].rows : DATA[day].rows.filter((row) => row.route === filter)
  return (
    <section className={CARD}>
      <CardHeader title="Transactions" day={day} onDayChange={setDay} className="px-6 pt-5 pb-3" />
      <Tabs value={filter} onValueChange={(next) => setFilter(next as "all" | Route)} className="gap-0 pt-2">
        <TabsList variant="line" className="grid w-full grid-cols-3 gap-1 border-b border-muted">
          <TabsTrigger value="all" variant="line" className="min-h-0 p-1.5">
            All
          </TabsTrigger>
          <TabsTrigger value="pinelabs" variant="line" className="min-h-0 p-1.5">
            Pine Labs
          </TabsTrigger>
          <TabsTrigger value="partner" variant="line" className="min-h-0 p-1.5">
            Partner bank
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <Hero total={shown.total} count={shown.count} />
      <div className={DIVIDER} />
      <RecentRows rows={rows} />
      <div className={DIVIDER} />
      <HistoryFooter />
    </section>
  )
}

function OptionE() {
  const [day, setDay] = React.useState<Day>("today")
  const [open, setOpen] = React.useState(false)
  const { total, count } = totals(day)
  return (
    <section className={CARD}>
      <CardHeader title="Transactions" day={day} onDayChange={setDay} className="px-6 pt-5 pb-2" />
      <Hero total={total} count={count} />
      <div className={DIVIDER} />
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center justify-between gap-3 px-6 py-3.5 text-left text-sm leading-5 font-medium text-card-foreground transition-colors hover:bg-muted/40"
      >
        See how this settles
        <CaretDown className={cn("size-4 shrink-0 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <div className="px-6 pt-1 pb-5">
            <SplitBar day={day} />
          </div>
        </div>
      </div>
      <div className={DIVIDER} />
      <RecentRows rows={DATA[day].rows} />
      <div className={DIVIDER} />
      <HistoryFooter />
    </section>
  )
}

const OPTIONS = [
  { name: "A · Split bar with amounts", Card: OptionA },
  { name: "B · Plain breakdown rows", Card: OptionB },
  { name: "C · Filter tabs", Card: OptionC },
  { name: "D · Split with recent transactions collapsed", Card: TransactionsCard },
  { name: "E · Collapsed until asked", Card: OptionE },
]

export function TransactionSplitOptions() {
  return (
    <main className="min-h-dvh bg-[#fafafa] dark:bg-background">
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-8 p-4 pb-28 sm:p-5 sm:pb-28">
        {OPTIONS.map(({ name, Card }) => (
          <div key={name} className="flex flex-col gap-3">
            <h2 className="px-1 text-sm leading-5 font-medium text-muted-foreground">{name}</h2>
            <Card />
          </div>
        ))}
      </div>
    </main>
  )
}
