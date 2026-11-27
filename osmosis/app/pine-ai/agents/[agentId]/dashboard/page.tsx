import { redirect } from "next/navigation"

// The agent dashboard was folded into the agent's chat; old links land there.
export default async function AgentDashboardRoute({ params }: { params: Promise<{ agentId: string }> }) {
  const { agentId } = await params
  redirect(`/pine-ai/agents/${agentId}/chat`)
}
