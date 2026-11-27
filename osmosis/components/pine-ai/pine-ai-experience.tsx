"use client"

import * as React from "react"
import { format } from "date-fns"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import agentConsumerSchema from "@/pine_one_agent_consumer_schema.json"
import { AI_ASSISTANT_TASK_VISUALS } from "@/lib/agents/catalog"
import { AgentMarketplace } from "@/components/agents/agent-marketplace"
import { MyAgentsOverview } from "@/components/agents/operations/my-agents-overview"
import { AgentsPageHeader } from "@/components/agents/operations/agents-page-header"
import {
  BellRinging,
  BookOpenText,
  Calculator,
  ChartLineUp,
  FileText,
  MapPin,
  Scales,
  type Icon as PhosphorIcon,
} from "@/lib/reicon"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Battery,
  Bell,
  CheckCircle,
  CheckCircle2,
  ChevronDownIcon,
  DeviceMobile,
  Download,
  History,
  MessageCircle,
  Monitor,
  PanelLeft,
  Play,
  Plus,
  Printer,
  Receipt,
  Trash2,
  Wifi,
  X,
} from "@/lib/reicon"
import { Forward2, Microphone, Pause, Stop } from "reicon-react"
import { toast } from "sonner"

import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { MobileBottomNav } from "@/components/home/mobile-app-shell"
import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { useGuideContext } from "@/components/guide/guide-context"
import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { AudioWaveform } from "@/components/pine-ai/audio-waveform"
import {
  getGuidePromptGroups,
  type GuideInitiatorPrompt,
  type GuideLaunchContext,
} from "@/lib/guide/initiator-prompts"
import {
  buildGuideSupportResponse,
  buildGuideSupportTopicGroups,
  getGuideSupportDevices,
  isAmbiguousGuideInput,
  isExplicitBusinessPrompt,
  resolveGuideSupportRouteContext,
  routeGuideSupportInput,
  type GuideSupportSelection,
  type GuideSupportTopicGroup,
} from "@/lib/support/guide-router"
import type {
  SupportCatalog,
  SupportDevice,
  SupportDiagnosticResult,
  SupportChatRecord,
  SupportTicketRecord,
} from "@/lib/support/types"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MobileDrawer } from "@/components/ui/mobile-drawer"
import {
  Message,
  MessageContent,
} from "@/components/ui/message"
import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@/components/ui/marker"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

type ChatMessage = {
  id: string
  role: "assistant" | "user"
  content: string
  createdAt?: string
  isStreaming?: boolean
  isLoadingPlaceholder?: boolean
  thinkingAgent?: string
  pendingScheduleDraft?: PendingScheduleDraft
  scheduleActionState?: "pending" | "confirmed" | "cancelled"
  scheduleReportId?: string
  launchContext?: GuideLaunchContext
  supportAction?: GuideSupportAction
  supportActionDismissed?: boolean
  route?: "business" | "support" | "clarification"
  voiceNote?: VoiceNote
}

type VoiceNote = {
  audioUrl: string
  durationMs: number
  mimeType: string
  transcript: string
  waveform: number[]
}

type VoiceCaptureState =
  | "idle"
  | "requesting"
  | "recording"
  | "paused"
  | "processing"
  | "reviewing"

type BrowserSpeechRecognitionResult = {
  0: { transcript: string }
  isFinal: boolean
}

type BrowserSpeechRecognitionEvent = {
  results: ArrayLike<BrowserSpeechRecognitionResult>
}

type BrowserSpeechRecognition = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition

type GuideSupportAction =
  | { kind: "topic-groups"; groups: GuideSupportTopicGroup[] }
  | { kind: "subtopics"; group: GuideSupportTopicGroup }
  | {
      kind: "resolution"
      selection: GuideSupportSelection
      diagnostic?: SupportDiagnosticResult | null
      ticket?: SupportTicketRecord | null
    }
  | { kind: "device-selection"; selection: GuideSupportSelection; devices: SupportDevice[] }
  | { kind: "ticket-review"; selection: GuideSupportSelection; diagnostic?: SupportDiagnosticResult | null }
  | { kind: "ticket-status"; ticketReference?: string | null }
  | { kind: "clarification" }
  | {
      kind: "history-summary"
      productLabel: string
      topicLabel: string
      diagnostic?: SupportDiagnosticResult | null
      ticket: SupportTicketRecord
    }

type DemoArtifact = {
  label: string
  title: string
  summary: string
  body: string
  bullets: string[]
  footer: string
}

type DemoFact = {
  label: string
  value: string
}

type DemoConversation = {
  id: string
  title: string
  preview: string
  isReadOnly: boolean
  merchantName: string
  merchantId: string
  status: "Needs reply" | "Escalate" | "On call" | "Ready"
  stageLabel: string
  channel: string
  owner: string
  domain?: "business" | "support"
  lastUpdated: string
  suggestions: string[]
  messages: ChatMessage[]
  artifact: DemoArtifact
  nextActions: string[]
  facts: DemoFact[]
}

type AssistantOutcome = {
  response: string
  agentName?: string
  pendingScheduleDraft?: PendingScheduleDraft
  artifact: DemoArtifact
  nextActions: string[]
  followUpSuggestions: string[]
  lastUpdated: string
  supportAction?: GuideSupportAction
}

type StreamOptions = {
  fullResponse: string
  onChunk: (content: string, isDone: boolean) => void
  intervalMs?: number
}

type ThreadRailProps = {
  conversations: DemoConversation[]
  activeConversationId: string
  onSelect: (conversationId: string) => void
  className?: string
}

type SuggestionRowProps = {
  suggestions: string[]
  disabled?: boolean
  onSelect: (suggestion: string) => void
}

type InitiatorPromptGroupsProps = {
  context: GuideLaunchContext
  compact?: boolean
  onSelect: (prompt: GuideInitiatorPrompt) => void
}

type PineAiEntryViewProps = {
  onStartChat: () => void
}

type ScheduledReportsViewProps = {
  reports: ScheduledReport[]
  onToggleStatus: (reportId: string) => void
  onDelete: (reportId: string) => void
  onViewDetails: (reportId: string) => void
  onBack: () => void
}

type TaskInstructionSource = "template" | "custom"

type AiAssistantsViewProps = {
  reports: ScheduledReport[]
  myTasks: UserTaskInstruction[]
  showCustomTasks: boolean
  onViewScheduledTasks: () => void
  onUseTemplateTask: (taskId: string) => void
  onUseMyTask: (taskId: string) => void
  onCreateCustomTask: () => void
  onOpenAgentChat: (agentId: string) => void
  onBack: () => void
}

type PineAiManagementHeaderProps = {
  items: React.ComponentProps<typeof PageBreadcrumbs>["items"]
  title: string
  description?: string
  actions?: React.ReactNode
  onBack?: () => void
  showBreadcrumbs?: boolean
}

type TaskBuilderDialogProps = {
  composer: AssistantTaskComposerState | null
  onDraftChange: (draft: AssistantTaskComposerDraft) => void
  onBack: () => void
  onSave: () => void
  onSchedule: () => void
}

type AssistantTaskScheduleDraft = {
  startDate: string
  startTime: string
  frequency: string
  notifyVia: string
  instructions: string
}

type AssistantTaskComposerDraft = AssistantTaskScheduleDraft & {
  name: string
  description: string
  scheduleEnabled: boolean
}

type AssistantTaskComposerState = {
  source: TaskInstructionSource
  sourceTaskId?: string
  triggerType?: string
  category: string
  agents: AiAssistantTaskAgent[]
  draft: AssistantTaskComposerDraft
}

type ScheduledReportCreatedCardProps = {
  report?: ScheduledReport
  onViewReports: () => void
}

type ScheduledTaskDetailViewProps = {
  report?: ScheduledReport
  onBack: () => void
  onToggleStatus: (reportId: string) => void
  onDelete: (reportId: string) => void
  onViewDetails: (reportId: string) => void
}

type AiAssistantTaskAgent = {
  name: string
  Icon: PhosphorIcon
  colorClassName: string
}

type AgentResponseRules = {
  pine_one_response_format: string
  include: string[]
  exclude_whatsapp: string[]
}

type AgentExampleOutcomeTemplate = {
  title: string
  summary: string
  content_style: string
}

type AgentConsumerTask = {
  agent_id: string
  agent_name: string
  description: string
  trigger_type: string
  merchant_facing_prompt: string
  system_prompt: string
  response_rules: AgentResponseRules
  example_outcome_template: AgentExampleOutcomeTemplate
  whatsapp_template_response: string
}

type AiAssistantTask = {
  id: string
  name: string
  description: string
  imageSrc: string
  imageTintClassName: string
  heroImageClassName: string
  category: string
  triggerType: string
  merchantFacingPrompt: string
  systemPrompt: string
  responseRules: AgentResponseRules
  exampleOutcomeTemplate: AgentExampleOutcomeTemplate
  whatsappTemplateResponse: string
  agents: AiAssistantTaskAgent[]
}

type UserTaskInstruction = {
  id: string
  name: string
  description: string
  instructions: string
  createdAt: string
  updatedAt: string
}

type DemoNode = AssistantOutcome & {
  facts: DemoFact[]
}

type CustomConversationDemoRow = {
  agentName: string
  prompt: string
  response: string
}

type PersistedPineAiHistory = {
  archivedConversations: DemoConversation[]
  activeDraft: DemoConversation | null
}

type ScheduledReportStatus = "active" | "paused"

type ScheduledTaskFilter = "all" | ScheduledReportStatus

type ScheduleCondition = "exceeds" | "drops below"

type PendingScheduleDraft = {
  title: string
  metric: string
  condition: ScheduleCondition
  threshold: string
  frequency: string
  notificationChannel: string
  agentName: string
  sourcePrompt: string
}

type ScheduledReport = PendingScheduleDraft & {
  id: string
  status: ScheduledReportStatus
  createdAt: string
  taskName?: string
  scheduleSummary?: string
  scheduledTime?: string
  instructions?: string
  instructionSource?: TaskInstructionSource
  sourceTaskId?: string
}

type ScheduledTaskRun = {
  id: string
  ranAt: string
  status: string
  summary: string
  response: string
}

function normalizePromptKey(prompt: string) {
  return prompt.toLowerCase().replace(/\?/g, "").replace(/\s+/g, " ").trim()
}

function formatVoiceNoteDuration(durationMs: number) {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

function createVoiceNoteWaveform(durationMs: number) {
  const barCount = 30
  const durationSeed = Math.max(1, Math.round(durationMs / 1000))

  return Array.from({ length: barCount }, (_, index) => {
    const signal = Math.sin((index + 1) * 1.71 + durationSeed * 0.63)
    const detail = Math.sin((index + 1) * 0.47 + durationSeed)
    return Math.round(24 + Math.abs(signal * 46 + detail * 20))
  })
}

const NEW_CHAT_ID = "new-chat"
const DEFAULT_CONVERSATION_ID = NEW_CHAT_ID
const GUIDE_HISTORY_STORAGE_KEY = "guide-history-v1"
const LEGACY_PINE_AI_HISTORY_STORAGE_KEY = "pine-ai-history-v1"
const PINE_AI_SCHEDULED_REPORTS_STORAGE_KEY = "pine-ai-scheduled-reports-v1"
const PINE_AI_MY_TASKS_STORAGE_KEY = "pine-ai-my-tasks-v1"
const PINE_AI_CUSTOM_TASKS_VARIANT = "custom-tasks"
const PINE_AI_CHAT_HREF = "/pine-ai?view=chat"
const PINE_AI_TASKS_HREF = createTasksHref()
const PINE_AI_TASK_BUILDER_VIEW = "task-builder"
const PINE_AI_SCHEDULED_TASK_DETAIL_VIEW = "scheduled-task-detail"
const PINE_AI_WELCOME_AVATAR_SRC =
  "/support/avatars/model-avatar.svg?v=2026-05-12"
const PINE_AI_ENTRY_CHAT_ICON_SRC = "/guide/guide-logo.svg"
const SCHEDULED_TASK_NOTIFICATION_CHANNEL = "Push notification"
const TASK_FREQUENCY_OPTIONS = [
  { value: "Once", label: "Once" },
  { value: "Daily", label: "Daily" },
  { value: "Weekly", label: "Weekly" },
  { value: "Monthly", label: "Monthly" },
] as const
const DEFAULT_TASK_START_TIME = "12:00:00"
const TASK_TIME_OPTIONS = Array.from({ length: 24 }, (_, hour) => {
  const hour12 = hour % 12 || 12
  const meridiem = hour < 12 ? "AM" : "PM"

  return {
    value: `${String(hour).padStart(2, "0")}:00:00`,
    label: `${hour12}:00 ${meridiem}`,
  }
})
const SEEDED_SCHEDULED_REPORTS: ScheduledReport[] = [
  {
    id: "seeded-task-daily-business-snapshot",
    title: "Daily business snapshot",
    metric: "Business performance",
    condition: "drops below",
    threshold: "normal daily range",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Reporting Agent",
    sourcePrompt:
      "Generate a daily summary of store performance, transaction trends, and method distribution.",
    createdAt: "2026-05-21T03:40:00.000Z",
    status: "active",
    taskName: "Daily business snapshot",
    scheduleSummary: "Daily performance check",
    scheduledTime: "2026-05-22 09:00",
    instructions:
      "Prepare a concise daily business summary across stores, trends, and methods.",
    instructionSource: "template",
    sourceTaskId: "daily_business_snapshot",
  },
  {
    id: "seeded-task-settlement-recon",
    title: "Settlement reconciliation",
    metric: "Settlement mismatch",
    condition: "exceeds",
    threshold: "configured tolerance",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Settlement Agent",
    sourcePrompt:
      "Check settlement batches against expected payouts and flag mismatches.",
    createdAt: "2026-05-20T06:15:00.000Z",
    status: "active",
    taskName: "Settlement reconciliation",
    scheduleSummary: "Daily settlement check",
    scheduledTime: "2026-05-22 11:30",
    instructions:
      "Review settlement batches, reconciliation gaps, and delayed payouts.",
    instructionSource: "template",
    sourceTaskId: "settlement_reconciliation_recon",
  },
  {
    id: "seeded-task-refund-watchman",
    title: "Refund watchman",
    metric: "Refund activity",
    condition: "exceeds",
    threshold: "30-day baseline",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Analytics Agent",
    sourcePrompt:
      "Monitor refund patterns across stores and methods for unusual spikes.",
    createdAt: "2026-05-19T10:20:00.000Z",
    status: "paused",
    taskName: "Refund watchman",
    scheduleSummary: "Daily refund spike check",
    scheduledTime: "2026-05-22 16:00",
    instructions:
      "Detect refund spikes and identify where the unusual pattern appears.",
    instructionSource: "template",
    sourceTaskId: "refund_watchman",
  },
  {
    id: "seeded-task-payment-failure-alert",
    title: "Payment failure alert",
    metric: "Payment failures",
    condition: "exceeds",
    threshold: "usual baseline",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Alert Notification Agent",
    sourcePrompt:
      "Detect abnormal increases in payment failures across stores, devices, and methods.",
    createdAt: "2026-05-18T08:30:00.000Z",
    status: "active",
    taskName: "Payment failure alert",
    scheduleSummary: "Daily failure spike check",
    scheduledTime: "2026-05-22 13:00",
    instructions:
      "Track unusual failure increases and call out visible store or device signals.",
    instructionSource: "template",
    sourceTaskId: "payment_failure_spike_alert",
  },
  {
    id: "seeded-task-low-payment-volume",
    title: "Low volume alert",
    metric: "Payment volume",
    condition: "drops below",
    threshold: "expected store baseline",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Local Intelligence Agent",
    sourcePrompt:
      "Identify stores where payment activity is materially lower than expected.",
    createdAt: "2026-05-17T12:10:00.000Z",
    status: "active",
    taskName: "Low volume alert",
    scheduleSummary: "Daily volume drop check",
    scheduledTime: "2026-05-22 18:00",
    instructions:
      "Watch store-level payment volume and surface meaningful drops.",
    instructionSource: "template",
    sourceTaskId: "low_payment_volume_alert",
  },
  {
    id: "seeded-task-weekend-volume-drop",
    title: "Weekend volume drop",
    metric: "Weekend payment volume",
    condition: "drops below",
    threshold: "weekend baseline",
    frequency: "Weekly",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Local Intelligence Agent",
    sourcePrompt:
      "Compare weekend store volume against the usual weekend baseline.",
    createdAt: "2026-05-16T09:45:00.000Z",
    status: "paused",
    taskName: "Weekend volume drop",
    scheduleSummary: "Weekly weekend volume check",
    scheduledTime: "2026-05-24 10:00",
    instructions:
      "Review weekend transaction activity and flag stores trending below baseline.",
    instructionSource: "template",
    sourceTaskId: "low_payment_volume_alert",
  },
  {
    id: "seeded-task-high-refund-rate",
    title: "High refund rate",
    metric: "Refund rate",
    condition: "exceeds",
    threshold: "usual store baseline",
    frequency: "Weekly",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Analytics Agent",
    sourcePrompt: "Review stores with refund rates above their usual baseline.",
    createdAt: "2026-05-15T07:25:00.000Z",
    status: "active",
    taskName: "High refund rate",
    scheduleSummary: "Weekly refund rate check",
    scheduledTime: "2026-05-23 12:00",
    instructions:
      "Find stores with higher-than-usual refund rates and summarize the visible pattern.",
    instructionSource: "template",
    sourceTaskId: "refund_watchman",
  },
  {
    id: "seeded-task-morning-settlement-exception",
    title: "Morning settlement exception",
    metric: "Settlement exception",
    condition: "exceeds",
    threshold: "zero unresolved batches",
    frequency: "Daily",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Reconciliation Agent",
    sourcePrompt:
      "Check for unresolved settlement exceptions before the morning review.",
    createdAt: "2026-05-14T05:50:00.000Z",
    status: "active",
    taskName: "Morning settlement exception",
    scheduleSummary: "Daily morning exception check",
    scheduledTime: "2026-05-22 08:30",
    instructions:
      "Surface settlement exceptions that need review before daily operations start.",
    instructionSource: "template",
    sourceTaskId: "settlement_reconciliation_recon",
  },
]
const DEFAULT_AI_ASSISTANT_TASK_VISUAL = {
  imageSrc: "/pine-ai/pine-ai-agents.svg",
  imageTintClassName: "bg-[#d2ec9f]",
  heroImageClassName: "left-[-2.5%] top-[-43.7%] h-[187.1%] w-[105.3%]",
}
const DEFAULT_NEW_CHAT_PREVIEW =
  "Ask Guide about analytics, settlements, alerts, devices, or support tasks."
const BUSINESS_PERFORMANCE_PROMPT = "How is my business performing today?"
const REVENUE_LOSS_PROMPT = "Where am I losing revenue?"
const PEER_COMPARISON_PROMPT = "How do I compare with other merchants?"
const PERFORMANCE_BEHIND_PROMPT = "Why am I behind others?"
const PERFORMANCE_IMPROVE_PROMPT = "What should I do today to improve?"
const PERFORMANCE_TRENDS_PROMPT = "Show me detailed trends"
const REVENUE_FIX_PROMPT = "How do I fix payment failures?"
const REVENUE_STORE_PROMPT = "Which store has the biggest issue?"
const REVENUE_RECOVER_PROMPT = "Can I recover this lost revenue?"
const PEER_TOP20_PROMPT = "How can I reach top 20%?"
const PEER_DIFFERENT_PROMPT = "What are top merchants doing differently?"
const PEER_LAGGING_PROMPT = "Where am I lagging the most?"
const SEEDED_HISTORY_IDS = new Set([
  "business-performance",
  "revenue-loss",
  "peer-comparison",
  "support-touch-terminal",
  "support-checkout-failed-payment",
  "support-settlement-missing",
  "support-upi-qr",
  "support-voicepod",
  "support-report-download",
  "support-refund-pending",
  "support-receipt-printer",
  "support-dcc-option",
  "support-vas-activation",
])

const DEMO_OUTCOMES: Record<string, DemoNode> = {
  [normalizePromptKey(BUSINESS_PERFORMANCE_PROMPT)]: {
    response:
      "Your business is doing okay, but there’s room to improve 👇\n\n- Revenue growth: **+5% (Peers: +12%)**\n- You may be missing ~₹90K in potential revenue\n- Peak hours (6–9 PM) are underperforming\n\n👉 What would you like to explore?",
    artifact: {
      label: "Performance snapshot",
      title: "Today’s business performance",
      summary:
        "A quick view of growth versus peers and the biggest missed opportunity.",
      body: "Revenue is growing, but more slowly than peers. The biggest near-term gap is underperformance during 6–9 PM, with roughly ₹90K in potential revenue still on the table.",
      bullets: [
        "Revenue growth: +5% vs peers at +12%",
        "Potential revenue gap: ~₹90K",
        "Peak hour sales are underperforming",
      ],
      footer:
        "Best next step: identify why conversion and peak-hour demand are trailing.",
    },
    nextActions: [
      "Review why peers are growing faster than you.",
      "Pick today’s highest-impact improvement lever.",
      "Open the trend breakdown before acting.",
    ],
    facts: [
      { label: "Revenue growth", value: "+5%" },
      { label: "Peer growth", value: "+12%" },
      { label: "Potential upside", value: "~₹90K" },
      { label: "Weak window", value: "6–9 PM" },
    ],
    followUpSuggestions: [
      PERFORMANCE_BEHIND_PROMPT,
      PERFORMANCE_IMPROVE_PROMPT,
      PERFORMANCE_TRENDS_PROMPT,
    ],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PERFORMANCE_BEHIND_PROMPT)]: {
    response:
      "Here are the top reasons 👇\n\n1. **Payment success rate**\n   - You: 91% vs Peers: 96%\n   - Loss: ~₹1.2L/month\n\n2. **Low UPI usage**\n   - You: 42% vs Peers: 65%\n\n3. **Weak peak hour sales**\n   - 20% lower than similar merchants\n\n👉 Fixing these can quickly boost your revenue",
    artifact: {
      label: "Gap analysis",
      title: "Why you’re behind peers",
      summary: "Three measurable gaps are holding back revenue growth.",
      body: "The biggest issues are payment success rate, UPI adoption, and peak-hour sales. Together, they explain why peer merchants are outgrowing you.",
      bullets: [
        "Payment success gap costs ~₹1.2L/month",
        "UPI usage trails peers by 23 points",
        "Peak-hour sales are 20% lower than similar merchants",
      ],
      footer: "These are the fastest levers to close for revenue recovery.",
    },
    nextActions: [
      "Improve payment success rate first.",
      "Push UPI more aggressively at checkout.",
      "Fix 6–9 PM demand capture next.",
    ],
    facts: [
      { label: "Payment success", value: "91% vs 96%" },
      { label: "Monthly loss", value: "~₹1.2L" },
      { label: "UPI usage", value: "42% vs 65%" },
      { label: "Peak-hour gap", value: "-20%" },
    ],
    followUpSuggestions: [
      PERFORMANCE_IMPROVE_PROMPT,
      PERFORMANCE_TRENDS_PROMPT,
    ],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PERFORMANCE_IMPROVE_PROMPT)]: {
    response:
      "Here’s your action plan for today 👇\n\n1. Enable smart retries (recover failed payments)\n2. Push UPI at checkout\n3. Run offers during 6–9 PM\n\n⏱ Effort: Low | 💰 Impact: High",
    artifact: {
      label: "Action plan",
      title: "Today’s highest-impact actions",
      summary: "Three low-effort changes can improve revenue today.",
      body: "Start with smart retries, promote UPI more clearly at checkout, and use offers to lift your weak 6–9 PM window.",
      bullets: [
        "Enable smart retries",
        "Increase UPI usage at checkout",
        "Stimulate peak-hour demand with offers",
      ],
      footer: "These are prioritized for low effort and high revenue impact.",
    },
    nextActions: [
      "Turn on smart retries first.",
      "Brief staff to nudge UPI at checkout.",
      "Launch a 6–9 PM offer today.",
    ],
    facts: [
      { label: "Effort", value: "Low" },
      { label: "Impact", value: "High" },
      { label: "Recovery focus", value: "Failures + peak hours" },
      { label: "Checkout lever", value: "UPI push" },
    ],
    followUpSuggestions: [PERFORMANCE_BEHIND_PROMPT, PERFORMANCE_TRENDS_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PERFORMANCE_TRENDS_PROMPT)]: {
    response:
      "Here’s a quick breakdown 👇\n\n- Revenue trend: Slight upward (+5%)\n- Transactions: Lower than peers\n- AOV: ₹420 vs ₹510 peers\n\n👉 Your growth is limited by lower conversion and order value",
    artifact: {
      label: "Trend breakdown",
      title: "Detailed performance trends",
      summary:
        "Growth is positive, but conversion and basket size are lagging.",
      body: "Revenue is inching upward, but weaker transaction volume and lower AOV are keeping you behind peer merchants.",
      bullets: [
        "Revenue trend is positive but modest",
        "Transactions are below peer level",
        "AOV is ₹420 vs ₹510 benchmark",
      ],
      footer: "Focus on conversion and order value to unlock faster growth.",
    },
    nextActions: [
      "Improve conversion during busy hours.",
      "Lift AOV toward the ₹510 benchmark.",
      "Review the peer gap before choosing your next move.",
    ],
    facts: [
      { label: "Revenue trend", value: "+5%" },
      { label: "Transactions", value: "Below peers" },
      { label: "AOV", value: "₹420" },
      { label: "Peer AOV", value: "₹510" },
    ],
    followUpSuggestions: [
      PERFORMANCE_BEHIND_PROMPT,
      PERFORMANCE_IMPROVE_PROMPT,
    ],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(REVENUE_LOSS_PROMPT)]: {
    response:
      "You’re currently losing revenue in these areas 👇\n\n1. **Failed Payments**\n   - Loss: ~₹95K (last 30 days)\n\n2. **Low Payment Success Rate**\n   - 91% vs 96% peers\n\n3. **Missed Peak Hour Demand**\n   - 6–9 PM underperformance\n\n👉 Where do you want to dive deeper?",
    artifact: {
      label: "Revenue leakage",
      title: "Where revenue is slipping",
      summary:
        "Most revenue loss is concentrated in payment failures and weak peak-hour capture.",
      body: "The biggest sources of loss are failed payments, below-benchmark success rate, and missed demand during 6–9 PM.",
      bullets: [
        "Failed payments cost ~₹95K in 30 days",
        "Payment success rate trails peers",
        "Peak hours are still underperforming",
      ],
      footer: "The fastest recovery path is payment optimization.",
    },
    nextActions: [
      "Investigate payment failures first.",
      "Check which store has the worst issue.",
      "Estimate how much revenue can be recovered.",
    ],
    facts: [
      { label: "Failed-payment loss", value: "~₹95K" },
      { label: "Success rate", value: "91% vs 96%" },
      { label: "Weak window", value: "6–9 PM" },
      { label: "Recovery priority", value: "Payment optimization" },
    ],
    followUpSuggestions: [
      REVENUE_FIX_PROMPT,
      REVENUE_STORE_PROMPT,
      REVENUE_RECOVER_PROMPT,
    ],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(REVENUE_FIX_PROMPT)]: {
    response:
      "Here’s how you can fix it 👇\n\n- Enable smart retries\n- Prioritize UPI payments\n- Reduce card dependency\n\n💡 This alone can recover a large portion of lost revenue",
    artifact: {
      label: "Recovery actions",
      title: "How to fix payment failures",
      summary:
        "Payment optimization is the fastest way to recover lost revenue.",
      body: "Start with smart retries, shift more transactions toward UPI, and reduce card dependency to recover a large share of avoidable payment loss.",
      bullets: [
        "Enable smart retries",
        "Prioritize UPI over cards",
        "Recover revenue without increasing demand",
      ],
      footer:
        "Payment optimization should be the first recovery lever you pull.",
    },
    nextActions: [
      "Turn on smart retries immediately.",
      "Push UPI as the preferred method.",
      "Reduce card-led checkout dependency.",
    ],
    facts: [
      { label: "Primary lever", value: "Smart retries" },
      { label: "Best payment mix", value: "Higher UPI share" },
      { label: "Recovery path", value: "Without new demand" },
      { label: "Impact", value: "High" },
    ],
    followUpSuggestions: [REVENUE_STORE_PROMPT, REVENUE_RECOVER_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(REVENUE_STORE_PROMPT)]: {
    response:
      "🚨 Your **Koramangala store** needs attention\n\n- 2x higher failure rate than other stores\n\n👉 Likely causes:\n- Network issues\n- Device problems\n\n👉 Action: Check connectivity or switch routing",
    artifact: {
      label: "Store alert",
      title: "Biggest store-level issue",
      summary: "Koramangala is the clearest source of avoidable revenue loss.",
      body: "The Koramangala store shows a failure rate that is 2x higher than the rest of the portfolio, with network and device quality as the most likely causes.",
      bullets: [
        "Koramangala failure rate is 2x higher",
        "Likely driven by connectivity or device issues",
        "Routing or network checks should come first",
      ],
      footer:
        "Best next step: fix connectivity before broader payment changes.",
    },
    nextActions: [
      "Check Koramangala connectivity first.",
      "Inspect device health at that store.",
      "Switch routing if network quality is unstable.",
    ],
    facts: [
      { label: "Store", value: "Koramangala" },
      { label: "Failure gap", value: "2x higher" },
      { label: "Likely causes", value: "Network + device" },
      { label: "Recommended action", value: "Check connectivity" },
    ],
    followUpSuggestions: [REVENUE_FIX_PROMPT, REVENUE_RECOVER_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(REVENUE_RECOVER_PROMPT)]: {
    response:
      "Yes — and without increasing demand 👇\n\n- ₹95K lost due to failures is recoverable\n- Fixing success rate can directly increase revenue\n\n👉 Start with payment optimization for fastest impact",
    artifact: {
      label: "Recovery estimate",
      title: "Recoverable revenue",
      summary:
        "A meaningful chunk of lost revenue is recoverable with operational fixes alone.",
      body: "The ₹95K lost to payment failures is recoverable without needing more demand. Improving success rate is the fastest direct path to higher revenue.",
      bullets: [
        "₹95K is recoverable",
        "Success-rate improvement lifts revenue directly",
        "No demand increase needed",
      ],
      footer: "Start with payment optimization before spending on growth.",
    },
    nextActions: [
      "Prioritize success-rate recovery first.",
      "Focus on the stores with the highest failure rates.",
      "Use retries and routing improvements before growth spend.",
    ],
    facts: [
      { label: "Recoverable loss", value: "₹95K" },
      { label: "Best lever", value: "Success-rate improvement" },
      { label: "Demand dependency", value: "Not required" },
      { label: "Fastest path", value: "Payment optimization" },
    ],
    followUpSuggestions: [REVENUE_FIX_PROMPT, REVENUE_STORE_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PEER_COMPARISON_PROMPT)]: {
    response:
      "Here’s where you stand 👇\n\n- You’re in the **Top 35%** of merchants\n- Dropped **8 percentile points** from last month\n\n📉 Top merchants are growing faster than you\n\n👉 What would you like to explore?",
    artifact: {
      label: "Peer benchmark",
      title: "How you compare with peers",
      summary: "You’re still strong, but top merchants are pulling away.",
      body: "You rank in the top 35% today, but a drop of 8 percentile points shows that stronger merchants are improving faster than you.",
      bullets: [
        "Current rank: Top 35%",
        "Dropped 8 percentile points month on month",
        "Top merchants are accelerating faster",
      ],
      footer: "The next step is to isolate which gap matters most.",
    },
    nextActions: [
      "See how to move into the top 20%.",
      "Compare your playbook with top merchants.",
      "Identify your biggest gap first.",
    ],
    facts: [
      { label: "Current rank", value: "Top 35%" },
      { label: "Monthly movement", value: "-8 percentile points" },
      { label: "Competitive signal", value: "Peers are accelerating" },
      { label: "Priority", value: "Close top-merchant gaps" },
    ],
    followUpSuggestions: [
      PEER_TOP20_PROMPT,
      PEER_DIFFERENT_PROMPT,
      PEER_LAGGING_PROMPT,
    ],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PEER_TOP20_PROMPT)]: {
    response:
      "To reach top 20%, focus on 👇\n\n1. Increase AOV (₹420 → ₹510 benchmark)\n2. Improve payment success rate\n3. Capture peak hour demand\n\n👉 These are the biggest levers for growth",
    artifact: {
      label: "Top-20 plan",
      title: "How to reach the top 20%",
      summary:
        "Three levers matter most if you want to move up the benchmark ladder.",
      body: "To reach the top 20%, lift AOV toward the ₹510 benchmark, improve payment success rate, and capture more peak-hour demand.",
      bullets: [
        "AOV needs to move from ₹420 toward ₹510",
        "Payment success rate is still a drag",
        "Peak-hour demand is undercaptured",
      ],
      footer:
        "These are the clearest growth levers versus benchmark merchants.",
    },
    nextActions: [
      "Lift AOV first.",
      "Improve payment success rate next.",
      "Then focus on 6–9 PM demand capture.",
    ],
    facts: [
      { label: "AOV gap", value: "₹420 → ₹510" },
      { label: "Success-rate focus", value: "Still below peers" },
      { label: "Peak hour", value: "Needs stronger capture" },
      { label: "Growth goal", value: "Top 20%" },
    ],
    followUpSuggestions: [PEER_DIFFERENT_PROMPT, PEER_LAGGING_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PEER_DIFFERENT_PROMPT)]: {
    response:
      "Top merchants are winning because 👇\n\n- Higher UPI adoption (65%+)\n- Better payment success rates (96%+)\n- Strong peak-hour performance\n\n👉 They optimize both conversion and demand",
    artifact: {
      label: "Benchmark behaviors",
      title: "What top merchants do differently",
      summary: "The best merchants win on both conversion and demand capture.",
      body: "Top merchants pair stronger UPI adoption with higher payment success and better peak-hour execution, which lets them outperform on both conversion and demand.",
      bullets: [
        "UPI adoption is 65%+",
        "Payment success rates are 96%+",
        "Peak-hour performance is materially stronger",
      ],
      footer:
        "Their advantage comes from fixing conversion and demand together.",
    },
    nextActions: [
      "Increase UPI share toward peer levels.",
      "Improve payment success reliability.",
      "Strengthen execution during 6–9 PM.",
    ],
    facts: [
      { label: "UPI benchmark", value: "65%+" },
      { label: "Success benchmark", value: "96%+" },
      { label: "Peak-hour signal", value: "Stronger than you" },
      { label: "Winning pattern", value: "Conversion + demand" },
    ],
    followUpSuggestions: [PEER_TOP20_PROMPT, PEER_LAGGING_PROMPT],
    lastUpdated: "Just now",
  },
  [normalizePromptKey(PEER_LAGGING_PROMPT)]: {
    response:
      "Your biggest gaps are 👇\n\n1. **Payment success rate**\n2. **AOV (Average Order Value)**\n3. **Peak hour sales**\n\n💡 Fixing these will have the highest impact on your revenue",
    artifact: {
      label: "Largest gaps",
      title: "Where you lag the most",
      summary:
        "Three gaps explain most of the performance delta versus stronger merchants.",
      body: "Payment success rate, AOV, and peak-hour sales are the biggest reasons your revenue trails top-performing merchants.",
      bullets: [
        "Payment success rate is below benchmark",
        "AOV trails the ₹510 peer level",
        "Peak-hour sales need stronger execution",
      ],
      footer:
        "Fixing these three areas should have the highest revenue impact.",
    },
    nextActions: [
      "Address payment success first.",
      "Lift AOV with better checkout and basket strategies.",
      "Improve peak-hour demand capture next.",
    ],
    facts: [
      { label: "Gap 1", value: "Payment success rate" },
      { label: "Gap 2", value: "AOV" },
      { label: "Gap 3", value: "Peak hour sales" },
      { label: "Expected impact", value: "Highest on revenue" },
    ],
    followUpSuggestions: [PEER_TOP20_PROMPT, PEER_DIFFERENT_PROMPT],
    lastUpdated: "Just now",
  },
}

