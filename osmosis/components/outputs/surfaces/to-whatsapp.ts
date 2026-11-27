import type { BlockDefinition } from "@/components/outputs/block-definition"
import { BUILT_IN_BLOCKS, getCustomBlock } from "@/components/outputs/registry"
import type { AgentOutput, OutputBlock, WhatsAppPart } from "@/lib/outputs/types"

// Turns an output into WhatsApp message parts. Consecutive text parts are
// merged into one message; blocks without a text form go out as an image.

const MAX_BUTTONS = 3

function blockToWhatsApp(block: OutputBlock): WhatsAppPart[] {
  if (block.type === "group") return block.blocks.flatMap(blockToWhatsApp)
  if (block.type === "custom") {
    const definition = getCustomBlock(block.name)
    if (definition?.toWhatsApp) return definition.toWhatsApp(block.props ?? {}, block)
    return block.fallback ? [{ kind: "text", text: block.fallback }] : [{ kind: "image", block }]
  }
  const definition = BUILT_IN_BLOCKS[block.type] as BlockDefinition<OutputBlock>
  return definition.toWhatsApp?.(block) ?? [{ kind: "image", block }]
}

export function toWhatsAppParts(output: AgentOutput): WhatsAppPart[] {
  const parts: WhatsAppPart[] = []
  const heading = [output.title ? `*${output.title}*` : null, output.subtitle ?? null].filter(Boolean).join("\n")
  if (heading) parts.push({ kind: "text", text: heading })
  for (const block of output.blocks) parts.push(...blockToWhatsApp(block))
  if (output.actions?.length) {
    parts.push({ kind: "buttons", labels: output.actions.slice(0, MAX_BUTTONS).map((action) => action.label) })
  }

  // Merge runs of text, and attach buttons to the message before them.
  return parts.reduce<WhatsAppPart[]>((merged, part) => {
    const last = merged[merged.length - 1]
    if (part.kind === "text" && last?.kind === "text") {
      merged[merged.length - 1] = { kind: "text", text: `${last.text}\n\n${part.text}` }
    } else if (part.kind === "buttons" && last?.kind === "buttons") {
      merged[merged.length - 1] = { kind: "buttons", labels: [...last.labels, ...part.labels].slice(0, MAX_BUTTONS) }
    } else {
      merged.push(part)
    }
    return merged
  }, [])
}
