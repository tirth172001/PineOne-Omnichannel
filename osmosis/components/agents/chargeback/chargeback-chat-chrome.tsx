"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { Setting2 } from "reicon-react"
import { toast } from "sonner"

import { usePendingApprovals } from "@/components/agents/operations/approvals-store"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Approval } from "@/lib/agents/agent-operations"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import { adaptIcon, CaretRight, ChartBar, History, Menu } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// The pieces around the Chargeback chat: what's waiting on the merchant
// (opening the conversation and in the header), past sessions behind a menu,
// and the agent menu (audit log, manage, analytics to come).

const SettingsIcon = adaptIcon(Setting2)

const MENU_ITEM = "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-muted"

function dueText(approval: Approval) {
  if (approval.when) return approval.when
  if (approval.dueInDays <= 0) return "Act now"
  if (approval.dueInDays === 1) return "Due tomorrow"
  return `Due ${approval.dueDate}`
}

/** Pending actions as rows; picking one jumps to it in the conversation. */
export function PendingList({
  onOpen,
  className,
  agentId = CHARGEBACK_AGENT_ID,
}: {
  onOpen: (approval: Approval) => void
  className?: string
  agentId?: string
}) {
  const pending = usePendingApprovals(agentId)
  if (pending.length === 0) {
    return <p className={cn("text-sm leading-5 text-muted-foreground", className)}>Nothing is waiting on you.</p>
  }
  return (
    <ul className={cn("flex flex-col divide-y divide-border rounded-md border border-muted bg-card", className)}>
      {pending.map((approval) => (
        <li key={approval.id}>
          <button
            type="button"
            onClick={() => onOpen(approval)}
            className="group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/30"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm leading-5 font-medium text-foreground tabular-nums">{approval.title}</span>
              <span className="truncate text-sm leading-5 text-muted-foreground">
                {approval.step} · {approval.detail}
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 text-sm leading-5 whitespace-nowrap",
                !approval.when && approval.dueInDays <= 1 ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {dueText(approval)}
            </span>
            <CaretRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Header button: how many actions wait, with the list in a popover. */
export function PendingButton({
  onOpen,
  agentId = CHARGEBACK_AGENT_ID,
}: {
  onOpen: (approval: Approval) => void
  agentId?: string
}) {
  const pending = usePendingApprovals(agentId)
  const [open, setOpen] = React.useState(false)
  if (pending.length === 0) return null
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" className="h-8 gap-1.5 rounded-md border-input bg-background px-2.5 shadow-xs">
            <span className="size-1.5 rounded-full bg-amber-500" />
            {pending.length} waiting on you
          </Button>
        }
      />
      <PopoverContent align="end" className="w-[360px] gap-2 p-2">
        <p className="px-1 pt-1 text-sm leading-5 font-medium text-foreground">Waiting on you</p>
        <PendingList
          agentId={agentId}
          onOpen={(approval) => {
            setOpen(false)
            onOpen(approval)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export type ChatTopic = { id: string; label: string }

// Earlier sessions, as an LLM classifier would have split and titled them.
const EARLIER_SESSIONS = [
  { group: "Yesterday", items: ["CB-24112 to CB-24114 rebuttals approved", "Connecting Intercom"] },
  { group: "This week", items: ["CB-24108 won · ₹4,250 recovered", "Raising the auto-submit limit"] },
  { group: "Earlier", items: ["August results", "Setting up the agent"] },
]

/** Past sessions, behind a menu so the chat feels like one ongoing thread. */
export type EarlierSessions = { group: string; items: string[] }[]

export function SessionHistory({
  topics,
  onOpenTopic,
  earlier = EARLIER_SESSIONS,
  todayLabel = "Today",
}: {
  topics: ChatTopic[]
  onOpenTopic: (topic: ChatTopic) => void
  earlier?: EarlierSessions
  todayLabel?: string
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="Past conversations" className="-ml-1 rounded-md text-muted-foreground" />
        }
      >
        <Menu className="size-4" />
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-[70dvh] w-72 gap-0 overflow-y-auto p-1">
        <p className="px-2 pt-1.5 pb-1 text-xs leading-4 text-muted-foreground">{todayLabel}</p>
        {topics.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">This conversation</p>
        ) : (
          [...topics].reverse().map((topic) => (
            <button
              key={topic.id}
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                setOpen(false)
                onOpenTopic(topic)
              }}
            >
              <span className="truncate">{topic.label}</span>
            </button>
          ))
        )}
        {earlier.map((section) => (
          <div key={section.group}>
            <p className="px-2 pt-3 pb-1 text-xs leading-4 text-muted-foreground">{section.group}</p>
            {section.items.map((item) => (
              <button
                key={item}
                type="button"
                className={cn(MENU_ITEM, "text-muted-foreground")}
                onClick={() => toast("Older conversations aren’t part of this prototype")}
              >
                <History className="size-4 shrink-0" />
                <span className="truncate">{item}</span>
              </button>
            ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}

/** The agent's menu: audit log, manage, and where analytics will live. */
export function AgentMenu({ onOpenActivity }: { onOpenActivity: () => void }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" size="icon-sm" aria-label="Agent menu" className="size-8 rounded-md border-input bg-background shadow-xs" />
        }
      >
        <span aria-hidden="true" className="text-base leading-none">
          ⋯
        </span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 gap-0 p-1">
        <button
          type="button"
          className={MENU_ITEM}
          onClick={() => {
            setOpen(false)
            onOpenActivity()
          }}
        >
          <History className="size-4 text-muted-foreground" />
          Audit log and runs
        </button>
        <Link href={`/pine-ai/agents/${CHARGEBACK_AGENT_ID}/settings`} className={MENU_ITEM}>
          <SettingsIcon className="size-4 text-muted-foreground" />
          Manage agent
        </Link>
        {/* Analytics will live here; not part of this release. */}
        <span className={cn(MENU_ITEM, "cursor-default text-muted-foreground hover:bg-transparent")} aria-disabled="true">
          <ChartBar className="size-4" />
          Analytics
          <span className="ml-auto text-xs">Coming soon</span>
        </span>
      </PopoverContent>
    </Popover>
  )
}

/**
 * How the merchant hears about a new chargeback: a push notification (also
 * sent on WhatsApp) that opens the case in the chat. Sits in the top-right
 * corner like a phone notification.
 */
export function NewChargebackNotification({
  onReview,
  onDismiss,
}: {
  onReview: () => void
  onDismiss: () => void
}) {
  return (
    <div
      role="alert"
      className="fixed top-4 right-4 z-[60] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xl animate-in fade-in-0 slide-in-from-top-4 duration-300"
    >
      <div className="flex items-center gap-2 text-xs leading-4 text-muted-foreground">
        <Image src="/logos/pine-labs/pine-labs-icon.svg" alt="" width={20} height={20} unoptimized className="size-5 rounded-md" />
        Pine One · Chargeback Agent
        <span className="ml-auto">now</span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm leading-5 font-medium text-foreground">New chargeback · ₹4,299</p>
        <p className="text-sm leading-5 text-muted-foreground">
          Koramangala store · Transaction not recognised. I’ve collected the evidence and drafted a rebuttal; it needs
          your approval.
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs leading-4 text-muted-foreground">Also sent on WhatsApp</span>
        <span className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={onDismiss}>
            Later
          </Button>
          <Button size="sm" onClick={onReview}>
            Review
          </Button>
        </span>
      </div>
    </div>
  )
}
