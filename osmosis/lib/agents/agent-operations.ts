// Operating data for set-up agents: approvals waiting on the merchant, run
// and audit logs, and analytics. Built around the Chargeback Agent first;
// other agents get their rows here as they are designed. Illustrative
// prototype data, not live records.

import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"

export const SPIKE_ALERT_ID = "payment_failure_spike_alert"
export const SNAPSHOT_ID = "daily_business_snapshot"
export const LOCAL_ADS_ID = "local-ads"
export const CAMPAIGN_ANALYZER_ID = "campaign-analyzer"

export const OUTLETS = ["Koramangala", "Bandra", "Indiranagar", "App orders"] as const
export type Outlet = (typeof OUTLETS)[number]

// My agents ------------------------------------------------------------------

export type MyAgent = {
  id: string
  status: "Live" | "Inactive"
  successRate: string
  /** Where the card opens: the agent's chat once it has one. */
  href: string
}

export const MY_AGENTS: MyAgent[] = [
  { id: CHARGEBACK_AGENT_ID, status: "Live", successRate: "98.8%", href: `/pine-ai/agents/${CHARGEBACK_AGENT_ID}/chat` },
  { id: LOCAL_ADS_ID, status: "Live", successRate: "100%", href: "/pine-ai/agents/local-ads/chat" },
  { id: CAMPAIGN_ANALYZER_ID, status: "Live", successRate: "100%", href: `/pine-ai/agents/${CAMPAIGN_ANALYZER_ID}/chat` },
  { id: SNAPSHOT_ID, status: "Live", successRate: "100%", href: `/pine-ai/agents/${SNAPSHOT_ID}/chat` },
  { id: SPIKE_ALERT_ID, status: "Inactive", successRate: "96.2%", href: `/pine-ai/agents/${SPIKE_ALERT_ID}/chat` },
]

// Approvals ------------------------------------------------------------------

export type Approval = {
  id: string
  agentId: string
  /** Bold first line: what it is and how much, e.g. "CB-24116 · ₹4,299". */
  title: string
  /** Muted second line: why and where. */
  detail: string
  amount?: string
  outlet?: string
  /** Days until the deadline; 0 means act now. Rows are sorted by this. */
  dueInDays: number
  dueDate?: string
  /** The recommended step as a short verb phrase. */
  step: string
  /** The full recommendation, shown in the side panel. */
  stepDetail: string
  /** The row's one primary button, e.g. "Approve and submit". */
  actionLabel: string
  approvedMessage: string
  /** Where Edit takes the merchant to change the agent's proposal. */
  editHref?: string
  /** For actions without a deadline: when it was raised, e.g. "Today, 9 am". */
  when?: string
  evidence?: { label: string; source: string }[]
}

