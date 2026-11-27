"use client"

import * as React from "react"
import Image from "next/image"
import { toast } from "sonner"

import {
  ExtraChips,
  FollowUpChip,
  GuideActions,
  GuideCardView,
  GuideChips,
  RichText,
} from "@/components/guide/guide-cards"
import { formatClock, GuideComposer, Pause, Waveform, type ComposerHandle } from "@/components/guide/guide-composer"
import { GuideFeedbackDialogs, type FeedbackDialog } from "@/components/guide/guide-feedback"
import { GuideHistory, type SavedChat } from "@/components/guide/guide-history"
import type { GuideLaunchContext } from "@/lib/guide/initiator-prompts"
import {
  NEW_SESSION,
  planReply,
  STARTER_POOL,
  SUPPORT_OPENER,
  titleFor,
  type GuideAction,
  type GuideChip,
  type GuideReply,
  type GuideSession,
} from "@/lib/guide/guide-script"
import { typeOut, useDemoKeys } from "@/lib/demo-keys"
import { ArrowLeft, PanelLeft, Play, Plus, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Guide, following the "Guide - AI Assistant" Figma: an empty state with
// starters, a scripted conversation with rich reply cards, voice input,
// history and feedback. Lives in the right-hand Guide panel.

type AudioNote = { seconds: number; levels: number[] }

type GuideMessage =
  | { id: string; role: "user"; text: string; audio?: AudioNote }
  | { id: string; role: "guide"; reply: GuideReply }
  | { id: string; role: "thinking" }

type StoredChat = SavedChat & { messages: GuideMessage[]; session: GuideSession }

const MERCHANT_FIRST_NAME = "Krishnan"
const RESOLVED_REPLY: GuideReply = { text: "Glad I could help! 🎉 I’m here if you need anything else." }

let messageCount = 0
const nextId = () => `m${(messageCount += 1)}`

function plain(text: string) {
  return text.replace(/\*\*/g, "")
}

export function GuideChat({
  launchContext,
  launchKey,
  onClose,
}: {
  launchContext: GuideLaunchContext
  launchKey: number
  onClose: () => void
}) {
  const [messages, setMessages] = React.useState<GuideMessage[]>([])
  const [session, setSession] = React.useState<GuideSession>(NEW_SESSION)
  const [busy, setBusy] = React.useState(false)
  const [starterOffset, setStarterOffset] = React.useState(0)
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [saved, setSaved] = React.useState<StoredChat[]>([])
  const [feedback, setFeedback] = React.useState<FeedbackDialog>(null)
  const sessionRef = React.useRef(session)
  const timers = React.useRef<number[]>([])
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    sessionRef.current = session
  }, [session])

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }, [])

  React.useEffect(() => clearTimers, [clearTimers])

  // Keep the newest message in view. Charts size themselves after they mount,
  // so follow the thread as it grows unless the merchant has scrolled up.
  const stickToBottom = React.useRef(true)
  const hasThread = messages.length > 0
  React.useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    stickToBottom.current = true
    scroller.scrollTop = scroller.scrollHeight
  }, [messages])

  React.useEffect(() => {
    const scroller = scrollRef.current
    const thread = scroller?.firstElementChild
    if (!scroller || !thread) return
    const onScroll = () => {
      stickToBottom.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120
    }
    const observer = new ResizeObserver(() => {
      if (stickToBottom.current) scroller.scrollTop = scroller.scrollHeight
    })
    observer.observe(thread)
    scroller.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      observer.disconnect()
      scroller.removeEventListener("scroll", onScroll)
    }
  }, [hasThread])

  const later = (fn: () => void, delay: number) => {
    timers.current.push(window.setTimeout(fn, delay))
  }

  /** Shows Guide's replies one after another, with a thinking state between. */
  const play = React.useCallback((replies: { delay: number; reply: GuideReply }[], done?: () => void) => {
    setBusy(true)
    let elapsed = 0
    replies.forEach(({ delay, reply }, index) => {
      const thinkingId = nextId()
      timers.current.push(
        window.setTimeout(() => {
          setMessages((current) => [...current, { id: thinkingId, role: "thinking" }])
        }, elapsed)
      )
      elapsed += delay
      timers.current.push(
        window.setTimeout(() => {
          setMessages((current) => [
            ...current.filter((message) => message.id !== thinkingId),
            { id: nextId(), role: "guide", reply },
          ])
          if (index === replies.length - 1) {
            setBusy(false)
            done?.()
          }
        }, elapsed)
      )
    })
  }, [])

  const send = React.useCallback(
    (text: string, options?: { payload?: { devices?: string[] }; audio?: AudioNote; display?: string }) => {
      const { steps, session: nextSession } = planReply(text, sessionRef.current, options?.payload)
      sessionRef.current = nextSession
      setSession(nextSession)
      setHistoryOpen(false)
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "user", text: plain(options?.display ?? text), audio: options?.audio },
      ])
      play(steps)
    },
    [play]
  )

  const resetChat = React.useCallback(() => {
    clearTimers()
    setBusy(false)
    setMessages([])
    setSession(NEW_SESSION)
    sessionRef.current = NEW_SESSION
  }, [clearTimers])

  /** Moves the current chat into History and starts a fresh one. */
  const startNewChat = React.useCallback(() => {
    const firstQuestion = messages.find((message) => message.role === "user")
    if (firstQuestion && firstQuestion.role === "user") {
      setSaved((current) => [
        {
          id: nextId(),
          title: titleFor(firstQuestion.text),
          messages: messages.filter((message) => message.role !== "thinking"),
          session: sessionRef.current,
        },
        ...current,
      ])
    }
    resetChat()
  }, [messages, resetChat])

  const openSavedChat = (id: string) => {
    const chat = saved.find((item) => item.id === id)
    if (!chat) return
    const firstQuestion = messages.find((message) => message.role === "user")
    setSaved((current) => {
      const rest = current.filter((item) => item.id !== id)
      return firstQuestion && firstQuestion.role === "user"
        ? [
            {
              id: nextId(),
              title: titleFor(firstQuestion.text),
              messages: messages.filter((message) => message.role !== "thinking"),
              session: sessionRef.current,
            },
            ...rest,
          ]
        : rest
    })
    clearTimers()
    setBusy(false)
    setMessages(chat.messages)
    setSession(chat.session)
    sessionRef.current = chat.session
    setHistoryOpen(false)
  }

  // Opened from a Support page: start the support conversation straight away.
  React.useEffect(() => {
    if (launchKey === 0) return
    if (launchContext.focus !== "support" || launchContext.source === "fab") return
    if (sessionRef.current.mode === "support") return
    later(() => send(SUPPORT_OPENER), 250)
    // Runs once per launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchKey])

  const shuffle = () => setStarterOffset((current) => (current + 3) % STARTER_POOL.length)
  const starters = [0, 1, 2].map((index) => STARTER_POOL[(starterOffset + index) % STARTER_POOL.length])

  const onChip = (chip: GuideChip) => {
    if (busy) return
    if (chip.effect === "new-topic") {
      setFeedback("new-topic")
      return
    }
    if (chip.effect === "resolved") {
      setMessages((current) => [...current, { id: nextId(), role: "user", text: chip.label }])
      play([{ delay: 600, reply: RESOLVED_REPLY }], () => later(() => setFeedback("resolved"), 500))
      return
    }
    send(chip.label)
  }

  const onAction = (action: GuideAction) => {
    if (busy) return
    send(action.label)
  }

  const onShuffleInChat = () => {
    if (busy) return
    const offset = (starterOffset + 3) % STARTER_POOL.length
    setStarterOffset(offset)
    play([
      {
        delay: 300,
        reply: {
          text: "Here are a few things you can ask me",
          chips: [0, 1, 2].map((index) => ({ label: STARTER_POOL[(offset + index) % STARTER_POOL.length] })),
          extras: true,
        },
      },
    ])
  }

  const onNewChatClick = () => {
    if (messages.length === 0) return
    if (session.mode === "support") {
      setFeedback("new-topic")
      return
    }
    startNewChat()
  }

  // Recording mode: Ctrl + . plays the feature tour one step per press, and
  // Ctrl + , starts it over. A press while text is typing finishes it, and a
  // press while Guide is replying is ignored.
  const composerRef = React.useRef<ComposerHandle>(null)
  const demoStepRef = React.useRef(0)
  const demoTypingRef = React.useRef<(() => void) | null>(null)
  const demoType = (text: string) => {
    demoTypingRef.current = typeOut(text, (value) => composerRef.current?.setText(value), () => {
      demoTypingRef.current = null
    }, 40)
  }
  const demoSteps: Array<() => void> = [
    // Business answers
    () => demoType("What’s my total sales today"),
    () => composerRef.current?.send(),
    () => send("Give me transaction trends"),
    () => send("Show my payment method split"),
    () => demoType("Aaj ka total collection kitna hai?"),
    () => composerRef.current?.send(),
    () => send("Show today’s sales by payment method"),
    () => send("Yes"),
    () => send("Where is my last settlement"),
    () => send("View breakdown"),
    // Voice note, then fixing failed payments
    () => startNewChat(),
    () => composerRef.current?.record(1),
    () => composerRef.current?.pause(),
    () => composerRef.current?.send(),
    () => send("Enable VAS"),
    () => send("Enable for all devices"),
    // Support, a ticket and feedback
    () => startNewChat(),
    () => send(SUPPORT_OPENER),
    () => send("Device & Hardware"),
    () => send("Network issues"),
    () => send("Try another fix"),
    () => send("Still having problem"),
    () => send("Raise support ticket"),
    () => send("Create a ticket"),
    () => onChip({ label: "My issue is resolved", effect: "resolved" }),
    () => {
      setFeedback(null)
      toast("Thanks for the feedback!")
    },
    // History
    () => setHistoryOpen(true),
    () => setHistoryOpen(false),
  ]
  useDemoKeys(
    () => {
      if (demoTypingRef.current) {
        demoTypingRef.current()
        return
      }
      if (busy) return
      const step = demoStepRef.current
      if (step >= demoSteps.length) return
      demoStepRef.current = step + 1
      demoSteps[step]!()
    },
    {
      surface: "guide",
      onRestart: () => {
        demoTypingRef.current = null
        demoStepRef.current = 0
        composerRef.current?.reset()
        resetChat()
        setSaved([])
        setHistoryOpen(false)
        setFeedback(null)
        setStarterOffset(0)
      },
    }
  )

  let lastGuideIndex = -1
  messages.forEach((message, index) => {
    if (message.role === "guide") lastGuideIndex = index
  })
  const isLatest = (index: number) => index === lastGuideIndex && index === messages.length - 1
  const tickets = [...session.ticketsRaised, ...saved.flatMap((chat) => chat.session.ticketsRaised)]
  const empty = messages.length === 0

  return (
    <div className="guide-scope relative flex h-full min-h-0 flex-col bg-card text-foreground">
      {/* Phones: a full page with a back button, the title centred, and
          history and new chat on the right. Desktop: the side panel's
          centred title with history left and close right. */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-muted px-2 py-3 lg:border-b-0 lg:p-4">
        <div className="flex w-[76px] items-center gap-1 lg:w-20 lg:gap-2">
          <button
            type="button"
            aria-label="Back"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full transition-colors hover:bg-muted lg:hidden"
          >
            <ArrowLeft className="size-5" />
          </button>
          <button
            type="button"
            data-guide-history-trigger
            aria-label={historyOpen ? "Close history" : "Open history"}
            aria-controls="guide-history"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((open) => !open)}
            className={cn(
              "size-9 items-center justify-center rounded-full transition-colors hover:bg-muted",
              historyOpen && "bg-muted",
              "hidden lg:flex"
            )}
          >
            <PanelLeft className="size-4" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <Image src="/guide/guide-logo.svg" alt="" width={30} height={30} unoptimized className="-my-1 -ml-1 size-7 lg:size-[30px]" aria-hidden="true" />
          <h1 className="text-xl leading-7 font-medium tracking-[-0.4px] text-[#003434] lg:text-2xl lg:leading-8 lg:tracking-[-0.6px] dark:text-foreground">Guide</h1>
        </div>
        <div className="flex w-[76px] items-center justify-end gap-1 lg:w-20 lg:gap-2">
          <button
            type="button"
            data-guide-history-trigger
            aria-label={historyOpen ? "Close history" : "Open history"}
            aria-controls="guide-history"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((open) => !open)}
            className={cn(
              "size-9 items-center justify-center rounded-full transition-colors hover:bg-muted",
              historyOpen && "bg-muted",
              "flex lg:hidden"
            )}
          >
            <PanelLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="New chat"
            onClick={onNewChatClick}
            className="flex size-9 items-center justify-center rounded-md transition-colors hover:bg-muted"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Close Guide"
            onClick={onClose}
            className="hidden size-9 items-center justify-center rounded-md transition-colors hover:bg-muted lg:flex"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        {historyOpen ? (
          <GuideHistory
            saved={saved}
            tickets={tickets}
            onOpenChat={openSavedChat}
            onClose={() => setHistoryOpen(false)}
          />
        ) : null}

        <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain">
          {empty ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 px-4 text-center">
              <p className="text-4xl leading-10 font-semibold tracking-tight">Hi {MERCHANT_FIRST_NAME} 👋</p>
              <p className="text-lg leading-none">How can I help with your business today?</p>
            </div>
          ) : (
            <div className="flex min-h-full flex-col justify-end gap-6 px-2 py-6">
              {messages.map((message, index) => {
                if (message.role === "user") return <UserMessage key={message.id} message={message} />
                if (message.role === "thinking") return <Thinking key={message.id} />
                const active = isLatest(index) && !busy
                return (
                  <GuideReplyView
                    key={message.id}
                    reply={message.reply}
                    latest={isLatest(index)}
                    active={active}
                    onChip={onChip}
                    onAction={onAction}
                    onPick={(option) => !busy && send(option)}
                    onDevices={(devices) =>
                      !busy && send("Enable VAS", { payload: { devices } })
                    }
                    onShuffle={onShuffleInChat}
                    onSupport={() => !busy && send(SUPPORT_OPENER)}
                  />
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-4 p-4">
        {empty ? (
          <div className="flex flex-col gap-3">
            {starters.map((starter) => (
              <FollowUpChip key={starter} label={starter} onClick={() => send(starter)} />
            ))}
            <ExtraChips onShuffle={shuffle} onSupport={() => send(SUPPORT_OPENER)} />
          </div>
        ) : null}
        <GuideComposer
          ref={composerRef}
          disabled={busy}
          onSend={(text) => send(text)}
          onSendAudio={({ seconds, transcript, levels }) =>
            send(transcript, { audio: { seconds, levels } })
          }
        />
      </div>

      <GuideFeedbackDialogs
        open={feedback}
        onOpenChange={setFeedback}
        onStartNewChat={startNewChat}
        onSubmitted={(message) => toast(message)}
      />
    </div>
  )
}

function UserMessage({ message }: { message: Extract<GuideMessage, { role: "user" }> }) {
  if (message.audio) return <AudioBubble audio={message.audio} transcript={message.text} />
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-[14px] bg-muted px-3 py-2 text-base leading-6 whitespace-pre-wrap text-foreground lg:text-sm lg:leading-5">
        {message.text}
      </p>
    </div>
  )
}

/** A voice question, as in the Figma "Audio ques" state. */
function AudioBubble({ audio, transcript }: { audio: AudioNote; transcript: string }) {
  const [playing, setPlaying] = React.useState(false)
  React.useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setPlaying(false), Math.min(audio.seconds, 6) * 1000)
    return () => window.clearTimeout(timer)
  }, [playing, audio.seconds])

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex w-[244px] items-center gap-2 rounded-full bg-muted py-1.5 pr-1.5 pl-3">
        <span className="text-xs leading-4 text-foreground tabular-nums">{formatClock(audio.seconds)}</span>
        <Waveform levels={audio.levels.slice(-26)} className={cn(playing && "animate-pulse")} />
        <button
          type="button"
          aria-label={playing ? "Pause voice note" : "Play voice note"}
          onClick={() => setPlaying((current) => !current)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-card text-foreground"
        >
          {playing ? <Pause weight="fill" className="size-3.5" /> : <Play weight="fill" className="size-3.5" />}
        </button>
      </div>
      <p className="max-w-[244px] px-2 text-xs leading-4 text-muted-foreground">“{transcript}”</p>
    </div>
  )
}

function Thinking() {
  return (
    <div className="flex items-center gap-1 px-3 py-3" role="status" aria-label="Guide is thinking">
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70"
          style={{ animationDelay: `${dot * 140}ms` }}
        />
      ))}
    </div>
  )
}

