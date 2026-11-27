"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { useRouter } from "next/navigation"

import { LOCAL_ADS_BASE } from "@/components/agents/local-ads/router"
import { AdsBrandLogo } from "@/components/agents/local-ads/brand-logo"
import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { MerchantAvatar } from "@/components/home/merchant-avatar"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { MobileSubpageHeader, PageHeader } from "@/components/home/page-header"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "@/lib/reicon"

// Page frame for the Market Agent screens inside Osmosis: breadcrumbs back to the
// agent, an optional title row, and a scrolling body. Replaces the
// prototype's own sidebar shell; the app sidebar comes from the route page.
// Phones get a one-row header (back, title) instead of the breadcrumbs. The
// headers carry no Guide button or merchant; flows show the merchant as the
// first line of the page instead (`merchantLabel`).

// Footer bars (Back / Continue, Generate, Review & publish) render into a
// slot under the scrolling body, so they stay at the bottom of the card on
// every screen size whatever the page height.
const FooterSlotContext = React.createContext<HTMLDivElement | null>(null)

export function AppShellFooter({ children }: { children: React.ReactNode }) {
  const slot = React.useContext(FooterSlotContext)
  if (!slot) return null
  return createPortal(
    <div className="border-t border-border bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pb-3">
      <div className="mx-auto w-full max-w-3xl">{children}</div>
    </div>,
    slot
  )
}

export function AppShell({
  children,
  title,
  subtitle,
  action,
  crumb,
  backHref = LOCAL_ADS_BASE,
  mobileTrailing,
  mobileAction = true,
  merchantLabel,
}: {
  children: React.ReactNode
  title?: string
  subtitle?: string
  action?: React.ReactNode
  /** Last breadcrumb; defaults to the title. */
  crumb?: string
  /** Where the phone header's back button goes. */
  backHref?: string
  /** Icon buttons for the phone header, before Ask Guide. */
  mobileTrailing?: React.ReactNode
  /** Show `action` under the phone header; off when the page has its own. */
  mobileAction?: boolean
  /** Opens the page with the merchant, e.g. "Setting up for". */
  merchantLabel?: string
}) {
  const router = useRouter()
  const { selectedProfile } = useAuthFlow()
  const [footerSlot, setFooterSlot] = React.useState<HTMLDivElement | null>(null)

  return (
    // `local-ads-scope` darkens secondary text slightly (see globals.css).
    <div className="local-ads-scope flex h-full min-h-0 flex-col overflow-hidden bg-card">
      <div className="shrink-0 border-b border-muted">
        <MobileSubpageHeader
          title={title ?? crumb ?? "Market Agent"}
          onBack={() => router.push(backHref)}
          showGuide={false}
          trailing={mobileTrailing}
        />
        {action && mobileAction ? (
          <div className="-mt-1 overflow-x-auto px-4 pb-3 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
            {action}
          </div>
        ) : null}
        <PageHeader
          className="hidden lg:flex"
          eyebrow={
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="-ml-1.5 hidden rounded-full text-foreground lg:inline-flex"
                onClick={() => router.push(LOCAL_ADS_BASE)}
                aria-label="Back to Market Agent"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <PageBreadcrumbs
                items={[
                  { label: "Discover agents", href: "/pine-ai?view=tasks" },
                  { label: "Market Agent", href: LOCAL_ADS_BASE },
                  { label: crumb ?? title ?? "Campaigns" },
                ]}
                className="min-w-0 text-sm"
              />
            </nav>
          }
          icon={<AdsBrandLogo brand="google-ads" size={28} decorative={false} />}
          title={title ?? crumb ?? "Market Agent"}
          meta={subtitle ? <span>{subtitle}</span> : undefined}
          showGuide={false}
          footer={action ? <div className="-mx-1 overflow-x-auto pb-1">{action}</div> : undefined}
        />
      </div>
      <FooterSlotContext.Provider value={footerSlot}>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <main className="mx-auto w-full max-w-7xl px-4 pt-4 pb-12 sm:px-6 lg:px-8">
            {merchantLabel && selectedProfile ? (
              <div className="mx-auto mb-6 flex max-w-3xl items-center gap-3">
                <MerchantAvatar name={selectedProfile.businessName} logo={selectedProfile.logo} className="size-10 text-sm" />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{merchantLabel}</p>
                  <p className="truncate text-base leading-6 font-semibold text-foreground">{selectedProfile.businessName}</p>
                </div>
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </FooterSlotContext.Provider>
      <div ref={setFooterSlot} className="relative z-20 shrink-0 empty:hidden" />
    </div>
  )
}