const GENERIC_DEMO_OUTCOME: DemoNode = {
  response:
    "I can route this demo to the right specialist agent.\n\nTry asking about earnings, settlements, local benchmarks, alerts, device health, or support tasks and I’ll return the matching scripted response.",
  agentName: "Guide",
  artifact: {
    label: "Guide",
    title: "Custom conversation demo",
    summary: "Deterministic responses across specialist Guide agents.",
    body: "Guide is set up to route merchant questions to analytics, settlement recon, local intelligence, alerting, device health, and support agents.",
    bullets: [
      "Agent-specific thinking state before each answer",
      "Scripted prompt-response pairs for demo playback",
      "Specialist responses for merchant operations",
    ],
    footer: "This is a deterministic demo flow for controlled walkthroughs.",
  },
  nextActions: [],
  facts: [
    { label: "Mode", value: "Custom conversation demo" },
    { label: "Agents", value: "6 specialist flows" },
    { label: "Source", value: "Custom PDF script" },
    { label: "Output style", value: "Short and actionable" },
  ],
  followUpSuggestions: [],
  lastUpdated: "Just now",
}

const CUSTOM_CONVERSATION_ROWS: CustomConversationDemoRow[] = [
  {
    agentName: "Analytics Agent",
    prompt: "How much did I earn this month?",
    response:
      "You've processed ₹3,84,000 this month so far (1-28 Apr). That's up 9% compared to March. Your best day was April 14th with ₹28,500.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "What time of day do I get the most payments?",
    response:
      "Your busiest hours are 12pm-2pm and 7pm-9pm. About 61% of your daily transactions happen in these two windows.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "How many UPI payments did I get this week?",
    response:
      "You received 312 UPI payments this week, totalling ₹1,12,400. UPI accounts for 67% of all your transactions this week.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "How many payments failed today?",
    response:
      "12 payments failed today. The most common reason was network timeout (8 out of 12). All failures were on Device D-004 at your Koramangala store.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "Which store has the most payment failures?",
    response:
      "Your BTM Layout store has the highest failure rate this month at 8.3%. Your other stores are averaging 2.1%.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "Which of my stores made the most money this month?",
    response:
      "Your Jayanagar store is leading this month with ₹1,62,000. Koramangala is second at ₹1,38,000 and BTM Layout third at ₹84,000.",
  },
  {
    agentName: "Analytics Agent",
    prompt: "Which machine has the most errors",
    response:
      "Device D-004 at your BTM Layout store has 23 errors this month - the highest across all your devices.",
  },
  {
    agentName: "2 Way Settlement Recon",
    prompt: "Was my settlement credited today?",
    response:
      "Yes, ₹48,320 was settled to your account today at 11:42am. Reference number: PINE2904817. This covers transactions from April 27th.",
  },
  {
    agentName: "2 Way Settlement Recon",
    prompt: "How much was I settled on last week?",
    response:
      "Last week (Apr 21-27) you received 3 settlements totalling ₹2,21,500. Monday: ₹68,000. Wednesday: ₹79,500. Friday: ₹74,000.",
  },
  {
    agentName: "2 Way Settlement Recon",
    prompt:
      "Did all of yesterday's transactions get settled or are some still pending?",
    response:
      "Out of 84 transactions yesterday worth ₹48,320, 79 are settled (₹45,200). 5 transactions worth ₹3,120 are pending and will be settled by tomorrow at 11am.",
  },
  {
    agentName: "2 Way Settlement Recon",
    prompt:
      "How many transactions from last week were processed but never settled?",
    response:
      "3 transactions from last week totalling ₹4,200 were processed but not yet settled. 2 are in the next batch and 1 is under review.",
  },
  {
    agentName: "Local Intelligence Agent",
    prompt: "How am I doing compared to other businesses near me",
    response:
      "Among 87 businesses of your category in 560034, your GTV of ₹3,84,000 this month ranks you #14. The top merchant in your area processed ₹9,20,000.",
  },
  {
    agentName: "Local Intelligence Agent",
    prompt: "Am I above or below average for my area",
    response:
      "You are above average. The median GTV for restaurants in your pincode is ₹2,10,000 this month. You are processing 83% more than the median merchant near you.",
  },
  {
    agentName: "Alert notification",
    prompt: "Alert me if my transaction count drops suddenly during peak hours",
    response:
      "Sure! I've noticed your peak hours are 12pm-2pm. I will send a push notification if transactions drop by more than 30% during this window on any day.",
  },
  {
    agentName: "Alert notification",
    prompt: "Warn me if refunds spike suddenly at any of my stores",
    response:
      "I will send a push notification if refunds at any store spike by more than 20% compared to last week's daily average.",
  },
  {
    agentName: "Device Health Check",
    prompt: "Check my device at Koramangala store",
    response:
      "Device D-002 at Koramangala is fully healthy. Last transaction was 14 minutes ago. Battery is at 87%, network signal is strong, and printer paper is sufficient.",
  },
  {
    agentName: "Device Health Check",
    prompt: "My device is not connecting to the internet",
    response:
      "Yes, Device D-001 at Koramangala is experiencing higher than usual response times - averaging 8 seconds per transaction versus your usual 2 seconds. This is a network latency issue, not a device fault. Your local network may be congested. Try restarting your router.",
  },
  {
    agentName: "Device Health Check",
    prompt:
      "My device shuts down randomly during transactions - could it be the battery?",
    response:
      "Yes, Device D-004 has logged 6 unexpected shutdowns in the last 3 days - all when battery was below 20%. This is a battery fault, not a software issue. Random shutdowns mid-transaction can cause payment failures and reconciliation issues. I'll prioritise this as an urgent service request. Shall I redirect you to support so you can raise a ticket?",
  },
  {
    agentName: "Support Agent",
    prompt: "How do I add a new store to my account?",
    response:
      "To add a new store, go to Settings > Stores > Add New Store. You'll need your store's GST number, address, and bank account details ready. Verification usually takes 2 business days.",
  },
  {
    agentName: "Support Agent",
    prompt: "Can I accept international cards on my device?",
    response:
      "Yes, Pine devices support international Visa and Mastercard payments. However, American Express and Diners Club depend on your specific merchant agreement. Dynamic Currency Conversion, which lets foreign customers pay in their home currency, is not enabled by default. Want me to raise a request to enable it?",
  },
]

const CUSTOM_CONVERSATION_DEMO_OUTCOMES: Record<string, DemoNode> =
  Object.fromEntries(
    CUSTOM_CONVERSATION_ROWS.map((row) => [
      normalizePromptKey(row.prompt),
      createCustomConversationDemoOutcome(row),
    ])
  )

const ALL_DEMO_OUTCOMES: Record<string, DemoNode> = {
  ...DEMO_OUTCOMES,
  ...CUSTOM_CONVERSATION_DEMO_OUTCOMES,
}

function createCustomConversationDemoOutcome(
  row: CustomConversationDemoRow
): DemoNode {
  const followUps = getCustomConversationFollowUps(row)

  return {
    response: row.response,
    agentName: row.agentName,
    artifact: {
      label: row.agentName,
      title: row.prompt,
      summary: `${row.agentName} handled this custom demo scenario.`,
      body: row.response,
      bullets: createResponseBullets(row.response),
      footer: "Response source: Custom conversation demo script.",
    },
    nextActions: followUps,
    facts: [
      { label: "Agent", value: row.agentName },
      { label: "Scenario", value: getAgentScenarioLabel(row.agentName) },
      { label: "Mode", value: "Scripted response" },
      { label: "Status", value: "Ready for demo" },
    ],
    followUpSuggestions: followUps,
    lastUpdated: "Just now",
  }
}

function getCustomConversationFollowUps(row: CustomConversationDemoRow) {
  return CUSTOM_CONVERSATION_ROWS.filter(
    (candidate) =>
      candidate.agentName === row.agentName && candidate.prompt !== row.prompt
  )
    .map((candidate) => candidate.prompt)
    .slice(0, 3)
}

function createResponseBullets(response: string) {
  const bullets = response
    .split(/\.\s+|\n+/)
    .map((line) => line.trim().replace(/\.$/, ""))
    .filter(Boolean)
    .slice(0, 3)

  return bullets.length > 0 ? bullets : ["Scripted response ready"]
}

function getAgentScenarioLabel(agentName: string) {
  switch (agentName) {
    case "Analytics Agent":
      return "Business analytics"
    case "2 Way Settlement Recon":
      return "Settlement reconciliation"
    case "Local Intelligence Agent":
      return "Local benchmarking"
    case "Alert notification":
      return "Alert automation"
    case "Device Health Check":
      return "Device diagnostics"
    case "Support Agent":
      return "Merchant support"
    default:
      return "Guide"
  }
}

function createSeededConversation({
  id,
  title,
  preview,
  starterPrompt,
  lastUpdated,
}: {
  id: string
  title: string
  preview: string
  starterPrompt: string
  lastUpdated: string
}): DemoConversation {
  const outcome = ALL_DEMO_OUTCOMES[normalizePromptKey(starterPrompt)]

  return {
    id,
    title,
    preview,
    isReadOnly: true,
    merchantName: "Pine Bistro Collective",
    merchantId: "Demo merchant",
    status: "Ready",
    stageLabel: "Business insight",
    channel: "Guide demo",
    owner: "Guide",
    domain: "business",
    lastUpdated,
    suggestions: outcome.followUpSuggestions,
    messages: [
      {
        id: `${id}-u1`,
        role: "user",
        content: starterPrompt,
      },
      {
        id: `${id}-a1`,
        role: "assistant",
        content: outcome.response,
      },
    ],
    artifact: outcome.artifact,
    nextActions: outcome.nextActions,
    facts: outcome.facts,
  }
}

type SeededSupportHistorySpec = {
  id: string
  title: string
  preview: string
  prompt: string
  response: string
  productId: string
  productLabel: string
  topicId: string
  topicLabel: string
  articleId: string
  issueTitle: string
  reference: string
  status: SupportTicketRecord["status"]
  lastUpdated: string
  priority: SupportTicketRecord["priority"]
  diagnostic?: SupportDiagnosticResult
}

const SEEDED_SUPPORT_HISTORY: SeededSupportHistorySpec[] = [
  {
    id: "support-touch-terminal",
    title: "Touch terminal not responding",
    preview: "Device diagnostics found a network issue. Ticket PL-DEMO01 is open.",
    prompt: "My Touch terminal is not responding during a transaction.",
    response: "I ran a device health check and found a connectivity issue. I’ve attached the diagnostic details to your support ticket.",
    productId: "touch",
    productLabel: "Pine Touch",
    topicId: "terminal-and-hardware-issues",
    topicLabel: "Terminal & Hardware Issue",
    articleId: "pos-terminal-not-responding-during-a-transaction",
    issueTitle: "PoS terminal not responding during a transaction",
    reference: "PL-DEMO01",
    status: "open",
    lastUpdated: "Today, 11:42 AM",
    priority: "urgent",
    diagnostic: createSeededDiagnostic("failed", "The terminal could not reach the payment gateway. Internet connectivity failed validation."),
  },
  {
    id: "support-checkout-failed-payment",
    title: "Failed Pine Checkout transaction",
    preview: "Payment acceptance guidance shared. Ticket PL-DEMO02 is open.",
    prompt: "A Pine Checkout transaction failed. What should I do?",
    response: "I’ve captured the failed-transaction details and shared the recommended payment acceptance checks with the support team.",
    productId: "pine-checkout",
    productLabel: "Pine Checkout",
    topicId: "payment-acceptance",
    topicLabel: "Payment acceptance",
    articleId: "failed-transaction-what-to-do",
    issueTitle: "Failed transaction — what to do",
    reference: "PL-DEMO02",
    status: "open",
    lastUpdated: "Today, 10:28 AM",
    priority: "high",
  },
  {
    id: "support-settlement-missing",
    title: "Settlement not received",
    preview: "Settlement guidance completed. Ticket PL-DEMO03 is closed.",
    prompt: "My settlement has not been received yet.",
    response: "I reviewed the settlement timing and MPR guidance with you. The support follow-up is now marked as resolved.",
    productId: "touch",
    productLabel: "Pine Touch",
    topicId: "settlements-and-mpr",
    topicLabel: "Settlements & MPR",
    articleId: "settlement-not-received-what-to-do",
    issueTitle: "Settlement not received — what to do",
    reference: "PL-DEMO03",
    status: "closed",
    lastUpdated: "Yesterday, 6:16 PM",
    priority: "medium",
  },
  {
    id: "support-upi-qr",
    title: "UPI QR not working",
    preview: "QR troubleshooting shared. Ticket PL-DEMO04 is open.",
    prompt: "My UPI QR is not working at checkout.",
    response: "I’ve recorded the UPI QR issue and shared the troubleshooting steps while support reviews the request.",
    productId: "upi",
    productLabel: "UPI",
    topicId: "upi-qr-and-collect",
    topicLabel: "UPI QR & Collect",
    articleId: "upi-qr-not-working",
    issueTitle: "UPI QR not working at checkout",
    reference: "PL-DEMO04",
    status: "open",
    lastUpdated: "Yesterday, 2:48 PM",
    priority: "high",
  },
  {
    id: "support-voicepod",
    title: "VoicePod not announcing payments",
    preview: "Device diagnostics completed. Ticket PL-DEMO05 is closed.",
    prompt: "My VoicePod is not announcing payments.",
    response: "I checked the VoicePod connectivity and playback path. Support resolved the issue after the diagnostic review.",
    productId: "voicepod",
    productLabel: "Pine VoicePod",
    topicId: "voicepod-and-soundbox",
    topicLabel: "VoicePod & Soundbox",
    articleId: "voicepod-not-announcing-payments",
    issueTitle: "VoicePod not announcing payments",
    reference: "PL-DEMO05",
    status: "closed",
    lastUpdated: "Mon, 4:05 PM",
    priority: "medium",
    diagnostic: createSeededDiagnostic("degraded", "Network latency was elevated during the VoicePod check. The connection was restored during support follow-up."),
  },
  {
    id: "support-report-download",
    title: "Report download failed",
    preview: "Report-support guidance shared. Ticket PL-DEMO06 is open.",
    prompt: "My report download failed.",
    response: "I’ve captured the failed report download and shared the report-access checks with the support team.",
    productId: "growthhub",
    productLabel: "Pine GrowthHub",
    topicId: "reports-and-analytics",
    topicLabel: "Reports & Analytics",
    articleId: "report-download-failed",
    issueTitle: "Report download failed",
    reference: "PL-DEMO06",
    status: "open",
    lastUpdated: "Mon, 1:20 PM",
    priority: "medium",
  },
  {
    id: "support-refund-pending",
    title: "Refund not processed",
    preview: "Pending-refund support started. Ticket PL-DEMO07 is open.",
    prompt: "My refund has not been processed yet.",
    response: "I’ve captured the pending refund details and started the support follow-up for this transaction.",
    productId: "pine-checkout",
    productLabel: "Pine Checkout",
    topicId: "refunds-and-voids",
    topicLabel: "Refunds & Voids",
    articleId: "refund-not-processed",
    issueTitle: "Refund not processed",
    reference: "PL-DEMO07",
    status: "open",
    lastUpdated: "Sun, 5:34 PM",
    priority: "high",
  },
  {
    id: "support-receipt-printer",
    title: "Receipt not printing",
    preview: "Printer failure found in diagnostics. Ticket PL-DEMO08 is closed.",
    prompt: "My Touch terminal is not printing receipts.",
    response: "The device health check found a printer-path issue. Support resolved the printer error after the ticket review.",
    productId: "touch",
    productLabel: "Pine Touch",
    topicId: "paper-roll-and-printer",
    topicLabel: "Paper Roll & Printer",
    articleId: "receipt-not-printing",
    issueTitle: "Receipt not printing",
    reference: "PL-DEMO08",
    status: "closed",
    lastUpdated: "Sun, 11:05 AM",
    priority: "medium",
    diagnostic: createSeededDiagnostic("failed", "The printer path did not pass validation. A paper-roll alignment issue was identified during the health check."),
  },
  {
    id: "support-dcc-option",
    title: "DCC option not visible",
    preview: "DCC and forex guidance shared. Ticket PL-DEMO09 is open.",
    prompt: "The DCC option is not visible for an international card.",
    response: "I’ve recorded the DCC availability issue and shared the eligibility checks with the support team.",
    productId: "dcc",
    productLabel: "DCC",
    topicId: "dcc-and-forex",
    topicLabel: "DCC & Forex",
    articleId: "dcc-option-not-visible",
    issueTitle: "DCC option not visible",
    reference: "PL-DEMO09",
    status: "open",
    lastUpdated: "Sat, 3:50 PM",
    priority: "low",
  },
  {
    id: "support-vas-activation",
    title: "VAS activation pending",
    preview: "Merchant-services guidance shared. Ticket PL-DEMO10 is closed.",
    prompt: "My VAS activation is still pending.",
    response: "I reviewed the VAS activation timeline and support completed the requested follow-up.",
    productId: "vas",
    productLabel: "VAS",
    topicId: "merchant-services",
    topicLabel: "Merchant Services",
    articleId: "vas-activation-pending",
    issueTitle: "VAS activation pending",
    reference: "PL-DEMO10",
    status: "closed",
    lastUpdated: "Fri, 12:10 PM",
    priority: "low",
  },
]