function GuideReplyView({
  reply,
  latest,
  active,
  onChip,
  onAction,
  onPick,
  onDevices,
  onShuffle,
  onSupport,
}: {
  reply: GuideReply
  /** The newest message; chips and buttons only show here. */
  latest: boolean
  active: boolean
  onChip: (chip: GuideChip) => void
  onAction: (action: GuideAction) => void
  onPick: (option: string) => void
  onDevices: (devices: string[]) => void
  onShuffle: () => void
  onSupport: () => void
}) {
  const showCard = reply.card && (!reply.ephemeralCard || latest)
  const actionsBelow = reply.actions && reply.actionsLayout !== "card"
  const hasFollowUps = latest && (reply.chips?.length || actionsBelow || reply.extras)

  return (
    <div className="flex flex-col items-start animate-in fade-in-0 slide-in-from-bottom-1 duration-200">
      {reply.text ? (
        <div
          className={cn(
            "px-3 py-2 text-base leading-6 lg:text-sm lg:leading-[22.75px]",
            reply.tone === "danger" ? "text-red-600 dark:text-red-400" : "text-foreground"
          )}
        >
          <RichText text={reply.text} />
          {reply.note ? <p className="mt-[22px] text-muted-foreground">{reply.note}</p> : null}
        </div>
      ) : null}
      {showCard && reply.card ? (
        <div className={cn("max-w-full px-2", reply.text && "pt-1")}>
          <GuideCardView
            card={reply.card}
            active={active}
            actions={reply.actionsLayout === "card" ? reply.actions : undefined}
            onAction={onAction}
            onPick={onPick}
            onDevices={onDevices}
          />
        </div>
      ) : null}
      {hasFollowUps ? (
        <div className="flex flex-col gap-3 px-2 py-3">
          {actionsBelow && reply.actions ? (
            <GuideActions
              actions={reply.actions}
              layout={reply.actionsLayout === "row" ? "row" : "stack"}
              onAction={onAction}
              disabled={!active}
            />
          ) : null}
          {reply.chips?.length ? <GuideChips chips={reply.chips} onChip={onChip} disabled={!active} /> : null}
          {reply.extras ? <ExtraChips onShuffle={onShuffle} onSupport={onSupport} disabled={!active} /> : null}
        </div>
      ) : null}
    </div>
  )
}

