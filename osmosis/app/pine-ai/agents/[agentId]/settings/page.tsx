import { notFound } from "next/navigation"

import { AgentManage, AgentManageHeader } from "@/components/agents/operations/agent-manage"
import { AppPage } from "@/components/home/app-page"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import { getMarketplaceAgent } from "@/lib/agents/catalog"

// Only the Chargeback Agent can be managed so far; other agents follow.
const MANAGEABLE_AGENTS = new Set([CHARGEBACK_AGENT_ID])

export default async function AgentSettingsRoute({ params }: { params: Promise<{ agentId: string }> }) {
  const { agentId } = await params
  const agent = getMarketplaceAgent(agentId)
  if (!agent || !MANAGEABLE_AGENTS.has(agentId)) notFound()

  return (
    <AppPage header={<AgentManageHeader agent={agent} />}>
      <AgentManage agent={agent} />
    </AppPage>
  )
}
