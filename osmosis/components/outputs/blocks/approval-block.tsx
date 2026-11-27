"use client"

import { Lock } from "@/lib/reicon"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import type { BlockDefinition } from "@/components/outputs/block-definition"
import { CARD, CARD_SUB, CARD_TITLE } from "@/components/outputs/primitives"
import { useOutputAction, useOutputSurface } from "@/components/outputs/surface-context"
import type { ApprovalBlock } from "@/lib/outputs/types"
import { cn } from "@/lib/utils"

// Asks the merchant to approve an action. Reports `toggle-confirm` when the
// confirmation box changes and `approve` when the button is pressed.

function ApprovalBlockView({ block }: { block: ApprovalBlock }) {
  const { isStatic } = useOutputSurface()
  const emit = useOutputAction()
  const needsConfirm = Boolean(block.confirmLabel)
  return (
    <div className={cn(CARD, "flex flex-col gap-4")}>
      <div className="flex flex-col gap-1">
        <p className={CARD_TITLE}>{block.title}</p>
        {block.description ? <p className={CARD_SUB}>{block.description}</p> : null}
      </div>
      {needsConfirm ? (
        <label className="flex w-fit cursor-pointer items-center gap-3 text-sm text-foreground has-disabled:cursor-default">
          <Checkbox
            checked={block.confirmed}
            disabled={block.done || isStatic}
            onCheckedChange={() => emit("toggle-confirm", block.id)}
          />
          {block.confirmLabel}
        </label>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        {block.note ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" />
            {block.note}
          </p>
        ) : (
          <span />
        )}
        <Button
          type="button"
          disabled={block.done || (needsConfirm && !block.confirmed && !isStatic)}
          onClick={() => emit("approve", block.id)}
        >
          {block.done ? (block.doneLabel ?? "Approved") : block.actionLabel}
        </Button>
      </div>
    </div>
  )
}

export const approvalBlock: BlockDefinition<ApprovalBlock> = {
  Component: ApprovalBlockView,
  toWhatsApp: (block) => [
    {
      kind: "text",
      text: [`*${block.title}*`, block.description, block.note ? `🔒 ${block.note}` : null].filter(Boolean).join("\n"),
    },
    { kind: "buttons", labels: block.done ? [block.doneLabel ?? "Approved"] : [block.actionLabel, "Review in app"] },
  ],
}
