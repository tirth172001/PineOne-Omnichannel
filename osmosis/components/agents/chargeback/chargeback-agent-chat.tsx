"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"

import {
  AgentChatShell,
  type AgentChatEntry,
  type AgentChatEyebrowTone,
} from "@/components/agents/agent-chat-shell"
import {
  AgentMenu,
  NewChargebackNotification,
  PendingButton,
  PendingList,
  SessionHistory,
  type ChatTopic,
} from "@/components/agents/chargeback/chargeback-chat-chrome"
import {
  InboxConsentDialog,
  GmailMark,
  LetterPanel,
  LetterSendFooter,
  type LetterStatus,
} from "@/components/agents/chargeback/chargeback-cards"
import { AgentActivityPanel } from "@/components/agents/operations/agent-activity-panel"
import { AgentNotSetUp, PausedBanner } from "@/components/agents/operations/agent-manage"
import {
  markArrived,
  recordAudit,
  setAgentConnected,
  useInstalledAgent,
} from "@/components/agents/operations/agent-state-store"
import { resolveApprovals } from "@/components/agents/operations/approvals-store"
import { Button } from "@/components/ui/button"
import { OutputExpandContext, OutputFullscreen, OutputRenderer } from "@/components/outputs/output-renderer"
import {
  approvalBlock,
  customerEmailQuote,
  evidenceList,
  insightsOutput,
  letterDocument,
  openCasesTable,
  refundPolicyCard,
  similarCasesStat,
  submittedStatus,
} from "@/lib/agents/chargeback-outputs"
import type { AgentOutput, OutputBlock, OutputEvent, OutputEventHandler } from "@/lib/outputs/types"
import { getMarketplaceAgent } from "@/lib/agents/catalog"
import { Maximize } from "reicon-react"
import { adaptIcon } from "@/lib/reicon"
import {
  CASE_APP_ORDER,
  CASE_STORE_BANDRA,
  CASE_STORE_KORAMANGALA,
  CHARGEBACK_AGENT,
  CHARGEBACK_DEMO_MERCHANT,
  CONNECTORS,
  ONBOARDING_STEPS,
  getRebuttalLetter,
  type ConnectorId,
  type EvidenceItem,
} from "@/lib/agents/chargeback-agent"

// Scripted Chargeback agent conversation. It follows the five flows in the
// "Chargeback Chat v4" design: a case handled end to end (A), first-time setup
// with connected tools (B), asking about open cases (C), a deadline reminder
// (D) and monthly results (E).
//
// The chat is the agent's home once it's set up: it opens with what's
// waiting on the merchant, topics split into sessions on their own (no New
// chat), and the audit log and settings sit behind the header menu.
//
// Each agent message names a card; `cardOutput` turns it into output blocks
// for the shared output library, using the current session state.

type CardSpec =
  | { kind: "slip" }
  | { kind: "pinelabs" }
  | { kind: "evidence"; caseKey: "store" | "order" | "bandra" }
  | { kind: "letter"; letter: "store" | "order" }
  | { kind: "approve" }
  | { kind: "success"; line: string }
  | { kind: "stats" }
  | { kind: "onboarding" }
  | { kind: "inbox" }
  | { kind: "quote" }
  | { kind: "sign" }
  | { kind: "cases" }
  | { kind: "policy" }
  | { kind: "insights" }
  | { kind: "pending" }
  | { kind: "outcome"; caseId: string; amount: string }

type ChatMessage = {
  id: string
  role: "user" | "agent" | "divider"
  text?: string
  eyebrow?: { label: string; tone: AgentChatEyebrowTone }
  card?: CardSpec
  textAfter?: string
  chips?: string[]
}

type Session = {
  confirmedStore: boolean
  approvedStore: boolean
  onboardingStarted: boolean
  onboardingStep: number
  onboardingDone: boolean
  skipped: string[]
  connected: Set<ConnectorId>
  connecting: ConnectorId | null
  awaitingInbox: boolean
  /** Why connecting tools started: a case that needs them, or first setup. */
  onboardingContext: "order" | "setup"
  inboxSkipped: boolean
  signature: string | null
  confirmedOrder: boolean
  approvedOrder: boolean
}

type Step = {
  label?: string
  delay: number
  message?: Omit<ChatMessage, "id" | "role"> & { id?: string }
  run?: () => void
}

const INBOX_CONNECTORS: ConnectorId[] = ["gmail", "outlook", "intercom", "freshdesk", "zendesk", "whatsapp"]

const STARTER_PROMPTS = [
  "Review new chargeback CB-24116",
  "Any new cases?",
  "What’s due this week?",
  "How many cases did we win last month?",
  "Set up evidence sources",
]

// Pending actions mapped to the prompt that opens their flow in the chat.
const ACTION_PROMPTS: Record<string, string> = {
  "ap-cb-24116": "Review new chargeback CB-24116",
  "ap-cb-24118": "Review CB-24118",
  "ap-cb-24119": "What’s due this week?",
}

