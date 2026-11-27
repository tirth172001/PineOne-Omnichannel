import type * as React from "react"

import type { OutputBlock, WhatsAppPart } from "@/lib/outputs/types"

/**
 * One output type: how it draws in the app and in email (`Component`, which
 * reads the surface from context), and what WhatsApp message parts it
 * becomes. Blocks without `toWhatsApp` are sent as an image.
 */
export type BlockDefinition<B extends OutputBlock> = {
  Component: React.ComponentType<{ block: B }>
  toWhatsApp?: (block: B) => WhatsAppPart[]
}

/** Header line for WhatsApp text: the block title in bold, then its description. */
export function whatsAppHeading(block: { title?: string; description?: string }) {
  return [block.title ? `*${block.title}*` : null, block.description ?? null].filter(Boolean).join("\n")
}
