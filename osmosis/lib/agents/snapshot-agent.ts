// The Daily business snapshot as an agent with its own page: each scheduled
// run lands in its conversation as a message with the day's summary card.
// Illustrative prototype data for GD Electronics.

import { AI_ASSISTANT_TASK_VISUALS } from "@/lib/agents/catalog"
import type { AuditEntry } from "@/lib/agents/agent-operations"
import type { AgentOutput } from "@/lib/outputs/types"

export const SNAPSHOT_AGENT_ID = "daily_business_snapshot"

export const SNAPSHOT_AGENT = {
  id: SNAPSHOT_AGENT_ID,
  name: "Snapshot",
  title: "Your business, every morning",
  intro: "A summary of yesterday’s sales across stores and payment methods, every day at 9 am.",
  imageSrc: AI_ASSISTANT_TASK_VISUALS.daily_business_snapshot.imageSrc,
  imageTintClassName: AI_ASSISTANT_TASK_VISUALS.daily_business_snapshot.imageTintClassName,
}

export type SnapshotFrequency = "Daily" | "Weekdays" | "Weekly"
export type SnapshotChannel = "Push notification" | "WhatsApp" | "Email"

export type SnapshotSchedule = {
  frequency: SnapshotFrequency
  time: string
  channel: SnapshotChannel
}

export const DEFAULT_SNAPSHOT_SCHEDULE: SnapshotSchedule = {
  frequency: "Daily",
  time: "09:00",
  channel: "Push notification",
}

export function formatTime(time: string) {
  const [hour, minute] = time.split(":").map(Number)
  const suffix = hour < 12 ? "am" : "pm"
  const hour12 = hour % 12 || 12
  return minute ? `${hour12}:${String(minute).padStart(2, "0")} ${suffix}` : `${hour12} ${suffix}`
}

export function scheduleSummary(schedule: SnapshotSchedule) {
  const when = schedule.frequency === "Weekly" ? "Mondays" : schedule.frequency === "Weekdays" ? "Weekdays" : "Every day"
  return `${when} at ${formatTime(schedule.time)} · ${schedule.channel}`
}

type StoreRow = { store: string; sales: string; txns: string; change: number }

type DayInput = {
  id: string
  label: string
  dayLong: string
  sales: string
  salesDelta: number
  txns: string
  txnsDelta: number
  ticket: string
  ticketDelta: number
  hourly: { hour: string; card: number; upi: number }[]
  stores: StoreRow[]
}

function pct(value: number) {
  return `${Math.abs(value)}% vs usual`
}

function dayOutput(day: DayInput): AgentOutput {
  return {
    id: day.id,
    title: `${day.dayLong} · GD Electronics`,
    subtitle: "3 stores and app orders, compared with a usual day",
    blocks: [
      {
        type: "metric",
        items: [
          { label: "Sales", value: day.sales, delta: { value: pct(day.salesDelta), trend: day.salesDelta >= 0 ? "up" : "down" } },
          { label: "Transactions", value: day.txns, delta: { value: pct(day.txnsDelta), trend: day.txnsDelta >= 0 ? "up" : "down" } },
          { label: "Avg ticket", value: day.ticket, delta: { value: pct(day.ticketDelta), trend: day.ticketDelta >= 0 ? "up" : "down" } },
        ],
      },
      {
        type: "chart",
        kind: "bar",
        title: "Sales by hour",
        xKey: "hour",
        format: "currency",
        stacked: true,
        series: [
          { key: "card", label: "Card" },
          { key: "upi", label: "UPI" },
        ],
        data: day.hourly,
      },
      {
        type: "table",
        title: "By store",
        columns: [
          { key: "store", label: "Store", strong: true },
          { key: "sales", label: "Sales", numeric: true, align: "end" },
          { key: "txns", label: "Transactions", numeric: true, align: "end" },
          { key: "change", label: "vs usual", align: "end" },
        ],
        rows: day.stores.map((row) => ({
          store: row.store,
          sales: row.sales,
          txns: row.txns,
          change: { text: `${row.change >= 0 ? "▲" : "▼"} ${Math.abs(row.change)}%`, tone: row.change >= 0 ? "success" : "danger" },
        })),
      },
    ],
  }
}

function hourly(scale: number) {
  const base = [
    ["10 am", 9, 6],
    ["12 pm", 21, 15],
    ["2 pm", 18, 13],
    ["4 pm", 16, 12],
    ["6 pm", 27, 21],
    ["8 pm", 31, 24],
  ] as const
  return base.map(([hour, card, upi]) => ({ hour, card: Math.round(card * 1000 * scale), upi: Math.round(upi * 1000 * scale) }))
}

export type SnapshotRun = {
  id: string
  /** Divider above the run, as the session heading. */
  heading: string
  text: string
  alert?: string
  /** A run that didn't go to plan: a short line shown before its output. */
  issue?: { label: string; text: string }
  output: AgentOutput
}

