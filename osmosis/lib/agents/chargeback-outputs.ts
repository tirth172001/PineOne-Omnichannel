// Chargeback agent replies as output blocks (see lib/outputs/types.ts), so
// they render through the shared output library on every surface.

import {
  CASE_APP_ORDER,
  CHARGEBACK_LOGOS,
  CONNECTORS,
  OPEN_CASES,
  SEPTEMBER_INSIGHTS,
  getMerchantSlug,
  type CaseTone,
  type EvidenceItem,
  type EvidenceSource,
} from "@/lib/agents/chargeback-agent"
import type {
  AgentOutput,
  ApprovalBlock,
  DocumentBlock,
  LinkCardBlock,
  ListBlock,
  MetricBlock,
  OutputIconName,
  OutputMedia,
  OutputTone,
  QuoteBlock,
  StatusBlock,
  TableBlock,
} from "@/lib/outputs/types"

export function evidenceMedia(source: EvidenceSource): OutputMedia {
  if (source === "pinelabs") return { kind: "image", src: CHARGEBACK_LOGOS.pinelabsIcon, alt: "Pine Labs", fit: "tile" }
  if (source === "none") return { kind: "initials", text: "@" }
  const connector = CONNECTORS[source]
  if (!connector.logo) return { kind: "initials", text: connector.name.slice(0, 1) }
  return {
    kind: "image",
    src: connector.logo,
    alt: connector.name,
    fit: connector.logoKind === "tile" || connector.logoKind === "icon" ? connector.logoKind : "wordmark",
  }
}

export function evidenceList({
  id,
  title,
  description,
  items,
  statuses,
}: {
  id: string
  title: string
  description: string
  items: EvidenceItem[]
  statuses: ("found" | "missing")[]
}): ListBlock {
  return {
    type: "list",
    id,
    title,
    description,
    reveal: { countLabel: "found" },
    items: items.map((item, index) => ({
      id: item.name,
      title: item.name,
      subtitle: item.source,
      media: evidenceMedia(item.logo),
      status:
        statuses[index] === "found"
          ? { label: "Found", tone: "success", icon: "check" }
          : { label: "Missing", tone: "warning" },
    })),
  }
}

const DUE_TONE: Record<CaseTone, OutputTone> = { red: "danger", amber: "warning", green: "success" }

export function openCasesTable(): TableBlock {
  return {
    type: "table",
    columns: [
      { key: "id", label: "Case", strong: true },
      { key: "channel", label: "Channel" },
      { key: "amount", label: "Amount", numeric: true },
      { key: "reason", label: "Reason" },
      { key: "due", label: "Due" },
      { key: "status", label: "Status" },
    ],
    rows: OPEN_CASES.map((row) => ({
      id: row.id,
      channel: row.channel,
      amount: row.amount,
      reason: row.reason,
      due: { text: row.due, tone: DUE_TONE[row.tone], chip: true },
      status:
        row.status === "Ready to review"
          ? { text: row.status, tone: "success" }
          : { text: row.status, tone: "neutral" },
    })),
    stack: { title: ["id", "amount"], trailing: { key: "due", prefix: "Due " }, meta: ["reason", "channel"], footer: "status" },
  }
}

const OUTCOME_COLORS = [
  "var(--primary)",
  "var(--destructive)",
  "color-mix(in oklch, var(--muted-foreground) 40%, transparent)",
]

export function insightsOutput(id: string): AgentOutput {
  const s = SEPTEMBER_INSIGHTS
  const value = (text: string) => Number(text.replace(/[^\d]/g, ""))
  return {
    id,
    title: `Chargebacks · ${s.month}`,
    badge: "Sample data",
    blocks: [
      {
        type: "group",
        columns: 2,
        blocks: [
          {
            type: "chart",
            kind: "split",
            title: "By count",
            total: { value: String(s.total), label: "cases" },
            xKey: "outcome",
            series: [{ key: "count", label: "Cases" }],
            colors: OUTCOME_COLORS,
            data: [
              { outcome: "Won", count: s.won },
              { outcome: "Lost", count: s.lost },
              { outcome: "Pending", count: s.pending },
            ],
          },
          {
            type: "chart",
            kind: "donut",
            title: "By value",
            xKey: "outcome",
            format: "currency",
            series: [{ key: "value", label: "Value" }],
            colors: OUTCOME_COLORS,
            data: [
              { outcome: "Won", value: value(s.wonValue) },
              { outcome: "Lost", value: value(s.lostValue) },
              { outcome: "Pending", value: value(s.pendingValue) },
            ],
          },
        ],
      },
      {
        type: "metric",
        items: [
          { label: "Win rate", value: s.winRate, hint: "of decided cases" },
          { label: "Top loss reason", value: s.topLossReason, valueSize: "sm" },
        ],
      },
    ],
  }
}

