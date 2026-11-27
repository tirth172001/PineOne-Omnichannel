"use client"

import * as React from "react"
import {
  Briefcase,
  PanelLeft,
  ChartBar,
  ChatsCircle,
  House,
  Moon,
  Upi,
  SignOut,
  Storefront,
  Sun,
} from "@/lib/reicon"
import { adaptIcon, type Icon } from "@/lib/reicon"
import { BillCheck, MoneyReceive, WalletUp } from "reicon-react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useTheme } from "next-themes"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { FullSidebarNav } from "@/components/home/full-sidebar-nav"
import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { NavTooltip, NavTooltipProvider } from "@/components/home/nav-tooltip"
import { PineOneWordmark } from "@/components/home/pine-one-wordmark"
import { SettingsMenu } from "@/components/home/settings-menu"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button"
import { MobileDrawer } from "@/components/ui/mobile-drawer"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { resetDemo } from "@/components/agents/operations/agent-state-store"
import { resetApprovals } from "@/components/agents/operations/approvals-store"
import { toast } from "sonner"

type PrimaryNavItem = {
  label: string
  href?: string
  badge?: string
  /** Path the item is active under, when it differs from href; false for shortcuts that are never active. */
  activePath?: string | false
} & (
  | {
      icon: Icon
      iconSrc?: never
      activeIconSrc?: never
    }
  | {
      icon?: never
      iconSrc: string
      activeIconSrc?: string
    }
)

const PINE_AI_NAV_ICON_SRC = "/pine-ai/pine-agents-outline.svg"
const PINE_AI_NAV_ACTIVE_ICON_SRC = "/pine-ai/pine-agents-filled.svg"

const TransactionsIcon = adaptIcon(MoneyReceive)
const SettlementsIcon = adaptIcon(BillCheck)
const ChargebackIcon = adaptIcon(WalletUp)

const primaryNav: PrimaryNavItem[] = [
  { label: "Home", icon: House, href: "/" },
  { label: "Transactions", icon: TransactionsIcon, href: "/payments" },
  { label: "Settlements", icon: SettlementsIcon, href: "/settlements" },
  {
    label: "Chargeback",
    icon: ChargebackIcon,
    // A shortcut into the Chargeback agent. Agent pages belong to AI
    // agents, so this item never claims them as its own.
    href: "/pine-ai/agents/chargeback/chat",
    activePath: false,
  },
  { label: "UPI", icon: Upi },
  { label: "Reports", icon: ChartBar },
  { label: "Store", icon: Storefront },
  { label: "Manage business", icon: Briefcase },
  { label: "Support", icon: ChatsCircle, href: "/support" },
  {
    label: "Agents",
    iconSrc: PINE_AI_NAV_ICON_SRC,
    activeIconSrc: PINE_AI_NAV_ACTIVE_ICON_SRC,
    href: "/pine-ai?view=tasks",
  },
]

function SidebarNavIcon({
  item,
  isActive,
}: {
  item: PrimaryNavItem
  isActive: boolean
}) {
  if (item.iconSrc) {
    return (
      <Image
        src={isActive ? (item.activeIconSrc ?? item.iconSrc) : item.iconSrc}
        alt=""
        width={20}
        height={20}
        unoptimized
        className="size-5 shrink-0 dark:invert"
        aria-hidden="true"
      />
    )
  }

  const Icon = item.icon

  if (!Icon) {
    return null
  }

  return <Icon className="size-5 shrink-0" weight={isActive ? "fill" : "regular"} />
}

function matchesNavPath(pathname: string, itemPathname: string) {
  return itemPathname === "/"
    ? pathname === "/"
    : pathname === itemPathname || pathname.startsWith(`${itemPathname}/`)
}

function navItemPath(item: PrimaryNavItem) {
  if (item.activePath === false) return undefined
  return item.activePath ?? item.href?.split("?")[0]
}

function activeNavPath(pathname: string) {
  return primaryNav
    .map(navItemPath)
    .filter(
      (itemPathname): itemPathname is string =>
        Boolean(itemPathname) && matchesNavPath(pathname, itemPathname!)
    )
    .sort((a, b) => b.length - a.length)[0]
}