export const APPROVALS: Approval[] = [
  {
    id: "ap-cb-24119",
    agentId: CHARGEBACK_AGENT_ID,
    title: "CB-24119 · ₹1,299",
    detail: "Not as described · Bandra",
    amount: "₹1,299",
    outlet: "Bandra",
    dueInDays: 1,
    dueDate: "15 Oct",
    step: "Add refund policy",
    stepDetail:
      "Attach the return and refund policy from your website, then submit the rebuttal. Without it this reason is usually lost.",
    actionLabel: "Use website policy",
    approvedMessage: "Refund policy added; CB-24119 rebuttal submitted",
    editHref: `/pine-ai/agents/${CHARGEBACK_AGENT_ID}/chat?start=cases`,
    evidence: [
      { label: "Payment record", source: "Pine Labs Payments" },
      { label: "Tax invoice", source: "Zoho Books" },
    ],
  },
  {
    id: "ap-cb-24118",
    agentId: CHARGEBACK_AGENT_ID,
    title: "CB-24118 · ₹2,199",
    detail: "Transaction not recognised · Bandra",
    amount: "₹2,199",
    outlet: "Bandra",
    dueInDays: 4,
    dueDate: "18 Oct",
    step: "Submit rebuttal",
    stepDetail: "Submit the rebuttal with the signed chargeslip and the terminal record from the Bandra store.",
    actionLabel: "Approve and submit",
    approvedMessage: "Rebuttal for CB-24118 submitted to HDFC Bank",
    editHref: `/pine-ai/agents/${CHARGEBACK_AGENT_ID}/chat?start=cases`,
    evidence: [
      { label: "Signed chargeslip", source: "Pine Labs Payments" },
      { label: "Terminal and store details", source: "Pine Labs Payments" },
    ],
  },
  {
    id: "ap-cb-24116",
    agentId: CHARGEBACK_AGENT_ID,
    title: "CB-24116 · ₹4,299",
    detail: "Transaction not recognised · Koramangala",
    amount: "₹4,299",
    outlet: "Koramangala",
    dueInDays: 5,
    dueDate: "19 Oct",
    step: "Submit rebuttal",
    stepDetail: "Submit the rebuttal with the chip-and-PIN chargeslip, tax invoice INV-2024-8790 and the customer’s warranty chat.",
    actionLabel: "Approve and submit",
    approvedMessage: "Rebuttal for CB-24116 submitted to HDFC Bank",
    editHref: `/pine-ai/agents/${CHARGEBACK_AGENT_ID}/chat?start=review`,
    evidence: [
      { label: "Chargeslip: chip read, PIN verified", source: "Pine Labs Payments" },
      { label: "Tax invoice INV-2024-8790", source: "Zoho Books" },
      { label: "Customer chat on 4 Oct", source: "Intercom" },
    ],
  },
  {
    id: "ap-snap-indiranagar",
    agentId: SNAPSHOT_ID,
    title: "Indiranagar sales 18% below normal",
    detail: "Sunday, 18 Oct · card payments fell after 4 pm",
    outlet: "Indiranagar",
    dueInDays: 3,
    when: "Today, 9 am",
    step: "Review the dip",
    stepDetail: "Card payments at Indiranagar fell after 4 pm. Check whether a terminal was down.",
    actionLabel: "Review",
    approvedMessage: "Marked as reviewed",
  },
  {
    id: "ap-ads-budget",
    agentId: LOCAL_ADS_ID,
    title: "Budget runs out on Thursday",
    detail: "Diwali Gift Hampers · ₹1,500 a day",
    dueInDays: 3,
    when: "Today, 8 am",
    step: "Raise the budget",
    stepDetail: "Visits are up 31% this week. Raise the daily budget to ₹2,000 to keep the campaign running through the weekend.",
    actionLabel: "Raise to ₹2,000",
    approvedMessage: "Daily budget raised to ₹2,000",
  },
  {
    id: "ap-spike-bandra",
    agentId: SPIKE_ALERT_ID,
    title: "UPI failures spiking",
    detail: "Success rate 98% → 91% in 2 hours · Bandra",
    outlet: "Bandra",
    dueInDays: 0,
    step: "Restart device",
    stepDetail: "Restart the Bandra terminal now. If failures continue for another 30 minutes, raise an FSL visit.",
    actionLabel: "Restart device",
    approvedMessage: "Restart sent to the Bandra terminal",
  },
  {
    id: "ap-spike-koramangala",
    agentId: SPIKE_ALERT_ID,
    title: "Card declines rising",
    detail: "Declines up 2.4× since 10 am · Koramangala",
    outlet: "Koramangala",
    dueInDays: 0,
    step: "Check card network",
    stepDetail: "Declines are clustered on one acquirer. Switch the terminal to the backup acquirer until it recovers.",
    actionLabel: "Switch acquirer",
    approvedMessage: "Koramangala terminal switched to the backup acquirer",
  },
]

/** Pending approvals, soonest deadline first. */
export function sortApprovals(approvals: Approval[]) {
  return [...approvals].sort((a, b) => a.dueInDays - b.dueInDays)
}

// Runs -----------------------------------------------------------------------

export type RunResult = "Success" | "Needs approval" | "Action needed"

