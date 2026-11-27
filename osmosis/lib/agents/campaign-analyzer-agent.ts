// Campaign Analyzer Agent: read-only Meta Ads reviews, from the
// meta_campaign_review connector's handoff. The figures are that handoff's
// fictional fixture, with the campaigns renamed for The Crumb Company. It
// reports facts only: there are no recommendations, scores or campaign changes.

import { CAMPAIGN_ANALYZER_ID } from "@/lib/agents/agent-operations"
import type { SetupConnector } from "@/lib/agents/agent-setup"
import { DEFAULT_AGENT_VISUAL } from "@/lib/agents/catalog"
import type { AgentOutput, MetricItem } from "@/lib/outputs/types"

export const CAMPAIGN_ANALYZER_AGENT = {
  id: CAMPAIGN_ANALYZER_ID,
  // Short enough for the chat header on a phone.
  name: "Campaign Analyzer",
  title: "Your Meta Ads, reviewed",
  intro: "Reads your Meta Ads account and reports how each campaign did, compared with the period before.",
  imageSrc: DEFAULT_AGENT_VISUAL.imageSrc,
  imageTintClassName: DEFAULT_AGENT_VISUAL.imageTintClassName,
}

export const META_CONNECTOR: SetupConnector = {
  id: "meta",
  name: "Meta Ads",
  description: "Campaigns and performance for one ad account",
  logo: { src: "" },
  required: true,
  scopes: [
    "Read The Crumb Company Ads, your one connected ad account",
    "Read campaign names, objectives and status",
    "Read campaign spend, delivery and leads",
  ],
}

const PERIOD = "26 Oct – 1 Nov 2026"
const PREVIOUS_PERIOD = "19 – 25 Oct"

const DATA_NOTES = [
  "Meta reports platform-attributed delivery and lead metrics only.",
  "All monetary values use the Meta ad account currency.",
  "This report does not calculate revenue, sales, ROAS, or payment attribution.",
]

const dataNotes = { type: "text", title: "Data notes", markdown: DATA_NOTES.map((note) => `- ${note}`).join("\n") } as const

type Totals = { spend: number; leads: number; clicks: number; linkClicks: number; impressions: number; costPerLead: number | null; linkCtr: number; ctr: number; cpc: number }

type Campaign = {
  id: string
  name: string
  /** One word, so all four chart labels fit the side panel. */
  shortName: string
  current: Totals
  previous: Totals
  change: { spend: number; leads: number; costPerLead: number | null; linkCtr: number; ctr: number; cpc: number; clicks: number }
}

function totals(spend: number, impressions: number, clicks: number, linkClicks: number, leads: number, costPerLead: number | null, ctr: number, linkCtr: number, cpc: number): Totals {
  return { spend, impressions, clicks, linkClicks, leads, costPerLead, ctr, linkCtr, cpc }
}

// Ordered by this week's spend, then campaign ID, as the report does.
export const CAMPAIGNS: Campaign[] = [
  {
    id: "birthday",
    name: "Custom birthday cakes",
    shortName: "Birthday",
    current: totals(840, 8400, 336, 210, 14, 60, 4, 2.5, 2.5),
    previous: totals(700, 8400, 420, 280, 35, 20, 5, 3.33, 1.67),
    change: { spend: 20, leads: -60, costPerLead: 200, linkCtr: -24.92, ctr: -20, cpc: 49.7, clicks: -20 },
  },
  {
    id: "hampers",
    name: "Diwali gift hampers",
    shortName: "Hampers",
    current: totals(700, 7000, 350, 280, 35, 20, 5, 4, 2),
    previous: totals(560, 7000, 350, 280, 28, 20, 5, 4, 1.6),
    change: { spend: 25, leads: 25, costPerLead: 0, linkCtr: 0, ctr: 0, cpc: 25, clicks: 0 },
  },
  {
    id: "eggless",
    name: "Eggless cakes HSR",
    shortName: "Eggless",
    current: totals(700, 7000, 140, 70, 0, null, 2, 1, 5),
    previous: totals(560, 7000, 175, 105, 7, 80, 2.5, 1.5, 3.2),
    change: { spend: 25, leads: -100, costPerLead: null, linkCtr: -33.33, ctr: -20, cpc: 56.25, clicks: -20 },
  },
  {
    id: "corporate",
    name: "Corporate gifting",
    shortName: "Corporate",
    current: totals(560, 5600, 224, 140, 28, 20, 4, 2.5, 2.5),
    previous: totals(560, 5600, 224, 140, 28, 20, 4, 2.5, 2.5),
    change: { spend: 0, leads: 0, costPerLead: 0, linkCtr: 0, ctr: 0, cpc: 0, clicks: 0 },
  },
]

