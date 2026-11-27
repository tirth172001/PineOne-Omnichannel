"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home as ReiconHome, Wallet3 } from "reicon-react"
import { toast } from "sonner"

import { Dialog } from "@base-ui/react/dialog"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { primaryNav, SidebarNavIcon } from "@/components/home/home-sidebar"
import { MerchantAvatar } from "@/components/home/merchant-avatar"
import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { adaptIcon, Bell, Check, ChevronDown, Menu, SignOut, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// The phone layout from the "Pine one App" Figma (Android Compact screens):
// a business switcher bar on top, line tabs for Payments, and a floating
// bottom bar with Home / Payments / Agents / More beside the Guide orb.
// Everything here is hidden from lg up, where the sidebar takes over.

const HomeIcon = adaptIcon(ReiconHome)
const WalletIcon = adaptIcon(Wallet3)

export type MobileSection = "overview" | "payments" | "agents"

/** Business switcher, notifications and the account menu. */
export function MobileTopBar() {
  const { selectedProfile, merchantProfiles, selectMerchantProfile } = useAuthFlow()
  const { togglePanel } = useMobileNavigation()
  const [open, setOpen] = React.useState(false)
  const name = selectedProfile?.businessName ?? "GD Electronics"

  return (
    <div className="flex h-16 items-center justify-between gap-3 bg-card px-3 lg:hidden">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className="flex min-w-0 items-center gap-1 rounded-lg py-1 pr-1 pl-2 text-left"
              aria-label="Switch business"
            />
          }
        >
          <MerchantAvatar name={name} logo={selectedProfile?.logo} className="mr-1 size-8 shrink-0" />
          <span className="truncate text-base leading-6 font-medium text-foreground">{name}</span>
          <ChevronDown className="size-4 shrink-0 text-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 gap-0 p-1">
          <p className="px-2 pt-1.5 pb-1 text-xs leading-4 text-muted-foreground">Switch business</p>
          {merchantProfiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => {
                selectMerchantProfile(profile.id)
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-foreground hover:bg-muted"
            >
              <MerchantAvatar name={profile.businessName} logo={profile.logo} className="size-6" />
              <span className="flex-1 truncate">{profile.businessName}</span>
              {profile.id === selectedProfile?.id ? <Check className="size-4 text-primary" /> : null}
            </button>
          ))}
        </PopoverContent>
      </Popover>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label="Notifications"
          onClick={() => toast("No new notifications")}
          className="flex size-10 items-center justify-center rounded-full text-foreground hover:bg-muted"
        >
          <Bell className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => togglePanel("app-nav")}
          className="flex size-10 items-center justify-center rounded-full text-foreground hover:bg-muted"
        >
          <Menu className="size-6" />
        </button>
      </div>
    </div>
  )
}

const PAYMENT_TABS = [
  { label: "Transactions", href: "/payments", match: (path: string, tab: string | null) => path === "/payments" && tab !== "refunds" },
  { label: "Settlements", href: "/settlements", match: (path: string) => path.startsWith("/settlements") },
  { label: "Refunds", href: "/payments?tab=refunds", match: (path: string, tab: string | null) => path === "/payments" && tab === "refunds" },
]

/** Transactions / Settlements / Refunds, in thirds, under the top bar. */
export function MobilePaymentsTabs() {
  const pathname = usePathname()
  const [tab, setTab] = React.useState<string | null>(null)
  React.useEffect(() => {
    const read = () => setTab(new URLSearchParams(window.location.search).get("tab"))
    read()
    window.addEventListener("popstate", read)
    return () => window.removeEventListener("popstate", read)
  }, [pathname])

  return (
    <nav aria-label="Payments" className="grid grid-cols-3 border-b border-muted bg-card pt-3 lg:hidden">
      {PAYMENT_TABS.map((item) => {
        const active = item.match(pathname, tab)
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setTab(item.href.includes("tab=") ? "refunds" : null)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-10 items-center justify-center text-base leading-6",
              active ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            {item.label}
            {active ? <span className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-foreground" /> : null}
          </Link>
        )
      })}
    </nav>
  )
}

