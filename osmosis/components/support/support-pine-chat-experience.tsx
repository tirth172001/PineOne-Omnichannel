"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import {
  ArrowUp,
  Battery,
  Bot,
  ChevronRight,
  Check,
  Download,
  History,
  LoaderCircle,
  Mic,
  PanelLeft,
  Paperclip,
  Plus,
  Printer,
  ThumbsDown,
  ThumbsUp,
  Wifi,
  X,
} from "@/lib/reicon"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import type { MerchantProfile } from "@/components/auth/auth-flow-provider"
import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { Loader } from "@/components/prompt-kit/loader"
import { Button } from "@/components/ui/button"
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MobileDrawer } from "@/components/ui/mobile-drawer"
import {
  Message,
  MessageContent,
  MessageTimestamp,
} from "@/components/ui/message"
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
  usePromptNeedsMultiline,
} from "@/components/ui/prompt-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { createMockDevices } from "@/lib/support/types"
import type {
  SupportArticle,
  SupportCatalog,
  SupportDevice,
  SupportConversationFeedback,
  SupportConversationFeedbackReason,
  SupportConversationLifecycle,
  SupportProduct,
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTopic,
} from "@/lib/support/types"
import {
  normalizeSupportSearchText,
  searchSupportFaqs,
  searchSupportTopics,
} from "@/lib/support/search"
import { cn } from "@/lib/utils"

type SupportChatMessage = {
  id: string
  role: "assistant" | "user"
  content: string
  createdAt?: string
  isLoadingPlaceholder?: boolean
  thinkingAgent?: string
  deviceSelection?: SupportDeviceSelection | null
  deviceHealthCheck?: SupportDeviceHealthCheck | null
  ticketReview?: SupportTicketReview | null
}

type SupportDeviceHealthCheck = {
  status: "running" | "completed"
  device: SupportDevice | null
  items: SupportDeviceHealthCheckItem[]
}

type SupportDeviceHealthCheckItem = {
  id: "battery" | "printer" | "software" | "connectivity"
  label: string
  status: "loading" | "success" | "error"
}

type SupportDeviceSelection = {
  devices: SupportDevice[]
}

type SupportTicketReview = {
  status: "review" | "submitting" | "submitted"
  device: SupportDevice | null
  details?: SupportTicketEditableDetails
  ticketReference?: string | null
  errorMessage?: string | null
}

type SupportTicketEditableDetails = {
  category: string
  productLabel: string
  topicLabel: string
  posId: string
  issueDescription: string
  healthReportLabel: string
  storeName: string
  storeContact: string
  storeAddress: string
  priority: SupportTicketPriority
  notes: string
}

type TicketDetailsEditorState = {
  conversationId: string
  messageId: string
  draft: SupportTicketEditableDetails
  ticketReference?: string | null
}

type SupportChatConversation = {
  id: string
  title: string
  preview: string
  lastUpdated: string
  suggestions: string[]
  messages: SupportChatMessage[]
  lifecycle: SupportConversationLifecycle
  lastActivityAt: string
  terminalOutcome: "resolved" | "ticket_created" | null
  terminalSummary: string | null
  conversationFeedback: SupportConversationFeedback | null
}

type SupportTopicGroup = {
  id: string
  label: string
  subtopics: SupportSubtopicOption[]
}

type SupportSubtopicOption = {
  id: string
  label: string
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle | null
}

type InferredSupportSelection = {
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle | null
  deviceId: string | null
  hardwareEligible: boolean
}

type SupportAssistantOutcome = {
  response: string
  agentName: string
  followUpSuggestions: string[]
}

const NEW_SUPPORT_CHAT_ID = "new-support-chat"
const SUPPORT_HISTORY_STORAGE_KEY = "pine-support-chat-history-v1"
const SUPPORT_AGENT_AVATAR_SRC = "/support/avatars/model-avatar.svg?v=2026-05-12"
const DEFAULT_NEW_SUPPORT_PREVIEW =
  "Choose a topic group, pick a subtopic, then continue with Pine Support."
const DEVICE_HEALTH_CHECK_PROMPT = "Run device health check"
const RAISE_PRINTER_TICKET_PROMPT = "Raise a ticket for printer issue"
const RAISE_TICKET_USER_PROMPT = "Raise a ticket with the above issue"
const DEVICE_HEALTH_CHECK_ISSUE_MESSAGE =
  "We detected an issue with your printer when we did the device check. If you want, I can raise a ticket for you and someone will get that checked."
const NEGATIVE_FEEDBACK_OPTIONS: Array<{
  label: string
  value: SupportConversationFeedbackReason
}> = [
  { label: "The support response didn't address my concerns.", value: "did_not_address_concerns" },
  { label: "The support response lacked essential information.", value: "lacked_essential_information" },
  { label: "The support response felt generic and failed to address my problem.", value: "felt_generic" },
  { label: "Response was misleading.", value: "misleading" },
  { label: "The response was unclear and didn't resolve my issue.", value: "unclear_or_unresolved" },
]