function createSeededDiagnostic(
  status: SupportDiagnosticResult["status"],
  summary: string
): SupportDiagnosticResult {
  const printerFailure = summary.toLowerCase().includes("printer")
  const networkFailure = summary.toLowerCase().includes("gateway")

  return {
    runId: `diag-history-${status}-${printerFailure ? "printer" : networkFailure ? "network" : "voicepod"}`,
    status,
    summary,
    checks: [
      { label: "Battery health", status: "pass", detail: "Battery charge is within the normal operating range." },
      { label: "Screen responsiveness", status: "pass", detail: "Touch response and display refresh are behaving normally." },
      {
        label: "Printer and receipt path",
        status: printerFailure ? "fail" : "pass",
        detail: printerFailure ? summary : "Printer head and receipt feed checks completed successfully.",
      },
      {
        label: "Internet connectivity",
        status: networkFailure ? "fail" : status === "degraded" ? "warn" : "pass",
        detail: networkFailure || status === "degraded" ? summary : "The device reached payment services without delay.",
      },
    ],
    stepsTried: [
      "Reviewed the guided troubleshooting steps in Support",
      "Ran inline device health check",
      "Captured the diagnostic outcome for support follow-up",
    ],
  }
}

function createSeededSupportConversations(): DemoConversation[] {
  return SEEDED_SUPPORT_HISTORY.map((spec) => {
    const ticket: SupportTicketRecord = {
      id: `seed-guide-ticket-${spec.id}`,
      reference: spec.reference,
      merchantId: "Demo merchant",
      merchantName: "Pine Bistro Collective",
      productId: spec.productId,
      productLabel: spec.productLabel,
      topicId: spec.topicId,
      topicLabel: spec.topicLabel,
      articleId: spec.articleId,
      issueTitle: spec.issueTitle,
      deviceId: spec.diagnostic ? "TOU-DEMO-01" : null,
      diagnosticRunId: spec.diagnostic?.runId ?? null,
      stepsTried: spec.diagnostic?.stepsTried ?? ["Reviewed the recommended support guidance"],
      priority: spec.priority,
      notes: spec.status === "closed" ? "Issue resolved after support follow-up." : "",
      attachments: [],
      createdAt: "2026-09-18T08:30:00.000Z",
      updatedAt: "2026-09-21T10:30:00.000Z",
      status: spec.status,
    }

    return {
      id: spec.id,
      title: spec.title,
      preview: spec.preview,
      isReadOnly: true,
      merchantName: "Pine Bistro Collective",
      merchantId: "Demo merchant",
      status: "Ready",
      stageLabel: "Merchant support",
      channel: "Guide Support",
      owner: "Pine Support",
      domain: "support",
      lastUpdated: spec.lastUpdated,
      suggestions: [],
      messages: [
        { id: `${spec.id}-u1`, role: "user", content: spec.prompt, route: "support" },
        {
          id: `${spec.id}-a1`,
          role: "assistant",
          content: spec.response,
          route: "support",
          supportAction: {
            kind: "history-summary",
            productLabel: spec.productLabel,
            topicLabel: spec.topicLabel,
            diagnostic: spec.diagnostic,
            ticket,
          },
        },
      ],
      artifact: GENERIC_DEMO_OUTCOME.artifact,
      nextActions: [],
      facts: [
        { label: "Product", value: spec.productLabel },
        { label: "Support status", value: spec.status === "open" ? "Open" : "Closed" },
        { label: "Ticket", value: spec.reference },
      ],
    }
  })
}

const CONVERSATION_TEMPLATES: DemoConversation[] = [
  {
    id: NEW_CHAT_ID,
    title: "New conversation",
    preview: DEFAULT_NEW_CHAT_PREVIEW,
    isReadOnly: false,
    merchantName: "Pine Bistro Collective",
    merchantId: "Demo merchant",
    status: "Ready",
    stageLabel: "Custom demo",
    channel: "Guide demo",
    owner: "Guide",
    domain: "business",
    lastUpdated: "Ready now",
    suggestions: [],
    messages: [],
    artifact: GENERIC_DEMO_OUTCOME.artifact,
    nextActions: GENERIC_DEMO_OUTCOME.nextActions,
    facts: GENERIC_DEMO_OUTCOME.facts,
  },
  createSeededConversation({
    id: "business-performance",
    title: "Business performance",
    preview:
      "Understand today’s growth, missed upside, and underperforming hours.",
    starterPrompt: BUSINESS_PERFORMANCE_PROMPT,
    lastUpdated: "9:18 AM",
  }),
  createSeededConversation({
    id: "revenue-loss",
    title: "Revenue leakage",
    preview: "See where failed payments and weak windows are costing revenue.",
    starterPrompt: REVENUE_LOSS_PROMPT,
    lastUpdated: "10:42 AM",
  }),
  createSeededConversation({
    id: "peer-comparison",
    title: "Peer comparison",
    preview:
      "Benchmark the business against stronger merchants and growth leaders.",
    starterPrompt: PEER_COMPARISON_PROMPT,
    lastUpdated: "12:05 PM",
  }),
]

function cloneMessage(message: ChatMessage): ChatMessage {
  return { ...message }
}

function cloneArtifact(artifact: DemoArtifact): DemoArtifact {
  return {
    ...artifact,
    bullets: [...artifact.bullets],
  }
}

function cloneFact(fact: DemoFact): DemoFact {
  return { ...fact }
}

function cloneConversation(conversation: DemoConversation): DemoConversation {
  return {
    ...conversation,
    suggestions: [...conversation.suggestions],
    messages: conversation.messages.map(cloneMessage),
    artifact: cloneArtifact(conversation.artifact),
    nextActions: [...conversation.nextActions],
    facts: conversation.facts.map(cloneFact),
  }
}

function sanitizeMessages(messages: ChatMessage[]) {
  return messages
    .filter((message) => !message.isLoadingPlaceholder)
    .map((message) => {
      return {
        ...message,
        isLoadingPlaceholder: false,
        isStreaming: false,
      }
    })
}

function createHistoryConversationId() {
  return `history-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function createArchivedConversation(
  conversation: DemoConversation,
  overrides?: Partial<DemoConversation>
): DemoConversation {
  return {
    ...cloneConversation(conversation),
    ...overrides,
    id:
      conversation.id === NEW_CHAT_ID
        ? createHistoryConversationId()
        : conversation.id,
    isReadOnly: conversation.isReadOnly,
    messages: sanitizeMessages(conversation.messages),
  }
}

function readPersistedHistory(): PersistedPineAiHistory | null {
  if (typeof window === "undefined") {
    return null
  }

  try {
    const rawValue =
      window.localStorage.getItem(GUIDE_HISTORY_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_PINE_AI_HISTORY_STORAGE_KEY)

    if (!rawValue) {
      return null
    }

    const parsedValue = JSON.parse(rawValue) as PersistedPineAiHistory

    return {
      archivedConversations: Array.isArray(parsedValue.archivedConversations)
        ? parsedValue.archivedConversations.map((conversation) =>
            createArchivedConversation(conversation)
          )
        : [],
      activeDraft: parsedValue.activeDraft
        ? {
            ...cloneConversation(parsedValue.activeDraft),
            isReadOnly: false,
            id: NEW_CHAT_ID,
            messages: sanitizeMessages(parsedValue.activeDraft.messages),
          }
        : null,
    }
  } catch {
    return null
  }
}

function isScheduledReport(value: unknown): value is ScheduledReport {
  if (!value || typeof value !== "object") {
    return false
  }

  const report = value as ScheduledReport

  return (
    typeof report.id === "string" &&
    typeof report.title === "string" &&
    typeof report.metric === "string" &&
    (report.condition === "exceeds" || report.condition === "drops below") &&
    typeof report.threshold === "string" &&
    typeof report.frequency === "string" &&
    typeof report.notificationChannel === "string" &&
    typeof report.agentName === "string" &&
    typeof report.sourcePrompt === "string" &&
    typeof report.createdAt === "string" &&
    (report.status === "active" || report.status === "paused")
  )
}

function readPersistedScheduledReports(): ScheduledReport[] {
  if (typeof window === "undefined") {
    return []
  }

  try {
    const rawValue = window.localStorage.getItem(
      PINE_AI_SCHEDULED_REPORTS_STORAGE_KEY
    )

    if (!rawValue) {
      return []
    }

    const parsedValue = JSON.parse(rawValue) as unknown

    return Array.isArray(parsedValue)
      ? parsedValue.filter(isScheduledReport)
      : []
  } catch {
    return []
  }
}

// Scheduled tasks that now live on their own agent page (their runs arrive
// in that agent's conversation), so they're left out of this list.
const TASKS_WITH_AGENT_PAGE = new Set(["daily_business_snapshot"])

function createInitialScheduledReports() {
  return loadScheduledReports().filter(
    (report) => !TASKS_WITH_AGENT_PAGE.has(report.sourceTaskId ?? "")
  )
}

function loadScheduledReports() {
  const persistedReports = readPersistedScheduledReports()

  if (persistedReports.length >= SEEDED_SCHEDULED_REPORTS.length) {
    return persistedReports
  }

  const persistedReportIds = new Set(
    persistedReports.map((report) => report.id)
  )
  const availableSeededReports = SEEDED_SCHEDULED_REPORTS.filter(
    (report) => !persistedReportIds.has(report.id)
  )

  return [...persistedReports, ...availableSeededReports].slice(
    0,
    SEEDED_SCHEDULED_REPORTS.length
  )
}

function isUserTaskInstruction(value: unknown): value is UserTaskInstruction {
  if (!value || typeof value !== "object") {
    return false
  }

  const task = value as UserTaskInstruction

  return (
    typeof task.id === "string" &&
    typeof task.name === "string" &&
    typeof task.description === "string" &&
    typeof task.instructions === "string" &&
    typeof task.createdAt === "string" &&
    typeof task.updatedAt === "string"
  )
}

function readPersistedMyTasks(): UserTaskInstruction[] {
  if (typeof window === "undefined") {
    return []
  }

  try {
    const rawValue = window.localStorage.getItem(PINE_AI_MY_TASKS_STORAGE_KEY)

    if (!rawValue) {
      return []
    }

    const parsedValue = JSON.parse(rawValue) as unknown

    return Array.isArray(parsedValue)
      ? parsedValue.filter(isUserTaskInstruction)
      : []
  } catch {
    return []
  }
}

function createScheduledReportId() {
  return `scheduled-report-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`
}

function createUserTaskInstructionId() {
  return `my-task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function createTaskInstructionPrompt(task: AiAssistantTask) {
  return task.merchantFacingPrompt
}

function createDefaultTaskScheduleDraft(
  task?: AiAssistantTask | null
): AssistantTaskScheduleDraft {
  return {
    startDate: "",
    startTime: DEFAULT_TASK_START_TIME,
    frequency: "",
    notifyVia: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    instructions: task ? createTaskInstructionPrompt(task) : "",
  }
}

function createTemplateTaskComposerState(
  task: AiAssistantTask
): AssistantTaskComposerState {
  const scheduleDraft = createDefaultTaskScheduleDraft(task)

  return {
    source: "template",
    sourceTaskId: task.id,
    triggerType: task.triggerType,
    category: task.category,
    agents: task.agents,
    draft: {
      ...scheduleDraft,
      name: task.name,
      description: task.description,
      scheduleEnabled: true,
    },
  }
}

function createMyTaskComposerState(
  task: UserTaskInstruction
): AssistantTaskComposerState {
  const scheduleDraft = createDefaultTaskScheduleDraft()

  return {
    source: "custom",
    sourceTaskId: task.id,
    category: "My tasks",
    agents: [],
    draft: {
      ...scheduleDraft,
      name: task.name,
      description: task.description,
      instructions: task.instructions,
      scheduleEnabled: true,
    },
  }
}

function createBlankTaskComposerState(): AssistantTaskComposerState {
  const scheduleDraft = createDefaultTaskScheduleDraft()

  return {
    source: "custom",
    category: "My tasks",
    agents: [],
    draft: {
      ...scheduleDraft,
      name: "",
      description: "",
      scheduleEnabled: true,
    },
  }
}

function createTasksHref(showCustomTasks = false) {
  const params = new URLSearchParams({ view: "tasks" })

  if (showCustomTasks) {
    params.set("variant", PINE_AI_CUSTOM_TASKS_VARIANT)
  }

  return `/pine-ai?${params.toString()}`
}

function formatTaskScheduleSummary(draft: AssistantTaskScheduleDraft) {
  const frequency = draft.frequency || "Scheduled"
  const time = formatTimeDisplay(draft.startTime)

  if (draft.startDate && draft.frequency === "Once") {
    return `${formatDateDisplay(draft.startDate)} at ${time}`
  }

  return `${frequency} at ${time}`
}

function getScheduledReportSchedule(report: ScheduledReport) {
  return report.scheduleSummary ?? `${report.condition} ${report.threshold}`
}

function getScheduledTaskDescription(report: ScheduledReport) {
  const instructions = report.instructions?.trim()

  if (instructions) {
    return instructions
  }

  const sourcePrompt = report.sourcePrompt.trim()

  if (sourcePrompt) {
    return sourcePrompt
  }

  return getScheduledReportSchedule(report)
}

function parseScheduledRunBaseDate(report: ScheduledReport) {
  if (report.scheduledTime) {
    const scheduledDate = new Date(report.scheduledTime.replace(" ", "T"))

    if (!Number.isNaN(scheduledDate.getTime())) {
      return scheduledDate
    }
  }

  const createdDate = new Date(report.createdAt)

  if (!Number.isNaN(createdDate.getTime())) {
    return createdDate
  }

  return new Date("2026-01-01T10:00:00.000Z")
}

function getScheduledRunIntervalMs(frequency: string) {
  const normalizedFrequency = frequency.toLowerCase()
  const dayMs = 24 * 60 * 60 * 1000

  if (normalizedFrequency.includes("month")) {
    return 30 * dayMs
  }

  if (normalizedFrequency.includes("week")) {
    return 7 * dayMs
  }

  return dayMs
}

function createScheduledTaskRuns(report: ScheduledReport): ScheduledTaskRun[] {
  const taskName = report.taskName ?? report.title
  const description = getScheduledTaskDescription(report)
  const schedule = getScheduledReportSchedule(report)
  const baseDate = parseScheduledRunBaseDate(report)
  const intervalMs = getScheduledRunIntervalMs(report.frequency)
  const runOutcomes = [
    "Guide completed the scheduled check and did not detect a critical change.",
    "Guide reviewed the task inputs and found activity within the expected range.",
    "Guide completed the run and kept monitoring active for the next cycle.",
    "Guide compared the latest run with the prior cycle and found no urgent exception.",
    "Guide checked the configured trigger and kept the task status unchanged.",
    "Guide reviewed the scheduled inputs and found the task ready for the next cycle.",
    "Guide completed the historical check and recorded the response for review.",
  ]

  return runOutcomes.map((outcome, index) => {
    const ranAt = new Date(baseDate.getTime() - index * intervalMs)
    const ranAtValue = ranAt.toISOString()
    const status =
      index === 0 ? "Processing" : index === 1 ? "Failed" : "Completed"

    return {
      id: `${report.id}-run-${index + 1}`,
      ranAt: ranAtValue,
      status,
      summary:
        index === 0
          ? `${taskName} is currently checking ${schedule}.`
          : index === 1
            ? `${taskName} failed during its previous scheduled check.`
          : `${taskName} completed its scheduled check.`,
      response: `Guide ran "${taskName}" on ${formatScheduledReportTimestamp(
        ranAtValue
      )}.\n\n${outcome}\n\nTask description: ${description}\nTrigger: ${schedule}\nFrequency: ${report.frequency}\nNotification: ${
        report.notificationChannel || SCHEDULED_TASK_NOTIFICATION_CHANNEL
      }`,
    }
  })
}

function getConversationTemplate(conversationId: string) {
  return CONVERSATION_TEMPLATES.find(
    (conversation) => conversation.id === conversationId
  )
}

function createInitialConversations(persistedHistory: PersistedPineAiHistory | null = null) {
  const templateConversations = [
    ...CONVERSATION_TEMPLATES,
    ...createSeededSupportConversations(),
  ].map(cloneConversation)
  const nextNewChat = cloneConversation(getConversationTemplate(NEW_CHAT_ID)!)
  const activeDraft =
    persistedHistory?.activeDraft &&
    persistedHistory.activeDraft.messages.length > 0
      ? {
          ...cloneConversation(persistedHistory.activeDraft),
          id: NEW_CHAT_ID,
          isReadOnly: false,
        }
      : nextNewChat
  // Seeded examples are recreated from their fixed source of truth above. Older
  // prototype sessions may have written an earlier copy to local storage, so
  // discard those persisted copies before composing the history list.
  const archivedConversations =
    persistedHistory?.archivedConversations.filter(
      (conversation) => !SEEDED_HISTORY_IDS.has(conversation.id)
    ) ?? []

  return [
    activeDraft,
    ...archivedConversations,
    ...templateConversations.filter(
      (conversation) => conversation.id !== NEW_CHAT_ID
    ),
  ]
}

function getConversationById(
  conversations: DemoConversation[],
  conversationId: string
) {
  return (
    conversations.find((conversation) => conversation.id === conversationId) ??
    conversations[0]
  )
}

function updateConversation(
  conversations: DemoConversation[],
  conversationId: string,
  updater: (conversation: DemoConversation) => DemoConversation
) {
  return conversations.map((conversation) =>
    conversation.id === conversationId ? updater(conversation) : conversation
  )
}

function getRailConversations(conversations: DemoConversation[]) {
  return conversations.filter((conversation) => conversation.id !== NEW_CHAT_ID)
}

function isSupportConversation(conversation: DemoConversation) {
  if (conversation.domain) return conversation.domain === "support"

  // Migration fallback for pre-domain Guide records. Message routing is more
  // reliable than matching business terms such as "refund" or "settlement".
  return conversation.messages.some((message) => message.route === "support")
}

function createLegacySupportConversation(record: SupportChatRecord): DemoConversation {
  const pageMessages = record.snapshot.page?.messages ?? []
  const messages: ChatMessage[] = pageMessages
    .filter((message) => message.role !== "system")
    .map((message, index) => ({
      id: `legacy-support-${record.id}-${index}`,
      role: message.role === "user" ? "user" : "assistant",
      content: message.content,
      route: "support",
    }))

  if (messages.length === 0) {
    messages.push(
      {
        id: `legacy-support-${record.id}-u1`,
        role: "user",
        content: record.title,
        route: "support",
      },
      {
        id: `legacy-support-${record.id}-a1`,
        role: "assistant",
        content: record.lastMessage,
        route: "support",
      }
    )
  }

  return {
    id: `legacy-support-${record.id}`,
    title: record.title,
    preview: record.lastMessage,
    isReadOnly: false,
    merchantName: record.merchantName,
    merchantId: record.merchantId,
    status: "Ready",
    stageLabel: "Merchant support",
    channel: "Legacy Support",
    owner: "Pine Support",
    domain: "support",
    lastUpdated: new Date(record.updatedAt).toLocaleString(),
    suggestions: [],
    messages,
    artifact: GENERIC_DEMO_OUTCOME.artifact,
    nextActions: [],
    facts: [
      { label: "Product", value: record.productLabel },
      { label: "Support status", value: record.status.replaceAll("_", " ") },
      ...(record.ticketReference ? [{ label: "Ticket", value: record.ticketReference }] : []),
    ],
  }
}

function formatPromptAsTitle(prompt: string) {
  const cleanPrompt = prompt.trim().replace(/\s+/g, " ")
  return cleanPrompt.length <= 34
    ? cleanPrompt
    : `${cleanPrompt.slice(0, 34).trimEnd()}…`
}

function formatScheduledReportTimestamp(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Just now"
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
  })
    .format(date)
    .replace(",", " •")
    .replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase())
}

function formatDateDisplay(value: string) {
  if (!value) {
    return "Select date"
  }

  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

function parseDatePickerValue(value: string) {
  if (!value) {
    return undefined
  }

  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime()) ? undefined : date
}

function formatDatePickerValue(date: Date) {
  return format(date, "yyyy-MM-dd")
}

function formatTimeDisplay(value: string) {
  if (!value) {
    return "Select time"
  }

  const normalizedValue = value.includes("T")
    ? value
    : value.includes(" ")
      ? value.replace(" ", "T")
      : `2000-01-01T${value}`
  const date = new Date(normalizedValue)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  })
    .format(date)
    .replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase())
}

function getScheduledReportTrigger(report: ScheduledReport) {
  return report.scheduledTime
    ? formatTimeDisplay(report.scheduledTime)
    : getScheduledReportSchedule(report)
}

function resolveScheduledReportMetric(normalizedPrompt: string) {
  if (
    normalizedPrompt.includes("payment failure rate") ||
    normalizedPrompt.includes("payment fail rate") ||
    normalizedPrompt.includes("payment failures") ||
    normalizedPrompt.includes("failure rate") ||
    normalizedPrompt.includes("fail rate") ||
    normalizedPrompt.includes("failed payment") ||
    normalizedPrompt.includes("failed payments") ||
    normalizedPrompt.includes("transaction failure") ||
    normalizedPrompt.includes("transaction failures") ||
    normalizedPrompt.includes("decline rate") ||
    normalizedPrompt.includes("declined payment") ||
    normalizedPrompt.includes("declined payments")
  ) {
    return "Payment failure rate"
  }

  if (
    normalizedPrompt.includes("refund rate") ||
    normalizedPrompt.includes("refunds") ||
    normalizedPrompt.includes("refund spike")
  ) {
    return "Refund rate"
  }

  if (
    normalizedPrompt.includes("transaction count") ||
    normalizedPrompt.includes("transactions drop") ||
    normalizedPrompt.includes("transactions fall") ||
    normalizedPrompt.includes("payment count")
  ) {
    return "Transaction count"
  }

  return null
}

function resolveScheduledReportCondition(normalizedPrompt: string) {
  if (
    /\b(drop|drops|dropped|below|under|less than|fall|falls|fell)\b/.test(
      normalizedPrompt
    )
  ) {
    return "drops below" satisfies ScheduleCondition
  }

  if (
    /\b(exceed|exceeds|above|greater than|more than|cross|crosses|breach|breaches|over|spike|spikes)\b/.test(
      normalizedPrompt
    )
  ) {
    return "exceeds" satisfies ScheduleCondition
  }

  return null
}

