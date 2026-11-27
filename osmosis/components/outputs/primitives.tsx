"use client"

import * as React from "react"
import Image from "next/image"

import {
  Bank,
  ChatsCircle,
  CreditCard,
  EnvelopeSimple,
  FileText,
  Headphones,
  Invoice,
  Paperclip,
  Receipt,
  Storefront,
  TruckTick,
  type Icon,
} from "@/lib/reicon"
import { useOutputSurface } from "@/components/outputs/surface-context"
import type { OutputIconName, OutputMedia, OutputTone } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Building blocks shared by every output card, in the Guide card language.
//
// One container level per card: blocks that hold their own bordered panels
// sit straight in the message flow, and the rest get a plain white card.
// Surfaces use real borders rather than rings: the chat container renders
// each message with `content-visibility: auto`, which clips anything painted
// outside the message box (rings, outer shadows).

export const CARD = "rounded-xl border border-border bg-card p-4"
export const PANEL = "rounded-lg border border-border bg-card"
export const SECTION_LABEL = "text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase"
export const CARD_TITLE = "text-sm font-semibold text-foreground"
export const CARD_SUB = "text-sm text-muted-foreground"

// Status tones reuse the colours Guide already uses for the same meaning:
// success = scheduled-task confirmation, warning = open ticket badge,
// danger = destructive token.
export const TONE: Record<OutputTone, string> = {
  success: "bg-[#F2FCCC] text-[#005A59] dark:bg-secondary/30 dark:text-secondary-foreground",
  warning: "bg-amber-200 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  danger: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  neutral: "bg-muted text-muted-foreground",
}

export const TONE_TEXT: Record<OutputTone, string> = {
  success: "text-[#005A59] dark:text-secondary",
  warning: "text-amber-800 dark:text-amber-300",
  danger: "text-destructive",
  neutral: "text-muted-foreground",
}

export const SUCCESS_TEXT = TONE_TEXT.success
export const SUCCESS_SURFACE = "border-[#EBFCB2] bg-[#FAFEEB] dark:border-secondary/40 dark:bg-secondary/10"

/** Series colours: Pine Labs teal and lime first, then calm accents that read on white and dark. */
export const OUTPUT_PALETTE = [
  "var(--primary)",
  "oklch(0.897 0.226 125.1)",
  "oklch(0.6 0.09 215)",
  "oklch(0.75 0.13 75)",
  "var(--muted-foreground)",
]

export const OUTPUT_ICONS: Record<OutputIconName, Icon> = {
  file: FileText,
  receipt: Receipt,
  card: CreditCard,
  store: Storefront,
  bank: Bank,
  invoice: Invoice,
  truck: TruckTick,
  mail: EnvelopeSimple,
  chat: ChatsCircle,
  headphones: Headphones,
  paperclip: Paperclip,
}

export function StatusChip({
  tone,
  children,
  className,
}: {
  tone: OutputTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        TONE[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

/** Neutral progress: the bar is never brand green, only buttons are. */
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const { isStatic } = useOutputSurface()
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-muted", className)}>
      <div
        className={cn(
          "h-full rounded-full bg-muted-foreground",
          !isStatic && "transition-[width] duration-500 ease-out"
        )}
        style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}
      />
    </div>
  )
}

export function OutputLogo({ media, className }: { media: OutputMedia; className?: string }) {
  if (media.kind === "initials") {
    return (
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground",
          className
        )}
      >
        {media.text}
      </span>
    )
  }
  if (media.fit === "icon") {
    // Bare glyphs get a white tile so they line up with the tiled icons.
    return (
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-md border border-border bg-white p-1",
          className
        )}
      >
        <Image src={media.src} alt={media.alt} width={20} height={20} unoptimized className="size-full object-contain" />
      </span>
    )
  }
  if (media.fit === "wordmark") {
    return (
      <Image
        src={media.src}
        alt={media.alt}
        width={120}
        height={40}
        unoptimized
        className={cn("h-5 w-auto max-w-full object-contain", className)}
      />
    )
  }
  return (
    <Image
      src={media.src}
      alt={media.alt}
      width={28}
      height={28}
      unoptimized
      className={cn("size-7 shrink-0 rounded-md object-cover", className)}
    />
  )
}

/** Title and description shared by block headers. */
export function BlockHeader({
  title,
  description,
  trailing,
  className,
}: {
  title?: string
  description?: string
  trailing?: React.ReactNode
  className?: string
}) {
  if (!title && !description && !trailing) return null
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {title ? <p className={CARD_TITLE}>{title}</p> : null}
        {description ? <p className={CARD_SUB}>{description}</p> : null}
      </div>
      {trailing}
    </div>
  )
}

/** Renders `**bold**` inside a single line of copy. */
export function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <span key={index} className="font-semibold">
            {part.slice(2, -2)}
          </span>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        )
      )}
    </>
  )
}
