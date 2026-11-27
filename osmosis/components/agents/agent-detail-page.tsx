"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { HalftoneBackdrop } from "@/components/agents/halftone-backdrop"
import { useInstalledAgent } from "@/components/agents/operations/agent-state-store"
import { PreviewFan } from "@/components/agents/preview-fan"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import {
  MobileSubpageHeader,
  PageHeader,
  PageHeaderDivider,
  PageHeaderMeta,
} from "@/components/home/page-header"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  AGENT_CATEGORY_LABELS,
  getAgentLaunchHref,
  type AgentConnector,
  type AgentDetailIcon,
  type MarketplaceAgent,
} from "@/lib/agents/catalog"
import {
  ArrowLeft,
  CalendarTick,
  Link2,
  MagicStar,
  TrendUp,
  ChartSuccess,
  ChartLineUp,
  Check,
  ChevronDownIcon,
  CurrencyInr,
  DocumentText,
  FolderOpen,
  MessageCircle,
  MessageSearch,
  Play,
  SearchStatus,
  SendSquare,
  ShieldTick,
  Star,
  UserTick,
  Users,
} from "@/lib/reicon"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import type { Icon } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Agent detail page from the "Agent marketplace" Figma file (node 106:8130).
// Layout: hero, then a main column (about, capabilities, steps, stats, FAQs,
// reviews) beside a connectors and categories sidebar.

const STAT_TONES = {
  sky: "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  amber: "bg-amber-100 text-amber-500 dark:bg-amber-500/15 dark:text-amber-300",
  pink: "bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300",
  rose: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
  muted: "bg-muted text-muted-foreground",
} as const

const DETAIL_ICONS: Record<AgentDetailIcon, Icon> = {
  "message-search": MessageSearch,
  "search-status": SearchStatus,
  "folder-open": FolderOpen,
  "document-text": DocumentText,
  "shield-tick": ShieldTick,
  "user-tick": UserTick,
  "send-square": SendSquare,
  "calendar-tick": CalendarTick,
  "chart-success": ChartSuccess,
  link: Link2,
  "magic-star": MagicStar,
  "trend-up": TrendUp,
}

function IconChip({
  tone,
  size = "sm",
  children,
}: {
  tone: keyof typeof STAT_TONES
  size?: "sm" | "md"
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        size === "md" ? "size-8 [&_svg]:size-4" : "size-5 [&_svg]:size-3",
        STAT_TONES[tone]
      )}
    >
      {children}
    </span>
  )
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-semibold text-foreground">{children}</h2>
}

function Stars({
  rating,
  size = "md",
}: {
  rating: number
  size?: "sm" | "md"
}) {
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          weight="fill"
          className={cn(
            size === "sm" ? "size-3" : "size-4",
            value <= rating
              ? "text-amber-500 dark:text-amber-300"
              : "text-muted-foreground/30"
          )}
        />
      ))}
    </span>
  )
}

function ConnectorRow({ connector }: { connector: AgentConnector }) {
  return (
    // Icon sized to the title's line height (20px), name only.
    <div className="flex items-center gap-3 py-3">
      {connector.logo ? (
        <Image
          src={connector.logo}
          alt=""
          width={20}
          height={20}
          unoptimized
          className="size-5 shrink-0 rounded-md object-cover"
        />
      ) : (
        <span className="grid size-5 shrink-0 place-items-center rounded-md border border-border bg-card text-[10px] font-semibold text-foreground">
          {connector.name.slice(0, 1)}
        </span>
      )}
      <p className="min-w-0 truncate text-sm leading-5 font-medium text-foreground">{connector.name}</p>
    </div>
  )
}