export type RunChargeback = {
  id: string
  amount: string
  outlet: Outlet
  reason: string
  whatHappened: string
  status: "Submitted" | "Ready for approval" | "Needs attention" | "Won"
  actionNeeded?: { message: string; cta: string }
}

export type Run = {
  id: string
  summary: string
  when: string
  amount: string
  cost: string
  result: RunResult
  started: string
  finished: string
  timeTaken: string
  tokens: string
  sources: string[]
  steps: { title: string; detail: string }[]
  chargebacks: RunChargeback[]
  evidence: { type: string; source: string; found: number }[]
  actionNeeded?: { message: string; cta: string }
}

const SOURCES = ["Pine Labs Payments", "Zoho Books", "DHL Delivery", "Intercom"]

const DELIVERY_PROOF = {
  message: "CB-24117 needs proof of delivery before a response can be prepared. DHL needs reconnecting.",
  cta: "Add delivery proof",
}

const HANDWRITTEN_RUNS: Run[] = [
  {
    id: "#134555",
    summary: "Reviewed 2 chargebacks · 2 outlets",
    when: "Today, 12:30",
    amount: "₹6,498",
    cost: "₹12.76",
    result: "Needs approval",
    started: "19 Oct 2026, 12:30 pm",
    finished: "19 Oct 2026, 12:32 pm",
    timeTaken: "2 min 14 sec",
    tokens: "3,240 tokens",
    sources: SOURCES,
    steps: [
      { title: "Reviewed chargebacks", detail: "Found 2 new chargebacks at Koramangala and Bandra." },
      { title: "Gathered supporting evidence", detail: "Found chargeslips and payment records for both, an invoice and a customer chat for CB-24116." },
      { title: "Prepared dispute responses", detail: "Drafted 2 evidence-backed rebuttal letters." },
      { title: "Waiting for approval", detail: "Both responses need your approval before they are sent to the bank." },
    ],
    chargebacks: [
      { id: "CB-24116", amount: "₹4,299", outlet: "Koramangala", reason: "Transaction not recognised", whatHappened: "Rebuttal prepared with chargeslip, invoice and customer chat", status: "Ready for approval" },
      { id: "CB-24118", amount: "₹2,199", outlet: "Bandra", reason: "Transaction not recognised", whatHappened: "Rebuttal prepared with signed chargeslip and terminal record", status: "Ready for approval" },
    ],
    evidence: [
      { type: "Payment records", source: "Pine Labs Payments", found: 2 },
      { type: "Invoices", source: "Zoho Books", found: 1 },
      { type: "Delivery proofs", source: "DHL Delivery", found: 0 },
      { type: "Customer conversations", source: "Intercom", found: 1 },
    ],
  },
  {
    id: "#134554",
    summary: "Reviewed 1 chargeback · App orders",
    when: "Today, 11:45",
    amount: "₹3,499",
    cost: "₹6.38",
    result: "Action needed",
    started: "19 Oct 2026, 11:45 am",
    finished: "19 Oct 2026, 11:46 am",
    timeTaken: "1 min 02 sec",
    tokens: "1,580 tokens",
    sources: SOURCES,
    steps: [
      { title: "Reviewed chargebacks", detail: "Found 1 new chargeback on an app order: Product not received." },
      { title: "Gathered supporting evidence", detail: "Found the payment record, order details and tax invoice. Proof of delivery is missing." },
      { title: "Paused the response", detail: "A rebuttal for this reason needs proof of delivery to win." },
      { title: "Asked for your help", detail: "Reconnect DHL or upload the delivery proof to continue." },
    ],
    chargebacks: [
      { id: "CB-24117", amount: "₹3,499", outlet: "App orders", reason: "Product not received", whatHappened: "Evidence collected; waiting for proof of delivery", status: "Needs attention", actionNeeded: DELIVERY_PROOF },
    ],
    evidence: [
      { type: "Payment records", source: "Pine Labs Payments", found: 1 },
      { type: "Invoices", source: "Zoho Books", found: 1 },
      { type: "Delivery proofs", source: "DHL Delivery", found: 0 },
      { type: "Customer conversations", source: "Intercom", found: 0 },
    ],
    actionNeeded: DELIVERY_PROOF,
  },
  {
    id: "#134553",
    summary: "Reviewed 3 chargebacks · 2 outlets",
    when: "Today, 10:20",
    amount: "₹11,850",
    cost: "₹18.42",
    result: "Success",
    started: "19 Oct 2026, 10:20 am",
    finished: "19 Oct 2026, 10:23 am",
    timeTaken: "3 min 08 sec",
    tokens: "4,910 tokens",
    sources: SOURCES,
    steps: [
      { title: "Reviewed chargebacks", detail: "Found 3 new chargebacks at Koramangala and Indiranagar." },
      { title: "Gathered supporting evidence", detail: "Found payment records for 3, invoices for 3 and customer chats for 2." },
      { title: "Prepared dispute responses", detail: "Prepared 3 evidence-backed responses." },
      { title: "Submitted responses", detail: "All 3 were approved and sent to HDFC Bank." },
    ],
    chargebacks: [
      { id: "CB-24112", amount: "₹5,499", outlet: "Koramangala", reason: "Duplicate charge", whatHappened: "Submitted with both transaction records showing one refund", status: "Submitted" },
      { id: "CB-24113", amount: "₹3,852", outlet: "Indiranagar", reason: "Transaction not recognised", whatHappened: "Submitted with chip-and-PIN chargeslip", status: "Submitted" },
      { id: "CB-24114", amount: "₹2,499", outlet: "Indiranagar", reason: "Not as described", whatHappened: "Submitted with refund policy and product photos", status: "Submitted" },
    ],
    evidence: [
      { type: "Payment records", source: "Pine Labs Payments", found: 3 },
      { type: "Invoices", source: "Zoho Books", found: 3 },
      { type: "Delivery proofs", source: "DHL Delivery", found: 0 },
      { type: "Customer conversations", source: "Intercom", found: 2 },
    ],
  },
  {
    id: "#134552",
    summary: "Reviewed 4 chargebacks · 3 outlets",
    when: "Yesterday, 16:40",
    amount: "₹14,780",
    cost: "₹24.56",
    result: "Success",
    started: "18 Oct 2026, 4:40 pm",
    finished: "18 Oct 2026, 4:44 pm",
    timeTaken: "4 min 21 sec",
    tokens: "6,120 tokens",
    sources: SOURCES,
    steps: [
      { title: "Reviewed chargebacks", detail: "Found 4 new chargebacks across 3 outlets." },
      { title: "Gathered supporting evidence", detail: "Found payment records for 4, invoices for 4, delivery proof for 1 and customer chats for 2." },
      { title: "Prepared dispute responses", detail: "Prepared 4 evidence-backed responses." },
      { title: "Submitted responses", detail: "All 4 were approved and sent to the bank." },
    ],
    chargebacks: [
      { id: "CB-24108", amount: "₹4,250", outlet: "Bandra", reason: "Item not received", whatHappened: "Won: delivery proof accepted by the bank", status: "Won" },
      { id: "CB-24109", amount: "₹3,999", outlet: "Koramangala", reason: "Transaction not recognised", whatHappened: "Submitted with chip-and-PIN chargeslip", status: "Submitted" },
      { id: "CB-24110", amount: "₹3,532", outlet: "App orders", reason: "Product not received", whatHappened: "Submitted with DHL proof of delivery", status: "Submitted" },
      { id: "CB-24111", amount: "₹2,999", outlet: "Bandra", reason: "Duplicate charge", whatHappened: "Submitted with refund record", status: "Submitted" },
    ],
    evidence: [
      { type: "Payment records", source: "Pine Labs Payments", found: 4 },
      { type: "Invoices", source: "Zoho Books", found: 4 },
      { type: "Delivery proofs", source: "DHL Delivery", found: 1 },
      { type: "Customer conversations", source: "Intercom", found: 2 },
    ],
  },
  {
    id: "#134551",
    summary: "Reviewed 2 chargebacks · 1 outlet",
    when: "Yesterday, 14:15",
    amount: "₹6,800",
    cost: "₹12.76",
    result: "Success",
    started: "18 Oct 2026, 2:15 pm",
    finished: "18 Oct 2026, 2:17 pm",
    timeTaken: "1 min 48 sec",
    tokens: "2,960 tokens",
    sources: SOURCES,
    steps: [
      { title: "Reviewed chargebacks", detail: "Found 2 new chargebacks at Koramangala." },
      { title: "Gathered supporting evidence", detail: "Found chargeslips and invoices for both." },
      { title: "Prepared dispute responses", detail: "Prepared 2 evidence-backed responses." },
      { title: "Submitted responses", detail: "Both were approved and sent to HDFC Bank." },
    ],
    chargebacks: [
      { id: "CB-24106", amount: "₹3,400", outlet: "Koramangala", reason: "Transaction not recognised", whatHappened: "Won: the bank reversed the chargeback", status: "Won" },
      { id: "CB-24107", amount: "₹3,400", outlet: "Koramangala", reason: "Duplicate charge", whatHappened: "Submitted with both transaction records", status: "Submitted" },
    ],
    evidence: [
      { type: "Payment records", source: "Pine Labs Payments", found: 2 },
      { type: "Invoices", source: "Zoho Books", found: 2 },
      { type: "Delivery proofs", source: "DHL Delivery", found: 0 },
      { type: "Customer conversations", source: "Intercom", found: 0 },
    ],
  },
]

