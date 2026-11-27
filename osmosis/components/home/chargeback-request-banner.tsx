"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { X } from "@/lib/reicon"

import { AgentThumbnail } from "@/components/agents/agent-marketplace-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  CASE_APP_ORDER,
  CASE_STORE_BANDRA,
  CASE_STORE_KORAMANGALA,
  CHARGEBACK_AGENT,
} from "@/lib/agents/chargeback-agent"
import { cn } from "@/lib/utils"

const APPEAR_DELAY_MS = 3000
const CONTAINER_MOTION_MS = 820
const CARD_TRANSITION_MS = 350
const MOTION_EASE = "cubic-bezier(0.16, 1, 0.3, 1)"
const AGENT_CHAT_HREF = "/pine-ai/agents/chargeback/chat"

// The "Agents" nav glyph, painted with the button's text colour via a mask
// so it works on the primary button in both themes.
function AiAgentsIcon() {
  return (
    <span
      data-icon="inline-start"
      aria-hidden="true"
      className="size-4 shrink-0 bg-current"
      style={{
        maskImage: "url(/pine-ai/pine-agents-filled.svg)",
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskImage: "url(/pine-ai/pine-agents-filled.svg)",
        WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
      }}
    />
  )
}

type ChargebackRequest = {
  id: string
  amount: string
  /** What the chargeback is raised against: a terminal or an online order. */
  against: string
}

// Matches the cases in the Chargeback agent chat, so "Handle with agent"
// opens the same case the top card describes (CB-24116).
const INITIAL_REQUESTS: ChargebackRequest[] = [
  { id: CASE_STORE_KORAMANGALA.id, amount: CASE_STORE_KORAMANGALA.amount, against: "TID 51738204" },
  { id: CASE_APP_ORDER.id, amount: CASE_APP_ORDER.amount, against: `order ${CASE_APP_ORDER.order}` },
  { id: CASE_STORE_BANDRA.id, amount: CASE_STORE_BANDRA.amount, against: "TID 51738219" },
]

function ChargebackRequestBanner() {
  const router = useRouter()
  const [cards, setCards] = React.useState<ChargebackRequest[]>([])
  const [rendered, setRendered] = React.useState(false)
  const [visible, setVisible] = React.useState(false)
  const [removingId, setRemovingId] = React.useState<string | null>(null)

  const revealTimerRef = React.useRef<number | null>(null)
  const removeTimerRef = React.useRef<number | null>(null)
  const hideTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    revealTimerRef.current = window.setTimeout(() => {
      setCards(INITIAL_REQUESTS)
      setRendered(true)
      requestAnimationFrame(() => setVisible(true))
    }, APPEAR_DELAY_MS)

    return () => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current)
      }
      if (removeTimerRef.current !== null) {
        window.clearTimeout(removeTimerRef.current)
      }
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
      }
    }
  }, [])

  React.useEffect(() => {
    if (!rendered) {
      return
    }

    if (cards.length > 0 || removingId !== null) {
      return
    }

    setVisible(false)
    hideTimerRef.current = window.setTimeout(() => {
      setRendered(false)
      hideTimerRef.current = null
    }, CONTAINER_MOTION_MS)
  }, [cards.length, removingId, rendered])

  const handleRemoveTop = () => {
    const topCard = cards[0]

    if (!topCard || removingId !== null || removeTimerRef.current !== null) {
      return
    }

    setRemovingId(topCard.id)
    removeTimerRef.current = window.setTimeout(() => {
      setCards((previousCards) =>
        previousCards.filter((card) => card.id !== topCard.id)
      )
      setRemovingId(null)
      removeTimerRef.current = null
    }, CARD_TRANSITION_MS)
  }

  const handleRemove = () => {
    handleRemoveTop()
  }

  if (!rendered) {
    return null
  }

  return (
    <div
      className={cn(
        "will-change-transform",
        visible
          ? "max-h-80 translate-y-0 overflow-visible opacity-100"
          : "pointer-events-none max-h-0 -translate-y-2 overflow-hidden opacity-0"
      )}
      style={{
        transitionProperty: "opacity, transform, max-height",
        transitionDuration: `${CONTAINER_MOTION_MS}ms`,
        transitionTimingFunction: MOTION_EASE,
      }}
    >
      <div className="relative grid">
        {cards.slice(0, 3).map((card, index, visibleCards) => {
          const isTop = index === 0
          const isRemoving = card.id === removingId
          const hasStack = visibleCards.length > 1
          const showShadow =
            hasStack && (isTop || (visibleCards.length > 2 && index === 1))

          return (
            <Card
              key={card.id}
              className={cn(
                "relative col-start-1 row-start-1 overflow-visible rounded-[18px] bg-card px-4 py-4 ring-0 transition-[transform,opacity,box-shadow] sm:px-5",
                isTop && "z-30 translate-y-0 scale-100 opacity-100",
                !isTop &&
                  index === 1 &&
                  "pointer-events-none z-20 translate-y-4 scale-95 opacity-100",
                !isTop &&
                  index === 2 &&
                  "pointer-events-none z-10 translate-y-8 scale-90 opacity-78",
                showShadow ? "shadow-lg" : "shadow-none",
                isRemoving && "translate-y-1 scale-[0.96] opacity-0"
              )}
              style={{
                transitionDuration: `${CARD_TRANSITION_MS}ms`,
                transitionTimingFunction: MOTION_EASE,
              }}
            >
              {isTop ? (
                <Button
                  variant="ghost"
                  className="absolute top-2 right-2 h-[28px] w-[28px] rounded-full p-0"
                  onClick={handleRemove}
                  aria-label="Remove chargeback banner"
                >
                  <X className="size-4" />
                </Button>
              ) : null}

              <div
                className={cn(
                  "flex items-start gap-4",
                  isTop ? "pr-8" : "pr-4"
                )}
              >
                <AgentThumbnail agentId={CHARGEBACK_AGENT.id} />
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="text-lg font-semibold">Chargeback request</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      You have a chargeback request for {card.amount} against{" "}
                      {card.against}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      className="h-[40px] rounded-lg px-4"
                      onClick={() =>
                        router.push(`${AGENT_CHAT_HREF}?start=review`)
                      }
                    >
                      <AiAgentsIcon />
                      Handle with agent
                    </Button>
                    <Button
                      variant="outline"
                      className="h-[40px] rounded-lg px-4"
                      onClick={() =>
                        router.push(`${AGENT_CHAT_HREF}?start=cases`)
                      }
                    >
                      View chargeback request
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export { ChargebackRequestBanner }
