"use client"

import * as React from "react"
import Image from "next/image"

import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Page header from the Settlements design: a title, a row of muted facts
// underneath, and Ask Guide pinned to the header's top-right corner whatever
// sits on the left (breadcrumbs or a title). Shared by every app page.

/** Opens the Guide side panel with the current page as context. A green
 * shimmer sweeps across it as the page loads (see .guide-shimmer). */
export function GuideTrigger({ entryLabel }: { entryLabel?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-label="Ask Guide"
      className="guide-shimmer relative h-8 shrink-0 gap-1.5 overflow-hidden rounded-md border-input bg-background px-1.5 shadow-xs sm:px-2.5 dark:bg-input/30"
      onClick={() => window.dispatchEvent(new CustomEvent("guide:open", { detail: { entryLabel } }))}
    >
      {/* The Guide icon, desaturated so the header stays neutral. Phones
          show the icon alone so the title keeps its room. */}
      <Image src="/guide/guide-logo.svg" alt="" width={20} height={20} unoptimized className="size-5 grayscale" />
      <span className="hidden sm:inline">Ask Guide</span>
    </Button>
  )
}

/**
 * Phone header for pages below a main tab: back, the title and Ask Guide on
 * one 56px row. Hidden from lg, where the full PageHeader takes over.
 */
export function MobileSubpageHeader({
  title,
  onBack,
  backLabel = "Go back",
  trailing,
  guideLabel,
  showGuide = true,
  className,
}: {
  title: React.ReactNode
  onBack: () => void
  backLabel?: string
  /** Hide Ask Guide, e.g. inside a step-by-step flow. */
  showGuide?: boolean
  /** Before Ask Guide, e.g. the merchant's avatar or a settings button. */
  trailing?: React.ReactNode
  guideLabel?: string
  className?: string
}) {
  return (
    <header className={cn("flex h-14 items-center gap-1 px-2 lg:hidden", className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 shrink-0 rounded-full text-foreground"
        onClick={onBack}
        aria-label={backLabel}
      >
        <ArrowLeft className="size-5" />
      </Button>
      <h1 className="min-w-0 flex-1 truncate text-lg leading-7 font-semibold tracking-[-0.2px] text-card-foreground">
        {title}
      </h1>
      {trailing}
      {showGuide ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 shrink-0 rounded-full"
          aria-label="Ask Guide"
          onClick={() => window.dispatchEvent(new CustomEvent("guide:open", { detail: { entryLabel: guideLabel } }))}
        >
          <Image src="/guide/guide-logo.svg" alt="" width={24} height={24} unoptimized className="size-6" />
        </Button>
      ) : (
        // Keeps the title off the right edge.
        <span aria-hidden="true" className="size-2 shrink-0" />
      )}
    </header>
  )
}

/**
 * One fact in the header's meta row: an icon and its text. Icons are drawn
 * 16px in the muted text colour, so every page's facts look the same.
 */
export function PageHeaderMeta({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{icon}</span>
      {children}
    </span>
  )
}

/** An SVG file drawn in the current text colour, for icons that aren't in Reicon. */
export function MaskIcon({ src, className }: { src: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block size-4 bg-current", className)}
      style={{ mask: `url(${src}) center / contain no-repeat`, WebkitMask: `url(${src}) center / contain no-repeat` }}
    />
  )
}

export function PageHeaderDivider() {
  return <span aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />
}

export function PageHeader({
  title,
  eyebrow,
  icon,
  media,
  badge,
  meta,
  actions,
  footer,
  guideLabel,
  showGuide = true,
  className,
}: {
  title: React.ReactNode
  /** Above the title, e.g. a back button and breadcrumbs. */
  eyebrow?: React.ReactNode
  /** Before the title, e.g. an agent's avatar. */
  icon?: React.ReactNode
  /** Larger visual left of the title and meta rows, spanning both. */
  media?: React.ReactNode
  /** After the title, e.g. a Live status. */
  badge?: React.ReactNode
  meta?: React.ReactNode
  /** Extra buttons, shown before the Guide trigger. */
  actions?: React.ReactNode
  /** Below the meta row, e.g. page tabs. */
  footer?: React.ReactNode
  guideLabel?: string
  /** Hide the Guide trigger where Guide can't open (full-page agent chats). */
  showGuide?: boolean
  className?: string
}) {
  return (
    <header className={cn("flex items-start justify-between gap-3 p-4 sm:px-5 sm:py-5", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {/* Phones: the menu gets its own row above the title (level with Ask
            Guide on the right), never sharing the title's row. */}
        <MobileAppNavTrigger className="self-start" />
        {eyebrow}
        <div className="flex min-w-0 items-center gap-3">
          {media ? <span className="hidden shrink-0 sm:block">{media}</span> : null}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {icon}
              <h1 className="truncate text-2xl leading-8 font-semibold tracking-[-0.2px] text-card-foreground">{title}</h1>
              {badge}
            </div>
            {meta ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm leading-5 font-normal text-muted-foreground">
                {meta}
              </div>
            ) : null}
          </div>
        </div>
        {footer}
      </div>
      {/* Top-right of the header, not aligned to the title row. */}
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        {showGuide ? <GuideTrigger entryLabel={guideLabel} /> : null}
      </div>
    </header>
  )
}