export const SNAPSHOT_RUNS: SnapshotRun[] = [
  {
    id: "run-16",
    heading: "Fri 16 Oct · 9 am snapshot",
    text: "Thursday was a steady day: **₹2.27L** in sales, in line with a usual Thursday. Every store was within its normal range.",
    output: dayOutput({
      id: "snapshot-15",
      label: "Thu",
      dayLong: "Thursday, 15 Oct",
      sales: "₹2.27L",
      salesDelta: 1,
      txns: "301",
      txnsDelta: 2,
      ticket: "₹754",
      ticketDelta: 1,
      hourly: hourly(0.94),
      stores: [
        { store: "Koramangala", sales: "₹86K", txns: "112", change: 3 },
        { store: "Bandra", sales: "₹71K", txns: "94", change: 1 },
        { store: "Indiranagar", sales: "₹48K", txns: "63", change: -2 },
        { store: "App orders", sales: "₹22K", txns: "32", change: 4 },
      ],
    }),
  },
  {
    id: "run-17",
    heading: "Sat 17 Oct · 9 am snapshot",
    text: "Friday picked up for the weekend: **₹2.88L**, up 9% on a usual Friday, led by Koramangala in the evening.",
    output: dayOutput({
      id: "snapshot-16",
      label: "Fri",
      dayLong: "Friday, 16 Oct",
      sales: "₹2.88L",
      salesDelta: 9,
      txns: "366",
      txnsDelta: 7,
      ticket: "₹787",
      ticketDelta: 2,
      hourly: hourly(1.18),
      stores: [
        { store: "Koramangala", sales: "₹1.12L", txns: "141", change: 14 },
        { store: "Bandra", sales: "₹88K", txns: "112", change: 8 },
        { store: "Indiranagar", sales: "₹58K", txns: "74", change: 3 },
        { store: "App orders", sales: "₹30K", txns: "39", change: 6 },
      ],
    }),
  },
  {
    id: "run-18",
    heading: "Sun 18 Oct · 9 am snapshot",
    issue: {
      label: "Delayed",
      text: "Snapshot didn’t run at 9 am: Bandra’s settlement data came in late. Retried at 9:40 and sent.",
    },
    text: "Saturday was the best day of the week: **₹3.19L**, 11% above a usual Saturday, with every store ahead.",
    output: dayOutput({
      id: "snapshot-17",
      label: "Sat",
      dayLong: "Saturday, 17 Oct",
      sales: "₹3.19L",
      salesDelta: 11,
      txns: "398",
      txnsDelta: 8,
      ticket: "₹801",
      ticketDelta: 3,
      hourly: hourly(1.31),
      stores: [
        { store: "Koramangala", sales: "₹1.21L", txns: "149", change: 12 },
        { store: "Bandra", sales: "₹97K", txns: "121", change: 10 },
        { store: "Indiranagar", sales: "₹67K", txns: "84", change: 9 },
        { store: "App orders", sales: "₹34K", txns: "44", change: 14 },
      ],
    }),
  },
  {
    id: "run-19",
    heading: "Today · 9 am snapshot",
    text: "Sunday came in at **₹2.41L**, 6% below a usual Sunday. Most of the gap is **Indiranagar, down 18%**, with card payments dropping after 4 pm.",
    alert: "Needs a look",
    output: dayOutput({
      id: "snapshot-18",
      label: "Sun",
      dayLong: "Sunday, 18 Oct",
      sales: "₹2.41L",
      salesDelta: -6,
      txns: "312",
      txnsDelta: -4,
      ticket: "₹772",
      ticketDelta: -2,
      hourly: hourly(1),
      stores: [
        { store: "Koramangala", sales: "₹94K", txns: "121", change: 4 },
        { store: "Bandra", sales: "₹77K", txns: "98", change: 2 },
        { store: "Indiranagar", sales: "₹42K", txns: "55", change: -18 },
        { store: "App orders", sales: "₹28K", txns: "38", change: 1 },
      ],
    }),
  },
]

export type SnapshotRunLog = {
  id: string
  when: string
  status: "Sent" | "Failed" | "Sent after retry"
  duration: string
  delivery: string
  note?: string
  /** The run's message in the conversation, when it's there. */
  messageId?: string
}