/** Older runs, generated so the log has a few pages. */
function olderRuns(): Run[] {
  const days = ["17 Oct", "16 Oct", "15 Oct", "14 Oct", "13 Oct", "12 Oct", "11 Oct", "10 Oct", "9 Oct", "8 Oct"]
  return Array.from({ length: 30 }, (_, index) => {
    const count = (index % 4) + 1
    const outlets = Math.min(count, (index % 3) + 1)
    const amount = 2100 * count + (index * 731) % 1900
    const day = days[Math.floor(index / 3)]
    const time = ["16:10", "12:45", "09:30"][index % 3]
    const base = HANDWRITTEN_RUNS[3 + (index % 2)]
    return {
      ...base,
      id: `#${134550 - index}`,
      summary: `Reviewed ${count} chargeback${count > 1 ? "s" : ""} · ${outlets} outlet${outlets > 1 ? "s" : ""}`,
      when: `${day}, ${time}`,
      amount: `₹${amount.toLocaleString("en-IN")}`,
      cost: `₹${(6.38 * count).toFixed(2)}`,
      result: "Success" as const,
      started: `${day} 2026, ${time}`,
      finished: `${day} 2026, ${time}`,
    }
  })
}

export const RUNS: Run[] = [...HANDWRITTEN_RUNS, ...olderRuns()]

