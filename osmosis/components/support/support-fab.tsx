"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import Image from "next/image"
import {
  ArrowsClockwise,
  CaretRight,
  ChartBar,
  CheckCircle,
  CircleNotch,
  CreditCard,
  CurrencyCircleDollar,
  DeviceMobile,
  GraduationCap,
  Lightning,
  MagnifyingGlass,
  Paperclip,
  Upi,
  Receipt,
  WarningCircle,
  Wrench,
  X,
} from "@/lib/reicon"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  OFFLINE_DEVICE_DEFAULT_PRODUCT_ID,
  buildFabTopicShortcuts,
  buildSupportHref,
  findArticleRoutes,
  findTopicRoutes,
  mergeDevicesWithContext,
  parseSupportRouteContext,
  resolveFabContext,
} from "@/lib/support/navigation"
import {
  type SupportSearchFaqResult,
  type SupportSearchTopicResult,
  searchSupportFaqs,
  searchSupportTopics,
} from "@/lib/support/search"
import {
  createMockDevices,
  type SupportArticle,
  type SupportCatalog,
  type SupportChatFeedback,
  type SupportChatRecord,
  type SupportDevice,
  type SupportDiagnosticResult,
  type SupportFabProduct,
  type SupportProduct,
  type SupportRouteContext,
  type SupportTicketPriority,
  type SupportTicketAttachment,
  type SupportTicketRecord,
  type SupportTopic,
} from "@/lib/support/types"
import { cn } from "@/lib/utils"

type SupportCatalogProducts = Pick<SupportCatalog, "products">

type SupportFabProps = {
  catalog: SupportCatalogProducts
}

type SupportChatOpenDetail = {
  routeContext?: SupportRouteContext | null
  entryLabel?: string
  ticketIntent?: boolean
  ticketForm?: boolean
  ticketReference?: string | null
}

type FabMode = "launcher" | "terminal_chat" | "context_chat" | "ticket_form" | "ticket_status"
type TerminalIssueKey =
  | "device_not_responding"
  | "network_or_sim_issue"
  | "restarting_or_blank_display"
  | "printer_or_receipt_issue"
  | "battery_or_tamper_issue"
  | "other_terminal_issue"

type HealthCheckState = "idle" | "running" | "skipped" | "completed"
type ResolutionState = "idle" | "resolved" | "unresolved"
type TicketStage = "idle" | "prompt" | "draft" | "submitted"

type TerminalIssueOption = {
  key: TerminalIssueKey
  label: string
  description: string
  entityState: string | null
  articles: SupportArticle[]
}

type InlineSupportSelection = {
  routeContext: SupportRouteContext
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle | null
}

type SupportChatSaveInput = Omit<
  SupportChatRecord,
  "id" | "merchantId" | "merchantName" | "createdAt" | "updatedAt"
> & {
  id?: string
}

const TERMINAL_TOPIC_ALIAS = "terminal_issues"
const TERMINAL_TOPIC_SLUG = "terminal-and-hardware-issues"

const PRIORITY_OPTIONS: Array<{ value: SupportTicketPriority; label: string }> = [
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
]

const CURTAIN_HEADER_TITLE_CLASS = "truncate text-base font-semibold tracking-tight"
const CURTAIN_SECTION_TITLE_CLASS = "text-sm font-medium"
const CURTAIN_ITEM_TITLE_CLASS = "text-sm leading-5 font-medium"
const CURTAIN_BODY_TEXT_CLASS = "text-sm leading-6"
const CURTAIN_META_TEXT_CLASS = "text-xs text-muted-foreground"
const CURTAIN_META_LONG_CLASS = "text-xs leading-[18px] text-muted-foreground"
const CURTAIN_META_LABEL_CLASS = "text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground"
const CURTAIN_TICKET_TEXT_CLASS = "text-sm leading-6 text-muted-foreground"
const CURTAIN_USER_META_TEXT_CLASS = "text-xs text-secondary-foreground/80"