const MoreIcon = Menu

// Agents uses the sidebar's own icon, so it reads the same on both.
const AGENTS_NAV = primaryNav.find((item) => item.label === "Agents")!

const BOTTOM_ITEMS: { key: MobileSection | "more"; label: string; href?: string; Icon?: typeof HomeIcon }[] = [
  { key: "overview", label: "Home", href: "/", Icon: HomeIcon },
  { key: "payments", label: "Payments", href: "/settlements", Icon: WalletIcon },
  { key: "agents", label: "Agents", href: AGENTS_NAV.href },
  { key: "more", label: "More", Icon: MoreIcon },
]

// The bottom bar already covers these; More lists everything else,
// Reports included.
const COVERED_BY_TABS = new Set(["Home", "Transactions", "Settlements", "Agents"])

/** The rest of the sidebar, as a grid in a bottom sheet. */
function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const pathname = usePathname()
  const { signOut } = useAuthFlow()
  const items = primaryNav.filter((item) => !COVERED_BY_TABS.has(item.label))
  const tile =
    "flex flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center text-xs leading-4 text-foreground transition-colors hover:bg-muted"

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 lg:hidden" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80dvh] flex-col gap-4 rounded-t-3xl bg-card px-4 pt-3 pb-8 text-foreground shadow-xl outline-none duration-200 data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full lg:hidden">
          <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30" />
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg leading-7 font-medium">More</Dialog.Title>
            <Dialog.Close aria-label="Close" className="flex size-9 items-center justify-center rounded-full hover:bg-muted">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="grid grid-cols-3 gap-2 overflow-y-auto">
            {items.map((item) => {
              const base = item.href?.split("?")[0]
              const isActive = Boolean(base) && item.activePath !== false && (pathname === base || pathname.startsWith(`${base}/`))
              const content = (
                <>
                  <span
                    className={cn(
                      "flex size-12 items-center justify-center rounded-full [&_img]:size-6 [&_svg]:size-6",
                      isActive ? "bg-[#e6f6c8] dark:bg-[#bbf500]/20" : "bg-muted"
                    )}
                  >
                    <SidebarNavIcon item={item} isActive={isActive} />
                  </span>
                  {item.label}
                </>
              )
              return item.href ? (
                <Link key={item.label} href={item.href} className={tile} onClick={() => onOpenChange(false)}>
                  {content}
                </Link>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  className={tile}
                  onClick={() => toast(`${item.label} isn’t part of this prototype`)}
                >
                  {content}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenChange(false)
              signOut()
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-xl text-sm text-foreground hover:bg-muted"
          >
            <SignOut className="size-4" />
            Log out
          </button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The floating bar at the bottom of the main tabs, with the Guide orb. */
export function MobileBottomNav({ active }: { active: MobileSection }) {
  const [moreOpen, setMoreOpen] = React.useState(false)
  // Content under the bar is always blurred, more strongly while the page
  // scrolls, easing back shortly after scrolling stops. Scrolling down hides the labels and they
  // stay hidden until the user scrolls back up. Scroll events don't bubble,
  // so listen in the capture phase to hear the page's inner scroll areas too.
  const [scrolling, setScrolling] = React.useState(false)
  const [compact, setCompact] = React.useState(false)
  React.useEffect(() => {
    let timer: number | undefined
    const lastTop = new WeakMap<object, number>()
    const onScroll = (event: Event) => {
      const target = event.target instanceof Element ? event.target : document.scrollingElement
      if (!target) return
      const top = target.scrollTop
      const previous = lastTop.get(target) ?? top
      lastTop.set(target, top)
      if (top - previous > 2) setCompact(true)
      else if (previous - top > 2 || top <= 0) setCompact(false)
      setScrolling(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setScrolling(false), 700)
    }
    document.addEventListener("scroll", onScroll, { capture: true, passive: true })
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("scroll", onScroll, { capture: true })
    }
  }, [])
  return (
    <>
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[160px] backdrop-blur-xl transition-opacity duration-300 lg:hidden",
          scrolling ? "opacity-100" : "opacity-70"
        )}
        style={{
          maskImage: "linear-gradient(to top, black 55%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, black 55%, transparent)",
        }}
      />
      {/* Content fades out under the bar. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[135px] bg-gradient-to-t from-card via-card/80 to-transparent lg:hidden" />
      <div className="fixed inset-x-0 bottom-4 z-40 flex items-center justify-center gap-3.5 px-4 lg:hidden">
        <nav
          aria-label="Main"
          className="flex h-16 min-w-0 max-w-[332px] flex-1 items-center rounded-full bg-card px-[5px] shadow-[0_6px_24px_rgba(15,23,42,0.08)]"
        >
          {BOTTOM_ITEMS.map(({ key, label, href, Icon }) => {
            const isActive = key === "more" ? moreOpen : key === active
            const className = cn(
              "flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center rounded-full text-xs leading-4 transition-colors",
              isActive ? "bg-[#e6f6c8] font-medium text-foreground dark:bg-[#bbf500]/20" : "text-foreground hover:bg-muted"
            )
            const content = (
              <>
                {Icon ? (
                  <Icon weight={isActive ? "fill" : "regular"} className="size-6 shrink-0" />
                ) : (
                  <span className="flex size-6 shrink-0 items-center justify-center [&_img]:size-6">
                    <SidebarNavIcon item={AGENTS_NAV} isActive={isActive} />
                  </span>
                )}
                {/* Scrolling down folds the labels away and the icons settle
                    into the centre; the bar keeps its size. */}
                <span
                  className={cn(
                    "overflow-hidden transition-[max-height,opacity,margin] duration-300 ease-out",
                    compact ? "mt-0 max-h-0 opacity-0" : "mt-0.5 max-h-4 opacity-100"
                  )}
                >
                  {label}
                </span>
              </>
            )
            return href ? (
              <Link key={key} href={href} aria-current={isActive ? "page" : undefined} className={className}>
                {content}
              </Link>
            ) : (
              <button
                key={key}
                type="button"
                className={className}
                aria-expanded={key === "more" ? moreOpen : undefined}
                onClick={() => setMoreOpen(true)}
              >
                {content}
              </button>
            )
          })}
        </nav>
        <button
          type="button"
          aria-label="Ask Guide"
          onClick={() => window.dispatchEvent(new CustomEvent("guide:open", { detail: {} }))}
          className="guide-orb flex size-16 shrink-0 flex-col items-center justify-center rounded-full text-xs leading-4 text-foreground transition-transform active:scale-95"
        >
          <span className="relative size-6 shrink-0">
            <Image src="/guide/guide-logo.svg" alt="" width={24} height={24} unoptimized className="guide-orb-mark size-6" aria-hidden="true" />
            <span aria-hidden="true" className="guide-orb-mark-lit absolute inset-0" />
          </span>
          {/* Folds away with the bar's labels. */}
          <span
            className={cn(
              "overflow-hidden transition-[max-height,opacity,margin] duration-300 ease-out",
              compact ? "mt-0 max-h-0 opacity-0" : "mt-0.5 max-h-4 opacity-100"
            )}
          >
            Guide
          </span>
        </button>
      </div>
    </>
  )
}

/** The mobile chrome for a main tab: top bar, Payments tabs and bottom bar. */
export function MobileSectionChrome({ section }: { section: MobileSection }) {
  return (
    <>
      <MobileTopBar />
      {section === "payments" ? <MobilePaymentsTabs /> : null}
    </>
  )
}