function SupportPineChatExperience({
  catalog,
  newChatToken = null,
}: {
  catalog: SupportCatalog
  newChatToken?: string | null
}) {
  const [prompt, setPrompt] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [desktopRailCollapsed, setDesktopRailCollapsed] = React.useState(true)
  const [activeConversationId, setActiveConversationId] = React.useState(NEW_SUPPORT_CHAT_ID)
  const [conversations, setConversations] = React.useState<SupportChatConversation[]>(() =>
    createInitialSupportConversations(Boolean(newChatToken))
  )
  const [selectedGroupId, setSelectedGroupId] = React.useState<string | null>(null)
  const [showFollowUpOptions, setShowFollowUpOptions] = React.useState(false)
  const nextMessageIdRef = React.useRef(100)
  const promptTextareaRef = React.useRef<HTMLTextAreaElement>(null)
  const responseDelayRef = React.useRef<number | null>(null)
  const consumedNewChatTokenRef = React.useRef<string | null>(newChatToken)
  const { selectedProfile } = useAuthFlow()
  const [ticketDetailsEditor, setTicketDetailsEditor] =
    React.useState<TicketDetailsEditorState | null>(null)
  const [feedbackDraft, setFeedbackDraft] = React.useState<{
    conversationId: string
    reasons: SupportConversationFeedbackReason[]
    note: string
    error: string | null
    submitting: boolean
  } | null>(null)
  const { activePanel, closePanel, togglePanel } = useMobileNavigation()
  const isMobileHistoryOpen = activePanel === "pine-history"

  const topicGroups = React.useMemo(() => buildSupportTopicGroups(catalog.products), [catalog.products])
  const healthCheckDevices = React.useMemo(
    () => buildHealthCheckDevices(catalog.products, selectedProfile?.merchantId, selectedProfile?.deviceCount),
    [catalog.products, selectedProfile?.deviceCount, selectedProfile?.merchantId]
  )
  const activeConversation = getSupportConversationById(conversations, activeConversationId)
  const activeGroup = topicGroups.find((group) => group.id === selectedGroupId) ?? null
  const isUntouchedNewChat =
    activeConversation.id === NEW_SUPPORT_CHAT_ID && activeConversation.messages.length === 0
  const hasPrompt = prompt.trim().length > 0
  const isPromptExpanded = usePromptNeedsMultiline(prompt, promptTextareaRef)
  const latestCompletedAssistantMessageId =
    [...activeConversation.messages]
      .reverse()
      .find(
        (message) =>
          message.role === "assistant" &&
          !message.isLoadingPlaceholder &&
          message.content.trim().length > 0
      )?.id ?? null
  const isConversationReadOnly = activeConversation.lifecycle !== "in_progress"
  React.useEffect(() => {
    return () => {
      if (responseDelayRef.current) {
        window.clearTimeout(responseDelayRef.current)
      }
    }
  }, [])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const archivedConversations = conversations.filter(
      (conversation) =>
        conversation.id !== NEW_SUPPORT_CHAT_ID || conversation.messages.length > 0
    )

    window.localStorage.setItem(
      SUPPORT_HISTORY_STORAGE_KEY,
      JSON.stringify({ conversations: archivedConversations })
    )
  }, [conversations])

  React.useEffect(() => {
    if (!newChatToken || consumedNewChatTokenRef.current === newChatToken) {
      return
    }

    consumedNewChatTokenRef.current = newChatToken
    clearPendingResponse()
    setConversations((current) => createFreshSupportDraftConversations(current))
    setActiveConversationId(NEW_SUPPORT_CHAT_ID)
    setSelectedGroupId(null)
    setPrompt("")
    setShowFollowUpOptions(false)
    closePanel()
  }, [closePanel, newChatToken])

  function clearPendingResponse() {
    if (responseDelayRef.current) {
      window.clearTimeout(responseDelayRef.current)
      responseDelayRef.current = null
    }
    setIsLoading(false)
    setConversations((current) =>
      updateSupportConversation(current, activeConversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.filter((message) => !message.isLoadingPlaceholder),
      }))
    )
  }

  function archiveCurrentDraftIfNeeded() {
    setConversations((current) => {
      const draft = current.find((conversation) => conversation.id === NEW_SUPPORT_CHAT_ID)

      if (!draft || draft.messages.length === 0) {
        return ensureFreshSupportDraft(current)
      }

      const archivedDraft = {
        ...draft,
        id: `support-chat-${Date.now().toString(36)}`,
        title: draft.title === "New support chat" ? "Previous support chat" : draft.title,
        preview:
          draft.preview === DEFAULT_NEW_SUPPORT_PREVIEW
            ? "Previous Pine Support conversation"
            : draft.preview,
      }
      const remaining = current.filter((conversation) => conversation.id !== NEW_SUPPORT_CHAT_ID)

      return [createNewSupportConversation(), archivedDraft, ...remaining]
    })
  }

  function handleNewChat() {
    if (responseDelayRef.current) {
      window.clearTimeout(responseDelayRef.current)
      responseDelayRef.current = null
    }

    setIsLoading(false)
    setConversations((current) => createFreshSupportDraftConversations(current))
    setActiveConversationId(NEW_SUPPORT_CHAT_ID)
    setSelectedGroupId(null)
    setPrompt("")
    setShowFollowUpOptions(false)
    closePanel()
  }

  function handleSelectConversation(conversationId: string) {
    clearPendingResponse()
    if (conversationId !== NEW_SUPPORT_CHAT_ID) {
      archiveCurrentDraftIfNeeded()
    }
    setActiveConversationId(conversationId)
    setSelectedGroupId(null)
    setPrompt("")
    setShowFollowUpOptions(false)
    closePanel()
  }

  function markConversationResolved() {
    const nextConversation = {
      ...activeConversation,
      lifecycle: "resolved" as const,
      terminalOutcome: "resolved" as const,
      terminalSummary: "Your support issue was marked as resolved.",
      lastActivityAt: new Date().toISOString(),
      lastUpdated: "Just now",
    }
    setConversations((current) =>
      updateSupportConversation(current, activeConversationId, (conversation) => ({
        ...conversation,
        ...nextConversation,
      }))
    )
    void persistConversationSnapshot(nextConversation)
  }

  async function persistConversationSnapshot(conversation: SupportChatConversation) {
    try {
      await fetch("/api/support/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSupportChatRecordPayload(conversation, conversation.conversationFeedback)),
      })
    } catch {
      // The local history remains the source of truth if the demo API is unavailable.
    }
  }

  function openNegativeFeedback() {
    setFeedbackDraft({
      conversationId: activeConversationId,
      reasons: [],
      note: "",
      error: null,
      submitting: false,
    })
  }

  function toggleFeedbackReason(reason: SupportConversationFeedbackReason) {
    setFeedbackDraft((current) =>
      current
        ? {
            ...current,
            reasons: current.reasons.includes(reason)
              ? current.reasons.filter((value) => value !== reason)
              : [...current.reasons, reason],
            error: null,
          }
        : current
    )
  }

  async function submitConversationFeedback(
    rating: "helpful" | "not_helpful",
    reasons: SupportConversationFeedbackReason[] = [],
    note = ""
  ) {
    const conversation = getSupportConversationById(conversations, activeConversationId)
    const feedback: SupportConversationFeedback = {
      rating,
      reasons,
      note: note.trim(),
      submittedAt: new Date().toISOString(),
    }

    setFeedbackDraft((current) => current ? { ...current, submitting: true, error: null } : current)

    try {
      const response = await fetch("/api/support/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSupportChatRecordPayload(conversation, feedback)),
      })

      if (!response.ok) {
        throw new Error("Unable to save feedback")
      }

      setConversations((current) =>
        updateSupportConversation(current, activeConversationId, (currentConversation) => ({
          ...currentConversation,
          conversationFeedback: feedback,
          lastActivityAt: feedback.submittedAt,
          lastUpdated: "Just now",
        }))
      )
      setFeedbackDraft(null)
    } catch {
      setFeedbackDraft((current) =>
        current ? { ...current, submitting: false, error: "Feedback could not be submitted. Please try again." } : current
      )
    }
  }

  function handleSelectSubtopic(option: SupportSubtopicOption) {
    const selection = buildSelectionFromSubtopic(option)
    submitSupportPrompt(option.label, selection, activeGroup ? [activeGroup.label] : [])
  }

  function handleSelectSuggestion(suggestion: string) {
    if (isConversationReadOnly) {
      return
    }
    const normalizedSuggestion = normalizeSupportSearchText(suggestion)

    if (normalizedSuggestion === normalizeSupportSearchText(DEVICE_HEALTH_CHECK_PROMPT)) {
      startDeviceHealthCheck()
      return
    }

    if (normalizedSuggestion === normalizeSupportSearchText(RAISE_PRINTER_TICKET_PROMPT)) {
      startTicketReview()
      return
    }

    submitPrompt(suggestion)
  }

  function submitPrompt(rawPrompt: string) {
    if (isConversationReadOnly) {
      return
    }
    const trimmedPrompt = rawPrompt.trim()
    if (!trimmedPrompt || isLoading) {
      return
    }

    const selection = inferSupportSelection(catalog.products, trimmedPrompt)
    submitSupportPrompt(trimmedPrompt, selection)
  }

  function submitSupportPrompt(
    rawPrompt: string,
    selection: InferredSupportSelection | null,
    precedingUserPrompts: string[] = []
  ) {
    if (!rawPrompt.trim() || isLoading) {
      return
    }

    const nextPrompt = rawPrompt.trim()
    const targetConversationId = activeConversationId
    const submittedAt = new Date().toISOString()
    const userMessages = [...precedingUserPrompts, nextPrompt]
      .map((content) => content.trim())
      .filter(Boolean)
      .map((content) => ({
        id: `support-user-${nextMessageIdRef.current++}`,
        role: "user" as const,
        content,
        createdAt: submittedAt,
      }))
    const assistantMessageId = `support-assistant-${nextMessageIdRef.current++}`
    const outcome = selection
      ? buildSupportAssistantOutcome(selection)
      : buildUnclassifiedSupportOutcome(topicGroups)

    clearPendingResponse()
    setPrompt("")
    setSelectedGroupId(null)
    setIsLoading(true)

    setConversations((current) =>
      updateSupportConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        title:
          conversation.id === NEW_SUPPORT_CHAT_ID &&
          conversation.title === "New support chat"
            ? formatPromptAsTitle(nextPrompt)
            : conversation.title,
        preview: selection
          ? `${selection.topic.label} • ${selection.product.label}`
          : "Needs topic classification",
        lastUpdated: "Thinking...",
        messages: [
          ...conversation.messages,
          ...userMessages,
          {
            id: assistantMessageId,
            role: "assistant",
            content: "",
            isLoadingPlaceholder: true,
            thinkingAgent: outcome.agentName,
          },
        ],
      }))
    )

    responseDelayRef.current = window.setTimeout(() => {
      responseDelayRef.current = null
      setConversations((current) =>
        updateSupportConversation(current, targetConversationId, (conversation) => ({
          ...conversation,
          lastUpdated: "Just now",
          suggestions: outcome.followUpSuggestions,
          messages: conversation.messages.map((message) =>
            message.id === assistantMessageId
              ? {
                  ...message,
                  content: outcome.response,
                  isLoadingPlaceholder: false,
                }
              : message
          ),
        }))
      )
      setIsLoading(false)
    }, 720)
  }

  function startDeviceHealthCheck() {
    if (isLoading || isConversationReadOnly) {
      return
    }

    const targetConversationId = activeConversationId
    const userMessageId = `support-user-${nextMessageIdRef.current++}`
    const assistantMessageId = `support-assistant-${nextMessageIdRef.current++}`
    const submittedAt = new Date().toISOString()

    clearPendingResponse()
    setPrompt("")
    setSelectedGroupId(null)
    setIsLoading(false)

    setConversations((current) =>
      updateSupportConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        preview: "Select device for health check",
        lastUpdated: "Just now",
        suggestions: [],
        messages: [
          ...conversation.messages,
          {
            id: userMessageId,
            role: "user",
            content: DEVICE_HEALTH_CHECK_PROMPT,
            createdAt: submittedAt,
          },
          {
            id: assistantMessageId,
            role: "assistant",
            content: "Select the device you want me to check.",
            deviceSelection: {
              devices: healthCheckDevices,
            },
          },
        ],
      }))
    )
  }

  function startDeviceHealthCheckForDevice(device: SupportDevice) {
    if (isLoading) {
      return
    }

    const targetConversationId = activeConversationId
    const userMessageId = `support-user-${nextMessageIdRef.current++}`
    const assistantMessageId = `support-assistant-${nextMessageIdRef.current++}`
    const submittedAt = new Date().toISOString()

    clearPendingResponse()
    setPrompt("")
    setSelectedGroupId(null)
    setIsLoading(true)

    setConversations((current) =>
      updateSupportConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        preview: `Checking ${device.label}`,
        lastUpdated: "Checking...",
        suggestions: [],
        messages: [
          ...conversation.messages,
          {
            id: userMessageId,
            role: "user",
            content: device.label,
            createdAt: submittedAt,
          },
          {
            id: assistantMessageId,
            role: "assistant",
            content: "",
            thinkingAgent: "Device & Hardware agent",
            deviceHealthCheck: {
              status: "running",
              device,
              items: createDeviceHealthCheckItems("loading"),
            },
          },
        ],
      }))
    )

    responseDelayRef.current = window.setTimeout(() => {
      responseDelayRef.current = null
      setConversations((current) =>
        updateSupportConversation(current, targetConversationId, (conversation) => ({
          ...conversation,
          preview: "Printer issue detected",
          lastUpdated: "Just now",
          suggestions: [RAISE_PRINTER_TICKET_PROMPT, "Try another device check"],
          messages: conversation.messages.map((message) =>
            message.id === assistantMessageId
              ? {
                  ...message,
                  content: DEVICE_HEALTH_CHECK_ISSUE_MESSAGE,
                  deviceHealthCheck: {
                    status: "completed",
                    device,
                    items: createCompletedDeviceHealthCheckItems(),
                  },
                }
              : message
          ),
        }))
      )
      setIsLoading(false)
    }, 1200)
  }

  function startTicketReview() {
    if (isLoading || isConversationReadOnly) {
      return
    }

    const targetConversationId = activeConversationId
    const userMessageId = `support-user-${nextMessageIdRef.current++}`
    const assistantMessageId = `support-assistant-${nextMessageIdRef.current++}`
    const submittedAt = new Date().toISOString()
    const healthCheckDevice =
      findLatestHealthCheckDevice(activeConversation) ?? healthCheckDevices[0] ?? null
    const ticketDetails = buildDefaultTicketEditableDetails(healthCheckDevice, selectedProfile)

    clearPendingResponse()
    setPrompt("")
    setSelectedGroupId(null)
    setIsLoading(false)

    setConversations((current) =>
      updateSupportConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        preview: "Review ticket details",
        lastUpdated: "Just now",
        suggestions: [],
        messages: [
          ...conversation.messages,
          {
            id: userMessageId,
            role: "user",
            content: RAISE_TICKET_USER_PROMPT,
            createdAt: submittedAt,
          },
          {
            id: assistantMessageId,
            role: "assistant",
            content: "Please check your details for the ticket.",
            ticketReview: {
              status: "review",
              device: healthCheckDevice,
              details: ticketDetails,
            },
          },
        ],
      }))
    )
  }

  function openTicketDetailsEditor(messageId: string, review: SupportTicketReview) {
    if (review.status === "submitting") {
      return
    }

    setTicketDetailsEditor({
      conversationId: activeConversationId,
      messageId,
      draft: buildTicketEditableDetails(review, selectedProfile),
      ticketReference: review.ticketReference ?? null,
    })
  }

  function saveTicketDetailsEditor(draft: SupportTicketEditableDetails) {
    if (!ticketDetailsEditor) {
      return
    }

    const nextDetails = normalizeTicketEditableDetails(draft)
    const { conversationId, messageId, ticketReference } = ticketDetailsEditor

    setConversations((current) =>
      updateSupportConversation(current, conversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === messageId && message.ticketReview
            ? {
                ...message,
                ticketReview: {
                  ...message.ticketReview,
                  details: nextDetails,
                },
              }
            : message
        ),
      }))
    )
    setTicketDetailsEditor(null)

    if (ticketReference) {
      void syncRaisedTicketDetails(ticketReference, nextDetails)
    }
  }

  async function syncRaisedTicketDetails(
    ticketReference: string,
    ticketDetails: SupportTicketEditableDetails
  ) {
    const deviceId = ticketDetails.posId || null

    try {
      await fetch("/api/support/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: ticketReference,
          merchantName: ticketDetails.storeName || selectedProfile?.businessName || "Apollo Stores",
          productId: "touch",
          productLabel: ticketDetails.productLabel || "Touch",
          topicId: "terminal-and-hardware-issues",
          topicLabel: ticketDetails.topicLabel || ticketDetails.category || "Device & Hardware",
          articleId: null,
          issueTitle: ticketDetails.issueDescription,
          deviceId,
          diagnosticRunId: buildHealthReportIdFromLabel(ticketDetails.healthReportLabel),
          stepsTried: ["Ran device health check", "Printer check failed"],
          priority: ticketDetails.priority,
          notes: ticketDetails.notes,
          attachments: [],
          entityType: "device",
          entityId: deviceId,
          entityState: "printer_issue_detected",
        }),
      })
    } catch {
      return
    }
  }

  async function submitTicketReview(messageId: string, review: SupportTicketReview) {
    if (review.status !== "review") {
      return
    }

    const targetConversationId = activeConversationId
    const ticketDetails = buildTicketEditableDetails(review, selectedProfile)

    setConversations((current) =>
      updateSupportConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === messageId && message.ticketReview
            ? {
                ...message,
                ticketReview: {
                  ...message.ticketReview,
                  status: "submitting",
                  errorMessage: null,
                },
              }
            : message
        ),
      }))
    )

    try {
      const diagnosticRunId = buildHealthReportIdFromLabel(ticketDetails.healthReportLabel)
      const deviceId = ticketDetails.posId || review.device?.id || null
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedProfile?.id ?? "apollo-stores",
          merchantName: ticketDetails.storeName || selectedProfile?.businessName || "Apollo Stores",
          productId: "touch",
          productLabel: ticketDetails.productLabel || "Touch",
          topicId: "terminal-and-hardware-issues",
          topicLabel: ticketDetails.topicLabel || ticketDetails.category || "Device & Hardware",
          articleId: null,
          issueTitle: ticketDetails.issueDescription,
          deviceId,
          diagnosticRunId,
          stepsTried: ["Ran device health check", "Printer check failed"],
          priority: ticketDetails.priority,
          notes: ticketDetails.notes,
          attachments: [],
          entityType: "device",
          entityId: deviceId,
          entityState: "printer_issue_detected",
        }),
      })

      if (!response.ok) {
        throw new Error("Unable to raise ticket")
      }

      const ticket = (await response.json()) as SupportTicketRecord

      setConversations((current) =>
        updateSupportConversation(current, targetConversationId, (conversation) => ({
          ...conversation,
          preview: `Ticket ${ticket.reference} raised`,
          lastUpdated: "Just now",
          lifecycle: "ticket_created",
          terminalOutcome: "ticket_created",
          terminalSummary: `Ticket ${ticket.reference} was created and is now with the support team.`,
          messages: conversation.messages.map((message) =>
            message.id === messageId && message.ticketReview
              ? {
                  ...message,
                  ticketReview: {
                    ...message.ticketReview,
                    status: "submitted",
                    details: ticketDetails,
                    ticketReference: ticket.reference,
                    errorMessage: null,
                  },
                }
              : message
          ),
        }))
      )
      void persistConversationSnapshot({
        ...activeConversation,
        lifecycle: "ticket_created",
        terminalOutcome: "ticket_created",
        terminalSummary: `Ticket ${ticket.reference} was created and is now with the support team.`,
        lastActivityAt: new Date().toISOString(),
        lastUpdated: "Just now",
      })
    } catch {
      setConversations((current) =>
        updateSupportConversation(current, targetConversationId, (conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === messageId && message.ticketReview
              ? {
                  ...message,
                  ticketReview: {
                    ...message.ticketReview,
                    status: "review",
                    errorMessage: "I could not raise the ticket. Please try again.",
                  },
                }
              : message
          ),
        }))
      )
    }
  }

  function handleSubmit() {
    submitPrompt(prompt)
  }

  return (
    <div className="w-full">
      <div className="relative h-[100dvh] overflow-hidden bg-white">
        <MobileDrawer
          open={isMobileHistoryOpen}
          onClose={closePanel}
          title="Chat history"
          side="bottom"
        >
          <SupportThreadRail
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelect={handleSelectConversation}
          />
        </MobileDrawer>
        <TicketDetailsCurtain
          open={Boolean(ticketDetailsEditor)}
          draft={ticketDetailsEditor?.draft ?? null}
          onClose={() => setTicketDetailsEditor(null)}
          onSave={saveTicketDetailsEditor}
        />
        <Dialog.Root
          open={Boolean(feedbackDraft)}
          onOpenChange={(open) => {
            if (!open && !feedbackDraft?.submitting) {
              setFeedbackDraft(null)
            }
          }}
        >
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[2px]" />
            <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[min(760px,calc(100vh-32px))] w-full max-w-2xl overflow-y-auto rounded-t-[26px] border border-border/70 bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[26px] sm:p-7">
              <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-[#b5bcb2] sm:hidden" />
              <Dialog.Title className="text-[22px] font-medium tracking-[-0.02em] text-[#465248]">
                What did you not like?
              </Dialog.Title>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Select all that apply so we can improve support responses.
              </p>
              <div className="mt-5 space-y-3">
                {NEGATIVE_FEEDBACK_OPTIONS.map((option) => {
                  const checked = feedbackDraft?.reasons.includes(option.value) ?? false
                  return (
                    <label key={option.value} className="flex cursor-pointer items-start gap-3 rounded-xl px-1 py-1.5 text-[15px] leading-6 text-foreground">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFeedbackReason(option.value)}
                        disabled={feedbackDraft?.submitting}
                        className="mt-1 size-5 accent-[#4d6d2c]"
                      />
                      <span>{option.label}</span>
                    </label>
                  )
                })}
              </div>
              <Textarea
                value={feedbackDraft?.note ?? ""}
                onChange={(event) => setFeedbackDraft((current) => current ? { ...current, note: event.target.value, error: null } : current)}
                placeholder="Tell us more (optional)"
                maxLength={500}
                disabled={feedbackDraft?.submitting}
                className="mt-5 min-h-24 resize-none rounded-xl border-[#dfe4dc] bg-[#fbfcfa] text-sm"
              />
              {feedbackDraft?.error ? <p className="mt-3 text-sm font-medium text-[#b42318]">{feedbackDraft.error}</p> : null}
              <Button
                type="button"
                className="mt-5 h-12 w-full rounded-xl bg-[#4d6d2c] text-base hover:bg-[#405b25]"
                disabled={Boolean(feedbackDraft?.submitting) || (feedbackDraft?.reasons.length ?? 0) === 0}
                onClick={() => feedbackDraft && void submitConversationFeedback("not_helpful", feedbackDraft.reasons, feedbackDraft.note)}
              >
                {feedbackDraft?.submitting ? "Submitting…" : "Submit feedback"}
              </Button>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>

        <div
          className={cn(
            "grid h-full min-h-0 grid-cols-1",
            !desktopRailCollapsed && "lg:grid-cols-[248px_minmax(0,1fr)]"
          )}
        >
          {!desktopRailCollapsed ? (
            <aside className="hidden min-h-0 border-r border-border/70 bg-white lg:flex">
              <SupportThreadRail
                conversations={conversations}
                activeConversationId={activeConversationId}
                onSelect={handleSelectConversation}
                className="w-full"
              />
            </aside>
          ) : null}

          <div className="flex min-h-0 min-w-0 flex-col">
            <header className="border-b border-border/70 px-5 py-4">
              {/* Phones: the menu sits in its own row above the title. */}
              <MobileAppNavTrigger className="mb-3" />
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    className="hidden rounded-full lg:inline-flex"
                    onClick={() => setDesktopRailCollapsed((current) => !current)}
                    aria-label={
                      desktopRailCollapsed
                        ? "Expand chat history"
                        : "Collapse chat history"
                    }
                  >
                    <PanelLeft className="size-4" />
                  </Button>
                  <div className="min-w-0">
                    <PageBreadcrumbs
                      items={[
                        { label: "Support", href: "/support" },
                        { label: "Chat" },
                      ]}
                      className="mb-0.5 text-xs"
                    />
                    <h1 className="truncate text-[1.1rem] font-semibold tracking-tight text-foreground">
                      {activeConversation.title}
                    </h1>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="rounded-full lg:hidden"
                    onClick={() => togglePanel("pine-history")}
                    aria-label={
                      isMobileHistoryOpen
                        ? "Close chat history"
                        : "Open chat history"
                    }
                  >
                    <History className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="lg:hidden"
                    onClick={handleNewChat}
                    aria-label="Start new support chat"
                  >
                    <Plus className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    className="hidden lg:inline-flex"
                    onClick={handleNewChat}
                  >
                    <Plus className="size-4" />
                    New chat
                  </Button>
                </div>
              </div>
            </header>

            <div className="relative min-h-0 flex-1 overflow-hidden">
              <ChatContainerRoot className="h-full min-h-0 bg-white">
                <ChatContainerContent
                  className="mx-auto min-h-full w-full max-w-[860px] space-y-0 px-5 py-8"
                >
                  {isUntouchedNewChat ? (
                    <>
                      <Message className="group mx-auto w-full items-start py-3">
                        <div className="flex w-full flex-col items-start gap-2">
                          <SupportAgentAvatar />
                          <div className="min-w-0 w-full">
                            <MessageContent className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground">
                              Hi, tell us how can we help you today. For starters, select a topic of your issue.
                            </MessageContent>

                            {!activeGroup ? (
                              <div className="mt-5">
                                <SupportStarterGrid
                                  title="Select what describe your issue the best"
                                  options={topicGroups.map((group) => ({
                                    id: group.id,
                                    label: group.label,
                                    onSelect: () => setSelectedGroupId(group.id),
                                  }))}
                                  disabled={isLoading}
                                />
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </Message>

                      {activeGroup ? (
                        <>
                          <Message className="group mx-auto w-full justify-end py-3">
                            <div className="max-w-[82%] sm:max-w-[70%]">
                              <MessageContent className="rounded-[18px] rounded-tr-[2px] border border-border/60 bg-secondary/65 px-5 py-3 text-[14px] leading-6 text-foreground">
                                {activeGroup.label}
                              </MessageContent>
                            </div>
                          </Message>

                          <Message className="group mx-auto w-full items-start py-3">
                            <div className="flex w-full flex-col items-start gap-2">
                              <SupportAgentAvatar />
                              <div className="min-w-0 w-full">
                                <SupportStarterGrid
                                  title="Choose a subtopic"
                                  options={activeGroup.subtopics.map((option) => ({
                                    id: option.id,
                                    label: option.label,
                                    onSelect: () => handleSelectSubtopic(option),
                                  }))}
                                  disabled={isLoading}
                                />
                              </div>
                            </div>
                          </Message>
                        </>
                      ) : null}
                    </>
                  ) : null}

                  {activeConversation.messages.map((message) => {
                    const isAssistant = message.role === "assistant"

                    return (
                      <Message
                        key={message.id}
                        className={cn(
                          "group mx-auto w-full py-3",
                          isAssistant ? "items-start" : "justify-end"
                        )}
                      >
                        {isAssistant ? (
                          <div className="flex w-full flex-col items-start gap-2">
                            <SupportAgentAvatar />
                            <div className="min-w-0 w-full">
                              {message.isLoadingPlaceholder ? (
                                <div className="flex items-center gap-2 py-1 text-sm font-medium text-muted-foreground">
                                  <Loader
                                    variant="wave"
                                    aria-label={`${message.thinkingAgent ?? "Pine Support"} is thinking`}
                                  />
                                  <span>
                                    {message.thinkingAgent ?? "Pine Support"} is thinking
                                  </span>
                                </div>
                              ) : message.deviceSelection ? (
                                <div className="flex w-full max-w-full flex-col gap-4">
                                  {message.content ? (
                                    <MessageContent className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground">
                                      {message.content}
                                    </MessageContent>
                                  ) : null}
                                  <DeviceSelectionPane
                                    devices={message.deviceSelection.devices}
                                    disabled={isLoading}
                                    onSelectDevice={startDeviceHealthCheckForDevice}
                                  />
                                </div>
                              ) : message.deviceHealthCheck ? (
                                <div className="flex w-full max-w-full flex-col gap-4">
                                  <DeviceHealthCheckReport healthCheck={message.deviceHealthCheck} />
                                  {message.content ? (
                                    <MessageContent className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground">
                                      {message.content}
                                    </MessageContent>
                                  ) : null}
                                </div>
                              ) : message.ticketReview ? (
                                <div className="flex w-full max-w-full flex-col gap-4">
                                  {message.content ? (
                                    <MessageContent className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground">
                                      {message.content}
                                    </MessageContent>
                                  ) : null}
                                  <TicketReviewCard
                                    review={message.ticketReview}
                                    selectedProfile={selectedProfile}
                                    onEditDetails={() =>
                                      message.ticketReview
                                        ? openTicketDetailsEditor(message.id, message.ticketReview)
                                        : undefined
                                    }
                                    onRaiseTicket={() =>
                                      message.ticketReview
                                        ? submitTicketReview(message.id, message.ticketReview)
                                        : undefined
                                    }
                                  />
                                </div>
                              ) : (
                                <MessageContent
                                  className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground [&_li]:text-[14px] [&_li]:leading-6 [&_p]:text-[14px] [&_p]:leading-6"
                                  markdown
                                >
                                  {message.content}
                                </MessageContent>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="max-w-[82%] sm:max-w-[70%]">
                            <MessageContent className="rounded-[18px] rounded-tr-[2px] border border-border/60 bg-secondary/65 px-5 py-3 text-[14px] leading-6 text-foreground">
                              {message.content}
                            </MessageContent>
                            {message.createdAt ? (
                              <MessageTimestamp className="mt-2 text-right">
                                {formatChatMessageTimestamp(message.createdAt)}
                              </MessageTimestamp>
                            ) : null}
                          </div>
                        )}
                      </Message>
                    )
                  })}

                  {activeConversation.lifecycle !== "in_progress" ? (
                    <ConversationTerminalPanel
                      conversation={activeConversation}
                      onRateHelpful={() => void submitConversationFeedback("helpful")}
                      onRateNotHelpful={openNegativeFeedback}
                      onStartNewChat={handleNewChat}
                      onOpenHistory={() => togglePanel("pine-history")}
                    />
                  ) : latestCompletedAssistantMessageId && !isLoading ? (
                    <div className="mt-3 w-fit max-w-xl rounded-[16px] border border-[#e4eadc] bg-[#f8fbf4] p-4">
                      <p className="text-sm font-semibold text-[#35521e]">Did this resolve your issue?</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button type="button" size="sm" onClick={markConversationResolved}>
                          Yes, this solved it
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setShowFollowUpOptions(true)}>
                          I still need help
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {activeConversation.lifecycle === "in_progress" &&
                  showFollowUpOptions &&
                  !isUntouchedNewChat &&
                  latestCompletedAssistantMessageId &&
                  !isLoading ? (
                    <div className="pt-6">
                      <SuggestionRow
                        suggestions={activeConversation.suggestions}
                        disabled={isLoading}
                        onSelect={handleSelectSuggestion}
                      />
                    </div>
                  ) : null}
                </ChatContainerContent>
              </ChatContainerRoot>
            </div>

            {activeConversation.lifecycle === "in_progress" ? (
              <div className="z-10 shrink-0 bg-white px-3 py-3 md:px-5 md:py-4">
              <div className="mx-auto max-w-3xl space-y-2">
                <PromptInput
                  isLoading={isLoading}
                  value={prompt}
                  onValueChange={setPrompt}
                  onSubmit={handleSubmit}
                  className={cn(
                    "relative z-10 w-full rounded-[28px] border border-border/70 bg-background p-0 shadow-none transition-[padding] duration-150",
                    isPromptExpanded ? "pt-1" : "pt-0"
                  )}
                  disabled={isLoading || isConversationReadOnly}
                >
                  <div className={cn("flex", isPromptExpanded ? "flex-col" : "items-center")}>
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 items-center",
                        isPromptExpanded ? "w-full px-2 pt-2" : "pl-2"
                      )}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        aria-label="Attach file"
                      >
                        <Paperclip className="size-4" />
                      </Button>
                      <PromptInputTextarea
                        ref={promptTextareaRef}
                        placeholder="Describe your support issue"
                        className={cn(
                          "w-full flex-1 text-sm leading-[1.4]",
                          isPromptExpanded
                            ? "min-h-[52px] px-2 pt-2 pb-0"
                            : "h-9 min-h-9 px-2 py-2"
                        )}
                      />
                    </div>

                    <PromptInputActions
                      className={cn(
                        "flex items-center justify-end gap-2",
                        isPromptExpanded
                          ? "mt-4 w-full px-3 pb-3"
                          : "shrink-0 px-2 py-2"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" className="size-9 rounded-full">
                          <Mic className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          disabled={!hasPrompt || isLoading || isConversationReadOnly}
                          onClick={handleSubmit}
                          className="size-9 rounded-full"
                        >
                          {!isLoading ? (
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
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function SupportThreadRail({
  conversations,
  activeConversationId,
  onSelect,
  className,
}: {
  conversations: SupportChatConversation[]
  activeConversationId: string
  onSelect: (conversationId: string) => void
  className?: string
}) {
  const railConversations = conversations.filter(
    (conversation) =>
      conversation.id !== NEW_SUPPORT_CHAT_ID || conversation.messages.length > 0
  )

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        <div className="space-y-1">
          {railConversations.map((conversation) => {
            const isActive = conversation.id === activeConversationId

            return (
              <button
                key={conversation.id}
                type="button"
                className={cn(
                  "w-full rounded-[12px] px-3 py-2.5 text-left text-sm font-medium transition-colors",
                  isActive
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
                onClick={() => onSelect(conversation.id)}
              >
                <span className="block truncate">{conversation.title}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function ConversationTerminalPanel({
  conversation,
  onRateHelpful,
  onRateNotHelpful,
  onStartNewChat,
  onOpenHistory,
}: {
  conversation: SupportChatConversation
  onRateHelpful: () => void
  onRateNotHelpful: () => void
  onStartNewChat: () => void
  onOpenHistory: () => void
}) {
  const feedback = conversation.conversationFeedback
  return (
    <div className="mt-5 w-full max-w-xl rounded-[18px] border border-[#e1e8da] bg-[#f8fbf4] p-4 sm:p-5">
      <div className={cn("flex items-start gap-3", feedback && "flex-col gap-2")}>
        {feedback ? (
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e3f0d5] text-[#4d6d2c]">
            <Check className="size-4" />
          </div>
        ) : null}
        <div>
          <p className="text-base font-semibold text-[#35521e]">
            {feedback
              ? "Feedback submitted"
              : conversation.lifecycle === "expired"
              ? "This chat has expired"
              : conversation.lifecycle === "resolved"
                ? "We have marked your issue resolved"
                : "Ticket created"
            }
          </p>
          {feedback ? (
            <p className="mt-1 text-sm leading-6 text-[#63705d]">
              Thanks for helping us improve support.
            </p>
          ) : conversation.lifecycle !== "resolved" ? (
            <p className="mt-1 text-sm leading-6 text-[#63705d]">
              {conversation.terminalSummary ?? "This support conversation is now in your chat history."}
            </p>
          ) : null}
        </div>
      </div>

      {!feedback && conversation.lifecycle !== "expired" ? (
        <div className="mt-5 border-t border-[#e1e8da] pt-5">
          <p className="text-sm font-semibold text-foreground">Did this resolve your issue?</p>
          <div className="mt-3 flex gap-3">
            <Button type="button" variant="outline" size="icon" className="size-12 rounded-xl bg-white hover:bg-[#f7faf4]" aria-label="This conversation was helpful" onClick={onRateHelpful}>
              <ThumbsUp className="size-5" aria-hidden="true" />
            </Button>
            <Button type="button" variant="outline" size="icon" className="size-12 rounded-xl bg-white hover:bg-[#f7faf4]" aria-label="This conversation was not helpful" onClick={onRateNotHelpful}>
              <ThumbsDown className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button type="button" onClick={onStartNewChat}>Start new chat</Button>
        <Button type="button" variant="outline" onClick={onOpenHistory}>View past chats</Button>
      </div>
    </div>
  )
}

function SupportAgentAvatar() {
  return (
    <img
      src={SUPPORT_AGENT_AVATAR_SRC}
      alt="Pine Support"
      className="size-8 shrink-0"
    />
  )
}

function DeviceSelectionPane({
  devices,
  disabled,
  onSelectDevice,
}: {
  devices: SupportDevice[]
  disabled?: boolean
  onSelectDevice: (device: SupportDevice) => void
}) {
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const visibleDevices = devices.slice(0, 5)
  const hasMoreDevices = devices.length > visibleDevices.length

  if (devices.length === 0) {
    return (
      <div className="w-fit max-w-full rounded-[16px] border border-border/70 bg-background px-4 py-3 text-[14px] leading-6 text-muted-foreground">
        No devices found for this merchant.
      </div>
    )
  }

  return (
    <>
      <div className="w-fit min-w-[280px] max-w-full overflow-hidden rounded-[16px] border border-border/70 bg-background">
        {visibleDevices.map((device) => (
          <DeviceSelectionRow
            key={device.id}
            device={device}
            disabled={disabled}
            onSelect={() => onSelectDevice(device)}
          />
        ))}

        {hasMoreDevices ? (
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-center px-4 py-2.5 text-[14px] font-medium leading-6 text-[#005A59] transition-colors hover:bg-[#f8fbf4] focus-visible:bg-[#f8fbf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            onClick={() => setIsModalOpen(true)}
            disabled={disabled}
          >
            View more devices
          </button>
        ) : null}
      </div>

      <Dialog.Root open={isModalOpen} onOpenChange={setIsModalOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/24 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 flex max-h-[min(680px,calc(100vh-48px))] w-[min(520px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] border border-border/80 bg-white shadow-2xl duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95">
            <div className="flex items-center justify-between gap-4 border-b border-border/70 px-5 py-4">
              <div className="min-w-0">
                <Dialog.Title className="text-base font-medium leading-6 text-foreground">
                  Select the device with issue
                </Dialog.Title>
              </div>
              <Dialog.Close
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close device selector"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <div>
                {devices.map((device) => (
                  <DeviceSelectionRow
                    key={device.id}
                    device={device}
                    disabled={disabled}
                    variant="plain"
                    onSelect={() => {
                      setIsModalOpen(false)
                      onSelectDevice(device)
                    }}
                  />
                ))}
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

function DeviceSelectionRow({
  device,
  disabled,
  variant = "pane",
  onSelect,
}: {
  device: SupportDevice
  disabled?: boolean
  variant?: "pane" | "plain"
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={cn(
        "group/starter-option relative flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left transition-[background-color,color] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden hover:bg-[#f8fbf4] focus-visible:bg-[#f8fbf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        variant === "plain" && "px-5 py-3.5 after:inset-x-5 after:bg-border/50",
        disabled && "pointer-events-none opacity-50"
      )}
      onClick={onSelect}
      disabled={disabled}
    >
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-medium leading-6 text-foreground">{device.label}</span>
        <span className="block truncate text-xs leading-4 text-muted-foreground">
          {device.id} / {device.storeLabel} / {formatDeviceStatus(device.status)}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/starter-option:opacity-100 group-focus-visible/starter-option:opacity-100" />
    </button>
  )
}

function DeviceHealthCheckReport({ healthCheck }: { healthCheck: SupportDeviceHealthCheck }) {
  return (
    <>
      <p className="text-[14px] font-medium leading-6 text-foreground">Health check report</p>
      <div className="flex max-w-full gap-2 overflow-x-auto">
        {healthCheck.items.map((item) => (
          <DeviceHealthCheckCard key={item.id} item={item} />
        ))}
      </div>
    </>
  )
}

function DeviceHealthCheckCard({ item }: { item: SupportDeviceHealthCheckItem }) {
  return (
    <div className="flex min-w-[172px] shrink-0 items-start justify-between gap-3 rounded-[12px] border border-border/70 bg-background px-3 py-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <DeviceHealthCheckIconGlyph itemId={item.id} />
        <p className="truncate text-[14px] font-medium leading-6 text-foreground">{item.label}</p>
      </div>
      <DeviceHealthCheckStatusIcon status={item.status} />
    </div>
  )
}

function DeviceHealthCheckStatusIcon({ status }: { status: SupportDeviceHealthCheckItem["status"] }) {
  if (status === "loading") {
    return <LoaderCircle className="size-5 shrink-0 animate-spin text-foreground" strokeWidth={2.1} />
  }

  if (status === "error") {
    return (
      <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#b42318] text-white">
        <X className="size-3.5" strokeWidth={2.6} />
      </span>
    )
  }

  return (
    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[#005A59] text-white">
      <Check className="size-3.5" strokeWidth={2.4} />
    </span>
  )
}

function DeviceHealthCheckIconGlyph({ itemId }: { itemId: SupportDeviceHealthCheckItem["id"] }) {
  const iconClassName = "size-5 text-foreground"

  if (itemId === "printer") {
    return <Printer className={iconClassName} strokeWidth={2.1} />
  }

  if (itemId === "software") {
    return <Bot className={iconClassName} strokeWidth={2.1} />
  }

  if (itemId === "connectivity") {
    return <Wifi className={iconClassName} strokeWidth={2.1} />
  }

  return <Battery className={iconClassName} strokeWidth={2.1} />
}

function TicketDetailsCurtain({
  open,
  draft,
  onClose,
  onSave,
}: {
  open: boolean
  draft: SupportTicketEditableDetails | null
  onClose: () => void
  onSave: (draft: SupportTicketEditableDetails) => void
}) {
  const [formDraft, setFormDraft] = React.useState<SupportTicketEditableDetails>(() =>
    draft ?? createEmptyTicketEditableDetails()
  )

  React.useEffect(() => {
    if (draft) {
      setFormDraft(draft)
    }
  }, [draft])

  function updateField<Field extends keyof SupportTicketEditableDetails>(
    field: Field,
    value: SupportTicketEditableDetails[Field]
  ) {
    setFormDraft((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(formDraft)
  }

  const canSave =
    formDraft.issueDescription.trim().length > 0 &&
    formDraft.storeName.trim().length > 0 &&
    formDraft.storeContact.trim().length > 0 &&
    formDraft.storeAddress.trim().length > 0

  return (
    <Dialog.Root
      open={open && Boolean(draft)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/32 backdrop-blur-[2px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Dialog.Popup
          initialFocus={false}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col overflow-hidden rounded-t-[28px] bg-card text-card-foreground shadow-2xl ring-1 ring-border/60 duration-150 data-open:animate-in data-open:slide-in-from-bottom-4 data-open:fade-in-0 data-closed:animate-out data-closed:slide-out-to-bottom-4 data-closed:fade-out-0 lg:inset-y-0 lg:right-0 lg:left-auto lg:bottom-auto lg:h-screen lg:max-h-none lg:w-[min(520px,calc(100vw-1rem))] lg:rounded-none lg:data-open:slide-in-from-right-8 lg:data-closed:slide-out-to-right-8"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border/70 px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-semibold leading-6 text-foreground">
                Edit ticket details
              </Dialog.Title>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                {formDraft.issueDescription || "Support ticket"}
              </p>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="shrink-0 rounded-full"
              onClick={onClose}
              aria-label="Close edit ticket details"
            >
              <X className="size-4" />
            </Button>
          </div>

          <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
              <div className="space-y-6">
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-foreground">Ticket details</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TicketDetailsField label="Category" htmlFor="ticket-edit-category">
                      <Input
                        id="ticket-edit-category"
                        value={formDraft.category}
                        onChange={(event) => updateField("category", event.target.value)}
                      />
                    </TicketDetailsField>
                    <TicketDetailsField label="Product" htmlFor="ticket-edit-product">
                      <Input
                        id="ticket-edit-product"
                        value={formDraft.productLabel}
                        onChange={(event) => updateField("productLabel", event.target.value)}
                      />
                    </TicketDetailsField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <TicketDetailsField label="Topic" htmlFor="ticket-edit-topic">
                      <Input
                        id="ticket-edit-topic"
                        value={formDraft.topicLabel}
                        onChange={(event) => updateField("topicLabel", event.target.value)}
                      />
                    </TicketDetailsField>
                    <TicketDetailsField label="POS ID" htmlFor="ticket-edit-pos-id">
                      <Input
                        id="ticket-edit-pos-id"
                        value={formDraft.posId}
                        onChange={(event) => updateField("posId", event.target.value)}
                      />
                    </TicketDetailsField>
                  </div>

                  <TicketDetailsField label="Issue description" htmlFor="ticket-edit-issue">
                    <Textarea
                      id="ticket-edit-issue"
                      value={formDraft.issueDescription}
                      className="min-h-24 resize-none"
                      onChange={(event) => updateField("issueDescription", event.target.value)}
                    />
                  </TicketDetailsField>

                  <TicketDetailsField label="Health check report" htmlFor="ticket-edit-report">
                    <Input
                      id="ticket-edit-report"
                      value={formDraft.healthReportLabel}
                      onChange={(event) => updateField("healthReportLabel", event.target.value)}
                    />
                  </TicketDetailsField>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <TicketDetailsField label="Priority" htmlFor="ticket-edit-priority">
                      <Select
                        value={formDraft.priority}
                        onValueChange={(value) =>
                          updateField("priority", normalizeTicketPriority(value))
                        }
                      >
                        <SelectTrigger id="ticket-edit-priority" className="h-10 w-full bg-background">
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent align="start">
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </TicketDetailsField>
                    <TicketDetailsField label="Notes" htmlFor="ticket-edit-notes">
                      <Input
                        id="ticket-edit-notes"
                        value={formDraft.notes}
                        onChange={(event) => updateField("notes", event.target.value)}
                      />
                    </TicketDetailsField>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-sm font-semibold text-foreground">Store details</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TicketDetailsField label="Name" htmlFor="ticket-edit-store-name">
                      <Input
                        id="ticket-edit-store-name"
                        value={formDraft.storeName}
                        onChange={(event) => updateField("storeName", event.target.value)}
                      />
                    </TicketDetailsField>
                    <TicketDetailsField label="Contact" htmlFor="ticket-edit-store-contact">
                      <Input
                        id="ticket-edit-store-contact"
                        value={formDraft.storeContact}
                        onChange={(event) => updateField("storeContact", event.target.value)}
                      />
                    </TicketDetailsField>
                  </div>
                  <TicketDetailsField label="Address" htmlFor="ticket-edit-store-address">
                    <Textarea
                      id="ticket-edit-store-address"
                      value={formDraft.storeAddress}
                      className="min-h-24 resize-none"
                      onChange={(event) => updateField("storeAddress", event.target.value)}
                    />
                  </TicketDetailsField>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border/70 bg-card px-5 py-4">
              <Button type="button" variant="outline" className="h-11" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-11 bg-[#005A59] text-white hover:bg-[#004848]"
                disabled={!canSave}
              >
                Save changes
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function TicketDetailsField({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}

function TicketReviewCard({
  review,
  selectedProfile,
  onEditDetails,
  onRaiseTicket,
}: {
  review: SupportTicketReview
  selectedProfile: MerchantProfile | null
  onEditDetails: () => void
  onRaiseTicket: () => void
}) {
  const ticketDetails = buildTicketEditableDetails(review, selectedProfile)
  const isSubmitting = review.status === "submitting"
  const isSubmitted = review.status === "submitted"

  return (
    <div className="w-fit max-w-full rounded-[18px] border border-border/70 p-4 text-foreground sm:min-w-[560px] sm:max-w-[560px] sm:p-5">
      <div className="space-y-5">
        <div className="space-y-4">
          <p className="text-[15px] font-semibold leading-6 text-foreground">Raise a ticket</p>
          <div className="grid gap-x-8 gap-y-3 text-[14px] leading-6 sm:grid-cols-[180px_minmax(0,1fr)]">
            <TicketDetailLabel>Category:</TicketDetailLabel>
            <TicketDetailValue>{ticketDetails.category}</TicketDetailValue>

            <TicketDetailLabel>POS ID</TicketDetailLabel>
            <TicketDetailValue>{ticketDetails.posId || "Not captured"}</TicketDetailValue>

            <TicketDetailLabel>Issue description:</TicketDetailLabel>
            <TicketDetailValue>{ticketDetails.issueDescription}</TicketDetailValue>

            <TicketDetailLabel>Health check report:</TicketDetailLabel>
            <TicketDetailValue>
              <span className="flex min-w-0 flex-col items-end gap-1">
                <span className="max-w-full truncate border-b border-dotted border-foreground/70">
                  {ticketDetails.healthReportLabel}
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto gap-1 p-0 text-[13px] font-medium text-[#005A59] hover:text-[#004848]"
                  aria-label="Download health check report"
                  disabled={isSubmitting}
                >
                  <Download className="size-3.5" />
                  Download report
                </Button>
              </span>
            </TicketDetailValue>
          </div>
        </div>

        <div className="h-px bg-border/70" />

        <div className="space-y-4">
          <p className="text-[15px] font-semibold leading-6 text-foreground">Store details</p>
          <div className="space-y-3 text-[14px] leading-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <TicketStoreDetail label="Name" value={ticketDetails.storeName} />
              <TicketStoreDetail label="Contact" value={ticketDetails.storeContact} />
            </div>
            <TicketStoreDetail label="Address:" value={ticketDetails.storeAddress} />
          </div>
        </div>

        <div className="rounded-[14px] bg-[#fff9df] px-4 py-3 text-[14px] font-medium leading-6 text-[#7a6414]">
          Ensure that you verify the store&apos;s address and contact details.
        </div>

        {review.errorMessage ? (
          <p className="text-[13px] font-medium leading-5 text-[#b42318]">
            {review.errorMessage}
          </p>
        ) : null}

        {isSubmitted && review.ticketReference ? (
          <div className="rounded-[14px] bg-[#f3f8ed] px-4 py-3 text-[14px] font-medium leading-6 text-[#3f5f23]">
            Ticket {review.ticketReference} has been raised.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            className="h-11 border-[#c8d0c2] bg-white text-[14px] font-semibold text-foreground hover:bg-muted/50"
            disabled={isSubmitting}
            onClick={onEditDetails}
          >
            Edit details
          </Button>
          <Button
            type="button"
            className="h-11 bg-[#005A59] text-[14px] font-semibold text-white hover:bg-[#004848]"
            disabled={isSubmitting || isSubmitted}
            onClick={onRaiseTicket}
          >
            {isSubmitting ? "Raising ticket..." : isSubmitted ? "Ticket raised" : "Raise ticket"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function TicketDetailLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>
}

function TicketDetailValue({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-w-0 text-right font-semibold text-foreground sm:justify-self-end">
      {children}
    </div>
  )
}

function TicketStoreDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-medium text-foreground">{value}</p>
    </div>
  )
}

function SuggestionRow({
  suggestions,
  disabled,
  onSelect,
}: {
  suggestions: string[]
  disabled?: boolean
  onSelect: (suggestion: string) => void
}) {
  if (suggestions.length === 0) {
    return null
  }

  return (
    <div className="w-fit min-w-[240px] max-w-full overflow-hidden rounded-[16px] border border-border/70 bg-background">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          className={cn(
            "group/starter-option relative flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14px] font-medium leading-6 text-foreground transition-[background-color,color] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden hover:bg-[#f8fbf4] hover:text-[#171d1b] active:bg-[#F2FCCC] focus-visible:bg-[#f8fbf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            disabled && "pointer-events-none opacity-50"
          )}
          onClick={() => onSelect(suggestion)}
          disabled={disabled}
        >
          <span className="min-w-0">{suggestion}</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/starter-option:opacity-100 group-focus-visible/starter-option:opacity-100" />
        </button>
      ))}
    </div>
  )
}

function SupportStarterGrid({
  title,
  options,
  disabled,
}: {
  title: string
  options: Array<{
    id: string
    label: string
    onSelect: () => void
  }>
  disabled?: boolean
}) {
  return (
    <div>
      <div className="w-fit min-w-[240px] max-w-full overflow-hidden rounded-[16px] border border-border/70 bg-background">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={cn(
              "group/starter-option relative flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14px] font-medium leading-6 text-foreground transition-[background-color,color] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden hover:bg-[#f8fbf4] hover:text-[#171d1b] active:bg-[#F2FCCC] focus-visible:bg-[#f8fbf4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              disabled && "pointer-events-none opacity-50"
            )}
            onClick={option.onSelect}
            disabled={disabled}
          >
            <span className="min-w-0">{option.label}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/starter-option:opacity-100 group-focus-visible/starter-option:opacity-100" />
          </button>
        ))}
      </div>
    </div>
  )
}

function buildSupportTopicGroups(products: SupportProduct[]): SupportTopicGroup[] {
  const groupsByLabel = new Map<
    string,
    {
      subtopics: SupportSubtopicOption[]
      seenSubtopicLabels: Set<string>
    }
  >()

  for (const product of products) {
    for (const topic of product.topics) {
      const entry = groupsByLabel.get(topic.label) ?? {
        subtopics: [],
        seenSubtopicLabels: new Set<string>(),
      }

      const articleOptions =
        topic.articles.length > 0
          ? topic.articles.map((article) => buildSubtopicOption(product, topic, article))
          : [buildSubtopicOption(product, topic, null)]

      for (const option of articleOptions) {
        const dedupeKey = option.label.trim().toLowerCase()

        if (entry.seenSubtopicLabels.has(dedupeKey)) {
          continue
        }

        entry.seenSubtopicLabels.add(dedupeKey)
        entry.subtopics.push(option)
      }

      groupsByLabel.set(topic.label, entry)
    }
  }

  return Array.from(groupsByLabel.entries()).map(([label, entry]) => ({
    id: `support-topic-${normalizeSupportSearchText(label).replace(/\s+/g, "-")}`,
    label,
    subtopics: entry.subtopics,
  }))
}

function buildSubtopicOption(
  product: SupportProduct,
  topic: SupportTopic,
  article: SupportArticle | null
): SupportSubtopicOption {
  return {
    id: `${product.id}-${topic.id}-${article?.id ?? "topic"}`,
    label: article?.question ?? topic.label,
    product,
    topic,
    article,
  }
}

function buildHealthCheckDevices(
  products: SupportProduct[],
  merchantId: string | undefined,
  deviceCount: number | undefined
) {
  const devices = products
    .filter((product) => product.isOfflineDevice)
    .flatMap((product) => createMockDevices(merchantId, product.id))

  if (devices.length > 0) {
    return devices.slice(0, deviceCount ?? devices.length)
  }

  return createMockDevices(merchantId, "touch")
}

function findLatestHealthCheckDevice(conversation: SupportChatConversation) {
  return (
    [...conversation.messages]
      .reverse()
      .find((message) => message.deviceHealthCheck?.device)?.deviceHealthCheck?.device ?? null
  )
}

function buildTicketStoreDetails(selectedProfile: MerchantProfile | null) {
  const fallbackName = "Apollo Hospital Sarita Vihar Del"
  const profileName =
    selectedProfile?.id === "apollo-stores"
      ? fallbackName
      : selectedProfile?.businessName

  return {
    name: profileName ?? fallbackName,
    contact: "7531810061",
    address:
      "E-18/B-1, LPG House, Mohan Cooperative extension, Delhi Mathura road, Delhi, PIN: 110044",
  }
}

function buildDefaultTicketEditableDetails(
  device: SupportDevice | null,
  selectedProfile: MerchantProfile | null
): SupportTicketEditableDetails {
  const storeDetails = buildTicketStoreDetails(selectedProfile)

  return {
    category: "Hardware & Device Issue",
    productLabel: "Touch",
    topicLabel: "Device & Hardware",
    posId: device?.id ?? "77883213",
    issueDescription: "Printer Issue",
    healthReportLabel: buildHealthReportLabel(device),
    storeName: storeDetails.name,
    storeContact: storeDetails.contact,
    storeAddress: storeDetails.address,
    priority: "high",
    notes: "Printer issue detected from support chat health check.",
  }
}

function buildTicketEditableDetails(
  review: SupportTicketReview,
  selectedProfile: MerchantProfile | null
): SupportTicketEditableDetails {
  return normalizeTicketEditableDetails({
    ...buildDefaultTicketEditableDetails(review.device, selectedProfile),
    ...review.details,
  })
}

function createEmptyTicketEditableDetails(): SupportTicketEditableDetails {
  return {
    category: "",
    productLabel: "",
    topicLabel: "",
    posId: "",
    issueDescription: "",
    healthReportLabel: "",
    storeName: "",
    storeContact: "",
    storeAddress: "",
    priority: "medium",
    notes: "",
  }
}

function normalizeTicketEditableDetails(
  details: SupportTicketEditableDetails
): SupportTicketEditableDetails {
  return {
    category: details.category.trim() || "Hardware & Device Issue",
    productLabel: details.productLabel.trim() || "Touch",
    topicLabel: details.topicLabel.trim() || details.category.trim() || "Device & Hardware",
    posId: details.posId.trim(),
    issueDescription: details.issueDescription.trim() || "Printer Issue",
    healthReportLabel: details.healthReportLabel.trim() || "Report Go • A50 • 157213",
    storeName: details.storeName.trim() || "Apollo Hospital Sarita Vihar Del",
    storeContact: details.storeContact.trim() || "7531810061",
    storeAddress:
      details.storeAddress.trim() ||
      "E-18/B-1, LPG House, Mohan Cooperative extension, Delhi Mathura road, Delhi, PIN: 110044",
    priority: normalizeTicketPriority(details.priority),
    notes: details.notes.trim(),
  }
}

function normalizeTicketPriority(value: unknown): SupportTicketPriority {
  return value === "low" || value === "medium" || value === "high" || value === "urgent"
    ? value
    : "medium"
}

function buildHealthReportLabel(device: SupportDevice | null) {
  const productName = device?.label.split("•")[0]?.trim() || "Go"
  const reportSuffix = getDeviceNumericSuffix(device)

  return `Report ${productName} • A50 • ${reportSuffix}`
}

function buildHealthReportIdFromLabel(label: string) {
  return normalizeSupportSearchText(label).replace(/\s+/g, "-")
}

function getDeviceNumericSuffix(device: SupportDevice | null) {
  const numericValue = device?.id.replace(/\D/g, "")

  if (numericValue && numericValue.length >= 6) {
    return numericValue.slice(-6)
  }

  return "157213"
}

function formatDeviceStatus(status: SupportDevice["status"]) {
  return status
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function buildSelectionFromSubtopic(option: SupportSubtopicOption): InferredSupportSelection {
  return {
    product: option.product,
    topic: option.topic,
    article: option.article,
    deviceId: option.product.isOfflineDevice
      ? (createMockDevices(undefined, option.product.id)[0]?.id ?? null)
      : null,
    hardwareEligible:
      option.topic.slug === "terminal-and-hardware-issues" ||
      Boolean(option.article?.deviceCheck),
  }
}

function inferSupportSelection(
  products: SupportProduct[],
  rawInput: string
): InferredSupportSelection | null {
  const normalized = rawInput.trim().toLowerCase()
  if (!normalized) {
    return null
  }

  const hardwareSelection = findHardwareSelection(products)

  if (
    hardwareSelection &&
    /(terminal|hardware|device|not responding|frozen|printer|battery|sim|network)/.test(normalized)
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
        ? (createMockDevices(undefined, faqResult.product.id)[0]?.id ?? null)
        : null,
      hardwareEligible:
        faqResult.topic.slug === "terminal-and-hardware-issues" ||
        faqResult.article.deviceCheck,
    }
  }

  const topicResult = searchSupportTopics(products, rawInput)[0]
  if (!topicResult) {
    return null
  }

  const firstArticle = topicResult.topic.articles[0] ?? null
  return {
    product: topicResult.product,
    topic: topicResult.topic,
    article: firstArticle,
    deviceId: topicResult.product.isOfflineDevice
      ? (createMockDevices(undefined, topicResult.product.id)[0]?.id ?? null)
      : null,
    hardwareEligible:
      topicResult.topic.slug === "terminal-and-hardware-issues" ||
      Boolean(firstArticle?.deviceCheck),
  }
}

function findHardwareSelection(products: SupportProduct[]): InferredSupportSelection | null {
  const product =
    products.find((candidate) => candidate.id === "touch") ??
    products.find((candidate) => candidate.isOfflineDevice)
  const topic = product?.topics.find(
    (candidate) => candidate.slug === "terminal-and-hardware-issues"
  )
  const article =
    topic?.articles.find(
      (candidate) => candidate.slug === "pos-terminal-not-responding-during-a-transaction"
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
    deviceId: createMockDevices(undefined, product.id)[0]?.id ?? null,
    hardwareEligible: true,
  }
}

function buildSupportAssistantOutcome(selection: InferredSupportSelection): SupportAssistantOutcome {
  const guidance = selection.article ? extractArticleGuidance(selection.article.answerMarkdown) : null
  const intro =
    selection.article && guidance?.intro.length
      ? guidance.intro.slice(0, 2).join(" ")
      : `I’ve classified this under **${selection.topic.label}** for **${selection.product.label}**.`
  const steps =
    guidance && guidance.steps.length > 0
      ? guidance.steps.slice(0, 3).map((step, index) => `${index + 1}. ${step}`).join("\n")
      : "1. Share a few more details about what happened.\n2. I’ll keep the selected topic attached to this conversation."
  const hardwareLine = selection.hardwareEligible
    ? "\n\nI can also use this context for a device check or ticket if the issue continues."
    : "\n\nIf this does not solve it, tell me what happened and I’ll keep the selected support path attached."

  return {
    response: `${intro}\n\nTry this next:\n${steps}${hardwareLine}`,
    agentName: `${selection.topic.label} agent`,
    followUpSuggestions: getFollowUpSuggestions(selection),
  }
}

function buildUnclassifiedSupportOutcome(groups: SupportTopicGroup[]): SupportAssistantOutcome {
  return {
    response:
      "I couldn’t confidently classify that yet. Start by choosing a topic group and then a subtopic, or describe whether this is about terminal hardware, payments, settlements, UPI, DCC, VAS, or training.",
    agentName: "Pine Support",
    followUpSuggestions: groups.map((group) => group.label).slice(0, 3),
  }
}

function getFollowUpSuggestions(selection: InferredSupportSelection) {
  const relatedQuestions = selection.topic.articles
    .map((article) => article.question)
    .filter((question) => question !== selection.article?.question)

  const fallbackSuggestions = selection.hardwareEligible
    ? [
        DEVICE_HEALTH_CHECK_PROMPT,
        "The printer is not working",
        "My terminal battery drains too fast",
      ]
    : [
        "I still need help with this",
        "Show another related support topic",
        "What should I try next?",
      ]

  if (selection.hardwareEligible) {
    return Array.from(new Set([DEVICE_HEALTH_CHECK_PROMPT, ...relatedQuestions, ...fallbackSuggestions])).slice(0, 3)
  }

  return Array.from(new Set([...relatedQuestions, ...fallbackSuggestions])).slice(0, 3)
}

function createDeviceHealthCheckItems(status: SupportDeviceHealthCheckItem["status"]): SupportDeviceHealthCheckItem[] {
  return [
    { id: "battery", label: "Battery", status },
    { id: "printer", label: "Printer", status },
    { id: "software", label: "Software", status },
    { id: "connectivity", label: "Connectivity", status },
  ]
}

function createCompletedDeviceHealthCheckItems(): SupportDeviceHealthCheckItem[] {
  return [
    { id: "battery", label: "Battery", status: "success" },
    { id: "printer", label: "Printer", status: "error" },
    { id: "software", label: "Software", status: "success" },
    { id: "connectivity", label: "Connectivity", status: "success" },
  ]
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

  return { intro, steps }
}

function stripMarkdown(value: string) {
  return value
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .trim()
}

function createInitialSupportConversations(forceFreshDraft = false) {
  if (typeof window === "undefined") {
    return [createNewSupportConversation()]
  }

  try {
    const rawValue = window.localStorage.getItem(SUPPORT_HISTORY_STORAGE_KEY)
    const parsedValue = rawValue ? JSON.parse(rawValue) as { conversations?: SupportChatConversation[] } : null
    const storedConversations = Array.isArray(parsedValue?.conversations)
      ? parsedValue.conversations.filter(isSupportConversation).map(normalizeSupportConversation)
      : []

    if (forceFreshDraft) {
      return createFreshSupportDraftConversations(storedConversations)
    }

    return ensureFreshSupportDraft(storedConversations)
  } catch {
    return [createNewSupportConversation()]
  }
}

function isSupportConversation(value: unknown): value is SupportChatConversation {
  if (!value || typeof value !== "object") {
    return false
  }

  const candidate = value as Partial<SupportChatConversation>

  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.preview === "string" &&
    typeof candidate.lastUpdated === "string" &&
    Array.isArray(candidate.suggestions) &&
    Array.isArray(candidate.messages)
  )
}

function normalizeSupportConversation(value: SupportChatConversation): SupportChatConversation {
  const lastActivityAt = value.lastActivityAt || new Date().toISOString()
  const age = Date.now() - Date.parse(lastActivityAt)
  const isExpired = value.lifecycle === "in_progress" && age > 24 * 60 * 60 * 1000

  return {
    ...value,
    lifecycle: isExpired ? "expired" : value.lifecycle || "in_progress",
    lastActivityAt,
    terminalOutcome: value.terminalOutcome ?? null,
    terminalSummary: value.terminalSummary ?? null,
    conversationFeedback: value.conversationFeedback ?? null,
  }
}

function ensureFreshSupportDraft(conversations: SupportChatConversation[]) {
  const withoutDuplicateDrafts = conversations.filter(
    (conversation, index) =>
      conversation.id !== NEW_SUPPORT_CHAT_ID ||
      conversations.findIndex((candidate) => candidate.id === NEW_SUPPORT_CHAT_ID) === index
  )

  if (withoutDuplicateDrafts.some((conversation) => conversation.id === NEW_SUPPORT_CHAT_ID)) {
    return withoutDuplicateDrafts
  }

  return [createNewSupportConversation(), ...withoutDuplicateDrafts]
}

function createFreshSupportDraftConversations(conversations: SupportChatConversation[]) {
  const currentDraft = conversations.find((conversation) => conversation.id === NEW_SUPPORT_CHAT_ID)
  const archivedDraft =
    currentDraft && currentDraft.messages.length > 0
      ? {
          ...currentDraft,
          id: `support-chat-${Date.now().toString(36)}`,
          title: currentDraft.title === "New support chat" ? "Previous support chat" : currentDraft.title,
          preview:
            currentDraft.preview === DEFAULT_NEW_SUPPORT_PREVIEW
              ? "Previous Pine Support conversation"
              : currentDraft.preview,
        }
      : null
  const remaining = conversations.filter((conversation) => conversation.id !== NEW_SUPPORT_CHAT_ID)

  return [
    createNewSupportConversation(),
    ...(archivedDraft ? [archivedDraft] : []),
    ...remaining,
  ]
}

function createNewSupportConversation(): SupportChatConversation {
  const now = new Date().toISOString()
  return {
    id: NEW_SUPPORT_CHAT_ID,
    title: "New support chat",
    preview: DEFAULT_NEW_SUPPORT_PREVIEW,
    lastUpdated: "New",
    suggestions: [],
    messages: [],
    lifecycle: "in_progress",
    lastActivityAt: now,
    terminalOutcome: null,
    terminalSummary: null,
    conversationFeedback: null,
  }
}

function getSupportConversationById(
  conversations: SupportChatConversation[],
  conversationId: string
) {
  return (
    conversations.find((conversation) => conversation.id === conversationId) ??
    conversations[0] ??
    createNewSupportConversation()
  )
}

function updateSupportConversation(
  conversations: SupportChatConversation[],
  conversationId: string,
  updater: (conversation: SupportChatConversation) => SupportChatConversation
) {
  return conversations.map((conversation) =>
    conversation.id === conversationId
      ? { ...updater(conversation), lastActivityAt: new Date().toISOString() }
      : conversation
  )
}

function buildSupportChatRecordPayload(
  conversation: SupportChatConversation,
  feedback: SupportConversationFeedback | null
) {
  const now = new Date().toISOString()
  return {
    id: conversation.id.startsWith("support-chat-") ? conversation.id : undefined,
    merchantId: "apollo-stores",
    merchantName: "Apollo Hospital Sarita Vihar Del",
    flow: "context" as const,
    entryType: "faq" as const,
    title: conversation.title,
    productId: "support",
    productLabel: "Pine Support",
    topicId: "support-conversation",
    topicLabel: "Support conversation",
    articleId: null,
    status: conversation.lifecycle === "ticket_created" ? "ticket_raised" as const : "resolved" as const,
    ticketReference: null,
    lastMessage: conversation.terminalSummary ?? "Support conversation feedback submitted.",
    snapshot: {
      page: {
        routeContext: { page: "support" },
        inferredTopicId: null,
        inferredArticleId: null,
        deviceId: null,
        healthCheckState: "idle" as const,
        latestDiagnostic: null,
        resolutionState: conversation.lifecycle === "resolved" ? "resolved" as const : "unresolved" as const,
        feedback: null,
        messages: conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
        })),
        lifecycle: conversation.lifecycle,
        terminalOutcome: conversation.terminalOutcome,
        terminalSummary: conversation.terminalSummary,
        conversationFeedback: feedback,
      },
    },
    createdAt: now,
    updatedAt: now,
  }
}

function formatPromptAsTitle(prompt: string) {
  const cleanPrompt = prompt.trim().replace(/\s+/g, " ")
  if (cleanPrompt.length <= 48) {
    return cleanPrompt
  }

  return `${cleanPrompt.slice(0, 45).trim()}...`
}

function formatChatMessageTimestamp(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ""
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  })
    .format(date)
    .replace(",", " •")
    .replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase())
}

export { SupportPineChatExperience }
