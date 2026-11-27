"use client"

import * as React from "react"
import {
  ArrowsClockwise,
  ArrowLeft,
  ArrowUpRight,
  CaretRight,
  ChartBar,
  ChatsCircle,
  CreditCard,
  CurrencyCircleDollar,
  DeviceMobile,
  GraduationCap,
  Lightning,
  Play,
  Upi,
  Receipt,
  Wrench,
} from "@/lib/reicon"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { useGuideContext } from "@/components/guide/guide-context"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  SUPPORT_GRID_TILE_CHEVRON_CLASS,
  SUPPORT_GRID_TILE_CLASS,
} from "@/components/support/support-card-styles"
import { SupportIssueHistorySection } from "@/components/support/support-issues-library"
import { SupportSearchEntry } from "@/components/support/support-search-entry"
import { SupportVideosPreviewSection } from "@/components/support/support-videos-library"
import {
  findTicketByReference,
  mergeDevicesWithContext,
  resolveSupportRouteTargets,
} from "@/lib/support/navigation"
import { normalizeSupportSearchText } from "@/lib/support/search"
import { createMockDevices } from "@/lib/support/types"
import { cn } from "@/lib/utils"
import type {
  SupportArticle,
  SupportCatalog,
  SupportFabProduct,
  SupportProduct,
  SupportRouteContext,
  SupportTicketRecord,
  SupportTopic,
  SupportVideo,
} from "@/lib/support/types"

type SupportExperienceProps = {
  catalog: SupportCatalog
  initialRouteContext?: SupportRouteContext | null
  variant?: "browse" | "chat-first"
}

type PanelMode = "landing" | "faq-index" | "topic" | "article" | "ticket" | "submitted"

type SelectionState = {
  topicId: string | null
  articleId: string | null
  panelMode: PanelMode
}

type QuickTopicRoute = {
  product: SupportProduct
  topic: SupportTopic
}

type QuickTopic = {
  label: string
  query: string
  faqCount: number
  productCount: number
}

type QuickHelpLink = {
  label: string
  actionValue: string
}

type SupportChatOpenDetail = {
  routeContext?: SupportRouteContext | null
  entryLabel?: string
  ticketIntent?: boolean
  ticketForm?: boolean
  ticketReference?: string | null
}

const HOME_CARD_CLASS = "rounded-none bg-card p-0 ring-0 shadow-none"
const HOME_SUBPANEL_CLASS = "rounded-xl bg-muted/35"
const SUPPORT_MODEL_AVATAR_SRC = "/support/avatars/model-avatar.svg?v=2026-05-12"

const EMPTY_SELECTION: SelectionState = {
  topicId: null,
  articleId: null,
  panelMode: "landing",
}

