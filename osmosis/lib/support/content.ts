import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import type { SupportArticle, SupportCatalog, SupportProduct, SupportTopic, SupportVideo } from "@/lib/support/types"

type ParsedGroup = {
  id: string
  label: string
  appliesTo: string[]
  topics: ParsedTopic[]
}

type ParsedTopic = {
  id: string
  label: string
  articles: ParsedArticle[]
  hasGap: boolean
  gapNote: string | null
}

type ParsedArticle = {
  id: string
  question: string
  answerMarkdown: string
  taggedVideos: string[]
  deviceCheck: boolean
  deviceCheckReason: string | null
  hasAnswer: boolean
  hasGap: boolean
  gapNote: string | null
}

type DecisionTreeOption = {
  label: string
  next: string
}

type DecisionTreeCatalogTopicOption = DecisionTreeOption & {
  mergedNextIds?: string[]
}

type DecisionTreeNode = {
  type: string
  prompt?: string
  options?: DecisionTreeOption[]
  category?: string
  issue_slug?: string
  requires_device_context?: boolean
  children?: string[]
  title?: string
  question?: string
  steps?: string[]
  actions?: string[]
  response?: string
  note?: string
  path?: string
  constraints?: Record<string, unknown>
  eligibility?: string
  device_check_required?: boolean
  device_specific_actions?: Record<string, string[]>
  config?: Record<string, unknown>
  fallback?: string
  next?: string
  outcomes?: Record<string, { next?: string; message?: string }>
  yes?: string
  no?: string
  queue?: string
  action?: string
  status?: string
}

type DecisionTreeSchema = {
  root: string
  nodes: Record<string, DecisionTreeNode>
}

type DecisionTreeProductSpec = {
  id: string
  label: string
  kind: SupportProduct["kind"]
  isOfflineDevice: boolean
  topicNodeIds: string[] | "all"
}

const SUPPORT_CONTENT_PATH = path.resolve(
  process.cwd(),
  "content/support/pine-labs-support-content.md"
)
const SUPPORT_DECISION_TREE_PATH = path.resolve(
  process.cwd(),
  "content/support/pine_support_decision_tree.json"
)
const SUPPORT_VIDEO_TARGET_COUNT = 45
const VIDEO_THUMBNAIL_PLACEHOLDER_SRCS = [
  "/support/video-thumbnails/t-oOkn2vMB8-HD.jpg",
  "/support/video-thumbnails/tW-Z0_3T2WQ-HD.jpg",
  "/support/video-thumbnails/_eU3PaadikE-HD.jpg",
  "/support/video-thumbnails/CmfqZSpBZxo-HD.jpg",
]

const SEEDED_PLACEHOLDER_VIDEO_TITLES = [
  "How to reconnect your billing terminal after a network drop",
  "How to fix card machine battery drain during store hours",
  "How to retry a failed card payment without double charging",
  "How to check whether a pending UPI payment was captured correctly",
  "How to recover from a frozen checkout screen on the counter terminal",
  "How to verify printer alignment and receipt readability on Pine devices",
  "How to re-pair a disconnected soundbox and resume alerts",
  "How to confirm settlement status before raising a support request",
  "How to identify SIM, Wi-Fi, and hotspot issues on Android terminals",
  "How to switch to QR acceptance when the card reader is unavailable",
  "How to validate EMI availability before starting the transaction flow",
  "How to troubleshoot Brand EMI rejection at checkout",
  "How to troubleshoot Bank EMI eligibility and issuer declines",
  "How to sync catalog updates before offering finance on the terminal",
  "How to check whether a merchant profile is mapped to the right device",
  "How to capture the right screenshots before escalating a transaction issue",
  "How to confirm that a refund or void request has been submitted correctly",
  "How to review device health before opening a hardware support ticket",
  "How to troubleshoot Bharat QR acceptance on a busy counter",
  "How to verify Dynamic Currency Conversion is enabled on the device",
]

async function getSupportCatalog(): Promise<SupportCatalog> {
  const rawContent = await readFile(SUPPORT_DECISION_TREE_PATH, "utf8")
  return buildSupportCatalogFromDecisionTree(JSON.parse(rawContent) as DecisionTreeSchema)
}

