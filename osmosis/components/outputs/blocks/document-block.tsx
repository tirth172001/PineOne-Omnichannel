"use client"

import { Check, FileText } from "@/lib/reicon"
import { Button } from "@/components/ui/button"
import type { BlockDefinition } from "@/components/outputs/block-definition"
import { CARD, CARD_SUB, CARD_TITLE, OUTPUT_ICONS, StatusChip } from "@/components/outputs/primitives"
import { useOutputAction } from "@/components/outputs/surface-context"
import type { DocumentBlock } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// A drafted document (letter, report, invoice) with its status, a short
// preview and attachments. The action usually opens the full document.

function DocumentBlockView({ block }: { block: DocumentBlock }) {
  const emit = useOutputAction()
  return (
    <div className={cn(CARD, "flex flex-col gap-3")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <FileText className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className={CARD_TITLE}>{block.title}</p>
              {block.status ? (
                <StatusChip
                  tone={block.status.tone}
                  className={block.status.icon === "check" && block.status.tone === "neutral" ? "text-foreground" : undefined}
                >
                  {block.status.icon === "check" ? <Check className="size-3.5" weight="bold" /> : null}
                  {block.status.label}
                </StatusChip>
              ) : null}
            </div>
            {block.meta ? <p className={CARD_SUB}>{block.meta}</p> : null}
          </div>
        </div>
        {block.action ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={block.action.disabled}
            onClick={() => emit(block.action!.id, block.id)}
          >
            {block.action.label}
          </Button>
        ) : null}
      </div>
      <p className="line-clamp-3 text-sm text-muted-foreground">{block.preview}</p>
      {block.attachments?.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {block.attachments.map((attachment) => {
            const AttachmentIcon = OUTPUT_ICONS[attachment.icon ?? "paperclip"]
            return (
              <span
                key={attachment.label}
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-medium text-foreground"
              >
                <AttachmentIcon className="size-3.5 shrink-0 text-muted-foreground" />
                {attachment.label}
              </span>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export const documentBlock: BlockDefinition<DocumentBlock> = {
  Component: DocumentBlockView,
  toWhatsApp: (block) => [
    {
      kind: "text",
      text: [
        `📄 *${block.title}*${block.status ? ` · ${block.status.label}` : ""}`,
        block.meta ?? null,
        `\n${block.preview}`,
        block.attachments?.length ? `\n📎 ${block.attachments.map((a) => a.label).join(", ")}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
    },
    ...(block.action ? [{ kind: "buttons" as const, labels: [block.action.label] }] : []),
  ],
}
