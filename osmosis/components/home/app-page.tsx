import * as React from "react"

import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileBottomNav, MobileSectionChrome, type MobileSection } from "@/components/home/mobile-app-shell"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { cn } from "@/lib/utils"

// The app's page frame: the left nav, then the central panel. The panel's
// header stays pinned at the top while only the body scrolls, so every page
// built on this behaves the same way.

export function AppPage({
  header,
  children,
  className,
  bodyClassName,
  mobileSection,
}: {
  /** Pinned above the scrolling body, with a divider under it. */
  header?: React.ReactNode
  children: React.ReactNode
  /** Extra classes for the central panel, e.g. its background. */
  className?: string
  bodyClassName?: string
  /** On phones, a main tab: the business bar replaces the page header and
   * the floating bottom bar is shown. */
  mobileSection?: MobileSection
}) {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />
          <section
            className={cn(
              "flex h-[100dvh] min-w-0 flex-col overflow-hidden bg-card transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl",
              className
            )}
          >
            {mobileSection ? (
              <div className="shrink-0 lg:hidden">
                <MobileSectionChrome section={mobileSection} />
              </div>
            ) : null}
            {header ? (
              <div className={cn("shrink-0 border-b border-muted", mobileSection && "hidden lg:block")}>{header}</div>
            ) : null}
            <div className={cn("min-h-0 flex-1 overflow-y-auto", mobileSection && "pb-36 lg:pb-0", bodyClassName)}>{children}</div>
          </section>
        </div>
        {mobileSection ? <MobileBottomNav active={mobileSection} /> : null}
      </MobileNavigationProvider>
    </main>
  )
}
