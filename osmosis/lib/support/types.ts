type SupportProductKind = "offline_device" | "online_checkout" | "service"
type SupportFabProduct = "offline_device" | "pine_checkout" | "upi" | "vas" | "dcc" | "growthhub" | "training"
type SupportFabEntityType = "transaction" | "settlement" | "device" | "report" | "emi"

type SupportCheckStatus = "pass" | "warn" | "fail"
type SupportDiagnosticStatus = "success" | "degraded" | "failed" | "unavailable"

type SupportCheckResult = {
  label: string
  status: SupportCheckStatus
  detail: string
}

type SupportDiagnosticResult = {
  runId: string
  status: SupportDiagnosticStatus
  summary: string
  checks: SupportCheckResult[]
  stepsTried: string[]
}

type SupportTicketPriority = "low" | "medium" | "high" | "urgent"
type SupportTicketStatus = "open" | "closed"
type SupportTicketAttachmentKind = "image" | "video"
type SupportChatFlow = "context" | "terminal"
type SupportChatEntryType = "topic" | "faq" | "terminal"
type SupportChatStatus = "in_progress" | "resolved" | "needs_follow_up" | "ticket_raised"
type SupportChatFeedback = "solved" | "not_solved"
type SupportConversationLifecycle = "in_progress" | "resolved" | "ticket_created" | "expired"
type SupportConversationFeedbackRating = "helpful" | "not_helpful"
type SupportConversationFeedbackReason =
  | "did_not_address_concerns"
  | "lacked_essential_information"
  | "felt_generic"
  | "misleading"
  | "unclear_or_unresolved"

type SupportConversationFeedback = {
  rating: SupportConversationFeedbackRating
  reasons: SupportConversationFeedbackReason[]
  note: string
  submittedAt: string
}

type SupportArticle = {
  id: string
  slug: string
  question: string
  topicId: string
  topicLabel: string
  productId: string
  productLabel: string
  answerMarkdown: string
  taggedVideos: string[]
  deviceCheck: boolean
  deviceCheckReason: string | null
  hasAnswer: boolean
  hasGap: boolean
  gapNote: string | null
  routeToTicketDirectly: boolean
}

type SupportTopic = {
  id: string
  slug: string
  label: string
  productId: string
  productLabel: string
  articles: SupportArticle[]
  hasGap: boolean
  gapNote: string | null
  routeToTicketDirectly: boolean
}

type SupportVideo = {
  id: string
  slug: string
  title: string
  thumbnailSrc: string
  previewThumbnailSrc: string
  isPlaceholder: boolean
  mentionCount: number
  relatedTopicLabels: string[]
  relatedProductLabels: string[]
}

type SupportProduct = {
  id: string
  label: string
  kind: SupportProductKind
  isOfflineDevice: boolean
  topics: SupportTopic[]
}

type SupportCatalog = {
  products: SupportProduct[]
  supportVideos: SupportVideo[]
}

type FabContext = {
  page: string
  product?: SupportFabProduct
  topic?: string
  faq?: string
  entity_type?: SupportFabEntityType
  entity_id?: string
  entity_state?: string
  device_id?: string
  device_model?: string
}

type SupportRouteContext = FabContext & {
  ticket_ref?: string
}

type SupportBannerState = {
  closedBannerShown: boolean
}

type SupportTicketDraft = {
  merchantId: string
  merchantName: string
  productId: string
  productLabel: string
  topicId: string
  topicLabel: string
  articleId: string | null
  issueTitle: string
  deviceId: string | null
  diagnosticRunId: string | null
  stepsTried: string[]
  priority: SupportTicketPriority
  notes: string
  attachments: SupportTicketAttachment[]
  entityType?: SupportFabEntityType | null
  entityId?: string | null
  entityState?: string | null
}

type SupportTicketAttachment = {
  id: string
  name: string
  mimeType: string
  size: number
  kind: SupportTicketAttachmentKind
}

type SupportTicketRecord = SupportTicketDraft & {
  id: string
  reference: string
  createdAt: string
  updatedAt: string
  status: SupportTicketStatus
}

type SupportContextChatSnapshot = {
  routeContext: SupportRouteContext
  entryLabel: string
  articleId: string | null
  feedback: SupportChatFeedback | null
}

type SupportTerminalChatSnapshot = {
  routeContext: SupportRouteContext
  entryLabel: string
  deviceId: string | null
  issueKey: string | null
  articleId: string | null
  healthCheckState: "idle" | "running" | "skipped" | "completed"
  latestDiagnostic: SupportDiagnosticResult | null
  resolutionState: "idle" | "resolved" | "unresolved"
  feedback: SupportChatFeedback | null
}

type SupportPageChatMessageRole = "assistant" | "user" | "system"

type SupportPageChatMessage = {
  id: string
  role: SupportPageChatMessageRole
  content: string
}

