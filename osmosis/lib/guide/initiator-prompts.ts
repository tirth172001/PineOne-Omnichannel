import type { SupportRouteContext } from "@/lib/support/types"
import { SUPPORT_HELP_PROMPT } from "@/lib/support/guide-router"

type GuidePromptDomain = "business" | "support"
type GuideSurface =
  | "home"
  | "payments-transactions"
  | "payments-settlements"
  | "payments-refunds"
  | "support"
  | "support-search"
  | "support-videos"
  | "support-issues"
  | "guide-tasks"

type GuideLaunchContext = {
  surface: GuideSurface
  source: "fab" | "page-action" | "support-cta" | "legacy-url"
  focus: GuidePromptDomain
  routeContext?: SupportRouteContext | null
  /** Human-readable context from the launching Support surface. */
  entryLabel?: string
  /** Indicates that the launcher is asking to prepare a new Support ticket. */
  ticketIntent?: boolean
  ticketForm?: boolean
  /** An existing Support ticket to open in status mode. */
  ticketReference?: string | null
}

type GuideInitiatorPrompt = {
  id: string
  domain: GuidePromptDomain
  label: string
  prompt: string
}

type GuidePromptGroups = Array<{
  domain: GuidePromptDomain
  label: "Business" | "Support"
  prompts: GuideInitiatorPrompt[]
}>

const prompt = (
  id: string,
  domain: GuidePromptDomain,
  value: string
): GuideInitiatorPrompt => ({ id, domain, label: value, prompt: value })

const SETS: Record<GuideSurface, Record<GuidePromptDomain, GuideInitiatorPrompt[]>> = {
  home: {
    business: [prompt("home-sales", "business", "What's my total sales today?"), prompt("home-failed", "business", "How many transactions failed today?"), prompt("home-performance", "business", "How is my business performing today?")],
    support: [prompt("home-settlement-card", "support", "Why is my settlements card empty?"), prompt("home-reports", "support", "How do I add pinned reports?"), prompt("home-transactions", "support", "Where can I see transaction details?")],
  },
  "payments-transactions": {
    business: [prompt("txn-failed", "business", "Show me all failed transactions today"), prompt("txn-id", "business", "Find transaction by Transaction ID"), prompt("txn-store", "business", "Which store had most transactions?")],
    support: [prompt("txn-session", "support", "What does Session Expired status mean?"), prompt("txn-download", "support", "How do I download this report?"), prompt("txn-cancelled", "support", "Why did my transaction get cancelled?")],
  },
  "payments-settlements": {
    business: [prompt("settle-total", "business", "What's my total payout this week?"), prompt("settle-store", "business", "Show settlements for a specific store"), prompt("settle-utr", "business", "Give me a payout breakdown by UTR")],
    support: [prompt("settle-match", "support", "Why don't my settlement numbers match?"), prompt("settle-rest", "support", "Where's the rest of my payout?"), prompt("settle-utr-help", "support", "What does UTR mean here?")],
  },
  "payments-refunds": {
    business: [prompt("refund-week", "business", "Show refunds issued this week"), prompt("refund-store", "business", "Which store has the highest refund value?"), prompt("refund-rate", "business", "What is my refund rate this month?")],
    support: [prompt("refund-pending", "support", "Why is a refund still pending?"), prompt("refund-issue", "support", "How do I issue a refund?"), prompt("refund-declined", "support", "Why was a refund declined?")],
  },
  support: {
    business: [prompt("support-sales", "business", "What's my total sales today?"), prompt("support-performance", "business", "How is my business performing?"), prompt("support-settlement", "business", "Show today's settlement status")],
    support: [prompt("support-mpr", "support", "I need my MPR report"), prompt("support-rolls", "support", "I need paper rolls for my terminal"), prompt("support-terminal", "support", "I need terminal support right now")],
  },
  "support-search": {
    business: [prompt("search-sales", "business", "What's my total sales today?"), prompt("search-performance", "business", "How is my business performing?"), prompt("search-settlement", "business", "Show today's settlement status")],
    support: [prompt("search-answer", "support", "Help me find an answer"), prompt("search-terminal", "support", "I need terminal support right now"), prompt("search-ticket", "support", "Check an existing support ticket")],
  },
  "support-videos": {
    business: [prompt("videos-sales", "business", "What's my total sales today?"), prompt("videos-performance", "business", "How is my business performing?"), prompt("videos-settlement", "business", "Show today's settlement status")],
    support: [prompt("videos-terminal", "support", "Show a terminal troubleshooting video"), prompt("videos-reset", "support", "Find a guide to reset my device"), prompt("videos-payment", "support", "Show videos for payment issues")],
  },
  "support-issues": {
    business: [prompt("issues-sales", "business", "What's my total sales today?"), prompt("issues-performance", "business", "How is my business performing?"), prompt("issues-settlement", "business", "Show today's settlement status")],
    support: [prompt("issues-status", "support", "Check my ticket status"), prompt("issues-update", "support", "Help me understand a ticket update"), prompt("issues-create", "support", "I need to raise an issue")],
  },
  "guide-tasks": {
    business: [prompt("guide-value", "business", "What is my total payment value today?"), prompt("guide-average", "business", "What is my average daily transaction count?"), prompt("guide-settlement", "business", "Share a breakdown of my last settlement")],
    support: [prompt("guide-help", "support", "What can Guide help me with?"), prompt("guide-support", "support", "How does Guide handle a support ticket?"), prompt("guide-schedule", "support", "How do I schedule a recurring task?")],
  },
}

const DEFAULT_GUIDE_LAUNCH_CONTEXT: GuideLaunchContext = { surface: "home", source: "fab", focus: "business" }

function getGuidePromptGroups(context: GuideLaunchContext = DEFAULT_GUIDE_LAUNCH_CONTEXT): GuidePromptGroups {
  const set = SETS[context.surface] ?? SETS.home
  const order: GuidePromptDomain[] = context.focus === "support" ? ["support", "business"] : ["business", "support"]
  return order.map((domain) => ({
    domain,
    label: domain === "business" ? "Business" : "Support",
    prompts:
      domain === "support"
        ? [prompt("guide-support-help", "support", SUPPORT_HELP_PROMPT), ...set[domain]]
        : set[domain],
  }))
}

export type { GuideInitiatorPrompt, GuideLaunchContext, GuidePromptDomain, GuideSurface }
export { DEFAULT_GUIDE_LAUNCH_CONTEXT, getGuidePromptGroups }
