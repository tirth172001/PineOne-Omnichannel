"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"

import { NavTooltip } from "@/components/home/nav-tooltip"
import { SwitchMerchantDialog } from "@/components/home/switch-merchant-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  ArrowSwapHorizontal,
  ArrowsClockwise,
  Briefcase,
  CaretDown,
  ChartBar,
  ChartLineUp,
  ChatsCircle,
  DeviceMobile,
  DocumentText,
  House,
  Lightning,
  Link2 as LinkIcon,
  MagicStar,
  MapPin,
  ReceiptText,
  Storefront,
  Target,
  TrendUp,
  Upi,
  User,
  Users,
  UserTick,
  adaptIcon,
  type Icon,
} from "@/lib/reicon"
import { BillCheck, MoneyReceive, Undo, WalletUp } from "reicon-react"
import { cn } from "@/lib/utils"

/**
 * The full side panel, for merchants with every module enabled
 * (MerchantProfile.nav === "full"). Manage business and Growth Hub open in
 * place; Transactions, Settlements, Refunds and Chargebacks sit at the top level; only pages that
 * exist in the prototype link anywhere, the rest are placeholders like the
 * short nav's UPI or Reports. Settings and Sign out stay where the sidebar
 * already renders them (SettingsMenu, the footer).
 */
type FullNavNode = {
  label: string
  icon?: Icon
  iconSrc?: string
  activeIconSrc?: string
  href?: string
  /** Opens the Switch merchant modal instead of navigating. */
  switchMerchant?: boolean
  children?: FullNavNode[]
}

// The short nav's glyphs for the same pages (home-sidebar.tsx); Undo for Refunds, as in the mobile app.
const TransactionsIcon = adaptIcon(MoneyReceive)
const SettlementsIcon = adaptIcon(BillCheck)
const RefundsIcon = adaptIcon(Undo)
const ChargebacksIcon = adaptIcon(WalletUp)

const fullNav: FullNavNode[] = [
  { label: "Home", icon: House, href: "/" },
  // Top level, not grouped under Payments (user decision).
  { label: "Transactions", icon: TransactionsIcon, href: "/payments" },
  { label: "Settlements", icon: SettlementsIcon, href: "/settlements" },
  { label: "Refunds", icon: RefundsIcon },
  // The Chargeback agent, as the short nav's Chargeback shortcut.
  { label: "Chargebacks", icon: ChargebacksIcon, href: "/pine-ai/agents/chargeback/chat" },
  { label: "UPI / QR", icon: Upi },
  { label: "Reports", icon: ChartBar },
  { label: "Analytics", icon: ChartLineUp },
  { label: "Store", icon: Storefront },
  {
    label: "Manage business",
    icon: Briefcase,
    children: [
      { label: "Devices", icon: DeviceMobile },
      { label: "Stores", icon: MapPin },
      { label: "Users", icon: Users },
      { label: "Value Added Services", icon: MagicStar },
    ],
  },
  {
    label: "Growth Hub",
    icon: TrendUp,
    children: [
      {
        label: "Acquire Hub",
        children: [
          { label: "Promotions", icon: Target },
          {
            label: "Audience Manager",
            children: [
              { label: "Manage Audience", icon: User },
              { label: "Activated Audience", icon: UserTick },
            ],
          },
          { label: "Offer Management", icon: ReceiptText },
          { label: "Template", icon: DocumentText },
          { label: "Manage Connections", icon: ArrowsClockwise },
        ],
      },
      { label: "Enrich Hub", icon: Lightning },
    ],
  },
  { label: "Support", icon: ChatsCircle, href: "/support" },
  { label: "Payment Links", icon: LinkIcon },
  // Pine AI agents, as in the short nav (Guide stays on the page headers' Ask Guide).
  { label: "Agents", iconSrc: "/pine-ai/pine-agents-outline.svg", activeIconSrc: "/pine-ai/pine-agents-filled.svg", href: "/pine-ai?view=tasks" },
  // Opens the quick-switch modal (switch-merchant-dialog.tsx).
  { label: "Switch Merchant", icon: ArrowSwapHorizontal, switchMerchant: true },
  { label: "Switch Store Group", icon: ArrowSwapHorizontal },
  { label: "Switch Acquirer", icon: ArrowSwapHorizontal },
  { label: "Switch Brand", icon: ArrowSwapHorizontal },
]