type SupportPageChatSnapshot = {
  routeContext: SupportRouteContext
  inferredTopicId: string | null
  inferredArticleId: string | null
  deviceId: string | null
  healthCheckState: "idle" | "running" | "skipped" | "completed"
  latestDiagnostic: SupportDiagnosticResult | null
  resolutionState: "idle" | "resolved" | "unresolved"
  feedback: SupportChatFeedback | null
  messages: SupportPageChatMessage[]
  lifecycle?: SupportConversationLifecycle
  terminalOutcome?: "resolved" | "ticket_created" | null
  terminalSummary?: string | null
  conversationFeedback?: SupportConversationFeedback | null
}

type SupportChatSnapshot = {
  context?: SupportContextChatSnapshot
  page?: SupportPageChatSnapshot
  terminal?: SupportTerminalChatSnapshot
}

type SupportChatRecord = {
  id: string
  merchantId: string
  merchantName: string
  flow: SupportChatFlow
  entryType: SupportChatEntryType
  title: string
  productId: string
  productLabel: string
  topicId: string
  topicLabel: string
  articleId: string | null
  status: SupportChatStatus
  ticketReference: string | null
  lastMessage: string
  snapshot: SupportChatSnapshot
  createdAt: string
  updatedAt: string
}

type SupportDevice = {
  id: string
  label: string
  storeLabel: string
  status: "online" | "idle" | "needs_attention"
}

type SupportNavigationArticle = Pick<
  SupportArticle,
  | "id"
  | "slug"
  | "question"
  | "topicId"
  | "topicLabel"
  | "productId"
  | "productLabel"
  | "deviceCheck"
  | "routeToTicketDirectly"
>

type SupportNavigationTopic = Pick<
  SupportTopic,
  | "id"
  | "slug"
  | "label"
  | "productId"
  | "productLabel"
  | "hasGap"
  | "gapNote"
  | "routeToTicketDirectly"
> & {
  articles: SupportNavigationArticle[]
}

type SupportNavigationProduct = Pick<
  SupportProduct,
  | "id"
  | "label"
  | "kind"
  | "isOfflineDevice"
> & {
  topics: SupportNavigationTopic[]
}

type SupportNavigationCatalog = {
  products: SupportNavigationProduct[]
}

const OFFLINE_PRODUCT_IDS = new Set(["touch", "go", "duo", "mini", "voicepod"])

function isOfflineProductId(productId: string) {
  return OFFLINE_PRODUCT_IDS.has(productId)
}

function createMockDevices(merchantId: string | undefined, productId: string): SupportDevice[] {
  if (!isOfflineProductId(productId)) {
    return []
  }

  const merchantSuffix = merchantId?.replace(/[^0-9A-Z]/gi, "").slice(-4).toUpperCase() || "0001"
  const productPrefix = productId.slice(0, 3).toUpperCase()

  return [
    {
      id: `${productPrefix}-${merchantSuffix}-01`,
      label: `${capitalizeProduct(productId)} • Front counter`,
      storeLabel: "Store 01",
      status: "online",
    },
    {
      id: `${productPrefix}-${merchantSuffix}-02`,
      label: `${capitalizeProduct(productId)} • Billing desk`,
      storeLabel: "Store 02",
      status: "idle",
    },
    {
      id: `${productPrefix}-${merchantSuffix}-03`,
      label: `${capitalizeProduct(productId)} • Dispatch counter`,
      storeLabel: "Store 03",
      status: "needs_attention",
    },
  ]
}

function capitalizeProduct(productId: string) {
  if (productId === "voicepod") {
    return "VoicePod"
  }

  return productId.charAt(0).toUpperCase() + productId.slice(1)
}

export type {
  FabContext,
  SupportArticle,
  SupportBannerState,
  SupportCatalog,
  SupportChatFeedback,
  SupportConversationLifecycle,
  SupportConversationFeedbackRating,
  SupportConversationFeedbackReason,
  SupportConversationFeedback,
  SupportChatFlow,
  SupportChatRecord,
  SupportChatSnapshot,
  SupportChatStatus,
  SupportCheckResult,
  SupportContextChatSnapshot,
  SupportDevice,
  SupportDiagnosticResult,
  SupportDiagnosticStatus,
  SupportFabEntityType,
  SupportFabProduct,
  SupportNavigationArticle,
  SupportNavigationCatalog,
  SupportNavigationProduct,
  SupportNavigationTopic,
  SupportProduct,
  SupportProductKind,
  SupportRouteContext,
  SupportPageChatMessage,
  SupportPageChatMessageRole,
  SupportPageChatSnapshot,
  SupportTerminalChatSnapshot,
  SupportTicketDraft,
  SupportTicketAttachment,
  SupportTicketAttachmentKind,
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketStatus,
  SupportTopic,
  SupportVideo,
}
export { OFFLINE_PRODUCT_IDS, createMockDevices, isOfflineProductId }
