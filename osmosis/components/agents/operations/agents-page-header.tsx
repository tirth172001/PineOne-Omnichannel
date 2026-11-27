"use client"

import { useAgentState } from "@/components/agents/operations/agent-state-store"
import { usePendingApprovals } from "@/components/agents/operations/approvals-store"
import { OpsSegmented } from "@/components/agents/operations/ops-ui"
import {
  MaskIcon,
  PageHeader,
  PageHeaderDivider,
  PageHeaderMeta,
} from "@/components/home/page-header"
import { MY_AGENTS } from "@/lib/agents/agent-operations"
import { Clock } from "@/lib/reicon"

// Header for Agents: the shared page header with live facts and the
// My agents / Discover agents switcher beside the title.

const TABS: { value: "my" | "discover"; label: string }[] = [
  { value: "my", label: "My agents" },
  { value: "discover", label: "Discover agents" },
]

export function AgentsPageHeader({
  tab,
  onTabChange,
}: {
  tab: "my" | "discover"
  onTabChange: (tab: "my" | "discover") => void
}) {
  const approvals = usePendingApprovals()
  const { installed } = useAgentState()
  const setUp = MY_AGENTS.filter((agent) => installed[agent.id])
  const live = setUp.filter((agent) => installed[agent.id].status === "Live").length
  return (
    <PageHeader
      title="Agents"
      badge={
        <OpsSegmented
          className="ml-2 hidden sm:flex"
          value={tab}
          onChange={onTabChange}
          options={TABS}
        />
      }
      // Phones: the switcher gets its own full-width row under the facts.
      footer={
        <OpsSegmented className="sm:hidden" stretch value={tab} onChange={onTabChange} options={TABS} />
      }
      guideLabel="Agents"
      meta={
        <>
          <PageHeaderMeta
            icon={<MaskIcon src="/pine-ai/pine-agents-outline.svg" />}
          >
            {setUp.length} agents set up · {live} live
          </PageHeaderMeta>
          <PageHeaderDivider />
          <PageHeaderMeta icon={<Clock />}>
            {approvals.length > 0
              ? `${approvals.length} action${approvals.length > 1 ? "s" : ""} waiting on you`
              : "Nothing waiting on you"}
          </PageHeaderMeta>
        </>
      }
    />
  )
}
