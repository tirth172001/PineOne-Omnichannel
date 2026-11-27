"use client"

import Image from "next/image"

import { GlobeHemisphereWest } from "@/lib/reicon"
import { type BlockDefinition } from "@/components/outputs/block-definition"
import { BlockHeader, CARD, CARD_SUB, CARD_TITLE, OutputLogo, SECTION_LABEL } from "@/components/outputs/primitives"
import { useOutputSurface } from "@/components/outputs/surface-context"
import type { LinkCardBlock, MediaBlock, QuoteBlock } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Small content blocks: a quoted message, images and videos, and a link
// preview.

function QuoteBlockView({ block }: { block: QuoteBlock }) {
  return (
    <div className={cn(CARD, "flex flex-col gap-3")}>
      <p className={SECTION_LABEL}>{block.label}</p>
      <blockquote className="border-s-2 border-primary ps-4 text-base font-medium text-foreground">
        “{block.quote}”
      </blockquote>
      {block.source ? <p className="text-xs text-muted-foreground">{block.source}</p> : null}
    </div>
  )
}

export const quoteBlock: BlockDefinition<QuoteBlock> = {
  Component: QuoteBlockView,
  toWhatsApp: (block) => [
    { kind: "text", text: [`*${block.label}*`, `> ${block.quote}`, block.source ? `_${block.source}_` : null].filter(Boolean).join("\n") },
  ],
}

function MediaBlockView({ block }: { block: MediaBlock }) {
  const { isStatic } = useOutputSurface()
  const single = block.items.length === 1
  return (
    <div className="flex flex-col gap-3">
      <BlockHeader title={block.title} description={block.description} />
      <div className={cn("grid gap-2", single ? "grid-cols-1" : "grid-cols-2 @min-[32rem]:grid-cols-3")}>
        {block.items.map((item) => (
          <figure key={item.src} className="flex min-w-0 flex-col gap-1.5">
            <div className={cn("relative overflow-hidden rounded-lg bg-muted", single ? "aspect-video" : "aspect-square")}>
              {item.kind === "video" ? (
                <video
                  src={item.src}
                  aria-label={item.alt}
                  className="size-full object-cover"
                  muted
                  loop
                  playsInline
                  autoPlay={!isStatic}
                />
              ) : (
                <Image src={item.src} alt={item.alt} fill unoptimized className="object-cover" />
              )}
            </div>
            {item.caption ? <figcaption className="truncate text-xs text-muted-foreground">{item.caption}</figcaption> : null}
          </figure>
        ))}
      </div>
    </div>
  )
}

export const mediaBlock: BlockDefinition<MediaBlock> = {
  Component: MediaBlockView,
  toWhatsApp: (block) =>
    block.items.map((item) => ({
      kind: "image" as const,
      block: { ...block, title: undefined, description: undefined, items: [item] },
      caption: item.caption ?? block.title,
    })),
}

function LinkCardBlockView({ block }: { block: LinkCardBlock }) {
  const content = (
    <>
      {block.media ? (
        <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-card text-lg font-semibold text-foreground">
          {block.media.kind === "initials" ? (
            block.media.text
          ) : (
            <OutputLogo media={block.media} className="size-full rounded-none border-0 object-contain p-1.5" />
          )}
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <GlobeHemisphereWest className="size-3.5 shrink-0" />
          <span className="truncate">{block.url}</span>
        </p>
        <p className={CARD_TITLE}>{block.title}</p>
        {block.subtitle ? <p className={CARD_SUB}>{block.subtitle}</p> : null}
      </div>
    </>
  )
  if (block.href) {
    return (
      <a href={block.href} target="_blank" rel="noreferrer" className={cn(CARD, "flex items-center gap-4 transition-colors hover:bg-muted/40")}>
        {content}
      </a>
    )
  }
  return <div className={cn(CARD, "flex items-center gap-4")}>{content}</div>
}

export const linkCardBlock: BlockDefinition<LinkCardBlock> = {
  Component: LinkCardBlockView,
  toWhatsApp: (block) => [
    { kind: "text", text: [`🔗 *${block.title}*`, block.subtitle ?? null, block.href ?? block.url].filter(Boolean).join("\n") },
  ],
}