const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`

/** Coloured by whether the change is good: costs are bad when they rise. */
function delta(change: number | null, kind: "more-is-better" | "less-is-better"): MetricItem["delta"] {
  if (change === null || change === 0) return undefined
  const good = kind === "more-is-better" ? change > 0 : change < 0
  return { value: `${Math.abs(change).toFixed(2)}%`, trend: change > 0 ? "up" : "down", good }
}

/** Spend has no good or bad direction, so its change stays plain text. */
function spendHint(change: number, previous: number) {
  return `${change > 0 ? "+" : ""}${change.toFixed(2)}% vs ${rupees(previous)}`
}

// Rich-text versions, following the sections of the connector's own report.
const signed = (change: number | null) => (change === null ? "unavailable" : `${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(2)}%`)
const costPerLead = (value: number | null) => (value === null ? "unavailable" : rupees(value))
const notesMarkdown = (notes: string[]) => ["### Data notes", ...notes.map((note) => `- ${note}`)].join("\n")

function campaignMarkdown({ current, previous, change }: Campaign) {
  return [
    `- Spend: ${rupees(current.spend)}`,
    `- Impressions: ${current.impressions.toLocaleString("en-IN")}`,
    `- Clicks: ${current.clicks}`,
    `- Link clicks: ${current.linkClicks}`,
    `- Leads: ${current.leads}`,
    `- CTR (all clicks): ${current.ctr.toFixed(2)}%`,
    `- Link CTR: ${current.linkCtr.toFixed(2)}%`,
    `- Cost per click (all clicks): ${rupees(current.cpc)}`,
    `- Cost per lead: ${costPerLead(current.costPerLead)}`,
    `- Previous-period spend: ${rupees(previous.spend)}`,
    `- Previous-period leads: ${previous.leads}`,
    `- Change: spend ${signed(change.spend)}, leads ${signed(change.leads)}, cost per lead ${signed(change.costPerLead)}`,
  ].join("\n")
}

const WEEKLY_MARKDOWN = [
  "## Meta Ads performance review",
  `**Period:** Weekly · ${PERIOD}`,
  [
    "### Account delivery",
    "- Spend: ₹2,800",
    "- Impressions: 28,000",
    "- Reach: 14,000",
    "- Frequency: 2.00x",
    "- Clicks: 1,050",
    "- Link clicks: 700",
    "- Leads: 77",
    "- CTR (all clicks): 3.75%",
    "- Link CTR: 2.50%",
    "- Cost per click (all clicks): ₹2.67",
    "- Cost per lead: ₹36.36",
  ].join("\n"),
  [
    "### Compared with the previous period",
    "- Spend: +17.65%",
    "- Impressions: +0.00%",
    "- Reach: +0.00%",
    "- Clicks: −10.18%",
    "- Leads: −21.43%",
    "- Link clicks: −13.04%",
    "- CTR (all clicks): −10.29%",
    "- Link CTR: −13.19%",
    "- Cost per click (all clicks): +30.88%",
    "- Cost per lead: +49.69%",
  ].join("\n"),
  "### Campaign-by-campaign review",
  ...CAMPAIGNS.map((campaign) => `#### ${campaign.name}\n${campaignMarkdown(campaign)}`),
  notesMarkdown(DATA_NOTES),
].join("\n\n")

