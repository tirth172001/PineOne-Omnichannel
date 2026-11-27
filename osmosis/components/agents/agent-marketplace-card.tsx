import * as React from "react"
import Link from "next/link"
import { renderToStaticMarkup } from "react-dom/server"

import { HalftoneBackdrop } from "@/components/agents/halftone-backdrop"
import type { MarketplaceAgent } from "@/lib/agents/catalog"
import {
  ArrowSwapHorizontal,
  ChartSuccess,
  Flash,
  ReceiptSearch,
  ShieldTick,
  Star,
  Target,
  TrendDown,
  Users,
} from "@/lib/reicon"
import type { Icon } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Marketplace card, based on the "Agent marketplace" Figma Product Card
// (node 92:3363) but laid out horizontally: square artwork beside the title,
// two-line description and users · rating meta row. The whole card links to
// the agent detail page.

function MetaChip({
  icon,
  tone,
  children,
}: {
  icon: React.ReactNode
  tone: "users" | "rating"
  children: React.ReactNode
}) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <span
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3",
          tone === "users"
            ? "bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300"
            : "bg-amber-100 text-amber-500 dark:bg-amber-500/15 dark:text-amber-300"
        )}
      >
        {icon}
      </span>
      {children}
    </span>
  )
}

function AgentMeta({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <MetaChip icon={<Users weight="fill" />} tone="users">
        {agent.users} users
      </MetaChip>
      <span className="text-muted-foreground/60" aria-hidden="true">
        •
      </span>
      <MetaChip icon={<Star weight="fill" />} tone="rating">
        {agent.rating}/5 ({agent.reviewCount})
      </MetaChip>
    </div>
  )
}

function PriceBadge({ price }: { price: string }) {
  return (
    <span className="inline-flex h-5 items-center rounded-full border border-white/70 bg-black/25 px-2 text-xs font-medium text-white backdrop-blur-sm">
      {price}
    </span>
  )
}

// Filled Reicon glyph shown on each agent's artwork, picked for its use case.
const AGENT_ICONS: Record<string, Icon> = {
  chargeback: ShieldTick,
  "local-ads": Target,
  "campaign-analyzer": ChartSuccess,
  daily_business_snapshot: ChartSuccess,
  payment_failure_spike_alert: Flash,
  settlement_reconciliation_recon: ArrowSwapHorizontal,
  refund_watchman: ReceiptSearch,
  low_payment_volume_alert: TrendDown,
}

// A filled icon rendered as frosted glass: the icon's shape masks a blurred,
// translucent white layer, so the artwork shows through the glyph itself.
function GlassIcon({ icon: GlyphIcon, className }: { icon: Icon; className?: string }) {
  const mask = React.useMemo(() => {
    let markup = renderToStaticMarkup(<GlyphIcon weight="fill" />).replace(/currentColor/g, "#000")
    if (!markup.includes("xmlns")) {
      markup = markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"')
    }
    return `url("data:image/svg+xml,${encodeURIComponent(markup)}")`
  }, [GlyphIcon])

  const maskStyle: React.CSSProperties = {
    maskImage: mask,
    maskSize: "contain",
    maskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskImage: mask,
    WebkitMaskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
  }

  return (
    <span aria-hidden="true" className={cn("relative block", className)}>
      <span
        className="absolute inset-0 bg-gradient-to-b from-white/75 to-white/25 backdrop-blur-md"
        style={maskStyle}
      />
    </span>
  )
}

// Small square thumbnail: the agent's halftone backdrop with its glass icon.
function AgentThumbnail({
  agentId,
  className,
  iconClassName = "size-6",
}: {
  agentId: string
  className?: string
  iconClassName?: string
}) {
  const AgentIcon = AGENT_ICONS[agentId]
  return (
    <span className={cn("relative isolate block size-12 shrink-0 overflow-hidden rounded-xl", className)}>
      <HalftoneBackdrop agentId={agentId} size="sm" />
      {AgentIcon ? (
        <span className="absolute inset-0 z-10 grid place-items-center">
          <GlassIcon icon={AgentIcon} className={iconClassName} />
        </span>
      ) : null}
    </span>
  )
}

function AgentMarketplaceCard({ agent }: { agent: MarketplaceAgent }) {
  const AgentIcon = AGENT_ICONS[agent.id]
  return (
    <Link
      href={`/pine-ai/agents/${agent.id}`}
      className="group flex min-w-0 items-center gap-4 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative isolate aspect-square w-20 shrink-0 overflow-hidden rounded-xl sm:w-24">
        <HalftoneBackdrop agentId={agent.id} size="sm" />
        {AgentIcon ? (
          <span className="absolute inset-0 z-10 grid place-items-center">
            <GlassIcon icon={AgentIcon} className="size-9" />
          </span>
        ) : null}
        <span className="pointer-events-none absolute inset-0 z-10 bg-black/0 transition-colors duration-200 group-hover:bg-black/5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold text-foreground">{agent.name}</p>
          <p className="line-clamp-2 max-w-sm text-sm text-muted-foreground">{agent.cardDescription}</p>
        </div>
        <AgentMeta agent={agent} />
      </div>
    </Link>
  )
}

export { AGENT_ICONS, AgentMarketplaceCard, AgentMeta, AgentThumbnail, GlassIcon, PriceBadge }