function buildSupportCatalogFromDecisionTree(decisionTree: DecisionTreeSchema): SupportCatalog {
  const rootNode = decisionTree.nodes[decisionTree.root]
  const rootOptions = rootNode?.options ?? []
  const topicOptions = mergeDecisionTreeRootOptions(rootOptions)
  const rootTopicNodeIds = rootOptions.map((option) => option.next)
  const products = getDecisionTreeProductSpecs(rootTopicNodeIds).map<SupportProduct>((spec) => {
    const productTopicOptions = topicOptions.filter((option) =>
      spec.topicNodeIds === "all" ? true : spec.topicNodeIds.includes(option.next)
    )

    return {
      id: spec.id,
      label: spec.label,
      kind: spec.kind,
      isOfflineDevice: spec.isOfflineDevice,
      topics: productTopicOptions.map((option) => buildDecisionTreeTopic(decisionTree.nodes, option, spec.id, spec.label)),
    }
  })

  return {
    products,
    supportVideos: buildSupportVideos(products),
  }
}

function mergeDecisionTreeRootOptions(rootOptions: DecisionTreeOption[]): DecisionTreeCatalogTopicOption[] {
  const hasConnectivity = rootOptions.some((option) => option.next === "connectivity_root")
  const hasDeviceHardware = rootOptions.some((option) => option.next === "device_hardware_root")

  if (!hasConnectivity || !hasDeviceHardware) {
    return rootOptions
  }

  return rootOptions.flatMap((option) => {
    if (option.next === "connectivity_root") {
      return [
        {
          label: "Device & Hardware",
          next: "device_hardware_root",
          mergedNextIds: ["connectivity_root", "device_hardware_root"],
        },
      ]
    }

    if (option.next === "device_hardware_root") {
      return []
    }

    return [option]
  })
}

function getDecisionTreeProductSpecs(rootTopicNodeIds: string[]): DecisionTreeProductSpec[] {
  const specs: DecisionTreeProductSpec[] = [
    { id: "touch", label: "Touch", kind: "offline_device", isOfflineDevice: true, topicNodeIds: "all" },
    { id: "go", label: "Go", kind: "offline_device", isOfflineDevice: true, topicNodeIds: "all" },
    { id: "duo", label: "Duo", kind: "offline_device", isOfflineDevice: true, topicNodeIds: "all" },
    { id: "mini", label: "Mini", kind: "offline_device", isOfflineDevice: true, topicNodeIds: "all" },
    { id: "voicepod", label: "VoicePod", kind: "offline_device", isOfflineDevice: true, topicNodeIds: "all" },
    { id: "upi", label: "UPI", kind: "service", isOfflineDevice: false, topicNodeIds: ["upi_root"] },
    {
      id: "training-requests",
      label: "Training Requests",
      kind: "service",
      isOfflineDevice: false,
      topicNodeIds: ["training_root"],
    },
    {
      id: "pine-checkout",
      label: "Pine Checkout",
      kind: "online_checkout",
      isOfflineDevice: false,
      topicNodeIds: ["pine_checkout_root"],
    },
  ]

  return specs.filter(
    (spec) => spec.topicNodeIds === "all" || spec.topicNodeIds.some((nodeId) => rootTopicNodeIds.includes(nodeId))
  )
}

function buildDecisionTreeTopic(
  nodes: Record<string, DecisionTreeNode>,
  option: DecisionTreeCatalogTopicOption,
  productId: string,
  productLabel: string
): SupportTopic {
  const topicNodeIds = option.mergedNextIds ?? [option.next]
  const topicNode = nodes[option.next]
  const topicSlug = getDecisionTreeTopicSlug(option.next, option.label)
  const topicId = `${productId}-${topicSlug}`
  const articles = topicNodeIds
    .flatMap((topicNodeId) => {
      const parentNode = nodes[topicNodeId]
      const articleNodeIds = parentNode?.children?.length ? parentNode.children : [topicNodeId]

      return articleNodeIds.map((articleNodeId) =>
        buildDecisionTreeArticle(nodes, articleNodeId, topicId, option.label, productId, productLabel, parentNode)
      )
    })
    .filter((article): article is SupportArticle => Boolean(article))

  return {
    id: topicId,
    slug: topicSlug,
    label: option.label,
    productId,
    productLabel,
    articles,
    hasGap: false,
    gapNote: null,
    routeToTicketDirectly: articles.length === 0,
  }
}