function resolveScheduledReportThreshold(prompt: string) {
  const percentMatch = prompt.match(/(\d+(?:\.\d+)?)\s*%/)

  if (percentMatch) {
    return `${percentMatch[1]}%`
  }

  const numberAfterConditionMatch = prompt.match(
    /\b(?:exceed|exceeds|above|greater than|more than|cross|crosses|breach|breaches|over|spike|spikes|drop|drops|below|under|less than|fall|falls)\s+(\d+(?:\.\d+)?)(?:\b|$)/i
  )

  return numberAfterConditionMatch?.[1] ?? null
}

function resolveScheduledReportDraft(
  prompt: string
): PendingScheduleDraft | null {
  const normalized = prompt.toLowerCase()
  const hasScheduleIntent =
    /\b(notify|alert|warn|remind|send|tell)\b/.test(normalized) &&
    /\b(when|if)\b/.test(normalized)
  const metric = resolveScheduledReportMetric(normalized)
  const condition = resolveScheduledReportCondition(normalized)
  const threshold = resolveScheduledReportThreshold(prompt)

  if (!hasScheduleIntent || !metric || !condition || !threshold) {
    return null
  }

  return {
    title: `${metric} ${condition} ${threshold}`,
    metric,
    condition,
    threshold,
    frequency: "Every day",
    notificationChannel: SCHEDULED_TASK_NOTIFICATION_CHANNEL,
    agentName: "Alert notification",
    sourcePrompt: prompt,
  }
}

function buildScheduleConfirmationOutcome(
  draft: PendingScheduleDraft
): AssistantOutcome {
  return {
    response: `I can set this up as a scheduled task.\n\n- Metric: **${draft.metric}**\n- Trigger: **${draft.condition} ${draft.threshold}**\n- Check frequency: **${draft.frequency}**\n- Notification: **${draft.notificationChannel}**\n\nConfirm to create this scheduled task.`,
    agentName: draft.agentName,
    pendingScheduleDraft: draft,
    artifact: {
      label: "Scheduled task",
      title: draft.title,
      summary: "Guide parsed a scheduled task from the chat request.",
      body: `The ${draft.agentName} agent will watch ${draft.metric.toLowerCase()} and notify the merchant on ${draft.notificationChannel} when it ${draft.condition} ${draft.threshold}.`,
      bullets: [
        `${draft.metric} ${draft.condition} ${draft.threshold}`,
        `Check frequency: ${draft.frequency}`,
        `Notification channel: ${draft.notificationChannel}`,
      ],
      footer:
        "This is a local prototype schedule until backend scheduling is connected.",
    },
    nextActions: ["Confirm schedule", "Cancel"],
    followUpSuggestions: [],
    lastUpdated: "Awaiting confirmation",
  }
}

function resolveOutcomeKey(prompt: string) {
  const normalized = normalizePromptKey(prompt)

  if (ALL_DEMO_OUTCOMES[normalized]) {
    return normalized
  }

  if (
    normalized.includes("business performing") ||
    normalized.includes("performance today")
  ) {
    return normalizePromptKey(BUSINESS_PERFORMANCE_PROMPT)
  }

  if (normalized.includes("behind others")) {
    return normalizePromptKey(PERFORMANCE_BEHIND_PROMPT)
  }

  if (
    normalized.includes("improve today") ||
    normalized.includes("do today to improve")
  ) {
    return normalizePromptKey(PERFORMANCE_IMPROVE_PROMPT)
  }

  if (normalized.includes("detailed trends") || normalized.includes("trend")) {
    return normalizePromptKey(PERFORMANCE_TRENDS_PROMPT)
  }

  if (
    normalized.includes("losing revenue") ||
    normalized.includes("revenue loss")
  ) {
    return normalizePromptKey(REVENUE_LOSS_PROMPT)
  }

  if (normalized.includes("payment failures")) {
    return normalizePromptKey(REVENUE_FIX_PROMPT)
  }

  if (
    normalized.includes("which store") ||
    normalized.includes("biggest issue")
  ) {
    return normalizePromptKey(REVENUE_STORE_PROMPT)
  }

  if (normalized.includes("recover") && normalized.includes("revenue")) {
    return normalizePromptKey(REVENUE_RECOVER_PROMPT)
  }

  if (
    normalized.includes("compare with other merchants") ||
    normalized.includes("compare with merchants") ||
    normalized.includes("peer comparison")
  ) {
    return normalizePromptKey(PEER_COMPARISON_PROMPT)
  }

  if (normalized.includes("top 20")) {
    return normalizePromptKey(PEER_TOP20_PROMPT)
  }

  if (
    normalized.includes("top merchants") &&
    normalized.includes("differently")
  ) {
    return normalizePromptKey(PEER_DIFFERENT_PROMPT)
  }

  if (normalized.includes("lagging")) {
    return normalizePromptKey(PEER_LAGGING_PROMPT)
  }

  return null
}

function buildAssistantOutcome(
  conversationId: string,
  prompt: string,
  supportCatalog?: SupportCatalog,
  merchantId?: string,
  preferSupport = false
): AssistantOutcome {
  void conversationId
  const supportRoute = supportCatalog
    ? routeGuideSupportInput(supportCatalog, prompt, merchantId)
    : null

  if (supportRoute) {
    if (supportRoute.kind === "classification") {
      return createGuideSupportOutcome(
        "Tell me a little more about the issue, or choose the area that fits best.",
        "Pine Support",
        { kind: "topic-groups", groups: buildGuideSupportTopicGroups(supportCatalog!, merchantId) }
      )
    }

    if (supportRoute.kind === "ticket-status") {
      return createGuideSupportOutcome(
        "I can check an existing support ticket. Share the ticket reference, or open **Support → Issues** to see your current requests.",
        "Pine Support",
        { kind: "ticket-status" }
      )
    }

    return createGuideSupportOutcome(
      buildGuideSupportResponse(supportRoute.selection),
      `${supportRoute.selection.topic.label} agent`,
      { kind: "resolution", selection: supportRoute.selection }
    )
  }

  if (supportCatalog && isAmbiguousGuideInput(prompt)) {
    return createGuideSupportOutcome(
      "Do you need help resolving an issue, or would you like me to analyze your business data? Tell me **support** or **business** and I’ll take the right path.",
      "Guide",
      { kind: "clarification" }
    )
  }

  if (preferSupport && !isExplicitBusinessPrompt(prompt)) {
    return createGuideSupportOutcome(
      "I need one more detail to place this correctly. Is this about a terminal or device, payments, settlements, UPI, DCC, VAS, or training?",
      "Pine Support",
      { kind: "topic-groups", groups: buildGuideSupportTopicGroups(supportCatalog!, merchantId) }
    )
  }

  const scheduleDraft = resolveScheduledReportDraft(prompt)

  if (scheduleDraft) {
    return buildScheduleConfirmationOutcome(scheduleDraft)
  }

  const outcomeKey = resolveOutcomeKey(prompt)
  const outcome = outcomeKey
    ? ALL_DEMO_OUTCOMES[outcomeKey]
    : GENERIC_DEMO_OUTCOME

  return {
    response: outcome.response,
    agentName: outcome.agentName ?? "Guide",
    artifact: outcome.artifact,
    nextActions: outcome.nextActions,
    followUpSuggestions: outcome.followUpSuggestions,
    lastUpdated: outcome.lastUpdated,
  }
}

function createGuideSupportOutcome(
  response: string,
  agentName: string,
  supportAction: GuideSupportAction
): AssistantOutcome {
  return {
    response,
    agentName,
    supportAction,
    artifact: GENERIC_DEMO_OUTCOME.artifact,
    nextActions: [],
    followUpSuggestions: [],
    lastUpdated: "Just now",
  }
}

function startMockAssistantResponseStream({
  fullResponse,
  onChunk,
  intervalMs = 18,
}: StreamOptions) {
  if (!fullResponse) {
    onChunk("", true)
    return () => {}
  }

  let charIndex = 0
  let streamedContent = ""

  const streamInterval = window.setInterval(() => {
    streamedContent += fullResponse[charIndex] ?? ""
    charIndex += 1

    const isDone = charIndex >= fullResponse.length
    onChunk(streamedContent, isDone)

    if (isDone) {
      window.clearInterval(streamInterval)
    }
  }, intervalMs)

  return () => window.clearInterval(streamInterval)
}

function startMockAssistantDelay({
  delayMs = 860,
  onDone,
}: {
  delayMs?: number
  onDone: () => void
}) {
  const timeoutId = window.setTimeout(onDone, delayMs)

  return () => window.clearTimeout(timeoutId)
}