export function getRun(id: string) {
  return RUNS.find((run) => run.id === id)
}

// Audit log ------------------------------------------------------------------

export type AuditEntry = {
  id: string
  whatHappened: string
  actor: "Agent" | "Admin"
  when: string
  day: "Today" | "Yesterday" | "Earlier"
  outlet?: Outlet
  result: "Completed" | "Needs attention"
  runId?: string
  /** Which agent it's about; entries without one belong to the Chargeback Agent. */
  agentId?: string
}

const HANDWRITTEN_AUDIT: AuditEntry[] = [
  { id: "au-1", whatHappened: "Chargeback Agent reviewed 2 new chargebacks at Koramangala and Bandra", actor: "Agent", when: "Today, 12:30", day: "Today", result: "Completed", runId: "#134555" },
  { id: "au-2", whatHappened: "Chargeback Agent couldn’t fetch proof of delivery for CB-24117 because DHL needs reconnecting", actor: "Agent", when: "Today, 11:46", day: "Today", outlet: "App orders", result: "Needs attention", runId: "#134554" },
  { id: "au-4", whatHappened: "Chargeback Agent submitted 3 rebuttals to HDFC Bank", actor: "Agent", when: "Today, 10:32", day: "Today", result: "Completed", runId: "#134553" },
  { id: "au-3", whatHappened: "You approved the rebuttals for CB-24112, CB-24113 and CB-24114", actor: "Admin", when: "Today, 10:31", day: "Today", result: "Completed", runId: "#134553" },
  { id: "au-5", whatHappened: "You raised the auto-submit limit from ₹2,000 to ₹5,000 per chargeback", actor: "Admin", when: "Yesterday, 18:05", day: "Yesterday", result: "Completed" },
  { id: "au-6", whatHappened: "HDFC Bank accepted the rebuttal for CB-24108; ₹4,250 recovered", actor: "Agent", when: "Yesterday, 17:20", day: "Yesterday", outlet: "Bandra", result: "Completed", runId: "#134552" },
  { id: "au-7", whatHappened: "You connected Intercom as an evidence source", actor: "Admin", when: "Yesterday, 15:02", day: "Yesterday", result: "Completed" },
  { id: "au-9", whatHappened: "You resumed the agent for the Indiranagar outlet", actor: "Admin", when: "17 Oct, 09:10", day: "Earlier", outlet: "Indiranagar", result: "Completed" },
  { id: "au-8", whatHappened: "You paused the agent for the Indiranagar outlet", actor: "Admin", when: "16 Oct, 11:40", day: "Earlier", outlet: "Indiranagar", result: "Completed" },
]

