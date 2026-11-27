"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "sonner"

import {
  AgentConversation,
  ConversationMenu,
  type ConversationApi,
  type ConversationMessage,
} from "@/components/agents/agent-conversation"
import type { EarlierSessions } from "@/components/agents/chargeback/chargeback-chat-chrome"
import { ConnectConsentDialog } from "@/components/agents/operations/connect-consent-dialog"
import { AgentNotSetUp } from "@/components/agents/operations/agent-manage"
import { setAgentConnected, useInstalledAgent } from "@/components/agents/operations/agent-state-store"
import {
  CAMPAIGN_ANALYZER_AGENT,
  CAMPAIGN_LIST,
  CAMPAIGNS,
  HAMPERS_TREND,
  META_CONNECTOR,
  NO_LEADS_REVIEW,
  WEEKLY_REVIEW,
  campaignReview,
} from "@/lib/agents/campaign-analyzer-agent"
import { getMarketplaceAgent } from "@/lib/agents/catalog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Check, X } from "@/lib/reicon"

// The agent's conversation: it asks for read-only Meta access first, then
// reviews the account. Replies are prototype wording: the handoff found no
// saved prompt, greeting or starter prompts for this agent, only the report.

const CHIPS = ["Show Eggless cakes HSR", "List my campaigns", "Daily trend for Diwali gift hampers"]
const CONNECT_CHIP = "Connect Meta Ads"
const REVIEW_TEXT = "Here’s last week on Meta Ads. You spent **₹2,800** and got **77 leads**, 21.43% fewer than the week before, at **₹36.36** per lead."

const EARLIER: EarlierSessions = [
  { group: "Last week", items: ["Weekly review · 19 – 25 Oct", "Corporate gifting, daily"] },
  { group: "Earlier", items: ["Weekly review · 12 – 18 Oct", "Connecting Meta Ads"] },
]

const CONNECTED_MESSAGES: ConversationMessage[] = [
  { id: "divider-review", role: "divider", text: "Weekly review · 26 Oct – 1 Nov 2026" },
  { id: "review", role: "agent", text: REVIEW_TEXT, output: WEEKLY_REVIEW, chips: CHIPS },
]

const CONNECT_MESSAGES: ConversationMessage[] = [
  {
    id: "connect",
    role: "agent",
    text: "I review your Meta Ads and show how each campaign did against the period before. To start, I need read-only access to your ad account. I can’t change your campaigns.",
    chips: [CONNECT_CHIP],
  },
]

// ?state= opens the handoff's failure and empty states, for reviewing them.
type DemoState = "expired" | "denied" | "no-campaigns" | "no-leads" | "error"

const DEMO_MESSAGES: Partial<Record<DemoState, ConversationMessage[]>> = {
  expired: [
    {
      id: "expired",
      role: "agent",
      eyebrow: { label: "Connection expired", tone: "amber" },
      text: "Meta authorization expired; reconnect this connector.",
      chips: ["Reconnect Meta Ads"],
    },
  ],
  "no-campaigns": [
    { id: "divider-review", role: "divider", text: "Weekly review · 26 Oct – 1 Nov 2026" },
    { id: "empty", role: "agent", text: "No campaign metrics were returned for these periods." },
  ],
  "no-leads": [
    { id: "divider-review", role: "divider", text: "Weekly review · 26 Oct – 1 Nov 2026" },
    {
      id: "review",
      role: "agent",
      text: "Here’s last week on Meta Ads. You spent **₹2,800**. Lead and cost-per-lead metrics are unavailable because Meta did not return a supported lead action.",
      output: NO_LEADS_REVIEW,
      chips: CHIPS,
    },
  ],
  error: [
    {
      id: "error",
      role: "agent",
      eyebrow: { label: "Review failed", tone: "red" },
      text: "Sorry, something went wrong. Please try again.",
      chips: ["Try again"],
    },
  ],
}

type ResponseFormat = "cards" | "text"

