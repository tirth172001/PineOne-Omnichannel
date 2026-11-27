import { notFound } from "next/navigation"

import { AgentDetailPage } from "@/components/agents/agent-detail-page"
import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { getMarketplaceAgent } from "@/lib/agents/catalog"

type AgentDetailRouteProps = {
  params: Promise<{ agentId: string }>
}

export default async function AgentDetailRoute({ params }: AgentDetailRouteProps) {
  const { agentId } = await params
  const agent = getMarketplaceAgent(agentId)

  if (!agent) {
    notFound()
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            <AgentDetailPage agent={agent} />
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}
