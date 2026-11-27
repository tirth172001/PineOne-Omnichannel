import { notFound } from "next/navigation"

import { AgentSetupWizard } from "@/components/agents/operations/agent-setup-wizard"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import { getMarketplaceAgent } from "@/lib/agents/catalog"

// Only the Chargeback Agent has a setup flow so far; other agents follow.
const AGENTS_WITH_SETUP = new Set([CHARGEBACK_AGENT_ID])

export default async function AgentSetupRoute({ params }: { params: Promise<{ agentId: string }> }) {
  const { agentId } = await params
  const agent = getMarketplaceAgent(agentId)
  if (!agent || !AGENTS_WITH_SETUP.has(agentId)) notFound()

  return <AgentSetupWizard agent={agent} />
}
