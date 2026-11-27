"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Maximize } from "reicon-react"

import { AgentChatShell, type AgentChatEntry, type AgentChatEyebrowTone, type AgentChatIdentity } from "@/components/agents/agent-chat-shell"
import {
  PendingButton,
  PendingList,
  SessionHistory,
  type ChatTopic,
  type EarlierSessions,
} from "@/components/agents/chargeback/chargeback-chat-chrome"
import { OutputExpandContext, OutputFullscreen, OutputRenderer } from "@/components/outputs/output-renderer"
import { CARD_SUB, CARD_TITLE } from "@/components/outputs/primitives"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { AgentOutput, OutputEventHandler } from "@/lib/outputs/types"
import { adaptIcon, CaretRight } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// A scripted agent conversation, shared by the agents that live in a chat
// (Snapshot, Market Agent, Spike Alert). The agent's outputs show in the chat as
// compact cards and open in full in the right-hand panel, like the
// Chargeback Agent's rebuttal letter; the newest one opens there by itself on
// a wide screen. Each agent supplies its messages, replies and panels.

const MaximizeIcon = adaptIcon(Maximize)

export type ConversationMessage = {
  id: string
  role: "user" | "agent" | "divider"
  text?: string
  eyebrow?: { label: string; tone: AgentChatEyebrowTone }
  /** Shown as a card that opens in the side panel. */
  output?: AgentOutput
  /** Shows what's waiting on the merchant for this agent. */
  pending?: boolean
  chips?: string[]
}

type NewMessage = Omit<ConversationMessage, "id" | "role"> & { id?: string }

export type ConversationApi = {
  /** Posts an agent reply after a thinking marker; returns its id. */
  reply: (message: NewMessage, options?: { label?: string; delay?: number }) => string
  /** Adds a message straight away (a divider, say); returns its id. */
  append: (message: NewMessage & { role?: ConversationMessage["role"] }) => string
  openOutput: (output: AgentOutput, onAction?: OutputEventHandler) => void
  /** Opens one of the agent's own panels, by id. */
  openPanel: (id: string) => void
  closePanel: () => void
  scrollTo: (messageId: string, instant?: boolean) => void
}

export type ConversationPanel = { title: string; render: () => React.ReactNode }

type SideView = { kind: "output"; output: AgentOutput; onAction?: OutputEventHandler } | { kind: "panel"; id: string }

function isWide() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches
}

/** An output in the conversation: title, a line and its headline numbers. */
function OutputCard({ output, active, onOpen }: { output: AgentOutput; active: boolean; onOpen: () => void }) {
  const metrics = output.blocks.find((block) => block.type === "metric")
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-muted/30",
        active && "border-primary/40"
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={CARD_TITLE}>{output.title}</span>
          {output.subtitle ? <span className={CARD_SUB}>{output.subtitle}</span> : null}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm leading-5 text-muted-foreground group-hover:text-foreground">
          {active ? "Open" : "View"}
          <CaretRight className="size-4" />
        </span>
      </span>
      {metrics && metrics.type === "metric" ? (
        <span className="grid grid-cols-3 gap-3">
          {metrics.items.slice(0, 3).map((item) => (
            <span key={item.label} className="flex min-w-0 flex-col">
              <span className="truncate text-sm leading-5 text-muted-foreground">{item.label}</span>
              <span className="truncate text-base leading-6 font-semibold text-foreground tabular-nums">{item.value}</span>
            </span>
          ))}
        </span>
      ) : null}
    </button>
  )
}

