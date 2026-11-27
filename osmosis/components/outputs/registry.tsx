"use client"

import type * as React from "react"

import type { BlockDefinition } from "@/components/outputs/block-definition"
import { approvalBlock } from "@/components/outputs/blocks/approval-block"
import { chartBlock } from "@/components/outputs/blocks/chart-block"
import { linkCardBlock, mediaBlock, quoteBlock } from "@/components/outputs/blocks/content-blocks"
import { documentBlock } from "@/components/outputs/blocks/document-block"
import { listBlock } from "@/components/outputs/blocks/list-block"
import { metricBlock } from "@/components/outputs/blocks/metric-block"
import { statusBlock } from "@/components/outputs/blocks/status-block"
import { tableBlock } from "@/components/outputs/blocks/table-block"
import { textBlock } from "@/components/outputs/blocks/text-block"
import { timelineBlock } from "@/components/outputs/blocks/timeline-block"
import type { BlockOfType, CustomBlock, OutputBlockType, WhatsAppPart } from "@/lib/outputs/types"

// Every output type the renderer knows. To add one: add its type to
// `lib/outputs/types.ts`, write `blocks/<name>-block.tsx` exporting a
// `BlockDefinition`, and list it here. Agent-specific cards use
// `registerBlock` instead and are rendered through `{ type: "custom" }`.

type BuiltInType = Exclude<OutputBlockType, "custom" | "group">

export const BUILT_IN_BLOCKS: { [T in BuiltInType]: BlockDefinition<BlockOfType<T>> } = {
  text: textBlock,
  metric: metricBlock,
  table: tableBlock,
  chart: chartBlock,
  list: listBlock,
  approval: approvalBlock,
  timeline: timelineBlock,
  status: statusBlock,
  document: documentBlock,
  quote: quoteBlock,
  media: mediaBlock,
  "link-card": linkCardBlock,
}

export type CustomBlockDefinition<P extends object = Record<string, unknown>> = {
  Component: React.ComponentType<P>
  /** Defaults to the block's `fallback` text. */
  toWhatsApp?: (props: P, block: CustomBlock) => WhatsAppPart[]
  /** Interactive cards that only make sense in the app; email shows the fallback text. */
  appOnly?: boolean
}

const CUSTOM_BLOCKS = new Map<string, CustomBlockDefinition>()

/** Registers an agent's own block under a namespaced name, e.g. `chargeback.slip`. */
export function registerBlock<P extends object>(name: string, definition: CustomBlockDefinition<P>) {
  CUSTOM_BLOCKS.set(name, definition as unknown as CustomBlockDefinition)
}

export function getCustomBlock(name: string) {
  return CUSTOM_BLOCKS.get(name)
}
