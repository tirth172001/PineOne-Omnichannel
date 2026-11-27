"use client"

import * as React from "react"
import Image from "next/image"

import { OutputRenderer } from "@/components/outputs/output-renderer"
import { toWhatsAppParts } from "@/components/outputs/surfaces/to-whatsapp"
import { Check } from "@/lib/reicon"
import type { AgentOutput, WhatsAppPart } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// How an output arrives on WhatsApp: text messages with WhatsApp formatting,
// rich blocks as images, and up to three reply buttons. Colours follow the
// WhatsApp light theme so the mock reads as the real thing in a recording.

const WA = {
  header: "#008069",
  wallpaper: "#efeae2",
  bubble: "#ffffff",
  text: "#111b21",
  meta: "#667781",
  action: "#00a884",
}

/** *bold*, _italic_ and > quotes, line by line. */
function WhatsAppText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, index) => {
        const isQuote = line.startsWith("> ")
        const content = (isQuote ? line.slice(2) : line).split(/(\*[^*\n]+\*|_[^_\n]+_)/g).map((part, i) => {
          if (/^\*[^*]+\*$/.test(part)) return <strong key={i} className="font-semibold">{part.slice(1, -1)}</strong>
          if (/^_[^_]+_$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>
          return <React.Fragment key={i}>{part}</React.Fragment>
        })
        return isQuote ? (
          <span key={index} className="my-0.5 block border-l-4 border-[#06cf9c] bg-black/[0.04] px-2 py-1">
            {content}
          </span>
        ) : (
          <span key={index} className="block min-h-[1.25em]">
            {content}
          </span>
        )
      })}
    </>
  )
}

function Meta() {
  return (
    <span className="float-right mt-1 ml-3 flex translate-y-1 items-center gap-0.5 text-[11px]" style={{ color: WA.meta }}>
      10:24
    </span>
  )
}

function Bubble({ children, first, className }: { children: React.ReactNode; first: boolean; className?: string }) {
  return (
    <div
      className={cn("relative max-w-[88%] rounded-lg px-2 py-1.5 text-[14.2px] leading-[19px] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]", first && "rounded-tl-none", className)}
      style={{ backgroundColor: WA.bubble, color: WA.text }}
    >
      {first ? (
        <svg viewBox="0 0 8 13" width="8" height="13" className="absolute top-0 -left-2" aria-hidden="true">
          <path d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" fill={WA.bubble} />
        </svg>
      ) : null}
      {children}
    </div>
  )
}

function Part({ part, first }: { part: WhatsAppPart; first: boolean }) {
  if (part.kind === "text") {
    return (
      <Bubble first={first}>
        <WhatsAppText text={part.text} />
        <Meta />
      </Bubble>
    )
  }
  if (part.kind === "image") {
    return (
      <Bubble first={first} className="w-[88%] p-1">
        {/* The block is drawn statically, standing in for the image the
            agent would render and send. */}
        <div className="pointer-events-none overflow-hidden rounded-md bg-white p-3 text-foreground [color-scheme:light]">
          <OutputRenderer output={{ id: "wa-image", blocks: [part.block], expandable: false }} surface="whatsapp" />
        </div>
        {part.caption ? (
          <div className="px-1 pt-1">
            <WhatsAppText text={part.caption} />
          </div>
        ) : null}
        <div className="px-1">
          <Meta />
          <div className="clear-both" />
        </div>
      </Bubble>
    )
  }
  if (part.kind === "list") {
    return (
      <Bubble first={first}>
        <span className="block text-center text-sm font-medium" style={{ color: WA.action }}>
          ☰ {part.button}
        </span>
      </Bubble>
    )
  }
  return null
}

function Buttons({ labels }: { labels: string[] }) {
  return (
    <div className="-mt-1 flex w-[88%] flex-col gap-0.5">
      {labels.map((label) => (
        <span
          key={label}
          className="rounded-lg py-2 text-center text-[14px] font-medium shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
          style={{ backgroundColor: WA.bubble, color: WA.action }}
        >
          {label}
        </span>
      ))}
    </div>
  )
}

export function WhatsAppPreview({
  output,
  businessName = "Pine One",
  className,
}: {
  output: AgentOutput
  businessName?: string
  className?: string
}) {
  const parts = toWhatsAppParts(output)
  return (
    <div className={cn("flex w-full max-w-[380px] flex-col overflow-hidden rounded-[28px] border border-border", className)}>
      <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ backgroundColor: WA.header }}>
        <Image src="/guide/guide-logo.svg" alt="" width={36} height={36} unoptimized className="size-9 rounded-full bg-white" />
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[15px] font-medium">
            {businessName}
            <span className="grid size-3.5 place-items-center rounded-full bg-[#25d366]">
              <Check className="size-2.5 text-white" weight="bold" />
            </span>
          </p>
          <p className="text-xs text-white/80">Business account</p>
        </div>
      </div>
      <div className="flex min-h-[420px] flex-col items-start gap-1.5 px-4 py-4" style={{ backgroundColor: WA.wallpaper }}>
        <span className="mb-2 self-center rounded-md bg-white/90 px-2.5 py-1 text-[11px] uppercase" style={{ color: WA.meta }}>
          Today
        </span>
        {parts.map((part, index) =>
          part.kind === "buttons" ? (
            <Buttons key={index} labels={part.labels} />
          ) : (
            <Part key={index} part={part} first={index === 0} />
          )
        )}
      </div>
    </div>
  )
}