export const WEEKLY_REVIEW: AgentOutput = {
  id: "weekly-review",
  markdown: WEEKLY_MARKDOWN,
  title: "Meta Ads performance review",
  subtitle: `Weekly · ${PERIOD} · compared with ${PREVIOUS_PERIOD}`,
  blocks: [
    {
      type: "metric",
      items: [
        { label: "Spend", value: "₹2,800", hint: spendHint(17.65, 2380) },
        { label: "Leads", value: "77", delta: delta(-21.43, "more-is-better"), hint: "vs 98" },
        { label: "Cost per lead", value: "₹36.36", delta: delta(49.69, "less-is-better"), hint: "vs ₹24.29" },
        { label: "Link CTR", value: "2.50%", delta: delta(-13.19, "more-is-better"), hint: "vs 2.88%" },
      ],
    },
    {
      type: "chart",
      kind: "bar",
      title: "Leads by campaign",
      xKey: "campaign",
      series: [
        { key: "current", label: "This week" },
        { key: "previous", label: "Previous week" },
      ],
      data: CAMPAIGNS.map((campaign) => ({ campaign: campaign.shortName, current: campaign.current.leads, previous: campaign.previous.leads })),
    },
    {
      type: "table",
      title: "Campaign by campaign",
      columns: [
        { key: "name", label: "Campaign", strong: true },
        { key: "spend", label: "Spend", numeric: true, align: "end" },
        { key: "leads", label: "Leads", numeric: true, align: "end" },
        { key: "cpl", label: "Cost per lead", numeric: true, align: "end" },
        { key: "linkCtr", label: "Link CTR", numeric: true, align: "end" },
      ],
      rows: CAMPAIGNS.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        spend: rupees(campaign.current.spend),
        leads: campaign.current.leads,
        cpl: campaign.current.costPerLead === null ? "Unavailable" : rupees(campaign.current.costPerLead),
        linkCtr: `${campaign.current.linkCtr.toFixed(2)}%`,
      })),
      stack: { title: ["name"], trailing: { key: "spend" }, meta: ["leads", "cpl", "linkCtr"] },
    },
    {
      type: "metric",
      title: "This week’s highest",
      items: [
        { label: "Most leads", value: "Diwali gift hampers", valueSize: "sm", hint: "35 leads" },
        { label: "Highest spend", value: "Custom birthday cakes", valueSize: "sm", hint: "₹840" },
        { label: "Highest link CTR", value: "Diwali gift hampers", valueSize: "sm", hint: "4.00%" },
      ],
    },
    dataNotes,
  ],
}

/** When Meta returns no supported lead action: leads and cost per lead are unknown, not zero. */
export const NO_LEADS_REVIEW: AgentOutput = {
  id: "weekly-review-no-leads",
  markdown: [
    "## Meta Ads performance review",
    `**Period:** Weekly · ${PERIOD}`,
    [
      "### Account delivery",
      "- Spend: ₹2,800",
      "- Impressions: 28,000",
      "- Clicks: 1,050",
      "- Link clicks: 700",
      "- Leads: unavailable",
      "- Link CTR: 2.50%",
      "- Cost per lead: unavailable",
    ].join("\n"),
    notesMarkdown([...DATA_NOTES, "Lead and cost-per-lead metrics are unavailable because Meta did not return a supported lead action."]),
  ].join("\n\n"),
  title: "Meta Ads performance review",
  subtitle: `Weekly · ${PERIOD} · compared with ${PREVIOUS_PERIOD}`,
  blocks: [
    {
      type: "metric",
      items: [
        { label: "Spend", value: "₹2,800", hint: spendHint(17.65, 2380) },
        { label: "Leads", value: "Unavailable", valueSize: "sm" },
        { label: "Cost per lead", value: "Unavailable", valueSize: "sm" },
        { label: "Link CTR", value: "2.50%", delta: delta(-13.19, "more-is-better"), hint: "vs 2.88%" },
      ],
    },
    {
      type: "table",
      title: "Campaign by campaign",
      columns: [
        { key: "name", label: "Campaign", strong: true },
        { key: "spend", label: "Spend", numeric: true, align: "end" },
        { key: "clicks", label: "Clicks", numeric: true, align: "end" },
        { key: "linkCtr", label: "Link CTR", numeric: true, align: "end" },
      ],
      rows: CAMPAIGNS.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        spend: rupees(campaign.current.spend),
        clicks: campaign.current.clicks,
        linkCtr: `${campaign.current.linkCtr.toFixed(2)}%`,
      })),
      stack: { title: ["name"], trailing: { key: "spend" }, meta: ["clicks", "linkCtr"] },
    },
    {
      type: "text",
      title: "Data notes",
      markdown: [...DATA_NOTES, "Lead and cost-per-lead metrics are unavailable because Meta did not return a supported lead action."].map((note) => `- ${note}`).join("\n"),
    },
  ],
}