function SidebarNavLinks({
  pathname,
  collapsed = false,
  mobile = false,
  onNavigate,
}: {
  pathname: string
  collapsed?: boolean
  mobile?: boolean
  onNavigate?: () => void
}) {
  const { selectedProfile } = useAuthFlow()
  // Merchants with every module enabled get the full, nested side panel.
  if (selectedProfile?.nav === "full" || selectedProfile?.nav === "flat") {
    return (
      <FullSidebarNav
        flat={selectedProfile.nav === "flat"}
        pathname={pathname}
        collapsed={collapsed}
        mobile={mobile}
        onNavigate={onNavigate}
        onExpand={() => setNavCollapsed(false)}
      />
    )
  }

  return (
    <>
      {primaryNav.map((item) => {
        const itemPathname = navItemPath(item)
        // The most specific match wins, so Chargeback (an agent page) is
        // active instead of Agents.
        const isActive =
          Boolean(itemPathname) && itemPathname === activeNavPath(pathname)
        const sharedClassName = mobile
          ? cn(
              "h-11 justify-start gap-3 rounded-xl px-3 text-[15px] whitespace-nowrap",
              isActive
                ? "bg-muted text-foreground hover:bg-muted"
                : "text-foreground/85 hover:bg-muted/70 hover:text-foreground"
            )
          : cn(
              "h-10 w-auto shrink-0 justify-start gap-2.5 rounded-xl px-2.5 text-sm",
              collapsed
                ? "lg:size-11 lg:justify-center lg:px-0"
                : "lg:w-full lg:max-w-full lg:min-w-0",
              isActive
                ? "bg-white text-foreground hover:bg-white"
                : "text-foreground/85 hover:text-foreground"
            )

        const showTooltip = collapsed && !mobile

        if (item.href) {
          return (
            <NavTooltip
              key={item.label}
              label={item.label}
              enabled={showTooltip}
            >
              <Link
                href={item.href}
                onClick={onNavigate}
                className={buttonVariants({
                  variant: "ghost",
                  className: sharedClassName,
                })}
              >
                <SidebarNavIcon item={item} isActive={isActive} />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-left",
                    !mobile && collapsed && "lg:hidden"
                  )}
                >
                  {item.label}
                </span>
                {item.badge ? (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "ml-auto h-5 rounded-md px-1.5 text-xs uppercase",
                      !mobile && collapsed && "lg:hidden"
                    )}
                  >
                    {item.badge}
                  </Badge>
                ) : null}
              </Link>
            </NavTooltip>
          )
        }

        return (
          <NavTooltip key={item.label} label={item.label} enabled={showTooltip}>
            <Button
              variant="ghost"
              className={sharedClassName}
              onClick={onNavigate}
            >
              <SidebarNavIcon item={item} isActive={false} />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-left",
                  !mobile && collapsed && "lg:hidden"
                )}
              >
                {item.label}
              </span>
              {item.badge ? (
                <Badge
                  variant="secondary"
                  className={cn(
                    "ml-auto h-5 rounded-md px-1.5 text-xs uppercase",
                    !mobile && collapsed && "lg:hidden"
                  )}
                >
                  {item.badge}
                </Badge>
              ) : null}
            </Button>
          </NavTooltip>
        )
      })}
    </>
  )
}

// Whether the merchant collapsed the nav. Every page renders its own
// sidebar, so the choice lives outside the component (and in localStorage)
// to survive moving between pages and reloads until they expand it again.
const NAV_COLLAPSED_KEY = "pine-one:nav-collapsed"
const navCollapsedListeners = new Set<() => void>()
let navCollapsed: boolean | null = null

function readNavCollapsed() {
  if (navCollapsed === null) {
    try {
      navCollapsed = window.localStorage.getItem(NAV_COLLAPSED_KEY) === "true"
    } catch {
      navCollapsed = false
    }
  }
  return navCollapsed
}

function setNavCollapsed(value: boolean) {
  navCollapsed = value
  try {
    window.localStorage.setItem(NAV_COLLAPSED_KEY, String(value))
  } catch {
    // Storage can be unavailable (private windows); the choice still holds
    // for this visit.
  }
  navCollapsedListeners.forEach((listener) => listener())
}

function useNavCollapsed() {
  return React.useSyncExternalStore(
    (listener) => {
      navCollapsedListeners.add(listener)
      return () => navCollapsedListeners.delete(listener)
    },
    readNavCollapsed,
    () => false
  )
}

