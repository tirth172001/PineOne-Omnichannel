"use client"

import * as React from "react"
import Link from "next/link"

import { HalftoneBackdrop } from "@/components/agents/halftone-backdrop"
import { PreviewChat } from "@/components/agents/preview-fan"
import { AgentHeroActions, AgentHeroTags } from "@/components/agents/agent-detail-page"
import { AgentMarketplaceCard } from "@/components/agents/agent-marketplace-card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AGENT_OF_THE_WEEK_ID,
  MARKETPLACE_AGENTS,
  getMarketplaceAgent,
  type AgentCategory,
  type MarketplaceAgent,
} from "@/lib/agents/catalog"
import { MagnifyingGlass } from "@/lib/reicon"

// "Discover agents" view from the Agent marketplace Figma (node 92:3253).

type MarketplaceFilter = "all" | "recommended" | AgentCategory

const FILTERS: { value: MarketplaceFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "recommended", label: "Recommended" },
  { value: "payments", label: "Payments" },
  { value: "sales", label: "Sales" },
]

function AgentGridSection({ title, agents }: { title: string; agents: MarketplaceAgent[] }) {
  if (agents.length === 0) return null
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
        {agents.map((agent) => (
          <AgentMarketplaceCard key={agent.id} agent={agent} />
        ))}
      </div>
    </section>
  )
}

function AgentOfTheWeekHero({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="relative isolate w-full overflow-hidden rounded-xl">
      <HalftoneBackdrop agentId={agent.id} />
      <span className="absolute top-0 left-0 z-20 rounded-br-xl bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
        Agent of the week
      </span>
      <div className="relative z-10 flex flex-col gap-6 bg-gradient-to-r from-black/35 via-transparent to-transparent px-5 pt-12 pb-5 text-white sm:gap-8 sm:px-10 sm:pb-8 lg:min-h-[280px] lg:justify-center">
        <div className="flex max-w-lg flex-col gap-4">
          <AgentHeroTags agent={agent} />
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            <Link href={`/pine-ai/agents/${agent.id}`} className="hover:underline">
              {agent.name}
            </Link>
          </h2>
          <p className="text-sm text-white/90 sm:text-base">{agent.cardDescription}</p>
          <AgentHeroActions agent={agent} />
        </div>

        {/* Preview of the agent's messages as chat bubbles; phones show the
            opening exchange so the banner stays under a screen tall. */}
        <div className="flex flex-col lg:absolute lg:top-1/2 lg:right-10 lg:-translate-y-1/2 lg:items-end">
          <PreviewChat agent={agent} className="max-sm:[&>p:nth-child(n+3)]:hidden" />
        </div>
      </div>
    </div>
  )
}

function AgentMarketplace() {
  const [filter, setFilter] = React.useState<MarketplaceFilter>("all")
  const [query, setQuery] = React.useState("")
  const searchRef = React.useRef<HTMLInputElement>(null)
  const featuredAgent = getMarketplaceAgent(AGENT_OF_THE_WEEK_ID)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const normalizedQuery = query.trim().toLowerCase()
  const matchesQuery = (agent: MarketplaceAgent) =>
    !normalizedQuery ||
    `${agent.name} ${agent.cardDescription}`.toLowerCase().includes(normalizedQuery)

  const visible = MARKETPLACE_AGENTS.filter(matchesQuery)
  const filterLabel = FILTERS.find((item) => item.value === filter)?.label ?? ""

  let sections: { title: string; agents: MarketplaceAgent[] }[]
  if (normalizedQuery) {
    sections = [{ title: `Results for “${query.trim()}”`, agents: visible }]
  } else if (filter === "all") {
    sections = [
      { title: "Recommended for your business", agents: visible.filter((a) => a.section === "recommended") },
      { title: "Featured", agents: visible.filter((a) => a.section === "featured") },
    ]
  } else if (filter === "recommended") {
    sections = [{ title: "Recommended for your business", agents: visible.filter((a) => a.section === "recommended") }]
  } else {
    sections = [{ title: filterLabel, agents: visible.filter((a) => a.categories.includes(filter)) }]
  }
  const isEmpty = sections.every((section) => section.agents.length === 0)

  return (
    <div className="flex flex-col gap-8">
      {/* Agent of the week stays above the tabs whichever filter is picked. */}
      {featuredAgent && !normalizedQuery ? (
        <AgentOfTheWeekHero agent={featuredAgent} />
      ) : null}

      {/* Phones: search on top, the filter tabs on the divider below it. */}
      <div className="flex flex-col-reverse gap-3 border-b border-border sm:flex-row sm:items-end sm:justify-between">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as MarketplaceFilter)} className="min-w-0 gap-0">
          <TabsList variant="line" className="h-auto max-w-full justify-start gap-4 overflow-x-auto bg-transparent p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((item) => (
              <TabsTrigger key={item.value} value={item.value} variant="line" className="text-sm font-medium">
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <InputGroup className="h-10 w-full bg-card sm:mb-2 sm:h-9 sm:w-[331px]">
          <InputGroupAddon align="inline-start">
            <MagnifyingGlass />
          </InputGroupAddon>
          <InputGroupInput
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search agents"
            aria-label="Search agents"
          />
          <InputGroupAddon align="inline-end">
            <kbd className="hidden rounded-md bg-muted px-1.5 py-0.5 font-sans text-xs font-medium text-muted-foreground sm:inline">
              ⌘F
            </kbd>
          </InputGroupAddon>
        </InputGroup>
      </div>

      {isEmpty ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No agents match “{query.trim()}”.
        </p>
      ) : (
        sections.map((section) => (
          <AgentGridSection key={section.title} title={section.title} agents={section.agents} />
        ))
      )}
    </div>
  )
}

export { AgentMarketplace }
