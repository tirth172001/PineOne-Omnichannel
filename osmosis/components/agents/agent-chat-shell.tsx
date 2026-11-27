"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Forward2 } from "reicon-react"
import { toast } from "sonner"

import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { PageHeader } from "@/components/home/page-header"
import { Button } from "@/components/ui/button"
import {
  ChatContainerContent,
  ChatContainerRoot,
} from "@/components/ui/chat-container"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker"
import { AgentThumbnail } from "@/components/agents/agent-marketplace-card"
import { Message, MessageContent } from "@/components/ui/message"
import { Spinner } from "@/components/ui/spinner"
import { ArrowLeft, ArrowUp, Plus, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Full-page chat shell for Guide agents. It reuses the Guide chat primitives
// (chat container, message bubbles, thinking marker, composer and follow-up
// chips) so agent conversations look and behave like Guide, while each agent
// supplies its own conversation engine and rich cards.

export type AgentChatIdentity = {
  /** Agent id; when set, the avatar uses the agent's halftone thumbnail. */
  id?: string
  name: string
  title: string
  intro: string
  imageSrc: string
  imageTintClassName: string
}

export type AgentChatEyebrowTone = "red" | "amber" | "green"

export type AgentChatEntry = {
  id: string
  /** "divider" marks where a new topic starts, labelled with `text`. */
  role: "user" | "agent" | "divider"
  text?: string
  eyebrow?: { label: string; tone: AgentChatEyebrowTone }
  body?: React.ReactNode
  textAfter?: string
}

type AgentChatShellProps = {
  agent: AgentChatIdentity
  entries: AgentChatEntry[]
  thinkingLabel: string | null
  suggestions: string[]
  starterPrompts: string[]
  composerPlaceholder: string
  onSend: (text: string) => void
  /** Where the back button and first breadcrumb go. */
  backHref: string
  backLabel: string
  /** Before the agent's avatar, e.g. the past-sessions menu. */
  headerLeading?: React.ReactNode
  headerActions?: React.ReactNode
  /** Facts under the title, e.g. a schedule. */
  meta?: React.ReactNode
  /** Above the conversation, e.g. a paused banner. */
  notice?: React.ReactNode
  /** Entry to flash, after scrolling to it from a pending action. */
  highlightId?: string | null
  sidePanel?: React.ReactNode
  /** Buttons in the panel header, before close. */
  sidePanelActions?: React.ReactNode
  sidePanelTitle?: string
  /** Shown before the panel title, e.g. the app the panel sends from. */
  sidePanelIcon?: React.ReactNode
  /** Pinned below the scrolling panel body, for the panel's main action. */
  sidePanelFooter?: React.ReactNode
  onCloseSidePanel?: () => void
}

// Same tones Guide uses for errors (destructive token) and open tickets.
const EYEBROW_TONE_CLASS: Record<AgentChatEyebrowTone, string> = {
  red: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  amber: "bg-amber-200 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
}

const AGENT_MARKDOWN_CLASS =
  "w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground [&_p]:text-[14px] [&_p]:leading-6 [&_strong]:font-semibold [&_strong]:text-foreground [&_li]:text-[14px] [&_li]:leading-6 [&_h2]:mt-3 [&_h2]:text-base [&_h2]:leading-6 [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_h3]:text-[14px] [&_h3]:leading-6 [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:text-[14px] [&_h4]:leading-6 [&_h4]:font-medium"

function AgentAvatar({
  agent,
  className,
  iconClassName,
}: {
  agent: AgentChatIdentity
  className?: string
  iconClassName?: string
}) {
  if (agent.id) {
    return (
      <AgentThumbnail
        agentId={agent.id}
        className={cn("size-10 rounded-lg", className)}
        iconClassName={iconClassName ?? "size-5"}
      />
    )
  }
  return (
    <span
      className={cn(
        "relative isolate flex size-10 shrink-0 overflow-hidden rounded-lg",
        agent.imageTintClassName,
        className
      )}
      aria-hidden="true"
    >
      <Image
        src={agent.imageSrc}
        alt=""
        width={96}
        height={96}
        unoptimized
        className="h-full w-full scale-[1.55] object-cover"
      />
      <span
        className={cn(
          "pointer-events-none absolute inset-0 mix-blend-color",
          agent.imageTintClassName
        )}
      />
    </span>
  )
}

function ThinkingMarker({ label }: { label: string | null }) {
  return (
    <Marker role="status">
      <MarkerIcon>
        <Spinner />
      </MarkerIcon>
      <MarkerContent>{label}</MarkerContent>
    </Marker>
  )
}

function AgentChipRow({
  chips,
  onSelect,
}: {
  chips: string[]
  onSelect: (chip: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip, index) => (
        <button
          key={chip}
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-200 ease-out fill-mode-both animate-in fade-in-0 slide-in-from-bottom-2 hover:bg-muted/70"
          style={{ animationDelay: `${index * 80}ms` }}
          onClick={() => onSelect(chip)}
        >
          <span>{chip}</span>
          <Forward2 size={24} className="size-4 shrink-0" />
        </button>
      ))}
    </div>
  )
}