function HomeSidebar() {
  const [isGuideOpen, setIsGuideOpen] = React.useState(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.dataset.guideOpen === "true"
  )
  const isUserCollapsed = useNavCollapsed()
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const { signOut, selectedProfile } = useAuthFlow()
  // The full side panel is longer than the screen: its list scrolls between the logo and Sign out.
  const fullNav = selectedProfile?.nav === "full" || selectedProfile?.nav === "flat"
  const { activePanel, closePanel } = useMobileNavigation()
  const isMobileNavOpen = activePanel === "app-nav"
  const isDarkMode = resolvedTheme === "dark"

  // Demo reset: any page opened with ?demo=fresh puts the Chargeback Agent
  // back to not set up, so the whole flow can be shown again.
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("demo") !== "fresh") return
    resetDemo()
    resetApprovals()
    params.delete("demo")
    const query = params.toString()
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`)
    toast("Demo reset", { description: "The Chargeback Agent is ready to set up again." })
  }, [])

  React.useEffect(() => {
    const syncGuideState = (event: Event) => {
      const detail =
        event instanceof CustomEvent
          ? (event.detail as { open?: boolean } | undefined)
          : undefined
      setIsGuideOpen(Boolean(detail?.open))
    }

    window.addEventListener("guide:panel-change", syncGuideState)
    return () =>
      window.removeEventListener("guide:panel-change", syncGuideState)
  }, [])

  const collapsed = isGuideOpen || isUserCollapsed
  // These routes render their own MobileAppNavTrigger in the page header, or
  // (the main tabs) open the menu from the avatar in the mobile top bar.
  const showMobileNavTrigger =
    pathname !== "/" &&
    pathname !== "/payments" &&
    !pathname.startsWith("/settlements") &&
    pathname !== "/pine-ai" &&
    !pathname.startsWith("/pine-ai/agents/")

  return (
    <>
      <MobileDrawer
        open={isMobileNavOpen}
        onClose={closePanel}
        headerLeading={
          <div className="flex items-center gap-2">
            {isDarkMode ? (
              <Moon className="size-4 text-foreground" />
            ) : (
              <Sun className="size-4 text-foreground" />
            )}
            <Switch
              aria-label={
                isDarkMode ? "Switch to light mode" : "Switch to dark mode"
              }
              checked={isDarkMode}
              onCheckedChange={(checked) =>
                setTheme(checked ? "dark" : "light")
              }
            />
          </div>
        }
        className="inset-y-0 left-0 w-max max-w-[calc(100vw-1rem)] animate-in rounded-none border-y-0 border-r border-l-0 border-border/80 shadow-2xl duration-150 fade-in-0 slide-in-from-left-4"
        contentClassName="flex min-h-0 flex-col"
      >
        <nav className="inline-flex flex-col space-y-1 self-start px-3 pt-4 pb-4">
          <SidebarNavLinks pathname={pathname} mobile onNavigate={closePanel} />
        </nav>

        <div className="mt-auto border-t border-border/70 px-4 py-4">
          <div className="grid gap-2">
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start rounded-xl"
              onClick={() => {
                closePanel()
                signOut()
              }}
            >
              <SignOut className="size-4" />
              Log out
            </Button>
          </div>
        </div>
      </MobileDrawer>

      {showMobileNavTrigger ? (
        <div className="fixed top-3 left-3 z-40 lg:hidden">
          <MobileAppNavTrigger className="bg-background/95 shadow-sm backdrop-blur" />
        </div>
      ) : null}

      <aside
        className={cn(
          "hidden bg-[#f3f3f2] lg:sticky lg:top-0 lg:z-20 lg:block lg:h-[calc(100dvh-1.5rem)] lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-visible lg:transition-[width] lg:duration-300 lg:ease-out",
          collapsed ? "lg:w-[60px]" : "lg:w-[232px]"
        )}
      >
        <div
          className={cn(
            "flex h-full min-h-0 flex-col gap-4 lg:overflow-visible"
          )}
        >
          {/* Logo with the collapse toggle beside it. When collapsed the
              rail is too narrow for both, so hovering the logo swaps it for
              the expand chevron. */}
          <div
            className={cn(
              "group/logo relative flex h-12 items-center",
              collapsed ? "justify-center" : "justify-between pr-1 pl-3"
            )}
          >
            <PineOneWordmark
              className={cn(
                "block shrink-0 transition-[width,height,opacity] duration-200 ease-out",
                collapsed
                  ? "h-4 w-[43px] lg:group-hover/logo:opacity-0"
                  : "h-7 w-[76px]"
              )}
            />
            <Button
              size="icon-sm"
              variant="ghost"
              className={cn(
                "hidden rounded-full text-muted-foreground hover:text-foreground lg:inline-flex",
                collapsed &&
                  "absolute inset-0 m-auto opacity-0 group-hover/logo:opacity-100 focus-visible:opacity-100"
              )}
              onClick={() => setNavCollapsed(!isUserCollapsed)}
              aria-label={
                collapsed ? "Expand navigation" : "Collapse navigation"
              }
            >
              <PanelLeft className="size-[18px]" />
            </Button>
          </div>

          <NavTooltipProvider>
            <nav
              className={cn(
                "flex gap-1 overflow-x-auto pb-1 lg:overflow-visible lg:pb-0",
                collapsed
                  ? "lg:flex-col lg:items-center"
                  : "lg:block lg:space-y-1",
                fullNav && !collapsed && "lg:-mr-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1"
              )}
            >
              <SidebarNavLinks pathname={pathname} collapsed={collapsed} />
              <SettingsMenu collapsed={collapsed} />
            </nav>

            <div
              className={cn(
                "relative mt-auto pt-4",
                collapsed && "lg:flex lg:justify-center lg:pt-3"
              )}
            >
              <NavTooltip label="Sign out" enabled={collapsed}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={signOut}
                  aria-label={collapsed ? "Sign out" : undefined}
                  className={cn(
                    "shrink-0 justify-start gap-2.5 rounded-xl text-sm text-foreground/85 hover:text-foreground",
                    collapsed ? "size-11 justify-center px-0" : "h-10 w-full px-2.5"
                  )}
                >
                  <SignOut className="size-5" />
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-left",
                      collapsed && "hidden"
                    )}
                  >
                    Sign out
                  </span>
                </Button>
              </NavTooltip>
            </div>
          </NavTooltipProvider>
        </div>
      </aside>
    </>
  )
}

export type { PrimaryNavItem }
export { HomeSidebar, primaryNav, SidebarNavIcon }
