"use client"

import * as React from "react"
import Image from "next/image"
import { usePathname, useSearchParams } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { GuideChat } from "@/components/guide/guide-chat"
import { useGuideContext } from "@/components/guide/guide-context"
import { Button } from "@/components/ui/button"
import type { SupportRouteContext } from "@/lib/support/types"
import {
  DEFAULT_GUIDE_LAUNCH_CONTEXT,
  type GuideLaunchContext,
} from "@/lib/guide/initiator-prompts"

type GuideOpenDetail = {
  routeContext?: SupportRouteContext | null
  entryLabel?: string
  ticketIntent?: boolean
  ticketForm?: boolean
  ticketReference?: string | null
  launchContext?: GuideLaunchContext
}

/**
 * A non-modal companion surface. It intentionally does not use Dialog: the
 * merchant can continue using the workspace while Guide is open.
 */

const SHOW_GUIDE_FAB = false

function GuidePanel() {
  const { isAuthenticated, selectedProfile } = useAuthFlow()
  const { context: registeredContext } = useGuideContext()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isOpen, setIsOpen] = React.useState(false)
  // Once opened, Guide stays mounted so closing it keeps the conversation.
  const [hasOpened, setHasOpened] = React.useState(false)
  if (isOpen && !hasOpened) setHasOpened(true)
  const [launchContext, setLaunchContext] = React.useState<GuideLaunchContext>(DEFAULT_GUIDE_LAUNCH_CONTEXT)
  const [launchKey, setLaunchKey] = React.useState(0)
  const pageContext = React.useMemo<GuideLaunchContext>(() => {
    if (pathname.startsWith("/support/issues")) return { ...registeredContext, surface: "support-issues", source: "fab", focus: "support" }
    if (pathname.startsWith("/support/search")) return { ...registeredContext, surface: "support-search", source: "fab", focus: "support" }
    if (pathname.startsWith("/support/videos")) return { ...registeredContext, surface: "support-videos", source: "fab", focus: "support" }
    if (pathname.startsWith("/support")) return { ...registeredContext, surface: "support", source: "fab", focus: "support" }
    if (pathname.startsWith("/pine-ai")) return { surface: "guide-tasks", source: "fab", focus: "business" }
    return registeredContext
  }, [pathname, registeredContext])

  React.useEffect(() => {
    const openGuide = (event: Event) => {
      const detail =
        event instanceof CustomEvent
          ? (event.detail as GuideOpenDetail | undefined)
          : undefined

      const suppliedContext = detail?.launchContext
      setLaunchContext({
        ...(suppliedContext ?? pageContext),
        focus:
          detail?.routeContext || detail?.ticketForm || detail?.ticketIntent
            ? "support"
            : (suppliedContext?.focus ?? pageContext.focus),
        routeContext:
          detail?.routeContext ?? suppliedContext?.routeContext ?? pageContext.routeContext,
        entryLabel: detail?.entryLabel ?? suppliedContext?.entryLabel,
        ticketIntent: detail?.ticketIntent ?? suppliedContext?.ticketIntent,
        ticketForm: detail?.ticketForm ?? suppliedContext?.ticketForm,
        ticketReference:
          detail?.ticketReference ??
          detail?.routeContext?.ticket_ref ??
          suppliedContext?.ticketReference ??
          null,
      })
      setLaunchKey((current) => current + 1)
      setIsOpen(true)
    }

    window.addEventListener("guide:open", openGuide)
    return () => window.removeEventListener("guide:open", openGuide)
  }, [pageContext])

  React.useEffect(() => {
    const requestedView = searchParams.get("guide")
    if (!requestedView) {
      return
    }

    setLaunchContext({ ...pageContext, focus: requestedView === "support" ? "support" : pageContext.focus, source: "legacy-url" })
    setLaunchKey((current) => current + 1)
    setIsOpen(true)
  }, [pageContext, searchParams])

  React.useEffect(() => {
    document.documentElement.dataset.guideOpen = isOpen ? "true" : "false"
    window.dispatchEvent(
      new CustomEvent("guide:panel-change", { detail: { open: isOpen } })
    )

    return () => {
      delete document.documentElement.dataset.guideOpen
    }
  }, [isOpen])

  // On phones Guide is a full page: opening it adds a history entry so the
  // back button (ours or the phone's) closes it instead of leaving the app.
  const pushedHistory = React.useRef(false)
  React.useEffect(() => {
    if (!isOpen || pushedHistory.current || !window.matchMedia("(max-width: 1023px)").matches) return
    window.history.pushState({ ...window.history.state, guidePage: true }, "")
    pushedHistory.current = true
  }, [isOpen])
  React.useEffect(() => {
    const onPop = () => {
      if (!pushedHistory.current) return
      pushedHistory.current = false
      setIsOpen(false)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  const closeGuide = React.useCallback(() => {
    if (pushedHistory.current) window.history.back()
    else setIsOpen(false)
  }, [])

  // Full-page agent chats have their own composer where the FAB would sit.
  const isAgentChat = pathname.startsWith("/pine-ai/agents/") && pathname.endsWith("/chat")
  if (!isAuthenticated || !selectedProfile || isAgentChat) {
    return null
  }

  return (
    <>
      {/* Guide FAB turned off: every page header has an Ask Guide button.
          Set SHOW_GUIDE_FAB to true to bring it back. */}
      {SHOW_GUIDE_FAB ? (
      <Button
        type="button"
        size="icon"
        className="fixed right-5 bottom-5 z-40 size-16 rounded-full border-2 border-white/40 bg-transparent p-0 shadow-[0_8px_24px_rgba(15,23,42,0.22)] transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary sm:right-7 sm:bottom-7"
        aria-label="Open Guide"
        onClick={() => {
          setLaunchContext({ ...pageContext, source: "fab" })
          setLaunchKey((current) => current + 1)
          setIsOpen(true)
        }}
      >
        <Image
          src="/guide/guide-logo.svg"
          alt=""
          width={64}
          height={64}
          unoptimized
          className="size-16"
          aria-hidden="true"
        />
      </Button>
      ) : null}

      {hasOpened ? (
        <aside
          aria-label="Guide"
          hidden={!isOpen}
          className="fixed inset-0 z-50 flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-card animate-in slide-in-from-right-8 duration-200 lg:inset-y-auto lg:top-3 lg:right-3 lg:bottom-3 lg:left-auto lg:h-auto lg:w-[480px] lg:rounded-xl xl:w-[520px]"
        >
          {/* Gradient edge in place of the plain border. */}
          <span aria-hidden="true" className="guide-panel-edge hidden lg:block" />
          <GuideChat launchContext={launchContext} launchKey={launchKey} onClose={closeGuide} />
        </aside>
      ) : null}
    </>
  )
}

export type { GuideOpenDetail }
export { GuidePanel }
