"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Maximize } from "reicon-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { OUTPUT_MARKDOWN_CLASS } from "@/components/outputs/blocks/text-block"
import { CARD_SUB, CARD_TITLE } from "@/components/outputs/primitives"
import { BUILT_IN_BLOCKS, getCustomBlock } from "@/components/outputs/registry"
import { OutputSurfaceProvider, useOutputSurface } from "@/components/outputs/surface-context"
import { MessageContent } from "@/components/ui/message"
import { adaptIcon, X } from "@/lib/reicon"
import type { AgentOutput, BlockOfType, OutputBlock, OutputEventHandler, OutputSurface } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Draws an `AgentOutput` on any surface. Blocks adapt to their container
// (container queries), so the same output reads well in the 480px Guide
// panel, full screen, and inside the WhatsApp and email previews.

const MaximizeIcon = adaptIcon(Maximize)

/**
 * Where an output's expand button opens it. A surface with room beside the
 * conversation (an agent's chat) provides this to open outputs in its side
 * panel; without it, expand goes full screen.
 */
export const OutputExpandContext = React.createContext<
  ((output: AgentOutput, onAction?: OutputEventHandler) => void) | null
>(null)

const GROUP_COLUMNS = {
  2: "@min-[32rem]:grid-cols-2",
  3: "@min-[32rem]:grid-cols-2 @min-[48rem]:grid-cols-3",
} as const

function GroupBlockView({ block }: { block: BlockOfType<"group"> }) {
  const { renderBlocks } = useOutputSurface()
  return (
    <div className={cn("grid gap-3", GROUP_COLUMNS[block.columns ?? 2])}>{renderBlocks(block.blocks)}</div>
  )
}

function CustomBlockView({ block }: { block: BlockOfType<"custom"> }) {
  const { surface } = useOutputSurface()
  const definition = getCustomBlock(block.name)
  if (!definition || (definition.appOnly && surface === "email")) {
    return block.fallback ? (
      <MessageContent className={OUTPUT_MARKDOWN_CLASS} markdown>
        {block.fallback}
      </MessageContent>
    ) : null
  }
  const { Component } = definition
  return <Component {...(block.props ?? {})} />
}

export function OutputBlockView({ block }: { block: OutputBlock }) {
  if (block.type === "group") return <GroupBlockView block={block} />
  if (block.type === "custom") return <CustomBlockView block={block} />
  const { Component } = BUILT_IN_BLOCKS[block.type] as { Component: React.ComponentType<{ block: OutputBlock }> }
  return <Component block={block} />
}

function renderBlocks(blocks: OutputBlock[]) {
  return blocks.map((block, index) => <OutputBlockView key={block.id ?? `${block.type}-${index}`} block={block} />)
}

function OutputActions({ output, onAction, isStatic }: { output: AgentOutput; onAction?: OutputEventHandler; isStatic: boolean }) {
  if (!output.actions?.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      {output.actions.map((action) => {
        const variant = action.variant === "secondary" ? "outline" : action.variant === "ghost" ? "ghost" : "default"
        if (action.href) {
          return (
            <Button key={action.id} variant={variant} nativeButton={false} render={<a href={action.href} />}>
              {action.label}
            </Button>
          )
        }
        return (
          <Button
            key={action.id}
            type="button"
            variant={variant}
            disabled={action.disabled}
            onClick={() => (isStatic ? undefined : onAction?.({ id: action.id }))}
          >
            {action.label}
          </Button>
        )
      })}
    </div>
  )
}

type OutputRendererProps = {
  output: AgentOutput
  surface?: OutputSurface
  onAction?: OutputEventHandler
  className?: string
}

export function OutputRenderer({ output, surface = "guide", onAction, className }: OutputRendererProps) {
  const [isExpanded, setIsExpanded] = React.useState(false)
  const expandTo = React.useContext(OutputExpandContext)
  const isStatic = surface === "email" || surface === "whatsapp"
  const canExpand = (output.expandable ?? Boolean(output.title)) && surface === "guide"
  const value = React.useMemo(() => ({ surface, isStatic, onAction, renderBlocks }), [isStatic, onAction, surface])
  const hasHeader = Boolean(output.title || output.subtitle || output.badge || canExpand)

  return (
    <OutputSurfaceProvider value={value}>
      <div className={cn("@container flex min-w-0 flex-col gap-3", className)}>
        {hasHeader ? (
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              {output.title ? (
                <p className={cn(CARD_TITLE, surface === "fullscreen" && "text-lg")}>{output.title}</p>
              ) : null}
              {output.subtitle ? <p className={CARD_SUB}>{output.subtitle}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {output.badge ? <Badge variant="secondary">{output.badge}</Badge> : null}
              {canExpand ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full text-muted-foreground"
                  aria-label={expandTo ? "Open on the side" : "Open full screen"}
                  onClick={() => (expandTo ? expandTo(output, onAction) : setIsExpanded(true))}
                >
                  <MaximizeIcon className="size-4" />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        {renderBlocks(output.blocks)}
        <OutputActions output={output} onAction={onAction} isStatic={isStatic} />
      </div>
      {isExpanded ? (
        <OutputFullscreen output={output} onAction={onAction} onClose={() => setIsExpanded(false)} />
      ) : null}
    </OutputSurfaceProvider>
  )
}

/**
 * Full-screen view of an output. Portalled to the body: chat messages use
 * `content-visibility: auto`, which would otherwise contain a fixed layer.
 */
export function OutputFullscreen({
  output,
  onAction,
  onClose,
}: {
  output: AgentOutput
  onAction?: OutputEventHandler
  onClose: () => void
}) {
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={output.title ?? "Output"}
      className="fixed inset-0 z-[70] flex flex-col bg-card animate-in fade-in-0 duration-150"
    >
      <div className="flex shrink-0 items-center justify-end px-4 py-3 sm:px-6">
        <Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-8">
          <OutputRenderer output={{ ...output, expandable: false }} surface="fullscreen" onAction={onAction} />
        </div>
      </div>
    </div>,
    document.body
  )
}
