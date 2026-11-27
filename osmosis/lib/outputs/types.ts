// Shared output schema for Guide agents. Agents describe what they want to
// show as data (an `AgentOutput` made of blocks); `OutputRenderer` draws the
// same output on every surface: the Guide side panel, full screen, WhatsApp
// and email. New block types are added to the union below and registered in
// `components/outputs/registry.tsx`.

export type OutputSurface = "guide" | "fullscreen" | "whatsapp" | "email"

export type OutputTone = "success" | "warning" | "danger" | "neutral"

/** Icons blocks can reference by name, so outputs stay plain data. */
export type OutputIconName =
  | "file"
  | "receipt"
  | "card"
  | "store"
  | "bank"
  | "invoice"
  | "truck"
  | "mail"
  | "chat"
  | "headphones"
  | "paperclip"

/** A logo, app icon or initials shown beside a row or card. */
export type OutputMedia =
  | {
      kind: "image"
      src: string
      alt: string
      /** tile: app icon with its own background. icon: bare glyph on a white tile. wordmark: wide logo. */
      fit?: "tile" | "icon" | "wordmark"
    }
  | { kind: "initials"; text: string }

export type OutputAction = {
  id: string
  label: string
  variant?: "primary" | "secondary" | "ghost"
  href?: string
  disabled?: boolean
}

/** What a block reports back to the agent, e.g. a button press or an approval. */
export type OutputEvent = { id: string; blockId?: string; value?: unknown }
export type OutputEventHandler = (event: OutputEvent) => void

type BlockBase = {
  id?: string
  title?: string
  description?: string
}

export type TextBlock = BlockBase & {
  type: "text"
  /** Markdown. Bold (`**text**`) carries over to WhatsApp as `*text*`. */
  markdown: string
}

export type MetricItem = {
  label: string
  value: string
  delta?: { value: string; trend: "up" | "down"; good?: boolean }
  hint?: string
  /** sm: a short phrase rather than a number. */
  valueSize?: "lg" | "sm"
}

export type MetricBlock = BlockBase & {
  type: "metric"
  items: MetricItem[]
  /** hero: one large number next to a sentence (the sentence is the item label, with **bold**). */
  layout?: "tiles" | "hero"
}

export type TableCell =
  | string
  | number
  | { text: string; tone?: OutputTone; chip?: boolean; strong?: boolean }

export type TableColumn = {
  key: string
  label: string
  align?: "start" | "end"
  /** Numbers and amounts: tabular figures, no wrapping. */
  numeric?: boolean
  strong?: boolean
}

export type TableBlock = BlockBase & {
  type: "table"
  columns: TableColumn[]
  rows: (Record<string, TableCell> & { id?: string })[]
  /**
   * How a row reads when the container is too narrow for the table (the
   * Guide panel on mobile, WhatsApp). Keys refer to columns.
   */
  stack?: {
    title: string[]
    trailing?: { key: string; prefix?: string }
    meta?: string[]
    footer?: string
  }
  footnote?: string
}

export type ChartSeries = { key: string; label: string; color?: string }

export type ChartBlock = BlockBase & {
  type: "chart"
  /** split: one proportion bar with a legend, for a few parts of a whole. */
  kind: "bar" | "line" | "area" | "donut" | "split"
  /** Category key: the x axis, or the slice name for donut and split. */
  xKey: string
  series: ChartSeries[]
  data: Record<string, string | number>[]
  /** Formats axis ticks and tooltip values. */
  format?: "number" | "currency" | "percent"
  stacked?: boolean
  /** Headline shown above the chart, e.g. the total. */
  total?: { value: string; label?: string }
  /** Slice colours for donut and split, in data order. */
  colors?: string[]
}

export type ListItem = {
  id?: string
  title: string
  subtitle?: string
  media?: OutputMedia
  status?: { label: string; tone: OutputTone; icon?: "check" }
}

export type ListBlock = BlockBase & {
  type: "list"
  items: ListItem[]
  /**
   * Reveals rows one by one with a "Checking…" status, then reports
   * `{ id: "reveal-done" }`. The header counts rows whose tone is success.
   */
  reveal?: { countLabel: string; intervalMs?: number }
}

export type ApprovalBlock = BlockBase & {
  type: "approval"
  title: string
  confirmLabel?: string
  confirmed: boolean
  done: boolean
  actionLabel: string
  doneLabel?: string
  note?: string
}

export type TimelineStep = {
  label: string
  state: "done" | "active" | "upcoming"
  /** 0–1, for the active step. */
  progress?: number
}

export type TimelineBlock = BlockBase & {
  type: "timeline"
  steps: TimelineStep[]
  footnote?: string
}

export type StatusBlock = BlockBase & {
  type: "status"
  tone: OutputTone
  title: string
  detail?: string
  timeline?: Omit<TimelineBlock, "type">
}

export type DocumentBlock = BlockBase & {
  type: "document"
  title: string
  meta?: string
  preview: string
  status?: { label: string; tone: OutputTone; icon?: "check" }
  attachments?: { label: string; icon?: OutputIconName }[]
  action?: OutputAction
}

export type QuoteBlock = BlockBase & {
  type: "quote"
  label: string
  quote: string
  source?: string
}

export type MediaBlock = BlockBase & {
  type: "media"
  items: { src: string; alt: string; kind?: "image" | "video"; caption?: string }[]
}

export type LinkCardBlock = BlockBase & {
  type: "link-card"
  url: string
  title: string
  subtitle?: string
  media?: OutputMedia
  href?: string
}

export type GroupBlock = BlockBase & {
  type: "group"
  /** Columns once the container is wide enough; stacks below that. */
  columns?: 2 | 3
  blocks: OutputBlock[]
}

/**
 * An agent's own block, registered with `registerBlock(name, …)`. `fallback`
 * is what WhatsApp and email show when the block only exists in the app.
 */
export type CustomBlock = BlockBase & {
  type: "custom"
  name: string
  props?: Record<string, unknown>
  fallback?: string
}

export type OutputBlock =
  | TextBlock
  | MetricBlock
  | TableBlock
  | ChartBlock
  | ListBlock
  | ApprovalBlock
  | TimelineBlock
  | StatusBlock
  | DocumentBlock
  | QuoteBlock
  | MediaBlock
  | LinkCardBlock
  | GroupBlock
  | CustomBlock

export type OutputBlockType = OutputBlock["type"]
export type BlockOfType<T extends OutputBlockType> = Extract<OutputBlock, { type: T }>

export type AgentOutput = {
  id: string
  agentId?: string
  title?: string
  subtitle?: string
  badge?: string
  blocks: OutputBlock[]
  actions?: OutputAction[]
  /** Lets the viewer open the output full screen. On by default when there's a title. */
  expandable?: boolean
  /** The same content as rich text, for chats showing responses without UI. */
  markdown?: string
}

/** WhatsApp message parts a block turns into. */
export type WhatsAppPart =
  | { kind: "text"; text: string }
  /** Rendered as an image (charts, media, rich cards). */
  | { kind: "image"; block: OutputBlock; caption?: string }
  | { kind: "buttons"; labels: string[] }
  | { kind: "list"; button: string; rows: { title: string; description?: string }[] }