export function campaignReview(campaign: Campaign): AgentOutput {
  const { current, previous, change } = campaign
  return {
    id: `review-${campaign.id}`,
    markdown: [`## ${campaign.name}`, `**Period:** Weekly · ${PERIOD}`, campaignMarkdown(campaign), notesMarkdown(DATA_NOTES)].join("\n\n"),
    title: campaign.name,
    subtitle: `Weekly · ${PERIOD} · compared with ${PREVIOUS_PERIOD}`,
    blocks: [
      {
        type: "metric",
        items: [
          { label: "Spend", value: rupees(current.spend), hint: spendHint(change.spend, previous.spend) },
          { label: "Leads", value: String(current.leads), delta: delta(change.leads, "more-is-better"), hint: `vs ${previous.leads}` },
          {
            label: "Cost per lead",
            value: current.costPerLead === null ? "Unavailable" : rupees(current.costPerLead),
            valueSize: current.costPerLead === null ? "sm" : undefined,
            delta: delta(change.costPerLead, "less-is-better"),
            hint: previous.costPerLead === null ? undefined : `vs ${rupees(previous.costPerLead)}`,
          },
          { label: "Link CTR", value: `${current.linkCtr.toFixed(2)}%`, delta: delta(change.linkCtr, "more-is-better"), hint: `vs ${previous.linkCtr.toFixed(2)}%` },
        ],
      },
      {
        type: "table",
        title: "Delivery",
        columns: [
          { key: "metric", label: "Metric", strong: true },
          { key: "current", label: "This week", numeric: true, align: "end" },
          { key: "previous", label: "Previous week", numeric: true, align: "end" },
        ],
        rows: [
          { id: "impressions", metric: "Impressions", current: current.impressions.toLocaleString("en-IN"), previous: `vs ${previous.impressions.toLocaleString("en-IN")}` },
          { id: "clicks", metric: "Clicks", current: current.clicks, previous: `vs ${previous.clicks}` },
          { id: "link-clicks", metric: "Link clicks", current: current.linkClicks, previous: `vs ${previous.linkClicks}` },
          { id: "ctr", metric: "CTR (all clicks)", current: `${current.ctr.toFixed(2)}%`, previous: `vs ${previous.ctr.toFixed(2)}%` },
          { id: "cpc", metric: "Cost per click (all clicks)", current: rupees(current.cpc), previous: `vs ${rupees(previous.cpc)}` },
        ],
        stack: { title: ["metric"], trailing: { key: "current" }, meta: ["previous"] },
      },
      dataNotes,
    ],
  }
}

export const CAMPAIGN_LIST: AgentOutput = {
  id: "campaign-list",
  markdown: [
    "## Your campaigns",
    "The Crumb Company Ads · Meta account in INR, Asia/Kolkata",
    CAMPAIGNS.map((campaign) => `- **${campaign.name}**: leads objective, active`).join("\n"),
  ].join("\n\n"),
  title: "Your campaigns",
  subtitle: "The Crumb Company Ads · Meta account in INR, Asia/Kolkata",
  blocks: [
    {
      type: "table",
      columns: [
        { key: "name", label: "Campaign", strong: true },
        { key: "objective", label: "Objective" },
        { key: "status", label: "Status", align: "end" },
      ],
      rows: CAMPAIGNS.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        objective: "Leads",
        status: { text: "Active", tone: "success", chip: true },
      })),
      stack: { title: ["name"], trailing: { key: "status" }, meta: ["objective"] },
    },
  ],
}

// 30 days to 1 Nov: 23 days at ₹80 and 4 leads, then 7 at ₹100 and 5 leads.
const HAMPERS_DAILY = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(2026, 9, 3 + index)
  const recent = index >= 23
  return {
    day: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    leads: recent ? 5 : 4,
    spend: recent ? 100 : 80,
  }
})

export const HAMPERS_TREND: AgentOutput = {
  id: "hampers-trend",
  markdown: [
    "## Diwali gift hampers, daily",
    "**Period:** 3 Oct – 1 Nov 2026",
    ["- Spend: ₹2,540", "- Leads: 127", "- Clicks: 1,500", "- Link clicks: 1,200", "- Leads per day: 4 from 3 to 25 Oct, then 5 from 26 Oct to 1 Nov"].join("\n"),
    notesMarkdown(DATA_NOTES),
  ].join("\n\n"),
  title: "Diwali gift hampers, daily",
  subtitle: "3 Oct – 1 Nov 2026",
  blocks: [
    {
      type: "metric",
      items: [
        { label: "Spend", value: "₹2,540" },
        { label: "Leads", value: "127" },
        { label: "Clicks", value: "1,500" },
        { label: "Link clicks", value: "1,200" },
      ],
    },
    {
      type: "chart",
      kind: "line",
      title: "Leads per day",
      xKey: "day",
      series: [{ key: "leads", label: "Leads" }],
      data: HAMPERS_DAILY,
    },
    dataNotes,
  ],
}
