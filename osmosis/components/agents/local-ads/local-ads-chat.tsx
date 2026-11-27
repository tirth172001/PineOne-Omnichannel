"use client"

import * as React from "react"

import { AgentConversation, ConversationMenu, type ConversationMessage } from "@/components/agents/agent-conversation"
import { resolveApprovals } from "@/components/agents/operations/approvals-store"
import { LOCAL_ADS_ID } from "@/lib/agents/agent-operations"
import { OUTPUT_SAMPLES } from "@/lib/outputs/samples"
import type { AgentOutput } from "@/lib/outputs/types"
import { ChartBar, Plus, Target } from "@/lib/reicon"

// Market Agent in its chat: weekly campaign updates and drafts arrive as
// messages, and each opens in full in the side panel. The full campaign
// screens stay reachable from the header menu.

const AGENT = {
  id: LOCAL_ADS_ID,
  name: "Market Agent",
  title: "Ads that bring people to your store",
  intro: "Weekly updates on your Google Ads, and new campaigns when you want them.",
  imageSrc: "",
  imageTintClassName: "",
}

const CAMPAIGN_REPORT: AgentOutput = {
  ...(OUTPUT_SAMPLES.find((sample) => sample.id === "campaign")?.output as AgentOutput),
  id: "ads-week-1",
  // The panel shows the report; its buttons become chat suggestions instead.
  actions: undefined,
}

const DRAFT_CAMPAIGN: AgentOutput = {
  id: "ads-draft-weekend",
  title: "Draft · Weekend footfall push",
  subtitle: "Demand Gen · 3 km around Koramangala · 7 days",
  badge: "Draft",
  blocks: [
    {
      type: "metric",
      items: [
        { label: "Daily budget", value: "₹1,000" },
        { label: "Expected visits", value: "120–160", hint: "over 7 days" },
        { label: "Cost per visit", value: "~₹55" },
      ],
    },
    {
      type: "media",
      title: "Creatives",
      items: [
        { src: "/agents/local-ads/creative-banner.jpg", alt: "Weekend offer banner", caption: "Weekend offer" },
        { src: "/agents/local-ads/creative-discount.jpg", alt: "Discount creative", caption: "10% off this weekend" },
        { src: "/agents/local-ads/creative-minimal.jpg", alt: "Store front", caption: "Visit us in Koramangala" },
      ],
    },
    {
      type: "list",
      title: "Headlines",
      items: [
        { title: "Fresh bakes, all weekend" },
        { title: "10% off in store this Saturday and Sunday" },
        { title: "Gift hampers ready to pick up in Koramangala" },
      ],
    },
  ],
}

const CHIPS = ["Raise the budget to ₹2,000", "Create a new campaign", "Pause the campaign"]

const INITIAL: ConversationMessage[] = [
  { id: "ads-divider-launch", role: "divider", text: "Mon 5 Oct · Campaign launched" },
  {
    id: "ads-launch",
    role: "agent",
    text: "**Diwali Gift Hampers** is live: Demand Gen around HSR Layout at ₹1,500 a day. I’ll send you an update every Monday.",
  },
  { id: "ads-divider-week", role: "divider", text: "Today · Weekly update" },
  {
    id: "ads-week",
    role: "agent",
    text: "Good first week: **214 store visits**, 31% more than the week before, and each visit cost ₹49. At this pace the budget runs out on Thursday.",
    output: CAMPAIGN_REPORT,
  },
  { id: "ads-pending", role: "agent", text: "Here’s what’s waiting on you:", pending: true, chips: CHIPS },
]

export function LocalAdsChat() {
  return (
    <AgentConversation
      agent={AGENT}
      initialMessages={INITIAL}
      openOnLoad="ads-week"
      composerPlaceholder="Ask about your ads"
      starterPrompts={CHIPS}
      actionTargets={{ "ap-ads-budget": "ads-week" }}
      earlier={[{ group: "Earlier", items: ["Setting up Google Ads", "Choosing what to promote"] }]}
      meta={<span>1 campaign live · updates every Monday</span>}
      onSend={(raw, api) => {
        const text = raw.toLowerCase()
        if (/budget|raise|2,000|2000/.test(text)) {
          resolveApprovals(["ap-ads-budget"])
          api.reply(
            { text: "Done. Diwali Gift Hampers can now spend up to **₹2,000 a day**, so it runs through the weekend. I’ll tell you if visits slow down.", chips: ["Create a new campaign"] },
            { label: "Updating the budget" }
          )
          return
        }
        if (/create|new campaign|draft/.test(text)) {
          api.reply(
            {
              text: "Here’s a draft for a weekend push around Koramangala, using your best-performing creatives. It’s open on the side.",
              output: DRAFT_CAMPAIGN,
              chips: ["Launch it", "Change the budget"],
            },
            { label: "Drafting a campaign", delay: 1400 }
          )
          return
        }
        if (/launch/.test(text)) {
          api.reply({ text: "Launched **Weekend footfall push**. Google usually approves new ads within a few hours; I’ll let you know when it’s showing." })
          return
        }
        if (/pause/.test(text)) {
          api.reply({ text: "Paused **Diwali Gift Hampers**. Nothing more will be spent until you resume it.", chips: ["Resume the campaign"] })
          return
        }
        if (/resume/.test(text)) {
          api.reply({ text: "Resumed. Diwali Gift Hampers is showing again." })
          return
        }
        if (/how|doing|performance|report|visits/.test(text)) {
          api.reply({ text: "Here’s the latest for Diwali Gift Hampers.", output: { ...CAMPAIGN_REPORT, id: `ads-report-${Date.now()}` } })
          return
        }
        api.reply({ text: "I run your Google Ads and report every Monday. Ask how a campaign is doing, or ask me to draft a new one.", chips: CHIPS })
      }}
      headerActions={() => (
        <ConversationMenu
          items={[
            { label: "All campaigns", icon: <Target className="size-4 text-muted-foreground" />, href: "/pine-ai/agents/local-ads/campaigns" },
            { label: "Create campaign", icon: <Plus className="size-4 text-muted-foreground" />, href: "/pine-ai/agents/local-ads/campaigns/create" },
            // Analytics will live here; not part of this release.
            { label: "Analytics", icon: <ChartBar className="size-4" />, disabled: "Coming soon" },
          ]}
        />
      )}
    />
  )
}