function SupportExperience({ catalog, initialRouteContext = null, variant = "browse" }: SupportExperienceProps) {
  const { selectedProfile } = useAuthFlow()
  const { setContext: setGuideContext } = useGuideContext()
  React.useEffect(() => {
    setGuideContext({
      surface: "support",
      source: "fab",
      focus: "support",
      routeContext: initialRouteContext,
    })
  }, [initialRouteContext, setGuideContext])
  const [isRoutingSelection, startRoutingSelection] = React.useTransition()
  const [selectedProductId, setSelectedProductId] = React.useState<string | null>(null)
  const [activeQuickTopicLabel, setActiveQuickTopicLabel] = React.useState<string | null>(null)
  const [selection, setSelection] = React.useState<SelectionState>(EMPTY_SELECTION)
  const [selectedDeviceId, setSelectedDeviceId] = React.useState("")
  const [recentTickets, setRecentTickets] = React.useState<SupportTicketRecord[]>([])
  const [highlightedTicketRef, setHighlightedTicketRef] = React.useState(initialRouteContext?.ticket_ref ?? null)
  const routeBootstrapRef = React.useRef<string | null>(null)
  const ticketFlyoutOpenRef = React.useRef<string | null>(null)

  const routeTargets = React.useMemo(
    () => resolveSupportRouteTargets(catalog, initialRouteContext),
    [catalog, initialRouteContext]
  )
  const initialRouteKey = React.useMemo(
    () => serializeRouteContext(initialRouteContext),
    [initialRouteContext]
  )

  const currentProduct = React.useMemo(
    () => (selectedProductId ? catalog.products.find((product) => product.id === selectedProductId) ?? null : null),
    [catalog.products, selectedProductId]
  )

  const currentTopic = React.useMemo(
    () => currentProduct?.topics.find((topic) => topic.id === selection.topicId) ?? null,
    [currentProduct, selection.topicId]
  )

  const currentArticle = React.useMemo(
    () => currentTopic?.articles.find((article) => article.id === selection.articleId) ?? null,
    [currentTopic, selection.articleId]
  )

  const devices = React.useMemo(
    () =>
      mergeDevicesWithContext(createMockDevices(selectedProfile?.merchantId, currentProduct?.id ?? ""), {
        device_id: initialRouteContext?.device_id,
        device_model: initialRouteContext?.device_model,
      }),
    [currentProduct?.id, initialRouteContext?.device_id, initialRouteContext?.device_model, selectedProfile?.merchantId]
  )

  React.useEffect(() => {
    if (!selectedProfile) {
      setRecentTickets([])
      return
    }

    const controller = new AbortController()

    fetch(`/api/support/tickets?merchantId=${encodeURIComponent(selectedProfile.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load tickets.")
        }

        return (await response.json()) as SupportTicketRecord[]
      })
      .then((tickets) => {
        setRecentTickets(tickets)
      })
      .catch((error: unknown) => {
        if ((error as Error).name === "AbortError") {
          return
        }

        setRecentTickets([])
      })

    return () => {
      controller.abort()
    }
  }, [selectedProfile])

  React.useEffect(() => {
    if (devices.length === 0) {
      setSelectedDeviceId("")
      return
    }

    setSelectedDeviceId((currentValue) => {
      if (devices.some((device) => device.id === currentValue)) {
        return currentValue
      }

      return devices[0]?.id ?? ""
    })
  }, [devices])

  const resetFlowState = React.useCallback(() => {}, [])

  const openSupportChat = React.useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("guide:open", {
        detail: {
          routeContext:
            initialRouteContext ?? { page: "dashboard", product: "offline_device" },
          entryLabel: "Support chat",
        },
      })
    )
  }, [initialRouteContext])

  const renderWithChatPanel = React.useCallback((content: React.ReactNode) => content, [])

  React.useEffect(() => {
    if (!initialRouteContext || routeBootstrapRef.current === initialRouteKey) {
      return
    }

    routeBootstrapRef.current = initialRouteKey
    setHighlightedTicketRef(initialRouteContext.ticket_ref ?? null)

    startRoutingSelection(() => {
      resetFlowState()

      if (routeTargets.mode === "quick_topic") {
        setSelectedProductId(null)
        setActiveQuickTopicLabel(routeTargets.topicRoutes[0]?.topic.label ?? null)
        setSelection(EMPTY_SELECTION)
      } else if (routeTargets.mode === "topic" || routeTargets.mode === "article") {
        setSelectedProductId(routeTargets.product?.id ?? null)
        setActiveQuickTopicLabel(null)
        setSelection(
          routeTargets.topic ? buildSelectionStateForTopic(routeTargets.topic, routeTargets.article) : EMPTY_SELECTION
        )
      } else {
        setSelectedProductId(routeTargets.product?.id ?? null)
        setActiveQuickTopicLabel(null)
        setSelection(EMPTY_SELECTION)
      }

      if (routeTargets.deviceId) {
        setSelectedDeviceId(routeTargets.deviceId)
      }
    })
  }, [initialRouteContext, initialRouteKey, resetFlowState, routeTargets, startRoutingSelection])

  const quickTopics = React.useMemo(() => buildQuickTopics(catalog.products), [catalog.products])
  const activeQuickTopicRoutes = React.useMemo(
    () => (activeQuickTopicLabel ? buildQuickTopicRoutes(catalog.products, activeQuickTopicLabel) : []),
    [activeQuickTopicLabel, catalog.products]
  )
  const sortedTickets = React.useMemo(
    () =>
      [...recentTickets].sort(
        (leftTicket, rightTicket) =>
          new Date(rightTicket.updatedAt).getTime() - new Date(leftTicket.updatedAt).getTime()
      ),
    [recentTickets]
  )
  const selectedTicket = React.useMemo(
    () => findTicketByReference(sortedTickets, highlightedTicketRef),
    [highlightedTicketRef, sortedTickets]
  )

  React.useEffect(() => {
    setActiveQuickTopicLabel((currentValue) => {
      if (quickTopics.length === 0) {
        return null
      }

      if (currentValue && quickTopics.some((topic) => topic.label === currentValue)) {
        return currentValue
      }

      return quickTopics[0]?.label ?? null
    })
  }, [quickTopics])

  const landingTicketRoute = React.useMemo(
    () => activeQuickTopicRoutes[0] ?? null,
    [activeQuickTopicRoutes]
  )

  const openTicketInSideCurtain = React.useCallback(
    ({
      product,
      topic,
      article,
      entryLabel,
    }: {
      product: SupportProduct
      topic: SupportTopic
      article?: SupportArticle | null
      entryLabel?: string
    }) => {
      if (typeof window === "undefined") {
        return
      }

      const routeContext: SupportRouteContext = {
        page: initialRouteContext?.page ?? "dashboard",
        product: getRouteProductForProduct(product) ?? initialRouteContext?.product ?? "offline_device",
        topic: topic.slug,
        faq: article?.slug,
        entity_type: initialRouteContext?.entity_type,
        entity_id: initialRouteContext?.entity_id,
        entity_state: initialRouteContext?.entity_state,
        device_id: product.isOfflineDevice ? selectedDeviceId || initialRouteContext?.device_id : undefined,
        device_model: product.isOfflineDevice ? product.id : initialRouteContext?.device_model,
      }

      const detail: SupportChatOpenDetail = {
        routeContext,
        entryLabel: entryLabel ?? article?.question ?? topic.label,
        ticketForm: true,
      }

      window.dispatchEvent(new CustomEvent("guide:open", { detail }))
    },
    [
      initialRouteContext?.device_id,
      initialRouteContext?.device_model,
      initialRouteContext?.entity_id,
      initialRouteContext?.entity_state,
      initialRouteContext?.entity_type,
      initialRouteContext?.page,
      initialRouteContext?.product,
      selectedDeviceId,
    ]
  )

  function returnToLanding() {
    resetFlowState()
    setSelectedProductId(null)
    setSelection(EMPTY_SELECTION)
  }

  function returnToPreviousLevel() {
    resetFlowState()

    if (activeQuickTopicLabel) {
      setSelectedProductId(null)
      setSelection(EMPTY_SELECTION)
      return
    }

    if (currentTopic && currentTopic.articles.length > 1) {
      setSelection({
        topicId: currentTopic.id,
        articleId: null,
        panelMode: "topic",
      })
      return
    }

    returnToLanding()
  }

  function openQuickTopic(topicLabel: string) {
    resetFlowState()
    setSelectedProductId(null)
    setActiveQuickTopicLabel(topicLabel)
    setSelection({
      topicId: null,
      articleId: null,
      panelMode: "faq-index",
    })
  }

  function openQuickTopicArticle(productId: string, topicId: string, articleId: string) {
    const product = catalog.products.find((candidate) => candidate.id === productId)
    const topic = product?.topics.find((candidate) => candidate.id === topicId)
    const article = topic?.articles.find((candidate) => candidate.id === articleId)

    if (!product || !topic || !article) {
      return
    }

    startRoutingSelection(() => {
      setSelectedProductId(productId)
      resetFlowState()

      if (article.routeToTicketDirectly) {
        openTicketInSideCurtain({ product, topic, article })
        return
      }

      setSelection({
        topicId: topic.id,
        articleId: article.id,
        panelMode: "article",
      })
    })
  }

  function openQuickTopicTicket(productId: string, topicId: string) {
    const product = catalog.products.find((candidate) => candidate.id === productId)
    const topic = product?.topics.find((candidate) => candidate.id === topicId)

    if (!product || !topic) {
      return
    }

    startRoutingSelection(() => {
      setSelectedProductId(productId)
      resetFlowState()
      openTicketInSideCurtain({ product, topic })
    })
  }

  function openArticle(articleId: string) {
    if (!currentProduct || !currentTopic) {
      return
    }

    const article = currentTopic.articles.find((candidate) => candidate.id === articleId)
    if (!article) {
      return
    }

    resetFlowState()

    if (article.routeToTicketDirectly) {
      openTicketInSideCurtain({ product: currentProduct, topic: currentTopic, article })
      return
    }

    setSelection({
      topicId: currentTopic.id,
      articleId: article.id,
      panelMode: "article",
    })
  }

  function openTicketPanel() {
    if (!currentProduct || !currentTopic) {
      return
    }

    openTicketInSideCurtain({ product: currentProduct, topic: currentTopic, article: currentArticle })
  }

  const ticketFlyoutKey =
    selection.panelMode === "ticket" && currentProduct && currentTopic
      ? [currentProduct.id, currentTopic.id, currentArticle?.id ?? "topic-only", selectedDeviceId].join("|")
      : null

  React.useEffect(() => {
    if (!ticketFlyoutKey || !currentProduct || !currentTopic || ticketFlyoutOpenRef.current === ticketFlyoutKey) {
      return
    }

    ticketFlyoutOpenRef.current = ticketFlyoutKey
    openTicketInSideCurtain({ product: currentProduct, topic: currentTopic, article: currentArticle })
  }, [currentArticle, currentProduct, currentTopic, openTicketInSideCurtain, ticketFlyoutKey])

  if (selection.panelMode === "landing" && variant === "chat-first") {
    return (
      <div className="space-y-6">
        <SupportChatFirstResourcesSection
          quickTopics={quickTopics}
          supportVideos={catalog.supportVideos}
          onSelectQuickTopic={openQuickTopic}
        />

        {isRoutingSelection ? (
          <p className="text-sm text-muted-foreground">Opening the selected support path...</p>
        ) : null}
      </div>
    )
  }

  if (selection.panelMode === "landing") {
    return renderWithChatPanel(
      <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-card">
        <Card className={cn(HOME_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
          <CardContent className="min-h-0 flex-1 overflow-y-auto p-0">
            <div className="px-4 pt-4 sm:px-6">
              <PageBreadcrumbs items={[{ label: "Support" }]} />
            </div>
            <SupportHomeHelpSection
              quickTopics={quickTopics}
              onOpenChat={openSupportChat}
              onSelectQuickAction={(value) => {
                if (value === "raise-ticket") {
                  if (landingTicketRoute) {
                    openQuickTopicTicket(landingTicketRoute.product.id, landingTicketRoute.topic.id)
                  }
                  return
                }

                openQuickTopic(value)
              }}
            />

            <SupportIssueHistorySection
              tickets={sortedTickets}
              selectedTicket={selectedTicket}
              onSelectTicket={setHighlightedTicketRef}
            />

            <SupportTopicsPreviewSection
              quickTopics={quickTopics}
              onSelectQuickTopic={openQuickTopic}
            />

            <section className="px-4 py-5 sm:px-6">
              <SupportVideosPreviewSection
                videos={catalog.supportVideos}
                title="Tutorial Videos"
                titleClassName="text-[22px] leading-7 text-[#414942]"
              />
            </section>

            {isRoutingSelection ? (
              <div className="px-4 py-4 sm:px-6">
                <p className="text-sm text-muted-foreground">Opening the selected support path...</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (selection.panelMode === "faq-index") {
    return renderWithChatPanel(
      quickTopics.length > 0 ? (
        <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
          <PageBreadcrumbs
            items={[
              { label: "Support", onClick: returnToLanding },
              { label: "All topics" },
            ]}
            className="shrink-0 px-4 pt-4 sm:px-6"
          />

          <QuickTopicsPanel
            quickTopics={quickTopics}
            activeTopicLabel={activeQuickTopicLabel}
            routes={activeQuickTopicRoutes}
            onSelectTopic={openQuickTopic}
            onSelectArticle={openQuickTopicArticle}
          />
        </div>
      ) : null
    )
  }

  if (!currentProduct || !currentTopic) {
    return renderWithChatPanel(
      <Card className={cn(HOME_CARD_CLASS, "gap-2")}>
        <CardContent className="p-6 text-sm text-muted-foreground">
          We could not resolve the selected support path. Return to the Support home and try again.
        </CardContent>
      </Card>
    )
  }

  if (selection.panelMode === "topic") {
    return renderWithChatPanel(
      <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
        <SupportPanelChrome
          items={["Support", currentProduct.label, currentTopic.label]}
          backLabel="Back to support"
          onBack={returnToLanding}
        />

        <Card className={cn(HOME_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
          <CardHeader className="shrink-0 border-b border-muted/60 py-5">
            <div className="space-y-2">
              <CardTitle className="text-2xl">{currentTopic.label}</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{currentProduct.label}</Badge>
                <Badge variant="secondary">{currentTopic.articles.length} FAQs</Badge>
              </div>
              <CardDescription>
                Choose the question that best matches the issue, or go straight to ticket creation if the merchant wants support now.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid gap-3">
              {currentTopic.articles.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => openArticle(article.id)}
                  className={cn(
                    "flex w-full items-start justify-between gap-4 rounded-[16px] px-4 py-4 text-left transition-colors",
                    HOME_SUBPANEL_CLASS,
                    "hover:bg-muted/55"
                  )}
                >
                  <div className="space-y-2">
                    <p className="font-medium">{article.question}</p>
                    <div className="flex flex-wrap gap-2">
                      {article.taggedVideos.length > 0 ? <Badge variant="outline">Video</Badge> : null}
                      {article.deviceCheck ? <Badge variant="secondary">Device check</Badge> : null}
                      {article.routeToTicketDirectly ? <Badge variant="destructive">Direct ticket</Badge> : null}
                    </div>
                  </div>

                  <CaretRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>

            <Card className={cn(HOME_CARD_CLASS, "bg-muted/20")}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-medium">Need human help instead?</p>
                  <p className="text-sm text-muted-foreground">
                    Skip the FAQ list and open the support request directly from this topic.
                  </p>
                </div>

                <Button type="button" size="lg" className="rounded-full" onClick={openTicketPanel}>
                  Raise a ticket
                </Button>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (selection.panelMode === "ticket") {
    return renderWithChatPanel(
      <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
        <SupportPanelChrome
          items={["Support", currentProduct.label, currentTopic.label, currentArticle?.question ?? "Ticket"]}
          backLabel="Back"
          onBack={returnToPreviousLevel}
        />

        <Card className={cn(HOME_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
          <CardHeader className="shrink-0 border-b border-muted/60 py-5">
            <div className="space-y-2">
              <CardTitle className="text-2xl">Ticket creation now opens in the side panel</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{currentProduct.label}</Badge>
                <Badge variant="secondary">{currentTopic.label}</Badge>
              </div>
              <CardDescription>
                The support side curtain has the latest ticket form. It opens with this context prefilled instead of using an in-page form.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="rounded-[16px] bg-muted/20 px-4 py-4 text-sm text-muted-foreground">
              If the side panel didn&apos;t open automatically, use the button below to continue the ticket flow there.
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" className="rounded-full" onClick={openTicketPanel}>
                Open ticket in side panel
              </Button>
              <Button type="button" size="lg" variant="outline" className="rounded-full" onClick={returnToPreviousLevel}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (currentArticle) {
    return renderWithChatPanel(
      <V2FaqArticlePanel
        topicLabel={activeQuickTopicLabel ?? currentTopic.label}
        article={currentArticle}
        onBackToHome={returnToLanding}
        onBackToTopic={returnToPreviousLevel}
        onOpenChat={openSupportChat}
        onRaiseTicket={openTicketPanel}
      />
    )
  }

  return renderWithChatPanel(
    <Card className={cn(HOME_CARD_CLASS, "gap-2")}>
      <CardContent className="p-6 text-sm text-muted-foreground">
        We could not resolve the selected support guidance. Return to the Support home and try again.
      </CardContent>
    </Card>
  )
}

function SupportPanelChrome({
  items,
  backLabel,
  onBack,
}: {
  items: string[]
  backLabel: string
  onBack: () => void
}) {
  return (
    <div className="flex shrink-0 flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {items.filter(Boolean).map((item, index) => (
          <React.Fragment key={`${item}-${index}`}>
            {index > 0 ? <CaretRight className="size-3.5 shrink-0 text-muted-foreground/70" /> : null}
            <span className={cn("truncate", index === items.filter(Boolean).length - 1 ? "text-foreground" : null)}>
              {item}
            </span>
          </React.Fragment>
        ))}
      </div>

      <Button type="button" variant="outline" className="self-start rounded-full" onClick={onBack}>
        <ArrowLeft className="size-4" />
        {backLabel}
      </Button>
    </div>
  )
}

function SupportChatFirstResourcesSection({
  quickTopics,
  supportVideos,
  onSelectQuickTopic,
}: {
  quickTopics: QuickTopic[]
  supportVideos: SupportVideo[]
  onSelectQuickTopic: (topicQuery: string) => void
}) {
  return (
    <Card className={HOME_CARD_CLASS}>
      <CardHeader className="space-y-2 p-6 pb-4">
        <CardTitle className="text-[22px] font-medium leading-7">Support library</CardTitle>
        <CardDescription>
          Browse common topics and troubleshooting videos when you want to explore fixes manually.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-8 px-6 pb-6 pt-0">
        {quickTopics.length > 0 ? (
          <div className="space-y-3">
            <div className="px-1">
              <p className="text-[16px] font-medium leading-5 text-foreground">All topics</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {quickTopics.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => onSelectQuickTopic(topic.query)}
                  className={SUPPORT_GRID_TILE_CLASS}
                >
                  <div className="flex min-w-0 items-center gap-3 pr-6">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f4f4f0] text-foreground/80">
                      <QuickTopicIconGlyph label={topic.label} className="size-4" />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium">{topic.label}</p>
                      <p className="text-[12px] leading-4 text-muted-foreground">
                        {topic.faqCount} FAQ{topic.faqCount === 1 ? "" : "s"} across {topic.productCount} device
                        {topic.productCount === 1 ? "" : "s"}/products
                      </p>
                    </div>
                  </div>

                  <CaretRight className={SUPPORT_GRID_TILE_CHEVRON_CLASS} />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <SupportVideosPreviewSection videos={supportVideos} />
      </CardContent>
    </Card>
  )
}

function SupportHomeHelpSection({
  quickTopics,
  onOpenChat,
  onSelectQuickAction,
}: {
  quickTopics: QuickTopic[]
  onOpenChat: () => void
  onSelectQuickAction: (value: string) => void
}) {
  const quickHelpLinks: QuickHelpLink[] = [
    { label: "Get payout report", actionValue: "Reports" },
    { label: "Request Paper roll", actionValue: "Device & Hardware" },
    { label: "VAS Activation", actionValue: "Merchant Services" },
  ]

  return (
    <section className="px-4 py-5 sm:px-6">
      <div className="rounded-[18px] border border-accent bg-[#fbfbf9] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <div className="flex flex-col items-center gap-2">
            <img src={SUPPORT_MODEL_AVATAR_SRC} alt="Guide support" className="size-16" />

            <CardTitle className="text-[32px] font-medium leading-10 text-[#171d1b]">
              We&apos;re here for your help
            </CardTitle>
          </div>

          <div className="flex w-full max-w-[620px] flex-wrap justify-center gap-2">
            {quickHelpLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                className="group inline-flex min-h-8 w-fit items-center justify-center gap-1.5 rounded-full border border-accent bg-white/72 px-3 py-1.5 text-xs font-medium text-[#171d1b] backdrop-blur transition-colors hover:bg-[#f4f8ee]"
                onClick={() => onSelectQuickAction(resolveQuickActionTarget(link.actionValue, quickTopics))}
              >
                <span className="whitespace-nowrap">{link.label}</span>
                <ArrowUpRight className="hidden size-3 shrink-0 text-[#171d1b] group-hover:block group-focus-visible:block" />
              </button>
            ))}
          </div>

          <Button
            type="button"
            className="h-11 w-full max-w-[240px] rounded-[12px] bg-[#005A59] px-4 text-sm font-medium text-white hover:bg-[#004848]"
            onClick={onOpenChat}
          >
            <ChatsCircle data-icon="inline-start" weight="bold" />
            Chat with us
          </Button>
        </div>
      </div>
    </section>
  )
}

function SupportTopicsPreviewSection({
  quickTopics,
  onSelectQuickTopic,
}: {
  quickTopics: QuickTopic[]
  onSelectQuickTopic: (topicQuery: string) => void
}) {
  const previewTopics = quickTopics.slice(0, 6)

  if (previewTopics.length === 0) {
    return null
  }

  return (
    <section className="px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-row items-center justify-between gap-4">
        <h2 className="text-[22px] font-medium leading-7 text-[#414942]">All topics</h2>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto px-0 text-sm text-[#005A59]"
          onClick={() => onSelectQuickTopic(previewTopics[0]?.query ?? "")}
        >
          View all
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {previewTopics.map((topic) => (
          <button
            key={topic.label}
            type="button"
            onClick={() => onSelectQuickTopic(topic.query)}
            className={SUPPORT_GRID_TILE_CLASS}
          >
            <div className="flex min-w-0 items-center gap-3 pr-6">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f4f4f0] text-[#717971]">
                <QuickTopicIconGlyph label={topic.label} className="size-5" />
              </span>

              <span className="min-w-0 truncate text-sm font-medium leading-5 text-[#171d1b]">
                {topic.label}
              </span>
            </div>

            <CaretRight className={SUPPORT_GRID_TILE_CHEVRON_CLASS} />
          </button>
        ))}
      </div>
    </section>
  )
}

function QuickTopicsPanel({
  quickTopics,
  activeTopicLabel,
  routes,
  onSelectTopic,
  onSelectArticle,
}: {
  quickTopics: QuickTopic[]
  activeTopicLabel: string | null
  routes: QuickTopicRoute[]
  onSelectTopic: (topicQuery: string) => void
  onSelectArticle: (productId: string, topicId: string, articleId: string) => void
}) {
  const [faqSearchQuery, setFaqSearchQuery] = React.useState("")
  const deferredFaqSearchQuery = React.useDeferredValue(faqSearchQuery)
  const normalizedFaqSearchQuery = normalizeSupportSearchText(deferredFaqSearchQuery)
  const faqArticles = React.useMemo(() => {
    const articlesByQuestion = new Map<string, SupportArticle>()

    for (const { topic } of routes) {
      for (const article of topic.articles) {
        const dedupeKey = article.question.trim().toLowerCase()

        if (!articlesByQuestion.has(dedupeKey)) {
          articlesByQuestion.set(dedupeKey, article)
        }
      }
    }

    return Array.from(articlesByQuestion.values())
  }, [routes])
  const filteredFaqArticles = React.useMemo(() => {
    if (!normalizedFaqSearchQuery) {
      return faqArticles
    }

    return faqArticles.filter((article) =>
      normalizeSupportSearchText(
        [
          article.question,
          article.productLabel,
          article.topicLabel,
          article.answerMarkdown,
          article.taggedVideos.join(" "),
          article.gapNote ?? "",
        ].join(" ")
      ).includes(normalizedFaqSearchQuery)
    )
  }, [faqArticles, normalizedFaqSearchQuery])
  const activeTopicPanelValue = activeTopicLabel ?? quickTopics[0]?.query ?? ""

  return (
    <Card className={cn(HOME_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
      <CardHeader className="shrink-0 gap-5 px-4 pb-3 pt-6 sm:px-6">
        <div className="flex flex-col gap-3">
          <CardTitle className="text-[24px] font-medium leading-8 text-[#171d1b]">All FAQs</CardTitle>
          <SupportSearchEntry
            value={faqSearchQuery}
            onValueChange={setFaqSearchQuery}
            placeholder="Search FAQs"
            className="max-w-[560px]"
          />
        </div>

        {quickTopics.length > 0 ? (
          <Tabs value={activeTopicPanelValue} onValueChange={onSelectTopic} className="-mx-4 gap-0 sm:-mx-6">
            <TabsList variant="line" className="w-full max-w-full justify-start gap-6 overflow-x-auto px-4 sm:px-6">
              {quickTopics.map((topic) => (
                <TabsTrigger
                  key={topic.label}
                  value={topic.query}
                  variant="line"
                  className="shrink-0 text-sm font-medium"
                >
                  {topic.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : null}
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-y-auto px-0 pb-3 pt-0">
        {filteredFaqArticles.length > 0 ? (
          <div>
            {filteredFaqArticles.map((article) => (
              <button
                key={article.id}
                type="button"
                className="relative flex min-h-14 w-full items-center justify-between gap-4 bg-white px-4 py-3 text-left transition-colors after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-sidebar-accent after:content-[''] last:after:hidden hover:bg-[#f8fbf4] sm:px-6 sm:after:inset-x-6"
                onClick={() => onSelectArticle(article.productId, article.topicId, article.id)}
              >
                <span className="min-w-0 text-sm leading-5 text-[#171d1b]">
                  {article.question}
                </span>
                <CaretRight className="size-4 shrink-0 text-[#414942]" />
              </button>
            ))}
          </div>
        ) : (
          <div className="mx-4 rounded-[16px] bg-muted/20 px-4 py-4 text-sm text-muted-foreground sm:mx-6">
            {faqArticles.length > 0
              ? "No FAQs match this search."
              : "No FAQs are available for this topic right now."}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function V2FaqArticlePanel({
  topicLabel,
  article,
  onBackToHome,
  onBackToTopic,
  onOpenChat,
  onRaiseTicket,
}: {
  topicLabel: string
  article: SupportArticle
  onBackToHome: () => void
  onBackToTopic: () => void
  onOpenChat: () => void
  onRaiseTicket: () => void
}) {
  return (
    <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
      <PageBreadcrumbs
        items={[
          { label: "Support", onClick: onBackToHome },
          { label: "All FAQs", onClick: onBackToTopic },
          { label: article.question },
        ]}
        className="shrink-0 px-4 pt-4 sm:px-6"
      />

      <Card className={cn(HOME_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
        <CardHeader className="shrink-0 gap-3 px-4 pb-4 pt-6 sm:px-6">
          <CardTitle className="text-[24px] font-medium leading-8 text-[#171d1b]">
            {article.question}
          </CardTitle>
        </CardHeader>

        <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
          <div className="space-y-8">
            <V2FaqAnswerBody answerMarkdown={article.answerMarkdown} />

            {article.taggedVideos.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">Related videos</p>
                <div className="flex flex-wrap gap-3">
                  {article.taggedVideos.map((video) => (
                    <V2FaqVideoCard key={video} title={video} />
                  ))}
                </div>
              </div>
            ) : null}

            <div className="pt-1">
              <p className="text-base font-medium leading-normal text-foreground">Still need help?</p>
              <p className="mt-2 text-sm text-[#7c7c67]">
                Chat with our agent or raise a ticket.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="h-9 rounded-[10px] bg-[#005A59] px-[13px] text-sm text-[#fbfbf9] hover:bg-[#004848]"
                  onClick={onOpenChat}
                >
                  Chat with us
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 rounded-[10px] border-[#e8e8e3] bg-white px-[13px] text-sm hover:bg-[#f8fbf4]"
                  onClick={onRaiseTicket}
                >
                  Raise a ticket
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function V2FaqAnswerBody({ answerMarkdown }: { answerMarkdown: string }) {
  const blocks = React.useMemo(() => parseMarkdownBlocks(answerMarkdown), [answerMarkdown])

  return (
    <div className="space-y-4 text-[15px] leading-6 text-[#414942]">
      {blocks.map((block, index) => {
        if (block.type === "ordered") {
          return (
            <ol key={`${block.type}-${index}`} className="space-y-2 pl-5 text-[15px] leading-6">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="list-decimal">
                  {renderInlineMarkdown(item, `${index}-${itemIndex}`)}
                </li>
              ))}
            </ol>
          )
        }

        if (block.type === "unordered") {
          return (
            <ul key={`${block.type}-${index}`} className="space-y-2 pl-5 text-[15px] leading-6">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="list-disc">
                  {renderInlineMarkdown(item, `${index}-${itemIndex}`)}
                </li>
              ))}
            </ul>
          )
        }

        if (block.type === "note") {
          return (
            <div
              key={`${block.type}-${index}`}
              className="rounded-[12px] border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-[15px] leading-6 text-amber-950 dark:text-amber-100"
            >
              {renderInlineMarkdown(block.value, `${index}`)}
            </div>
          )
        }

        if (isStandaloneMarkdownHeading(block.value)) {
          return (
            <p key={`${block.type}-${index}`} className="pt-1 text-sm font-semibold leading-5 text-[#171d1b]">
              {stripStandaloneMarkdownHeading(block.value)}
            </p>
          )
        }

        return (
          <p key={`${block.type}-${index}`} className="text-[15px] leading-6">
            {renderInlineMarkdown(block.value, `${index}`)}
          </p>
        )
      })}
    </div>
  )
}

function isStandaloneMarkdownHeading(value: string) {
  return /^\*\*[^*]+\*\*$/.test(value.trim())
}

function stripStandaloneMarkdownHeading(value: string) {
  return value.trim().replace(/^\*\*/, "").replace(/\*\*$/, "")
}

function V2FaqVideoCard({ title }: { title: string }) {
  return (
    <div className="w-[178px] space-y-2">
      <div className="relative h-[100px] overflow-hidden rounded-[8px] border border-[#e8e8e3] bg-[linear-gradient(135deg,#d8d9d2_0%,#fafaf7_50%,#c9d5e7_100%)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.55),transparent_52%),linear-gradient(180deg,rgba(0,0,0,0.06),rgba(0,0,0,0.18))]" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-[2px]">
            <Play className="size-5" weight="fill" />
          </span>
        </div>
      </div>
      <p className="text-sm leading-[20.02px] text-foreground">{title}</p>
    </div>
  )
}

function QuickTopicIconGlyph({
  label,
  className,
}: {
  label: string
  className?: string
}) {
  const normalizedLabel = label.toLowerCase()

  if (normalizedLabel.includes("terminal") || normalizedLabel.includes("hardware")) {
    return <DeviceMobile className={className} weight="regular" />
  }

  if (normalizedLabel.includes("upi")) {
    return <Upi className={className} weight="regular" />
  }

  if (normalizedLabel.includes("payment")) {
    return <CreditCard className={className} weight="regular" />
  }

  if (normalizedLabel.includes("settlement") || normalizedLabel.includes("mpr")) {
    return <Receipt className={className} weight="regular" />
  }

  if (normalizedLabel.includes("emi")) {
    return <CurrencyCircleDollar className={className} weight="regular" />
  }

  if (normalizedLabel.includes("dcc") || normalizedLabel.includes("currency")) {
    return <ArrowsClockwise className={className} weight="regular" />
  }

  if (normalizedLabel.includes("merchant service")) {
    return <Lightning className={className} weight="regular" />
  }

  if (normalizedLabel.includes("growth")) {
    return <ChartBar className={className} weight="regular" />
  }

  if (normalizedLabel.includes("training")) {
    return <GraduationCap className={className} weight="regular" />
  }

  if (normalizedLabel.includes("vas") || normalizedLabel.includes("value added")) {
    return <Lightning className={className} weight="regular" />
  }

  return <Wrench className={className} weight="regular" />
}

function buildQuickTopicRoutes(products: SupportProduct[], topicLabel: string): QuickTopicRoute[] {
  return products.flatMap((product) =>
    product.topics
      .filter((topic) => topic.label === topicLabel)
      .map((topic) => ({
        product,
        topic,
      }))
  )
}

function buildQuickTopics(products: SupportProduct[]): QuickTopic[] {
  const topicsByLabel = new Map<
    string,
    {
      faqCount: number
      productIds: Set<string>
    }
  >()

  for (const product of products) {
    for (const topic of product.topics) {
      const entry = topicsByLabel.get(topic.label) ?? {
        faqCount: 0,
        productIds: new Set<string>(),
      }

      entry.faqCount += topic.articles.length
      entry.productIds.add(product.id)
      topicsByLabel.set(topic.label, entry)
    }
  }

  return Array.from(topicsByLabel.entries()).map(([label, entry]) => ({
    label,
    query: label,
    faqCount: entry.faqCount,
    productCount: entry.productIds.size,
  }))
}

function resolveQuickActionTarget(actionValue: string, quickTopics: QuickTopic[]) {
  if (actionValue === "Merchant Services") {
    return (
      quickTopics.find((topic) => topic.label === "Merchant Services")?.query ??
      quickTopics.find((topic) => topic.label.includes("VAS"))?.query ??
      quickTopics.find((topic) => topic.label === "Account & Access")?.query ??
      actionValue
    )
  }

  return actionValue
}

function getRouteProductForProduct(product: SupportProduct): SupportFabProduct | null {
  if (product.isOfflineDevice) {
    return "offline_device"
  }

  if (product.id === "pine-checkout") {
    return "pine_checkout"
  }

  if (product.id === "upi") {
    return "upi"
  }

  if (product.id === "dcc-dynamic-currency-conversion") {
    return "dcc"
  }

  if (product.id === "vas-value-added-services") {
    return "vas"
  }

  if (product.id === "growthhub") {
    return "growthhub"
  }

  if (product.id === "training-requests") {
    return "training"
  }

  return null
}

function buildSelectionStateForTopic(topic: SupportTopic, article?: SupportArticle | null): SelectionState {
  if (article) {
    return {
      topicId: topic.id,
      articleId: article.id,
      panelMode: article.routeToTicketDirectly ? "ticket" : "article",
    }
  }

  if (topic.routeToTicketDirectly || topic.articles.length === 0) {
    return {
      topicId: topic.id,
      articleId: null,
      panelMode: "ticket",
    }
  }

  if (topic.articles.length === 1) {
    const firstArticle = topic.articles[0]

    return {
      topicId: topic.id,
      articleId: firstArticle?.id ?? null,
      panelMode: firstArticle?.routeToTicketDirectly ? "ticket" : "article",
    }
  }

  return {
    topicId: topic.id,
    articleId: null,
    panelMode: "topic",
  }
}

function serializeRouteContext(context: SupportRouteContext | null | undefined) {
  if (!context) {
    return "support-route:none"
  }

  return [
    context.page,
    context.product,
    context.topic,
    context.faq,
    context.entity_type,
    context.entity_id,
    context.entity_state,
    context.device_id,
    context.device_model,
    context.ticket_ref,
  ]
    .map((value) => value ?? "")
    .join("|")
}

type MarkdownBlock =
  | { type: "paragraph"; value: string }
  | { type: "ordered"; items: string[] }
  | { type: "unordered"; items: string[] }
  | { type: "note"; value: string }

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.split("\n")
  const blocks: MarkdownBlock[] = []
  let lineIndex = 0

  while (lineIndex < lines.length) {
    const currentLine = lines[lineIndex].trim()
    if (!currentLine) {
      lineIndex += 1
      continue
    }

    if (/^\d+\.\s+/.test(currentLine)) {
      const items: string[] = []
      while (lineIndex < lines.length && /^\d+\.\s+/.test(lines[lineIndex].trim())) {
        items.push(lines[lineIndex].trim().replace(/^\d+\.\s+/, ""))
        lineIndex += 1
      }
      blocks.push({ type: "ordered", items })
      continue
    }

    if (/^-\s+/.test(currentLine)) {
      const items: string[] = []
      while (lineIndex < lines.length && /^-\s+/.test(lines[lineIndex].trim())) {
        items.push(lines[lineIndex].trim().replace(/^-\s+/, ""))
        lineIndex += 1
      }
      blocks.push({ type: "unordered", items })
      continue
    }

    if (/^>\s+/.test(currentLine)) {
      blocks.push({ type: "note", value: currentLine.replace(/^>\s+/, "") })
      lineIndex += 1
      continue
    }

    blocks.push({ type: "paragraph", value: currentLine })
    lineIndex += 1
  }

  return blocks
}

function renderInlineMarkdown(value: string, keyPrefix: string) {
  const parts = value.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).filter(Boolean)

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`${keyPrefix}-${index}`} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={`${keyPrefix}-${index}`}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.92em] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      )
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={`${keyPrefix}-${index}`} className="font-medium italic">
          {part.slice(1, -1)}
        </em>
      )
    }

    return <React.Fragment key={`${keyPrefix}-${index}`}>{part}</React.Fragment>
  })
}

export { SupportExperience }