// Stands in for the LLM classifier that splits the conversation into
// sessions: a new topic starts a new heading here and in the history.
function topicFor(raw: string): { label: string; actionId?: string } | null {
  const text = raw.toLowerCase().replace(/[’‘]/g, "'")
  if (/skip ahead|30 days/.test(text)) return { label: "A month later · The bank’s decision" }
  if (/cb-24116|new chargeback|not recogni/.test(text)) return { label: "CB-24116 · Koramangala store", actionId: "ap-cb-24116" }
  if (/cb-24118/.test(text)) return { label: "CB-24118 · Bandra store", actionId: "ap-cb-24118" }
  if (/cb-24119|due|deadline/.test(text)) return { label: "CB-24119 · refund policy", actionId: "ap-cb-24119" }
  if (/cb-24117|set up|evidence source|connect/.test(text)) return { label: "CB-24117 · app order and tool setup" }
  if (/win|won|recover|last month|september|lose|lost|compare|august/.test(text)) return { label: "Monthly results" }
  if (/new cases|open cases|show these|next case/.test(text)) return { label: "Open cases" }
  return null
}

const MaximizeIcon = adaptIcon(Maximize)

const OPENING: ChatMessage = {
  id: "cb-opening",
  role: "agent",
  text: "Welcome back 👋 Here’s what’s waiting on you. Pick one and I’ll take you to it.",
  card: { kind: "pending" },
  chips: ["Any new cases?", "How many cases did we win last month?", "Set up evidence sources"],
}

// After setup the chat starts clean: a welcome, then connecting tools. The
// first case arrives as a notification once that's done.
const FRESH_OPENING: ChatMessage = {
  id: "cb-opening",
  role: "agent",
  text: "Hi 👋 I’m set up for GD Electronics and can already see your Pine Labs payments. To win more cases I also need your courier, accounting and support tools. It takes 3 quick steps; everything is read only.",
  card: { kind: "onboarding" },
}

type SideView = { kind: "output"; output: AgentOutput; onAction?: OutputEventHandler } | { kind: "activity" }

function createSession(): Session {
  return {
    onboardingContext: "order",
    confirmedStore: false,
    approvedStore: false,
    onboardingStarted: false,
    onboardingStep: 1,
    onboardingDone: false,
    skipped: [],
    connected: new Set(),
    connecting: null,
    awaitingInbox: false,
    inboxSkipped: false,
    signature: null,
    confirmedOrder: false,
    approvedOrder: false,
  }
}

function getInboxSource(connected: Set<ConnectorId>) {
  return INBOX_CONNECTORS.find((id) => connected.has(id)) ?? null
}

function isDesktop() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches
}

function ChargebackAgentChat() {
  const installed = useInstalledAgent(CHARGEBACK_AGENT.id)
  const agent = getMarketplaceAgent(CHARGEBACK_AGENT.id)
  if (!installed && agent) {
    return (
      <div className="flex h-full items-center justify-center">
        <AgentNotSetUp agent={agent} />
      </div>
    )
  }
  return (
    <ChargebackConversation
      paused={installed?.status === "Paused"}
      fresh={Boolean(installed?.fresh)}
      initialConnected={installed?.connected ?? []}
    />
  )
}