function SupportFab({ catalog }: SupportFabProps) {
  const { isAuthenticated, selectedProfile } = useAuthFlow()
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchParamsString = searchParams.toString()

  const [isOpen, setIsOpen] = React.useState(false)
  const [fabMode, setFabMode] = React.useState<FabMode>("launcher")
  const [searchQuery, setSearchQuery] = React.useState("")
  const deferredSearchQuery = React.useDeferredValue(searchQuery)
  const [isDesktop, setIsDesktop] = React.useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : false
  )
  const [recentTickets, setRecentTickets] = React.useState<SupportTicketRecord[]>([])
  const [recentChats, setRecentChats] = React.useState<SupportChatRecord[]>([])
  const [activeChatRecord, setActiveChatRecord] = React.useState<SupportChatRecord | null>(null)

  const [selectedDeviceId, setSelectedDeviceId] = React.useState("")
  const [selectedIssueKey, setSelectedIssueKey] = React.useState<TerminalIssueKey | null>(null)
  const [selectedArticleId, setSelectedArticleId] = React.useState<string | null>(null)
  const [healthCheckState, setHealthCheckState] = React.useState<HealthCheckState>("idle")
  const [latestDiagnostic, setLatestDiagnostic] = React.useState<SupportDiagnosticResult | null>(null)
  const [healthCheckError, setHealthCheckError] = React.useState<string | null>(null)
  const [resolutionState, setResolutionState] = React.useState<ResolutionState>("idle")
  const [ticketStage, setTicketStage] = React.useState<TicketStage>("idle")
  const [priority, setPriority] = React.useState<SupportTicketPriority>("medium")
  const [notes, setNotes] = React.useState("")
  const [isSubmittingTicket, setIsSubmittingTicket] = React.useState(false)
  const [ticketError, setTicketError] = React.useState<string | null>(null)
  const [submittedTicket, setSubmittedTicket] = React.useState<SupportTicketRecord | null>(null)
  const [contextChatSelection, setContextChatSelection] = React.useState<InlineSupportSelection | null>(null)
  const [contextChatEntryLabel, setContextChatEntryLabel] = React.useState("")
  const [contextChatInitialTicketIntent, setContextChatInitialTicketIntent] = React.useState(false)
  const [ticketStatusTicket, setTicketStatusTicket] = React.useState<SupportTicketRecord | null>(null)
  const [ticketStatusHref, setTicketStatusHref] = React.useState("")
  const [ticketFormSelection, setTicketFormSelection] = React.useState<InlineSupportSelection | null>(null)
  const [ticketFormEntryLabel, setTicketFormEntryLabel] = React.useState("")

  const shortcutsRef = React.useRef<HTMLDivElement | null>(null)
  const searchInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const mediaQuery = window.matchMedia("(min-width: 1024px)")
    const syncDesktopState = () => {
      setIsDesktop(mediaQuery.matches)
    }

    syncDesktopState()
    mediaQuery.addEventListener("change", syncDesktopState)

    return () => {
      mediaQuery.removeEventListener("change", syncDesktopState)
    }
  }, [])

  const resetTerminalOutcome = React.useCallback(() => {
    setHealthCheckState("idle")
    setLatestDiagnostic(null)
    setHealthCheckError(null)
    setResolutionState("idle")
    setTicketStage("idle")
    setPriority("medium")
    setNotes("")
    setIsSubmittingTicket(false)
    setTicketError(null)
    setSubmittedTicket(null)
  }, [])

  const resetTerminalChat = React.useCallback(
    (options?: { preserveDevice?: boolean }) => {
      if (!options?.preserveDevice) {
        setSelectedDeviceId("")
      }
      setSelectedIssueKey(null)
      setSelectedArticleId(null)
      resetTerminalOutcome()
    },
    [resetTerminalOutcome]
  )

  React.useEffect(() => {
    setIsOpen(false)
    setFabMode("launcher")
    setSearchQuery("")
    resetTerminalChat()
    setContextChatSelection(null)
    setContextChatEntryLabel("")
    setContextChatInitialTicketIntent(false)
    setTicketStatusTicket(null)
    setTicketStatusHref("")
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
    setActiveChatRecord(null)
  }, [pathname, resetTerminalChat, searchParamsString])

  React.useEffect(() => {
    if (!isOpen && searchQuery) {
      setSearchQuery("")
    }
  }, [isOpen, searchQuery])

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
    if (!selectedProfile) {
      setRecentChats([])
      return
    }

    const controller = new AbortController()

    fetch(`/api/support/chats?merchantId=${encodeURIComponent(selectedProfile.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load chats.")
        }

        return (await response.json()) as SupportChatRecord[]
      })
      .then((chats) => {
        setRecentChats(chats)
      })
      .catch((error: unknown) => {
        if ((error as Error).name === "AbortError") {
          return
        }

        setRecentChats([])
      })

    return () => {
      controller.abort()
    }
  }, [selectedProfile])

  const fabContext = React.useMemo(
    () => resolveFabContext(pathname ?? "", new URLSearchParams(searchParamsString)),
    [pathname, searchParamsString]
  )

  const topicShortcuts = React.useMemo(
    () => (fabContext ? buildFabTopicShortcuts(catalog, fabContext) : []),
    [catalog, fabContext]
  )
  const topicSearchResults = React.useMemo(
    () =>
      fabContext
        ? searchSupportTopics(catalog.products, deferredSearchQuery, {
            routeProduct: fabContext.product,
            deviceModel: fabContext.device_model,
          })
        : [],
    [catalog.products, deferredSearchQuery, fabContext]
  )
  const faqSearchResults = React.useMemo(
    () =>
      fabContext
        ? searchSupportFaqs(catalog.products, deferredSearchQuery, {
            routeProduct: fabContext.product,
            deviceModel: fabContext.device_model,
          })
        : [],
    [catalog.products, deferredSearchQuery, fabContext]
  )
  const isSearchActive = deferredSearchQuery.trim().length > 0

  const openTicket = React.useMemo(
    () => recentTickets.find((ticket) => ticket.status === "open") ?? null,
    [recentTickets]
  )

  const continueHref = React.useMemo(() => {
    if (!openTicket) {
      return buildSupportHref({
        page: fabContext?.page,
        product: fabContext?.product,
      })
    }

    return buildSupportHref({
      page: fabContext?.page,
      product: fabContext?.product,
      ticket_ref: openTicket.reference,
    })
  }, [fabContext?.page, fabContext?.product, openTicket])

  const seeAllHref = React.useMemo(
    () =>
      buildSupportHref({
        page: fabContext?.page,
        product: fabContext?.product,
      }),
    [fabContext?.page, fabContext?.product]
  )

  const terminalProduct = React.useMemo(() => {
    const offlineProducts = catalog.products.filter((product) => product.isOfflineDevice)
    const normalizedModel = normalizeSupportValue(fabContext?.device_model ?? OFFLINE_DEVICE_DEFAULT_PRODUCT_ID)

    return (
      offlineProducts.find((product) => product.id === normalizedModel) ??
      offlineProducts.find((product) => product.id === OFFLINE_DEVICE_DEFAULT_PRODUCT_ID) ??
      offlineProducts[0] ??
      null
    )
  }, [catalog.products, fabContext?.device_model])

  const terminalTopic = React.useMemo(
    () => terminalProduct?.topics.find((topic) => topic.slug === TERMINAL_TOPIC_SLUG) ?? null,
    [terminalProduct]
  )

  const terminalDevices = React.useMemo(
    () =>
      mergeDevicesWithContext(createMockDevices(selectedProfile?.merchantId, terminalProduct?.id ?? ""), {
        device_id: fabContext?.device_id,
        device_model: fabContext?.device_model,
      }),
    [fabContext?.device_id, fabContext?.device_model, selectedProfile?.merchantId, terminalProduct?.id]
  )

  const terminalIssueOptions = React.useMemo(
    () => buildTerminalIssueOptions(terminalTopic?.articles ?? []),
    [terminalTopic?.articles]
  )

  const selectedIssue = React.useMemo(
    () => terminalIssueOptions.find((option) => option.key === selectedIssueKey) ?? null,
    [selectedIssueKey, terminalIssueOptions]
  )

  const selectedArticle = React.useMemo(() => {
    if (!selectedIssue || selectedIssue.articles.length === 0) {
      return null
    }

    return (
      selectedIssue.articles.find((article) => article.id === selectedArticleId) ??
      (selectedIssue.articles.length === 1 ? selectedIssue.articles[0] ?? null : null)
    )
  }, [selectedArticleId, selectedIssue])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const handleExternalOpen = (event: Event) => {
      const detail =
        event instanceof CustomEvent ? (event.detail as SupportChatOpenDetail | undefined) : undefined

      setIsOpen(true)

      if (detail?.ticketReference) {
        const matchingTicket =
          recentTickets.find((ticket) => ticket.reference === detail.ticketReference) ?? null

        if (matchingTicket) {
          setFabMode("ticket_status")
          setTicketStatusTicket(matchingTicket)
          setTicketStatusHref(
            buildSupportHref({
              page: fabContext?.page,
              product: fabContext?.product,
              ticket_ref: matchingTicket.reference,
            })
          )
        }
        return
      }

      if (!detail?.routeContext) {
        return
      }

      const selection = resolveInlineSupportSelection(catalog, detail.routeContext)
      if (!selection) {
        return
      }

      if (detail.ticketForm) {
        resetTerminalChat()
        setFabMode("ticket_form")
        setContextChatSelection(null)
        setContextChatEntryLabel("")
        setContextChatInitialTicketIntent(false)
        setTicketStatusTicket(null)
        setTicketStatusHref("")
        setTicketFormSelection(selection)
        setTicketFormEntryLabel(detail.entryLabel ?? selection.article?.question ?? selection.topic.label)
        setActiveChatRecord(null)
        return
      }

      if (selection.topic.slug === TERMINAL_TOPIC_SLUG) {
        setFabMode("terminal_chat")
        setContextChatSelection(null)
        setContextChatEntryLabel("")
        setContextChatInitialTicketIntent(false)
        setTicketStatusTicket(null)
        setTicketStatusHref("")
        setTicketFormSelection(null)
        setTicketFormEntryLabel("")
        setActiveChatRecord(null)

        if (selection.article) {
          const matchingIssue = terminalIssueOptions.find((issueOption) =>
            issueOption.articles.some((candidate) => candidate.id === selection.article?.id)
          )

          if (matchingIssue) {
            setSelectedIssueKey(matchingIssue.key)
            setSelectedArticleId(selection.article.id)
            resetTerminalOutcome()

            if (detail.ticketIntent) {
              setResolutionState("unresolved")
              setTicketStage("draft")
            }
          }
        }

        return
      }

      setFabMode("context_chat")
      setContextChatSelection(selection)
      setContextChatEntryLabel(detail.entryLabel ?? selection.article?.question ?? selection.topic.label)
      setContextChatInitialTicketIntent(Boolean(detail.ticketIntent))
      setTicketStatusTicket(null)
      setTicketStatusHref("")
      setTicketFormSelection(null)
      setTicketFormEntryLabel("")
      setActiveChatRecord(null)
    }

    window.addEventListener("support-chat:open", handleExternalOpen)

    return () => {
      window.removeEventListener("support-chat:open", handleExternalOpen)
    }
  }, [catalog, fabContext, recentTickets, resetTerminalChat, resetTerminalOutcome, terminalIssueOptions])

  const shouldHideFab =
    !isAuthenticated ||
    !selectedProfile ||
    pathname?.startsWith("/auth") ||
    fabContext === null

  React.useEffect(() => {
    if (terminalDevices.length === 0) {
      setSelectedDeviceId("")
      return
    }

    setSelectedDeviceId((currentValue) => {
      if (terminalDevices.some((device) => device.id === currentValue)) {
        return currentValue
      }

      return terminalDevices[0]?.id ?? ""
    })
  }, [terminalDevices])

  const handleBackToLauncher = React.useCallback(() => {
    setFabMode("launcher")
    setContextChatSelection(null)
    setContextChatEntryLabel("")
    setContextChatInitialTicketIntent(false)
    setTicketStatusTicket(null)
    setTicketStatusHref("")
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
    setActiveChatRecord(null)
  }, [])

  const persistChatRecord = React.useCallback(
    async (input: SupportChatSaveInput) => {
      if (!selectedProfile) {
        return null
      }

      const response = await fetch("/api/support/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          merchantId: selectedProfile.id,
          merchantName: selectedProfile.businessName,
        }),
      })

      if (!response.ok) {
        throw new Error("Unable to save chat state.")
      }

      const record = (await response.json()) as SupportChatRecord
      setRecentChats((currentChats) => [record, ...currentChats.filter((candidate) => candidate.id !== record.id)])
      return record
    },
    [selectedProfile]
  )

  const handleRootOpenChange = (open: boolean) => {
    if (open) {
      setIsOpen(true)
    }
  }

  const handleNavigate = (href: string) => {
    setIsOpen(false)
    router.push(href)
  }

  const handleOpenTerminalChat = () => {
    if (!terminalTopic || terminalIssueOptions.length === 0) {
      return
    }

    setFabMode("terminal_chat")
    setSearchQuery("")
    setContextChatSelection(null)
    setContextChatEntryLabel("")
    setContextChatInitialTicketIntent(false)
    setTicketStatusTicket(null)
    setTicketStatusHref("")
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
    setActiveChatRecord(null)
  }

  const handleBackToTopics = () => {
    setSearchQuery("")
    resetTerminalChat()
    handleBackToLauncher()
  }

  const handleRestartTerminalChat = () => {
    resetTerminalChat({ preserveDevice: true })
  }

  const handleSelectTerminalDevice = (deviceId: string) => {
    setSelectedDeviceId(deviceId)
    resetTerminalChat({ preserveDevice: true })
  }

  const handleSelectIssue = (issueKey: TerminalIssueKey) => {
    const issue = terminalIssueOptions.find((candidate) => candidate.key === issueKey) ?? null

    setSelectedIssueKey(issueKey)
    setSelectedArticleId(issue?.articles.length === 1 ? issue.articles[0]?.id ?? null : null)
    resetTerminalOutcome()
  }

  const handleSelectArticle = (articleId: string) => {
    setSelectedArticleId(articleId)
    resetTerminalOutcome()
  }

  const runHealthCheck = async () => {
    if (!terminalProduct || !selectedArticle || !selectedDeviceId) {
      return
    }

    setHealthCheckState("running")
    setHealthCheckError(null)
    setLatestDiagnostic(null)
    setResolutionState("idle")
    setTicketStage("idle")
    setTicketError(null)

    try {
      const response = await fetch("/api/support/health-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: terminalProduct.id,
          articleId: selectedArticle.id,
          deviceId: selectedDeviceId,
        }),
      })

      if (!response.ok) {
        throw new Error("Unable to run device diagnostics right now.")
      }

      const result = (await response.json()) as SupportDiagnosticResult
      setLatestDiagnostic(result)
      setHealthCheckState("completed")
    } catch (error) {
      setHealthCheckError((error as Error).message)
      setHealthCheckState("idle")
    }
  }

  const handleSkipHealthCheck = () => {
    setHealthCheckState("skipped")
    setHealthCheckError(null)
    setResolutionState("idle")
  }

  const handleResolutionChoice = (value: ResolutionState) => {
    setResolutionState(value)
    setTicketStage(value === "unresolved" ? "prompt" : "idle")
    setTicketError(null)
  }

  const handleStartTicketDraft = () => {
    setTicketStage("draft")
    setTicketError(null)
  }

  const handleOpenTicketStatus = (ticket = openTicket) => {
    if (!ticket) {
      return
    }

    setFabMode("ticket_status")
    setTicketStatusTicket(ticket)
    setTicketStatusHref(
      buildSupportHref({
        page: fabContext?.page,
        product: fabContext?.product,
        ticket_ref: ticket.reference,
      })
    )
    setContextChatSelection(null)
    setContextChatEntryLabel("")
    setContextChatInitialTicketIntent(false)
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
    setActiveChatRecord(null)
  }

  const handleOpenInlineSupportEntry = (href: string, entryLabel: string) => {
    const routeContext = readSupportRouteContextFromHref(href)
    if (!routeContext) {
      handleNavigate(href)
      return
    }

    const selection = resolveInlineSupportSelection(catalog, routeContext)
    if (!selection) {
      handleNavigate(href)
      return
    }

    if (selection.topic.slug === TERMINAL_TOPIC_SLUG) {
      handleOpenTerminalChat()

      if (selection.article) {
        const matchingIssue = terminalIssueOptions.find((issueOption) =>
          issueOption.articles.some((candidate) => candidate.id === selection.article?.id)
        )

        if (matchingIssue) {
          setSelectedIssueKey(matchingIssue.key)
          setSelectedArticleId(selection.article.id)
          resetTerminalOutcome()
        }
      }

      return
    }

    setFabMode("context_chat")
    setContextChatSelection(selection)
    setContextChatEntryLabel(entryLabel)
    setContextChatInitialTicketIntent(false)
    setTicketStatusTicket(null)
    setTicketStatusHref("")
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
    setActiveChatRecord(null)
  }

  const handleResumeChat = (chat: SupportChatRecord) => {
    if (chat.flow === "terminal") {
      const snapshot = chat.snapshot.terminal
      if (!snapshot) {
        return
      }

      setFabMode("terminal_chat")
      setActiveChatRecord(chat)
      setContextChatSelection(null)
      setContextChatEntryLabel("")
      setTicketStatusTicket(null)
      setTicketStatusHref("")
      setTicketFormSelection(null)
      setTicketFormEntryLabel("")
      setSelectedDeviceId(snapshot.deviceId ?? "")
      setSelectedIssueKey(isTerminalIssueKey(snapshot.issueKey) ? snapshot.issueKey : null)
      setSelectedArticleId(snapshot.articleId)
      setHealthCheckState(snapshot.healthCheckState)
      setLatestDiagnostic(snapshot.latestDiagnostic)
      setHealthCheckError(null)
      setResolutionState(snapshot.resolutionState)
      setTicketError(null)
      setPriority("medium")
      setNotes("")

      const linkedTicket = chat.ticketReference
        ? recentTickets.find((ticket) => ticket.reference === chat.ticketReference) ?? null
        : null
      setSubmittedTicket(linkedTicket)
      setTicketStage(linkedTicket ? "submitted" : snapshot.resolutionState === "unresolved" ? "prompt" : "idle")
      return
    }

    const snapshot = chat.snapshot.context
    if (!snapshot) {
      return
    }

    const selection = resolveInlineSupportSelection(catalog, snapshot.routeContext)
    if (!selection) {
      return
    }

    setFabMode("context_chat")
    setActiveChatRecord(chat)
    setContextChatEntryLabel(snapshot.entryLabel)
    setContextChatInitialTicketIntent(false)
    setContextChatSelection({
      ...selection,
      article:
        snapshot.articleId && selection.topic.articles.some((article) => article.id === snapshot.articleId)
          ? selection.topic.articles.find((article) => article.id === snapshot.articleId) ?? null
          : selection.article,
    })
    setTicketStatusTicket(null)
    setTicketStatusHref("")
    setTicketFormSelection(null)
    setTicketFormEntryLabel("")
  }

  const handleSubmitTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmittingTicket) {
      return
    }

    if (!selectedProfile || !terminalProduct || !terminalTopic || !selectedIssue || !selectedDeviceId) {
      return
    }

    const issueTitle = selectedArticle?.question ?? selectedIssue.label

    setIsSubmittingTicket(true)
    setTicketError(null)
    setTicketStage("draft")

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedProfile.id,
          merchantName: selectedProfile.businessName,
          productId: terminalProduct.id,
          productLabel: terminalProduct.label,
          topicId: terminalTopic.id,
          topicLabel: terminalTopic.label,
          articleId: selectedArticle?.id ?? null,
          issueTitle,
          deviceId: selectedDeviceId,
          diagnosticRunId: latestDiagnostic?.runId ?? null,
          stepsTried: buildFabStepsTried(selectedIssue, selectedArticle, latestDiagnostic, healthCheckState),
          priority,
          notes,
          entityType: "device",
          entityId: selectedDeviceId,
          entityState: selectedIssue.entityState,
        }),
      })

      if (!response.ok) {
        throw new Error("Ticket submission failed. Please try again.")
      }

      const ticket = (await response.json()) as SupportTicketRecord
      setRecentTickets((currentTickets) => [ticket, ...currentTickets.filter((candidate) => candidate.id !== ticket.id)])
      setSubmittedTicket(ticket)
      setTicketStage("submitted")
    } catch (error) {
      setTicketError((error as Error).message)
    } finally {
      setIsSubmittingTicket(false)
    }
  }

  React.useEffect(() => {
    if (
      fabMode !== "terminal_chat" ||
      !selectedProfile ||
      !fabContext ||
      !terminalProduct ||
      !terminalTopic ||
      !selectedIssue
    ) {
      return
    }

    let cancelled = false
    const feedback: SupportChatFeedback | null =
      resolutionState === "resolved" ? "solved" : resolutionState === "unresolved" ? "not_solved" : null
    const status =
      submittedTicket?.reference || activeChatRecord?.ticketReference
        ? "ticket_raised"
        : resolutionState === "resolved"
          ? "resolved"
          : resolutionState === "unresolved"
            ? "needs_follow_up"
            : "in_progress"

    const lastMessage = buildTerminalChatLastMessage({
      issue: selectedIssue,
      article: selectedArticle,
      healthCheckState,
      resolutionState,
      diagnostic: latestDiagnostic,
      ticketReference: submittedTicket?.reference ?? activeChatRecord?.ticketReference ?? null,
    })

    void persistChatRecord({
      ...(activeChatRecord?.flow === "terminal" ? { id: activeChatRecord.id } : {}),
      flow: "terminal",
      entryType: "terminal",
      title: selectedArticle?.question ?? selectedIssue.label,
      productId: terminalProduct.id,
      productLabel: terminalProduct.label,
      topicId: terminalTopic.id,
      topicLabel: terminalTopic.label,
      articleId: selectedArticle?.id ?? null,
      status,
      ticketReference: submittedTicket?.reference ?? activeChatRecord?.ticketReference ?? null,
      lastMessage,
      snapshot: {
        terminal: {
          routeContext: {
            ...fabContext,
            product: "offline_device",
            topic: terminalTopic.slug,
            faq: selectedArticle?.slug,
            device_model: terminalProduct.id,
            device_id: selectedDeviceId || undefined,
          },
          entryLabel: "Terminal issues",
          deviceId: selectedDeviceId || null,
          issueKey: selectedIssue.key,
          articleId: selectedArticle?.id ?? null,
          healthCheckState,
          latestDiagnostic,
          resolutionState,
          feedback,
        },
      },
    })
      .then((record) => {
        if (!cancelled && record) {
          setActiveChatRecord(record)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [
    activeChatRecord?.flow,
    activeChatRecord?.id,
    activeChatRecord?.ticketReference,
    fabContext,
    fabMode,
    healthCheckState,
    latestDiagnostic,
    persistChatRecord,
    resolutionState,
    selectedArticle,
    selectedDeviceId,
    selectedIssue,
    selectedProfile,
    submittedTicket?.reference,
    terminalProduct,
    terminalTopic,
  ])

  if (shouldHideFab) {
    return null
  }

  const activeTicketHref = submittedTicket
    ? buildSupportHref({
        page: fabContext.page,
        product: fabContext.product,
        ticket_ref: submittedTicket.reference,
      })
    : continueHref

  const bodyContent =
    fabMode === "terminal_chat" ? (
      <SupportFabTerminalChat
        product={terminalProduct}
        topic={terminalTopic}
        devices={terminalDevices}
        issueOptions={terminalIssueOptions}
        selectedDeviceId={selectedDeviceId}
        selectedIssue={selectedIssue}
        selectedArticle={selectedArticle}
        healthCheckState={healthCheckState}
        latestDiagnostic={latestDiagnostic}
        healthCheckError={healthCheckError}
        resolutionState={resolutionState}
        ticketStage={ticketStage}
        priority={priority}
        notes={notes}
        isSubmittingTicket={isSubmittingTicket}
        ticketError={ticketError}
        submittedTicket={submittedTicket}
        activeTicketHref={activeTicketHref}
        onSelectDevice={handleSelectTerminalDevice}
        onSelectIssue={handleSelectIssue}
        onSelectArticle={handleSelectArticle}
        onRunHealthCheck={runHealthCheck}
        onSkipHealthCheck={handleSkipHealthCheck}
        onSetResolution={handleResolutionChoice}
        onStartTicketDraft={handleStartTicketDraft}
        onPriorityChange={setPriority}
        onNotesChange={setNotes}
        onSubmitTicket={handleSubmitTicket}
        onBackToTopics={handleBackToTopics}
        onRestart={handleRestartTerminalChat}
        onNavigate={handleNavigate}
      />
    ) : fabMode === "context_chat" && contextChatSelection ? (
      <SupportFabContextChat
        chatRecord={activeChatRecord?.flow === "context" ? activeChatRecord : null}
        entryLabel={contextChatEntryLabel}
        selection={contextChatSelection}
        initialTicketIntent={contextChatInitialTicketIntent}
        selectedProfile={
          selectedProfile
            ? { id: selectedProfile.id, businessName: selectedProfile.businessName }
            : null
        }
        linkedTicket={
          activeChatRecord?.ticketReference
            ? recentTickets.find((ticket) => ticket.reference === activeChatRecord.ticketReference) ?? null
            : null
        }
        onSaveChat={persistChatRecord}
        onChatSaved={setActiveChatRecord}
        onTicketCreated={(ticket) => {
          setRecentTickets((currentTickets) => [ticket, ...currentTickets.filter((candidate) => candidate.id !== ticket.id)])
        }}
        onBack={handleBackToLauncher}
        onOpenTicketStatus={handleOpenTicketStatus}
        onSelectArticle={(articleId) => {
          setContextChatSelection((currentSelection) =>
            currentSelection
              ? {
                  ...currentSelection,
                  article: currentSelection.topic.articles.find((candidate) => candidate.id === articleId) ?? null,
                }
              : currentSelection
          )
        }}
      />
    ) : fabMode === "ticket_form" && ticketFormSelection ? (
      <SupportFabTicketForm
        selection={ticketFormSelection}
        entryLabel={ticketFormEntryLabel}
        selectedProfile={
          selectedProfile
            ? {
                id: selectedProfile.id,
                merchantId: selectedProfile.merchantId,
                businessName: selectedProfile.businessName,
              }
            : null
        }
        onTicketCreated={(ticket) => {
          setRecentTickets((currentTickets) => [ticket, ...currentTickets.filter((candidate) => candidate.id !== ticket.id)])
        }}
        onOpenTicketStatus={handleOpenTicketStatus}
        onBack={() => {
          handleBackToLauncher()
          setIsOpen(false)
        }}
      />
    ) : fabMode === "ticket_status" && ticketStatusTicket ? (
      <SupportFabTicketStatus
        ticket={ticketStatusTicket}
        href={ticketStatusHref}
        onBack={handleBackToLauncher}
        onNavigate={handleNavigate}
      />
    ) : (
      <SupportFabLauncher
        context={fabContext}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        isSearchActive={isSearchActive}
        topicSearchResults={topicSearchResults}
        faqSearchResults={faqSearchResults}
        tickets={recentTickets}
        chats={recentChats}
        topicShortcuts={topicShortcuts}
        seeAllHref={seeAllHref}
        shortcutsRef={shortcutsRef}
        onSearchChange={setSearchQuery}
        onNavigate={handleNavigate}
        onOpenTicketStatus={handleOpenTicketStatus}
        onOpenSupportEntry={handleOpenInlineSupportEntry}
        onOpenTerminalChat={handleOpenTerminalChat}
        onResumeChat={handleResumeChat}
      />
    )

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleRootOpenChange} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/32 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        {isDesktop ? (
          <Dialog.Popup
            initialFocus={false}
            className="fixed top-0 right-0 z-50 flex h-screen w-[min(520px,calc(100vw-1rem))] flex-col overflow-hidden bg-card text-card-foreground shadow-2xl ring-1 ring-border/60 duration-150 data-open:animate-in data-open:slide-in-from-right-8 data-open:fade-in-0 data-closed:animate-out data-closed:slide-out-to-right-8 data-closed:fade-out-0"
          >
            <SupportFabHeader onClose={() => setIsOpen(false)} />
            <div className="min-h-0 flex-1 overflow-y-auto p-4">{bodyContent}</div>
          </Dialog.Popup>
        ) : (
          <Dialog.Popup
            initialFocus={false}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[85vh] max-h-[85vh] flex-col overflow-hidden rounded-t-[28px] bg-card text-card-foreground shadow-2xl duration-150 data-open:animate-in data-open:slide-in-from-bottom-4 data-open:fade-in-0 data-closed:animate-out data-closed:slide-out-to-bottom-4 data-closed:fade-out-0"
          >
            <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-muted" />
            <SupportFabHeader onClose={() => setIsOpen(false)} />
            <div className="min-h-0 flex-1 overflow-y-auto p-4">{bodyContent}</div>
          </Dialog.Popup>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function SupportFabHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 bg-muted/35 px-4 py-5">
      <div className="min-w-0">
        <p className={CURTAIN_HEADER_TITLE_CLASS}>Support</p>
      </div>

      <Button type="button" size="icon-sm" variant="ghost" className="rounded-full" onClick={onClose}>
        <X className="size-4" />
      </Button>
    </div>
  )
}

type SupportFabLauncherProps = {
  context: NonNullable<ReturnType<typeof resolveFabContext>>
  searchQuery: string
  searchInputRef: React.RefObject<HTMLInputElement | null>
  isSearchActive: boolean
  topicSearchResults: SupportSearchTopicResult[]
  faqSearchResults: SupportSearchFaqResult[]
  tickets: SupportTicketRecord[]
  chats: SupportChatRecord[]
  topicShortcuts: ReturnType<typeof buildFabTopicShortcuts>
  seeAllHref: string
  shortcutsRef: React.RefObject<HTMLDivElement | null>
  onSearchChange: (value: string) => void
  onNavigate: (href: string) => void
  onOpenTicketStatus: (ticket: SupportTicketRecord) => void
  onOpenSupportEntry: (href: string, entryLabel: string) => void
  onOpenTerminalChat: () => void
  onResumeChat: (chat: SupportChatRecord) => void
}

function SupportFabLauncher({
  context,
  searchQuery,
  searchInputRef,
  isSearchActive,
  topicSearchResults,
  faqSearchResults,
  tickets,
  chats,
  topicShortcuts,
  seeAllHref,
  shortcutsRef,
  onSearchChange,
  onNavigate,
  onOpenTicketStatus,
  onOpenSupportEntry,
  onOpenTerminalChat,
  onResumeChat,
}: SupportFabLauncherProps) {
  const hasTickets = tickets.length > 0
  const hasChats = chats.length > 0
  const [activityTab, setActivityTab] = React.useState<"tickets" | "chats">(hasTickets ? "tickets" : "chats")

  React.useEffect(() => {
    if (activityTab === "tickets" && !hasTickets && hasChats) {
      setActivityTab("chats")
      return
    }

    if (activityTab === "chats" && !hasChats && hasTickets) {
      setActivityTab("tickets")
      return
    }

    if (!hasTickets && !hasChats) {
      setActivityTab("tickets")
    }
  }, [activityTab, hasChats, hasTickets])

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <div className="relative">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search for a topic or FAQ"
            className="h-11 rounded-xl pl-9"
          />
        </div>
      </section>

      <section ref={shortcutsRef} className="space-y-3">
        {isSearchActive ? (
          faqSearchResults.length > 0 || topicSearchResults.length > 0 ? (
            <div className="space-y-4">
              {topicSearchResults.length > 0 ? (
                <div className="space-y-2">
                  <p className={CURTAIN_META_LABEL_CLASS}>Topics</p>
                  <div className="overflow-hidden rounded-[16px] bg-muted/35 divide-y divide-border/60">
                    {topicSearchResults.slice(0, 4).map((result) => {
                      const TopicIcon = getSupportTopicIcon(getSupportTopicAlias(result.topic.slug))

                      return (
                        <button
                          key={`${result.product.id}-${result.topic.id}`}
                          type="button"
                          onClick={() =>
                            onOpenSupportEntry(
                              buildSupportSearchHref(context, result.product, result.topic),
                              result.topic.label
                            )
                          }
                          className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                        >
                          <div className="flex min-w-0 items-start gap-2">
                            <span className="mt-px inline-flex h-4 shrink-0 items-center justify-center text-foreground/80">
                              <TopicIcon className="size-4" weight="fill" />
                            </span>

                            <div className="min-w-0 space-y-1 pr-[2px]">
                              <p className={CURTAIN_ITEM_TITLE_CLASS}>{result.topic.label}</p>
                              <p className={CURTAIN_META_LONG_CLASS}>
                                {formatSearchTopicDescription(result)}
                              </p>
                            </div>
                          </div>

                          <CaretRight className="mt-px size-4 shrink-0 text-muted-foreground" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              {faqSearchResults.length > 0 ? (
                <div className="space-y-2">
                  <p className={CURTAIN_META_LABEL_CLASS}>Specific FAQs</p>
                  <div className="overflow-hidden rounded-[16px] bg-muted/35 divide-y divide-border/60">
                    {faqSearchResults.slice(0, 3).map((result) => (
                      <button
                        key={`${result.product.id}-${result.topic.id}-${result.article.id}`}
                        type="button"
                        onClick={() =>
                          onOpenSupportEntry(
                            buildSupportSearchHref(context, result.product, result.topic, result.article),
                            result.article.question
                          )
                        }
                        className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                      >
                        <div className="min-w-0 space-y-1 pr-[2px]">
                          <p className={cn(CURTAIN_ITEM_TITLE_CLASS, "truncate")}>{result.article.question}</p>
                          <p className={CURTAIN_META_TEXT_CLASS}>
                            {formatSearchContextLabel(result.product, result.topic)}
                          </p>
                        </div>

                        <CaretRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-[16px] bg-muted/35 px-4 py-3">
              <WarningCircle className="mt-0.5 size-4 shrink-0" />
              <p className={CURTAIN_BODY_TEXT_CLASS}>
                No relevant topics or FAQs matched this search. You can still open the full support flow below.
              </p>
            </div>
          )
      ) : topicShortcuts.length > 0 ? (
          <div className="space-y-4">
            {topicShortcuts.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className={CURTAIN_SECTION_TITLE_CLASS}>Popular topics</p>
                  <button
                    type="button"
                    onClick={() => onNavigate(seeAllHref)}
                    className={cn(CURTAIN_SECTION_TITLE_CLASS, "text-primary transition-colors hover:text-primary/80")}
                  >
                    View all
                  </button>
                </div>
                <div className="overflow-hidden rounded-[16px] bg-muted/35 divide-y divide-border/60">
                  {topicShortcuts.map((shortcut) => {
                    const TopicIcon = getSupportTopicIcon(shortcut.topicAlias)

                    const handleShortcutPress = () => {
                      if (shortcut.topicAlias === TERMINAL_TOPIC_ALIAS) {
                        onOpenTerminalChat()
                        return
                      }

                      onOpenSupportEntry(shortcut.href, shortcut.label)
                    }

                    return (
                      <button
                        key={shortcut.href}
                        type="button"
                        onClick={handleShortcutPress}
                        className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span className="mt-px inline-flex h-4 shrink-0 items-center justify-center text-foreground/80">
                            <TopicIcon className="size-4" weight="fill" />
                          </span>

                            <div className="min-w-0 space-y-1 pr-[2px]">
                              <p className={CURTAIN_ITEM_TITLE_CLASS}>{shortcut.label}</p>
                            <p className="text-sm leading-[18px] text-muted-foreground">
                              {shortcut.topicAlias === TERMINAL_TOPIC_ALIAS
                                ? "Open a guided terminal support chat with diagnostics and inline ticketing."
                                : "Open the full support page with this topic pre-selected."}
                            </p>
                          </div>
                        </div>

                        <CaretRight className="mt-px size-4 shrink-0 text-muted-foreground" />
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-[16px] bg-muted/35 px-4 py-3">
            <WarningCircle className="mt-0.5 size-4 shrink-0" />
            <p className={CURTAIN_BODY_TEXT_CLASS}>
              No contextual support shortcuts are available for this page yet. You can still open the full support flow.
            </p>
          </div>
        )}
      </section>

      {hasTickets || hasChats ? (
        <section className="space-y-3">
          <Tabs
            value={activityTab}
            onValueChange={(value) => {
              if (value === "tickets" || value === "chats") {
                setActivityTab(value)
              }
            }}
          >
            <TabsList variant="line">
              <TabsTrigger value="tickets" variant="line" disabled={!hasTickets} className="justify-center gap-2">
                <span>Past tickets</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{tickets.length}</span>
              </TabsTrigger>

              <TabsTrigger value="chats" variant="line" disabled={!hasChats} className="justify-center gap-2">
                <span>Past chats</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{chats.length}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="overflow-hidden rounded-[16px] bg-muted/35 divide-y divide-border/60">
            {activityTab === "tickets"
              ? tickets.slice(0, 3).map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => onOpenTicketStatus(ticket)}
                    className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 space-y-1 pr-[2px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={cn(CURTAIN_ITEM_TITLE_CLASS, "truncate")}>{ticket.reference}</p>
                        <Badge variant={ticket.status === "open" ? "secondary" : "outline"} className="capitalize">
                          {ticket.status}
                        </Badge>
                      </div>
                      <p className={cn(CURTAIN_BODY_TEXT_CLASS, "truncate")}>{ticket.issueTitle}</p>
                      <p className={CURTAIN_META_TEXT_CLASS}>Updated {formatTicketTimestamp(ticket.updatedAt)}</p>
                    </div>

                    <CaretRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))
              : chats.slice(0, 3).map((chat) => (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => onResumeChat(chat)}
                    className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 space-y-1 pr-[2px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={cn(CURTAIN_ITEM_TITLE_CLASS, "truncate")}>{chat.title}</p>
                        <Badge variant={getChatStatusBadgeVariant(chat.status)} className="capitalize">
                          {formatChatStatusLabel(chat.status)}
                        </Badge>
                      </div>
                      <p className={cn(CURTAIN_META_LONG_CLASS, "truncate")}>{chat.lastMessage}</p>
                      <p className={CURTAIN_META_TEXT_CLASS}>Updated {formatTicketTimestamp(chat.updatedAt)}</p>
                    </div>

                    <CaretRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

type SupportFabTerminalChatProps = {
  product: SupportProduct | null
  topic: SupportTopic | null
  devices: SupportDevice[]
  issueOptions: TerminalIssueOption[]
  selectedDeviceId: string
  selectedIssue: TerminalIssueOption | null
  selectedArticle: SupportArticle | null
  healthCheckState: HealthCheckState
  latestDiagnostic: SupportDiagnosticResult | null
  healthCheckError: string | null
  resolutionState: ResolutionState
  ticketStage: TicketStage
  priority: SupportTicketPriority
  notes: string
  isSubmittingTicket: boolean
  ticketError: string | null
  submittedTicket: SupportTicketRecord | null
  activeTicketHref: string
  onSelectDevice: (deviceId: string) => void
  onSelectIssue: (issueKey: TerminalIssueKey) => void
  onSelectArticle: (articleId: string) => void
  onRunHealthCheck: () => void
  onSkipHealthCheck: () => void
  onSetResolution: (state: ResolutionState) => void
  onStartTicketDraft: () => void
  onPriorityChange: (priority: SupportTicketPriority) => void
  onNotesChange: (value: string) => void
  onSubmitTicket: (event: React.FormEvent<HTMLFormElement>) => void
  onBackToTopics: () => void
  onRestart: () => void
  onNavigate: (href: string) => void
}

function SupportFabTerminalChat({
  product,
  topic,
  devices,
  issueOptions,
  selectedDeviceId,
  selectedIssue,
  selectedArticle,
  healthCheckState,
  latestDiagnostic,
  healthCheckError,
  resolutionState,
  ticketStage,
  priority,
  notes,
  isSubmittingTicket,
  ticketError,
  submittedTicket,
  activeTicketHref,
  onSelectDevice,
  onSelectIssue,
  onSelectArticle,
  onRunHealthCheck,
  onSkipHealthCheck,
  onSetResolution,
  onStartTicketDraft,
  onPriorityChange,
  onNotesChange,
  onSubmitTicket,
  onBackToTopics,
  onRestart,
  onNavigate,
}: SupportFabTerminalChatProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const chatEndRef = React.useRef<HTMLDivElement | null>(null)
  const lastScrollTopRef = React.useRef(0)
  const [isTopBarVisible, setIsTopBarVisible] = React.useState(true)

  const needsExactSymptomChoice = Boolean(
    selectedIssue &&
      selectedIssue.key !== "other_terminal_issue" &&
      selectedIssue.articles.length > 1 &&
      !selectedArticle
  )
  const requiresHealthCheck = Boolean(selectedArticle?.deviceCheck && selectedDeviceId)
  const canAskResolution =
    selectedIssue?.key === "other_terminal_issue" ||
    Boolean(selectedArticle && (!requiresHealthCheck || healthCheckState === "completed" || healthCheckState === "skipped"))
  const guidance = selectedArticle ? extractArticleGuidance(selectedArticle.answerMarkdown) : null
  const selectedDevice = devices.find((device) => device.id === selectedDeviceId) ?? null

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [
    healthCheckError,
    healthCheckState,
    latestDiagnostic?.runId,
    notes,
    priority,
    resolutionState,
    selectedArticle?.id,
    selectedDeviceId,
    selectedIssue?.key,
    submittedTicket?.id,
    ticketStage,
  ])

  React.useEffect(() => {
    const scrollContainer = rootRef.current?.parentElement
    if (!scrollContainer) {
      return
    }

    const handleScroll = () => {
      const currentScrollTop = scrollContainer.scrollTop
      const previousScrollTop = lastScrollTopRef.current

      if (currentScrollTop <= 12) {
        setIsTopBarVisible(true)
        lastScrollTopRef.current = currentScrollTop
        return
      }

      if (currentScrollTop > previousScrollTop + 6) {
        setIsTopBarVisible(false)
      } else if (currentScrollTop < previousScrollTop - 6) {
        setIsTopBarVisible(true)
      }

      lastScrollTopRef.current = currentScrollTop
    }

    lastScrollTopRef.current = scrollContainer.scrollTop
    handleScroll()
    scrollContainer.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      scrollContainer.removeEventListener("scroll", handleScroll)
    }
  }, [])

  const stickyHeaderClassName = cn(
    "sticky top-0 z-10 -mx-4 -mt-4 border-b border-border/60 bg-card/95 px-4 pt-4 pb-3 backdrop-blur transition-all duration-200 supports-[backdrop-filter]:bg-card/80",
    isTopBarVisible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
  )

  if (!product || !topic) {
    return (
      <div ref={rootRef} className="space-y-4">
        <div className={stickyHeaderClassName}>
          <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
            Back to topics
          </Button>
        </div>

        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Terminal chat is unavailable right now.</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            I couldn&apos;t load the terminal issue content for this device context. Use the full support page instead.
          </p>
        </AssistantBubble>
      </div>
    )
  }

  return (
    <div ref={rootRef} className="space-y-4 pb-1">
      <div className={cn(stickyHeaderClassName, "flex items-center justify-between gap-3")}>
        <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
          Back to topics
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onRestart}>
          Start over
        </Button>
      </div>

      <div className="space-y-4">
        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Let&apos;s get this device issue sorted.</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            I&apos;ll help you check what&apos;s going on, run a health check if we need it, and raise a ticket here if it still isn&apos;t fixed.
          </p>
        </AssistantBubble>

        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Which device is giving you trouble?</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            Pick the terminal you want help with. I&apos;ll use it for the checks and for the ticket if we need to raise one.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3">
            {devices.map((device) => (
              <button
                key={device.id}
                type="button"
                onClick={() => onSelectDevice(device.id)}
                className={cn(
                  "relative min-h-[116px] overflow-hidden rounded-[16px] border px-4 py-4 pr-28 text-left transition-colors",
                  device.id === selectedDeviceId
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/60 bg-background hover:bg-muted/35"
                )}
              >
                <div className="pointer-events-none absolute inset-y-0 right-[-18px] flex items-center">
                  <div className="h-full w-28 overflow-hidden">
                    <Image
                      src={getDeviceImageHref(product.id)}
                      alt={device.label}
                      width={240}
                      height={160}
                      sizes="112px"
                      unoptimized
                      className="h-full w-auto max-w-none object-contain opacity-95"
                    />
                  </div>
                  <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-background via-background/85 to-transparent" />
                </div>

                <div className="relative z-10 space-y-3">
                  <div className="min-w-0 max-w-[calc(100%-0.5rem)] space-y-2">
                    <div className="min-w-0">
                      <p className={CURTAIN_ITEM_TITLE_CLASS}>{device.label}</p>
                      <p className={CURTAIN_META_TEXT_CLASS}>{device.storeLabel}</p>
                    </div>

                    <div className="flex max-w-full flex-wrap items-center gap-2">
                      <Badge variant="outline">{device.id}</Badge>
                      <Badge
                        variant={
                          device.status === "needs_attention"
                            ? "destructive"
                            : device.status === "idle"
                              ? "outline"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {device.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </AssistantBubble>

        {selectedDevice ? (
          <UserBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>{selectedDevice.label}</p>
            <p className={cn("mt-1", CURTAIN_USER_META_TEXT_CLASS)}>
              {selectedDevice.id} • {selectedDevice.storeLabel}
            </p>
          </UserBubble>
        ) : null}

        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>What problem are you seeing on this device?</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            Pick the closest option and I&apos;ll walk you through it.
          </p>

          {!selectedIssue ? (
            <div className="mt-3 grid gap-2">
              {issueOptions.map((issue) => (
                <button
                  key={issue.key}
                  type="button"
                  onClick={() => onSelectIssue(issue.key)}
                  className="rounded-[16px] border border-border/60 bg-background px-3 py-3 text-left transition-colors hover:bg-muted/35"
                >
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>{issue.label}</p>
                  <p className={cn("mt-1", CURTAIN_META_LONG_CLASS)}>{issue.description}</p>
                </button>
              ))}
            </div>
          ) : null}
        </AssistantBubble>

        {selectedIssue ? (
          <UserBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>{selectedIssue.label}</p>
          </UserBubble>
        ) : null}

        {needsExactSymptomChoice && selectedIssue ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>Which one sounds closest to what&apos;s happening?</p>
            <div className="mt-3 grid gap-2">
              {selectedIssue.articles.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onSelectArticle(article.id)}
                  className="rounded-[16px] border border-border/60 bg-background px-3 py-3 text-left transition-colors hover:bg-muted/35"
                >
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>{article.question}</p>
                </button>
              ))}
            </div>
          </AssistantBubble>
        ) : null}

        {selectedArticle && (selectedIssue?.articles.length ?? 0) > 1 ? (
          <UserBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>{selectedArticle.question}</p>
          </UserBubble>
        ) : null}

        {selectedIssue?.key === "other_terminal_issue" ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>I don&apos;t have a guided fix for that one here.</p>
            <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
              I can still capture the device details and help you raise a ticket right away.
            </p>
          </AssistantBubble>
        ) : null}

        {selectedArticle && guidance ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>{selectedArticle.question}</p>

            {guidance.intro.length > 0 ? (
              <div className={cn("mt-2 space-y-2", CURTAIN_BODY_TEXT_CLASS)}>
                {guidance.intro.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            ) : null}

            {guidance.steps.length > 0 ? (
              <ol className={cn("mt-3 space-y-2 rounded-[16px] bg-background px-4 py-3", CURTAIN_BODY_TEXT_CLASS)}>
                {guidance.steps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="text-muted-foreground">{index + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : null}

            {getVisibleTaggedVideos(selectedArticle).length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {getVisibleTaggedVideos(selectedArticle).map((video) => (
                  <Badge key={video} variant="outline">
                    {video}
                  </Badge>
                ))}
              </div>
            ) : null}
          </AssistantBubble>
        ) : null}

        {selectedArticle && requiresHealthCheck && healthCheckState === "idle" ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>I can run a quick health check on the device.</p>
            <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
              Just a heads-up: the device may feel a little slow while the health check is running.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={onRunHealthCheck}>
                Run health check
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onSkipHealthCheck}>
                Skip for now
              </Button>
            </div>
          </AssistantBubble>
        ) : null}

        {healthCheckState === "running" ? (
          <>
            <UserBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Run health check</p>
            </UserBubble>

            <AssistantBubble>
              <div className="flex items-center gap-2">
                <CircleNotch className="size-4 animate-spin text-muted-foreground" />
                <p className={CURTAIN_ITEM_TITLE_CLASS}>Running the health check...</p>
              </div>
              <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                I&apos;m checking the connection and app heartbeat for {selectedDevice?.label ?? "the selected device"}.
              </p>
            </AssistantBubble>
          </>
        ) : null}

        {healthCheckError ? (
          <AssistantBubble tone="destructive">
            <p className={CURTAIN_ITEM_TITLE_CLASS}>I couldn&apos;t finish the health check.</p>
            <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS, "text-foreground")}>{healthCheckError}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={onRunHealthCheck}>
                Try again
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onSkipHealthCheck}>
                Continue without diagnostics
              </Button>
            </div>
          </AssistantBubble>
        ) : null}

        {healthCheckState === "skipped" ? (
          <UserBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>Skip health check for now</p>
          </UserBubble>
        ) : null}

        {healthCheckState === "completed" && latestDiagnostic ? (
          <>
            <UserBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Run health check</p>
            </UserBubble>

            <AssistantBubble>
              <div className="flex flex-wrap items-center gap-2">
                <p className={CURTAIN_ITEM_TITLE_CLASS}>Here&apos;s what I found</p>
                <Badge
                  variant={
                    latestDiagnostic.status === "success"
                      ? "default"
                      : latestDiagnostic.status === "degraded"
                        ? "outline"
                        : "destructive"
                  }
                  className="capitalize"
                >
                  {latestDiagnostic.status}
                </Badge>
              </div>

              <div className="mt-3 rounded-[16px] bg-background px-4 py-3">
                <p className={CURTAIN_ITEM_TITLE_CLASS}>{latestDiagnostic.summary}</p>
                <p className={cn("mt-1", CURTAIN_META_TEXT_CLASS)}>Run ID: {latestDiagnostic.runId}</p>
              </div>

              <div className="mt-3 grid gap-2">
                {latestDiagnostic.checks.map((check) => (
                  <div key={check.label} className="rounded-[16px] bg-background px-4 py-3">
                    <div className="flex items-start gap-2">
                      {check.status === "pass" ? (
                        <CheckCircle className="mt-0.5 size-4 shrink-0 text-emerald-600" weight="fill" />
                      ) : (
                        <WarningCircle
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            check.status === "warn" ? "text-amber-600" : "text-destructive"
                          )}
                          weight="fill"
                        />
                      )}
                      <div className="space-y-1">
                        <p className={CURTAIN_ITEM_TITLE_CLASS}>{check.label}</p>
                        <p className={CURTAIN_BODY_TEXT_CLASS}>{check.detail}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </AssistantBubble>
          </>
        ) : null}

        {canAskResolution && resolutionState === "idle" ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>Did that help fix the issue?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onSetResolution("resolved")}>
                Yes, it worked
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => onSetResolution("unresolved")}>
                No, still stuck
              </Button>
            </div>
          </AssistantBubble>
        ) : null}

        {resolutionState === "resolved" ? (
          <>
            <UserBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Yes, it worked</p>
            </UserBubble>

            <AssistantBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Glad that worked.</p>
              <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                You can go back and pick another topic, or start over if another device is having trouble.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
                  Back to topics
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={onRestart}>
                  Start over
                </Button>
              </div>
            </AssistantBubble>
          </>
        ) : null}

        {resolutionState === "unresolved" ? (
          <>
            <UserBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>No, still stuck</p>
            </UserBubble>

            <AssistantBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>I can raise a support ticket with everything we&apos;ve already captured.</p>
              <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                That will include the device, the issue you picked, and the health check details if we ran one.
              </p>

              {ticketStage === "prompt" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={onStartTicketDraft}>
                    Raise a ticket
                  </Button>
                  <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
                    Back to topics
                  </Button>
                </div>
              ) : null}
            </AssistantBubble>
          </>
        ) : null}

        {ticketStage === "draft" ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>Almost done. Have a quick look at these details.</p>

            <div className="mt-3 rounded-[16px] bg-background px-4 py-3">
              <p className={CURTAIN_META_LABEL_CLASS}>Captured context</p>
              <div className={cn("mt-2 space-y-2", CURTAIN_BODY_TEXT_CLASS, "text-foreground")}>
                <p>
                  <span className="font-medium">Product:</span> {product.label}
                </p>
                <p>
                  <span className="font-medium">Topic:</span> {topic.label}
                </p>
                <p>
                  <span className="font-medium">Issue:</span> {selectedArticle?.question ?? selectedIssue?.label ?? "Terminal issue"}
                </p>
                <p>
                  <span className="font-medium">Device:</span> {selectedDevice?.label ?? selectedDeviceId}
                </p>
                <p>
                  <span className="font-medium">Diagnostic run:</span> {latestDiagnostic?.runId ?? "Not captured"}
                </p>
              </div>
            </div>

            <form className="mt-3 space-y-4" onSubmit={onSubmitTicket}>
              <div className="space-y-2">
                <p className={CURTAIN_SECTION_TITLE_CLASS}>Priority</p>
                <div className="flex flex-wrap gap-2">
                  {PRIORITY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onPriorityChange(option.value)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                        priority === option.value
                          ? "border-primary/40 bg-primary/5 text-foreground"
                          : "border-border/60 bg-background hover:bg-muted/35"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className={CURTAIN_SECTION_TITLE_CLASS}>Anything else you want the support team to know?</p>
                <Textarea
                  value={notes}
                  onChange={(event) => onNotesChange(event.target.value)}
                  placeholder="Add any extra detail that might help the support team."
                  className="min-h-24 rounded-xl bg-background"
                />
              </div>

              {ticketError ? (
                <div className={cn("rounded-[16px] border border-destructive/20 bg-destructive/5 px-4 py-3 text-destructive", CURTAIN_BODY_TEXT_CLASS)}>
                  {ticketError}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={isSubmittingTicket}>
                  {isSubmittingTicket ? "Creating support request..." : "Create support request"}
                </Button>
                <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
                  Back to topics
                </Button>
              </div>
            </form>
          </AssistantBubble>
        ) : null}

        {ticketStage === "submitted" && submittedTicket ? (
          <AssistantBubble>
            <div className="flex items-center gap-2">
              <CheckCircle className="size-5 text-emerald-600" weight="fill" />
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Your support request has been created.</p>
            </div>
            <p className={cn("mt-2", CURTAIN_BODY_TEXT_CLASS)}>
              Ticket {submittedTicket.reference} is now open with the device details and diagnostic context from this chat.
            </p>

            <div className={cn("mt-3 rounded-[16px] bg-background px-4 py-3", CURTAIN_BODY_TEXT_CLASS, "text-foreground")}>
              <p>
                <span className="font-medium">Priority:</span> {submittedTicket.priority}
              </p>
              <p className="mt-1">
                <span className="font-medium">Diagnostic run:</span> {submittedTicket.diagnosticRunId ?? "Not captured"}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onNavigate(activeTicketHref)}>
                View ticket in support
              </Button>
              <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBackToTopics}>
                Back to topics
              </Button>
            </div>
          </AssistantBubble>
        ) : null}
      </div>

      <div ref={chatEndRef} />
    </div>
  )
}

function SupportFabContextChat({
  chatRecord,
  entryLabel,
  selection,
  initialTicketIntent,
  selectedProfile,
  linkedTicket,
  onSaveChat,
  onChatSaved,
  onTicketCreated,
  onBack,
  onOpenTicketStatus,
  onSelectArticle,
}: {
  chatRecord: SupportChatRecord | null
  entryLabel: string
  selection: InlineSupportSelection
  initialTicketIntent: boolean
  selectedProfile: { id: string; businessName: string } | null
  linkedTicket: SupportTicketRecord | null
  onSaveChat: (input: SupportChatSaveInput) => Promise<SupportChatRecord | null>
  onChatSaved: (chat: SupportChatRecord | null) => void
  onTicketCreated: (ticket: SupportTicketRecord) => void
  onBack: () => void
  onOpenTicketStatus: (ticket: SupportTicketRecord) => void
  onSelectArticle: (articleId: string) => void
}) {
  const guidance = selection.article ? extractArticleGuidance(selection.article.answerMarkdown) : null
  const articleChoices = selection.topic.articles
  const [resolutionState, setResolutionState] = React.useState<ResolutionState>(
    chatRecord?.status === "resolved" ? "resolved" : chatRecord?.status === "needs_follow_up" ? "unresolved" : "idle"
  )
  const [feedback, setFeedback] = React.useState<SupportChatFeedback | null>(chatRecord?.snapshot.context?.feedback ?? null)
  const [ticketStage, setTicketStage] = React.useState<TicketStage>(
    chatRecord?.status === "ticket_raised" ? "submitted" : initialTicketIntent ? "draft" : "idle"
  )
  const [priority, setPriority] = React.useState<SupportTicketPriority>("medium")
  const [notes, setNotes] = React.useState("")
  const [ticketError, setTicketError] = React.useState<string | null>(null)
  const [isSubmittingTicket, setIsSubmittingTicket] = React.useState(false)
  const [submittedTicket, setSubmittedTicket] = React.useState<SupportTicketRecord | null>(linkedTicket)

  React.useEffect(() => {
    setResolutionState(
      chatRecord?.status === "resolved" ? "resolved" : chatRecord?.status === "needs_follow_up" ? "unresolved" : "idle"
    )
    setFeedback(chatRecord?.snapshot.context?.feedback ?? null)
    setTicketStage(chatRecord?.status === "ticket_raised" ? "submitted" : initialTicketIntent ? "draft" : "idle")
    setSubmittedTicket(linkedTicket)
    setTicketError(null)
  }, [chatRecord?.id, chatRecord?.snapshot.context?.feedback, chatRecord?.status, initialTicketIntent, linkedTicket])

  React.useEffect(() => {
    if (!selectedProfile) {
      return
    }

    let cancelled = false
    const status =
      submittedTicket || chatRecord?.ticketReference
        ? "ticket_raised"
        : resolutionState === "resolved"
          ? "resolved"
        : resolutionState === "unresolved" || selection.article?.routeToTicketDirectly || ticketStage === "draft"
            ? "needs_follow_up"
            : "in_progress"

    void onSaveChat({
      ...(chatRecord?.id ? { id: chatRecord.id } : {}),
      flow: "context",
      entryType: selection.article ? "faq" : "topic",
      title: selection.article?.question ?? selection.topic.label,
      productId: selection.product.id,
      productLabel: selection.product.label,
      topicId: selection.topic.id,
      topicLabel: selection.topic.label,
      articleId: selection.article?.id ?? null,
      status,
      ticketReference: submittedTicket?.reference ?? chatRecord?.ticketReference ?? null,
      lastMessage: buildContextChatLastMessage({
        topic: selection.topic,
        article: selection.article,
        resolutionState,
        feedback,
        ticketReference: submittedTicket?.reference ?? chatRecord?.ticketReference ?? null,
      }),
      snapshot: {
        context: {
          routeContext: {
            ...selection.routeContext,
            topic: selection.topic.slug,
            faq: selection.article?.slug,
          },
          entryLabel,
          articleId: selection.article?.id ?? null,
          feedback,
        },
      },
    })
      .then((record) => {
        if (!cancelled && record) {
          onChatSaved(record)
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [
    chatRecord?.id,
    chatRecord?.ticketReference,
    entryLabel,
    feedback,
    onChatSaved,
    onSaveChat,
    resolutionState,
    selectedProfile,
    selection.article,
    selection.product.id,
    selection.product.label,
    selection.routeContext,
    selection.topic,
    submittedTicket,
    ticketStage,
  ])

  const handleSubmitTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!selectedProfile || isSubmittingTicket) {
      return
    }

    setIsSubmittingTicket(true)
    setTicketError(null)

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedProfile.id,
          merchantName: selectedProfile.businessName,
          productId: selection.product.id,
          productLabel: selection.product.label,
          topicId: selection.topic.id,
          topicLabel: selection.topic.label,
          articleId: selection.article?.id ?? null,
          issueTitle: selection.article?.question ?? selection.topic.label,
          deviceId: selection.routeContext.device_id ?? null,
          diagnosticRunId: null,
          stepsTried: buildContextStepsTried(selection.topic, selection.article),
          priority,
          notes,
          entityType: selection.routeContext.entity_type ?? null,
          entityId: selection.routeContext.entity_id ?? null,
          entityState: selection.routeContext.entity_state ?? null,
        }),
      })

      if (!response.ok) {
        throw new Error("Ticket submission failed. Please try again.")
      }

      const ticket = (await response.json()) as SupportTicketRecord
      setSubmittedTicket(ticket)
      setTicketStage("submitted")
      onTicketCreated(ticket)
    } catch (error) {
      setTicketError((error as Error).message)
    } finally {
      setIsSubmittingTicket(false)
    }
  }

  return (
    <div className="space-y-4 pb-1">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
          Back to support
        </Button>
      </div>

      <div className="space-y-4">
        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Let&apos;s work through {entryLabel.toLowerCase()}.</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            I&apos;ll keep this focused on {selection.topic.label} and guide you from here inside the curtain.
          </p>
        </AssistantBubble>

        <UserBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>{entryLabel}</p>
          <p className={cn("mt-1", CURTAIN_USER_META_TEXT_CLASS)}>
            {selection.product.label} • {selection.topic.label}
          </p>
        </UserBubble>

        {!selection.article && ticketStage !== "draft" ? (
          <AssistantBubble>
            <p className={CURTAIN_ITEM_TITLE_CLASS}>Choose the question that matches what you&apos;re seeing.</p>
            <div className="mt-3 grid gap-2">
              {articleChoices.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onSelectArticle(article.id)}
                  className="rounded-[16px] border border-border/60 bg-background px-3 py-3 text-left transition-colors hover:bg-muted/35"
                >
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>{article.question}</p>
                  <p className={cn("mt-1", CURTAIN_META_LONG_CLASS)}>
                    {article.routeToTicketDirectly
                      ? "This path can go straight to support if needed."
                      : "Open guidance and next steps in chat."}
                  </p>
                </button>
              ))}
            </div>
          </AssistantBubble>
        ) : null}

        {selection.article ? (
          <>
            <AssistantBubble>
              <p className={CURTAIN_ITEM_TITLE_CLASS}>{selection.article.question}</p>

              {guidance?.intro.length ? (
                <div className={cn("mt-2 space-y-2", CURTAIN_BODY_TEXT_CLASS)}>
                  {guidance.intro.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              ) : null}

              {guidance?.steps.length ? (
                <ol className={cn("mt-3 space-y-2 rounded-[16px] bg-background px-4 py-3", CURTAIN_BODY_TEXT_CLASS)}>
                  {guidance.steps.map((step, index) => (
                    <li key={step} className="flex gap-3">
                      <span className="text-muted-foreground">{index + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : null}

              {getVisibleTaggedVideos(selection.article).length > 0 ? (
                <div className="mt-3 space-y-2">
                  <p className={CURTAIN_META_LABEL_CLASS}>Related videos</p>
                  <div className="flex flex-wrap gap-2">
                  {getVisibleTaggedVideos(selection.article).map((video) => (
                    <Badge key={video} variant="outline">
                      {video}
                    </Badge>
                  ))}
                  </div>
                </div>
              ) : null}
            </AssistantBubble>

            {selection.article.routeToTicketDirectly ? (
              <AssistantBubble>
                <p className={CURTAIN_ITEM_TITLE_CLASS}>I don&apos;t have a reliable fix to show here yet.</p>
                <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                  I can take this straight into a support request from this chat.
                </p>

                {ticketStage === "idle" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => setTicketStage("draft")}>
                      Raise a ticket
                    </Button>
                    <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
                      Back to support
                    </Button>
                  </div>
                ) : null}
              </AssistantBubble>
            ) : null}

            {!selection.article.routeToTicketDirectly && resolutionState === "idle" ? (
              <AssistantBubble>
                <p className={CURTAIN_ITEM_TITLE_CLASS}>Did this solve the issue?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={() => setResolutionState("resolved")}>
                    Yes, this solved it
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setResolutionState("unresolved")}>
                    No, I still need help
                  </Button>
                </div>
              </AssistantBubble>
            ) : null}

            {resolutionState === "resolved" ? (
              <>
                <UserBubble>
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>Yes, this solved it</p>
                </UserBubble>

                <AssistantBubble>
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>Good. Was this chat helpful?</p>
                  {!feedback ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => setFeedback("solved")}>
                        Yes
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setFeedback("not_solved")}>
                        Could be better
                      </Button>
                    </div>
                  ) : (
                    <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                      Thanks. I&apos;ve saved this chat so you can come back to it from Past chats.
                    </p>
                  )}
                </AssistantBubble>
              </>
            ) : null}

            {resolutionState === "unresolved" ? (
              <>
                <UserBubble>
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>No, I still need help</p>
                </UserBubble>

                <AssistantBubble>
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>I can raise a ticket with this context.</p>
                  <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
                    I&apos;ll include the topic, the FAQ you tried, and the steps already shown in this chat.
                  </p>

                  {ticketStage === "idle" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => setTicketStage("draft")}>
                        Raise a ticket
                      </Button>
                      <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
                        Back to support
                      </Button>
                    </div>
                  ) : null}
                </AssistantBubble>
              </>
            ) : null}

            {ticketStage === "draft" ? (
              <AssistantBubble>
                <p className={CURTAIN_ITEM_TITLE_CLASS}>I&apos;m capturing this as a support request.</p>

                <div className="mt-3 rounded-[16px] bg-background px-4 py-3">
                  <p className={CURTAIN_META_LABEL_CLASS}>Captured context</p>
                  <div className={cn("mt-2 space-y-2", CURTAIN_BODY_TEXT_CLASS, "text-foreground")}>
                    <p>
                      <span className="font-medium">Product:</span> {selection.product.label}
                    </p>
                    <p>
                      <span className="font-medium">Topic:</span> {selection.topic.label}
                    </p>
                    <p>
                      <span className="font-medium">{selection.article ? "FAQ" : "Support path"}:</span>{" "}
                      {selection.article?.question ?? selection.topic.label}
                    </p>
                  </div>
                </div>

                <form className="mt-3 space-y-4" onSubmit={handleSubmitTicket}>
                  <div className="space-y-2">
                    <p className={CURTAIN_SECTION_TITLE_CLASS}>Priority</p>
                    <div className="flex flex-wrap gap-2">
                      {PRIORITY_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setPriority(option.value)}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                            priority === option.value
                              ? "border-primary/40 bg-primary/5 text-foreground"
                              : "border-border/60 bg-background hover:bg-muted/35"
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className={CURTAIN_SECTION_TITLE_CLASS}>Anything else the support team should know?</p>
                    <Textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Add any extra detail that might help the support team."
                      className="min-h-24 rounded-xl bg-background"
                    />
                  </div>

                  {ticketError ? (
                    <div
                      className={cn(
                        "rounded-[16px] border border-destructive/20 bg-destructive/5 px-4 py-3 text-destructive",
                        CURTAIN_BODY_TEXT_CLASS
                      )}
                    >
                      {ticketError}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" disabled={isSubmittingTicket}>
                      {isSubmittingTicket ? "Creating support request..." : "Create support request"}
                    </Button>
                    <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
                      Back to support
                    </Button>
                  </div>
                </form>
              </AssistantBubble>
            ) : null}

            {ticketStage === "submitted" && submittedTicket ? (
              <AssistantBubble>
                <div className="flex items-center gap-2">
                  <CheckCircle className="size-5 text-emerald-600" weight="fill" />
                  <p className={CURTAIN_ITEM_TITLE_CLASS}>Your support request is ready.</p>
                </div>
                <p className={cn("mt-2", CURTAIN_BODY_TEXT_CLASS)}>
                  Ticket {submittedTicket.reference} has been created from this chat.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={() => onOpenTicketStatus(submittedTicket)}>
                    View ticket status
                  </Button>
                  <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
                    Back to support
                  </Button>
                </div>
              </AssistantBubble>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}

function SupportFabTicketStatus({
  ticket,
  href,
  onBack,
  onNavigate,
}: {
  ticket: SupportTicketRecord
  href: string
  onBack: () => void
  onNavigate: (href: string) => void
}) {
  const statusSteps = [
    {
      label: "Support request created",
      timestamp: formatTicketTimestamp(ticket.createdAt),
      state: "complete" as const,
      helper: "We logged the request with the issue details from the curtain.",
    },
    {
      label: ticket.status === "open" ? "Support team is reviewing it" : "Support team reviewed it",
      timestamp: formatTicketTimestamp(ticket.updatedAt),
      state: ticket.status === "open" ? ("current" as const) : ("complete" as const),
      helper:
        ticket.status === "open"
          ? "This request is still active and the latest update is shown here."
          : "The latest update was added before the ticket was closed.",
    },
    {
      label: "Resolution",
      timestamp: ticket.status === "closed" ? formatTicketTimestamp(ticket.updatedAt) : "Pending",
      state: ticket.status === "closed" ? ("complete" as const) : ("upcoming" as const),
      helper:
        ticket.status === "closed"
          ? "This request has been marked as closed."
          : "We'll move this step forward when the ticket is resolved.",
    },
  ]

  return (
    <div className="space-y-4 pb-1">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
          Back to support
        </Button>
      </div>

      <div className="space-y-4">
        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Here&apos;s the latest status for {ticket.reference}.</p>
          <p className={cn("mt-1", CURTAIN_BODY_TEXT_CLASS)}>
            This request is for {ticket.topicLabel.toLowerCase()} and is currently {ticket.status}.
          </p>
        </AssistantBubble>

        <div className="rounded-[16px] border border-border/60 bg-muted/20 px-4 py-4">
          <div className="space-y-4">
            {statusSteps.map((step, index) => {
              const isLastStep = index === statusSteps.length - 1

              return (
                <div key={step.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        "inline-flex size-7 items-center justify-center rounded-full font-semibold",
                        CURTAIN_META_TEXT_CLASS,
                        step.state === "complete"
                          ? "bg-secondary text-secondary-foreground"
                          : step.state === "current"
                            ? "border border-secondary/40 bg-secondary/15 text-foreground"
                            : "border border-border/70 bg-background text-muted-foreground"
                      )}
                    >
                      {index + 1}
                    </span>
                    {!isLastStep ? <span className="mt-2 h-10 w-px bg-border/70" /> : null}
                  </div>

                  <div className="min-w-0 space-y-1 pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={CURTAIN_ITEM_TITLE_CLASS}>{step.label}</p>
                      <Badge variant={step.state === "complete" ? "secondary" : "outline"}>{step.timestamp}</Badge>
                    </div>
                    <p className={CURTAIN_BODY_TEXT_CLASS}>{step.helper}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <AssistantBubble>
          <p className={CURTAIN_ITEM_TITLE_CLASS}>Ticket details</p>
          <div className={cn("mt-2 space-y-2", CURTAIN_TICKET_TEXT_CLASS)}>
            <p>
              <span className="font-medium text-foreground">Priority:</span> {ticket.priority}
            </p>
            <p>
              <span className="font-medium text-foreground">Device:</span> {ticket.deviceId ?? "Not attached"}
            </p>
            <p>
              <span className="font-medium text-foreground">Last updated:</span> {formatTicketTimestamp(ticket.updatedAt)}
            </p>
          </div>

          {ticket.notes ? (
            <div className="mt-3 space-y-1">
              <p className={CURTAIN_SECTION_TITLE_CLASS}>Manual support message</p>
              <p className={CURTAIN_BODY_TEXT_CLASS}>{ticket.notes}</p>
            </div>
          ) : null}

          {ticket.attachments.length > 0 ? (
            <div className="mt-3 space-y-2">
              <p className={CURTAIN_SECTION_TITLE_CLASS}>Media attached</p>
              <div className="space-y-2">
                {ticket.attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-border/60 bg-background px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className={cn(CURTAIN_ITEM_TITLE_CLASS, "truncate")}>{attachment.name}</p>
                      <p className={CURTAIN_META_TEXT_CLASS}>
                        {attachment.kind} · {formatFileSize(attachment.size)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => onNavigate(href)}>
              Open full ticket
            </Button>
            <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
              Back to support
            </Button>
          </div>
        </AssistantBubble>
      </div>
    </div>
  )
}

function SupportFabTicketForm({
  selection,
  entryLabel,
  selectedProfile,
  onTicketCreated,
  onOpenTicketStatus,
  onBack,
}: {
  selection: InlineSupportSelection
  entryLabel: string
  selectedProfile: { id: string; merchantId: string; businessName: string } | null
  onTicketCreated: (ticket: SupportTicketRecord) => void
  onOpenTicketStatus: (ticket: SupportTicketRecord) => void
  onBack: () => void
}) {
  const [issueTitle, setIssueTitle] = React.useState(selection.article?.question ?? entryLabel ?? selection.topic.label)
  const [selectedDeviceId, setSelectedDeviceId] = React.useState(selection.routeContext.device_id ?? "")
  const [supportMessage, setSupportMessage] = React.useState("")
  const [attachments, setAttachments] = React.useState<SupportTicketAttachment[]>([])
  const [ticketError, setTicketError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [submittedTicket, setSubmittedTicket] = React.useState<SupportTicketRecord | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    setIssueTitle(selection.article?.question ?? entryLabel ?? selection.topic.label)
    setSelectedDeviceId(selection.routeContext.device_id ?? "")
    setSupportMessage("")
    setAttachments([])
    setTicketError(null)
    setIsSubmitting(false)
    setSubmittedTicket(null)
  }, [entryLabel, selection])

  const availableDevices = React.useMemo(
    () =>
      selection.product.isOfflineDevice
        ? mergeDevicesWithContext(createMockDevices(selectedProfile?.merchantId, selection.product.id), {
            device_id: selection.routeContext.device_id,
            device_model: selection.routeContext.device_model,
          })
        : [],
    [
      selectedProfile?.merchantId,
      selection.product.id,
      selection.product.isOfflineDevice,
      selection.routeContext.device_id,
      selection.routeContext.device_model,
    ]
  )

  const attachedDevice = React.useMemo(
    () => availableDevices.find((device) => device.id === selectedDeviceId) ?? null,
    [availableDevices, selectedDeviceId]
  )

  React.useEffect(() => {
    if (availableDevices.length === 0) {
      setSelectedDeviceId("")
      return
    }

    setSelectedDeviceId((currentDeviceId) => {
      if (availableDevices.some((device) => device.id === currentDeviceId)) {
        return currentDeviceId
      }

      return selection.routeContext.device_id && availableDevices.some((device) => device.id === selection.routeContext.device_id)
        ? selection.routeContext.device_id
        : availableDevices[0]?.id ?? ""
    })
  }, [availableDevices, selection.routeContext.device_id])

  const handleAddAttachments = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) {
      return
    }

    setAttachments((currentAttachments) => [...currentAttachments, ...buildTicketAttachments(files)])
    setTicketError(null)
    event.target.value = ""
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    if (!selectedProfile) {
      setTicketError("Support profile is unavailable. Refresh the page and try again.")
      return
    }

    const trimmedIssueTitle = issueTitle.trim()
    if (!trimmedIssueTitle) {
      setTicketError("Add a short issue summary before creating the ticket.")
      return
    }

    setIsSubmitting(true)
    setTicketError(null)

    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedProfile.id,
          merchantName: selectedProfile.businessName,
          productId: selection.product.id,
          productLabel: selection.product.label,
          topicId: selection.topic.id,
          topicLabel: selection.topic.label,
          articleId: selection.article?.id ?? null,
          issueTitle: trimmedIssueTitle,
          deviceId: selectedDeviceId || null,
          diagnosticRunId: null,
          stepsTried: buildDirectTicketStepsTried(selection.topic, selection.article),
          priority: "medium",
          notes: supportMessage.trim(),
          attachments,
          entityType: selection.routeContext.entity_type ?? null,
          entityId: selectedDeviceId || selection.routeContext.entity_id || null,
          entityState: selection.routeContext.entity_state ?? null,
        }),
      })

      if (!response.ok) {
        throw new Error("Ticket submission failed. Please try again.")
      }

      const ticket = (await response.json()) as SupportTicketRecord
      setSubmittedTicket(ticket)
      onTicketCreated(ticket)
    } catch (error) {
      setTicketError((error as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submittedTicket) {
    return (
      <div className="space-y-4 pb-1">
        <div className="flex items-center justify-between gap-3">
          <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
            Back to support
          </Button>
        </div>

        <div className="space-y-4">
          <div className="rounded-[18px] border border-border/60 bg-muted/20 px-4 py-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="size-5 text-emerald-600" weight="fill" />
              <p className={CURTAIN_ITEM_TITLE_CLASS}>Your support request is ready.</p>
            </div>
            <p className={cn("mt-2", CURTAIN_BODY_TEXT_CLASS)}>
              Ticket {submittedTicket.reference} has been created with the context from this support page.
            </p>

            <div className={cn("mt-3 space-y-2", CURTAIN_TICKET_TEXT_CLASS)}>
              <p>
                <span className="font-medium text-foreground">Priority:</span> {submittedTicket.priority}
              </p>
              <p>
                <span className="font-medium text-foreground">Media attached:</span> {submittedTicket.attachments.length}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => onOpenTicketStatus(submittedTicket)}>
                View ticket status
              </Button>
              <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
                Back to support
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-1">
      <div className="flex items-center justify-between gap-3">
        <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
          Back to support
        </Button>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <p className={CURTAIN_HEADER_TITLE_CLASS}>Create support request</p>
          <p className={CURTAIN_BODY_TEXT_CLASS}>
            Send this straight to the support team with the page context that&apos;s already attached.
          </p>
        </div>

        <div className="space-y-3">
          <p className={CURTAIN_META_LABEL_CLASS}>Captured context</p>
          <div className={cn("space-y-2", CURTAIN_BODY_TEXT_CLASS)}>
            <p>
              <span className="font-medium text-foreground">Product:</span> {selection.product.label}
            </p>
            <p>
              <span className="font-medium text-foreground">Topic:</span> {selection.topic.label}
            </p>
            <p>
              <span className="font-medium text-foreground">{selection.article ? "FAQ:" : "Support path:"}</span>{" "}
              {selection.article?.question ?? entryLabel ?? selection.topic.label}
            </p>
            <p>
              <span className="font-medium text-foreground">Device:</span>{" "}
              {attachedDevice?.label ?? selectedDeviceId ?? "Not attached"}
            </p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {availableDevices.length > 0 ? (
            <div className="space-y-2">
              <div className="space-y-1">
                <p className={CURTAIN_SECTION_TITLE_CLASS}>Device</p>
                <p className={CURTAIN_META_LONG_CLASS}>Pick the device this ticket should be linked to.</p>
              </div>
              <Select value={selectedDeviceId} onValueChange={(value) => setSelectedDeviceId(value ?? "")}>
                <SelectTrigger className="h-11 w-full rounded-xl bg-background">
                  <SelectValue placeholder="Select device" />
                </SelectTrigger>
                <SelectContent align="start">
                  {availableDevices.map((device) => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.label} · {device.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className={CURTAIN_SECTION_TITLE_CLASS}>Issue summary</p>
            <Input
              value={issueTitle}
              onChange={(event) => setIssueTitle(event.target.value)}
              placeholder="Summarise the issue for the support team"
              className="h-11 rounded-xl bg-background"
            />
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <p className={CURTAIN_SECTION_TITLE_CLASS}>Manual support message</p>
              <p className={CURTAIN_META_LONG_CLASS}>
                Add anything the support team should know that isn&apos;t already covered by the support page context.
              </p>
            </div>
            <Textarea
              value={supportMessage}
              onChange={(event) => setSupportMessage(event.target.value)}
              placeholder="Describe what happened, what you tried, and what the merchant needs help with."
              className="min-h-28 rounded-xl bg-background"
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <p className={CURTAIN_SECTION_TITLE_CLASS}>Upload media</p>
              <p className={CURTAIN_META_LONG_CLASS}>
                Add screenshots, photos, or short videos. For now these are stored as attachment details in the mock ticket flow.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={handleAddAttachments}
            />

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-2"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="size-4" />
              Upload media
            </Button>

            {attachments.length > 0 ? (
              <div className="space-y-2 rounded-[16px] border border-border/60 bg-background px-4 py-3">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className={cn(CURTAIN_ITEM_TITLE_CLASS, "truncate")}>{attachment.name}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {attachment.kind}
                        </Badge>
                        <p className={CURTAIN_META_TEXT_CLASS}>{formatFileSize(attachment.size)}</p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      className="h-auto px-0"
                      onClick={() => {
                        setAttachments((currentAttachments) =>
                          currentAttachments.filter((currentAttachment) => currentAttachment.id !== attachment.id)
                        )
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {ticketError ? (
            <div
              className={cn(
                "rounded-[16px] border border-destructive/20 bg-destructive/5 px-4 py-3 text-destructive",
                CURTAIN_BODY_TEXT_CLASS
              )}
            >
              {ticketError}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Creating support request..." : "Create support request"}
            </Button>
            <Button type="button" size="sm" variant="link" className="h-auto px-0" onClick={onBack}>
              Back to support
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AssistantBubble({
  children,
  tone = "default",
}: {
  children: React.ReactNode
  tone?: "default" | "destructive"
}) {
  return (
    <div
      className={cn(
        "mr-10 rounded-[14px] rounded-tl-[8px] border px-4 py-3",
        tone === "destructive"
          ? "border-destructive/15 bg-destructive/6 text-foreground"
          : "border-border/50 bg-muted/22 text-foreground"
      )}
    >
      {children}
    </div>
  )
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="ml-14 rounded-[14px] rounded-tr-[8px] border border-secondary/30 bg-secondary px-4 py-3 text-secondary-foreground">
        {children}
      </div>
    </div>
  )
}

function formatTicketTimestamp(value: string) {
  const date = new Date(value)

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function buildTerminalIssueOptions(articles: SupportArticle[]): TerminalIssueOption[] {
  const groups: Array<Omit<TerminalIssueOption, "articles">> = [
    {
      key: "device_not_responding",
      label: "Device not responding",
      description: "Frozen during payment or not reacting to input.",
      entityState: "unresponsive",
    },
    {
      key: "network_or_sim_issue",
      label: "Network or SIM issue",
      description: "GPRS, SIM lock, gateway, or batch connectivity errors.",
      entityState: "offline",
    },
    {
      key: "restarting_or_blank_display",
      label: "Restarting or blank display",
      description: "Boot loops, restarts, or a blank screen.",
      entityState: "unresponsive",
    },
    {
      key: "printer_or_receipt_issue",
      label: "Printer or receipt issue",
      description: "Paper roll not feeding or receipt not printing.",
      entityState: null,
    },
    {
      key: "battery_or_tamper_issue",
      label: "Battery, charger, or tamper",
      description: "Power issues or tamper / unauthorised alerts.",
      entityState: "unresponsive",
    },
    {
      key: "other_terminal_issue",
      label: "Other terminal issue",
      description: "Raise support for a different terminal or hardware problem.",
      entityState: null,
    },
  ]

  return groups
    .map((group) => ({
      ...group,
      articles:
        group.key === "other_terminal_issue"
          ? []
          : articles.filter((article) => matchesTerminalIssueGroup(article.question, group.key)),
    }))
    .filter((group) => group.key === "other_terminal_issue" || group.articles.length > 0)
}

function matchesTerminalIssueGroup(question: string, issueKey: TerminalIssueKey) {
  const value = question.toLowerCase()

  if (issueKey === "device_not_responding") {
    return value.includes("not responding") || value.includes("during a transaction")
  }

  if (issueKey === "network_or_sim_issue") {
    return (
      value.includes("sim") ||
      value.includes("gprs") ||
      value.includes("invalid batch") ||
      value.includes("iso packet") ||
      value.includes("batch locked")
    )
  }

  if (issueKey === "restarting_or_blank_display") {
    return value.includes("restarting") || value.includes("display is blank")
  }

  if (issueKey === "printer_or_receipt_issue") {
    return value.includes("paper roll") || value.includes("printer")
  }

  if (issueKey === "battery_or_tamper_issue") {
    return (
      value.includes("battery") ||
      value.includes("charger") ||
      value.includes("tampered") ||
      value.includes("unauthorised") ||
      value.includes("irruption")
    )
  }

  return false
}

function extractArticleGuidance(markdown: string) {
  const intro: string[] = []
  const steps: string[] = []

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line === "---" || line === "**Answer**") {
      continue
    }

    if (line.startsWith("**Tagged video:**") || line.startsWith("**Device check:**")) {
      continue
    }

    const cleanedLine = stripMarkdown(line)
    if (!cleanedLine) {
      continue
    }

    if (/^\d+\.\s+/.test(line) || /^[-*]\s+/.test(line)) {
      steps.push(cleanedLine.replace(/^\d+\.\s+/, "").replace(/^[-*]\s+/, ""))
      continue
    }

    intro.push(cleanedLine)
  }

  return {
    intro,
    steps,
  }
}

function getVisibleTaggedVideos(article: SupportArticle) {
  return article.taggedVideos.filter((video) => {
    const value = video.trim()
    return value.length > 0 && value !== "—"
  })
}

function buildTicketAttachments(files: File[]): SupportTicketAttachment[] {
  return files.flatMap((file, index) => {
    const kind = getAttachmentKind(file.type)
    if (!kind) {
      return []
    }

    return [
      {
        id: `attachment-${Date.now().toString(36)}-${index.toString(36)}-${Math.abs(hashSupportString(`${file.name}:${file.size}:${file.type}`))
          .toString(36)
          .slice(0, 6)}`,
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        kind,
      },
    ]
  })
}

function getAttachmentKind(mimeType: string) {
  if (mimeType.startsWith("image/")) {
    return "image" as const
  }

  if (mimeType.startsWith("video/")) {
    return "video" as const
  }

  return null
}

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  if (size >= 1024) {
    return `${Math.round(size / 1024)} KB`
  }

  return `${size} B`
}

function hashSupportString(value: string) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index)
    hash |= 0
  }

  return Math.abs(hash)
}

function buildFabStepsTried(
  issue: TerminalIssueOption,
  article: SupportArticle | null,
  diagnostic: SupportDiagnosticResult | null,
  healthCheckState: HealthCheckState
) {
  const steps = [
    "Entered the floating terminal issues support chat",
    `Selected issue path: ${issue.label}`,
  ]

  if (article) {
    steps.push(`Reviewed guided steps for: ${article.question}`)
  }

  if (healthCheckState === "skipped") {
    steps.push("Skipped the optional device health check")
  }

  if (diagnostic) {
    return [...steps, ...diagnostic.stepsTried]
  }

  return steps
}

function stripMarkdown(value: string) {
  return value
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .trim()
}

function normalizeSupportValue(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function getDeviceImageHref(model: string) {
  return `/api/device-image?model=${encodeURIComponent(model)}`
}

function readSupportRouteContextFromHref(href: string) {
  const searchIndex = href.indexOf("?")
  if (searchIndex === -1) {
    return null
  }

  return parseSupportRouteContext(new URLSearchParams(href.slice(searchIndex + 1)))
}

function resolveInlineSupportSelection(catalog: SupportCatalogProducts, routeContext: SupportRouteContext): InlineSupportSelection | null {
  if (!routeContext.product || !routeContext.topic) {
    return null
  }

  if (routeContext.faq) {
    const articleRoute = findArticleRoutes(
      catalog,
      routeContext.product,
      routeContext.topic,
      routeContext.faq,
      routeContext.device_model
    )[0]

    if (articleRoute) {
      return {
        routeContext,
        product: articleRoute.product,
        topic: articleRoute.topic,
        article: articleRoute.article,
      }
    }
  }

  const topicRoute = findTopicRoutes(catalog, routeContext.product, routeContext.topic, routeContext.device_model)[0]
  if (!topicRoute) {
    return null
  }

  return {
    routeContext,
    product: topicRoute.product,
    topic: topicRoute.topic,
    article: null,
  }
}


function buildSupportSearchHref(
  context: NonNullable<ReturnType<typeof resolveFabContext>>,
  product: SupportProduct,
  topic: SupportTopic,
  article?: SupportArticle
) {
  const routeProduct = getRouteProductForProduct(product)

  return buildSupportHref({
    page: context.page,
    product: routeProduct ?? undefined,
    topic: topic.slug,
    faq: article?.slug,
    entity_type: context.entity_type,
    entity_id: context.entity_id,
    entity_state: context.entity_state,
    device_model: product.isOfflineDevice ? product.id : undefined,
    device_id:
      product.isOfflineDevice && context.product === "offline_device" && context.device_model === product.id
        ? context.device_id
        : undefined,
  })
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

function formatSearchContextLabel(product: SupportProduct, topic: SupportTopic) {
  return `${product.label} · ${topic.label}`
}

function formatSearchTopicDescription(result: SupportSearchTopicResult) {
  if (result.matchedQuestions.length > 0) {
    return `${formatSearchContextLabel(result.product, result.topic)} · ${result.matchedQuestions
      .slice(0, 2)
      .join(" · ")}`
  }

  return `${formatSearchContextLabel(result.product, result.topic)} · ${result.matchCount} FAQ${
    result.matchCount === 1 ? "" : "s"
  }`
}

function formatChatStatusLabel(status: SupportChatRecord["status"]) {
  if (status === "in_progress") {
    return "In progress"
  }

  if (status === "needs_follow_up") {
    return "Needs follow-up"
  }

  if (status === "ticket_raised") {
    return "Ticket raised"
  }

  return "Resolved"
}

function getChatStatusBadgeVariant(status: SupportChatRecord["status"]) {
  if (status === "resolved") {
    return "secondary" as const
  }

  if (status === "ticket_raised") {
    return "destructive" as const
  }

  return "outline" as const
}

function buildContextChatLastMessage({
  topic,
  article,
  resolutionState,
  feedback,
  ticketReference,
}: {
  topic: SupportTopic
  article: SupportArticle | null
  resolutionState: ResolutionState
  feedback: SupportChatFeedback | null
  ticketReference: string | null
}) {
  if (ticketReference) {
    return `Ticket ${ticketReference} was raised from this ${article ? "FAQ" : "topic"} chat.`
  }

  if (resolutionState === "resolved") {
    return feedback === "not_solved"
      ? "Marked as solved, with follow-up feedback saved."
      : `Marked as solved after reviewing ${article?.question ?? topic.label}.`
  }

  if (resolutionState === "unresolved" || article?.routeToTicketDirectly) {
    return `Needs follow-up after reviewing ${article?.question ?? topic.label}.`
  }

  if (article) {
    return `Opened ${article.question} in chat.`
  }

  return `Started a support chat from ${topic.label}.`
}

function buildContextStepsTried(topic: SupportTopic, article: SupportArticle | null) {
  const steps = [
    "Opened support chat from the side curtain",
    `Selected topic: ${topic.label}`,
    `Reviewed path: ${article?.question ?? topic.label}`,
  ]

  if (article) {
    const guidance = extractArticleGuidance(article.answerMarkdown)
    if (guidance.steps.length > 0) {
      steps.push(`Reviewed ${guidance.steps.length} troubleshooting step${guidance.steps.length === 1 ? "" : "s"}`)
    }

    if (article.taggedVideos.length > 0) {
      steps.push(`Reviewed ${article.taggedVideos.length} related video resource${article.taggedVideos.length === 1 ? "" : "s"}`)
    }
  }

  return steps
}

function buildDirectTicketStepsTried(topic: SupportTopic, article: SupportArticle | null) {
  const steps = [
    "Opened direct ticket form from the support page",
    `Selected topic: ${topic.label}`,
    `Captured path: ${article?.question ?? topic.label}`,
  ]

  if (article) {
    const guidance = extractArticleGuidance(article.answerMarkdown)
    if (guidance.steps.length > 0) {
      steps.push(`Ticket created after reviewing ${guidance.steps.length} troubleshooting step${guidance.steps.length === 1 ? "" : "s"}`)
    }

    if (article.taggedVideos.length > 0) {
      steps.push(`Ticket created after reviewing ${article.taggedVideos.length} related video resource${article.taggedVideos.length === 1 ? "" : "s"}`)
    }
  }

  return steps
}

function buildTerminalChatLastMessage({
  issue,
  article,
  healthCheckState,
  resolutionState,
  diagnostic,
  ticketReference,
}: {
  issue: TerminalIssueOption
  article: SupportArticle | null
  healthCheckState: HealthCheckState
  resolutionState: ResolutionState
  diagnostic: SupportDiagnosticResult | null
  ticketReference: string | null
}) {
  if (ticketReference) {
    return `Ticket ${ticketReference} was raised after the terminal support flow.`
  }

  if (resolutionState === "resolved") {
    return `Marked ${article?.question ?? issue.label} as fixed in terminal support chat.`
  }

  if (resolutionState === "unresolved") {
    return `Still needs support after trying ${article?.question ?? issue.label}.`
  }

  if (healthCheckState === "completed" && diagnostic) {
    return `Health check completed with ${diagnostic.status} status for ${article?.question ?? issue.label}.`
  }

  return `Working through ${article?.question ?? issue.label} in terminal support chat.`
}

function isTerminalIssueKey(value: string | null): value is TerminalIssueKey {
  return (
    value === "device_not_responding" ||
    value === "network_or_sim_issue" ||
    value === "restarting_or_blank_display" ||
    value === "printer_or_receipt_issue" ||
    value === "battery_or_tamper_issue" ||
    value === "other_terminal_issue"
  )
}

function getSupportTopicAlias(topicSlug: string) {
  if (topicSlug === "terminal-and-hardware-issues") {
    return "terminal_issues"
  }

  if (topicSlug === "payments-and-transactions") {
    return "payments_transactions"
  }

  if (topicSlug === "brand-and-bank-emi") {
    return "brand_bank_emi"
  }

  if (topicSlug === "settlements-and-mpr") {
    return "settlements_mpr"
  }

  if (topicSlug === "payment-acceptance") {
    return "payment_acceptance"
  }

  if (topicSlug === "settlements") {
    return "settlements"
  }

  if (topicSlug === "upi") {
    return "upi"
  }

  if (topicSlug === "dcc-dynamic-currency-conversion") {
    return "dcc"
  }

  if (topicSlug === "vas-value-added-services") {
    return "vas"
  }

  if (topicSlug === "training-requests") {
    return "training"
  }

  if (topicSlug === "growthhub") {
    return "growthhub"
  }

  return topicSlug
}

function getSupportTopicIcon(topicAlias: string) {
  if (topicAlias === "terminal_issues") {
    return DeviceMobile
  }

  if (topicAlias === "payments_transactions" || topicAlias === "payment_acceptance") {
    return CreditCard
  }

  if (topicAlias === "settlements_mpr" || topicAlias === "settlements") {
    return Receipt
  }

  if (topicAlias === "brand_bank_emi") {
    return CurrencyCircleDollar
  }

  if (topicAlias === "upi") {
    return Upi
  }

  if (topicAlias === "dcc") {
    return ArrowsClockwise
  }

  if (topicAlias === "vas") {
    return Lightning
  }

  if (topicAlias === "training") {
    return GraduationCap
  }

  if (topicAlias === "growthhub") {
    return ChartBar
  }

  return Wrench
}

export { SupportFab }
