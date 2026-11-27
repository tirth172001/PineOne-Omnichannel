import { createMockDevices } from "@/lib/support/types"
import type {
  SupportArticle,
  SupportCatalog,
  SupportDevice,
  SupportRouteContext,
  SupportProduct,
  SupportTopic,
} from "@/lib/support/types"
import {
  normalizeSupportSearchText,
  searchSupportFaqs,
  searchSupportTopics,
} from "@/lib/support/search"

type GuideSupportSelection = {
  product: SupportProduct
  topic: SupportTopic
  article: SupportArticle | null
  deviceId: string | null
  hardwareEligible: boolean
}

type GuideSupportTopicGroup = {
  id: string
  label: string
  selections: GuideSupportSelection[]
}

type GuideSupportRoute =
  | { kind: "classification" }
  | { kind: "ticket-status" }
  | { kind: "selection"; selection: GuideSupportSelection }
  | null

const SUPPORT_HELP_PROMPT = "I need help with a support issue"
const HARDWARE_PATTERN = /(terminal|hardware|device|not responding|frozen|printer|battery|sim|network)/
const TICKET_PATTERN = /\b(ticket|case|complaint)\b.*\b(status|update|open|closed|track)\b|\b(status|update|track)\b.*\b(ticket|case|complaint)\b/
const BUSINESS_PATTERN = /\b(sales|revenue|earnings?|performance|compare|analytics|transaction count|payout breakdown)\b/
const AMBIGUOUS_OPERATION_PATTERN = /\b(payment|transaction|settlement|payout|refund|chargeback|dispute|declined|failed)\b/
const SUPPORT_PROBLEM_PATTERN = /\b(pending|declined|failed|cancelled|not working|problem|issue|help|why)\b/

function isExplicitBusinessPrompt(value: string) {
  return BUSINESS_PATTERN.test(normalizeSupportSearchText(value))
}

function isAmbiguousGuideInput(value: string) {
  const normalized = normalizeSupportSearchText(value)
  return AMBIGUOUS_OPERATION_PATTERN.test(normalized) && !isExplicitBusinessPrompt(normalized)
}

function routeGuideSupportInput(
  catalog: SupportCatalog,
  rawInput: string,
  merchantId?: string
): GuideSupportRoute {
  const normalized = normalizeSupportSearchText(rawInput)
  if (!normalized) return null
  if (normalized === normalizeSupportSearchText(SUPPORT_HELP_PROMPT)) {
    return { kind: "classification" }
  }
  if (TICKET_PATTERN.test(normalized)) return { kind: "ticket-status" }
  if (isExplicitBusinessPrompt(normalized)) return null

  const hardwareSelection = findHardwareSelection(catalog.products, merchantId)
  if (hardwareSelection && HARDWARE_PATTERN.test(normalized)) {
    return { kind: "selection", selection: hardwareSelection }
  }

  const faqResult = searchSupportFaqs(catalog.products, rawInput)[0]
  if (faqResult) {
    return {
      kind: "selection",
      selection: createSelection(faqResult.product, faqResult.topic, faqResult.article, merchantId),
    }
  }

  const topicResult = searchSupportTopics(catalog.products, rawInput)[0]
  if (topicResult) {
    return {
      kind: "selection",
      selection: createSelection(
        topicResult.product,
        topicResult.topic,
        topicResult.topic.articles[0] ?? null,
        merchantId
      ),
    }
  }

  if (SUPPORT_PROBLEM_PATTERN.test(normalized)) {
    const keyword = normalized.includes("refund")
      ? "refund"
      : normalized.includes("settlement") || normalized.includes("payout") || normalized.includes("utr")
        ? "settlement"
        : normalized.includes("upi")
          ? "upi"
          : normalized.includes("transaction") || normalized.includes("payment")
            ? "payment"
            : null
    const topicMatch = keyword
      ? catalog.products.flatMap((product) => product.topics.map((topic) => ({ product, topic }))).find(({ topic }) =>
          normalizeSupportSearchText(`${topic.label} ${topic.articles.map((article) => article.question).join(" ")}`).includes(keyword)
        )
      : null
    if (topicMatch) {
      return {
        kind: "selection",
        selection: createSelection(
          topicMatch.product,
          topicMatch.topic,
          topicMatch.topic.articles[0] ?? null,
          merchantId
        ),
      }
    }
  }

  return null
}

/**
 * Converts the route information carried by Support CTAs into the exact
 * catalog selection that Guide needs for a ticket review or diagnostic flow.
 */