export function approvalBlock({
  id,
  title,
  description,
  confirmed,
  done,
}: {
  id: string
  title: string
  description: string
  confirmed: boolean
  done: boolean
}): ApprovalBlock {
  return {
    type: "approval",
    id,
    title,
    description,
    confirmLabel: "I confirm the information is correct.",
    confirmed,
    done,
    actionLabel: "Approve and submit",
    doneLabel: "Approved",
    note: "Nothing is sent to the bank until you approve.",
  }
}

export function submittedStatus(line: string): StatusBlock {
  return {
    type: "status",
    tone: "success",
    title: "Evidence submitted successfully",
    detail: line,
    timeline: {
      title: "What happens next",
      steps: [
        { label: "Submitted · 9 Oct", state: "done" },
        { label: "Bank decides", state: "active", progress: 0.35 },
        { label: "You hear from me", state: "upcoming" },
      ],
      footnote: "The bank usually decides within 30 to 45 days. I’ll tell you as soon as it does.",
    },
  }
}

export function similarCasesStat(): MetricBlock {
  return {
    type: "metric",
    layout: "hero",
    items: [
      {
        value: "121",
        label:
          "This wasn’t a one-off. In the last 3 months, **121 chargebacks like this one** were raised at your stores. I can handle all of them on my own, using just your Pine Labs data.",
      },
    ],
  }
}

export function refundPolicyCard(merchantName: string, merchantLogo?: string): LinkCardBlock {
  return {
    type: "link-card",
    url: `${getMerchantSlug(merchantName)}.com/returns`,
    title: "Return and refund policy",
    subtitle: "Your public website",
    media: merchantLogo
      ? { kind: "image", src: merchantLogo, alt: `${merchantName} logo` }
      : { kind: "initials", text: merchantName.slice(0, 1).toUpperCase() },
  }
}

export function customerEmailQuote(sourceName: string): QuoteBlock {
  const email = CASE_APP_ORDER.customerEmail
  return {
    type: "quote",
    label: `Customer email · ${email.date}`,
    quote: email.quote,
    source: `${sourceName} · Only emails about order ${CASE_APP_ORDER.order} · Read only`,
  }
}

// Icon for each evidence document, so attachments read at a glance. Order
// details uses the product's own icon.
const ATTACHMENT_ICONS: Record<string, OutputIconName> = {
  Chargeslip: "receipt",
  "Transaction record": "card",
  "Terminal and store details": "store",
  "Settlement record": "bank",
  "Payment record": "card",
  "Order details": "headphones",
  "Tax invoice": "invoice",
  "Proof of delivery": "truck",
  "Customer email": "mail",
  "Customer chat": "chat",
}

export function letterDocument({
  id,
  caseLine,
  preview,
  attachments,
  status,
}: {
  id: string
  caseLine: string
  preview: string
  attachments: string[]
  status: "Draft" | "Signed" | "Submitted"
}): DocumentBlock {
  return {
    type: "document",
    id,
    title: "Rebuttal letter",
    meta: `Re: Chargeback ${caseLine}`,
    status: {
      label: status,
      tone: status === "Submitted" ? "success" : "neutral",
      icon: status === "Signed" ? "check" : undefined,
    },
    preview,
    attachments: attachments.map((label) => ({ label, icon: ATTACHMENT_ICONS[label] ?? "paperclip" })),
    action: { id: "view-letter", label: "View letter" },
  }
}
