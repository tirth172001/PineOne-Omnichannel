"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { toast } from "sonner"

import { OutputRenderer } from "@/components/outputs/output-renderer"
import { EmailPreview } from "@/components/outputs/surfaces/email-preview"
import { WhatsAppPreview } from "@/components/outputs/surfaces/whatsapp-preview"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ArrowLeft } from "@/lib/reicon"
import { OUTPUT_SAMPLES } from "@/lib/outputs/samples"
import type { AgentOutput, OutputBlock, OutputEvent } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Gallery for the agent output library: every sample output on every
// surface it can be sent to.

type View = "all" | "guide" | "fullscreen" | "whatsapp" | "email"

const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "All surfaces" },
  { id: "guide", label: "Guide panel" },
  { id: "fullscreen", label: "Full screen" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
]

/** Applies approval events to the sample so the controls can be tried out. */
function applyEvent(output: AgentOutput, event: OutputEvent): AgentOutput {
  const patch = (block: OutputBlock): OutputBlock => {
    if (block.type === "group") return { ...block, blocks: block.blocks.map(patch) }
    if (block.type !== "approval") return block
    if (event.id === "toggle-confirm") return { ...block, confirmed: !block.confirmed }
    if (event.id === "approve") return { ...block, done: true }
    return block
  }
  return { ...output, blocks: output.blocks.map(patch) }
}

function SurfaceLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">{children}</p>
}

/** Mirrors the Guide side panel: 480px wide, the agent's reply in the chat column. */
function GuideFrame({ output, onAction }: { output: AgentOutput; onAction: (event: OutputEvent) => void }) {
  return (
    <div className="flex w-full max-w-[480px] flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center gap-1 px-4 py-4">
        <Image src="/guide/guide-logo.svg" alt="" width={40} height={40} unoptimized className="size-10" />
        <div>
          <p className="text-sm font-semibold tracking-tight">Guide</p>
          <p className="text-xs text-muted-foreground">Your business and support assistant</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 px-5 pt-2 pb-6">
        <div className="ml-auto max-w-[82%] rounded-[18px] rounded-tr-[2px] bg-muted px-5 py-3 text-[14px] leading-6 text-foreground">
          Show me {output.title?.toLowerCase() ?? "the latest update"}
        </div>
        <OutputRenderer output={output} surface="guide" onAction={onAction} />
      </div>
    </div>
  )
}

export default function OutputsGalleryPage() {
  const [sampleId, setSampleId] = React.useState(OUTPUT_SAMPLES[0].id)
  const [view, setView] = React.useState<View>("all")
  const [outputs, setOutputs] = React.useState(() =>
    Object.fromEntries(OUTPUT_SAMPLES.map((sample) => [sample.id, sample.output]))
  )
  const sample = OUTPUT_SAMPLES.find((item) => item.id === sampleId) ?? OUTPUT_SAMPLES[0]
  const output = outputs[sample.id]

  const onAction = React.useCallback(
    (event: OutputEvent) => {
      if (event.id === "toggle-confirm" || event.id === "approve") {
        setOutputs((current) => ({ ...current, [sample.id]: applyEvent(current[sample.id], event) }))
        return
      }
      if (event.id === "reveal-done") return
      toast(`Action: ${event.id}`)
    },
    [sample.id]
  )

  const show = (surface: Exclude<View, "all">) => view === "all" || view === surface

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-5 sm:px-8">
          <div className="flex items-start gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <Link href="/component" className="mb-1 flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" />
                Components
              </Link>
              <h1 className="text-[22px] leading-7 font-semibold tracking-tight">Agent outputs</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                One output, every surface. Agents send blocks as data; the same blocks draw in the Guide panel, full
                screen, WhatsApp and email.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {OUTPUT_SAMPLES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSampleId(item.id)}
                className={cn(
                  "inline-flex h-8 items-center rounded-full px-3 text-sm font-medium transition-colors",
                  item.id === sample.id ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <ToggleGroup
            value={[view]}
            onValueChange={(value) => value[0] && setView(value[0] as View)}
            variant="outline"
            className="flex-wrap"
          >
            {VIEWS.map((item) => (
              <ToggleGroupItem key={item.id} value={item.id}>
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-4 py-8 sm:px-8">
        {show("guide") || show("whatsapp") || show("email") ? (
          <div className="flex flex-wrap items-start gap-8">
            {show("guide") ? (
              <section className="flex w-full max-w-[480px] flex-col gap-3">
                <SurfaceLabel>Guide panel · 480px</SurfaceLabel>
                <GuideFrame output={output} onAction={onAction} />
              </section>
            ) : null}
            {show("whatsapp") ? (
              <section className="flex w-full max-w-[380px] flex-col gap-3">
                <SurfaceLabel>WhatsApp</SurfaceLabel>
                <WhatsAppPreview output={output} />
              </section>
            ) : null}
            {show("email") ? (
              <section className="flex min-w-0 flex-1 basis-[560px] flex-col gap-3">
                <SurfaceLabel>Email</SurfaceLabel>
                <EmailPreview output={output} agentName={sample.agentName} />
              </section>
            ) : null}
          </div>
        ) : null}
        {show("fullscreen") ? (
          <section className="flex flex-col gap-3">
            <SurfaceLabel>Full screen</SurfaceLabel>
            <div className="rounded-xl border border-border bg-card px-4 py-8 sm:px-8">
              <div className="mx-auto max-w-5xl">
                <OutputRenderer output={{ ...output, expandable: false }} surface="fullscreen" onAction={onAction} />
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  )
}
