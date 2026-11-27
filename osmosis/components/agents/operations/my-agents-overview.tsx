"use client"

import * as React from "react"
import Link from "next/link"

import { AgentThumbnail } from "@/components/agents/agent-marketplace-card"
import { statusTone } from "@/components/agents/operations/agent-manage"
import {
  useAgentState,
  type AgentStatus,
} from "@/components/agents/operations/agent-state-store"
import { usePendingApprovals } from "@/components/agents/operations/approvals-store"
import {
  OPS_CARD,
  OpsSectionHeader,
  StatusPill,
} from "@/components/agents/operations/ops-ui"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { getMarketplaceAgent } from "@/lib/agents/catalog"
import { MY_AGENTS, type MyAgent } from "@/lib/agents/agent-operations"
import { MagnifyingGlass } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// My agents: the agents the merchant has set up. Each card carries what's
// waiting on the merchant and opens the agent's chat, where those actions are.

function MyAgentCard({
  myAgent,
  status,
}: {
  myAgent: MyAgent
  status: AgentStatus
}) {
  const agent = getMarketplaceAgent(myAgent.id)
  const approvals = usePendingApprovals(myAgent.id)
  if (!agent) return null
  return (
    <Link
      href={myAgent.href}
      className={cn(
        OPS_CARD,
        "group flex gap-3 p-3 transition-colors hover:bg-muted/30"
      )}
    >
      <AgentThumbnail
        agentId={agent.id}
        className="size-[78px] rounded-lg"
        iconClassName="size-7"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-base leading-6 font-medium text-card-foreground group-hover:underline">
            {agent.name}
          </p>
          <StatusPill tone={statusTone(status)}>{status}</StatusPill>
        </div>
        <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">
          {agent.cardDescription}
        </p>
        {/* What's waiting lives on the card; opening it lands in the
            agent's chat, which starts with these actions. */}
        {approvals.length > 0 ? (
          <div className="mt-auto flex min-w-0 items-center gap-2 pt-1">
            <StatusPill tone="warning">{approvals.length} waiting</StatusPill>
            <span className="min-w-0 truncate text-sm leading-5 text-foreground">
              {approvals[0].title}
              {approvals.length > 1 ? (
                <span className="text-muted-foreground"> + {approvals.length - 1} more</span>
              ) : null}
            </span>
          </div>
        ) : null}
      </div>
    </Link>
  )
}

export function MyAgentsOverview() {
  const [query, setQuery] = React.useState("")
  const { installed } = useAgentState()
  const normalized = query.trim().toLowerCase()
  // Only agents still set up; uninstalling one removes its card.
  const agents = MY_AGENTS.filter((myAgent) => {
    const agent = getMarketplaceAgent(myAgent.id)
    return (
      agent &&
      installed[myAgent.id] &&
      (!normalized ||
        `${agent.name} ${agent.cardDescription}`
          .toLowerCase()
          .includes(normalized))
    )
  })

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-5">
        <OpsSectionHeader
          title="My agents"
          actions={
            <InputGroup className="h-8 w-full bg-card sm:w-[268px]">
              <InputGroupAddon align="inline-start">
                <MagnifyingGlass />
              </InputGroupAddon>
              <InputGroupInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search agents"
                aria-label="Search my agents"
              />
            </InputGroup>
          }
        />
        {agents.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {normalized
              ? `No agents match “${query.trim()}”.`
              : "No agents set up yet. Find one in Discover agents."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {agents.map((myAgent) => (
              <MyAgentCard
                key={myAgent.id}
                myAgent={myAgent}
                status={installed[myAgent.id].status}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
