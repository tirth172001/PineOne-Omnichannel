"use client"

import Image from "next/image"

import { OutputRenderer } from "@/components/outputs/output-renderer"
import type { AgentOutput } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// How an output reads as an email: a 600px single column with the Pine One
// header, static blocks (tables stay tables, charts are drawn like images)
// and the actions as buttons.

export function EmailPreview({
  output,
  agentName,
  recipient = "merchant@gdelectronics.in",
  className,
}: {
  output: AgentOutput
  agentName?: string
  recipient?: string
  className?: string
}) {
  const sender = agentName ? `${agentName} · Pine One` : "Pine One"
  return (
    <div className={cn("w-full overflow-hidden rounded-xl border border-border bg-white text-[#171d1b]", className)}>
      <div className="flex flex-col gap-1 border-b border-[#e8e8e3] px-5 py-4 text-sm">
        <p className="text-base font-semibold">{output.title ?? "Update from Pine One"}</p>
        <p className="text-[#5f6662]">
          <span className="font-medium text-[#171d1b]">{sender}</span> to {recipient}
        </p>
      </div>
      <div className="bg-[#f6f6f3] px-3 py-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-[600px] flex-col overflow-hidden rounded-lg bg-white">
          <div className="border-b border-[#e8e8e3] px-6 py-5">
            <Image src="/logos/pine-labs/pine-one-wordmark.svg" alt="Pine One" width={96} height={24} unoptimized className="h-5 w-auto" />
          </div>
          <div className="px-6 py-6">
            <OutputRenderer output={{ ...output, title: undefined, expandable: false }} surface="email" />
          </div>
          <div className="border-t border-[#e8e8e3] px-6 py-4 text-xs leading-5 text-[#5f6662]">
            You’re getting this because {agentName ?? "an agent"} is set to email you updates. Manage this in Pine One →
            Agents → Notifications.
          </div>
        </div>
      </div>
    </div>
  )
}