function ChargebackConversation({
  paused,
  fresh,
  initialConnected,
}: {
  paused: boolean
  /** Just set up: start clean, connect tools, then the first case arrives. */
  fresh: boolean
  initialConnected: string[]
}) {
  // Sample cases always belong to the demo merchant so the story stays
  // consistent whichever profile is signed in.
  const merchantName = CHARGEBACK_DEMO_MERCHANT.name
  const merchantLogo = CHARGEBACK_DEMO_MERCHANT.logo

  const [messages, setMessages] = React.useState<ChatMessage[]>(() => [fresh ? FRESH_OPENING : OPENING])
  const [notifying, setNotifying] = React.useState(false)
  const [thinkingLabel, setThinkingLabel] = React.useState<string | null>(null)
  const [session, setSessionState] = React.useState<Session>(() =>
    fresh
      ? {
          ...createSession(),
          onboardingStarted: true,
          onboardingContext: "setup",
          // Tools connected earlier (in this chat or Manage agent) stay connected.
          connected: new Set(initialConnected.filter((id): id is ConnectorId => id in CONNECTORS)),
        }
      : createSession()
  )
  const [panel, setPanel] = React.useState<"store" | "order" | null>(null)
  const [consentPurpose, setConsentPurpose] = React.useState<"onboarding" | "inbox" | null>(null)
  const [sideView, setSideView] = React.useState<SideView | null>(null)
  const [fullscreen, setFullscreen] = React.useState<SideView | null>(null)
  const [topics, setTopics] = React.useState<ChatTopic[]>([])
  const [highlightId, setHighlightId] = React.useState<string | null>(null)
  const topicRef = React.useRef<string | null>(null)
  // Where each pending action's thread starts, to scroll back to it.
  const anchorsRef = React.useRef(new Map<string, string>())

  const sessionRef = React.useRef(session)
  const timersRef = React.useRef<number[]>([])
  const continuationsRef = React.useRef(new Map<string, () => void>())
  const idRef = React.useRef(0)

  const nextId = React.useCallback(() => {
    idRef.current += 1
    return `cb-${idRef.current}`
  }, [])

  const updateSession = React.useCallback((patch: (current: Session) => Partial<Session>) => {
    sessionRef.current = { ...sessionRef.current, ...patch(sessionRef.current) }
    setSessionState(sessionRef.current)
  }, [])

  const later = React.useCallback((ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(fn, ms))
  }, [])

  React.useEffect(() => {
    const timers = timersRef.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const appendAgent = React.useCallback(
    (message: Omit<ChatMessage, "id" | "role"> & { id?: string }) => {
      const id = message.id ?? nextId()
      setMessages((current) => [...current, { ...message, id, role: "agent" }])
    },
    [nextId]
  )

  // Plays agent steps in order: show the thinking marker, wait, then post.
  const play = React.useCallback(
    (steps: Step[]) => {
      let at = 0
      for (const step of steps) {
        if (step.label) {
          const label = step.label
          later(at, () => setThinkingLabel(label))
        }
        at += step.delay
        later(at, () => {
          setThinkingLabel(null)
          if (step.message) appendAgent(step.message)
          step.run?.()
        })
        at += 150
      }
    },
    [appendAgent, later]
  )

  const openLetter = React.useCallback((letter: "store" | "order") => {
    setSideView(null)
    setPanel(letter)
  }, [])

  const openPanelOnDesktop = React.useCallback(
    (letter: "store" | "order") => {
      if (isDesktop()) openLetter(letter)
    },
    [openLetter]
  )

  // Flow A: card-present chargeback, Pine Labs data plus connected tools.
  const startStoreCase = React.useCallback(() => {
    const evidenceId = nextId()
    continuationsRef.current.set(evidenceId, () =>
      play([
        {
          label: "Drafting the rebuttal",
          delay: 1100,
          message: {
            text: "I’ve drafted the rebuttal and attached all 6 documents.",
            card: { kind: "letter", letter: "store" },
          },
          run: () => openPanelOnDesktop("store"),
        },
        { delay: 500, message: { card: { kind: "approve" } } },
      ])
    )
    play([
      {
        label: "Checking the new chargeback",
        delay: 900,
        message: {
          eyebrow: { label: "New chargeback", tone: "red" },
          text: "Hi 👋 A chargeback of **₹4,299** was raised today on a card payment at your Koramangala store. The cardholder says they don’t recognise it.\n\nGood news: I’ve already handled it using your Pine Labs data, Zoho Books and Intercom. All I need from you is approval.",
        },
      },
      { label: "Pulling the chargeslip", delay: 900, message: { card: { kind: "slip" } } },
      {
        label: "Collecting evidence",
        delay: 700,
        message: { id: evidenceId, card: { kind: "evidence", caseKey: "store" } },
      },
    ])
  }, [nextId, openPanelOnDesktop, play])

  const approveStoreCase = React.useCallback(() => {
    if (sessionRef.current.approvedStore || !sessionRef.current.confirmedStore) return
    updateSession(() => ({ approvedStore: true }))
    resolveApprovals(["ap-cb-24116"])
    play([
      {
        label: "Submitting to the bank",
        delay: 1200,
        message: { card: { kind: "success", line: CASE_STORE_KORAMANGALA.submittedLine } },
        run: () => setPanel(null),
      },
      {
        label: "Looking for similar cases",
        delay: 900,
        message: { card: { kind: "stats" }, chips: ["Skip ahead 30 days", "Show these cases", "Done"] },
      },
    ])
  }, [play, updateSession])

  // Flow B: online order where the agent asks to connect tools.
  const postOrderLetter = React.useCallback(() => {
    const count = sessionRef.current.inboxSkipped ? 4 : 5
    play([
      {
        label: "Drafting the rebuttal",
        delay: 1100,
        message: {
          text: `I’ve drafted the rebuttal letter and attached all ${count} documents. Please review.`,
          card: { kind: "letter", letter: "order" },
          chips: ["Looks good, sign it", "Edit letter"],
        },
        run: () => openPanelOnDesktop("order"),
      },
    ])
  }, [openPanelOnDesktop, play])

  const postCustomerEmail = React.useCallback(() => {
    play([
      {
        label: "Searching customer emails",
        delay: 1300,
        message: {
          text: "Found one. On 30 Sep the customer wrote:",
          card: { kind: "quote" },
          textAfter: "That confirms they received it.\n\nEvidence complete: **5 of 5.**",
        },
        run: postOrderLetter,
      },
    ])
  }, [play, postOrderLetter])

  const collectOrderEvidence = React.useCallback(
    (intro: string) => {
      const evidenceId = nextId()
      continuationsRef.current.set(evidenceId, () => {
        if (getInboxSource(sessionRef.current.connected)) {
          postCustomerEmail()
          return
        }
        updateSession(() => ({ awaitingInbox: true }))
        play([
          {
            label: "Checking what’s missing",
            delay: 700,
            message: {
              eyebrow: { label: "Missing evidence", tone: "amber" },
              text: `Banks give extra weight to messages from the customer after delivery. Can I check your support inbox for emails from this customer?\n\nI’ll only read emails about order ${CASE_APP_ORDER.order}.`,
              card: { kind: "inbox" },
            },
          },
        ])
      })
      play([
        {
          label: "Collecting evidence",
          delay: 900,
          message: { id: evidenceId, text: intro, card: { kind: "evidence", caseKey: "order" } },
        },
      ])
    },
    [nextId, play, postCustomerEmail, updateSession]
  )

  const startOrderCase = React.useCallback(() => {
    if (sessionRef.current.onboardingDone) {
      collectOrderEvidence(
        `Your tools are already connected. Collecting evidence for ${CASE_APP_ORDER.id} now…`
      )
      return
    }
    play([
      {
        label: "Checking the new chargeback",
        delay: 900,
        message: {
          eyebrow: { label: "New chargeback", tone: "red" },
          text: `Hi 👋 A new chargeback of **${CASE_APP_ORDER.amount}** was raised today on order ${CASE_APP_ORDER.order} (${CASE_APP_ORDER.product}). Reason: **${CASE_APP_ORDER.reason}**, due **${CASE_APP_ORDER.due}**.\n\nI can collect the evidence, draft the rebuttal and submit it for you. These are the tools I use for an online order:`,
          card: { kind: "pinelabs" },
          textAfter: "Pine Labs is already connected. To find the rest of the evidence, connect your courier, accounting and support tools. It takes 3 quick steps.",
          chips: ["Let’s do it", "Not now"],
        },
      },
    ])
  }, [collectOrderEvidence, play])

  const startOnboarding = React.useCallback(() => {
    if (sessionRef.current.onboardingStarted) {
      play([{ delay: 500, message: { text: "Setup is already in progress above. Connect a tool or skip the step to carry on." } }])
      return
    }
    updateSession(() => ({ onboardingStarted: true }))
    play([
      {
        delay: 600,
        message: {
          text: "Great. Connect what you use, or skip anything you don’t. Everything is read only.",
          card: { kind: "onboarding" },
        },
      },
    ])
  }, [play, updateSession])

  const finishConnect = React.useCallback(
    (id: ConnectorId, delay: number) => {
      updateSession(() => ({ connecting: id }))
      later(delay, () => {
        updateSession((current) => ({
          connecting: null,
          connected: new Set([...current.connected, id]),
        }))
        // Remembered for the agent, so Manage agent → Connections agrees.
        setAgentConnected(CHARGEBACK_AGENT.id, id, CONNECTORS[id].name, true)
        if (sessionRef.current.awaitingInbox && INBOX_CONNECTORS.includes(id)) {
          updateSession(() => ({ awaitingInbox: false }))
          postCustomerEmail()
        }
      })
    },
    [later, postCustomerEmail, updateSession]
  )

  const handleConnect = React.useCallback(
    (id: ConnectorId, purpose: "onboarding" | "inbox") => {
      if (sessionRef.current.connecting) return
      if (id === "gmail") {
        setConsentPurpose(purpose)
        return
      }
      finishConnect(id, 800)
    },
    [finishConnect]
  )

  const advanceOnboarding = React.useCallback(
    (skip: boolean) => {
      const current = sessionRef.current
      if (current.onboardingDone) return
      const step = ONBOARDING_STEPS[current.onboardingStep - 1]
      const skipped = skip ? [...current.skipped, step.name] : current.skipped
      const isLastStep = current.onboardingStep >= ONBOARDING_STEPS.length
      updateSession(() => ({
        skipped,
        onboardingStep: isLastStep ? current.onboardingStep : current.onboardingStep + 1,
        onboardingDone: isLastStep,
      }))
      if (isLastStep && current.onboardingContext === "setup") {
        play([
          {
            delay: 600,
            message: {
              text: "All set. I’ll keep an eye on your payments and message you the moment a chargeback comes in. You don’t need to keep this open.",
            },
          },
        ])
        // The first case "arrives" a few seconds later, as a notification.
        later(4000, () => {
          markArrived(CHARGEBACK_AGENT.id, "ap-cb-24116")
          setNotifying(true)
        })
        return
      }
      if (isLastStep) {
        collectOrderEvidence(`All set. Collecting evidence for ${CASE_APP_ORDER.id} now…`)
      }
    },
    [collectOrderEvidence, later, play, updateSession]
  )

  const skipInbox = React.useCallback(() => {
    if (!sessionRef.current.awaitingInbox) return
    updateSession(() => ({ awaitingInbox: false, inboxSkipped: true }))
    play([
      {
        delay: 600,
        message: {
          text: "Okay. I’ll go ahead with 4 of 5 documents. Customer messages make a case stronger, so I’ll ask again if the bank pushes back.",
        },
        run: postOrderLetter,
      },
    ])
  }, [play, postOrderLetter, updateSession])

  const showSignature = React.useCallback(() => {
    play([
      {
        delay: 500,
        message: { card: { kind: "sign" } },
        run: () => openPanelOnDesktop("order"),
      },
    ])
  }, [openPanelOnDesktop, play])

  const approveOrderCase = React.useCallback(() => {
    const current = sessionRef.current
    if (current.approvedOrder || !current.signature || !current.confirmedOrder) return
    updateSession(() => ({ approvedOrder: true }))
    play([
      {
        label: "Submitting to the bank",
        delay: 1200,
        message: {
          card: { kind: "success", line: CASE_APP_ORDER.submittedLine },
          chips: ["Skip ahead 30 days", "Next case", "Done"],
        },
        run: () => setPanel(null),
      },
    ])
  }, [play, updateSession])

  // Flow C: open cases.
  const showCases = React.useCallback(() => {
    play([
      {
        label: "Checking your cases",
        delay: 1000,
        message: {
          text: `You have 3 open cases worth ₹9,997. ${CASE_APP_ORDER.id} is due first, on ${CASE_APP_ORDER.due}.`,
          card: { kind: "cases" },
          chips: [
            `Open ${CASE_APP_ORDER.id}`,
            `Review ${CASE_STORE_BANDRA.id}`,
            `Review ${CASE_STORE_KORAMANGALA.id}`,
          ],
        },
      },
    ])
  }, [play])

  const reviewBandraCase = React.useCallback(() => {
    const evidenceId = nextId()
    continuationsRef.current.set(evidenceId, () =>
      play([
        {
          delay: 400,
          message: {
            text: `Evidence complete. ${CASE_STORE_BANDRA.id} is ready for your review.`,
            chips: [`Approve and submit ${CASE_STORE_BANDRA.id}`, `Open ${CASE_APP_ORDER.id}`],
          },
        },
      ])
    )
    play([
      {
        label: "Collecting evidence",
        delay: 800,
        message: {
          id: evidenceId,
          text: "This was a store payment, so all the evidence comes from Pine Labs.",
          card: { kind: "evidence", caseKey: "bandra" },
        },
      },
    ])
  }, [nextId, play])

  const reply = React.useCallback(
    (text: string, chips?: string[], label = "Thinking", delay = 800) =>
      play([{ label, delay, message: { text, chips } }]),
    [play]
  )

  const route = React.useCallback(
    (raw: string) => {
      const text = raw.toLowerCase().replace(/[’‘]/g, "'").trim()

      if (/cb-24116|new chargeback|not recogni/.test(text)) {
        if (sessionRef.current.approvedStore) {
          return reply(
            `${CASE_STORE_KORAMANGALA.id} is already submitted. The bank usually decides within 30 to 45 days. I’ll tell you as soon as it does.`,
            ["Any new cases?"]
          )
        }
        return startStoreCase()
      }
      if (/let'?s do it/.test(text)) return startOnboarding()
      if (/^not now/.test(text)) {
        return reply(
          `No problem. ${CASE_APP_ORDER.id} is due ${CASE_APP_ORDER.due}. I’ll remind you two days before.`,
          ["Any new cases?"]
        )
      }
      if (/sign it|looks good/.test(text)) return showSignature()
      if (/edit letter/.test(text)) {
        openLetter("order")
        return reply(
          "The letter is open on the side. Tell me what to change and I’ll redraft it.",
          ["Looks good, sign it"]
        )
      }
      if (/use this policy/.test(text)) {
        resolveApprovals(["ap-cb-24119"])
        return reply("Added your refund policy and submitted the rebuttal for CB-24119 to HDFC Bank.", ["Any new cases?"])
      }
      if (/approve and submit cb-24118/.test(text)) {
        resolveApprovals(["ap-cb-24118"])
        return reply(
          `Submitted. The rebuttal for ${CASE_STORE_BANDRA.id} is with HDFC Bank; they usually decide within 30 to 45 days.`,
          ["Any new cases?"],
          "Submitting to the bank",
          1100
        )
      }
      if (/upload policy/.test(text)) {
        return reply("Sure. Attach your policy with the + button below. A PDF, JPG or PNG works.")
      }
      if (/remind me/.test(text)) {
        return reply("Done. I’ll remind you at 8 pm tonight. CB-24119 is due tomorrow.")
      }
      if (/why did we lose|lost/.test(text)) {
        return reply(
          "3 of the 4 lost cases were **Product not received** disputes on app orders. I couldn’t attach proof of delivery because no courier was connected.\n\nThe fourth was a **Not as described** case submitted without a refund policy.\n\nConnecting your courier and adding your policy would likely have won 3 of them.",
          ["Set up evidence sources", "Compare with August"],
          "Reviewing lost cases",
          1100
        )
      }
      if (/compare|august/.test(text)) {
        return reply(
          "September was better than August.\n\n- **Cases:** 18, up from 14\n- **Won:** 12, up from 8\n- **Win rate:** 75%, up from 62%\n- **Recovered:** ₹41,860, up from ₹27,300",
          ["Why did we lose 4?"],
          "Comparing months",
          1000
        )
      }
      if (/cb-24118/.test(text)) return reviewBandraCase()
      if (/cb-24117|set up|evidence source|connect/.test(text)) {
        if (sessionRef.current.approvedOrder) {
          return reply(
            `${CASE_APP_ORDER.id} is already submitted, and your tools stay connected for future cases.`,
            ["Any new cases?"]
          )
        }
        return startOrderCase()
      }
      if (/cb-24119|due|deadline|remind/.test(text)) {
        return play([
          {
            label: "Checking deadlines",
            delay: 900,
            message: {
              eyebrow: { label: "Deadline reminder", tone: "red" },
              text: "**CB-24119 is due tomorrow** · ₹1,299 · Not as described\n\nI need your return and refund policy. I found it on your website. Use this one?",
              card: { kind: "policy" },
              chips: ["Use this policy", "Upload policy", "Remind me tonight"],
            },
          },
        ])
      }
      if (/win|won|recover|last month|september/.test(text)) {
        return play([
          {
            label: "Adding up September",
            delay: 1000,
            message: {
              text: "In September you had 18 chargebacks. You won 12 and recovered **₹41,860**.",
              card: { kind: "insights" },
              chips: ["Why did we lose 4?", "Compare with August"],
            },
          },
        ])
      }
      if (/case|new|next|show these/.test(text)) return showCases()
      if (/skip ahead|30 days/.test(text)) {
        const current = sessionRef.current
        const won = current.approvedStore
          ? { caseId: CASE_STORE_KORAMANGALA.id, amount: CASE_STORE_KORAMANGALA.amount }
          : current.approvedOrder
            ? { caseId: CASE_APP_ORDER.id, amount: CASE_APP_ORDER.amount }
            : null
        if (!won) return reply("Nothing has been submitted yet. Approve a rebuttal first and I’ll show you how the bank decides.")
        recordAudit(`HDFC Bank accepted the rebuttal for ${won.caseId}; ${won.amount} recovered`, "Completed", CHARGEBACK_AGENT.id)
        return play([
          {
            label: "Checking with the bank",
            delay: 1200,
            message: {
              eyebrow: { label: "Won", tone: "green" },
              text: `Good news 🎉 HDFC Bank accepted the rebuttal for **${won.caseId}**. **${won.amount}** comes back to you in your next settlement.`,
              card: { kind: "outcome", caseId: won.caseId, amount: won.amount },
              chips: ["Any new cases?", "Done"],
            },
          },
        ])
      }
      if (/^(done|thanks|thank you|ok|okay)\b/.test(text)) {
        return reply("Great. I’ll keep watching for new chargebacks and message you when one needs you.")
      }
      return reply(
        "I can collect evidence, draft rebuttals and track your chargebacks. Try one of these:",
        STARTER_PROMPTS.slice(0, 4)
      )
    },
    [openLetter, play, reply, reviewBandraCase, showCases, showSignature, startOnboarding, startOrderCase, startStoreCase]
  )

  const handleSend = React.useCallback(
    (text: string) => {
      const topic = topicFor(text)
      if (topic && topic.label !== topicRef.current) {
        topicRef.current = topic.label
        const dividerId = nextId()
        const label = topic.label
        setMessages((current) => [...current, { id: dividerId, role: "divider", text: label }])
        setTopics((current) => [...current, { id: dividerId, label }])
      }
      const id = nextId()
      if (topic?.actionId && !anchorsRef.current.has(topic.actionId)) anchorsRef.current.set(topic.actionId, id)
      setMessages((current) => [...current, { id, role: "user", text }])
      route(text)
      return id
    },
    [nextId, route]
  )

  const scrollToEntry = React.useCallback((id: string) => {
    window.setTimeout(() => {
      document.getElementById(`entry-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
      setHighlightId(id)
      window.setTimeout(() => setHighlightId((current) => (current === id ? null : current)), 1800)
    }, 60)
  }, [])

  // From the pending list: back to where that action was discussed, or
  // start its thread if it hasn't come up yet.
  const jumpToAction = React.useCallback(
    (approvalId: string) => {
      const anchor = anchorsRef.current.get(approvalId)
      if (anchor) return scrollToEntry(anchor)
      const prompt = ACTION_PROMPTS[approvalId]
      if (prompt) scrollToEntry(handleSend(prompt))
    },
    [handleSend, scrollToEntry]
  )

  // Deep links: ?start=review opens the newest case, ?start=cases the open
  // cases list, ?start=setup the evidence-source setup (used by the home
  // banner and the detail page).
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const startHandledRef = React.useRef(false)
  React.useEffect(() => {
    const action = searchParams.get("action")
    const start = searchParams.get("start")
    if (action && !startHandledRef.current) {
      const timer = window.setTimeout(() => {
        if (startHandledRef.current) return
        startHandledRef.current = true
        jumpToAction(action)
        router.replace(pathname)
      }, 0)
      return () => window.clearTimeout(timer)
    }
    if (!start || startHandledRef.current) return
    // A fresh agent already opens on connecting tools.
    if (fresh && start === "setup") {
      startHandledRef.current = true
      router.replace(pathname)
      return
    }
    const prompt =
      start === "review"
        ? STARTER_PROMPTS[0]
        : start === "cases"
          ? STARTER_PROMPTS[1]
          : start === "setup"
            ? STARTER_PROMPTS[4]
            : null
    if (!prompt) return
    // Deferred so React's dev double-mount (which clears pending reply
    // timers on its simulated unmount) doesn't swallow the first reply.
    const timer = window.setTimeout(() => {
      if (startHandledRef.current) return
      startHandledRef.current = true
      handleSend(prompt)
      router.replace(pathname)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [fresh, handleSend, jumpToAction, pathname, router, searchParams])

  // Outputs open beside the conversation rather than over it.
  const expandOutput = React.useCallback((output: AgentOutput, onAction?: OutputEventHandler) => {
    setPanel(null)
    setSideView({ kind: "output", output, onAction })
  }, [])

  const handleRevealDone = React.useCallback((messageId: string) => {
    const next = continuationsRef.current.get(messageId)
    if (!next) return
    continuationsRef.current.delete(messageId)
    next()
  }, [])

  const orderLetter = getRebuttalLetter("order", merchantName, !session.inboxSkipped)
  const storeLetter = getRebuttalLetter("store", merchantName)
  const storeStatus: LetterStatus = session.approvedStore ? "Submitted" : "Draft"
  const orderStatus: LetterStatus = session.approvedOrder
    ? "Submitted"
    : session.signature
      ? "Signed"
      : "Draft"
  const inboxSource = getInboxSource(session.connected)
  const lastAgentIndex = messages.map((message) => message.role).lastIndexOf("agent")

  const evidenceBlock = (id: string, caseKey: "store" | "order" | "bandra"): OutputBlock => {
    if (caseKey === "store") {
      const c = CASE_STORE_KORAMANGALA
      return evidenceList({
        id,
        title: `Evidence for ${c.id}`,
        description: `${c.reason} · ${c.amount} · Due ${c.due} · Pine Labs, Zoho Books and Intercom`,
        items: c.evidence,
        statuses: c.evidence.map(() => "found"),
      })
    }
    if (caseKey === "bandra") {
      const c = CASE_STORE_BANDRA
      return evidenceList({
        id,
        title: `Evidence for ${c.id}`,
        description: `${c.reason} · ${c.amount} · Store · Bandra · Due ${c.due}`,
        items: c.evidence,
        statuses: c.evidence.map(() => "found"),
      })
    }
    const c = CASE_APP_ORDER
    const items: EvidenceItem[] = c.evidence.map((item, index) =>
      index === 4 && inboxSource
        ? {
            name: `Customer email · ${c.customerEmail.date}`,
            source: CONNECTORS[inboxSource].name,
            logo: inboxSource,
          }
        : item
    )
    return evidenceList({
      id,
      title: `Evidence for ${c.id}`,
      description: `${c.reason} · ${c.amount} · Due ${c.due}`,
      items,
      statuses: items.map((_, index) => (index === 4 && !inboxSource ? "missing" : "found")),
    })
  }

  const cardOutput = (message: ChatMessage): AgentOutput | null => {
    const card = message.card
    if (!card) return null
    const output = (...blocks: OutputBlock[]): AgentOutput => ({ id: message.id, blocks })
    switch (card.kind) {
      case "slip":
        return output({ type: "custom", name: "chargeback.slip", props: { merchantName } })
      case "pinelabs":
        return output({ type: "custom", name: "chargeback.case-connectors", props: { connected: session.connected } })
      case "evidence":
        return output(evidenceBlock(message.id, card.caseKey))
      case "letter": {
        const letter = card.letter === "store" ? storeLetter : orderLetter
        return output(
          letterDocument({
            id: card.letter,
            caseLine: letter.caseLine,
            preview: letter.preview,
            attachments: letter.attachments,
            status: card.letter === "store" ? storeStatus : orderStatus,
          })
        )
      }
      case "approve":
        return output(
          approvalBlock({
            id: "store",
            title: `${CASE_STORE_KORAMANGALA.id} · ${CASE_STORE_KORAMANGALA.amount}`,
            description: `${CASE_STORE_KORAMANGALA.card} · 6 documents attached`,
            confirmed: session.confirmedStore,
            done: session.approvedStore,
          })
        )
      case "success":
        return output(submittedStatus(card.line))
      case "stats":
        return output(similarCasesStat())
      case "onboarding":
        return output({
          type: "custom",
          name: "chargeback.onboarding",
          fallback: "Connect your courier, accounting and support tools in Pine One to finish setup.",
          props: {
            step: session.onboardingStep,
            done: session.onboardingDone,
            connected: session.connected,
            connecting: session.connecting,
            skipped: session.skipped,
            onConnect: (id: ConnectorId) => handleConnect(id, "onboarding"),
            onSkip: () => advanceOnboarding(true),
            onContinue: () => advanceOnboarding(false),
          },
        })
      case "inbox":
        return output({
          type: "custom",
          name: "chargeback.connect-inbox",
          fallback: "Connect your support inbox in Pine One so I can look for the customer’s emails.",
          props: {
            connected: session.connected,
            connecting: session.connecting,
            locked: !session.awaitingInbox,
            onConnect: (id: ConnectorId) => handleConnect(id, "inbox"),
            onSkip: skipInbox,
            onUpload: () => toast("Uploads are not available in this prototype yet"),
          },
        })
      case "quote":
        return output(customerEmailQuote(inboxSource ? CONNECTORS[inboxSource].name : "Gmail"))
      case "sign":
        return output({
          type: "custom",
          name: "chargeback.signature",
          fallback: "Sign the rebuttal letter in Pine One to submit it.",
          props: {
            merchantName,
            caseLine: orderLetter.caseLine,
            signature: session.signature,
            confirmed: session.confirmedOrder,
            done: session.approvedOrder,
            onSignature: (value: string | null) => updateSession(() => ({ signature: value })),
            onToggle: () => updateSession((current) => ({ confirmedOrder: !current.confirmedOrder })),
            onApprove: approveOrderCase,
          },
        })
      case "cases":
        return { id: message.id, title: "Open cases", subtitle: "3 cases · ₹9,997", blocks: [openCasesTable()] }
      case "pending":
        return null
      case "outcome":
        return {
          id: message.id,
          blocks: [
            {
              type: "status",
              tone: "success",
              title: `Won · ${card.amount} recovered`,
              detail: `${card.caseId} · HDFC Bank accepted the rebuttal · credited in your next settlement`,
            },
            {
              type: "metric",
              items: [
                { label: "Recovered", value: card.amount },
                { label: "Cases won", value: "1 of 1" },
                { label: "Your time", value: "2 min", hint: "to review and approve" },
              ],
            },
          ],
        }
      case "policy":
        return output(refundPolicyCard(merchantName, merchantLogo))
      case "insights":
        return insightsOutput(message.id)
    }
  }

  // Events from output blocks: evidence finished revealing, approval
  // controls, and the letter preview's button.
  const handleOutputEvent = React.useCallback(
    (messageId: string, event: OutputEvent) => {
      if (event.id === "reveal-done") return handleRevealDone(messageId)
      if (event.id === "toggle-confirm") {
        return updateSession((current) => ({ confirmedStore: !current.confirmedStore }))
      }
      if (event.id === "approve") return approveStoreCase()
      if (event.id === "view-letter" && (event.blockId === "store" || event.blockId === "order")) {
        openLetter(event.blockId)
      }
    },
    [approveStoreCase, handleRevealDone, openLetter, updateSession]
  )

  const renderCard = (message: ChatMessage): React.ReactNode => {
    if (message.card?.kind === "pending") return <PendingList onOpen={(approval) => jumpToAction(approval.id)} />
    const output = cardOutput(message)
    if (!output) return null
    return <OutputRenderer output={output} onAction={(event) => handleOutputEvent(message.id, event)} />
  }

  // Custom block props carry event callbacks as plain data, which the
  // compiler can't tell apart from render-time reads; they only run on input.
  // eslint-disable-next-line react-hooks/refs
  const entries: AgentChatEntry[] = messages.map((message) => ({
    id: message.id,
    role: message.role,
    text: message.text,
    eyebrow: message.eyebrow,
    body: renderCard(message),
    textAfter: message.textAfter,
  }))

  const lastMessage = messages[messages.length - 1]
  const suggestions =
    lastMessage && lastMessage.role === "agent" && messages.length - 1 === lastAgentIndex
      ? (lastMessage.chips ?? [])
      : []

  const panelLetter = panel === "store" ? storeLetter : panel === "order" ? orderLetter : null
  const closeSide = () => {
    setPanel(null)
    setSideView(null)
  }

  let sidePanel: React.ReactNode = null
  let sidePanelTitle = "Rebuttal letter"
  let sidePanelIcon: React.ReactNode = <GmailMark />
  let sidePanelActions: React.ReactNode = null
  let sidePanelFooter: React.ReactNode = null

  if (panelLetter) {
    sidePanel = (
      <LetterPanel
        letter={panelLetter}
        merchantName={merchantName}
        status={panel === "store" ? storeStatus : orderStatus}
        signature={panel === "order" ? session.signature : null}
      />
    )
    sidePanelFooter =
      panel === "store" ? (
        <LetterSendFooter
          status={storeStatus}
          needsSignature={false}
          signed={false}
          confirmed={session.confirmedStore}
          onToggle={() => updateSession((current) => ({ confirmedStore: !current.confirmedStore }))}
          onSend={approveStoreCase}
        />
      ) : (
        <LetterSendFooter
          status={orderStatus}
          needsSignature
          signed={Boolean(session.signature)}
          confirmed={session.confirmedOrder}
          onToggle={() => updateSession((current) => ({ confirmedOrder: !current.confirmedOrder }))}
          onSend={approveOrderCase}
        />
      )
  } else if (sideView?.kind === "output") {
    const { output, onAction } = sideView
    sidePanelTitle = output.title ?? "Details"
    sidePanelIcon = null
    sidePanel = (
      <OutputRenderer
        output={{ ...output, title: undefined, expandable: false }}
        surface="fullscreen"
        onAction={onAction}
      />
    )
    sidePanelActions = (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label="Open full screen"
        onClick={() => setFullscreen(sideView)}
      >
        <MaximizeIcon className="size-4" />
      </Button>
    )
  } else if (sideView?.kind === "activity") {
    sidePanelTitle = "Activity"
    sidePanelIcon = null
    sidePanel = <AgentActivityPanel fresh={fresh} />
  }

  return (
    <OutputExpandContext.Provider value={expandOutput}>
      <AgentChatShell
        agent={CHARGEBACK_AGENT}
        entries={entries}
        thinkingLabel={thinkingLabel}
        suggestions={suggestions}
        starterPrompts={STARTER_PROMPTS}
        composerPlaceholder="Ask about your chargebacks"
        onSend={handleSend}
        backHref="/pine-ai?view=tasks&tab=my"
        backLabel="My agents"
        headerLeading={
          <SessionHistory topics={topics} onOpenTopic={(topic) => scrollToEntry(topic.id)} earlier={fresh ? [] : undefined} />
        }
        headerActions={
          <>
            <PendingButton onOpen={(approval) => jumpToAction(approval.id)} />
            <AgentMenu
              onOpenActivity={() => {
                setPanel(null)
                setSideView({ kind: "activity" })
              }}
            />
          </>
        }
        notice={paused ? <PausedBanner agentId={CHARGEBACK_AGENT.id} /> : null}
        highlightId={highlightId}
        sidePanel={sidePanel}
        sidePanelTitle={sidePanelTitle}
        sidePanelIcon={sidePanelIcon}
        sidePanelActions={sidePanelActions}
        sidePanelFooter={sidePanelFooter}
        onCloseSidePanel={closeSide}
      />
      {fullscreen?.kind === "output" ? (
        <OutputFullscreen output={fullscreen.output} onAction={fullscreen.onAction} onClose={() => setFullscreen(null)} />
      ) : null}
      {notifying ? (
        <NewChargebackNotification
          onDismiss={() => setNotifying(false)}
          onReview={() => {
            setNotifying(false)
            handleSend("Review new chargeback CB-24116")
          }}
        />
      ) : null}
      <InboxConsentDialog
        open={consentPurpose !== null}
        onCancel={() => setConsentPurpose(null)}
        onAllow={() => {
          setConsentPurpose(null)
          finishConnect("gmail", 900)
        }}
      />
    </OutputExpandContext.Provider>
  )
}

export { ChargebackAgentChat }