function olderAudit(): AuditEntry[] {
  return RUNS.slice(5, 31).map((run, index) => ({
    id: `au-old-${index}`,
    whatHappened: `Chargeback Agent ${run.summary.toLowerCase()} and submitted the responses`,
    actor: "Agent",
    when: run.when,
    day: "Earlier",
    outlet: OUTLETS[index % OUTLETS.length],
    result: "Completed",
    runId: run.id,
  }))
}

export const AUDIT_LOG: AuditEntry[] = [...HANDWRITTEN_AUDIT, ...olderAudit()]

// Analytics ------------------------------------------------------------------

export type AnalyticsRange = "7d" | "30d" | "90d"

export type AgentAnalytics = {
  tiles: { label: string; value: string; delta: string }[]
  headline: { label: string; value: string; unit?: string }[]
  series: { label: string; recovered: number }[]
}

const RANGE_SCALE: Record<AnalyticsRange, number> = { "7d": 1, "30d": 4.3, "90d": 12.8 }
const OUTLET_SHARE: Record<Outlet | "All outlets", number> = {
  "All outlets": 1,
  Koramangala: 0.38,
  Bandra: 0.27,
  Indiranagar: 0.17,
  "App orders": 0.18,
}

export function getAnalytics(range: AnalyticsRange, outlet: Outlet | "All outlets"): AgentAnalytics {
  const scale = RANGE_SCALE[range] * OUTLET_SHARE[outlet]
  const runs = Math.round(286 * scale)
  const recovered = Math.round(41860 * scale)
  const labels =
    range === "7d"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : range === "30d"
        ? ["Week 1", "Week 2", "Week 3", "Week 4"]
        : ["Jul", "Aug", "Sep", "Oct"]
  const shape = [0.62, 0.9, 1.15, 0.78, 1.05, 1.3, 0.95]
  const perPoint = recovered / labels.length
  return {
    tiles: [
      { label: "Total runs", value: runs.toLocaleString("en-IN"), delta: "+20% from last period" },
      { label: "Success rate", value: "98.8%", delta: "+1.2% from last period" },
      { label: "Average response time", value: "2.9s", delta: "−0.4s from last period" },
      { label: "Errors", value: String(Math.max(1, Math.round(3 * scale))), delta: "DHL connection, 2 times" },
    ],
    headline: [
      { label: "Recovered", value: `₹${recovered.toLocaleString("en-IN")}` },
      { label: "Win rate", value: "75", unit: "%" },
    ],
    series: labels.map((label, index) => ({ label, recovered: Math.round(perPoint * shape[index % shape.length]) })),
  }
}