// The run log: every attempt, including the ones that failed.
export const SNAPSHOT_RUN_LOG: SnapshotRunLog[] = [
  { id: "#8812", when: "Today, 9:00", status: "Sent", duration: "38 s", delivery: "Push notification", messageId: "run-19" },
  {
    id: "#8809",
    when: "Sun 18 Oct, 9:40",
    status: "Sent after retry",
    duration: "41 s",
    delivery: "Push notification",
    note: "Retried once Bandra’s data arrived",
    messageId: "run-18",
  },
  { id: "#8808", when: "Sun 18 Oct, 9:00", status: "Failed", duration: "12 s", delivery: "Not sent", note: "Bandra’s settlement data was late" },
  { id: "#8805", when: "Sat 17 Oct, 9:00", status: "Sent", duration: "36 s", delivery: "Push notification", messageId: "run-17" },
  { id: "#8801", when: "Fri 16 Oct, 9:00", status: "Sent", duration: "35 s", delivery: "Push notification", messageId: "run-16" },
  { id: "#8797", when: "Thu 15 Oct, 9:00", status: "Sent", duration: "37 s", delivery: "Push notification" },
  { id: "#8793", when: "Wed 14 Oct, 9:00", status: "Sent", duration: "34 s", delivery: "Push notification" },
  { id: "#8790", when: "Tue 13 Oct, 9:00", status: "Sent", duration: "36 s", delivery: "Push notification" },
  { id: "#8786", when: "Mon 12 Oct, 9:00", status: "Sent", duration: "39 s", delivery: "Push notification" },
]

export const SNAPSHOT_AUDIT: AuditEntry[] = [
  { id: "snap-au-1", agentId: SNAPSHOT_AGENT_ID, whatHappened: "Snapshot flagged Indiranagar sales 18% below normal", actor: "Agent", when: "Today, 9:00", day: "Today", outlet: "Indiranagar", result: "Needs attention" },
  { id: "snap-au-2", agentId: SNAPSHOT_AGENT_ID, whatHappened: "Snapshot retried and sent after Bandra’s data came in late", actor: "Agent", when: "Sun 18 Oct, 9:40", day: "Earlier", outlet: "Bandra", result: "Completed" },
  { id: "snap-au-3", agentId: SNAPSHOT_AGENT_ID, whatHappened: "Snapshot couldn’t run: Bandra’s settlement data was late", actor: "Agent", when: "Sun 18 Oct, 9:00", day: "Earlier", outlet: "Bandra", result: "Needs attention" },
  { id: "snap-au-4", agentId: SNAPSHOT_AGENT_ID, whatHappened: "You added App orders to the snapshot", actor: "Admin", when: "8 Oct, 17:20", day: "Earlier", result: "Completed" },
  { id: "snap-au-5", agentId: SNAPSHOT_AGENT_ID, whatHappened: "You set up the snapshot for every day at 9 am", actor: "Admin", when: "2 Oct, 11:05", day: "Earlier", result: "Completed" },
]

/** The run an action on My agents points at. */
export const SNAPSHOT_ACTION_RUNS: Record<string, string> = {
  "ap-snap-indiranagar": "run-19",
}

/** Card payments at Indiranagar by hour, against a usual Sunday. */
export const INDIRANAGAR_DIP: AgentOutput = {
  id: "indiranagar-dip",
  title: "Indiranagar · Sunday card payments",
  subtitle: "Against the last four Sundays",
  blocks: [
    {
      type: "chart",
      kind: "line",
      xKey: "hour",
      format: "currency",
      series: [
        { key: "usual", label: "Usual Sunday" },
        { key: "yesterday", label: "Sunday, 18 Oct" },
      ],
      data: [
        { hour: "10 am", usual: 3100, yesterday: 3300 },
        { hour: "12 pm", usual: 6800, yesterday: 7100 },
        { hour: "2 pm", usual: 6100, yesterday: 5900 },
        { hour: "4 pm", usual: 5600, yesterday: 2400 },
        { hour: "6 pm", usual: 8900, yesterday: 3900 },
        { hour: "8 pm", usual: 9700, yesterday: 4600 },
      ],
    },
  ],
}

export const WEEK_COMPARISON: AgentOutput = {
  id: "week-comparison",
  title: "This week vs last week",
  subtitle: "Mon 12 – Sun 18 Oct against Mon 5 – Sun 11 Oct",
  blocks: [
    {
      type: "metric",
      items: [
        { label: "Sales", value: "₹17.6L", delta: { value: "5% vs last week", trend: "up" } },
        { label: "Transactions", value: "2,284", delta: { value: "3%", trend: "up" } },
        { label: "Avg ticket", value: "₹771", delta: { value: "2%", trend: "up" } },
      ],
    },
    {
      type: "chart",
      kind: "bar",
      title: "Daily sales",
      xKey: "day",
      format: "currency",
      series: [
        { key: "last", label: "Last week" },
        { key: "this", label: "This week" },
      ],
      data: [
        { day: "Mon", last: 221000, this: 232000 },
        { day: "Tue", last: 208000, this: 219000 },
        { day: "Wed", last: 236000, this: 244000 },
        { day: "Thu", last: 224000, this: 227000 },
        { day: "Fri", last: 262000, this: 288000 },
        { day: "Sat", last: 301000, this: 319000 },
        { day: "Sun", last: 255000, this: 241000 },
      ],
    },
  ],
}
