import type { MarketplaceAgent } from "@/lib/agents/catalog"
import { cn } from "@/lib/utils"

// Three preview cards: the main one upright in front, the other two fanned
// out to the left and right behind it. Agents with fewer previews repeat the
// last one.
const FAN_POSITIONS = [
  "z-30",
  "z-20 -translate-x-10 -rotate-6 scale-90 opacity-80",
  "z-10 translate-x-10 rotate-6 scale-90 opacity-80",
]

function PreviewFan({ agent }: { agent: MarketplaceAgent }) {
  const cards = [agent.detail.preview, ...(agent.detail.morePreviews ?? [])]
  while (cards.length < FAN_POSITIONS.length) cards.push(cards[cards.length - 1])

  return (
    <div className="grid w-full max-w-[294px] lg:mr-12">
      {cards.slice(0, FAN_POSITIONS.length).map((lines, index) => (
        <div
          key={index}
          aria-hidden={index > 0}
          className={cn(
            "col-start-1 row-start-1 origin-bottom rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-md",
            index > 0 && "bg-black/30",
            FAN_POSITIONS[index]
          )}
        >
          <p className="text-sm font-medium">Pine AI</p>
          <p className="truncate text-xs text-white/70">{agent.name}</p>
          <div className="mt-4 flex flex-col gap-3 text-sm text-white/90">
            {lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export { PreviewFan }

// Preview as a short chat: agent messages on the left as frosted bubbles,
// merchant replies on the right in white, like a texting thread. Agents
// without a sample conversation show their preview lines as agent messages.
function PreviewChat({ agent, className }: { agent: MarketplaceAgent; className?: string }) {
  const messages =
    agent.detail.previewChat ??
    agent.detail.preview.map((text) => ({ from: "agent" as const, text }))

  return (
    <div className={cn("flex w-full max-w-[340px] flex-col gap-2", className)}>
      {messages.map((message, index) => {
        const fromAgent = message.from === "agent"
        const startsRun = index === 0 || messages[index - 1].from !== message.from
        return (
          <p
            key={message.text}
            className={cn(
              "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
              fromAgent
                ? "self-start border border-white/20 bg-white/15 text-white backdrop-blur-md"
                : "self-end bg-white text-foreground shadow-sm",
              startsRun && (fromAgent ? "rounded-tl-md" : "rounded-tr-md"),
              startsRun && index > 0 && "mt-1"
            )}
          >
            {message.text}
          </p>
        )
      })}
    </div>
  )
}

export { PreviewChat }
