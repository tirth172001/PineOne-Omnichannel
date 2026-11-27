import { Suspense } from "react"
import { notFound } from "next/navigation"

import { CampaignAnalyzerChat } from "@/components/agents/campaign-analyzer/campaign-analyzer-chat"
import { ChargebackAgentChat } from "@/components/agents/chargeback/chargeback-agent-chat"
import { SnapshotAgentChat } from "@/components/agents/snapshot/snapshot-agent-chat"
import { SpikeAlertChat } from "@/components/agents/spike-alert/spike-alert-chat"
import { CAMPAIGN_ANALYZER_ID, SPIKE_ALERT_ID } from "@/lib/agents/agent-operations"
import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import { SNAPSHOT_AGENT_ID } from "@/lib/agents/snapshot-agent"

type AgentChatPageProps = {
  params: Promise<{ agentId: string }>
}

const AGENT_CHATS: Record<string, () => React.ReactNode> = {
  [CHARGEBACK_AGENT_ID]: () => <ChargebackAgentChat />,
  [SNAPSHOT_AGENT_ID]: () => <SnapshotAgentChat />,
  [SPIKE_ALERT_ID]: () => <SpikeAlertChat />,
  [CAMPAIGN_ANALYZER_ID]: () => <CampaignAnalyzerChat />,
}

export default async function AgentChatPage({ params }: AgentChatPageProps) {
  const { agentId } = await params
  const renderChat = AGENT_CHATS[agentId]

  if (!renderChat) {
    notFound()
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            {/* The chat reads ?start= to open a flow directly. */}
            <Suspense>{renderChat()}</Suspense>
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}