function matchesHref(pathname: string, href?: string) {
  if (!href) return false
  const path = href.split("?")[0]
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`)
}

const leafHrefs = (nodes: FullNavNode[]): string[] =>
  nodes.flatMap((node) => (node.children ? leafHrefs(node.children) : node.href ? [node.href.split("?")[0]] : []))

/** The most specific match wins, so the Chargeback agent's page lights Chargebacks, not Agents. */
function isActiveHref(pathname: string, href?: string) {
  if (!matchesHref(pathname, href)) return false
  const best = leafHrefs(fullNav)
    .filter((path) => matchesHref(pathname, path))
    .sort((a, b) => b.length - a.length)[0]
  return href!.split("?")[0] === best
}

function containsActive(node: FullNavNode, pathname: string): boolean {
  return isActiveHref(pathname, node.href) || (node.children ?? []).some((child) => containsActive(child, pathname))
}

/** Groups holding the current page start open. */
function initiallyOpen(nodes: FullNavNode[], pathname: string, path = ""): string[] {
  return nodes.flatMap((node) => {
    const key = `${path}/${node.label}`
    if (!node.children) return []
    const inner = initiallyOpen(node.children, pathname, key)
    return containsActive(node, pathname) ? [key, ...inner] : inner
  })
}

function NodeIcon({ node, active }: { node: FullNavNode; active: boolean }) {
  if (node.iconSrc) {
    return <Image src={active ? (node.activeIconSrc ?? node.iconSrc) : node.iconSrc} alt="" width={20} height={20} unoptimized className="size-5 shrink-0 dark:invert" aria-hidden="true" />
  }
  const NavIcon = node.icon
  return NavIcon ? <NavIcon className="size-5 shrink-0" weight={active ? "fill" : "regular"} /> : null
}

// Sub-items line up under their parent's label (icon 20 + gap 10 + padding 10), 14 more per level.
const INDENT = ["", "pl-[42px]", "pl-[56px]", "pl-[70px]"]

/**
 * No nesting at all (MerchantProfile.nav === "flat"): every group gives way to
 * its items, so Devices…Value Added Services and Promotions…Enrich Hub sit at
 * the top level with their own icons (sub-items carry icons for this; the
 * nested panel doesn't show them).
 */
const flatten = (nodes: FullNavNode[]): FullNavNode[] => nodes.flatMap((node) => (node.children ? flatten(node.children) : [node]))
const flatNav = flatten(fullNav)

function FullSidebarNav({
  flat = false,
  pathname,
  collapsed = false,
  mobile = false,
  onNavigate,
  onExpand,
}: {
  /** No nested options: Manage business and Growth Hub are single items. */
  flat?: boolean
  pathname: string
  collapsed?: boolean
  mobile?: boolean
  onNavigate?: () => void
  /** Collapsed rail: a group asks the sidebar to expand so its items show. */
  onExpand?: () => void
}) {
  const [open, setOpen] = React.useState<Set<string>>(() => new Set(initiallyOpen(fullNav, pathname)))
  const [switching, setSwitching] = React.useState(false)
  const rail = collapsed && !mobile

  const toggle = (key: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const rowClass = (active: boolean, depth: number) =>
    mobile
      ? cn(
          "h-11 w-full justify-start gap-3 rounded-xl px-3 text-[15px] whitespace-nowrap",
          depth > 0 && "h-10",
          INDENT[depth],
          active ? "bg-muted text-foreground hover:bg-muted" : "text-foreground/85 hover:bg-muted/70 hover:text-foreground"
        )
      : cn(
          "h-10 w-full min-w-0 shrink-0 justify-start gap-2.5 rounded-xl px-2.5 text-sm",
          depth > 0 && "h-9",
          INDENT[depth],
          rail && "lg:size-11 lg:justify-center lg:px-0",
          active ? "bg-white text-foreground hover:bg-white" : "text-foreground/85 hover:text-foreground"
        )

  const renderNode = (node: FullNavNode, depth: number, path: string): React.ReactNode => {
    const key = `${path}/${node.label}`
    const active = !node.children && isActiveHref(pathname, node.href)
    const label = <span className={cn("min-w-0 flex-1 truncate text-left", rail && "lg:hidden")}>{node.label}</span>
    const icon = depth === 0 ? <NodeIcon node={node} active={active || (rail && containsActive(node, pathname))} /> : null

    if (node.children) {
      const isOpen = open.has(key) && !rail
      return (
        <React.Fragment key={key}>
          <NavTooltip label={node.label} enabled={rail}>
            <Button
              variant="ghost"
              aria-expanded={isOpen}
              className={rowClass(rail && containsActive(node, pathname), depth)}
              onClick={() => {
                if (rail) {
                  setOpen((current) => new Set(current).add(key))
                  onExpand?.()
                  return
                }
                toggle(key)
              }}
            >
              {icon}
              {label}
              <CaretDown
                className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", isOpen && "rotate-180", rail && "lg:hidden")}
              />
            </Button>
          </NavTooltip>
          {isOpen ? node.children.map((child) => renderNode(child, depth + 1, key)) : null}
        </React.Fragment>
      )
    }

    if (node.href) {
      return (
        <NavTooltip key={key} label={node.label} enabled={rail}>
          <Link href={node.href} onClick={onNavigate} className={buttonVariants({ variant: "ghost", className: rowClass(active, depth) })}>
            {icon}
            {label}
          </Link>
        </NavTooltip>
      )
    }

    return (
      <NavTooltip key={key} label={node.label} enabled={rail}>
        <Button
          variant="ghost"
          className={rowClass(false, depth)}
          // The modal opens over the page; on phones the menu stays open behind it.
          onClick={node.switchMerchant ? () => setSwitching(true) : onNavigate}
        >
          {icon}
          {label}
        </Button>
      </NavTooltip>
    )
  }

  // Only the top level shows on the collapsed rail.
  return (
    <>
      {(flat ? flatNav : fullNav).map((node) => renderNode(node, 0, ""))}
      <SwitchMerchantDialog open={switching} onClose={() => setSwitching(false)} />
    </>
  )
}

export { FullSidebarNav }
