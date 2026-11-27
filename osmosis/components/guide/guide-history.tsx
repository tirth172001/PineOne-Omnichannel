"use client"

import * as React from "react"
import { toast } from "sonner"

import { PAST_QUERIES, PAST_TICKETS } from "@/lib/guide/guide-script"
import { cn } from "@/lib/utils"

// History, from the Figma "Message and support history" section: a card that
// drops over the chat with Queries and Support tabs. On phones it opens as a
// bottom sheet over a dimmed backdrop.

export type SavedChat = { id: string; title: string }

const ITEM =
  "w-full truncate rounded-md px-2 py-2 text-left text-sm leading-5 text-foreground transition-colors hover:bg-muted"
const GROUP =
  "px-2 pt-2 pb-1 text-xs leading-4 font-medium tracking-wide text-muted-foreground uppercase"

export function GuideHistory({
  saved,
  tickets,
  onOpenChat,
  onClose,
}: {
  saved: SavedChat[]
  tickets: { title: string }[]
  onOpenChat: (id: string) => void
  onClose: () => void
}) {
  const [tab, setTab] = React.useState<"queries" | "support">("queries")
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      if (
        ref.current?.contains(target) ||
        target.closest("[data-guide-history-trigger]")
      )
        return
      onClose()
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onPointer)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onPointer)
    }
  }, [onClose])

  const older = () => toast("Older conversations aren’t part of this prototype")

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 z-20 animate-in bg-black/40 duration-200 fade-in-0 lg:hidden"
      />
      <div
        ref={ref}
        id="guide-history"
        role="dialog"
        aria-label="History"
        className="fixed inset-x-0 bottom-0 z-30 flex max-h-[75dvh] min-h-[50dvh] animate-in flex-col gap-3 overflow-hidden rounded-t-2xl bg-card px-2 pt-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(15,23,42,0.14)] duration-250 ease-out slide-in-from-bottom lg:absolute lg:inset-x-auto lg:top-0 lg:bottom-2 lg:left-3 lg:max-h-none lg:min-h-0 lg:w-[304px] lg:max-w-[calc(100%-1.5rem)] lg:rounded-xl lg:pt-4 lg:pb-0 lg:shadow-[0_10px_30px_rgba(15,23,42,0.14)] lg:ring-1 lg:ring-foreground/5 lg:duration-150 lg:fade-in-0 lg:slide-in-from-top-2"
      >
        <div
          aria-hidden
          className="mx-auto h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30 lg:hidden"
        />
        <p className="px-2 text-lg leading-7 text-foreground">History</p>
        <div className="flex gap-2 lg:px-1" role="tablist">
          {(["queries", "support"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "flex-1 rounded-full px-3.5 py-1.5 lg:flex-none text-sm leading-5 text-foreground transition-colors",
                tab === value ? "bg-muted" : "hover:bg-muted/60"
              )}
            >
              {value === "queries" ? "Queries" : "Support"}
            </button>
          ))}
        </div>
        <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {tab === "queries" ? (
            <div className="flex flex-col">
              {saved.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  className={ITEM}
                  onClick={() => onOpenChat(chat.id)}
                >
                  {chat.title}
                </button>
              ))}
              {PAST_QUERIES.map((title) => (
                <button
                  key={title}
                  type="button"
                  className={ITEM}
                  onClick={older}
                >
                  {title}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col">
              <p className={GROUP}>Open</p>
              {[
                ...tickets.map((ticket) => ticket.title),
                ...PAST_TICKETS.open,
              ].map((title, index) => (
                <button
                  key={`${title}-${index}`}
                  type="button"
                  className={ITEM}
                  onClick={older}
                >
                  {title}
                </button>
              ))}
              <p className={cn(GROUP, "pt-5")}>Resolved</p>
              {PAST_TICKETS.resolved.map((title) => (
                <button
                  key={title}
                  type="button"
                  className={ITEM}
                  onClick={older}
                >
                  {title}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