function resolveGuideSupportRouteContext(
  catalog: SupportCatalog,
  routeContext: SupportRouteContext | null | undefined,
  merchantId?: string
): GuideSupportSelection | null {
  if (!routeContext) return null

  const productIdByRouteProduct: Partial<Record<NonNullable<SupportRouteContext["product"]>, string>> = {
    pine_checkout: "pine-checkout",
    upi: "upi",
    dcc: "dcc-dynamic-currency-conversion",
    vas: "vas-value-added-services",
    growthhub: "growthhub",
    training: "training-requests",
  }
  const productId =
    routeContext.device_model ??
    (routeContext.product === "offline_device"
      ? undefined
      : routeContext.product
        ? productIdByRouteProduct[routeContext.product]
        : undefined)
  const product =
    catalog.products.find((candidate) => candidate.id === productId) ??
    (routeContext.product === "offline_device"
      ? catalog.products.find((candidate) => candidate.isOfflineDevice)
      : undefined)

  if (!product) return null

  const topic = routeContext.topic
    ? product.topics.find((candidate) => candidate.slug === routeContext.topic)
    : product.topics[0]
  if (!topic) return null

  const article = routeContext.faq
    ? topic.articles.find((candidate) => candidate.slug === routeContext.faq) ?? null
    : topic.articles[0] ?? null
  const selection = createSelection(product, topic, article, merchantId)

  return {
    ...selection,
    deviceId: routeContext.device_id ?? selection.deviceId,
  }
}

function buildGuideSupportTopicGroups(
  catalog: SupportCatalog,
  merchantId?: string
): GuideSupportTopicGroup[] {
  const groups = new Map<string, GuideSupportSelection[]>()
  for (const product of catalog.products) {
    for (const topic of product.topics) {
      const selections = groups.get(topic.label) ?? []
      for (const article of topic.articles) {
        selections.push(createSelection(product, topic, article, merchantId))
      }
      if (topic.articles.length === 0) {
        selections.push(createSelection(product, topic, null, merchantId))
      }
      groups.set(topic.label, selections)
    }
  }

  return Array.from(groups.entries()).map(([label, selections]) => ({
    id: `guide-support-${normalizeSupportSearchText(label).replace(/\s+/g, "-")}`,
    label,
    selections,
  }))
}

function buildGuideSupportResponse(selection: GuideSupportSelection) {
  const guidance = selection.article
    ? extractArticleGuidance(selection.article.answerMarkdown)
    : { intro: [], steps: [] }
  const intro = guidance.intro.slice(0, 2).join(" ") ||
    `I’ve classified this under **${selection.topic.label}** for **${selection.product.label}**.`
  const steps = guidance.steps.slice(0, 3)
  const nextSteps = steps.length
    ? steps.map((step, index) => `${index + 1}. ${step}`).join("\n")
    : "1. Share a few more details about what happened.\n2. I’ll keep this support topic attached to the conversation."

  return `${intro}\n\nTry this next:\n${nextSteps}${selection.hardwareEligible ? "\n\nI can also run a device check or prepare a ticket if the issue continues." : "\n\nIf this does not solve it, I can help you raise a support ticket."}`
}

function getGuideSupportDevices(selection: GuideSupportSelection, merchantId?: string): SupportDevice[] {
  return selection.product.isOfflineDevice
    ? createMockDevices(merchantId, selection.product.id)
    : []
}

function createSelection(
  product: SupportProduct,
  topic: SupportTopic,
  article: SupportArticle | null,
  merchantId?: string
): GuideSupportSelection {
  return {
    product,
    topic,
    article,
    deviceId: product.isOfflineDevice
      ? (createMockDevices(merchantId, product.id)[0]?.id ?? null)
      : null,
    hardwareEligible: topic.slug === "terminal-and-hardware-issues" || Boolean(article?.deviceCheck),
  }
}

function findHardwareSelection(products: SupportProduct[], merchantId?: string) {
  const product = products.find((candidate) => candidate.id === "touch") ?? products.find((candidate) => candidate.isOfflineDevice)
  const topic = product?.topics.find((candidate) => candidate.slug === "terminal-and-hardware-issues")
  if (!product || !topic) return null
  const article = topic.articles.find((candidate) => candidate.slug === "pos-terminal-not-responding-during-a-transaction") ?? topic.articles.find((candidate) => candidate.deviceCheck) ?? topic.articles[0] ?? null
  return createSelection(product, topic, article, merchantId)
}

function extractArticleGuidance(markdown: string) {
  const intro: string[] = []
  const steps: string[] = []
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line === "---" || line === "**Answer**" || line.startsWith("**Tagged video:**") || line.startsWith("**Device check:**")) continue
    const cleaned = line.replace(/[*_`]/g, "").trim()
    if (!cleaned) continue
    if (/^\d+\.\s+/.test(cleaned) || /^[-*]\s+/.test(cleaned)) {
      steps.push(cleaned.replace(/^\d+\.\s+/, "").replace(/^[-*]\s+/, ""))
    } else if (intro.length < 3) {
      intro.push(cleaned)
    }
  }
  return { intro, steps }
}

export type { GuideSupportRoute, GuideSupportSelection, GuideSupportTopicGroup }
export {
  SUPPORT_HELP_PROMPT,
  buildGuideSupportResponse,
  buildGuideSupportTopicGroups,
  getGuideSupportDevices,
  isAmbiguousGuideInput,
  isExplicitBusinessPrompt,
  resolveGuideSupportRouteContext,
  routeGuideSupportInput,
}