function buildDecisionTreeArticle(
  nodes: Record<string, DecisionTreeNode>,
  nodeId: string,
  topicId: string,
  topicLabel: string,
  productId: string,
  productLabel: string,
  topicNode: DecisionTreeNode | undefined
): SupportArticle | null {
  const node = nodes[nodeId]
  if (!node) {
    return null
  }

  const question = getDecisionTreeArticleTitle(nodeId, node)
  const slug = getDecisionTreeArticleSlug(nodeId, node)
  const answerMarkdown = buildDecisionTreeAnswerMarkdown(node, nodes)

  return {
    id: `${topicId}-${slug}`,
    slug,
    question,
    topicId,
    topicLabel,
    productId,
    productLabel,
    answerMarkdown,
    taggedVideos: [],
    deviceCheck: Boolean(node.device_check_required || topicNode?.requires_device_context),
    deviceCheckReason: node.device_check_required
      ? "Device context is required for this support path."
      : topicNode?.requires_device_context
        ? "This category needs device context before troubleshooting."
        : null,
    hasAnswer: answerMarkdown.length > 0,
    hasGap: false,
    gapNote: null,
    routeToTicketDirectly: answerMarkdown.length === 0,
  }
}

function buildDecisionTreeAnswerMarkdown(node: DecisionTreeNode, nodes: Record<string, DecisionTreeNode>) {
  const sections: string[] = []

  if (node.response) {
    sections.push(node.response)
  }

  if (node.path) {
    sections.push(`Go to ${node.path}.`)
  }

  if (node.steps?.length) {
    sections.push(["**Steps**", ...node.steps.map((step, index) => `${index + 1}. ${step}`)].join("\n"))
  }

  if (node.actions?.length) {
    sections.push(["**Actions**", ...node.actions.map((action) => `- ${formatDecisionTreeValue(action)}`)].join("\n"))
  }

  if (node.device_specific_actions) {
    sections.push(
      [
        "**Device-specific actions**",
        ...Object.entries(node.device_specific_actions).map(
          ([device, actions]) => `- ${device}: ${actions.join(" -> ")}`
        ),
      ].join("\n")
    )
  }

  if (node.config) {
    sections.push(formatDecisionTreeConfig(node.config))
  }

  if (node.outcomes) {
    sections.push(
      [
        "**Possible outcomes**",
        ...Object.entries(node.outcomes).map(([outcome, detail]) =>
          `- ${formatDecisionTreeValue(outcome)}: ${detail.message ?? formatDecisionTreeFallback(detail.next, nodes)}`
        ),
      ].join("\n")
    )
  }

  if (node.question && (node.yes || node.no)) {
    sections.push(
      [
        `**Decision:** ${node.question}`,
        node.yes ? `- Yes: ${formatDecisionTreeFallback(node.yes, nodes)}` : null,
        node.no ? `- No: ${formatDecisionTreeFallback(node.no, nodes)}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    )
  }

  if (node.constraints) {
    sections.push(formatDecisionTreeRecord("Constraints", node.constraints))
  }

  if (node.eligibility) {
    sections.push(`**Eligibility:** ${node.eligibility}`)
  }

  if (node.note) {
    sections.push(`**Note:** ${node.note}`)
  }

  if (node.fallback) {
    sections.push(`If this remains unresolved, ${formatDecisionTreeFallback(node.fallback, nodes)}.`)
  }

  if (node.next) {
    sections.push(`Next: ${formatDecisionTreeFallback(node.next, nodes)}.`)
  }

  return sections.join("\n\n").trim()
}

function getDecisionTreeTopicSlug(nodeId: string, label: string) {
  const overrides: Record<string, string> = {
    connectivity_root: "connectivity",
    device_hardware_root: "terminal-and-hardware-issues",
    payments_root: "payments-and-transactions",
    upi_root: "upi",
    settlements_root: "settlements-and-mpr",
    reports_root: "reports",
    account_access_root: "account-and-access",
    training_root: "training-requests",
    pine_checkout_root: "payment-acceptance",
  }

  return overrides[nodeId] ?? slugify(label)
}

function getDecisionTreeArticleSlug(nodeId: string, node: DecisionTreeNode) {
  const overrides: Record<string, string> = {
    failed_transaction: "failed-transaction-what-to-do",
    pending_transaction: "pending-transaction-how-to-check-status",
    session_expired_transaction: "session-expired-transaction-what-to-do",
    settlement_not_received: "settlement-not-received-what-to-do",
    generate_mpr_report: "how-to-generate-mpr-report",
    transaction_data_beyond_6_months: "where-to-find-transaction-data-beyond-6-months",
    not_responding: "pos-terminal-not-responding-during-a-transaction",
  }

  return overrides[nodeId] ?? slugify(node.issue_slug ?? getDecisionTreeArticleTitle(nodeId, node))
}

function getDecisionTreeArticleTitle(nodeId: string, node: DecisionTreeNode) {
  return node.title ?? node.question ?? titleizeDecisionTreeValue(node.issue_slug ?? nodeId)
}

function formatDecisionTreeConfig(config: Record<string, unknown>) {
  return formatDecisionTreeRecord("Configuration", config)
}

function formatDecisionTreeRecord(title: string, record: Record<string, unknown>) {
  return [
    `**${title}**`,
    ...Object.entries(record).map(([key, value]) => `- ${formatDecisionTreeValue(key)}: ${formatDecisionTreeRecordValue(value)}`),
  ].join("\n")
}

function formatDecisionTreeRecordValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => formatDecisionTreeRecordValue(item)).join(", ")
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, nestedValue]) => `${key}: ${formatDecisionTreeRecordValue(nestedValue)}`)
      .join("; ")
  }

  return String(value)
}

function formatDecisionTreeFallback(nodeId: string | undefined, nodes: Record<string, DecisionTreeNode>) {
  if (!nodeId) {
    return "continue with the next support step"
  }

  const node = nodes[nodeId]
  if (!node) {
    return formatDecisionTreeValue(nodeId)
  }

  if (node.type === "escalation") {
    return node.queue ? `raise a request with ${node.queue}` : "raise a support request"
  }

  if (node.type === "terminal") {
    return node.actions?.length
      ? node.actions.map((action) => formatDecisionTreeValue(action)).join(", ")
      : titleizeDecisionTreeValue(node.status ?? nodeId)
  }

  return node.title ?? node.question ?? node.response ?? node.path ?? titleizeDecisionTreeValue(node.issue_slug ?? nodeId)
}

function formatDecisionTreeValue(value: string) {
  return titleizeDecisionTreeValue(value)
    .replace(/\bUpi\b/g, "UPI")
    .replace(/\bPos\b/g, "PoS")
    .replace(/\bMpr\b/g, "MPR")
    .replace(/\bMdr\b/g, "MDR")
    .replace(/\bGprs\b/g, "GPRS")
}

function titleizeDecisionTreeValue(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function buildSupportCatalog(rawContent: string): SupportCatalog {
  const groups = parseSupportMarkdown(rawContent)
  const products: SupportProduct[] = []

  for (const group of groups) {
    if (group.label === "Offline Devices") {
      for (const deviceLabel of group.appliesTo) {
        const productId = slugify(deviceLabel)
        products.push({
          id: productId,
          label: deviceLabel,
          kind: "offline_device",
          isOfflineDevice: true,
          topics: cloneTopicsForProduct(group.topics, productId, deviceLabel),
        })
      }
      continue
    }

    if (group.label === "Pine Checkout") {
      products.push({
        id: slugify(group.label),
        label: group.label,
        kind: "online_checkout",
        isOfflineDevice: false,
        topics: cloneTopicsForProduct(group.topics, "pine-checkout", group.label),
      })
      continue
    }

    for (const topic of group.topics) {
      const productId = slugify(topic.label)
      products.push({
        id: productId,
        label: topic.label,
        kind: "service",
        isOfflineDevice: false,
        topics: cloneTopicsForProduct([topic], productId, topic.label),
      })
    }
  }

  return {
    products,
    supportVideos: buildSupportVideos(products),
  }
}

function parseSupportMarkdown(rawContent: string): ParsedGroup[] {
  const groups: ParsedGroup[] = []
  const lines = rawContent.split(/\r?\n/)

  let currentGroup: ParsedGroup | null = null
  let currentTopic: ParsedTopic | null = null
  let currentArticle: {
    id: string
    question: string
    answerLines: string[]
    taggedVideos: string[]
    deviceCheck: boolean
    deviceCheckReason: string | null
    hasGap: boolean
    gapNote: string | null
  } | null = null
  let isCapturingAnswer = false

  const finalizeArticle = () => {
    if (!currentTopic || !currentArticle) {
      return
    }

    const answerMarkdown = currentArticle.answerLines.join("\n").trim()
    currentTopic.articles.push({
      id: currentArticle.id,
      question: currentArticle.question,
      answerMarkdown,
      taggedVideos: currentArticle.taggedVideos,
      deviceCheck: currentArticle.deviceCheck,
      deviceCheckReason: currentArticle.deviceCheckReason,
      hasAnswer: answerMarkdown.length > 0,
      hasGap: currentArticle.hasGap,
      gapNote: currentArticle.gapNote,
    })

    currentArticle = null
    isCapturingAnswer = false
  }

  const finalizeTopic = () => {
    finalizeArticle()
    if (!currentGroup || !currentTopic) {
      return
    }

    currentGroup.topics.push(currentTopic)
    currentTopic = null
  }

  const finalizeGroup = () => {
    finalizeTopic()
    if (!currentGroup) {
      return
    }

    groups.push(currentGroup)
    currentGroup = null
  }

  for (const line of lines) {
    const trimmedLine = line.trim()

    if (trimmedLine.startsWith("## Appendix") || trimmedLine.startsWith("## Device check trigger summary")) {
      break
    }

    const groupMatch = trimmedLine.match(/^##\s+\d+(?:\.\d+)*\.?\s+(.*)$/)
    if (groupMatch) {
      finalizeGroup()
      currentGroup = {
        id: slugify(groupMatch[1]),
        label: groupMatch[1],
        appliesTo: [],
        topics: [],
      }
      continue
    }

    if (!currentGroup) {
      continue
    }

    const topicMatch = trimmedLine.match(/^###\s+\d+(?:\.\d+)*\s+(.*)$/)
    if (topicMatch) {
      finalizeTopic()
      currentTopic = {
        id: slugify(topicMatch[1]),
        label: topicMatch[1],
        articles: [],
        hasGap: false,
        gapNote: null,
      }
      continue
    }

    if (trimmedLine.startsWith("> Applies to:")) {
      currentGroup.appliesTo = trimmedLine
        .replace("> Applies to:", "")
        .split("·")
        .map((value) => value.trim())
        .filter(Boolean)
      continue
    }

    if (!currentTopic) {
      continue
    }

    const articleMatch = trimmedLine.match(/^####\s+(.*)$/)
    if (articleMatch) {
      finalizeArticle()
      currentArticle = {
        id: slugify(articleMatch[1]),
        question: articleMatch[1],
        answerLines: [],
        taggedVideos: [],
        deviceCheck: false,
        deviceCheckReason: null,
        hasGap: false,
        gapNote: null,
      }
      continue
    }

    if (trimmedLine === "**Answer**") {
      isCapturingAnswer = true
      continue
    }

    if (!currentArticle && trimmedLine.startsWith(">")) {
      const gapNote = normalizeGapNote(trimmedLine)
      if (gapNote) {
        currentTopic.hasGap = true
        currentTopic.gapNote = gapNote
      }
      continue
    }

    if (!currentArticle) {
      continue
    }

    if (trimmedLine.startsWith("**Tagged video:**")) {
      currentArticle.taggedVideos = parseTaggedVideos(trimmedLine)
      isCapturingAnswer = false
      continue
    }

    if (trimmedLine.startsWith("**Device check:**")) {
      const { enabled, reason } = parseDeviceCheck(trimmedLine)
      currentArticle.deviceCheck = enabled
      currentArticle.deviceCheckReason = reason
      isCapturingAnswer = false
      continue
    }

    const gapNote = normalizeGapNote(trimmedLine)
    if (gapNote) {
      if (currentArticle.answerLines.length === 0) {
        currentArticle.hasGap = true
        currentArticle.gapNote = gapNote
      } else {
        currentTopic.hasGap = true
        currentTopic.gapNote = gapNote
      }
      isCapturingAnswer = false
      continue
    }

    if (trimmedLine === "---") {
      continue
    }

    if (isCapturingAnswer) {
      currentArticle.answerLines.push(line)
    }
  }

  finalizeGroup()

  return groups
}

function cloneTopicsForProduct(
  topics: ParsedTopic[],
  productId: string,
  productLabel: string
): SupportTopic[] {
  return topics.map((topic) => {
    const topicId = `${productId}-${topic.id}`
    const mergedTopicLabel = getMergedTopicLabel(topic.label)
    const articles: SupportArticle[] = topic.articles.map((article) => ({
      id: `${topicId}-${article.id}`,
      slug: article.id,
      question: article.question,
      topicId,
      topicLabel: mergedTopicLabel,
      productId,
      productLabel,
      answerMarkdown: article.answerMarkdown,
      taggedVideos: article.taggedVideos,
      deviceCheck: article.deviceCheck,
      deviceCheckReason: article.deviceCheckReason,
      hasAnswer: article.hasAnswer,
      hasGap: article.hasGap,
      gapNote: article.gapNote,
      routeToTicketDirectly: !article.hasAnswer,
    }))

    return {
      id: topicId,
      slug: topic.id,
      label: mergedTopicLabel,
      productId,
      productLabel,
      articles,
      hasGap: topic.hasGap,
      gapNote: topic.gapNote,
      routeToTicketDirectly: topic.articles.length === 0,
    }
  })
}

function getMergedTopicLabel(label: string) {
  if (label === "Payment Acceptance" || label === "UPI") {
    return "Payments & Transactions"
  }

  if (label === "Settlements") {
    return "Settlements & MPR"
  }

  if (
    label === "DCC (Dynamic Currency Conversion)" ||
    label === "VAS (Value Added Services)" ||
    label === "GrowthHub"
  ) {
    return "Merchant Services"
  }

  return label
}

function normalizeGapNote(line: string) {
  if (!line.includes("[GAP]")) {
    return null
  }

  return line
    .replace(/^>\s*/, "")
    .replace(/`/g, "")
    .replace("[GAP]", "")
    .trim()
}

function parseTaggedVideos(line: string) {
  const value = line.replace("**Tagged video:**", "").trim()
  if (value === "—" || value === "—." || value === "-") {
    return []
  }

  return value
    .split("·")
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseDeviceCheck(line: string) {
  const value = line.replace("**Device check:**", "").trim()
  const enabled = value.startsWith("Yes")
  const reason = value
    .replace(/^Yes\b/, "")
    .replace(/^No\b/, "")
    .replace(/^[\s—.-]+/, "")
    .trim()

  return {
    enabled,
    reason: reason.length > 0 ? reason : null,
  }
}

function buildSupportVideos(products: SupportProduct[]): SupportVideo[] {
  const videosByTitle = new Map<
    string,
    {
      title: string
      mentionCount: number
      relatedTopicLabels: Set<string>
      relatedProductLabels: Set<string>
    }
  >()

  for (const product of products) {
    for (const topic of product.topics) {
      for (const article of topic.articles) {
        for (const rawTitle of article.taggedVideos) {
          const title = normalizeVideoTitle(rawTitle)
          if (!title) {
            continue
          }

          const dedupeKey = title.toLowerCase()
          const existingVideo = videosByTitle.get(dedupeKey)

          if (existingVideo) {
            existingVideo.mentionCount += 1
            existingVideo.relatedTopicLabels.add(topic.label)
            existingVideo.relatedProductLabels.add(product.label)
            continue
          }

          videosByTitle.set(dedupeKey, {
            title,
            mentionCount: 1,
            relatedTopicLabels: new Set([topic.label]),
            relatedProductLabels: new Set([product.label]),
          })
        }
      }
    }
  }

  const realVideos = Array.from(videosByTitle.values())
    .sort((left, right) => {
      if (right.mentionCount !== left.mentionCount) {
        return right.mentionCount - left.mentionCount
      }

      return left.title.localeCompare(right.title)
    })
    .map((video, index) =>
      createSupportVideo({
        id: `video-${index + 1}`,
        title: video.title,
        mentionCount: video.mentionCount,
        relatedTopicLabels: Array.from(video.relatedTopicLabels),
        relatedProductLabels: Array.from(video.relatedProductLabels),
        isPlaceholder: false,
        thumbnailPlaceholderSrc: getVideoThumbnailPlaceholderSrc(index),
      })
    )

  const placeholderVideos = SEEDED_PLACEHOLDER_VIDEO_TITLES
    .filter((title) => !videosByTitle.has(title.toLowerCase()))
    .map((title, index) =>
      createSupportVideo({
        id: `video-placeholder-${index + 1}`,
        title,
        mentionCount: 0,
        relatedTopicLabels: [],
        relatedProductLabels: [],
        isPlaceholder: true,
        thumbnailPlaceholderSrc: getVideoThumbnailPlaceholderSrc(realVideos.length + index),
      })
    )

  return [...realVideos, ...placeholderVideos].slice(0, SUPPORT_VIDEO_TARGET_COUNT)
}

function createSupportVideo({
  id,
  title,
  mentionCount,
  relatedTopicLabels,
  relatedProductLabels,
  isPlaceholder,
  thumbnailPlaceholderSrc,
}: {
  id: string
  title: string
  mentionCount: number
  relatedTopicLabels: string[]
  relatedProductLabels: string[]
  isPlaceholder: boolean
  thumbnailPlaceholderSrc?: string
}): SupportVideo {
  const accentLabel = relatedTopicLabels[0] ?? relatedProductLabels[0] ?? "Support"

  return {
    id,
    slug: slugify(title),
    title,
    thumbnailSrc: thumbnailPlaceholderSrc ?? createVideoThumbnailDataUri(title, accentLabel, isPlaceholder, true),
    previewThumbnailSrc: thumbnailPlaceholderSrc ?? createVideoThumbnailDataUri(title, accentLabel, isPlaceholder, false),
    isPlaceholder,
    mentionCount,
    relatedTopicLabels,
    relatedProductLabels,
  }
}

function getVideoThumbnailPlaceholderSrc(index: number) {
  return VIDEO_THUMBNAIL_PLACEHOLDER_SRCS[index % VIDEO_THUMBNAIL_PLACEHOLDER_SRCS.length]
}

function normalizeVideoTitle(value: string) {
  return value
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
}

function createVideoThumbnailDataUri(
  title: string,
  accentLabel: string,
  isPlaceholder: boolean,
  includeText: boolean
) {
  const palette = getVideoPalette(`${title}:${accentLabel}:${isPlaceholder ? "placeholder" : "real"}`)
  const safeTitle = escapeSvgText(title)
  const safeAccentLabel = escapeSvgText(accentLabel.toUpperCase())
  const textMarkup = includeText
    ? `
      <rect x="34" y="34" width="140" height="34" rx="17" fill="rgba(20,20,18,0.16)" />
      <text x="54" y="56" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#fbfbf9">${safeAccentLabel}</text>
      <text x="44" y="214" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#fbfbf9">${safeTitle}</text>
    `
    : ""
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${safeTitle}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palette[0]}" />
          <stop offset="55%" stop-color="${palette[1]}" />
          <stop offset="100%" stop-color="${palette[2]}" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bg)" rx="28" />
      <circle cx="548" cy="88" r="78" fill="rgba(255,255,255,0.16)" />
      <circle cx="126" cy="302" r="116" fill="rgba(255,255,255,0.12)" />
      ${textMarkup}
      <circle cx="564" cy="274" r="42" fill="rgba(17,17,15,0.28)" />
      <polygon points="554,252 554,296 590,274" fill="#fbfbf9" />
    </svg>
  `.trim()

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function getVideoPalette(seed: string) {
  const palettes = [
    ["#5A6B4D", "#A7C19A", "#E6E8DB"],
    ["#445B74", "#7C9AB7", "#DCE5EF"],
    ["#65533B", "#B79E7C", "#EFE4D4"],
    ["#4D5F5A", "#8FB0A8", "#DCE9E4"],
    ["#5C4D67", "#A998C3", "#ECE3F7"],
    ["#6A4C3C", "#C78F78", "#F3E4DA"],
  ] as const

  return palettes[hashString(seed) % palettes.length]
}

function hashString(value: string) {
  let hash = 0

  for (const character of value) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }

  return hash
}

function escapeSvgText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export { getSupportCatalog }