function AgentChatShell({
  agent,
  entries,
  thinkingLabel,
  suggestions,
  starterPrompts,
  composerPlaceholder,
  onSend,
  backHref,
  backLabel,
  headerLeading,
  headerActions,
  meta,
  notice,
  highlightId,
  sidePanel,
  sidePanelActions,
  sidePanelTitle,
  sidePanelIcon,
  sidePanelFooter,
  onCloseSidePanel,
}: AgentChatShellProps) {
  const router = useRouter()
  const [prompt, setPrompt] = React.useState("")
  const isThinking = thinkingLabel !== null
  const isEmpty = entries.length === 0
  const hasPrompt = prompt.trim().length > 0
  const breadcrumbs = [{ label: backLabel, href: backHref }, { label: agent.name }]
  const groups = entries.reduce<{ role: AgentChatEntry["role"]; entries: AgentChatEntry[] }[]>(
    (result, entry) => {
      const last = result[result.length - 1]
      if (last && last.role === entry.role) last.entries.push(entry)
      else result.push({ role: entry.role, entries: [entry] })
      return result
    },
    []
  )

  const submit = (value: string) => {
    const text = value.trim()
    if (!text || isThinking) return
    setPrompt("")
    onSend(text)
  }

  return (
    <div className="flex h-full min-h-0 bg-card">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-muted bg-card">
          <PageHeader
            eyebrow={
              <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="-ml-1.5 rounded-full text-foreground"
                  onClick={() => router.push(backHref)}
                  aria-label={`Back to ${backLabel}`}
                >
                  <ArrowLeft className="size-4" />
                </Button>
                <PageBreadcrumbs items={breadcrumbs} className="min-w-0 text-sm" />
              </nav>
            }
            icon={
              <>
                {headerLeading}
                <AgentAvatar agent={agent} className="size-8 rounded-lg" iconClassName="size-4" />
              </>
            }
            title={agent.name}
            meta={meta}
            // Guide can't open over a full-page agent chat. There's no New
            // chat either: topics split into sessions on their own.
            showGuide={false}
            actions={headerActions}
          />
        </div>
        {notice ? <div className="shrink-0 px-5 pt-3">{notice}</div> : null}

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <ChatContainerRoot className="h-full min-h-0 bg-card">
            <ChatContainerContent
              className={cn(
                "mx-auto min-h-full w-full max-w-3xl space-y-0 px-5 pt-6 pb-2",
                isEmpty && "justify-center"
              )}
            >
              {isEmpty ? (
                <div className="flex flex-col items-center px-2 text-center">
                  <AgentAvatar agent={agent} className="size-16 rounded-2xl" iconClassName="size-8" />
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {agent.title}
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">
                    {agent.intro}
                  </p>
                </div>
              ) : null}

              {groups.map((group, groupIndex) => {
                const isLastGroup = groupIndex === groups.length - 1
                if (group.role === "divider") {
                  return group.entries.map((entry) => (
                    <div
                      key={entry.id}
                      id={`entry-${entry.id}`}
                      className="flex scroll-mt-4 items-center gap-3 pt-6 pb-2 text-xs leading-4 text-muted-foreground"
                    >
                      <span className="h-px flex-1 bg-border" />
                      {entry.text}
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  ))
                }
                if (group.role === "user") {
                  return group.entries.map((entry) => (
                    <Message
                      key={entry.id}
                      id={`entry-${entry.id}`}
                      className={cn(
                        "mx-auto w-full scroll-mt-4 justify-end rounded-xl py-3 transition-colors duration-700",
                        highlightId === entry.id && "bg-muted/70"
                      )}
                    >
                      <div className="max-w-[82%] sm:max-w-[70%]">
                        <MessageContent className="rounded-[18px] rounded-tr-[2px] bg-muted px-5 py-3 text-[14px] leading-6 text-foreground">
                          {entry.text ?? ""}
                        </MessageContent>
                      </div>
                    </Message>
                  ))
                }

                // Consecutive agent entries are one turn: render them in a
                // single message block so they read as one reply.
                return (
                  <Message
                    key={group.entries[0].id}
                    id={`entry-${group.entries[0].id}`}
                    className={cn(
                      "mx-auto w-full scroll-mt-4 items-start rounded-xl py-3 transition-colors duration-700",
                      group.entries.some((entry) => entry.id === highlightId) && "bg-muted/70"
                    )}
                  >
                    <div className="flex w-full min-w-0 flex-col gap-4">
                      {group.entries.map((entry) => (
                        <div
                          key={entry.id}
                          id={entry.id === group.entries[0].id ? undefined : `entry-${entry.id}`}
                          className="flex min-w-0 scroll-mt-4 flex-col gap-3 animate-in fade-in-0 slide-in-from-bottom-1 duration-300"
                        >
                          {entry.eyebrow ? (
                            <span
                              className={cn(
                                "inline-flex h-6 w-fit items-center rounded-full px-2.5 text-xs font-medium",
                                EYEBROW_TONE_CLASS[entry.eyebrow.tone]
                              )}
                            >
                              {entry.eyebrow.label}
                            </span>
                          ) : null}
                          {entry.text ? (
                            <MessageContent className={AGENT_MARKDOWN_CLASS} markdown>
                              {entry.text}
                            </MessageContent>
                          ) : null}
                          {entry.body ? <div className="@container min-w-0">{entry.body}</div> : null}
                          {entry.textAfter ? (
                            <MessageContent className={AGENT_MARKDOWN_CLASS} markdown>
                              {entry.textAfter}
                            </MessageContent>
                          ) : null}
                        </div>
                      ))}
                      {isLastGroup && isThinking ? (
                        <ThinkingMarker label={thinkingLabel} />
                      ) : null}
                      {isLastGroup && !isThinking && suggestions.length > 0 ? (
                        <div className="pt-1">
                          <AgentChipRow chips={suggestions} onSelect={submit} />
                        </div>
                      ) : null}
                    </div>
                  </Message>
                )
              })}

              {isThinking && groups[groups.length - 1]?.role !== "agent" ? (
                <Message className="mx-auto w-full items-start py-3">
                  <ThinkingMarker label={thinkingLabel} />
                </Message>
              ) : null}
            </ChatContainerContent>
          </ChatContainerRoot>
        </div>

        <div className="relative z-10 shrink-0 bg-card px-3 pt-3 pb-3 md:px-5 md:pb-4">
          {/* Soft edge instead of a hard cut: messages blur and fade as
              they scroll under the composer. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-full h-12 translate-y-4 bg-gradient-to-t from-card to-card/0 backdrop-blur-[6px] [mask-image:linear-gradient(to_top,black_30%,transparent)]"
          />
          <div className="mx-auto flex max-w-3xl flex-col gap-3">
            {isEmpty ? (
              <AgentChipRow chips={starterPrompts} onSelect={submit} />
            ) : null}
            <InputGroup className="rounded-[28px]">
              <InputGroupTextarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault()
                    submit(prompt)
                  }
                }}
                placeholder={composerPlaceholder}
                rows={1}
                className="px-4 py-4"
              />
              <InputGroupAddon align="block-end" className="justify-between">
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Add attachment"
                  onClick={() =>
                    toast("Attachments are not available in this prototype yet")
                  }
                  className="h-10 w-14 rounded-full bg-muted text-foreground hover:bg-muted/80 hover:text-foreground"
                >
                  <Plus className="size-5" />
                </InputGroupButton>
                <InputGroupButton
                  size="icon-sm"
                  variant="default"
                  aria-label="Send message"
                  disabled={!hasPrompt || isThinking}
                  onClick={() => submit(prompt)}
                  className="h-10 w-14 rounded-full"
                >
                  <ArrowUp className="size-5" />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </div>
        </div>
      </div>

      {sidePanel ? (
        <>
          {/* Mirrors the Guide panel: bottom sheet on mobile, floating
              right panel on tablet/laptop, docked column on wide screens. */}
          <button
            type="button"
            aria-label="Close panel"
            className="fixed inset-0 z-40 bg-black/10 xl:hidden"
            onClick={onCloseSidePanel}
          />
          <aside
            aria-label={sidePanelTitle}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] min-h-0 flex-col overflow-hidden rounded-t-[28px] border border-border bg-card animate-in slide-in-from-bottom-5 duration-200 md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:h-auto md:w-[440px] md:rounded-xl md:slide-in-from-right-8 xl:static xl:z-auto xl:shrink-0 xl:rounded-none xl:border-y-0 xl:border-r-0 xl:border-l"
          >
            <div className="flex shrink-0 items-center justify-between px-5 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                {sidePanelIcon}
                <p className="truncate text-base font-medium text-foreground">
                  {sidePanelTitle}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {sidePanelActions}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={onCloseSidePanel}
                  aria-label="Close panel"
                >
                  <X />
                </Button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
              {sidePanel}
            </div>
            {sidePanelFooter ? (
              <div className="shrink-0 border-t border-border px-5 py-4">
                {sidePanelFooter}
              </div>
            ) : null}
          </aside>
        </>
      ) : null}
    </div>
  )
}

export { AgentAvatar, AgentChatShell }
