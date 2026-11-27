"use client"

import { MessageContent } from "@/components/ui/message"
import type { BlockDefinition } from "@/components/outputs/block-definition"
import { toWhatsAppText } from "@/components/outputs/whatsapp-text"
import type { TextBlock } from "@/lib/outputs/types"

export const OUTPUT_MARKDOWN_CLASS =
  "w-full max-w-none rounded-none bg-transparent p-0 text-[14px] leading-6 text-foreground [&_p]:text-[14px] [&_p]:leading-6 [&_strong]:font-semibold [&_strong]:text-foreground [&_li]:text-[14px] [&_li]:leading-6"

function TextBlockView({ block }: { block: TextBlock }) {
  return (
    <MessageContent className={OUTPUT_MARKDOWN_CLASS} markdown>
      {block.markdown}
    </MessageContent>
  )
}

export const textBlock: BlockDefinition<TextBlock> = {
  Component: TextBlockView,
  toWhatsApp: (block) => [{ kind: "text", text: toWhatsAppText(block.markdown) }],
}
