"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowUp,
  CheckCircle,
  CircleDashed,
  WarningCircle,
  Wrench,
  X,
} from "@/lib/reicon"
import { Mic } from "@/lib/reicon"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Message, MessageContent } from "@/components/ui/message"
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
  usePromptNeedsMultiline,
} from "@/components/ui/prompt-input"
import { Textarea } from "@/components/ui/textarea"
import { searchSupportFaqs, searchSupportTopics } from "@/lib/support/search"
import {
  createMockDevices,
  type SupportArticle,
  type SupportCatalog,
  type SupportChatFeedback,
  type SupportChatRecord,
  type SupportDiagnosticResult,
  type SupportPageChatMessage,
  type SupportProduct,
  type SupportRouteContext,
  type SupportTicketRecord,
  type SupportTopic,
} from "@/lib/support/types"
import { cn } from "@/lib/utils"

type SupportChatSurfaceProps = {
  catalog: SupportCatalog
  initialRouteContext?: SupportRouteContext | null
  mode: "panel" | "page"
  onClose?: () => void
}

type InferredSupportSelection = {
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle | null
  deviceId: string | null
  hardwareEligible: boolean
}

type TicketStage = "idle" | "draft" | "submitted"

const CHAT_CARD_CLASS =
  "overflow-hidden rounded-[18px] bg-card p-0 ring-0 shadow-none"
const DEFAULT_ROUTE_CONTEXT: SupportRouteContext = {
  page: "dashboard",
  product: "offline_device",
}

const QUICK_MESSAGES = [
  "My terminal is not responding",
  "A payment is pending",
  "Settlement has not arrived",
  "I need help generating a report",
] as const

const DEFAULT_CHAT_MESSAGES: SupportPageChatMessage[] = [
  createAssistantMessage(
    "Tell us what’s going on and I’ll classify it into the right support path, guide you through the next step, and raise a ticket if needed."
  ),
]

