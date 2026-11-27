// Sample outputs for the output gallery (/component/outputs). Each one is
// what an agent would send; the gallery draws it on every surface.

import type { AgentOutput } from "@/lib/outputs/types"

export type OutputSample = { id: string; label: string; agentName: string; output: AgentOutput }

export const OUTPUT_SAMPLES: OutputSample[] = [
  {
    id: "sales-summary",
    label: "Sales summary",
    agentName: "Business Insights",
    output: {
      id: "sales-summary",
      title: "Sales this week · GD Electronics",
      subtitle: "7–13 Oct, across 3 stores",
      blocks: [
        {
          type: "metric",
          items: [
            { label: "Sales", value: "₹18.4L", delta: { value: "12% vs last week", trend: "up" } },
            { label: "Transactions", value: "1,284", delta: { value: "4%", trend: "up" } },
            { label: "Avg ticket", value: "₹1,433", delta: { value: "2%", trend: "down" } },
          ],
        },
        {
          type: "chart",
          kind: "bar",
          title: "Daily sales",
          xKey: "day",
          format: "currency",
          stacked: true,
          series: [
            { key: "card", label: "Card" },
            { key: "upi", label: "UPI" },
          ],
          data: [
            { day: "Mon", card: 142000, upi: 98000 },
            { day: "Tue", card: 128000, upi: 91000 },
            { day: "Wed", card: 151000, upi: 104000 },
            { day: "Thu", card: 139000, upi: 112000 },
            { day: "Fri", card: 176000, upi: 131000 },
            { day: "Sat", card: 204000, upi: 158000 },
            { day: "Sun", card: 188000, upi: 118000 },
          ],
        },
        {
          type: "table",
          title: "By store",
          columns: [
            { key: "store", label: "Store", strong: true },
            { key: "sales", label: "Sales", numeric: true, align: "end" },
            { key: "txns", label: "Transactions", numeric: true, align: "end" },
            { key: "change", label: "vs last week", align: "end" },
          ],
          rows: [
            { store: "Koramangala", sales: "₹7.9L", txns: "512", change: { text: "▲ 18%", tone: "success" } },
            { store: "Bandra", sales: "₹6.2L", txns: "448", change: { text: "▲ 9%", tone: "success" } },
            { store: "Indiranagar", sales: "₹4.3L", txns: "324", change: { text: "▼ 3%", tone: "danger" } },
          ],
        },
      ],
      actions: [
        { id: "open-report", label: "Open full report" },
        { id: "schedule", label: "Send every Monday", variant: "secondary" },
      ],
    },
  },
  {
    id: "settlements",
    label: "Settlements",
    agentName: "Payments",
    output: {
      id: "settlements",
      title: "Settlements · last 5 days",
      subtitle: "₹14,82,310 settled to HDFC Bank ending 2291",
      blocks: [
        {
          type: "table",
          columns: [
            { key: "date", label: "Date", strong: true },
            { key: "utr", label: "UTR" },
            { key: "gross", label: "Gross", numeric: true, align: "end" },
            { key: "fees", label: "Fees", numeric: true, align: "end" },
            { key: "net", label: "Net", numeric: true, align: "end" },
            { key: "status", label: "Status" },
          ],
          stack: { title: ["date"], trailing: { key: "status" }, meta: ["net", "utr"] },
          rows: [
            { date: "13 Oct", utr: "HDFCR52710048", gross: "₹3,21,400", fees: "₹5,142", net: "₹3,16,258", status: { text: "Pending", tone: "warning", chip: true } },
            { date: "12 Oct", utr: "HDFCR52690913", gross: "₹3,08,900", fees: "₹4,942", net: "₹3,03,958", status: { text: "Settled", tone: "success", chip: true } },
            { date: "11 Oct", utr: "HDFCR52671207", gross: "₹2,84,100", fees: "₹4,546", net: "₹2,79,554", status: { text: "Settled", tone: "success", chip: true } },
            { date: "10 Oct", utr: "HDFCR52650388", gross: "₹2,46,700", fees: "₹3,947", net: "₹2,42,753", status: { text: "Settled", tone: "success", chip: true } },
            { date: "9 Oct", utr: "HDFCR52633921", gross: "₹2,44,200", fees: "₹3,907", net: "₹2,40,293", status: { text: "Settled", tone: "success", chip: true } },
          ],
          footnote: "Fees include MDR and GST. 13 Oct settles by 11 am tomorrow.",
        },
      ],
      actions: [{ id: "download", label: "Download statement", variant: "secondary" }],
    },
  },
  {
    id: "campaign",
    label: "Campaign performance",
    agentName: "Market Agent",
    output: {
      id: "campaign",
      title: "Diwali Gift Hampers · first week",
      subtitle: "Demand Gen · HSR Layout · ₹1,500 a day",
      badge: "Live",
      blocks: [
        {
          type: "metric",
          items: [
            { label: "Store visits", value: "214", delta: { value: "31%", trend: "up" } },
            { label: "Clicks", value: "1,862", delta: { value: "8%", trend: "up" } },
            { label: "Cost per visit", value: "₹49", delta: { value: "₹6", trend: "down", good: true } },
            { label: "Spent", value: "₹10,480", hint: "of ₹21,000" },
          ],
        },
        {
          type: "chart",
          kind: "area",
          title: "Store visits by day",
          xKey: "day",
          series: [
            { key: "visits", label: "Store visits" },
            { key: "calls", label: "Calls" },
          ],
          data: [
            { day: "8 Oct", visits: 18, calls: 6 },
            { day: "9 Oct", visits: 24, calls: 9 },
            { day: "10 Oct", visits: 27, calls: 8 },
            { day: "11 Oct", visits: 31, calls: 12 },
            { day: "12 Oct", visits: 38, calls: 14 },
            { day: "13 Oct", visits: 41, calls: 11 },
            { day: "14 Oct", visits: 35, calls: 10 },
          ],
        },
        {
          type: "media",
          title: "Best creatives",
          items: [
            { src: "/agents/local-ads/creative-festive.jpg", alt: "Gift hamper with cookies", caption: "Diwali Gift Hampers · 4.1% CTR" },
            { src: "/agents/local-ads/creative-hero.jpg", alt: "Dry-fruit cake", caption: "Butter Cookies & Cake · 3.6% CTR" },
            { src: "/agents/local-ads/creative-lifestyle.jpg", alt: "Bakery counter", caption: "Gift Fresh Bakes · 3.2% CTR" },
          ],
        },
      ],
      actions: [
        { id: "boost", label: "Raise budget to ₹2,000" },
        { id: "view", label: "View campaign", variant: "secondary" },
      ],
    },
  },
  {
    id: "chargeback-insights",
    label: "Chargeback insights",
    agentName: "Chargeback",
    output: {
      id: "chargeback-insights",
      title: "Chargebacks · September",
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
              total: { value: "18", label: "cases" },
              xKey: "outcome",
              series: [{ key: "count", label: "Cases" }],
              colors: ["var(--primary)", "var(--destructive)", "color-mix(in oklch, var(--muted-foreground) 40%, transparent)"],
              data: [
                { outcome: "Won", count: 12 },
                { outcome: "Lost", count: 4 },
                { outcome: "Pending", count: 2 },
              ],
            },
            {
              type: "chart",
              kind: "donut",
              title: "By value",
              xKey: "outcome",
              format: "currency",
              series: [{ key: "value", label: "Value" }],
              colors: ["var(--primary)", "var(--destructive)", "color-mix(in oklch, var(--muted-foreground) 40%, transparent)"],
              data: [
                { outcome: "Won", value: 41860 },
                { outcome: "Lost", value: 9450 },
                { outcome: "Pending", value: 5300 },
              ],
            },
          ],
        },
        {
          type: "metric",
          items: [
            { label: "Win rate", value: "75%", hint: "of decided cases" },
            { label: "Recovered", value: "₹41,860", delta: { value: "₹14,560 vs Aug", trend: "up" } },
          ],
        },
      ],
    },
  },
  {
    id: "approval",
    label: "Approval request",
    agentName: "Chargeback",
    output: {
      id: "approval",
      blocks: [
        { type: "text", markdown: "I’ve collected the evidence for **CB-24116** and drafted the rebuttal." },
        {
          type: "list",
          title: "Evidence for CB-24116",
          description: "Transaction not recognised · ₹4,299 · Due 19 Oct",
          reveal: { countLabel: "found" },
          items: [
            { title: "Chargeslip: chip read, PIN verified", subtitle: "Pine Labs terminal", media: { kind: "image", src: "/logos/pine-labs/pine-labs-icon-white.svg", alt: "Pine Labs", fit: "tile" }, status: { label: "Found", tone: "success", icon: "check" } },
            { title: "Tax invoice INV-2024-8790", subtitle: "Zoho Books", media: { kind: "initials", text: "Z" }, status: { label: "Found", tone: "success", icon: "check" } },
            { title: "Customer chat on 4 Oct", subtitle: "Intercom", media: { kind: "initials", text: "I" }, status: { label: "Found", tone: "success", icon: "check" } },
          ],
        },
        {
          type: "document",
          title: "Rebuttal letter",
          meta: "Re: Chargeback CB-24116 · ₹4,299",
          status: { label: "Draft", tone: "neutral" },
          preview:
            "Dear Disputes Team, we are writing to contest chargeback CB-24116. The transaction was made in person at our Koramangala store with the card's chip read and PIN verified…",
          attachments: [
            { label: "Chargeslip", icon: "receipt" },
            { label: "Transaction record", icon: "card" },
            { label: "Tax invoice", icon: "invoice" },
          ],
          action: { id: "view-letter", label: "View letter" },
        },
        {
          type: "approval",
          title: "CB-24116 · ₹4,299",
          description: "Mastercard ending 3307 · 6 documents attached",
          confirmLabel: "I confirm the information is correct.",
          confirmed: false,
          done: false,
          actionLabel: "Approve and submit",
          note: "Nothing is sent to the bank until you approve.",
        },
      ],
    },
  },
  {
    id: "status",
    label: "Status and next steps",
    agentName: "Chargeback",
    output: {
      id: "status",
      blocks: [
        {
          type: "status",
          tone: "success",
          title: "Evidence submitted successfully",
          detail: "CB-24116 · ₹4,299 · Submitted 9 Oct, 10 days before the deadline.",
          timeline: {
            title: "What happens next",
            steps: [
              { label: "Submitted · 9 Oct", state: "done" },
              { label: "Bank decides", state: "active", progress: 0.35 },
              { label: "You hear from me", state: "upcoming" },
            ],
            footnote: "The bank usually decides within 30 to 45 days. I’ll tell you as soon as it does.",
          },
        },
        {
          type: "metric",
          layout: "hero",
          items: [{ value: "121", label: "In the last 3 months, **121 chargebacks like this one** were raised at your stores." }],
        },
      ],
      actions: [{ id: "show", label: "Show these cases", variant: "secondary" }],
    },
  },
  {
    id: "all-blocks",
    label: "Every block",
    agentName: "Guide",
    output: {
      id: "all-blocks",
      title: "Block catalogue",
      subtitle: "One of each built-in block type",
      blocks: [
        { type: "text", markdown: "**Text** renders Markdown: lists, links and **bold**.\n\n- Bullets become • on WhatsApp\n- Bold becomes *bold*" },
        {
          type: "chart",
          kind: "line",
          title: "Line chart",
          xKey: "month",
          format: "currency",
          series: [{ key: "revenue", label: "Revenue" }],
          data: [
            { month: "May", revenue: 5200000 },
            { month: "Jun", revenue: 4800000 },
            { month: "Jul", revenue: 6100000 },
            { month: "Aug", revenue: 6700000 },
            { month: "Sep", revenue: 7400000 },
            { month: "Oct", revenue: 7900000 },
          ],
        },
        {
          type: "list",
          title: "List",
          items: [
            { title: "Terminal 51738204 is offline", subtitle: "Koramangala · since 9:12 am", status: { label: "Offline", tone: "danger" } },
            { title: "Paper roll running low", subtitle: "Bandra · 2 terminals", status: { label: "Low", tone: "warning" } },
            { title: "Firmware 4.2 installed", subtitle: "All stores", status: { label: "Done", tone: "success", icon: "check" } },
          ],
        },
        {
          type: "timeline",
          title: "Timeline",
          steps: [
            { label: "Requested", state: "done" },
            { label: "Engineer assigned", state: "done" },
            { label: "Visit today", state: "active", progress: 0.6 },
            { label: "Resolved", state: "upcoming" },
          ],
        },
        {
          type: "quote",
          label: "Customer email · 30 Sep",
          quote: "Got the earbuds today. Can I exchange them for the black pair?",
          source: "Gmail · Read only",
        },
        {
          type: "link-card",
          url: "gdelectronics.com/returns",
          title: "Return and refund policy",
          subtitle: "Your public website",
          media: { kind: "initials", text: "G" },
        },
        {
          type: "status",
          tone: "warning",
          title: "Settlement on hold",
          detail: "HDFC Bank asked for your updated GST certificate. Upload it to release ₹3,16,258.",
        },
      ],
    },
  },
]