export function AgentConversation({
  agent,
  initialMessages,
  composerPlaceholder,
  starterPrompts,
  meta,
  notice,
  earlier,
  onSend,
  actionTargets = {},
  onActionWithoutTarget,
  headerActions,
  panels = {},
  openOnLoad,
  richText = false,
}: {
  agent: AgentChatIdentity & { id: string }
  initialMessages: ConversationMessage[]
  composerPlaceholder: string
  starterPrompts: string[]
  meta?: React.ReactNode
  notice?: React.ReactNode
  earlier?: EarlierSessions
  /** Handles what the merchant typed or picked (already added to the chat). */
  onSend: (text: string, api: ConversationApi) => void
  /** Pending action id → the message it's about, for jumping to it. */
  actionTargets?: Record<string, string>
  onActionWithoutTarget?: (approvalId: string, api: ConversationApi) => void
  headerActions?: (api: ConversationApi) => React.ReactNode
  panels?: Record<string, ConversationPanel>
  /** Message whose output opens in the panel on arrival, on wide screens. */
  openOnLoad?: string
  /** Shows outputs that have a markdown version as text, without cards or the panel. */
  richText?: boolean
}) {
  const [messages, setMessages] = React.useState<ConversationMessage[]>(initialMessages)
  const [thinkingLabel, setThinkingLabel] = React.useState<string | null>(null)
  const [sideView, setSideView] = React.useState<SideView | null>(null)
  const [fullscreen, setFullscreen] = React.useState<{ output: AgentOutput; onAction?: OutputEventHandler } | null>(null)
  const [highlightId, setHighlightId] = React.useState<string | null>(null)
  const idRef = React.useRef(0)
  const timersRef = React.useRef<number[]>([])

  React.useEffect(() => {
    const timers = timersRef.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const nextId = React.useCallback(() => {
    idRef.current += 1
    return `${agent.id}-${idRef.current}`
  }, [agent.id])

  const openOutput = React.useCallback((output: AgentOutput, onAction?: OutputEventHandler) => {
    setSideView({ kind: "output", output, onAction })
  }, [])

  const scrollTo = React.useCallback((id: string, instant = false) => {
    window.setTimeout(() => {
      document.getElementById(`entry-${id}`)?.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" })
      setHighlightId(id)
      window.setTimeout(() => setHighlightId((current) => (current === id ? null : current)), 1800)
    }, 60)
  }, [])

  const append = React.useCallback<ConversationApi["append"]>(
    (message) => {
      const id = message.id ?? nextId()
      setMessages((current) => [...current, { ...message, id, role: message.role ?? "agent" }])
      return id
    },
    [nextId]
  )

  const reply = React.useCallback<ConversationApi["reply"]>(
    (message, options = {}) => {
      const id = message.id ?? nextId()
      setThinkingLabel(options.label ?? "Thinking")
      timersRef.current.push(
        window.setTimeout(() => {
          setThinkingLabel(null)
          setMessages((current) => [...current, { ...message, id, role: "agent" }])
          // New outputs open beside the conversation, like a drafted letter.
          if (message.output && isWide()) openOutput(message.output)
        }, options.delay ?? 900)
      )
      return id
    },
    [nextId, openOutput]
  )

  const api = React.useMemo<ConversationApi>(
    () => ({
      reply,
      append,
      openOutput,
      openPanel: (id) => setSideView({ kind: "panel", id }),
      closePanel: () => setSideView(null),
      scrollTo,
    }),
    [append, openOutput, reply, scrollTo]
  )

  const handleSend = (text: string) => {
    append({ role: "user", text })
    onSend(text, api)
  }

  const jumpToAction = React.useCallback(
    (approvalId: string, instant = false) => {
      const target = actionTargets[approvalId]
      if (target) {
        scrollTo(target, instant)
        const output = messages.find((message) => message.id === target)?.output
        if (output && isWide()) openOutput(output)
        return
      }
      onActionWithoutTarget?.(approvalId, api)
    },
    [actionTargets, api, messages, onActionWithoutTarget, openOutput, scrollTo]
  )

  // Arriving from a link: jump to the action, or open the newest output.
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const arrivedRef = React.useRef(false)
  React.useEffect(() => {
    if (arrivedRef.current) return
    const action = searchParams.get("action")
    // Waits for charts to lay out and the chat's scroll to the bottom to
    // settle; an instant scroll then keeps stick-to-bottom from pulling back.
    const timer = window.setTimeout(() => {
      if (arrivedRef.current) return
      arrivedRef.current = true
      if (action) {
        jumpToAction(action, true)
        router.replace(pathname)
        return
      }
      const output = messages.find((message) => message.id === openOnLoad)?.output
      if (output && isWide()) openOutput(output)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [jumpToAction, messages, openOnLoad, openOutput, pathname, router, searchParams])

  const topics: ChatTopic[] = messages
    .filter((message) => message.role === "divider")
    .map((message) => ({ id: message.id, label: message.text ?? "" }))

  // Kept rather than cleared, so switching back to cards reopens the same output.
  const side = richText && sideView?.kind === "output" && sideView.output.markdown ? null : sideView
  const activeOutputId = side?.kind === "output" ? side.output.id : null

  const entries: AgentChatEntry[] = messages.map((message) => {
    const markdown = richText ? message.output?.markdown : undefined
    return {
    id: message.id,
    role: message.role,
    text: markdown ? [message.text, markdown].filter(Boolean).join("\n\n") : message.text,
    eyebrow: message.eyebrow,
    body: message.pending ? (
      <PendingList agentId={agent.id} onOpen={(approval) => jumpToAction(approval.id)} />
    ) : message.output && !markdown ? (
      <OutputCard
        output={message.output}
        active={activeOutputId === message.output.id}
        onOpen={() => openOutput(message.output!)}
      />
    ) : undefined,
    }
  })

  const last = messages[messages.length - 1]
  const suggestions = last?.role === "agent" ? (last.chips ?? []) : []

  let sidePanel: React.ReactNode = null
  let sidePanelTitle = ""
  let sidePanelActions: React.ReactNode = null
  if (side?.kind === "output") {
    const { output, onAction } = side
    sidePanelTitle = output.title ?? "Details"
    sidePanel = <OutputRenderer output={{ ...output, title: undefined, expandable: false }} surface="fullscreen" onAction={onAction} />
    sidePanelActions = (
      <Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label="Open full screen" onClick={() => setFullscreen({ output, onAction })}>
        <MaximizeIcon className="size-4" />
      </Button>
    )
  } else if (side?.kind === "panel" && panels[side.id]) {
    sidePanelTitle = panels[side.id].title
    sidePanel = panels[side.id].render()
  }

  return (
    <OutputExpandContext.Provider value={openOutput}>
      <AgentChatShell
        agent={agent}
        entries={entries}
        thinkingLabel={thinkingLabel}
        suggestions={suggestions}
        starterPrompts={starterPrompts}
        composerPlaceholder={composerPlaceholder}
        onSend={handleSend}
        backHref="/pine-ai?view=tasks&tab=my"
        backLabel="My agents"
        meta={meta}
        headerLeading={
          <SessionHistory topics={topics} onOpenTopic={(topic) => scrollTo(topic.id)} earlier={earlier} todayLabel="Recent" />
        }
        headerActions={
          <>
            <PendingButton agentId={agent.id} onOpen={(approval) => jumpToAction(approval.id)} />
            {/* The api only touches refs in its callbacks, never while rendering. */}
            {/* eslint-disable-next-line react-hooks/refs */}
            {headerActions?.(api)}
          </>
        }
        notice={notice}
        highlightId={highlightId}
        sidePanel={sidePanel}
        sidePanelTitle={sidePanelTitle}
        sidePanelActions={sidePanelActions}
        onCloseSidePanel={() => setSideView(null)}
      />
      {fullscreen ? <OutputFullscreen output={fullscreen.output} onAction={fullscreen.onAction} onClose={() => setFullscreen(null)} /> : null}
    </OutputExpandContext.Provider>
  )
}

/** The ⋯ menu in an agent chat's header. */
export function ConversationMenu({
  items,
}: {
  items: { label: string; icon: React.ReactNode; onSelect?: () => void; href?: string; disabled?: string }[]
}) {
  const [open, setOpen] = React.useState(false)
  const item = "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-muted"
  return (
    <MenuPopover open={open} onOpenChange={setOpen}>
      {items.map((entry) =>
        entry.disabled ? (
          <span key={entry.label} className={cn(item, "cursor-default text-muted-foreground hover:bg-transparent")} aria-disabled="true">
            {entry.icon}
            {entry.label}
            <span className="ml-auto text-xs">{entry.disabled}</span>
          </span>
        ) : entry.href ? (
          <a key={entry.label} href={entry.href} className={item}>
            {entry.icon}
            {entry.label}
          </a>
        ) : (
          <button
            key={entry.label}
            type="button"
            className={item}
            onClick={() => {
              setOpen(false)
              entry.onSelect?.()
            }}
          >
            {entry.icon}
            {entry.label}
          </button>
        )
      )}
    </MenuPopover>
  )
}

function MenuPopover({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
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
        {children}
      </PopoverContent>
    </Popover>
  )
}