function SupportChatSurface({
  catalog,
  initialRouteContext = null,
  mode,
  onClose,
}: SupportChatSurfaceProps) {
  const { closePanel } = useMobileNavigation()
  const { selectedProfile } = useAuthFlow()

  const [activeChatRecord, setActiveChatRecord] =
    React.useState<SupportChatRecord | null>(null)
  const [messages, setMessages] = React.useState<SupportPageChatMessage[]>(
    () => DEFAULT_CHAT_MESSAGES
  )
  const [draftMessage, setDraftMessage] = React.useState("")
  const [ticketNotes, setTicketNotes] = React.useState("")
  const [inferredSelection, setInferredSelection] =
    React.useState<InferredSupportSelection | null>(null)
  const [feedback, setFeedback] = React.useState<SupportChatFeedback | null>(
    null
  )
  const [resolutionState, setResolutionState] = React.useState<
    "idle" | "resolved" | "unresolved"
  >("idle")
  const [healthCheckState, setHealthCheckState] = React.useState<
    "idle" | "running" | "skipped" | "completed"
  >("idle")
  const [latestDiagnostic, setLatestDiagnostic] =
    React.useState<SupportDiagnosticResult | null>(null)
  const [ticketStage, setTicketStage] = React.useState<TicketStage>("idle")
  const [submittedTicket, setSubmittedTicket] =
    React.useState<SupportTicketRecord | null>(null)
  const [ticketError, setTicketError] = React.useState<string | null>(null)
  const [isSubmittingTicket, setIsSubmittingTicket] = React.useState(false)
  const [isLoadingChats, setIsLoadingChats] = React.useState(false)
  const [isResponding, setIsResponding] = React.useState(false)
  const lastSavedChatFingerprintRef = React.useRef<string | null>(null)
  const promptTextareaRef = React.useRef<HTMLTextAreaElement>(null)

  React.useEffect(() => {
    if (mode === "page") {
      closePanel()
    }
  }, [closePanel, mode])

  React.useEffect(() => {
    if (!selectedProfile) {
      setActiveChatRecord(null)
      lastSavedChatFingerprintRef.current = null
      return
    }

    const controller = new AbortController()
    setIsLoadingChats(true)

    fetch(
      `/api/support/chats?merchantId=${encodeURIComponent(selectedProfile.id)}`,
      {
        signal: controller.signal,
      }
    )
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load support chats.")
        }

        return (await response.json()) as SupportChatRecord[]
      })
      .then((records) => {
        const recentPageChat = records.find((record) => record.snapshot.page)
        if (!recentPageChat?.snapshot.page) {
          return
        }

        const snapshot = recentPageChat.snapshot.page
        setActiveChatRecord(recentPageChat)
        setMessages(
          snapshot.messages.length > 0
            ? snapshot.messages
            : DEFAULT_CHAT_MESSAGES
        )
        setFeedback(snapshot.feedback ?? null)
        setResolutionState(snapshot.resolutionState)
        setHealthCheckState(snapshot.healthCheckState)
        setLatestDiagnostic(snapshot.latestDiagnostic)
        setTicketStage(recentPageChat.ticketReference ? "submitted" : "idle")
        setSubmittedTicket(
          recentPageChat.ticketReference
            ? {
                id: `support-chat-ticket-${recentPageChat.ticketReference}`,
                reference: recentPageChat.ticketReference,
                merchantId: selectedProfile.id,
                merchantName: selectedProfile.businessName,
                productId: recentPageChat.productId,
                productLabel: recentPageChat.productLabel,
                topicId: recentPageChat.topicId,
                topicLabel: recentPageChat.topicLabel,
                articleId: recentPageChat.articleId,
                issueTitle: recentPageChat.title,
                deviceId: snapshot.deviceId,
                diagnosticRunId: snapshot.latestDiagnostic?.runId ?? null,
                stepsTried: [],
                priority:
                  snapshot.latestDiagnostic?.status === "failed"
                    ? "high"
                    : "medium",
                notes: "",
                attachments: [],
                status: "open",
                createdAt: recentPageChat.createdAt,
                updatedAt: recentPageChat.updatedAt,
              }
            : null
        )

        const restoredSelection = findSelectionByIds(
          catalog.products,
          recentPageChat.productId,
          recentPageChat.topicId,
          snapshot.inferredArticleId
        )
        setInferredSelection(
          restoredSelection
            ? {
                ...restoredSelection,
                deviceId: snapshot.deviceId,
                hardwareEligible:
                  restoredSelection.topic.slug ===
                    "terminal-and-hardware-issues" ||
                  Boolean(restoredSelection.article?.deviceCheck),
              }
            : null
        )
      })
      .catch((error: unknown) => {
        if ((error as Error).name === "AbortError") {
          return
        }
      })
      .finally(() => {
        setIsLoadingChats(false)
      })

    return () => {
      controller.abort()
    }
  }, [catalog.products, selectedProfile])

  React.useEffect(() => {
    if (!selectedProfile || isLoadingChats) {
      return
    }

    const selection = inferredSelection
    const status = submittedTicket
      ? "ticket_raised"
      : resolutionState === "resolved"
        ? "resolved"
        : resolutionState === "unresolved"
          ? "needs_follow_up"
          : "in_progress"

    const flow = selection?.hardwareEligible ? "terminal" : "context"
    const entryType = selection?.hardwareEligible
      ? "terminal"
      : selection?.article
        ? "faq"
        : "topic"
    const title =
      selection?.article?.question ?? selection?.topic.label ?? "Support chat"
    const productId = selection?.product.id ?? "touch"
    const productLabel = selection?.product.label ?? "Pine Touch"
    const topicId = selection?.topic.id ?? "touch-terminal-and-hardware-issues"
    const topicLabel = selection?.topic.label ?? "Terminal & Hardware Issue"

    const chatPayload: Parameters<typeof saveChatRecord>[0] = {
      chatId: activeChatRecord?.id,
      merchantId: selectedProfile.id,
      merchantName: selectedProfile.businessName,
      flow,
      entryType,
      title,
      productId,
      productLabel,
      topicId,
      topicLabel,
      articleId: selection?.article?.id ?? null,
      status,
      ticketReference: submittedTicket?.reference ?? null,
      lastMessage:
        messages[messages.length - 1]?.content ?? "Started support chat",
      snapshot: {
        page: {
          routeContext: buildRouteContext(initialRouteContext, selection),
          inferredTopicId: selection?.topic.id ?? null,
          inferredArticleId: selection?.article?.id ?? null,
          deviceId: selection?.deviceId ?? null,
          healthCheckState,
          latestDiagnostic,
          resolutionState,
          feedback,
          messages,
        },
      },
    }
    const chatFingerprint = JSON.stringify(chatPayload)

    if (lastSavedChatFingerprintRef.current === chatFingerprint) {
      return
    }

    lastSavedChatFingerprintRef.current = chatFingerprint

    void saveChatRecord(chatPayload).then((record) => {
      if (record) {
        lastSavedChatFingerprintRef.current = JSON.stringify({
          ...chatPayload,
          chatId: record.id,
        })
        setActiveChatRecord(record)
        return
      }

      lastSavedChatFingerprintRef.current = null
    })
  }, [
    activeChatRecord?.id,
    feedback,
    healthCheckState,
    inferredSelection,
    initialRouteContext,
    isLoadingChats,
    latestDiagnostic,
    messages,
    resolutionState,
    selectedProfile,
    submittedTicket,
  ])

  const handleQuickMessage = (message: string) => {
    if (isResponding) {
      return
    }

    void handleIncomingUserText(message)
  }

  const handleSendDraft = async () => {
    if (isResponding) {
      return
    }

    const value = draftMessage.trim()
    if (!value) {
      return
    }

    setDraftMessage("")
    await handleIncomingUserText(value)
  }

  const handleIncomingUserText = async (value: string) => {
    const trimmedValue = value.trim()
    if (!trimmedValue) {
      return
    }

    setIsResponding(true)
    setMessages((current) => [...current, createUserMessage(trimmedValue)])

    await Promise.resolve()

    const selection = inferSupportSelection(
      catalog.products,
      trimmedValue,
      selectedProfile?.merchantId
    )

    if (!selection) {
      setMessages((current) => [
        ...current,
        createAssistantMessage(
          "I couldn’t confidently classify that yet. Tell me whether it’s about terminal hardware, payments, settlements, reports, or EMI and I’ll route it correctly."
        ),
      ])
      setIsResponding(false)
      return
    }

    setInferredSelection(selection)
    setResolutionState("idle")
    setFeedback(null)
    setTicketStage("idle")
    setSubmittedTicket(null)
    setTicketError(null)

    const guidance = selection.article
      ? extractArticleGuidance(selection.article.answerMarkdown)
      : null
    const intro =
      selection.article && guidance
        ? guidance.intro.slice(0, 2).join(" ")
        : `I’ve classified this under ${selection.topic.label} for ${selection.product.label}.`
    const stepsSummary =
      selection.article && guidance && guidance.steps.length > 0
        ? `Try this next: ${guidance.steps.slice(0, 2).join(" ")}`
        : "I can guide you through the next step from here."

    setMessages((current) => [
      ...current,
      createAssistantMessage(
        selection.hardwareEligible
          ? `${intro} ${stepsSummary} I can also run a hardware check before we raise a ticket.`
          : `${intro} ${stepsSummary}`
      ),
    ])
    setIsResponding(false)
  }

  const handleRunHealthCheck = async () => {
    if (
      !inferredSelection?.article ||
      !inferredSelection.deviceId ||
      healthCheckState === "running"
    ) {
      return
    }

    setHealthCheckState("running")
    setMessages((current) => [
      ...current,
      createSystemMessage("Running hardware check..."),
    ])

    try {
      const response = await fetch("/api/support/health-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: inferredSelection.product.id,
          articleId: inferredSelection.article.id,
          deviceId: inferredSelection.deviceId,
        }),
      })

      if (!response.ok) {
        throw new Error("Unable to run hardware check right now.")
      }

      const diagnostic = (await response.json()) as SupportDiagnosticResult
      setHealthCheckState("completed")
      setLatestDiagnostic(diagnostic)
      setResolutionState(
        diagnostic.status === "success" ? "resolved" : "unresolved"
      )
      setMessages((current) => [
        ...current,
        createAssistantMessage(
          `${diagnostic.summary} ${diagnostic.status === "success" ? "If the issue repeats, I can still raise a ticket." : "If you want, I can raise a ticket with these diagnostics attached."}`
        ),
      ])
    } catch (error) {
      setHealthCheckState("idle")
      setMessages((current) => [
        ...current,
        createAssistantMessage((error as Error).message),
      ])
    }
  }

  const handleSubmitFeedback = (nextFeedback: SupportChatFeedback) => {
    setFeedback(nextFeedback)
    setResolutionState(nextFeedback === "solved" ? "resolved" : "unresolved")
    setMessages((current) => [
      ...current,
      createUserMessage(
        nextFeedback === "solved" ? "Yes, this solved it" : "Still need help"
      ),
      createAssistantMessage(
        nextFeedback === "solved"
          ? "Thanks. I’ve saved this conversation so you can come back to it later."
          : inferredSelection?.hardwareEligible &&
              healthCheckState !== "completed"
            ? "I can run a hardware check before we raise a ticket."
            : "I can raise a ticket from this conversation with the context we already captured."
      ),
    ])
  }

  const handleCreateTicket = async () => {
    if (!selectedProfile || !inferredSelection || isSubmittingTicket) {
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
          productId: inferredSelection.product.id,
          productLabel: inferredSelection.product.label,
          topicId: inferredSelection.topic.id,
          topicLabel: inferredSelection.topic.label,
          articleId: inferredSelection.article?.id ?? null,
          issueTitle:
            inferredSelection.article?.question ??
            inferredSelection.topic.label,
          deviceId: inferredSelection.deviceId,
          diagnosticRunId: latestDiagnostic?.runId ?? null,
          stepsTried: buildChatStepsTried(
            inferredSelection,
            latestDiagnostic,
            messages
          ),
          priority: latestDiagnostic?.status === "failed" ? "high" : "medium",
          notes: ticketNotes.trim(),
          entityType: inferredSelection.product.isOfflineDevice
            ? "device"
            : null,
          entityId: inferredSelection.deviceId,
          entityState:
            latestDiagnostic?.status === "failed" ? "unresponsive" : null,
        }),
      })

      if (!response.ok) {
        throw new Error("Ticket submission failed. Please try again.")
      }

      const ticket = (await response.json()) as SupportTicketRecord
      setSubmittedTicket(ticket)
      setTicketStage("submitted")
      setMessages((current) => [
        ...current,
        createAssistantMessage(
          `Ticket ${ticket.reference} has been created. The support team now has this chat context.`
        ),
      ])
    } catch (error) {
      setTicketError((error as Error).message)
    } finally {
      setIsSubmittingTicket(false)
    }
  }

  const showHealthCheckCta = Boolean(
    inferredSelection?.hardwareEligible &&
    inferredSelection.article &&
    inferredSelection.deviceId &&
    healthCheckState !== "running" &&
    healthCheckState !== "completed"
  )

  const hasUserMessage = messages.some((message) => message.role === "user")
  const showFeedbackCta =
    hasUserMessage &&
    Boolean(inferredSelection) &&
    healthCheckState !== "running" &&
    ticketStage !== "submitted"
  const showTicketComposer =
    Boolean(inferredSelection) &&
    (resolutionState === "unresolved" ||
      healthCheckState === "completed" ||
      ticketStage === "draft") &&
    !submittedTicket
  const latestAssistantMessageIndex = findLatestAssistantMessageIndex(messages)
  const contextualQuickSuggestions = getContextualQuickSuggestions({
    selection: inferredSelection,
    showHealthCheckCta,
    showFeedbackCta,
    showTicketComposer,
    hasSubmittedTicket: Boolean(submittedTicket),
  })
  const visibleQuickSuggestions =
    !isResponding && messages[messages.length - 1]?.role === "assistant"
      ? contextualQuickSuggestions
      : []
  const chatSurfaceClassName = cn(
    CHAT_CARD_CLASS,
    "flex min-h-0 flex-col",
    mode === "page"
      ? "h-[100dvh] rounded-none bg-white"
      : "h-[calc(100vh-3rem)]"
  )
  const conversationWidthClassName =
    mode === "page" ? "mx-auto max-w-3xl" : "max-w-none"
  const promptExpanded = usePromptNeedsMultiline(
    draftMessage,
    promptTextareaRef
  )
  const hasDraftMessage = draftMessage.trim().length > 0

  return (
    <Card className={chatSurfaceClassName}>
      <CardHeader className="space-y-4 border-b border-muted/60 px-4 py-4 sm:px-6 sm:py-5">
        <div className={cn("flex items-start justify-between gap-4", conversationWidthClassName)}>
          <CardTitle className="text-[22px] leading-7 font-medium">
            Guide support
          </CardTitle>

          {mode === "panel" && onClose ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              onClick={onClose}
            >
              <X className="size-4" />
            </Button>
          ) : null}
        </div>

        {mode === "page" ? (
          <div className={cn("flex items-center gap-3", conversationWidthClassName)}>
            <Link
              href="/support"
              aria-label="Back to support"
              className={cn(
                buttonVariants({ variant: "outline", size: "icon-sm" }),
                "rounded-full"
              )}
            >
              <ArrowLeft className="size-4" />
            </Link>
            <PageBreadcrumbs
              items={[
                { label: "Support", href: "/support" },
                { label: "Chat with us" },
              ]}
            />
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="relative min-h-0 flex-1 overflow-hidden p-0">
        <ChatContainerRoot className="h-full min-h-0 bg-white">
          <ChatContainerContent
            className={cn(
              "min-h-full w-full space-y-0 px-4 py-0 sm:px-6",
              conversationWidthClassName
            )}
          >
            {messages.map((message, index) => (
              <React.Fragment key={message.id}>
                <SupportChatMessage message={message} />
                {message.role === "assistant" &&
                index === latestAssistantMessageIndex &&
                visibleQuickSuggestions.length > 0 ? (
                  <QuickSuggestionRow
                    suggestions={visibleQuickSuggestions}
                    disabled={isResponding}
                    onSelect={handleQuickMessage}
                  />
                ) : null}
              </React.Fragment>
            ))}

            {showHealthCheckCta ? (
              <div className="py-2">
                <div className="rounded-[16px] border border-[#ecebe5] bg-background px-4 py-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-9 items-center justify-center rounded-full bg-[#eef3e2] text-[#556b2f]">
                      <Wrench className="size-4" />
                    </span>
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          Run a hardware check
                        </p>
                        <p className="text-sm leading-6 text-muted-foreground">
                          I can check the mapped device before we raise a
                          ticket. I&apos;ll use {inferredSelection?.deviceId}.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleRunHealthCheck}
                      >
                        Run hardware check
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {latestDiagnostic ? (
              <div className="py-2">
                <div className="rounded-[16px] border border-[#ecebe5] bg-background px-4 py-4">
                  <div className="flex items-center gap-2">
                    {latestDiagnostic.status === "success" ? (
                      <CheckCircle
                        className="size-5 text-emerald-600"
                        weight="fill"
                      />
                    ) : (
                      <CircleDashed className="size-5 text-amber-600" />
                    )}
                    <p className="text-sm font-medium text-foreground">
                      Hardware check result
                    </p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {latestDiagnostic.summary}
                  </p>
                  <div className="mt-3 grid gap-2">
                    {latestDiagnostic.checks.map((check) => (
                      <div
                        key={check.label}
                        className="rounded-[12px] border border-[#ecebe5] bg-white px-4 py-3"
                      >
                        <div className="flex items-start gap-2">
                          {check.status === "pass" ? (
                            <CheckCircle
                              className="mt-0.5 size-4 shrink-0 text-emerald-600"
                              weight="fill"
                            />
                          ) : (
                            <WarningCircle
                              className={cn(
                                "mt-0.5 size-4 shrink-0",
                                check.status === "warn"
                                  ? "text-amber-600"
                                  : "text-destructive"
                              )}
                              weight="fill"
                            />
                          )}
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-foreground">
                              {check.label}
                            </p>
                            <p className="text-sm leading-6 text-muted-foreground">
                              {check.detail}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {showFeedbackCta && !feedback ? (
              <div className="py-2">
                <div className="rounded-[16px] border border-[#ecebe5] bg-background px-4 py-4">
                  <p className="text-sm font-medium text-foreground">
                    Did this help?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSubmitFeedback("solved")}
                    >
                      Yes, solved it
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleSubmitFeedback("not_solved")}
                    >
                      Still need help
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {showTicketComposer ? (
              <div className="py-2">
                <div className="rounded-[16px] border border-[#ecebe5] bg-background px-4 py-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      Raise a support ticket from this chat
                    </p>
                    <p className="text-sm leading-6 text-muted-foreground">
                      I&apos;ll include the inferred topic, the chat summary,
                      and the hardware-check outcome if we ran one.
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                      Additional detail
                    </p>
                    <Textarea
                      value={ticketNotes}
                      onChange={(event) => setTicketNotes(event.target.value)}
                      placeholder="Anything else the support team should know?"
                      className="min-h-24 rounded-xl bg-white"
                    />
                  </div>

                  {ticketError ? (
                    <div className="mt-3 rounded-[12px] border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                      {ticketError}
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCreateTicket}
                      disabled={isSubmittingTicket}
                    >
                      {isSubmittingTicket
                        ? "Creating support request..."
                        : "Raise ticket"}
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {submittedTicket ? (
              <div className="py-2">
                <div className="rounded-[16px] border border-[#cee2b6] bg-[#f4f9ea] px-4 py-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle
                      className="size-5 text-emerald-600"
                      weight="fill"
                    />
                    <p className="text-sm font-medium text-foreground">
                      Ticket raised
                    </p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Ticket {submittedTicket.reference} has been created from
                    this conversation.
                  </p>
                </div>
              </div>
            ) : null}
          </ChatContainerContent>

        </ChatContainerRoot>
      </CardContent>

      <div className="z-10 shrink-0 bg-white px-3 py-3 md:px-5 md:py-4">
        <div className={cn("w-full space-y-2", conversationWidthClassName)}>
          <PromptInput
            isLoading={isResponding}
            value={draftMessage}
            onValueChange={setDraftMessage}
            onSubmit={() => void handleSendDraft()}
            className={cn(
              "relative z-10 w-full rounded-[28px] border border-border/70 bg-background p-0 shadow-none transition-[padding] duration-150",
              promptExpanded ? "pt-1" : "pt-0"
            )}
            disabled={isResponding}
          >
            <div
              className={cn(
                "flex",
                promptExpanded ? "flex-col" : "items-center"
              )}
            >
              <PromptInputTextarea
                ref={promptTextareaRef}
                placeholder="Describe the issue in your own words"
                className={cn(
                  "w-full flex-1 text-sm leading-[1.4]",
                  promptExpanded
                    ? "min-h-[52px] px-4 pt-4 pb-0"
                    : "h-9 min-h-9 px-4 py-2"
                )}
              />

              <PromptInputActions
                className={cn(
                  "flex items-center justify-end gap-2",
                  promptExpanded
                    ? "mt-4 w-full px-3 pb-3"
                    : "shrink-0 px-2 py-2"
                )}
              >
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 rounded-full"
                    aria-label="Record support issue by voice"
                  >
                    <Mic className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    disabled={!hasDraftMessage || isResponding}
                    onClick={() => void handleSendDraft()}
                    className="size-9 rounded-full"
                  >
                    {!isResponding ? (
                      <ArrowUp className="size-4" />
                    ) : (
                      <span className="flex items-center gap-0.5">
                        <span className="size-1.5 animate-pulse rounded-full bg-white/95 [animation-delay:0ms]" />
                        <span className="size-1.5 animate-pulse rounded-full bg-white/95 [animation-delay:140ms]" />
                        <span className="size-1.5 animate-pulse rounded-full bg-white/95 [animation-delay:280ms]" />
                      </span>
                    )}
                  </Button>
                </div>
              </PromptInputActions>
            </div>
          </PromptInput>
        </div>
      </div>
    </Card>
  )
}

function QuickSuggestionRow({
  suggestions,
  disabled,
  onSelect,
}: {
  suggestions: string[]
  disabled: boolean
  onSelect: (suggestion: string) => void
}) {
  return (
    <div className="flex w-full flex-wrap justify-start gap-2 py-2">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onSelect(suggestion)}
          disabled={disabled}
          className="inline-flex items-center justify-start rounded-[8px] border border-border/60 bg-background px-3 py-1.5 text-left text-sm font-medium transition-colors hover:bg-muted/35 disabled:pointer-events-none disabled:opacity-60"
        >
          {suggestion}
        </button>
      ))}
    </div>
  )
}

function SupportChatMessage({ message }: { message: SupportPageChatMessage }) {
  const isAssistant = message.role === "assistant"
  const isSystem = message.role === "system"

  return (
    <Message
      className={cn(
        "group w-full py-2",
        isAssistant || isSystem ? "items-start" : "justify-end"
      )}
    >
      {isAssistant ? (
        <div className="w-full">
          <MessageContent className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground">
            {message.content}
          </MessageContent>
        </div>
      ) : isSystem ? (
        <div className="w-full">
          <MessageContent className="inline-flex rounded-full border border-border/60 bg-muted/25 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {message.content}
          </MessageContent>
        </div>
      ) : (
        <div className="max-w-[82%] sm:max-w-[70%]">
          <MessageContent className="rounded-[18px] rounded-tr-[2px] border border-border/60 bg-secondary/65 px-5 py-3 text-[14px] leading-6 text-foreground">
            {message.content}
          </MessageContent>
        </div>
      )}
    </Message>
  )
}

function findLatestAssistantMessageIndex(messages: SupportPageChatMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "assistant") {
      return index
    }
  }

  return -1
}

function getContextualQuickSuggestions({
  selection,
  showHealthCheckCta,
  showFeedbackCta,
  showTicketComposer,
  hasSubmittedTicket,
}: {
  selection: InferredSupportSelection | null
  showHealthCheckCta: boolean
  showFeedbackCta: boolean
  showTicketComposer: boolean
  hasSubmittedTicket: boolean
}) {
  if (
    showHealthCheckCta ||
    showFeedbackCta ||
    showTicketComposer ||
    hasSubmittedTicket
  ) {
    return []
  }

  if (!selection) {
    return [...QUICK_MESSAGES]
  }

  const relatedQuestions = selection.topic.articles
    .map((article) => article.question)
    .filter((question) => question !== selection.article?.question)

  const fallbackSuggestions = getFallbackSuggestionsForTopic(selection)

  return Array.from(
    new Set([...relatedQuestions, ...fallbackSuggestions])
  ).slice(0, 3)
}

function getFallbackSuggestionsForTopic(selection: InferredSupportSelection) {
  if (selection.hardwareEligible) {
    return [
      "The printer is not working",
      "My terminal battery drains too fast",
      "The terminal network keeps dropping",
    ]
  }

  const topicSlug = selection.topic.slug

  if (topicSlug.includes("settlement")) {
    return [
      "Today’s settlement has not arrived",
      "I need the settlement report",
      "A payout amount looks incorrect",
    ]
  }

  if (topicSlug.includes("payment") || topicSlug.includes("transaction")) {
    return [
      "A payment is still pending",
      "A customer was charged twice",
      "A transaction failed after approval",
    ]
  }

  if (topicSlug.includes("report")) {
    return [
      "I need today’s transaction report",
      "Export a custom date range report",
      "A report total looks incorrect",
    ]
  }

  return [
    "I still need help with this",
    "Show another related support topic",
    "Raise a ticket from this chat",
  ]
}

function inferSupportSelection(
  products: SupportProduct[],
  rawInput: string,
  merchantId?: string
): InferredSupportSelection | null {
  const normalized = rawInput.trim().toLowerCase()
  if (!normalized) {
    return null
  }

  const hardwareSelection = findHardwareSelection(products, merchantId)

  if (
    hardwareSelection &&
    /(terminal|hardware|device|not responding|frozen|printer|battery|sim|network)/.test(
      normalized
    )
  ) {
    return hardwareSelection
  }

  const faqResult = searchSupportFaqs(products, rawInput)[0]
  if (faqResult) {
    return {
      product: faqResult.product,
      topic: faqResult.topic,
      article: faqResult.article,
      deviceId: faqResult.product.isOfflineDevice
        ? (createMockDevices(merchantId, faqResult.product.id)[0]?.id ?? null)
        : null,
      hardwareEligible:
        faqResult.topic.slug === "terminal-and-hardware-issues" ||
        faqResult.article.deviceCheck,
    }
  }

  const topicResult = searchSupportTopics(products, rawInput)[0]
  if (!topicResult) {
    return hardwareSelection
  }

  const firstArticle = topicResult.topic.articles[0] ?? null
  return {
    product: topicResult.product,
    topic: topicResult.topic,
    article: firstArticle,
    deviceId: topicResult.product.isOfflineDevice
      ? (createMockDevices(merchantId, topicResult.product.id)[0]?.id ?? null)
      : null,
    hardwareEligible:
      topicResult.topic.slug === "terminal-and-hardware-issues" ||
      Boolean(firstArticle?.deviceCheck),
  }
}

function findHardwareSelection(
  products: SupportProduct[],
  merchantId?: string
): InferredSupportSelection | null {
  const product = products.find(
    (candidate) => candidate.id === "touch" || candidate.isOfflineDevice
  )
  const topic = product?.topics.find(
    (candidate) => candidate.slug === "terminal-and-hardware-issues"
  )
  const article =
    topic?.articles.find(
      (candidate) =>
        candidate.slug === "pos-terminal-not-responding-during-a-transaction"
    ) ??
    topic?.articles.find((candidate) => candidate.deviceCheck) ??
    topic?.articles[0] ??
    null

  if (!product || !topic) {
    return null
  }

  return {
    product,
    topic,
    article,
    deviceId: createMockDevices(merchantId, product.id)[0]?.id ?? null,
    hardwareEligible: true,
  }
}

function extractArticleGuidance(markdown: string) {
  const intro: string[] = []
  const steps: string[] = []

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line === "---" || line === "**Answer**") {
      continue
    }

    if (
      line.startsWith("**Tagged video:**") ||
      line.startsWith("**Device check:**")
    ) {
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

  return { intro, steps }
}

function stripMarkdown(value: string) {
  return value
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .trim()
}

function findSelectionByIds(
  products: SupportProduct[],
  productId: string,
  topicId: string,
  articleId: string | null
) {
  const product = products.find((candidate) => candidate.id === productId)
  const topic = product?.topics.find((candidate) => candidate.id === topicId)
  const article = articleId
    ? (topic?.articles.find((candidate) => candidate.id === articleId) ?? null)
    : null

  if (!product || !topic) {
    return null
  }

  return { product, topic, article }
}

function buildRouteContext(
  initialRouteContext: SupportRouteContext | null,
  selection: InferredSupportSelection | null
): SupportRouteContext {
  if (!selection) {
    return initialRouteContext ?? DEFAULT_ROUTE_CONTEXT
  }

  return {
    ...(initialRouteContext ?? DEFAULT_ROUTE_CONTEXT),
    device_id: selection.deviceId ?? undefined,
    device_model: selection.product.isOfflineDevice
      ? selection.product.id
      : undefined,
  }
}

async function saveChatRecord(input: {
  chatId?: string
  merchantId: string
  merchantName: string
  flow: "context" | "terminal"
  entryType: "topic" | "faq" | "terminal"
  title: string
  productId: string
  productLabel: string
  topicId: string
  topicLabel: string
  articleId: string | null
  status: "in_progress" | "resolved" | "needs_follow_up" | "ticket_raised"
  ticketReference: string | null
  lastMessage: string
  snapshot: SupportChatRecord["snapshot"]
}) {
  try {
    const response = await fetch("/api/support/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: input.chatId,
        merchantId: input.merchantId,
        merchantName: input.merchantName,
        flow: input.flow,
        entryType: input.entryType,
        title: input.title,
        productId: input.productId,
        productLabel: input.productLabel,
        topicId: input.topicId,
        topicLabel: input.topicLabel,
        articleId: input.articleId,
        status: input.status,
        ticketReference: input.ticketReference,
        lastMessage: input.lastMessage,
        snapshot: input.snapshot,
      }),
    })

    if (!response.ok) {
      throw new Error("Unable to save chat state.")
    }

    return (await response.json()) as SupportChatRecord
  } catch {
    return null
  }
}

function buildChatStepsTried(
  selection: InferredSupportSelection,
  diagnostic: SupportDiagnosticResult | null,
  messages: SupportPageChatMessage[]
) {
  const steps = [
    "Opened support page chat",
    `Inferred topic: ${selection.topic.label}`,
    `Inferred path: ${selection.article?.question ?? selection.topic.label}`,
  ]

  if (messages.some((message) => message.role === "user")) {
    steps.push("Captured issue description from natural language input")
  }

  if (diagnostic) {
    return [...steps, ...diagnostic.stepsTried]
  }

  return steps
}

function createAssistantMessage(content: string): SupportPageChatMessage {
  return createMessage("assistant", content)
}

function createUserMessage(content: string): SupportPageChatMessage {
  return createMessage("user", content)
}

function createSystemMessage(content: string): SupportPageChatMessage {
  return createMessage("system", content)
}

function createMessage(
  role: SupportPageChatMessage["role"],
  content: string
): SupportPageChatMessage {
  return {
    id: `chat-msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
  }
}

export { SupportChatSurface }