// "hero" sits on the artwork (white buttons); "bar" is the phone action bar
// pinned to the bottom of the page (solid primary buttons).
function InstallMenu({ agent, tone = "hero" }: { agent: MarketplaceAgent; tone?: "hero" | "bar" }) {
  const router = useRouter()
  const bar = tone === "bar"
  const primaryClass = bar
    ? "h-11 min-w-0 flex-1 rounded-xl px-3 text-sm"
    : "border-white bg-white text-foreground hover:bg-white/90"
  const launchHref = getAgentLaunchHref(agent)
  // The Chargeback Agent has a real setup flow: until it's set up the button
  // goes straight to it.
  const hasSetup = agent.id === CHARGEBACK_AGENT_ID
  const installed = useInstalledAgent(agent.id)
  if (hasSetup && !installed) {
    return (
      <Button
        type="button"
        className={primaryClass}
        onClick={() => router.push(`/pine-ai/agents/${agent.id}/setup`)}
      >
        Set up agent
      </Button>
    )
  }
  // Once set up, the CTA opens the agent directly, with Manage agent beside
  // it rather than tucked in a menu.
  if (hasSetup) {
    return (
      <>
        <Button
          type="button"
          size="lg"
          // Larger than the default and the same width as Manage agent.
          className={bar ? "h-11 min-w-0 flex-1 rounded-xl" : "min-w-36 border-white bg-white text-foreground hover:bg-white/90"}
          onClick={() => router.push(launchHref)}
        >
          Open agent
        </Button>
        <Button
          type="button"
          variant={bar ? "outline" : "ghost"}
          size="lg"
          // Frosted like the category tags, so it reads on any artwork.
          className={bar ? "h-11 min-w-0 flex-1 rounded-xl" : "min-w-36 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 hover:text-white"}
          onClick={() => router.push(`/pine-ai/agents/${agent.id}/settings`)}
        >
          Manage agent
        </Button>
      </>
    )
  }
  const options =
    agent.kind === "app"
      ? [
          {
            label: "Start setup",
            description: "Link Google Ads and describe your business.",
            href: launchHref,
          },
          {
            label: "View campaigns",
            description: "See and manage your running ads.",
            href: `/pine-ai/agents/${agent.id}/campaigns`,
          },
        ]
      : agent.kind === "chat"
        ? [
            {
              label: "Open agent",
              description: "Start a conversation with the agent.",
              href: launchHref,
            },
            ...(agent.id === "chargeback"
              ? [
                  {
                    label: "Review open chargebacks",
                    description: "Jump straight to the newest case.",
                    href: `${launchHref}?start=review`,
                  },
                ]
              : []),
          ]
        : [
            {
              label: "Configure task",
              description: "Choose stores, schedule and alerts.",
              href: launchHref,
            },
            {
              label: "View scheduled tasks",
              description: "See tasks you already run.",
              href: "/pine-ai?view=scheduled-tasks",
            },
          ]

  // The phone bar shows both choices as buttons side by side instead of a menu.
  if (bar) {
    return (
      <>
        {options.map((option, index) => (
          <Button
            key={option.label}
            type="button"
            variant={index === 0 ? "default" : "outline"}
            className={primaryClass}
            onClick={() => router.push(option.href)}
          >
            <span className="truncate">{option.label}</span>
          </Button>
        ))}
      </>
    )
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            className={primaryClass}
          >
            Set up agent
            <ChevronDownIcon data-icon="inline-end" />
          </Button>
        }
      />
      <PopoverContent align="end" className="w-64 gap-1 p-1">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className="flex flex-col items-start gap-0.5 rounded-md px-3 py-2 text-left hover:bg-muted"
            onClick={() => router.push(option.href)}
          >
            <span className="text-sm font-medium text-foreground">
              {option.label}
            </span>
            <span className="text-sm text-muted-foreground">
              {option.description}
            </span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

// Category tags and the Install / Watch demo actions, shared by the agent
// page hero and the "Agent of the week" banner.
function AgentHeroTags({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="flex flex-wrap gap-2">
      {agent.categories.map((category) => (
        <span
          key={category}
          className="inline-flex h-6 items-center rounded-full bg-white/15 px-2.5 text-xs font-medium text-white backdrop-blur-sm"
        >
          {AGENT_CATEGORY_LABELS[category]}
        </span>
      ))}
    </div>
  )
}

function AgentHeroActions({ agent, className }: { agent: MarketplaceAgent; className?: string }) {
  // Once the Chargeback Agent is set up, the demo has done its job.
  const isSetUp =
    Boolean(useInstalledAgent(agent.id)) && agent.id === CHARGEBACK_AGENT_ID
  return (
    <div className={cn("flex flex-wrap gap-3 pt-2", className)}>
      <InstallMenu agent={agent} />
      {isSetUp ? null : (
        <Button
          type="button"
          variant="outline"
          className="border-white/80 bg-transparent text-white hover:bg-white/10 hover:text-white"
          onClick={() =>
            toast("A demo video isn’t available in this prototype yet")
          }
        >
          Watch demo
          <Play weight="fill" data-icon="inline-end" />
        </Button>
      )}
    </div>
  )
}

function AgentHero({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="relative isolate w-full overflow-hidden rounded-xl">
      <HalftoneBackdrop agentId={agent.id} />
      <div className="relative z-10 flex flex-col gap-6 bg-gradient-to-r from-black/35 via-transparent to-transparent p-5 text-white sm:gap-8 sm:px-10 sm:py-8 lg:flex-row lg:justify-between">
        <div className="flex max-w-lg flex-col gap-3 sm:gap-4">
          <AgentHeroTags agent={agent} />
          <h2 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-4xl">
            {agent.name}
          </h2>
          <p className="text-sm text-white/75">{agent.detail.tagline}</p>
          {/* On phones these live in the action bar pinned to the bottom. */}
          <AgentHeroActions agent={agent} className="hidden lg:flex" />
        </div>

        {/* On large screens the fan is taken out of the flow so the banner
            height follows the left column; the artwork crops the cards. */}
        {/* Hidden on phones, where the banner is just the title and tagline. */}
        <div className="hidden flex-col items-center gap-6 lg:absolute lg:right-10 lg:bottom-0 lg:flex lg:translate-y-[12%] lg:items-end">
          <PreviewFan agent={agent} />
        </div>
      </div>
    </div>
  )
}

function AgentStats({ agent }: { agent: MarketplaceAgent }) {
  const stats = [
    {
      label: "Rating",
      value: `${agent.rating}/5 (${agent.reviewCount})`,
      icon: <Star weight="fill" />,
      tone: "amber" as const,
    },
    {
      label: "Active installs",
      value: `${agent.users} users`,
      icon: <Users weight="fill" />,
      tone: "pink" as const,
    },
    {
      label: "Success rate",
      value: agent.successRate,
      icon: <ChartLineUp weight="fill" />,
      tone: "rose" as const,
    },
  ]
  return (
    // One row per figure, laid out like "Connectors used" beside it.
    <dl className="flex flex-col rounded-xl border border-border px-4 py-1">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-center gap-3 py-3">
          <IconChip tone={stat.tone}>{stat.icon}</IconChip>
          <dt className="min-w-0 flex-1 truncate text-sm leading-5 text-muted-foreground">{stat.label}</dt>
          <dd className="text-sm leading-5 font-medium whitespace-nowrap text-foreground">{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

// Phones: the headline figures in one row under the banner, like an app
// store listing. "At a glance" in the sidebar covers larger screens.
function AgentStatStrip({ agent }: { agent: MarketplaceAgent }) {
  const stats = [
    { value: `${agent.rating}/5`, label: `${agent.reviewCount} reviews`, icon: <Star weight="fill" />, tone: "amber" as const },
    { value: agent.users, label: "users", icon: <Users weight="fill" />, tone: "pink" as const },
    { value: agent.successRate, label: "success rate", icon: <ChartLineUp weight="fill" />, tone: "rose" as const },
  ]
  return (
    <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border py-3 lg:hidden">
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-0 flex-col items-center gap-1 px-2 text-center">
          <dd className="flex items-center gap-1.5 text-base leading-6 font-semibold text-foreground">
            <IconChip tone={stat.tone}>{stat.icon}</IconChip>
            {stat.value}
          </dd>
          <dt className="truncate text-xs text-muted-foreground">{stat.label}</dt>
        </div>
      ))}
    </dl>
  )
}

/** Phones: the agent's actions pinned to the bottom, sharing the full width,
 * with the main action on the right. */
function AgentMobileActionBar({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex flex-row-reverse items-center gap-2 border-t border-border bg-card/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
      <InstallMenu agent={agent} tone="bar" />
    </div>
  )
}

function AgentSidebar({ agent }: { agent: MarketplaceAgent }) {
  return (
    <aside className="flex flex-col gap-8 self-start lg:sticky lg:top-4">
      <section className="hidden flex-col gap-4 lg:flex">
        <SectionHeading>At a glance</SectionHeading>
        <AgentStats agent={agent} />
      </section>
      <section className="flex flex-col gap-4">
        <SectionHeading>Connectors used</SectionHeading>
        <div className="flex flex-col rounded-xl border border-border px-4 py-1">
          {agent.detail.connectors.map((connector) => (
            <ConnectorRow key={connector.name} connector={connector} />
          ))}
        </div>
      </section>
    </aside>
  )
}

function AgentDetailPage({ agent }: { agent: MarketplaceAgent }) {
  const router = useRouter()
  const { detail } = agent

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
      <div className="shrink-0 border-b border-muted">
        <MobileSubpageHeader
          title={agent.name}
          onBack={() => router.push("/pine-ai?view=tasks")}
          backLabel="Back to Discover agents"
          guideLabel={agent.name}
        />
        <PageHeader
          className="hidden lg:flex"
          eyebrow={
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="-ml-1.5 hidden rounded-full text-foreground lg:inline-flex"
                onClick={() => router.push("/pine-ai?view=tasks")}
                aria-label="Back to Discover agents"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <PageBreadcrumbs
                items={[
                  { label: "Discover agents", href: "/pine-ai?view=tasks" },
                  { label: agent.name },
                ]}
                className="min-w-0 text-sm"
              />
            </nav>
          }
          title={agent.name}
          guideLabel={agent.name}
          meta={
            <>
              <PageHeaderMeta icon={<Users />}>
                {agent.users} users
              </PageHeaderMeta>
              <PageHeaderDivider />
              <PageHeaderMeta icon={<Star />}>
                {agent.rating}/5 ({agent.reviewCount} reviews)
              </PageHeaderMeta>
              <PageHeaderDivider />
              <PageHeaderMeta icon={<CurrencyInr />}>
                {agent.pricingLabel}
              </PageHeaderMeta>
            </>
          }
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex w-full flex-col gap-6 p-4 pb-32 sm:p-5 sm:pb-32 lg:gap-8 lg:pb-12">
          <AgentHero agent={agent} />
          <AgentStatStrip agent={agent} />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-12">
            <div className="flex min-w-0 flex-col gap-10">
              {/* Nothing on the page is smaller than 14px. */}
              <section className="flex flex-col gap-2">
                <SectionHeading>What is this agent?</SectionHeading>
                <p className="text-sm leading-6 text-muted-foreground">{detail.about}</p>
              </section>

              <section className="flex flex-col gap-4">
                <SectionHeading>What this agent does</SectionHeading>
                <div className="flex flex-col gap-6">
                  {detail.capabilities.map((capability) => {
                    return (
                      <React.Fragment key={capability.title}>
                        <div className="flex gap-3.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-foreground">
                            <Check className="size-4" />
                          </span>
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <p className="text-sm font-medium text-foreground">
                              {capability.title}
                            </p>
                            <p className="text-sm leading-6 text-muted-foreground">
                              {capability.description}
                            </p>
                          </div>
                        </div>
                      </React.Fragment>
                    )
                  })}
                </div>
              </section>

              <section className="flex flex-col gap-4">
                <SectionHeading>How it works</SectionHeading>
                {/* A plain vertical list, so any number of steps fits. */}
                <ol className="flex flex-col gap-5">
                  {detail.steps.map((step) => {
                    const StepIcon = step.icon
                      ? DETAIL_ICONS[step.icon]
                      : MessageCircle
                    return (
                      <li key={step.title} className="flex gap-3.5">
                        {/* Round container with a line icon. */}
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground">
                          <StepIcon className="size-[18px]" />
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                          <p className="text-sm font-medium text-foreground">
                            {step.title}
                          </p>
                          <p className="text-sm leading-6 text-muted-foreground">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>

              <section className="flex flex-col gap-2">
                <SectionHeading>Frequently asked questions</SectionHeading>
                <Accordion defaultValue={[detail.faqs[0]?.question]}>
                  {detail.faqs.map((faq) => (
                    <AccordionItem
                      key={faq.question}
                      value={faq.question}
                      className="border-border"
                    >
                      <AccordionTrigger className="w-full py-4 text-sm font-medium hover:no-underline">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent>
                        <p className="pb-4 text-sm leading-6 text-muted-foreground">
                          {faq.answer}
                        </p>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>

              <section className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <SectionHeading>Reviews</SectionHeading>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        toast(
                          "All reviews aren’t available in this prototype yet"
                        )
                      }
                    >
                      View all reviews
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className="text-base font-semibold text-foreground">
                        {agent.rating}
                      </span>
                      <Stars rating={agent.rating} />
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {agent.reviewCount} reviews
                    </span>
                  </div>
                </div>
                {detail.reviews.map((review) => (
                  <React.Fragment key={review.author}>
                    <article className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-4">
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-medium text-foreground">
                            {review.author
                              .split(/\s+/)
                              .map((word) => word[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </span>
                          <div className="flex flex-col gap-1">
                            <p className="text-sm font-medium text-foreground">
                              {review.author}
                            </p>
                            <p className="text-sm text-muted-foreground">
                          {review.date}
                        </p>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {review.body}
                      </p>
                    </article>
                  </React.Fragment>
                ))}
              </section>
            </div>

            <AgentSidebar agent={agent} />
          </div>
        </div>
      </div>
      <AgentMobileActionBar agent={agent} />
    </div>
  )
}

export { AgentDetailPage, AgentHeroActions, AgentHeroTags }