/** Switches responses between cards and plain rich text, as a fallback. */
function ResponseFormatSwitch({ value, onChange }: { value: ResponseFormat; onChange: (format: ResponseFormat) => void }) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as ResponseFormat)} className="gap-0">
      <TabsList aria-label="Response format" className="h-8 gap-1 rounded-full p-1">
        {(["cards", "text"] as const).map((format) => (
          <TabsTrigger
            key={format}
            value={format}
            className="h-6 min-h-0 rounded-full border border-transparent px-2.5 py-1 data-[active]:bg-white data-[active]:shadow-sm dark:data-[active]:bg-input/30"
          >
            {format === "cards" ? "Cards" : "Text"}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

export function CampaignAnalyzerChat() {
  const installed = useInstalledAgent(CAMPAIGN_ANALYZER_AGENT.id)
  const agent = getMarketplaceAgent(CAMPAIGN_ANALYZER_AGENT.id)
  // Connection lives in this browser, so the conversation waits for it.
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return null
  if (!installed && agent) {
    return (
      <div className="flex h-full items-center justify-center">
        <AgentNotSetUp agent={agent} />
      </div>
    )
  }
  return <CampaignAnalyzerConversation connected={Boolean(installed?.connected.includes(META_CONNECTOR.id))} />
}

function CampaignAnalyzerConversation({ connected: savedConnection }: { connected: boolean }) {
  const requested = useSearchParams().get("state") as DemoState | null
  const [demo, setDemo] = React.useState(requested)
  const connected = demo === "expired" || demo === "denied" ? false : demo ? true : savedConnection
  const [startedConnected] = React.useState(connected)
  const [consenting, setConsenting] = React.useState(false)
  const [format, setFormat] = React.useState<ResponseFormat>("cards")
  const apiRef = React.useRef<ConversationApi | null>(null)

  return (
    <>
      <AgentConversation
        agent={CAMPAIGN_ANALYZER_AGENT}
        initialMessages={(requested && DEMO_MESSAGES[requested]) ?? (startedConnected ? CONNECTED_MESSAGES : CONNECT_MESSAGES)}
        openOnLoad={startedConnected && requested !== "no-campaigns" && requested !== "error" ? "review" : undefined}
        composerPlaceholder="Ask about your Meta campaigns"
        earlier={EARLIER}
        richText={format === "text"}
        // Phones keep the title readable: the switch gets its own row above the chat.
        notice={
          <div className="flex justify-end lg:hidden">
            <ResponseFormatSwitch value={format} onChange={setFormat} />
          </div>
        }
        starterPrompts={connected ? CHIPS : [CONNECT_CHIP]}
        meta={
          connected ? (
            <span className="flex items-center gap-1.5">
              <Check className="size-4 text-muted-foreground" />
              Meta Ads · The Crumb Company Ads
            </span>
          ) : null
        }
        headerActions={() => (
          <>
            <div className="hidden lg:block">
              <ResponseFormatSwitch value={format} onChange={setFormat} />
            </div>
            {connected ? (
              <ConversationMenu
                items={[
                  {
                    label: "Disconnect Meta Ads",
                    icon: <X className="size-4 text-muted-foreground" />,
                    onSelect: () => {
                      setAgentConnected(CAMPAIGN_ANALYZER_AGENT.id, META_CONNECTOR.id, META_CONNECTOR.name, false)
                      window.location.reload()
                    },
                  },
                ]}
              />
            ) : null}
          </>
        )}
        onSend={(raw, api) => {
          const text = raw.toLowerCase()
          if (!connected) {
            if (/connect/.test(text)) {
              apiRef.current = api
              setConsenting(true)
              return
            }
            api.reply({ text: "Connect your Meta ad account first, and I’ll review it.", chips: [CONNECT_CHIP] })
            return
          }
if (/try again/.test(text)) {
  api.reply({ text: REVIEW_TEXT, output: WEEKLY_REVIEW, chips: CHIPS }, { label: "Generating the report", delay: 1400 })
  return
}
          // Read-only: the connector has ads_read and no way to change a campaign.
          if (/pause|stop|budget|bid|scale|increase|edit|change/.test(text)) {
            api.reply({
              text: "I can only read your Meta campaigns, so I can’t change one. You can do that in Meta Ads Manager.",
              chips: CHIPS,
            })
            return
          }
          if (/sales|revenue|roas|attribution/.test(text)) {
            api.reply({
              text: "This report does not calculate revenue, sales, ROAS, or payment attribution. I can show spend, clicks and leads as Meta reports them.",
              chips: CHIPS,
            })
            return
          }
          if (/daily|trend/.test(text)) {
            api.reply(
              { text: "**127 leads** on **₹2,540** over the last 30 days.", output: HAMPERS_TREND, chips: ["Show Eggless cakes HSR", "List my campaigns"] },
              { label: "Reading daily insights", delay: 1100 }
            )
            return
          }
          if (/list|campaigns|account/.test(text)) {
            api.reply({ text: "You have **4 active campaigns**, all with a leads objective.", output: CAMPAIGN_LIST, chips: CHIPS }, { label: "Reading your campaigns", delay: 900 })
            return
          }
          const campaign = CAMPAIGNS.find(({ name }) => text.includes(name.toLowerCase()))
          if (campaign) {
            const { current, previous } = campaign
            api.reply(
              {
                text: `**${campaign.name}** got **${current.leads} leads** on ${`₹${current.spend}`}, against ${previous.leads} leads on ₹${previous.spend} the week before.`,
                output: campaignReview(campaign),
                chips: CHIPS,
              },
              { label: "Generating the report", delay: 1200 }
            )
            return
          }
          if (/review|report|week|summary|performance/.test(text)) {
            api.reply({ text: "Here’s last week’s review again.", output: WEEKLY_REVIEW, chips: CHIPS }, { label: "Generating the report", delay: 1200 })
            return
          }
          api.reply({ text: "I can review a week of your Meta campaigns, list them, or show one campaign in detail.", chips: CHIPS })
        }}
      />
      <ConnectConsentDialog
        connector={consenting ? META_CONNECTOR : null}
        agentName={CAMPAIGN_ANALYZER_AGENT.name}
        signedInAs="ads@thecrumbcompany.in"
        footnote="Read only. You can disconnect any time from this chat’s menu."
        onClose={() => {
          setConsenting(false)
          apiRef.current?.reply({ text: "No problem. I can’t review your campaigns until Meta Ads is connected.", chips: [CONNECT_CHIP] })
        }}
        onAllow={(connector) => {
          setConsenting(false)
          if (demo === "denied") {
            apiRef.current?.reply(
              {
                eyebrow: { label: "Couldn’t connect", tone: "red" },
                text: "The Meta access token cannot read the selected ad account.",
                chips: ["Connect a different account"],
              },
              { label: "Checking Meta access", delay: 1000 }
            )
            return
          }
          setDemo(null)
          setAgentConnected(CAMPAIGN_ANALYZER_AGENT.id, connector.id, connector.name, true)
          toast("Meta Ads connected", { description: "The Crumb Company Ads" })
          const api = apiRef.current
          api?.append({ role: "divider", text: "Weekly review · 26 Oct – 1 Nov 2026" })
          api?.reply({ text: `Connected. ${REVIEW_TEXT}`, output: WEEKLY_REVIEW, chips: CHIPS }, { label: "Generating the report", delay: 1400 })
        }}
      />
    </>
  )
}
