import { notFound } from "next/navigation"

import { AgentDetailPage } from "@/components/agents/agent-detail-page"
import { getMarketplaceAgent } from "@/lib/agents/catalog"

export default function LocalAdsAgentPage() {
  const agent = getMarketplaceAgent("local-ads")
  if (!agent) notFound()
  return <AgentDetailPage agent={agent} />
}