function ThreadRail({
  conversations,
  activeConversationId,
  onSelect,
  className,
}: ThreadRailProps) {
  const railConversations = getRailConversations(conversations)
  const queryConversations = railConversations.filter(
    (conversation) => !isSupportConversation(conversation)
  )
  const supportConversations = railConversations.filter(isSupportConversation)
  const activeConversation = railConversations.find(
    (conversation) => conversation.id === activeConversationId
  )
  const [historyTab, setHistoryTab] = React.useState<"queries" | "support">(
    () => (activeConversation && isSupportConversation(activeConversation) ? "support" : "queries")
  )

  React.useEffect(() => {
    if (activeConversation) {
      setHistoryTab(isSupportConversation(activeConversation) ? "support" : "queries")
    }
  }, [activeConversation])

  const visibleConversations = historyTab === "queries" ? queryConversations : supportConversations

  const renderConversation = (conversation: DemoConversation) => {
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
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        <div className="space-y-3">
          <div
            role="tablist"
            aria-label="Chat history type"
            className="inline-flex w-fit items-center gap-1"
          >
            {([
              ["queries", "Queries"],
              ["support", "Support"],
            ] as const).map(([tab, label]) => {
              const isSelected = historyTab === tab

              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`guide-history-panel-${tab}`}
                  tabIndex={isSelected ? 0 : -1}
                  className={cn(
                    "h-7 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    isSelected
                      ? "bg-background text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  onClick={() => setHistoryTab(tab)}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
                    event.preventDefault()
                    setHistoryTab(tab === "queries" ? "support" : "queries")
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
          <div
            id={`guide-history-panel-${historyTab}`}
            role="tabpanel"
            aria-label={`${historyTab === "queries" ? "Queries" : "Support"} history`}
            className="flex flex-col gap-1"
          >
            {visibleConversations.length > 0 ? (
              visibleConversations.map(renderConversation)
            ) : (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                No {historyTab === "queries" ? "queries" : "support conversations"} yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function SuggestionRow({
  suggestions,
  disabled,
  onSelect,
}: SuggestionRowProps) {
  return (
    <>
      <style jsx>{`
        @keyframes pine-followup-in {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion, index) => (
          <button
            key={suggestion}
            type="button"
            className={cn(
              "inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-foreground transition-[background-color,color,transform] duration-200 ease-out hover:bg-muted/70 hover:text-foreground",
              disabled && "pointer-events-none opacity-50"
            )}
            style={{
              animation: disabled
                ? undefined
                : `pine-followup-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both`,
              animationDelay: disabled ? undefined : `${index * 80}ms`,
            }}
            onClick={() => onSelect(suggestion)}
            disabled={disabled}
          >
            <span>{suggestion}</span>
            <Forward2 size={24} className="size-4 shrink-0" />
          </button>
        ))}
      </div>
    </>
  )
}

function InitiatorPromptGroups({ context, compact = false, onSelect }: InitiatorPromptGroupsProps) {
  const prompts = getGuidePromptGroups(context).flatMap((group) =>
    group.prompts.slice(0, 2)
  )
  return (
    <div className={cn("flex flex-col items-start", compact ? "gap-1.5" : "gap-3")}>
      {prompts.map((prompt) => (
        <Button
          key={prompt.id}
          type="button"
          variant="ghost"
          onClick={() => onSelect(prompt)}
          className={cn(
            "inline-flex max-w-full justify-start gap-3 rounded-full bg-muted text-left font-medium text-foreground hover:bg-muted/75",
            compact ? "h-9 px-3 text-sm" : "min-h-12 px-4 py-3 text-base"
          )}
          aria-label={prompt.prompt}
        >
          <span className="truncate">{prompt.label}</span>
          <Forward2 size={20} className="size-5 shrink-0" />
        </Button>
      ))}
    </div>
  )
}

function GuideVoiceNoteMessage({ voiceNote }: { voiceNote: VoiceNote }) {
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = React.useState(false)

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (audio.paused) {
      try {
        await audio.play()
        setIsPlaying(true)
      } catch {
        toast.error("Guide couldn't play this voice note")
      }
      return
    }

    audio.pause()
    setIsPlaying(false)
  }

  return (
    <div className="overflow-hidden rounded-[20px] rounded-tr-[4px] bg-muted text-foreground">
      <audio
        ref={audioRef}
        src={voiceNote.audioUrl}
        preload="metadata"
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
      <div className="flex items-center gap-3 px-4 py-3">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
          onClick={() => void togglePlayback()}
          className="size-9 shrink-0 rounded-full bg-background/80 text-foreground hover:bg-background"
        >
          {isPlaying ? <Pause size={18} /> : <Play className="size-[18px]" />}
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium">Voice message</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {formatVoiceNoteDuration(voiceNote.durationMs)}
            </span>
          </div>
          <AudioWaveform
            levels={voiceNote.waveform}
            label="Voice message waveform"
            className="mt-1.5 h-6 opacity-75"
          />
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-2.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Transcript
        </p>
        <p className="mt-1 text-sm leading-5 text-foreground">
          {voiceNote.transcript}
        </p>
      </div>
    </div>
  )
}

function GuideSupportActionCard({
  messageId,
  action,
  disabled,
  onDismiss,
  onSelectGroup,
  onSelectIssue,
  onRunDeviceCheck,
  onSelectDevice,
  onReviewTicket,
  onRaiseTicket,
  merchantProfile,
}: {
  messageId: string
  action: GuideSupportAction
  disabled: boolean
  onDismiss: (messageId: string) => void
  onSelectGroup: (group: GuideSupportTopicGroup) => void
  onSelectIssue: (selection: GuideSupportSelection) => void
  onRunDeviceCheck: (selection: GuideSupportSelection) => void
  onSelectDevice: (selection: GuideSupportSelection, device: SupportDevice) => void
  onReviewTicket: (selection: GuideSupportSelection, diagnostic?: SupportDiagnosticResult | null) => void
  onRaiseTicket: (selection: GuideSupportSelection, diagnostic?: SupportDiagnosticResult | null) => void
  merchantProfile?: { id: string; businessName: string; merchantId: string } | null
}) {
  if (action.kind === "topic-groups") {
    return (
      <div className="mt-4 inline-flex max-w-full flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
        {action.groups.map((group) => (
          <Button key={group.id} type="button" variant="ghost" disabled={disabled} onClick={() => { onDismiss(messageId); onSelectGroup(group) }} className="h-auto min-h-11 justify-start self-stretch whitespace-normal rounded-none px-3 py-2.5 text-left text-sm">
            {group.label}
          </Button>
        ))}
      </div>
    )
  }

  if (action.kind === "subtopics") {
    return (
      <div className="mt-4 inline-flex max-w-full flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
        {action.group.selections.slice(0, 8).map((selection, index) => (
          <Button key={`${selection.topic.id}-${selection.article?.id ?? index}`} type="button" variant="ghost" disabled={disabled} onClick={() => { onDismiss(messageId); onSelectIssue(selection) }} className="h-auto min-h-11 justify-start self-stretch whitespace-normal rounded-none px-3 py-2.5 text-left text-sm">
            {selection.article?.question ?? selection.topic.label}
          </Button>
        ))}
      </div>
    )
  }

  if (action.kind === "device-selection") {
    return (
      <div className="mt-4 inline-flex max-w-full flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
        {action.devices.map((device) => (
          <Button key={device.id} type="button" variant="ghost" disabled={disabled} onClick={() => { onDismiss(messageId); onSelectDevice(action.selection, device) }} className="h-auto min-h-12 justify-start self-stretch rounded-none px-3 py-2.5 text-left">
            <span className="flex min-w-0 flex-col items-start">
              <span className="text-sm font-medium">{device.label}</span>
              <span className="text-xs text-muted-foreground">{device.storeLabel}</span>
            </span>
          </Button>
        ))}
      </div>
    )
  }

  if (action.kind === "history-summary") {
    return (
      <div className="mt-4 flex flex-col items-start gap-3">
        <div className="inline-flex max-w-full items-center rounded-full bg-muted px-3 py-2 text-xs text-muted-foreground">
          {action.productLabel} · {action.topicLabel}
        </div>
        {action.diagnostic ? <GuideDeviceHealthReport diagnostic={action.diagnostic} disabled={disabled} /> : null}
        <GuideRaisedTicketCard
          ticket={action.ticket}
          hasDiagnostic={Boolean(action.diagnostic)}
        />
      </div>
    )
  }

  if (action.kind === "resolution") {
    return (
      <div className="mt-4 flex flex-col items-start gap-3">
        <div className="inline-flex max-w-full items-center rounded-full bg-muted px-3 py-2 text-xs text-muted-foreground">
          {action.selection.product.label} · {action.selection.topic.label}
        </div>
        {action.diagnostic ? (
          <GuideDeviceHealthReport diagnostic={action.diagnostic} disabled={disabled} />
        ) : null}
        {action.ticket ? (
          <GuideRaisedTicketCard ticket={action.ticket} hasDiagnostic={Boolean(action.diagnostic)} />
        ) : null}
        {!action.ticket ? (
          <div className="inline-flex max-w-full flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-background">
            {action.selection.hardwareEligible && !action.diagnostic ? <Button type="button" variant="ghost" disabled={disabled} onClick={() => { onDismiss(messageId); onRunDeviceCheck(action.selection) }} className="h-11 justify-start self-stretch rounded-none px-3">Run device health check</Button> : null}
            <Button type="button" variant="ghost" disabled={disabled} onClick={() => { onDismiss(messageId); onReviewTicket(action.selection, action.diagnostic) }} className="h-11 justify-start self-stretch rounded-none px-3">Review ticket</Button>
          </div>
        ) : null}
      </div>
    )
  }

  if (action.kind === "ticket-review") {
    return (
      <GuideTicketReviewCard
        selection={action.selection}
        diagnostic={action.diagnostic}
        disabled={disabled}
        merchantProfile={merchantProfile}
        onRaiseTicket={() => { onDismiss(messageId); onRaiseTicket(action.selection, action.diagnostic) }}
      />
    )
  }

  if (action.kind === "ticket-status") {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        {action.ticketReference ? `Ticket ${action.ticketReference} is selected. ` : ""}
        You can also view ticket updates in Support → Issues.
      </p>
    )
  }

  return null
}

function GuideRaisedTicketCard({
  ticket,
  hasDiagnostic,
}: {
  ticket: SupportTicketRecord
  hasDiagnostic: boolean
}) {
  const isOpen = ticket.status === "open"

  return (
    <section className="w-fit max-w-full overflow-hidden rounded-[16px] border border-border/70 bg-background text-foreground">
      <div className="flex items-center gap-3 px-4 py-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Receipt className="size-4" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground">SUPPORT TICKET</p>
          <p className="mt-0.5 truncate font-mono text-sm font-semibold tracking-[0.03em]">{ticket.reference}</p>
        </div>
        <Badge
          variant={isOpen ? "outline" : "secondary"}
          className={cn(
            "shrink-0 border-transparent",
            isOpen ? "bg-amber-200 text-amber-800" : "bg-muted text-foreground"
          )}
        >
          {isOpen ? "Open" : "Closed"}
        </Badge>
      </div>
      <div className="border-t border-dashed border-border" />
      <div className="px-4 py-3">
        <p className="text-sm font-semibold">Ticket raised</p>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">The support team has the issue context{hasDiagnostic ? " and device diagnostics" : ""}.</p>
      </div>
    </section>
  )
}

function GuideDeviceHealthReport({
  diagnostic,
  disabled = false,
}: {
  diagnostic: SupportDiagnosticResult
  disabled?: boolean
}) {
  const failedCheck = diagnostic.checks.find((check) => check.status === "fail" || check.status === "warn")

  return (
    <section className="w-full max-w-[380px] overflow-hidden rounded-[12px] bg-[#FAFEEB] pb-3 text-[#414942]">
      <header className="flex items-center justify-between gap-3 px-4 py-4">
        <p className="text-[14px] font-medium leading-5 tracking-[0.1px]">Health check report</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1 rounded-lg px-2 text-[13px] font-medium text-[#005A59] hover:bg-[#EDFCBC] hover:text-[#004848]"
          onClick={() => toast.message("Your health check report is ready to download.")}
          disabled={disabled}
        >
          <Download className="size-4" />
          Download report
        </Button>
      </header>
      <div className="grid grid-cols-2 gap-3 px-3">
        {diagnostic.checks.slice(0, 4).map((check) => (
          <GuideHealthCheckPanel key={check.label} check={check} />
        ))}
      </div>
      {failedCheck ? (
        <div className="mt-3 flex items-center gap-1.5 px-3 text-destructive">
          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
            <X className="size-3.5" strokeWidth={2.6} />
          </span>
          <p className="truncate text-[13px] leading-5 tracking-[0.25px]">{failedCheck.detail}</p>
        </div>
      ) : null}
    </section>
  )
}

function GuideHealthCheckPanel({
  check,
}: {
  check: SupportDiagnosticResult["checks"][number]
}) {
  const isFailure = check.status === "fail"
  const isWarning = check.status === "warn"

  return (
    <div className={cn(
      "flex min-h-[60px] min-w-0 items-end justify-between rounded-lg bg-white p-2",
      isFailure && "border border-destructive"
    )}>
      <div className="min-w-0 space-y-2">
        <GuideHealthCheckGlyph label={check.label} />
        <p className="truncate text-[12px] font-medium leading-4 tracking-[0.5px]">{check.label}</p>
      </div>
      {isFailure ? (
        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
          <X className="size-3.5" strokeWidth={2.6} />
        </span>
      ) : isWarning ? (
        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white">!</span>
      ) : (
        <CheckCircle className="size-5 shrink-0 text-[#005A59]" strokeWidth={2} />
      )}
    </div>
  )
}

function GuideHealthCheckGlyph({ label }: { label: string }) {
  const normalizedLabel = label.toLowerCase()
  const iconClassName = "size-5"

  if (normalizedLabel.includes("printer")) return <Printer className={iconClassName} strokeWidth={2} />
  if (normalizedLabel.includes("network") || normalizedLabel.includes("connect")) return <Wifi className={iconClassName} strokeWidth={2} />
  if (normalizedLabel.includes("screen") || normalizedLabel.includes("display") || normalizedLabel.includes("responsive")) return <Monitor className={iconClassName} strokeWidth={2} />
  if (normalizedLabel.includes("software") || normalizedLabel.includes("device")) return <DeviceMobile className={iconClassName} strokeWidth={2} />
  return <Battery className={iconClassName} strokeWidth={2} />
}

function GuideTicketReviewCard({
  selection,
  diagnostic,
  disabled,
  merchantProfile,
  onRaiseTicket,
}: {
  selection: GuideSupportSelection
  diagnostic?: SupportDiagnosticResult | null
  disabled: boolean
  merchantProfile?: { id: string; businessName: string; merchantId: string } | null
  onRaiseTicket: () => void
}) {
  const storeName = merchantProfile?.id === "apollo-stores"
    ? "Apollo Hospital Sarita Vihar Del"
    : merchantProfile?.businessName ?? "Apollo Hospital Sarita Vihar Del"
  const issue = selection.article?.question ?? selection.topic.label
  const reportLabel = diagnostic
    ? `Report Go · ${selection.deviceId ?? "POS"} · ${diagnostic.runId.slice(-6)}`
    : "Not available"

  return (
    <section className="mt-4 w-full max-w-[380px] overflow-hidden rounded-[12px] border border-[#c0c9bf] bg-white text-foreground">
      <div className="space-y-3 p-4">
        <p className="text-[14px] font-medium leading-5 tracking-[0.1px] text-[#414942]">Raise a ticket</p>
        <dl className="space-y-3 text-[12px] leading-4 tracking-[0.4px]">
          <GuideTicketMeta label="Category:" value={selection.topic.label} />
          <GuideTicketMeta label="POS ID" value={selection.deviceId ?? "Not captured"} />
          <GuideTicketMeta label="Issue description:" value={issue} />
          <GuideTicketMeta label="Health check report:" value={reportLabel} link={Boolean(diagnostic)} />
        </dl>
      </div>
      <div className="h-px bg-[#c0c9bf]" />
      <div className="space-y-3 p-4">
        <p className="text-[14px] font-medium leading-5 tracking-[0.1px] text-[#414942]">Store details</p>
        <div className="space-y-2 text-[12px] leading-4 tracking-[0.4px]">
          <GuideTicketStoreDetail label="Name" value={storeName} />
          <GuideTicketStoreDetail label="Contact" value="7531810061" />
          <GuideTicketStoreDetail label="Address:" value="E-18/B-1, LPG House, Mohan Cooperative extension, Delhi Mathura road, Delhi, PIN: 110044" />
        </div>
      </div>
      <div className="px-4">
        <p className="rounded-lg bg-[rgba(252,236,137,0.24)] p-3 text-[12px] leading-4 tracking-[0.4px] text-[#866900]">
          Ensure that you verify the store&apos;s address and contact details.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 px-4 py-2">
        <Button
          type="button"
          variant="outline"
          className="h-12 rounded-full border-[#c0c9bf] bg-white text-[14px] font-medium text-[#414942] hover:bg-muted"
          disabled={disabled}
          onClick={() => toast.message("Ticket details are ready to edit.")}
        >
          Edit details
        </Button>
        <Button
          type="button"
          className="h-12 rounded-full bg-[#005A59] text-[14px] font-medium text-white hover:bg-[#004848]"
          disabled={disabled}
          onClick={onRaiseTicket}
        >
          Raise ticket
        </Button>
      </div>
    </section>
  )
}

function GuideTicketMeta({ label, value, link = false }: { label: string; value: string; link?: boolean }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <dt className="shrink-0 text-[#5d5d5d]">{label}</dt>
      <dd className={cn("min-w-0 flex-1 text-right font-medium", link && "truncate underline decoration-dotted underline-offset-2")}>{value}</dd>
    </div>
  )
}

function GuideTicketStoreDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[#5d5d5d]">{label}</p>
      <p className="font-medium text-foreground">{value}</p>
    </div>
  )
}

const AI_AGENT_ICON_SETS: Record<string, AiAssistantTaskAgent[]> = {
  daily_business_snapshot: [
    {
      name: "Reporting Agent",
      Icon: FileText,
      colorClassName: "bg-sky-200 text-sky-950",
    },
    {
      name: "Analytics Agent",
      Icon: ChartLineUp,
      colorClassName: "bg-rose-200 text-rose-950",
    },
  ],
  settlement_reconciliation_recon: [
    {
      name: "Settlement Agent",
      Icon: Calculator,
      colorClassName: "bg-lime-200 text-lime-950",
    },
    {
      name: "Reconciliation Agent",
      Icon: Scales,
      colorClassName: "bg-emerald-200 text-emerald-950",
    },
    {
      name: "Reporting Agent",
      Icon: FileText,
      colorClassName: "bg-sky-200 text-sky-950",
    },
  ],
  refund_watchman: [
    {
      name: "Analytics Agent",
      Icon: ChartLineUp,
      colorClassName: "bg-rose-200 text-rose-950",
    },
    {
      name: "Reporting Agent",
      Icon: FileText,
      colorClassName: "bg-sky-200 text-sky-950",
    },
  ],
  payment_failure_spike_alert: [
    {
      name: "Alert Notification Agent",
      Icon: BellRinging,
      colorClassName: "bg-emerald-200 text-emerald-950",
    },
    {
      name: "Analytics Agent",
      Icon: ChartLineUp,
      colorClassName: "bg-rose-200 text-rose-950",
    },
  ],
  low_payment_volume_alert: [
    {
      name: "Alert Notification Agent",
      Icon: BellRinging,
      colorClassName: "bg-emerald-200 text-emerald-950",
    },
    {
      name: "Local Intelligence Agent",
      Icon: MapPin,
      colorClassName: "bg-indigo-200 text-indigo-950",
    },
  ],
}

const DEFAULT_AI_AGENT_ICON_SET: AiAssistantTaskAgent[] = [
  {
    name: "Reporting Agent",
    Icon: FileText,
    colorClassName: "bg-sky-200 text-sky-950",
  },
]

function formatAgentTaskCategory(triggerType: string) {
  switch (triggerType) {
    case "scheduled_daily":
      return "Scheduled daily"
    case "event_after_settlement":
      return "After settlement"
    case "scheduled_or_event_based":
      return "Scheduled or event-based"
    default:
      return triggerType
        .split("_")
        .filter(Boolean)
        .map(
          (segment) => `${segment[0]?.toUpperCase() ?? ""}${segment.slice(1)}`
        )
        .join(" ")
  }
}

const AI_ASSISTANT_TASKS: AiAssistantTask[] = (
  agentConsumerSchema.agents as AgentConsumerTask[]
).map((task) => {
  const visual =
    AI_ASSISTANT_TASK_VISUALS[task.agent_id] ?? DEFAULT_AI_ASSISTANT_TASK_VISUAL

  return {
    id: task.agent_id,
    name: task.agent_name,
    description: task.description,
    imageSrc: visual.imageSrc,
    imageTintClassName: visual.imageTintClassName,
    heroImageClassName: visual.heroImageClassName,
    category: formatAgentTaskCategory(task.trigger_type),
    triggerType: task.trigger_type,
    merchantFacingPrompt: task.merchant_facing_prompt,
    systemPrompt: task.system_prompt,
    responseRules: task.response_rules,
    exampleOutcomeTemplate: task.example_outcome_template,
    whatsappTemplateResponse: task.whatsapp_template_response,
    agents: AI_AGENT_ICON_SETS[task.agent_id] ?? DEFAULT_AI_AGENT_ICON_SET,
  }
})

function getAiAssistantTaskById(taskId?: string) {
  if (!taskId) {
    return undefined
  }

  return AI_ASSISTANT_TASKS.find((task) => task.id === taskId)
}

function getScheduledReportSourceTask(report: ScheduledReport) {
  return getAiAssistantTaskById(report.sourceTaskId)
}

function formatTaskInstructionCardTitle(name: string) {
  const words = name.trim().split(/\s+/)

  if (words.length <= 2) {
    return name
  }

  return words.slice(2).join(" ")
}

function formatTaskInstructionCardDescription(description: string) {
  return description
    .replace(/\bpayment methods\b/gi, "methods")
    .replace(/\bpayment method\b/gi, "method")
}

function AgentVisual({
  imageSrc,
  imageTintClassName,
  className,
}: {
  imageSrc?: string
  imageTintClassName?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        "relative isolate flex size-12 shrink-0 overflow-hidden rounded-lg",
        imageTintClassName ??
          DEFAULT_AI_ASSISTANT_TASK_VISUAL.imageTintClassName,
        className
      )}
      aria-hidden="true"
    >
      <span className="absolute inset-0">
        <Image
          src={imageSrc ?? DEFAULT_AI_ASSISTANT_TASK_VISUAL.imageSrc}
          alt=""
          width={96}
          height={96}
          unoptimized
          className="h-full w-full scale-[1.55] object-cover"
        />
      </span>
      <span
        className={cn(
          "pointer-events-none absolute inset-0 mix-blend-color",
          imageTintClassName ??
            DEFAULT_AI_ASSISTANT_TASK_VISUAL.imageTintClassName
        )}
      />
    </span>
  )
}

function AgentCardHeroVisual({
  imageSrc,
  imageTintClassName,
  heroImageClassName,
  Icon,
  iconClassName,
}: {
  imageSrc?: string
  imageTintClassName?: string
  heroImageClassName?: string
  Icon?: PhosphorIcon
  iconClassName?: string
}) {
  return (
    <div
      className={cn(
        "relative isolate flex aspect-[380/159] w-full items-center justify-center overflow-hidden",
        imageSrc
          ? (imageTintClassName ??
              DEFAULT_AI_ASSISTANT_TASK_VISUAL.imageTintClassName)
          : "bg-muted"
      )}
      aria-hidden="true"
    >
      {imageSrc ? (
        <div className="absolute top-[-2.1%] left-1/2 aspect-square w-full -translate-x-1/2">
          <div
            className={cn(
              "absolute max-w-none",
              heroImageClassName ??
                DEFAULT_AI_ASSISTANT_TASK_VISUAL.heroImageClassName
            )}
          >
            <Image
              src={imageSrc}
              alt=""
              width={760}
              height={760}
              unoptimized
              className="absolute inset-0 size-full max-w-none object-cover"
            />
          </div>
          <span
            className={cn(
              "pointer-events-none absolute inset-0 mix-blend-color",
              imageTintClassName ??
                DEFAULT_AI_ASSISTANT_TASK_VISUAL.imageTintClassName
            )}
          />
        </div>
      ) : Icon ? (
        <span
          className={cn(
            "flex size-16 items-center justify-center rounded-xl bg-background text-primary",
            iconClassName
          )}
        >
          <Icon className="size-8" />
        </span>
      ) : null}
    </div>
  )
}

function PineAiEntryView({ onStartChat }: PineAiEntryViewProps) {
  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-card">
      <Card className="min-h-0 flex-1 gap-0 rounded-none border-0 bg-card p-0 shadow-none ring-0">
        <CardContent className="min-h-0 flex-1 overflow-y-auto p-0">
          <div className="flex items-center gap-3 px-4 pt-4 sm:px-6">
            <MobileAppNavTrigger />
            <PageBreadcrumbs
              items={[{ label: "Home", href: "/" }, { label: "Guide" }]}
            />
          </div>

          <section className="flex flex-col px-4 py-5 sm:px-6">
            <h1 className="text-2xl leading-8 font-medium text-[#171d1b]">
              Guide
            </h1>

            <div className="mt-3 max-w-md">
              <PineAiEntryCard
                title="Ask Guide"
                description="Ask questions, get instant summaries, and make faster decisions from your business data."
                bullets={[
                  "Ask questions about your business",
                  "Get instant insights and summaries",
                  "Make informed decisions faster",
                ]}
                iconSrc={PINE_AI_ENTRY_CHAT_ICON_SRC}
                ButtonIcon={MessageCircle}
                buttonLabel="Start a new chat"
                onAction={onStartChat}
              />
            </div>
          </section>
        </CardContent>
      </Card>
    </div>
  )
}

function PineAiEntryCard({
  title,
  description,
  bullets,
  iconSrc,
  ButtonIcon,
  buttonLabel,
  onAction,
}: {
  title: string
  description: string
  bullets: string[]
  iconSrc: string
  ButtonIcon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  buttonLabel: string
  onAction: () => void
}) {
  return (
    <Card className="min-h-[300px] rounded-[18px] border-0 bg-[#fbfbf9] py-0 shadow-none ring-0">
      <CardHeader className="flex h-full flex-col gap-4 p-5 sm:p-6">
        <div className="-ml-2 flex size-16 shrink-0 items-center justify-center">
          <Image
            src={iconSrc}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="size-16 shrink-0"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <CardTitle className="text-[22px] leading-7 font-semibold text-[#171d1b]">
              {title}
            </CardTitle>
            <p className="text-base leading-6 text-[#7c7c67]">
              {description}
            </p>
          </div>

          <ul className="flex flex-col gap-2">
            {bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-center gap-3 text-sm leading-5 text-[#171d1b]"
              >
                <CheckCircle2 className="size-4 shrink-0 text-[#414942]" />
                <span className="min-w-0">{bullet}</span>
              </li>
            ))}
          </ul>

          <Button
            type="button"
            variant="outline"
            className="mt-auto h-10 w-full rounded-xl border-[#c0c9bf] bg-white px-4 text-[#414942] hover:bg-muted/45 hover:text-foreground"
            onClick={onAction}
          >
            <ButtonIcon data-icon="inline-start" />
            {buttonLabel}
          </Button>
        </div>
      </CardHeader>
    </Card>
  )
}

function PineAiManagementHeader({
  items,
  title,
  description,
  actions,
  onBack,
  showBreadcrumbs = true,
}: PineAiManagementHeaderProps) {
  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-transparent bg-card/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:px-6 lg:px-8">
      {showBreadcrumbs ? (
        <div className="mb-6 hidden min-w-0 items-center gap-2 lg:flex">
          {onBack ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-ml-2 size-8 shrink-0 rounded-full text-foreground hover:bg-muted"
              onClick={onBack}
              aria-label="Go back"
            >
              <ArrowLeft />
            </Button>
          ) : null}
          <PageBreadcrumbs items={items} className="min-w-0 text-sm" />
        </div>
      ) : null}
      {/* Phones: the menu sits in its own row above the title. */}
      {onBack ? null : <MobileAppNavTrigger className="mb-3" />}
      <div className="flex min-h-12 min-w-0 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {onBack ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                "-ml-2 size-10 shrink-0 rounded-full text-foreground hover:bg-muted",
                showBreadcrumbs && "lg:hidden"
              )}
              onClick={onBack}
              aria-label="Go back"
            >
              <ArrowLeft />
            </Button>
          ) : null}
          <div className="min-w-0">
            <h1 className="truncate text-[22px] leading-7 font-normal text-foreground lg:text-[28px] lg:leading-9 lg:font-medium">
              {title}
            </h1>
            {description ? (
              <p className="mt-1 hidden text-sm text-muted-foreground lg:block">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  )
}

// Scheduled tasks no longer get a card here: each one is moving to its own
// agent page (see Snapshot), reached from its agent card.
function AiAssistantsView({
  myTasks,
  showCustomTasks,
  onUseMyTask,
  onCreateCustomTask,
}: AiAssistantsViewProps) {
  const searchParams = useSearchParams()
  const activeTab: "my" | "discover" =
    searchParams.get("tab") === "my" ? "my" : "discover"
  const router = useRouter()

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
      {/* Pinned header with the My agents / Discover agents switcher; the
          tab lives in ?tab= so agent pages can link back to My agents. */}
      <div className="shrink-0 border-b border-muted">
        <AgentsPageHeader
          tab={activeTab}
          onTabChange={(tab) => router.replace(tab === "my" ? "/pine-ai?view=tasks&tab=my" : "/pine-ai?view=tasks")}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-0">
        {/* Phones: room for the bottom bar, which stays on Agents. */}
        <div className="w-full p-4 pb-36 sm:p-5 sm:pb-36 lg:pb-10">
          {activeTab === "discover" ? (
            <AgentMarketplace />
          ) : (
            <div className="flex flex-col gap-8">
              <MyAgentsOverview />


              {showCustomTasks ? (
                <section>
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base leading-6 font-medium text-foreground">
                        My tasks
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Tasks you created and saved.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 rounded-lg"
                      onClick={onCreateCustomTask}
                    >
                      <Plus data-icon="inline-start" />
                      Create task
                    </Button>
                  </div>

                  {myTasks.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                      {myTasks.map((task) => (
                        <TaskInstructionCard
                          key={task.id}
                          name={task.name}
                          description={task.description || "Custom task"}
                          Icon={BookOpenText}
                          iconClassName="bg-muted text-primary"
                          onUse={() => onUseMyTask(task.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <Card className="border-dashed bg-muted/10">
                      <CardContent className="py-6">
                        <CardDescription>
                          No saved custom tasks yet.
                        </CardDescription>
                      </CardContent>
                    </Card>
                  )}
                </section>
              ) : null}
            </div>
          )}
        </div>
      </div>
      <MobileBottomNav active="agents" />
    </div>
  )
}

function TaskInstructionCard({
  name,
  description,
  imageSrc,
  imageTintClassName,
  heroImageClassName,
  Icon,
  iconClassName,
  actionLabel = "Configure task",
  onUse,
}: {
  name: string
  description: string
  imageSrc?: string
  imageTintClassName?: string
  heroImageClassName?: string
  Icon?: PhosphorIcon
  iconClassName?: string
  actionLabel?: string
  onUse: () => void
}) {
  return (
    <Card className="h-full gap-0 py-0">
      <AgentCardHeroVisual
        imageSrc={imageSrc}
        imageTintClassName={imageTintClassName}
        heroImageClassName={heroImageClassName}
        Icon={Icon}
        iconClassName={iconClassName}
      />
      <CardContent className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-0">
        <CardTitle className="text-lg leading-7 font-medium tracking-[0.01em]">
          {formatTaskInstructionCardTitle(name)}
        </CardTitle>
        <CardDescription className="text-[14px] leading-5 tracking-[0.01em]">
          {formatTaskInstructionCardDescription(description)}
        </CardDescription>
      </CardContent>
      <CardFooter className="justify-end border-t-0 bg-transparent p-4">
        <Button type="button" variant="outline" onClick={onUse}>
          {actionLabel}
        </Button>
      </CardFooter>
    </Card>
  )
}

function TaskDateTimePicker({
  date,
  time,
  onDateChange,
  onTimeChange,
}: {
  date: string
  time: string
  onDateChange: (value: string) => void
  onTimeChange: (value: string) => void
}) {
  const [open, setOpen] = React.useState(false)
  const selectedDate = React.useMemo(() => parseDatePickerValue(date), [date])
  const selectedTimeLabel =
    TASK_TIME_OPTIONS.find((option) => option.value === time)?.label ??
    "Select time"

  return (
    <FieldGroup className="grid gap-5 md:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="assistant-task-start-date">
          Start date
        </FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                id="assistant-task-start-date"
                className={cn(
                  "h-9 w-full min-w-0 justify-between bg-transparent font-normal hover:bg-transparent aria-expanded:bg-transparent dark:bg-transparent dark:hover:bg-transparent",
                  !selectedDate && "text-muted-foreground"
                )}
              >
                <span className="truncate">
                  {selectedDate ? format(selectedDate, "PPP") : "Select date"}
                </span>
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            }
          />
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              captionLayout="dropdown"
              defaultMonth={selectedDate}
              onSelect={(nextDate) => {
                if (nextDate) {
                  onDateChange(formatDatePickerValue(nextDate))
                }

                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
      </Field>

      <Field>
        <FieldLabel htmlFor="assistant-task-start-time">
          Run daily at
        </FieldLabel>
        <Select
          value={time}
          onValueChange={(value) => {
            if (value) {
              onTimeChange(value)
            }
          }}
        >
          <SelectTrigger
            id="assistant-task-start-time"
            className="h-9 w-full min-w-0 bg-transparent data-[size=default]:h-9 dark:bg-transparent dark:hover:bg-transparent"
          >
            <span className="truncate">{selectedTimeLabel}</span>
          </SelectTrigger>
          <SelectContent align="start">
            <SelectGroup>
              {TASK_TIME_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
    </FieldGroup>
  )
}

function TaskBuilderDialog({
  composer,
  onDraftChange,
  onBack,
  onSave,
  onSchedule,
}: TaskBuilderDialogProps) {
  if (!composer) {
    return null
  }

  const draft = composer.draft
  const isTemplateTask = composer.source === "template"
  const isValid =
    draft.name.trim().length > 0 && draft.instructions.trim().length > 0
  const hasScheduleValues =
    draft.startDate.trim().length > 0 &&
    draft.startTime.trim().length > 0 &&
    draft.frequency.trim().length > 0
  const canSchedule = isValid && hasScheduleValues
  const selectedTask = getAiAssistantTaskById(composer.sourceTaskId)
  const breadcrumbs: PineAiManagementHeaderProps["items"] = [
    { label: "Guide", href: "/pine-ai" },
    { label: "Guide tasks", href: PINE_AI_TASKS_HREF },
    { label: "Configure task" },
  ]

  function updateDraft<Key extends keyof AssistantTaskComposerDraft>(
    key: Key,
    value: AssistantTaskComposerDraft[Key]
  ) {
    onDraftChange({ ...draft, [key]: value })
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
      <PineAiManagementHeader
        items={breadcrumbs}
        title="Configure task"
        description="Choose when this agent should run and where Guide should notify you."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-10 px-8"
              onClick={onBack}
            >
              Cancel
            </Button>
            {isTemplateTask ? null : (
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg px-8"
                onClick={onSave}
                disabled={!isValid}
              >
                Save task
              </Button>
            )}
            <Button
              type="button"
              className="h-10 px-8"
              onClick={onSchedule}
              disabled={!canSchedule}
            >
              Schedule task
            </Button>
          </>
        }
        onBack={onBack}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="w-full px-4 pt-px pb-5 sm:px-6 lg:px-8">
          <PageBreadcrumbs items={breadcrumbs} className="mb-4 lg:hidden" />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
            <section className="flex min-w-0 flex-col gap-6">
              {!isTemplateTask ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Task details</CardTitle>
                    <CardDescription>
                      Define the custom task Guide should run.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="assistant-task-name">
                          Task name
                        </FieldLabel>
                        <Input
                          id="assistant-task-name"
                          value={draft.name}
                          onChange={(event) =>
                            updateDraft("name", event.target.value)
                          }
                          placeholder="Name this task"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="assistant-task-description">
                          Task description
                        </FieldLabel>
                        <Input
                          id="assistant-task-description"
                          value={draft.description}
                          onChange={(event) =>
                            updateDraft("description", event.target.value)
                          }
                          placeholder="What this task is for"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="assistant-task-instructions">
                          Task instructions
                        </FieldLabel>
                        <Textarea
                          id="assistant-task-instructions"
                          value={draft.instructions}
                          onChange={(event) =>
                            updateDraft("instructions", event.target.value)
                          }
                          placeholder="Tell Guide what to check, when to flag issues, and what output to prepare."
                          className="min-h-36 resize-none"
                        />
                      </Field>
                    </FieldGroup>
                  </CardContent>
                </Card>
              ) : null}

              <Card>
                <CardHeader>
                  <CardTitle>Schedule</CardTitle>
                  <CardDescription>
                    Set when Guide should run this task and where to send
                    notifications.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FieldGroup>
                    <TaskDateTimePicker
                      date={draft.startDate}
                      time={draft.startTime}
                      onDateChange={(value) => updateDraft("startDate", value)}
                      onTimeChange={(value) => updateDraft("startTime", value)}
                    />

                    <FieldSet>
                      <FieldLegend>Frequency</FieldLegend>
                      <RadioGroup
                        value={draft.frequency}
                        onValueChange={(value) =>
                          updateDraft("frequency", value)
                        }
                        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                      >
                        {TASK_FREQUENCY_OPTIONS.map((option) => (
                          <Field
                            key={option.value}
                            orientation="horizontal"
                            className="h-9 rounded-lg border border-border bg-transparent px-3 has-data-checked:border-primary/70"
                          >
                            <RadioGroupItem
                              id={`assistant-task-frequency-${option.value.toLowerCase()}`}
                              value={option.value}
                            />
                            <FieldLabel
                              htmlFor={`assistant-task-frequency-${option.value.toLowerCase()}`}
                            >
                              {option.label}
                            </FieldLabel>
                          </Field>
                        ))}
                      </RadioGroup>
                    </FieldSet>

                    <FieldSet>
                      <FieldLegend>Where should we notify you?</FieldLegend>
                    <RadioGroup
                      value={draft.notifyVia}
                      onValueChange={(value) => updateDraft("notifyVia", value)}
                      className="flex flex-col gap-3 sm:flex-row"
                    >
                      <Field
                        orientation="horizontal"
                        className="flex-1 rounded-lg border border-border bg-transparent p-3 has-data-checked:border-primary/70"
                      >
                        <RadioGroupItem
                          id="assistant-task-notify-push"
                          value={SCHEDULED_TASK_NOTIFICATION_CHANNEL}
                        />
                      <FieldContent>
                          <FieldLabel htmlFor="assistant-task-notify-push">
                            Push notification
                          </FieldLabel>
                          <FieldDescription>
                            Notification via PineOne app and Web
                          </FieldDescription>
                        </FieldContent>
                      </Field>

                      <Field
                        orientation="horizontal"
                        data-disabled
                        aria-disabled="true"
                        className="flex-1 rounded-lg border border-border bg-transparent p-3 opacity-60"
                      >
                        <RadioGroupItem
                          id="assistant-task-notify-whatsapp"
                          value="Whatsapp"
                          disabled
                        />
                        <FieldContent>
                          <FieldLabel htmlFor="assistant-task-notify-whatsapp">
                            Whatsapp
                          </FieldLabel>
                          <FieldDescription>Coming soon</FieldDescription>
                        </FieldContent>
                      </Field>
                    </RadioGroup>
                    </FieldSet>
                  </FieldGroup>
                </CardContent>
              </Card>
            </section>

            <TaskScheduleSummaryCard
              draft={draft}
              selectedTask={selectedTask}
              isTemplateTask={isTemplateTask}
            />
          </div>
        </div>
      </div>
      <footer className="sticky bottom-0 z-10 shrink-0 border-t border-border/70 bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 md:hidden lg:px-8 lg:py-4">
        <div className="mx-auto flex w-full max-w-5xl gap-3 lg:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-14 flex-1 lg:h-10 lg:flex-none lg:px-8"
            onClick={onBack}
          >
            Cancel
          </Button>
          {isTemplateTask ? null : (
            <Button
              type="button"
              variant="outline"
              className="hidden h-10 rounded-lg lg:inline-flex"
              onClick={onSave}
              disabled={!isValid}
            >
              Save task
            </Button>
          )}
          <Button
            type="button"
            className="h-14 flex-1 lg:h-10 lg:flex-none lg:px-8"
            onClick={onSchedule}
            disabled={!canSchedule}
          >
            Schedule task
          </Button>
        </div>
      </footer>
    </div>
  )
}

function TaskScheduleSummaryCard({
  draft,
  selectedTask,
  isTemplateTask,
}: {
  draft: AssistantTaskComposerDraft
  selectedTask?: AiAssistantTask
  isTemplateTask: boolean
}) {
  return (
    <aside className="xl:sticky xl:top-px">
      <Card
        size="sm"
        className="gap-0 py-0 data-[size=sm]:gap-0 data-[size=sm]:py-0"
      >
        <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <AgentVisual
              imageSrc={selectedTask?.imageSrc}
              imageTintClassName={selectedTask?.imageTintClassName}
            />
            <div className="min-w-0 flex-1">
              <CardTitle className="text-[16px] leading-6 tracking-[0.01em]">
                {draft.name || "Custom task"}
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs leading-4 tracking-[0.03em]">
                {isTemplateTask ? "Template task" : draft.description || "Custom task"}
              </CardDescription>
            </div>
          </div>
          <CardAction className="col-start-2 row-start-1">
            <Badge variant="secondary">Selected</Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 px-4 pb-4 text-xs leading-4 tracking-[0.03em]">
          <div className="flex items-start justify-between gap-4">
            <span className="text-muted-foreground">Start date</span>
            <span className="min-w-0 text-right font-medium text-foreground">
              {draft.startDate ? formatDateDisplay(draft.startDate) : "--"}
            </span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-muted-foreground">Run at</span>
            <span className="min-w-0 text-right font-medium text-foreground">
              {draft.startTime ? formatTimeDisplay(draft.startTime) : "--"}
            </span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-muted-foreground">Frequency</span>
            <span className="min-w-0 text-right font-medium text-foreground">
              {draft.frequency || "--"}
            </span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="text-muted-foreground">Notify via</span>
            <span className="min-w-0 text-right font-medium text-foreground">
              {draft.notifyVia}
            </span>
          </div>
        </CardContent>
      </Card>
    </aside>
  )
}

function ScheduledTasksView({
  reports,
  onToggleStatus,
  onDelete,
  onViewDetails,
  onBack,
}: ScheduledReportsViewProps) {
  const [reportPendingDelete, setReportPendingDelete] =
    React.useState<ScheduledReport | null>(null)
  const [taskFilter, setTaskFilter] =
    React.useState<ScheduledTaskFilter>("all")

  React.useEffect(() => {
    if (
      reportPendingDelete &&
      !reports.some((report) => report.id === reportPendingDelete.id)
    ) {
      setReportPendingDelete(null)
    }
  }, [reportPendingDelete, reports])

  const confirmDeleteScheduledTask = React.useCallback(() => {
    if (!reportPendingDelete) {
      return
    }

    onDelete(reportPendingDelete.id)
    setReportPendingDelete(null)
  }, [onDelete, reportPendingDelete])

  const handleReportKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, reportId: string) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onViewDetails(reportId)
      }
    },
    [onViewDetails]
  )

  const activeTaskCount = reports.filter(
    (report) => report.status === "active"
  ).length
  const pausedTaskCount = reports.length - activeTaskCount
  const filteredReports =
    taskFilter === "all"
      ? reports
      : reports.filter((report) => report.status === taskFilter)
  const selectedFilterValue: ScheduledTaskFilter[] = [taskFilter]

  const breadcrumbs: PineAiManagementHeaderProps["items"] = [
    { label: "Guide", href: "/pine-ai" },
    { label: "Scheduled tasks" },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
      <PineAiManagementHeader
        items={breadcrumbs}
        title="Tasks scheduled"
        onBack={onBack}
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-0">
        <section className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <PageBreadcrumbs items={breadcrumbs} className="mb-4 lg:hidden" />
          {reports.length === 0 ? (
            <Card className="min-h-[260px] justify-center border-dashed bg-muted/10 text-center">
              <CardContent className="mx-auto flex max-w-md flex-col items-center gap-3 py-8">
                <span className="flex size-12 items-center justify-center rounded-full bg-muted text-primary">
                  <Bell className="size-5" />
                </span>
                <CardTitle>No scheduled tasks yet</CardTitle>
                <CardDescription>
                  Schedule a task from All tasks, My tasks, or Guide chat.
                </CardDescription>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <ToggleGroup
                  aria-label="Filter scheduled tasks"
                  className="max-w-full flex-wrap"
                  value={selectedFilterValue}
                  onValueChange={(groupValue) => {
                    setTaskFilter(
                      (groupValue[0] as ScheduledTaskFilter | undefined) ??
                        "all"
                    )
                  }}
                  variant="outline"
                  size="sm"
                  spacing={2}
                >
                  <ToggleGroupItem value="all" className="rounded-full px-3">
                    All tasks · {reports.length}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="active" className="rounded-full px-3">
                    active · {activeTaskCount}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="paused" className="rounded-full px-3">
                    paused · {pausedTaskCount}
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              {filteredReports.length === 0 ? (
                <Card className="border-dashed bg-muted/10 text-center">
                  <CardContent className="mx-auto flex max-w-md flex-col items-center gap-3 py-8">
                    <CardTitle>No matching scheduled tasks</CardTitle>
                    <CardDescription>
                      Switch filters to review a different task state.
                    </CardDescription>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {filteredReports.map((report) => (
                    <ScheduledTaskCard
                      key={report.id}
                      report={report}
                      onToggleStatus={onToggleStatus}
                      onDelete={() => setReportPendingDelete(report)}
                      onViewDetails={onViewDetails}
                      onKeyDown={handleReportKeyDown}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      <AlertDialog
        open={Boolean(reportPendingDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setReportPendingDelete(null)
          }
        }}
      >
        <AlertDialogContent className="rounded-[18px] p-4">
          <AlertDialogHeader className="flex flex-col items-start gap-4 text-left sm:group-data-[size=default]/alert-dialog-content:flex sm:group-data-[size=default]/alert-dialog-content:items-start sm:group-data-[size=default]/alert-dialog-content:text-left">
            <AlertDialogMedia className="mb-0 size-10 rounded-full bg-destructive text-destructive-foreground">
              <Trash2 className="size-5" />
            </AlertDialogMedia>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle className="text-lg leading-7">
                Delete scheduled task?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {reportPendingDelete
                  ? `This will permanently remove "${reportPendingDelete.title}" from Scheduled tasks. Guide will stop running this task.`
                  : "This will permanently remove the selected scheduled task. Guide will stop running this task."}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="mx-0 mb-0 flex-row gap-3 border-t-0 bg-transparent p-0 pt-2 sm:justify-start">
            <AlertDialogCancel className="min-w-0 flex-1 border-transparent hover:border-transparent dark:border-transparent">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-w-0 flex-1"
              onClick={confirmDeleteScheduledTask}
            >
              Delete task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ScheduledTaskCard({
  report,
  onToggleStatus,
  onDelete,
  onViewDetails,
  onKeyDown,
  showViewHistoryAction = true,
}: {
  report: ScheduledReport
  onToggleStatus: (reportId: string) => void
  onDelete: () => void
  onViewDetails: (reportId: string) => void
  onKeyDown: (
    event: React.KeyboardEvent<HTMLDivElement>,
    reportId: string
  ) => void
  showViewHistoryAction?: boolean
}) {
  const isActive = report.status === "active"
  const sourceTask = getScheduledReportSourceTask(report)

  return (
    <Card
      role="button"
      tabIndex={0}
      size="sm"
      className="cursor-pointer gap-0 py-0 transition-colors hover:bg-muted/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none data-[size=sm]:gap-0 data-[size=sm]:py-0"
      onClick={() => onViewDetails(report.id)}
      onKeyDown={(event) => onKeyDown(event, report.id)}
      aria-label={`View history for ${report.title}`}
    >
      <CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-3">
        <div className="flex min-w-0 items-start gap-3">
          <AgentVisual
            imageSrc={sourceTask?.imageSrc}
            imageTintClassName={sourceTask?.imageTintClassName}
          />
          <div className="min-w-0 flex-1">
            <CardTitle className="text-[16px] leading-6 tracking-[0.01em]">
              {report.title}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs leading-4 tracking-[0.03em]">
              Created {formatScheduledReportTimestamp(report.createdAt)}
            </CardDescription>
          </div>
        </div>
        <CardAction className="col-start-2 row-start-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mt-1 shrink-0 rounded-full hover:bg-destructive/10 hover:text-destructive"
            onClick={(event) => {
              event.stopPropagation()
              onDelete()
            }}
            onKeyDown={(event) => event.stopPropagation()}
            aria-label="Delete scheduled task"
          >
            <Trash2 />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-4 text-xs leading-4 tracking-[0.03em]">
        <div className="flex items-start justify-between gap-4">
          <span className="text-muted-foreground">State</span>
          <span className="inline-flex items-center gap-2 text-xs leading-4 font-medium text-foreground">
            <span
              className={cn(
                "size-2 rounded-full",
                isActive ? "bg-emerald-500" : "bg-muted-foreground/55"
              )}
              aria-hidden="true"
            />
            {isActive ? "active" : "paused"}
          </span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <span className="text-muted-foreground">Frequency</span>
          <span className="min-w-0 text-right font-medium text-foreground">
            {report.frequency}
          </span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <span className="text-muted-foreground">Trigger</span>
          <span className="min-w-0 text-right font-medium text-foreground">
            {getScheduledReportTrigger(report)}
          </span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <span className="text-muted-foreground">Notify via</span>
          <span className="min-w-0 text-right font-medium text-foreground">
            {report.notificationChannel || SCHEDULED_TASK_NOTIFICATION_CHANNEL}
          </span>
        </div>
      </CardContent>

      <CardFooter
        className={cn(
          "mt-2 grid gap-3 border-t-0 bg-transparent p-4",
          showViewHistoryAction ? "grid-cols-2" : "grid-cols-1"
        )}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => onToggleStatus(report.id)}
          aria-label={
            isActive ? "Pause scheduled task" : "Resume scheduled task"
          }
        >
          {isActive ? "Pause" : "Resume"}
        </Button>
        {showViewHistoryAction ? (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => onViewDetails(report.id)}
            aria-label="View scheduled task run history"
          >
            View History
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  )
}

function ScheduledTaskDetailView({
  report,
  onBack,
  onToggleStatus,
  onDelete,
  onViewDetails,
}: ScheduledTaskDetailViewProps) {
  const [reportPendingDelete, setReportPendingDelete] =
    React.useState<ScheduledReport | null>(null)

  React.useEffect(() => {
    if (
      reportPendingDelete &&
      (!report || report.id !== reportPendingDelete.id)
    ) {
      setReportPendingDelete(null)
    }
  }, [report, reportPendingDelete])

  const confirmDeleteScheduledTask = React.useCallback(() => {
    if (!reportPendingDelete) {
      return
    }

    onDelete(reportPendingDelete.id)
    setReportPendingDelete(null)
    onBack()
  }, [onBack, onDelete, reportPendingDelete])

  const handleReportKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, reportId: string) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onViewDetails(reportId)
      }
    },
    [onViewDetails]
  )

  const breadcrumbs: PineAiManagementHeaderProps["items"] = [
    { label: "Guide", href: "/pine-ai" },
    { label: "Scheduled tasks", href: "/pine-ai?view=scheduled-tasks" },
    { label: "Task history" },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-card">
      <PineAiManagementHeader
        items={breadcrumbs}
        title="Task history"
        onBack={onBack}
      />
      <div className="min-h-0 flex-1 overflow-y-auto p-0">
        <section className="w-full px-4 pt-0 pb-5 sm:px-6 lg:px-8">
          <PageBreadcrumbs items={breadcrumbs} className="mb-4 lg:hidden" />
          {!report ? (
            <Card className="min-h-[260px] justify-center border-dashed bg-muted/10 text-center">
              <CardContent className="mx-auto flex max-w-md flex-col items-center gap-3 py-8">
                <span className="flex size-12 items-center justify-center rounded-full bg-muted text-primary">
                  <Bell className="size-5" />
                </span>
                <CardTitle>Scheduled task not found</CardTitle>
                <CardDescription>
                  The task may have been deleted or the link is no longer valid.
                </CardDescription>
                <Button type="button" onClick={onBack}>
                  Back to scheduled tasks
                </Button>
              </CardContent>
            </Card>
          ) : (
            <ScheduledTaskRunList
              report={report}
              onToggleStatus={onToggleStatus}
              onDelete={() => setReportPendingDelete(report)}
              onViewDetails={onViewDetails}
              onKeyDown={handleReportKeyDown}
            />
          )}
        </section>
      </div>
      <AlertDialog
        open={Boolean(reportPendingDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setReportPendingDelete(null)
          }
        }}
      >
        <AlertDialogContent className="rounded-[18px] p-4">
          <AlertDialogHeader className="flex flex-col items-start gap-4 text-left sm:group-data-[size=default]/alert-dialog-content:flex sm:group-data-[size=default]/alert-dialog-content:items-start sm:group-data-[size=default]/alert-dialog-content:text-left">
            <AlertDialogMedia className="mb-0 size-10 rounded-full bg-destructive text-destructive-foreground">
              <Trash2 className="size-5" />
            </AlertDialogMedia>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle className="text-lg leading-7">
                Delete scheduled task?
              </AlertDialogTitle>
              <AlertDialogDescription>
                {reportPendingDelete
                  ? `This will permanently remove "${reportPendingDelete.title}" from Scheduled tasks. Guide will stop running this task.`
                  : "This will permanently remove the selected scheduled task. Guide will stop running this task."}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter className="mx-0 mb-0 flex-row gap-3 border-t-0 bg-transparent p-0 pt-2 sm:justify-start">
            <AlertDialogCancel className="min-w-0 flex-1 border-transparent hover:border-transparent dark:border-transparent">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="min-w-0 flex-1"
              onClick={confirmDeleteScheduledTask}
            >
              Delete task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function ScheduledTaskRunList({
  report,
  onToggleStatus,
  onDelete,
  onViewDetails,
  onKeyDown,
}: {
  report: ScheduledReport
  onToggleStatus: (reportId: string) => void
  onDelete: () => void
  onViewDetails: (reportId: string) => void
  onKeyDown: (
    event: React.KeyboardEvent<HTMLDivElement>,
    reportId: string
  ) => void
}) {
  const runs = createScheduledTaskRuns(report)

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <ScheduledTaskResponses runs={runs} />
        <ScheduledTaskSummaryCard
          report={report}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
          onViewDetails={onViewDetails}
          onKeyDown={onKeyDown}
        />
      </div>
    </div>
  )
}

function ScheduledTaskSummaryCard({
  report,
  onToggleStatus,
  onDelete,
  onViewDetails,
  onKeyDown,
}: {
  report: ScheduledReport
  onToggleStatus: (reportId: string) => void
  onDelete: () => void
  onViewDetails: (reportId: string) => void
  onKeyDown: (
    event: React.KeyboardEvent<HTMLDivElement>,
    reportId: string
  ) => void
}) {
  return (
    <aside className="xl:sticky xl:top-px">
      <ScheduledTaskCard
        report={report}
        onToggleStatus={onToggleStatus}
        onDelete={onDelete}
        onViewDetails={onViewDetails}
        onKeyDown={onKeyDown}
        showViewHistoryAction={false}
      />
    </aside>
  )
}

function ScheduledTaskResponses({ runs }: { runs: ScheduledTaskRun[] }) {
  return (
    <section className="min-w-0">
      <Accordion className="rounded-xl border border-border/70 bg-card">
        {runs.map((run) => (
          <AccordionItem
            key={run.id}
            value={run.id}
            className="border-border/70 px-4"
          >
            <AccordionTrigger className="w-full py-4 hover:no-underline">
              <div className="min-w-0 pr-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {formatScheduledReportTimestamp(run.ranAt)}
                  </span>
                  <Badge
                    variant={
                      run.status === "Failed" ? "destructive" : "secondary"
                    }
                    className={cn(
                      run.status === "Processing" &&
                        "bg-muted text-muted-foreground"
                    )}
                  >
                    {run.status}
                  </Badge>
                </div>
                <p className="mt-1 text-sm font-normal text-muted-foreground">
                  {run.summary}
                </p>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <Card size="sm" className="border-0 bg-muted/35 shadow-none ring-0">
                <CardContent>
                  <p className="text-sm leading-6 whitespace-pre-line text-foreground">
                    {run.response}
                  </p>
                </CardContent>
              </Card>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}

function ScheduledReportCreatedCard({
  report,
  onViewReports,
}: ScheduledReportCreatedCardProps) {
  return (
    <div className="mt-4 max-w-xl rounded-[16px] bg-[#FAFEEB] p-4 text-[#003838]">
      <span className="flex size-10 items-center justify-center rounded-full bg-[#F2FCCC] text-[#005A59]">
        <Bell className="size-4" />
      </span>
      <div className="mt-3 min-w-0">
        <p className="text-sm font-semibold text-[#003838]">
          Scheduled task created
        </p>
        <p className="mt-1 text-sm leading-6 text-[#4f5f3d]">
          {report
            ? `${report.metric} will be monitored ${report.frequency.toLowerCase()} and trigger when it ${report.condition} ${report.threshold}.`
            : "The scheduled task is ready in your tasks list."}
        </p>
        <Button
          type="button"
          size="sm"
          className="mt-3 h-8 rounded-lg bg-[#123c2a] px-3 text-white hover:bg-[#123c2a]/90"
          onClick={onViewReports}
        >
          View task
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

function PineAiExperience({
  embedded = false,
  launchContext,
  launchKey = 0,
  supportCatalog,
}: {
  embedded?: boolean
  launchContext?: GuideLaunchContext
  launchKey?: number
  supportCatalog?: SupportCatalog
}) {
  const router = useRouter()
  const { setContext: setGuideContext } = useGuideContext()
  const { selectedProfile } = useAuthFlow()
  const searchParams = useSearchParams()
  const [embeddedView, setEmbeddedView] = React.useState<string | null>(() =>
    embedded ? "chat" : null
  )
  const pineAiView = embedded ? embeddedView : searchParams.get("view")
  const taskPageVariant = searchParams.get("variant")
  const taskBuilderSource = searchParams.get("source")
  const taskBuilderTaskId = searchParams.get("task")
  const isPineAiEntryView = pineAiView === null
  const isPineAiChatView = pineAiView === "chat"
  const isAiAssistantsView = pineAiView === "tasks"
  const isTaskBuilderView = pineAiView === PINE_AI_TASK_BUILDER_VIEW
  const isScheduledTasksView = pineAiView === "scheduled-tasks"
  const isScheduledTaskDetailView =
    pineAiView === PINE_AI_SCHEDULED_TASK_DETAIL_VIEW
  const showCustomTasksVersion =
    taskPageVariant === PINE_AI_CUSTOM_TASKS_VARIANT
  const [prompt, setPrompt] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [voiceCaptureState, setVoiceCaptureState] =
    React.useState<VoiceCaptureState>("idle")
  React.useEffect(() => {
    if (!embedded) {
      setGuideContext({ surface: "guide-tasks", source: "fab", focus: "business" })
    }
  }, [embedded, setGuideContext])
  const [isInitiatorTrayDismissed, setIsInitiatorTrayDismissed] = React.useState(false)
  const [voiceAnalyser, setVoiceAnalyser] = React.useState<AnalyserNode | null>(
    null
  )
  const [voiceTranscript, setVoiceTranscript] = React.useState("")
  const [voiceDurationMs, setVoiceDurationMs] = React.useState(0)
  const [voiceDraft, setVoiceDraft] = React.useState<VoiceNote | null>(null)
  const [isDesktopHistoryOpen, setIsDesktopHistoryOpen] = React.useState(false)
  const [activeConversationId, setActiveConversationId] = React.useState(
    DEFAULT_CONVERSATION_ID
  )
  const [conversations, setConversations] = React.useState(
    createInitialConversations
  )
  const [isHistoryHydrated, setIsHistoryHydrated] = React.useState(false)
  const [scheduledReports, setScheduledReports] = React.useState(
    createInitialScheduledReports
  )
  const [myTaskInstructions, setMyTaskInstructions] =
    React.useState(readPersistedMyTasks)
  const [assistantTaskComposer, setAssistantTaskComposer] =
    React.useState<AssistantTaskComposerState | null>(null)
  const nextMessageIdRef = React.useRef(100)
  const activeConversationIdRef = React.useRef(DEFAULT_CONVERSATION_ID)
  const streamCleanupRef = React.useRef<(() => void) | null>(null)
  const responseDelayCleanupRef = React.useRef<(() => void) | null>(null)
  const submitPromptRef = React.useRef<(
    rawPrompt: string,
    messageLaunchContext?: GuideLaunchContext,
    outcomeOverride?: AssistantOutcome,
    voiceNote?: VoiceNote
  ) => void>(() => {})
  const desktopHistoryOverlayRef = React.useRef<HTMLElement | null>(null)
  const voiceStreamRef = React.useRef<MediaStream | null>(null)
  const voiceSourceRef = React.useRef<MediaStreamAudioSourceNode | null>(null)
  const voiceAnalyserRef = React.useRef<AnalyserNode | null>(null)
  const voiceAudioContextRef = React.useRef<AudioContext | null>(null)
  const voiceRecorderRef = React.useRef<MediaRecorder | null>(null)
  const voiceChunksRef = React.useRef<Blob[]>([])
  const voiceRecognitionRef = React.useRef<BrowserSpeechRecognition | null>(null)
  const voiceTranscriptRef = React.useRef("")
  const voiceDurationIntervalRef = React.useRef<number | null>(null)
  const voiceRecordingStartedAtRef = React.useRef<number | null>(null)
  const voiceAccumulatedDurationRef = React.useRef(0)
  const voiceRequestIdRef = React.useRef(0)
  const handledContextLaunchKeyRef = React.useRef(0)
  const { activePanel, closePanel, togglePanel } = useMobileNavigation()
  const isMobileHistoryOpen = activePanel === "pine-history"

  const clearVoiceDurationTimer = React.useCallback(() => {
    if (voiceDurationIntervalRef.current !== null) {
      window.clearInterval(voiceDurationIntervalRef.current)
      voiceDurationIntervalRef.current = null
    }
  }, [])

  const startVoiceDurationTimer = React.useCallback(() => {
    voiceRecordingStartedAtRef.current = Date.now()
    clearVoiceDurationTimer()
    voiceDurationIntervalRef.current = window.setInterval(() => {
      const startedAt = voiceRecordingStartedAtRef.current
      if (!startedAt) return
      setVoiceDurationMs(
        voiceAccumulatedDurationRef.current + Date.now() - startedAt
      )
    }, 250)
  }, [clearVoiceDurationTimer])

  const pauseVoiceDurationTimer = React.useCallback(() => {
    const startedAt = voiceRecordingStartedAtRef.current
    if (startedAt) {
      voiceAccumulatedDurationRef.current += Date.now() - startedAt
      voiceRecordingStartedAtRef.current = null
      setVoiceDurationMs(voiceAccumulatedDurationRef.current)
    }
    clearVoiceDurationTimer()
    return voiceAccumulatedDurationRef.current
  }, [clearVoiceDurationTimer])

  const releaseVoiceResources = React.useCallback(() => {
    voiceSourceRef.current?.disconnect()
    voiceAnalyserRef.current?.disconnect()
    voiceStreamRef.current?.getTracks().forEach((track) => track.stop())

    const audioContext = voiceAudioContextRef.current
    if (audioContext && audioContext.state !== "closed") {
      void audioContext.close()
    }

    voiceStreamRef.current = null
    voiceSourceRef.current = null
    voiceAnalyserRef.current = null
    voiceAudioContextRef.current = null
    voiceRecorderRef.current = null
    setVoiceAnalyser(null)
  }, [])

  const stopVoiceTranscript = React.useCallback((abort = false) => {
    const recognition = voiceRecognitionRef.current
    voiceRecognitionRef.current = null
    if (!recognition) return

    try {
      if (abort) {
        recognition.abort()
      } else {
        recognition.stop()
      }
    } catch {
      // The browser can end recognition before the media recorder stops.
    }
  }, [])

  const startVoiceTranscript = React.useCallback(() => {
    const recognitionWindow = window as Window & {
      SpeechRecognition?: BrowserSpeechRecognitionConstructor
      webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor
    }
    const SpeechRecognition =
      recognitionWindow.SpeechRecognition ?? recognitionWindow.webkitSpeechRecognition

    if (!SpeechRecognition) {
      return false
    }

    stopVoiceTranscript(true)
    const transcriptBeforeStart = voiceTranscriptRef.current.trim()
    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language || "en-IN"
    recognition.onresult = (event) => {
      const heard = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim()
      const transcript = [transcriptBeforeStart, heard].filter(Boolean).join(" ")
      voiceTranscriptRef.current = transcript
      setVoiceTranscript(transcript)
    }
    recognition.onerror = () => {
      if (voiceRecognitionRef.current === recognition) {
        voiceRecognitionRef.current = null
      }
    }
    recognition.onend = () => {
      if (voiceRecognitionRef.current === recognition) {
        voiceRecognitionRef.current = null
      }
    }

    try {
      recognition.start()
      voiceRecognitionRef.current = recognition
      return true
    } catch {
      return false
    }
  }, [stopVoiceTranscript])

  const discardVoiceDraft = React.useCallback(() => {
    setVoiceDraft((current) => {
      if (current?.audioUrl) {
        URL.revokeObjectURL(current.audioUrl)
      }
      return null
    })
    voiceTranscriptRef.current = ""
    voiceAccumulatedDurationRef.current = 0
    voiceRecordingStartedAtRef.current = null
    setVoiceTranscript("")
    setVoiceDurationMs(0)
    setVoiceCaptureState("idle")
  }, [])

  const stopVoiceCapture = React.useCallback(() => {
    voiceRequestIdRef.current += 1
    clearVoiceDurationTimer()
    stopVoiceTranscript(true)

    const recorder = voiceRecorderRef.current
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null
      recorder.onstop = null
      recorder.stop()
    }

    releaseVoiceResources()
    discardVoiceDraft()
  }, [clearVoiceDurationTimer, discardVoiceDraft, releaseVoiceResources, stopVoiceTranscript])

  const startVoiceCapture = React.useCallback(async () => {
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.AudioContext ||
      typeof MediaRecorder === "undefined"
    ) {
      toast("Voice messages aren't available in this browser")
      return
    }

    const requestId = voiceRequestIdRef.current + 1
    voiceRequestIdRef.current = requestId
    setVoiceCaptureState("requesting")
    setVoiceTranscript("")
    setVoiceDurationMs(0)
    voiceTranscriptRef.current = ""
    voiceAccumulatedDurationRef.current = 0
    voiceRecordingStartedAtRef.current = null
    voiceChunksRef.current = []

    let stream: MediaStream | null = null
    let audioContext: AudioContext | null = null

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (voiceRequestIdRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      audioContext = new window.AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 128
      analyser.smoothingTimeConstant = 0.82
      source.connect(analyser)

      if (audioContext.state === "suspended") {
        await audioContext.resume()
      }
      if (voiceRequestIdRef.current !== requestId) {
        source.disconnect()
        analyser.disconnect()
        stream.getTracks().forEach((track) => track.stop())
        void audioContext.close()
        return
      }

      const preferredMimeType = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((mimeType) => MediaRecorder.isTypeSupported(mimeType))
      const recorder = preferredMimeType
        ? new MediaRecorder(stream, { mimeType: preferredMimeType })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          voiceChunksRef.current.push(event.data)
        }
      }
      recorder.onstop = () => {
        const chunks = voiceChunksRef.current
        voiceChunksRef.current = []
        const durationMs = Math.max(1000, voiceAccumulatedDurationRef.current)
        const transcript =
          voiceTranscriptRef.current.trim() ||
          "Voice message recorded. Transcript unavailable in this browser."

        if (chunks.length === 0) {
          releaseVoiceResources()
          setVoiceCaptureState("idle")
          toast.error("Guide couldn't save this voice message")
          return
        }

        const blob = new Blob(chunks, {
          type: recorder.mimeType || chunks[0]?.type || "audio/webm",
        })
        const audioUrl = URL.createObjectURL(blob)
        releaseVoiceResources()
        setVoiceTranscript(transcript)
        setVoiceDurationMs(durationMs)
        setVoiceDraft({
          audioUrl,
          durationMs,
          mimeType: blob.type,
          transcript,
          waveform: createVoiceNoteWaveform(durationMs),
        })
        setVoiceCaptureState("reviewing")
      }

      voiceStreamRef.current = stream
      voiceSourceRef.current = source
      voiceAnalyserRef.current = analyser
      voiceAudioContextRef.current = audioContext
      voiceRecorderRef.current = recorder
      setVoiceAnalyser(analyser)
      recorder.start(250)
      startVoiceDurationTimer()
      startVoiceTranscript()
      setVoiceCaptureState("recording")
    } catch (error) {
      if (voiceRequestIdRef.current !== requestId) {
        return
      }

      stream?.getTracks().forEach((track) => track.stop())
      if (audioContext && audioContext.state !== "closed") {
        void audioContext.close()
      }
      setVoiceCaptureState("idle")
      toast(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone access was not allowed"
          : "Guide couldn't start a voice message"
      )
    }
  }, [releaseVoiceResources, startVoiceDurationTimer, startVoiceTranscript])

  const toggleVoicePause = React.useCallback(() => {
    const recorder = voiceRecorderRef.current
    if (!recorder) return

    if (voiceCaptureState === "recording" && recorder.state === "recording") {
      recorder.pause()
      pauseVoiceDurationTimer()
      stopVoiceTranscript()
      setVoiceCaptureState("paused")
      return
    }

    if (voiceCaptureState === "paused" && recorder.state === "paused") {
      recorder.resume()
      startVoiceDurationTimer()
      startVoiceTranscript()
      setVoiceCaptureState("recording")
    }
  }, [pauseVoiceDurationTimer, startVoiceDurationTimer, startVoiceTranscript, stopVoiceTranscript, voiceCaptureState])

  const finishVoiceCapture = React.useCallback(() => {
    const recorder = voiceRecorderRef.current
    if (!recorder || recorder.state === "inactive") return

    pauseVoiceDurationTimer()
    stopVoiceTranscript()
    setVoiceCaptureState("processing")
    recorder.stop()
  }, [pauseVoiceDurationTimer, stopVoiceTranscript])

  const handleVoiceInput = React.useCallback(() => {
    if (voiceCaptureState === "idle") {
      void startVoiceCapture()
    }
  }, [startVoiceCapture, voiceCaptureState])

  React.useEffect(() => {
    const handleGuideHistory = (event: Event) => {
      const action =
        event instanceof CustomEvent
          ? (event.detail as { action?: string } | undefined)?.action
          : undefined

      if (action === "toggle") {
        if (window.matchMedia("(min-width: 1024px)").matches) {
          setIsDesktopHistoryOpen((current) => !current)
        } else {
          togglePanel("pine-history")
        }
      }
    }

    window.addEventListener("guide:history", handleGuideHistory)
    return () => window.removeEventListener("guide:history", handleGuideHistory)
  }, [togglePanel])

  React.useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("guide:history-state", {
        detail: { open: isDesktopHistoryOpen || isMobileHistoryOpen },
      })
    )
  }, [isDesktopHistoryOpen, isMobileHistoryOpen])

  React.useEffect(() => {
    if (!isDesktopHistoryOpen) return

    const closeForOutsideInteraction = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return

      const isHistoryTrigger =
        target instanceof Element &&
        Boolean(target.closest("[data-guide-history-trigger]"))

      if (!desktopHistoryOverlayRef.current?.contains(target) && !isHistoryTrigger) {
        setIsDesktopHistoryOpen(false)
      }
    }

    const closeForEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDesktopHistoryOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeForOutsideInteraction)
    document.addEventListener("keydown", closeForEscape)
    return () => {
      document.removeEventListener("pointerdown", closeForOutsideInteraction)
      document.removeEventListener("keydown", closeForEscape)
    }
  }, [isDesktopHistoryOpen])

  React.useEffect(() => stopVoiceCapture, [stopVoiceCapture])
  const selectedScheduledReport =
    isScheduledTaskDetailView && taskBuilderTaskId
      ? scheduledReports.find((report) => report.id === taskBuilderTaskId)
      : undefined

  const activeConversation = getConversationById(
    conversations,
    activeConversationId
  )
  const isReadOnlyConversation = activeConversation.isReadOnly
  const isUntouchedNewChat =
    activeConversation.id === NEW_CHAT_ID &&
    activeConversation.messages.length === 0
  const hasPrompt = prompt.trim().length > 0
  const activeLaunchContext = launchContext
  const hasActiveSupportAction = activeConversation.messages.some(
    (message) => Boolean(message.supportAction) && !message.supportActionDismissed
  )
  const latestCompletedAssistantMessageId =
    [...activeConversation.messages]
      .reverse()
      .find(
        (message) =>
          message.role === "assistant" &&
          !message.isStreaming &&
          !message.isLoadingPlaceholder &&
          message.content.trim().length > 0
      )?.id ?? null
  React.useEffect(() => {
    activeConversationIdRef.current = activeConversationId
  }, [activeConversationId])

  React.useEffect(() => {
    if (launchKey > 0) {
      setIsInitiatorTrayDismissed(false)
      window.dispatchEvent(new CustomEvent("guide:initiator-impression", {
        detail: { surface: launchContext?.surface ?? "home", source: launchContext?.source ?? "fab", conversationState: isUntouchedNewChat ? "empty" : "ongoing" },
      }))
    }
  }, [isUntouchedNewChat, launchContext?.source, launchContext?.surface, launchKey])

  const clearPendingAssistantWork = React.useCallback(() => {
    streamCleanupRef.current?.()
    streamCleanupRef.current = null
    responseDelayCleanupRef.current?.()
    responseDelayCleanupRef.current = null
    setConversations((current) =>
      updateConversation(
        current,
        activeConversationIdRef.current,
        (conversation) => ({
          ...conversation,
          lastUpdated: conversation.messages.some(
            (message) => message.isLoadingPlaceholder || message.isStreaming
          )
            ? "Draft paused"
            : conversation.lastUpdated,
          messages: conversation.messages
            .filter((message) => !message.isLoadingPlaceholder)
            .map((message) =>
              message.isStreaming ? { ...message, isStreaming: false } : message
            ),
        })
      )
    )
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    return () => {
      clearPendingAssistantWork()
    }
  }, [clearPendingAssistantWork])

  React.useEffect(() => {
    setConversations(createInitialConversations(readPersistedHistory()))
    setIsHistoryHydrated(true)
  }, [])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    if (!isHistoryHydrated) {
      return
    }

    const activeDraft = conversations.find(
      (conversation) =>
        conversation.id === NEW_CHAT_ID && conversation.messages.length > 0
    )
    const archivedConversations = conversations
      .filter(
        (conversation) =>
          conversation.id !== NEW_CHAT_ID &&
          !SEEDED_HISTORY_IDS.has(conversation.id)
      )
      .map((conversation) => createArchivedConversation(conversation))

    const payload: PersistedPineAiHistory = {
      archivedConversations,
      activeDraft: activeDraft
        ? {
            ...cloneConversation(activeDraft),
            isReadOnly: false,
            messages: sanitizeMessages(activeDraft.messages),
          }
        : null,
    }

    window.localStorage.setItem(
      GUIDE_HISTORY_STORAGE_KEY,
      JSON.stringify(payload)
    )
  }, [conversations, isHistoryHydrated])

  React.useEffect(() => {
    if (!selectedProfile) return

    const controller = new AbortController()
    void fetch(
      `/api/support/chats?merchantId=${encodeURIComponent(selectedProfile.id)}`,
      { signal: controller.signal }
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load legacy Support chats")
        return (await response.json()) as SupportChatRecord[]
      })
      .then((records) => {
        if (controller.signal.aborted) return
        const migrated = records.map(createLegacySupportConversation)
        setConversations((current) => {
          const existingIds = new Set(current.map((conversation) => conversation.id))
          const newConversations = migrated.filter(
            (conversation) => !existingIds.has(conversation.id)
          )
          return newConversations.length > 0
            ? [...current, ...newConversations]
            : current
        })
      })
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          // Guide history remains available when the legacy source is offline.
        }
      })

    return () => controller.abort()
  }, [selectedProfile])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    window.localStorage.setItem(
      PINE_AI_SCHEDULED_REPORTS_STORAGE_KEY,
      JSON.stringify(scheduledReports)
    )
  }, [scheduledReports])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    window.localStorage.setItem(
      PINE_AI_MY_TASKS_STORAGE_KEY,
      JSON.stringify(myTaskInstructions)
    )
  }, [myTaskInstructions])

  React.useEffect(() => {
    if (!isTaskBuilderView) {
      setAssistantTaskComposer(null)
      return
    }

    if (taskBuilderSource === "template") {
      const task = taskBuilderTaskId
        ? (AI_ASSISTANT_TASKS.find(
            (candidate) => candidate.id === taskBuilderTaskId
          ) ?? null)
        : null

      if (!task) {
        toast("Task not found")
        router.replace(PINE_AI_TASKS_HREF)
        return
      }

      setAssistantTaskComposer(createTemplateTaskComposerState(task))
      return
    }

    if (taskBuilderSource === "custom" && taskBuilderTaskId) {
      if (!showCustomTasksVersion) {
        router.replace(PINE_AI_TASKS_HREF)
        return
      }

      const task =
        myTaskInstructions.find(
          (candidate) => candidate.id === taskBuilderTaskId
        ) ?? null

      if (!task) {
        toast("Task not found")
        router.replace(PINE_AI_TASKS_HREF)
        return
      }

      setAssistantTaskComposer(createMyTaskComposerState(task))
      return
    }

    if (taskBuilderSource !== "custom" || !showCustomTasksVersion) {
      router.replace(PINE_AI_TASKS_HREF)
      return
    }

    setAssistantTaskComposer(createBlankTaskComposerState())
  }, [
    isTaskBuilderView,
    myTaskInstructions,
    router,
    showCustomTasksVersion,
    taskBuilderSource,
    taskBuilderTaskId,
  ])

  const archiveCurrentDraftIfNeeded = React.useCallback(() => {
    setConversations((current) => {
      const currentDraft = current.find(
        (conversation) => conversation.id === NEW_CHAT_ID
      )

      if (!currentDraft || currentDraft.messages.length === 0) {
        return current
      }

      const archivedConversation = createArchivedConversation(currentDraft, {
        preview:
          currentDraft.preview === DEFAULT_NEW_CHAT_PREVIEW
            ? "Previous Guide conversation"
            : currentDraft.preview,
      })
      const freshNewChat = cloneConversation(
        getConversationTemplate(NEW_CHAT_ID)!
      )
      const remainingConversations = current.filter(
        (conversation) => conversation.id !== NEW_CHAT_ID
      )

      return [freshNewChat, archivedConversation, ...remainingConversations]
    })
  }, [])

  const handleNewChat = React.useCallback(() => {
    clearPendingAssistantWork()
    archiveCurrentDraftIfNeeded()
    setActiveConversationId(NEW_CHAT_ID)
    closePanel()
    setPrompt("")
  }, [archiveCurrentDraftIfNeeded, clearPendingAssistantWork, closePanel])

  React.useEffect(() => {
    window.addEventListener("guide:new-chat", handleNewChat)
    return () => window.removeEventListener("guide:new-chat", handleNewChat)
  }, [handleNewChat])

  const handleStartEntryChat = () => {
    handleNewChat()
    if (embedded) {
      setEmbeddedView("chat")
      return
    }
    router.push(PINE_AI_CHAT_HREF)
  }

  const handleUseTemplateTask = React.useCallback(
    (taskId: string) => {
      const task =
        AI_ASSISTANT_TASKS.find((candidate) => candidate.id === taskId) ?? null

      if (!task) {
        return
      }

      setAssistantTaskComposer(createTemplateTaskComposerState(task))
      router.push(
        `/pine-ai?view=${PINE_AI_TASK_BUILDER_VIEW}&source=template&task=${encodeURIComponent(
          taskId
        )}`
      )
    },
    [router]
  )

  const handleUseMyTask = React.useCallback(
    (taskId: string) => {
      const task =
        myTaskInstructions.find((candidate) => candidate.id === taskId) ?? null

      if (!task) {
        return
      }

      setAssistantTaskComposer(createMyTaskComposerState(task))
      router.push(
        `/pine-ai?view=${PINE_AI_TASK_BUILDER_VIEW}&variant=${PINE_AI_CUSTOM_TASKS_VARIANT}&source=custom&task=${encodeURIComponent(
          taskId
        )}`
      )
    },
    [myTaskInstructions, router]
  )

  const handleCreateCustomTask = React.useCallback(() => {
    setAssistantTaskComposer(createBlankTaskComposerState())
    router.push(
      `/pine-ai?view=${PINE_AI_TASK_BUILDER_VIEW}&variant=${PINE_AI_CUSTOM_TASKS_VARIANT}&source=custom`
    )
  }, [router])

  const handleCloseTaskComposer = React.useCallback(() => {
    setAssistantTaskComposer(null)
    if (isTaskBuilderView) {
      router.replace(createTasksHref(showCustomTasksVersion))
    }
  }, [isTaskBuilderView, router, showCustomTasksVersion])

  const handleTaskComposerDraftChange = React.useCallback(
    (draft: AssistantTaskComposerDraft) => {
      setAssistantTaskComposer((current) =>
        current ? { ...current, draft } : current
      )
    },
    []
  )

  const handleSaveTaskInstruction = React.useCallback(() => {
    if (!assistantTaskComposer) {
      return
    }

    if (assistantTaskComposer.source === "template") {
      toast("Predefined tasks can only be scheduled")
      return
    }

    const now = new Date().toISOString()
    const name = assistantTaskComposer.draft.name.trim()
    const instructions = assistantTaskComposer.draft.instructions.trim()
    const description =
      assistantTaskComposer.draft.description.trim() || "Custom task"

    if (!name || !instructions) {
      toast("Add a task name and task instructions")
      return
    }

    const existingTaskId =
      assistantTaskComposer.source === "custom"
        ? assistantTaskComposer.sourceTaskId
        : undefined
    const nextTaskId = existingTaskId ?? createUserTaskInstructionId()

    setMyTaskInstructions((current) => {
      const existingTask = current.find((task) => task.id === nextTaskId)
      const savedTask: UserTaskInstruction = {
        id: nextTaskId,
        name,
        description,
        instructions,
        createdAt: existingTask?.createdAt ?? now,
        updatedAt: now,
      }

      return existingTask
        ? current.map((task) => (task.id === nextTaskId ? savedTask : task))
        : [savedTask, ...current]
    })
    toast("Task saved")
    setAssistantTaskComposer(null)
  }, [assistantTaskComposer])

  const handleScheduleTaskInstruction = React.useCallback(() => {
    if (!assistantTaskComposer) {
      return
    }

    const name = assistantTaskComposer.draft.name.trim()
    const instructions = assistantTaskComposer.draft.instructions.trim()
    const description =
      assistantTaskComposer.draft.description.trim() || "Custom task"

    if (!name || !instructions) {
      toast("Add a task name and task instructions")
      return
    }

    if (!assistantTaskComposer.draft.scheduleEnabled) {
      toast("Turn on scheduling to schedule this task")
      return
    }

    if (
      !assistantTaskComposer.draft.startDate ||
      !assistantTaskComposer.draft.startTime ||
      !assistantTaskComposer.draft.frequency
    ) {
      toast("Choose a start date, time, and frequency")
      return
    }

    let sourceTaskId = assistantTaskComposer.sourceTaskId
    const now = new Date().toISOString()

    if (assistantTaskComposer.source === "custom") {
      sourceTaskId = sourceTaskId ?? createUserTaskInstructionId()

      setMyTaskInstructions((current) => {
        const existingTask = current.find((task) => task.id === sourceTaskId)
        const savedTask: UserTaskInstruction = {
          id: sourceTaskId!,
          name,
          description,
          instructions,
          createdAt: existingTask?.createdAt ?? now,
          updatedAt: now,
        }

        return existingTask
          ? current.map((task) => (task.id === sourceTaskId ? savedTask : task))
          : [savedTask, ...current]
      })
    }

    const nextReport: ScheduledReport = {
      id: createScheduledReportId(),
      title: name,
      metric: assistantTaskComposer.category,
      condition: "exceeds",
      threshold: "scheduled",
      frequency: assistantTaskComposer.draft.frequency,
      notificationChannel: assistantTaskComposer.draft.notifyVia,
      agentName:
        assistantTaskComposer.agents.map((agent) => agent.name).join(", ") ||
        "Guide",
      sourcePrompt: `Schedule ${name}`,
      status: "active",
      createdAt: now,
      taskName: name,
      scheduleSummary: formatTaskScheduleSummary(assistantTaskComposer.draft),
      scheduledTime: `${assistantTaskComposer.draft.startDate} ${assistantTaskComposer.draft.startTime}`,
      instructions,
      instructionSource: assistantTaskComposer.source,
      sourceTaskId,
    }

    setScheduledReports((current) => [nextReport, ...current])
    setAssistantTaskComposer(null)
    toast("Task scheduled")
    router.push("/pine-ai?view=scheduled-tasks")
  }, [assistantTaskComposer, router])

  const handleSelectConversation = (conversationId: string) => {
    clearPendingAssistantWork()
    if (conversationId !== NEW_CHAT_ID) {
      archiveCurrentDraftIfNeeded()
    }
    setActiveConversationId(conversationId)
    closePanel()
    setPrompt("")
  }

  const handleConfirmSchedule = React.useCallback(
    (messageId: string, draft: PendingScheduleDraft) => {
      const createdAt = new Date().toISOString()
      const report: ScheduledReport = {
        ...draft,
        id: createScheduledReportId(),
        status: "active",
        createdAt,
      }
      const confirmationMessage: ChatMessage = {
        id: `schedule-confirmation-${nextMessageIdRef.current++}`,
        role: "assistant",
        content: "Done.",
        createdAt,
        scheduleActionState: "confirmed",
        scheduleReportId: report.id,
      }

      setScheduledReports((current) => [report, ...current])
      setConversations((current) =>
        updateConversation(current, activeConversationId, (conversation) => ({
          ...conversation,
          lastUpdated: "Just now",
          messages: [
            ...conversation.messages.map((message) =>
              message.id === messageId
                ? {
                    ...message,
                    scheduleActionState: "confirmed" as const,
                    scheduleReportId: report.id,
                  }
                : message
            ),
            confirmationMessage,
          ],
        }))
      )
    },
    [activeConversationId]
  )

  const handleCancelSchedule = React.useCallback(
    (messageId: string) => {
      const cancelledAt = new Date().toISOString()
      const cancellationMessage: ChatMessage = {
        id: `schedule-cancelled-${nextMessageIdRef.current++}`,
        role: "assistant",
        content:
          "No problem. I have not created a scheduled task for that trigger.",
        createdAt: cancelledAt,
      }

      setConversations((current) =>
        updateConversation(current, activeConversationId, (conversation) => ({
          ...conversation,
          lastUpdated: "Just now",
          messages: [
            ...conversation.messages.map((message) =>
              message.id === messageId
                ? {
                    ...message,
                    scheduleActionState: "cancelled" as const,
                  }
                : message
            ),
            cancellationMessage,
          ],
        }))
      )
    },
    [activeConversationId]
  )

  const handleToggleScheduledReportStatus = React.useCallback(
    (reportId: string) => {
      const currentReport = scheduledReports.find(
        (report) => report.id === reportId
      )
      const nextStatus =
        currentReport?.status === "active" ? "paused" : "active"

      setScheduledReports((current) =>
        current.map((report) =>
          report.id === reportId
            ? {
                ...report,
                status: nextStatus,
              }
            : report
        )
      )
      toast(nextStatus === "paused" ? "Task paused" : "Task resumed")
    },
    [scheduledReports]
  )

  const handleDeleteScheduledReport = React.useCallback((reportId: string) => {
    setScheduledReports((current) =>
      current.filter((report) => report.id !== reportId)
    )
    toast.error("Task deleted", { richColors: true })
  }, [])

  const handleViewScheduledReports = React.useCallback(() => {
    router.push("/pine-ai?view=scheduled-tasks")
  }, [router])

  const handleViewScheduledTaskDetails = React.useCallback(
    (reportId: string) => {
      router.push(
        `/pine-ai?view=${PINE_AI_SCHEDULED_TASK_DETAIL_VIEW}&task=${encodeURIComponent(
          reportId
        )}`
      )
    },
    [router]
  )

  const handleBackToPineAiChat = React.useCallback(() => {
    router.push("/pine-ai")
  }, [router])

  const handleBackToAiAssistants = React.useCallback(() => {
    router.push(createTasksHref(showCustomTasksVersion))
  }, [router, showCustomTasksVersion])

  const submitPrompt = (
    rawPrompt: string,
    messageLaunchContext?: GuideLaunchContext,
    outcomeOverride?: AssistantOutcome,
    voiceNote?: VoiceNote
  ) => {
    if (!rawPrompt.trim() || isLoading) {
      return
    }

    const nextPrompt = rawPrompt.trim()
    const targetConversationId = activeConversationId
    const userMessageId = `user-${nextMessageIdRef.current++}`
    const assistantMessageId = `assistant-${nextMessageIdRef.current++}`
    const submittedAt = new Date().toISOString()
    const assistantOutcome = outcomeOverride ?? buildAssistantOutcome(
      targetConversationId,
      nextPrompt,
      supportCatalog,
      selectedProfile?.merchantId ?? selectedProfile?.id,
      messageLaunchContext?.focus === "support" ||
        activeConversation.messages.some((message) => message.route === "support")
    )

    clearPendingAssistantWork()
    setPrompt("")
    setIsLoading(true)

    setConversations((current) =>
      updateConversation(current, targetConversationId, (conversation) => ({
        ...conversation,
        domain:
          assistantOutcome.supportAction?.kind === "clarification"
            ? conversation.domain
            : assistantOutcome.supportAction
              ? "support"
              : conversation.domain ?? "business",
        title:
          conversation.id === NEW_CHAT_ID &&
          conversation.title === "New conversation"
            ? formatPromptAsTitle(nextPrompt)
            : conversation.title,
        preview:
          conversation.id === NEW_CHAT_ID &&
          conversation.preview === DEFAULT_NEW_CHAT_PREVIEW
            ? "A specialist agent response is now in progress."
            : conversation.preview,
        lastUpdated: "Thinking…",
        messages: [
          ...conversation.messages,
          {
            id: userMessageId,
            role: "user",
            content: nextPrompt,
            createdAt: submittedAt,
            launchContext: messageLaunchContext,
            voiceNote,
            route:
              assistantOutcome.supportAction?.kind === "clarification"
                ? "clarification"
                : assistantOutcome.supportAction
                  ? "support"
                  : "business",
          },
          {
            id: assistantMessageId,
            role: "assistant",
            content: "",
            isLoadingPlaceholder: true,
            thinkingAgent: assistantOutcome.agentName ?? "Guide",
          },
        ],
      }))
    )

    responseDelayCleanupRef.current = startMockAssistantDelay({
      onDone: () => {
        responseDelayCleanupRef.current = null

        streamCleanupRef.current = startMockAssistantResponseStream({
          fullResponse: assistantOutcome.response,
          onChunk: (content, isDone) => {
            React.startTransition(() => {
              setConversations((current) =>
                updateConversation(
                  current,
                  targetConversationId,
                  (conversation) => ({
                    ...conversation,
                    lastUpdated: isDone
                      ? assistantOutcome.lastUpdated
                      : "Drafting response…",
                    suggestions: isDone
                      ? assistantOutcome.followUpSuggestions
                      : conversation.suggestions,
                    artifact: isDone
                      ? assistantOutcome.artifact
                      : conversation.artifact,
                    nextActions: isDone
                      ? assistantOutcome.nextActions
                      : conversation.nextActions,
                    messages: conversation.messages.map((message) =>
                      message.id === assistantMessageId
                        ? {
                            ...message,
                            content,
                            isLoadingPlaceholder: false,
                            isStreaming: !isDone,
                            pendingScheduleDraft: isDone
                              ? assistantOutcome.pendingScheduleDraft
                              : message.pendingScheduleDraft,
                            scheduleActionState:
                              isDone && assistantOutcome.pendingScheduleDraft
                                ? "pending"
                                : message.scheduleActionState,
                            supportAction: isDone
                              ? assistantOutcome.supportAction
                              : message.supportAction,
                            route: isDone
                              ? assistantOutcome.supportAction?.kind === "clarification"
                                ? "clarification"
                                : assistantOutcome.supportAction
                                  ? "support"
                                  : "business"
                              : message.route,
                          }
                        : message
                    ),
                  })
                )
              )
            })

            if (isDone) {
              streamCleanupRef.current = null
              setIsLoading(false)
            }
          },
        })
      },
    })
  }

  const handleSubmit = () => submitPrompt(prompt)

  submitPromptRef.current = submitPrompt

  const handleSendVoiceNote = () => {
    if (!voiceDraft || isLoading) return

    const note = voiceDraft
    setVoiceDraft(null)
    voiceTranscriptRef.current = ""
    setVoiceTranscript("")
    setVoiceDurationMs(0)
    setVoiceCaptureState("idle")
    submitPrompt(note.transcript, undefined, undefined, note)
  }

  const handleInitiatorPrompt = (initiator: GuideInitiatorPrompt) => {
    window.dispatchEvent(new CustomEvent("guide:initiator-selected", {
      detail: {
        surface: activeLaunchContext?.surface ?? "home",
        source: activeLaunchContext?.source ?? "fab",
        domain: initiator.domain,
        promptId: initiator.id,
      },
    }))
    setIsInitiatorTrayDismissed(true)
    submitPrompt(initiator.prompt, activeLaunchContext)
  }

  const guideSupportContext: GuideLaunchContext = {
    ...(activeLaunchContext ?? { surface: "home", source: "fab", focus: "support" }),
    focus: "support",
  }

  React.useEffect(() => {
    if (
      !embedded ||
      launchKey === 0 ||
      handledContextLaunchKeyRef.current === launchKey ||
      isLoading
    ) {
      return
    }

    handledContextLaunchKeyRef.current = launchKey
    const context = launchContext
    const routeContext = context?.routeContext
    const ticketReference = context?.ticketReference ?? routeContext?.ticket_ref ?? null

    // Keep an existing conversation intact. Context is still available to its
    // prompt tray, without injecting a new Support message into that thread.
    if (!context || activeConversation.messages.length > 0) return

    if (ticketReference) {
      submitPromptRef.current(
        `Check support ticket ${ticketReference}`,
        context,
        createGuideSupportOutcome(
          `I’ve opened the support context for ticket **${ticketReference}**. You can review its latest updates in Support → Issues.`,
          "Pine Support",
          { kind: "ticket-status", ticketReference }
        )
      )
      return
    }

    const selection = supportCatalog
      ? resolveGuideSupportRouteContext(
          supportCatalog,
          routeContext,
          selectedProfile?.merchantId ?? selectedProfile?.id
        )
      : null

    if (selection && (context.ticketForm || context.ticketIntent)) {
      submitPromptRef.current(
        context.entryLabel ?? "Review support ticket",
        context,
        createGuideSupportOutcome(
          "I’ve prepared the support ticket with the page context we captured. Please review it before submitting.",
          "Pine Support",
          { kind: "ticket-review", selection }
        )
      )
      return
    }

    if (routeContext && supportCatalog) {
      submitPromptRef.current(
        context.entryLabel ?? "I need help with a support issue",
        context,
        createGuideSupportOutcome(
          "Tell me a little more about the issue, or choose the area that fits best.",
          "Pine Support",
          {
            kind: "topic-groups",
            groups: buildGuideSupportTopicGroups(
              supportCatalog,
              selectedProfile?.merchantId ?? selectedProfile?.id
            ),
          }
        )
      )
    }
  }, [
    activeConversation.messages.length,
    embedded,
    isLoading,
    launchContext,
    launchKey,
    selectedProfile?.id,
    selectedProfile?.merchantId,
    supportCatalog,
  ])

  const dismissSupportAction = (messageId: string) => {
    setConversations((current) =>
      updateConversation(current, activeConversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === messageId
            ? { ...message, supportActionDismissed: true }
            : message
        ),
      }))
    )
  }

  const handleSupportTopicGroup = (group: GuideSupportTopicGroup) => {
    if (isLoading) return
    submitPrompt(
      group.label,
      guideSupportContext,
      createGuideSupportOutcome(
        "Choose the option that best describes what is happening.",
        "Pine Support",
        { kind: "subtopics", group }
      )
    )
  }

  const handleSupportSelection = (selection: GuideSupportSelection) => {
    if (isLoading) return
    submitPrompt(
      selection.article?.question ?? selection.topic.label,
      guideSupportContext,
      createGuideSupportOutcome(
        buildGuideSupportResponse(selection),
        `${selection.topic.label} agent`,
        { kind: "resolution", selection }
      )
    )
  }

  const handleSupportDeviceCheck = (selection: GuideSupportSelection) => {
    if (isLoading) return
    const devices = getGuideSupportDevices(
      selection,
      selectedProfile?.merchantId ?? selectedProfile?.id
    )
    if (devices.length === 0) {
      toast("No compatible device is available for a health check")
      return
    }
    submitPrompt(
      "Run device health check",
      guideSupportContext,
      createGuideSupportOutcome(
        "Select the device you want me to check.",
        "Device Health Check",
        { kind: "device-selection", selection, devices }
      )
    )
  }

  const handleSupportDeviceSelect = async (
    selection: GuideSupportSelection,
    device: SupportDevice
  ) => {
    if (isLoading || !selection.article) return
    try {
      const response = await fetch("/api/support/health-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selection.product.id,
          articleId: selection.article.id,
          deviceId: device.id,
        }),
      })
      if (!response.ok) throw new Error("Unable to run the device check right now.")
      const diagnostic = (await response.json()) as SupportDiagnosticResult
      submitPrompt(
        `Check ${device.label}`,
        guideSupportContext,
        createGuideSupportOutcome(
          `${diagnostic.summary} ${diagnostic.status === "success" ? "If the issue repeats, I can still prepare a ticket." : "I can prepare a ticket with these diagnostics attached."}`,
          "Device Health Check",
          { kind: "resolution", selection, diagnostic }
        )
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to run the device check")
    }
  }

  const handleSupportTicketReview = (
    selection: GuideSupportSelection,
    diagnostic?: SupportDiagnosticResult | null
  ) => {
    if (isLoading) return
    submitPrompt(
      "Review support ticket",
      guideSupportContext,
      createGuideSupportOutcome(
        "I’ve prepared the support ticket with the issue details we captured. Please review it before submitting.",
        "Pine Support",
        { kind: "ticket-review", selection, diagnostic }
      )
    )
  }

  const handleSupportTicket = async (
    selection: GuideSupportSelection,
    diagnostic?: SupportDiagnosticResult | null
  ) => {
    if (isLoading || !selectedProfile) return
    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedProfile.merchantId,
          merchantName: selectedProfile.businessName,
          productId: selection.product.id,
          productLabel: selection.product.label,
          topicId: selection.topic.id,
          topicLabel: selection.topic.label,
          articleId: selection.article?.id ?? null,
          issueTitle: selection.article?.question ?? selection.topic.label,
          deviceId: selection.deviceId,
          diagnosticRunId: diagnostic?.runId ?? null,
          stepsTried: diagnostic?.stepsTried ?? ["Captured issue description from Guide"],
          priority: diagnostic?.status === "failed" ? "high" : "medium",
          notes: "",
          entityType: selection.product.isOfflineDevice ? "device" : null,
          entityId: selection.deviceId,
          entityState: diagnostic?.status === "failed" ? "unresponsive" : null,
        }),
      })
      if (!response.ok) throw new Error("Ticket submission failed. Please try again.")
      const ticket = (await response.json()) as SupportTicketRecord
      submitPrompt(
        "Raise a support ticket",
        guideSupportContext,
        createGuideSupportOutcome(
          `Your support ticket **${ticket.reference}** is open. The support team now has the issue context${diagnostic ? " and device diagnostics" : ""}.`,
          "Pine Support",
          { kind: "resolution", selection, diagnostic, ticket }
        )
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ticket submission failed")
    }
  }

  return (
    <div className={cn("w-full", embedded && "h-full min-h-0")}>
      <div
        className={cn(
          "relative overflow-hidden bg-card",
          embedded ? "h-full" : "h-[100dvh]"
        )}
      >
        <MobileDrawer
          open={isMobileHistoryOpen}
          onClose={closePanel}
          title="Chat history"
          side="bottom"
        >
          <ThreadRail
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelect={handleSelectConversation}
          />
        </MobileDrawer>

        <div className="relative h-full min-h-0">
          {isPineAiChatView && isDesktopHistoryOpen ? (
            <aside
              ref={desktopHistoryOverlayRef}
              id="guide-history"
              aria-label="Chat history"
              className="absolute inset-y-2 left-2 z-20 hidden w-[min(248px,calc(100%-1rem))] overflow-hidden rounded-xl border border-border/70 bg-white lg:flex"
            >
              <ThreadRail
                conversations={conversations}
                activeConversationId={activeConversationId}
                onSelect={(conversationId) => {
                  handleSelectConversation(conversationId)
                  setIsDesktopHistoryOpen(false)
                }}
                className="w-full"
              />
            </aside>
          ) : null}

          <div className="flex h-full min-h-0 min-w-0 flex-col">
            {isPineAiChatView ? (
              <header
                className={cn(
                  "px-5 py-4",
                  !embedded && "border-b border-border/70"
                )}
              >
                {/* Phones: the menu sits in its own row above the title. */}
                <MobileAppNavTrigger className="mb-3" />
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {!embedded ? (
                      <Button
                        variant="outline"
                        size="icon"
                        className="hidden rounded-full lg:inline-flex"
                        data-guide-history-trigger
                        onClick={() => setIsDesktopHistoryOpen((current) => !current)}
                        aria-label={
                          isDesktopHistoryOpen ? "Close chat history" : "Open chat history"
                        }
                        aria-expanded={isDesktopHistoryOpen}
                      >
                        <PanelLeft className="size-4" />
                      </Button>
                    ) : null}
                    <div className="min-w-0">
                      {!embedded ? (
                        <PageBreadcrumbs
                          items={[
                            { label: "Guide", href: "/pine-ai" },
                            { label: "Chat" },
                          ]}
                          className="mb-0.5 text-xs"
                        />
                      ) : null}
                      {!embedded ? (
                        <h1 className="truncate text-[1.1rem] font-semibold tracking-tight text-foreground">
                          {activeConversation.title}
                        </h1>
                      ) : null}
                    </div>
                  </div>

                  {!embedded ? (
                    <div className="flex shrink-0 items-center">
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
                          aria-label="Start new chat"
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
                  ) : null}
                </div>
              </header>
            ) : null}

            {isPineAiEntryView ? (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <PineAiEntryView onStartChat={handleStartEntryChat} />
              </div>
            ) : isAiAssistantsView ? (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <AiAssistantsView
                  reports={scheduledReports}
                  myTasks={myTaskInstructions}
                  showCustomTasks={showCustomTasksVersion}
                  onViewScheduledTasks={handleViewScheduledReports}
                  onUseTemplateTask={handleUseTemplateTask}
                  onUseMyTask={handleUseMyTask}
                  onCreateCustomTask={handleCreateCustomTask}
                  onOpenAgentChat={(agentId) => router.push(`/pine-ai/agents/${agentId}`)}
                  onBack={handleBackToPineAiChat}
                />
              </div>
            ) : isTaskBuilderView ? (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <TaskBuilderDialog
                  composer={assistantTaskComposer}
                  onDraftChange={handleTaskComposerDraftChange}
                  onBack={handleCloseTaskComposer}
                  onSave={handleSaveTaskInstruction}
                  onSchedule={handleScheduleTaskInstruction}
                />
              </div>
            ) : isScheduledTasksView ? (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <ScheduledTasksView
                  reports={scheduledReports}
                  onToggleStatus={handleToggleScheduledReportStatus}
                  onDelete={handleDeleteScheduledReport}
                  onViewDetails={handleViewScheduledTaskDetails}
                  onBack={handleBackToAiAssistants}
                />
              </div>
            ) : isScheduledTaskDetailView ? (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <ScheduledTaskDetailView
                  report={selectedScheduledReport}
                  onToggleStatus={handleToggleScheduledReportStatus}
                  onDelete={handleDeleteScheduledReport}
                  onViewDetails={handleViewScheduledTaskDetails}
                  onBack={handleViewScheduledReports}
                />
              </div>
            ) : isPineAiChatView ? (
              <>
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <ChatContainerRoot className="h-full min-h-0 bg-white">
                    <ChatContainerContent
                      className={cn(
                        "mx-auto min-h-full w-full max-w-3xl space-y-0 px-5 pt-8 pb-2",
                        isUntouchedNewChat && "justify-end pb-0"
                      )}
                    >
                      {isUntouchedNewChat ? (
                        <div className="flex justify-start">
                          <InitiatorPromptGroups
                            context={activeLaunchContext ?? { surface: "home", source: "fab", focus: "business" }}
                            compact
                            onSelect={handleInitiatorPrompt}
                          />
                        </div>
                      ) : null}
                      {activeConversation.messages.map((message) => {
                        const isAssistant = message.role === "assistant"
                        const showScheduleActions =
                          isAssistant &&
                          !isReadOnlyConversation &&
                          !message.isStreaming &&
                          !message.isLoadingPlaceholder &&
                          Boolean(message.pendingScheduleDraft)
                        const isSchedulePending =
                          showScheduleActions &&
                          message.scheduleActionState === "pending" &&
                          Boolean(message.pendingScheduleDraft)
                        const createdScheduleReport = message.scheduleReportId
                          ? scheduledReports.find(
                              (report) => report.id === message.scheduleReportId
                            )
                          : undefined

                        return (
                          <Message
                            key={message.id}
                            className={cn(
                              "group mx-auto w-full py-3",
                              isAssistant ? "items-start" : "justify-end"
                            )}
                          >
                            {isAssistant ? (
                              <div className="w-full">
                                {message.isLoadingPlaceholder ? (
                                  <Marker role="status">
                                    <MarkerIcon>
                                      <Spinner />
                                    </MarkerIcon>
                                    <MarkerContent>
                                      {message.thinkingAgent ?? "Guide"} is
                                      thinking
                                    </MarkerContent>
                                  </Marker>
                                ) : (
                                  <MessageContent
                                    className="w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-s-2 [&_blockquote]:border-border [&_blockquote]:ps-3 [&_blockquote]:text-muted-foreground [&_em]:text-muted-foreground [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_h3]:text-[14px] [&_h3]:font-semibold [&_li]:text-[14px] [&_li]:leading-6 [&_p]:text-[14px] [&_p]:leading-6 [&_strong]:font-semibold [&_strong]:text-foreground [&_table]:w-full [&_table]:text-left [&_td]:border-b [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:border-b [&_th]:border-border [&_th]:px-3 [&_th]:py-2 [&_th]:font-semibold"
                                    markdown
                                  >
                                    {message.content}
                                  </MessageContent>
                                )}
                                {message.supportAction && !message.supportActionDismissed ? (
                                  <GuideSupportActionCard
                                    messageId={message.id}
                                    action={message.supportAction}
                                    disabled={isLoading || isReadOnlyConversation}
                                    onDismiss={dismissSupportAction}
                                    onSelectGroup={handleSupportTopicGroup}
                                    onSelectIssue={handleSupportSelection}
                                    onRunDeviceCheck={handleSupportDeviceCheck}
                                    onSelectDevice={handleSupportDeviceSelect}
                                    onReviewTicket={handleSupportTicketReview}
                                    onRaiseTicket={handleSupportTicket}
                                    merchantProfile={selectedProfile}
                                  />
                                ) : null}
                                {isSchedulePending &&
                                message.pendingScheduleDraft ? (
                                  <div className="mt-4 flex flex-wrap gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="h-8 rounded-lg px-3"
                                      onClick={() =>
                                        handleConfirmSchedule(
                                          message.id,
                                          message.pendingScheduleDraft!
                                        )
                                      }
                                    >
                                      Confirm schedule
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="h-8 rounded-lg bg-white px-3"
                                      onClick={() =>
                                        handleCancelSchedule(message.id)
                                      }
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                ) : null}
                                {showScheduleActions &&
                                message.scheduleActionState === "confirmed" ? (
                                  <ScheduledReportCreatedCard
                                    report={createdScheduleReport}
                                    onViewReports={handleViewScheduledReports}
                                  />
                                ) : null}
                                {showScheduleActions &&
                                message.scheduleActionState === "cancelled" ? (
                                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                    Schedule cancelled
                                  </div>
                                ) : null}
                              </div>
                            ) : (
                              <div className="max-w-[82%] sm:max-w-[70%]">
                                {message.voiceNote ? (
                                  <GuideVoiceNoteMessage voiceNote={message.voiceNote} />
                                ) : (
                                  <MessageContent className="rounded-[18px] rounded-tr-[2px] bg-muted px-5 py-3 text-[14px] leading-6 text-foreground">
                                    {message.content}
                                  </MessageContent>
                                )}
                              </div>
                            )}
                          </Message>
                        )
                      })}
                      {!isUntouchedNewChat &&
                      latestCompletedAssistantMessageId &&
                      !isReadOnlyConversation &&
                      activeConversation.suggestions.length > 0 &&
                      !isLoading ? (
                        <div className="pt-6">
                          <SuggestionRow
                            suggestions={activeConversation.suggestions}
                            disabled={isLoading}
                            onSelect={submitPrompt}
                          />
                        </div>
                      ) : null}
                    </ChatContainerContent>
                    {isUntouchedNewChat ? (
                      <div className="pointer-events-none absolute inset-x-5 top-1/2 z-10 -translate-y-1/2 text-center">
                        <Image
                          src={PINE_AI_WELCOME_AVATAR_SRC}
                          alt="Guide"
                          width={64}
                          height={64}
                          unoptimized
                          className="mx-auto size-16"
                        />
                        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                          Hi, I&apos;m Guide.
                          <br />
                          What can I help you with?
                        </h1>
                      </div>
                    ) : null}
                  </ChatContainerRoot>
                </div>

                <div
                  className={cn(
                    "z-10 shrink-0 bg-white px-3 pb-3 md:px-5 md:pb-4",
                    isUntouchedNewChat ? "pt-1.5" : "pt-3 md:pt-4"
                  )}
                >
                  <div className="mx-auto flex max-w-3xl flex-col gap-2">
                    {!isUntouchedNewChat &&
                    activeLaunchContext &&
                    !isInitiatorTrayDismissed &&
                    !hasActiveSupportAction &&
                    !isLoading ? (
                      <InitiatorPromptGroups
                        context={activeLaunchContext}
                        compact
                        onSelect={handleInitiatorPrompt}
                      />
                    ) : null}
                    {!isReadOnlyConversation ? (
                      <InputGroup
                        className={cn(
                          "rounded-[28px]",
                          voiceCaptureState !== "idle" &&
                            "h-auto min-h-14 gap-2 px-2 py-2"
                        )}
                      >
                        {voiceCaptureState === "idle" ? (
                          <>
                            <InputGroupTextarea
                              value={prompt}
                              onChange={(event) => setPrompt(event.target.value)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" &&
                                  !event.shiftKey &&
                                  hasPrompt &&
                                  !isLoading
                                ) {
                                  event.preventDefault()
                                  handleSubmit()
                                }
                              }}
                              placeholder="Ask Guide about analytics, settlements, alerts, or devices"
                              rows={1}
                              disabled={isLoading}
                              className="px-4 py-4"
                            />
                            <InputGroupAddon
                              align="block-end"
                              className="justify-between"
                            >
                              <InputGroupButton
                                size="icon-sm"
                                aria-label="Add attachment"
                                onClick={() => toast("Attachments are not available in this Guide prototype yet")}
                                className="h-10 w-14 rounded-full bg-muted text-foreground hover:bg-muted/80 hover:text-foreground"
                              >
                                <Plus className="size-5" />
                              </InputGroupButton>
                              <div className="flex items-center gap-2">
                                <InputGroupButton
                                  size="icon-sm"
                                  variant="ghost"
                                  aria-label="Use voice input"
                                  onClick={handleVoiceInput}
                                  className="h-10 w-14 rounded-full text-foreground hover:text-foreground"
                                >
                                  <Microphone size={20} className="size-5" />
                                </InputGroupButton>
                                <InputGroupButton
                                  size="icon-sm"
                                  variant="default"
                                  aria-label="Send message"
                                  disabled={!hasPrompt || isLoading}
                                  onClick={handleSubmit}
                                  className="h-10 w-14 rounded-full"
                                >
                                  <ArrowUp className="size-5" />
                                </InputGroupButton>
                              </div>
                            </InputGroupAddon>
                          </>
                        ) : voiceCaptureState === "reviewing" && voiceDraft ? (
                          <>
                            <div className="min-w-0 flex-1 px-2 py-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                                    <Microphone size={16} />
                                  </span>
                                  <p className="truncate text-sm font-medium">Voice message</p>
                                </div>
                                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                  {formatVoiceNoteDuration(voiceDraft.durationMs)}
                                </span>
                              </div>
                              <AudioWaveform
                                levels={voiceDraft.waveform}
                                label="Recorded voice message waveform"
                                className="mt-2 h-7"
                              />
                              <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                {voiceDraft.transcript}
                              </p>
                            </div>
                            <InputGroupButton
                              size="icon-sm"
                              variant="ghost"
                              aria-label="Discard voice message"
                              onClick={discardVoiceDraft}
                              className="size-10 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
                            >
                              <X className="size-5" />
                            </InputGroupButton>
                            <InputGroupButton
                              size="icon-sm"
                              variant="default"
                              aria-label="Send voice message"
                              onClick={handleSendVoiceNote}
                              className="size-10 shrink-0 rounded-full"
                            >
                              <ArrowUp className="size-5" />
                            </InputGroupButton>
                          </>
                        ) : (
                          <>
                            <InputGroupButton
                              size="icon-sm"
                              aria-label="Add attachment"
                              onClick={() => toast("Attachments are not available in this Guide prototype yet")}
                              className="h-10 w-14 shrink-0 rounded-full bg-muted text-foreground hover:bg-muted/80 hover:text-foreground"
                            >
                              <Plus className="size-5" />
                            </InputGroupButton>
                            <div className="min-w-0 flex-1" role="status">
                              {voiceCaptureState === "recording" ||
                              voiceCaptureState === "paused" ? (
                                <div className="flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "size-2 shrink-0 rounded-full bg-red-500",
                                      voiceCaptureState === "recording" && "animate-pulse"
                                    )}
                                  />
                                  <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                                    {voiceCaptureState === "paused" ? "Paused" : formatVoiceNoteDuration(voiceDurationMs)}
                                  </span>
                                  <AudioWaveform
                                    analyser={voiceCaptureState === "recording" ? voiceAnalyser : null}
                                    levels={voiceCaptureState === "paused" ? createVoiceNoteWaveform(voiceDurationMs) : []}
                                    label={voiceCaptureState === "paused" ? "Paused voice message waveform" : "Recording voice message waveform"}
                                  />
                                  {voiceTranscript ? (
                                    <span className="sr-only">
                                      Live transcript: {voiceTranscript}
                                    </span>
                                  ) : null}
                                </div>
                              ) : (
                                <div
                                  aria-label={voiceCaptureState === "processing" ? "Preparing voice message" : "Starting voice message"}
                                  className="h-8 w-full animate-pulse rounded-full bg-muted"
                                />
                              )}
                            </div>
                            {voiceCaptureState === "recording" || voiceCaptureState === "paused" ? (
                              <>
                                <InputGroupButton
                                  size="icon-sm"
                                  variant="ghost"
                                  aria-label={voiceCaptureState === "paused" ? "Resume voice message" : "Pause voice message"}
                                  onClick={toggleVoicePause}
                                  className="size-10 shrink-0 rounded-full bg-muted text-foreground hover:bg-muted/80 hover:text-foreground"
                                >
                                  {voiceCaptureState === "paused" ? <Play className="size-5" /> : <Pause size={20} className="size-5" />}
                                </InputGroupButton>
                                <InputGroupButton
                                  size="icon-sm"
                                  variant="ghost"
                                  aria-label="Stop voice message"
                                  onClick={finishVoiceCapture}
                                  className="size-10 shrink-0 rounded-full bg-red-500 text-white hover:bg-red-600 hover:text-white"
                                >
                                  <Stop size={20} className="size-5" />
                                </InputGroupButton>
                              </>
                            ) : null}
                          </>
                        )}
                      </InputGroup>
                    ) : (
                      <div className="rounded-[16px] bg-muted/20 px-4 py-3">
                        <p className="text-sm text-muted-foreground">
                          You can review and copy previous messages, but you
                          can’t reply to older chats yet.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <PineAiEntryView onStartChat={handleStartEntryChat} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export { PineAiExperience }
