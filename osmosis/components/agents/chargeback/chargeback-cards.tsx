"use client"

import * as React from "react"
import Image from "next/image"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Bank,
  ChatsCircle,
  Check,
  CheckCircle,
  CreditCard,
  EnvelopeSimple,
  Headphones,
  Invoice,
  Lock,
  PaperPlane,
  Paperclip,
  Receipt,
  Storefront,
  TruckTick,
} from "@/lib/reicon"
import type { Icon } from "@/lib/reicon"
import { BRAND_LOGOS } from "@/lib/logos"
import {
  CARD,
  CARD_SUB,
  CARD_TITLE,
  PANEL,
  SECTION_LABEL,
  StatusChip,
  SUCCESS_TEXT,
} from "@/components/outputs/primitives"
import { registerBlock } from "@/components/outputs/registry"
import {
  CASE_APP_ORDER,
  CASE_CONNECTORS,
  CHARGEBACK_LOGOS,
  CONNECTORS,
  ONBOARDING_STEPS,
  type ConnectorId,
  type EvidenceSource,
} from "@/lib/agents/chargeback-agent"
import { ProgressStepper } from "@/components/ui/progress-stepper"
import { cn } from "@/lib/utils"

// Chargeback-specific cards, following the "Chargeback Chat v4" design. The
// generic ones (evidence, tables, insights, approval, status, letter preview)
// come from the shared output library; the cards here are registered as
// custom blocks at the bottom of this file.
//
// Surfaces use real borders rather than rings: the chat container renders
// each message with `content-visibility: auto`, which clips anything painted
// outside the message box (rings, outer shadows).

export type LetterStatus = "Draft" | "Signed" | "Submitted"
export type RebuttalLetter = {
  caseLine: string
  preview: string
  body: string
  attachments: string[]
  needsSignature: boolean
  email: { from: string; to: string[]; cc: string[] }
}

function SourceLogo({ source }: { source: EvidenceSource }) {
  if (source === "pinelabs") {
    return (
      <Image
        src={CHARGEBACK_LOGOS.pinelabsIcon}
        alt="Pine Labs"
        width={28}
        height={28}
        unoptimized
        className="size-7 rounded-md object-cover"
      />
    )
  }
  if (source === "none") {
    return (
      <span className="grid size-7 place-items-center rounded-lg bg-muted text-sm font-medium text-muted-foreground">
        @
      </span>
    )
  }
  const connector = CONNECTORS[source]
  if (connector.logo && connector.logoKind === "tile") {
    // App icons that carry their own background.
    return (
      <Image
        src={connector.logo}
        alt={connector.name}
        width={28}
        height={28}
        unoptimized
        className="size-7 rounded-md object-cover"
      />
    )
  }
  if (connector.logo && connector.logoKind === "icon") {
    // Bare glyphs get a white tile so they line up with the tiled icons.
    return (
      <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border bg-white p-1">
        <Image
          src={connector.logo}
          alt={connector.name}
          width={20}
          height={20}
          unoptimized
          className="size-full object-contain"
        />
      </span>
    )
  }
  if (connector.logo) {
    return (
      <Image
        src={connector.logo}
        alt={connector.name}
        width={120}
        height={40}
        unoptimized
        className="h-5 w-auto max-w-full object-contain"
      />
    )
  }
  return (
    <span className="grid size-7 place-items-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
      {connector.name.slice(0, 1)}
    </span>
  )
}

function SlipLine({ left, right }: { left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  )
}

function SlipMarker({ n }: { n: number }) {
  return (
    <span className="inline-grid size-5 shrink-0 place-items-center rounded-full bg-blue-600 font-sans text-[11px] font-semibold text-white">
      {n}
    </span>
  )
}

// Torn-paper edge: a row of 12px-wide teeth along the top and bottom, cut
// with a CSS mask so the slip itself needs no border.
const SLIP_TOOTH = "12px 6px"
const SLIP_TORN_EDGES: React.CSSProperties = {
  maskImage:
    "conic-gradient(from 135deg at 50% 0, #000 90deg, #0000 0), conic-gradient(from -45deg at 50% 100%, #000 90deg, #0000 0), linear-gradient(#000 0 0)",
  maskSize: `${SLIP_TOOTH}, ${SLIP_TOOTH}, 100% calc(100% - 12px)`,
  maskPosition: "top center, bottom center, center",
  maskRepeat: "repeat-x, repeat-x, no-repeat",
  WebkitMaskImage:
    "conic-gradient(from 135deg at 50% 0, #000 90deg, #0000 0), conic-gradient(from -45deg at 50% 100%, #000 90deg, #0000 0), linear-gradient(#000 0 0)",
  WebkitMaskSize: `${SLIP_TOOTH}, ${SLIP_TOOTH}, 100% calc(100% - 12px)`,
  WebkitMaskPosition: "top center, bottom center, center",
  WebkitMaskRepeat: "repeat-x, repeat-x, no-repeat",
}

export function ChargeslipCard({ merchantName }: { merchantName: string }) {
  return (
    // Muted panel so the white slip reads as paper without a shadow. On wide
    // screens the legend sits on the left and the slip on the right.
    <div className="flex flex-col gap-5 rounded-xl bg-muted p-5 @min-[42rem]:flex-row-reverse @min-[42rem]:items-start @min-[42rem]:justify-between @min-[42rem]:gap-8 @min-[42rem]:p-6">
      {/* The printed slip stays black on white in both themes, like paper.
          `zoom` prints the whole slip at 80% while keeping it in the flow. */}
      <div style={{ zoom: 0.8 }} className="w-full max-w-[380px] shrink-0">
      <div
        style={SLIP_TORN_EDGES}
        className="bg-white px-5 pt-7 pb-6 font-mono text-[12px] leading-[1.45] text-black"
      >
        <div className="flex justify-center pb-3">
          <Image
            src={CHARGEBACK_LOGOS.hdfc}
            alt="HDFC Bank"
            width={480}
            height={136}
            unoptimized
            className="h-auto w-[180px]"
          />
        </div>
        <p className="mb-4 text-center font-semibold">HDFC BANK</p>
        <p className="text-center">{merchantName.toUpperCase()}</p>
        <p className="mb-1.5 text-center">KORAMANGALA, BENGALURU</p>
        <SlipLine left="DATE :2026-10-02" right="TIME :18:42:10" />
        <SlipLine right="TID :51738204" />
        <SlipLine left="BATCH NUM :000214" right="INV. NUM :000387" />
        <p className="text-center font-semibold">SALE</p>
        <SlipLine
          left="************3307"
          right={
            <span className="flex items-center gap-1.5">
              CHIP <SlipMarker n={1} />
            </span>
          }
        />
        <SlipLine left="EXP DATE :XX/XX" right="CARD TYPE :MASTERCARD" />
        <SlipLine right="APP:MASTERCARD CREDIT" />
        <SlipLine left="APPR CODE :731904" right="RRN :627514093382" />
        <div className="mt-0.5 mb-5 flex justify-between text-lg font-medium">
          <span>BASE AMT. :INR</span>
          <span>4,299.00</span>
        </div>
        <p className="flex items-center justify-center gap-1.5">
          PIN VERIFIED OK <SlipMarker n={2} />
        </p>
        <p className="text-center">SIGNATURE NOT REQUIRED</p>
        <p className="text-center">I AGREE TO PAY AS PER CARD ISSUER AGREEMENT</p>
        <p className="text-center">**** CUSTOMER COPY ****</p>
        <p className="text-center">Plutus v1.49.3 MT HDFC</p>
        <div className="flex justify-center pt-2">
          <Image
            src={CHARGEBACK_LOGOS.pinelabsPrint}
            alt="Pine Labs"
            width={160}
            height={58}
            unoptimized
            className="h-8 w-auto"
          />
        </div>
      </div>
      </div>
      <div className="flex flex-col gap-3 text-sm text-foreground">
        <p className={SECTION_LABEL}>What the slip proves</p>
        <div className="flex items-start gap-2.5">
          <SlipMarker n={1} />
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">CHIP</p>
            <p className="text-muted-foreground">Card was inserted</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <SlipMarker n={2} />
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">PIN VERIFIED OK</p>
            <p className="text-muted-foreground">Cardholder entered the correct PIN</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// The connectors an online-order case draws on, with live connection status.
export function CaseConnectorsCard({ connected }: { connected: Set<ConnectorId> }) {
  return (
    <div className="flex flex-col gap-2">
      <p className={SECTION_LABEL}>Connectors for this case</p>
      <div className={cn(PANEL, "flex flex-col divide-y divide-border")}>
        {CASE_CONNECTORS.map((connector) => {
          const isConnected = connector.id === "pinelabs" || connected.has(connector.id)
          return (
            <div key={connector.id} className="flex items-center gap-3 px-3 py-2.5 @min-[24rem]:px-4">
              <SourceLogo source={connector.id} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm font-medium text-foreground">{connector.name}</p>
                <p className="truncate text-xs text-muted-foreground">{connector.provides}</p>
              </div>
              {isConnected ? (
                <StatusChip tone="success">
                  <Check className="size-3.5" weight="bold" />
                  Connected
                </StatusChip>
              ) : (
                <StatusChip tone="neutral">Not connected</StatusChip>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function LetterStatusBadge({ status }: { status: LetterStatus }) {
  return (
    <StatusChip
      tone={status === "Submitted" ? "success" : "neutral"}
      className={status === "Signed" ? "text-foreground" : undefined}
    >
      {status === "Signed" ? <Check className="size-3.5" weight="bold" /> : null}
      {status}
    </StatusChip>
  )
}

// Icon and one-line detail for each evidence document, so the attachment
// grid reads at a glance. Order details uses the product's own icon.
const ATTACHMENT_META: Record<string, { icon: Icon; detail: string }> = {
  Chargeslip: { icon: Receipt, detail: "Chip read · PIN verified" },
  "Transaction record": { icon: CreditCard, detail: "Approval code 731904" },
  "Terminal and store details": { icon: Storefront, detail: "TID 51738204 · Koramangala" },
  "Settlement record": { icon: Bank, detail: "Settled to HDFC Bank" },
  "Payment record": { icon: CreditCard, detail: `${CASE_APP_ORDER.card} · Authorised` },
  "Order details": { icon: Headphones, detail: `${CASE_APP_ORDER.order} · ${CASE_APP_ORDER.product}` },
  "Tax invoice": { icon: Invoice, detail: "Zoho Books invoice" },
  "Proof of delivery": { icon: TruckTick, detail: "DHL · OTP verified" },
  "Customer email": { icon: EnvelopeSimple, detail: "Exchange request · 30 Sep" },
  "Customer chat": { icon: ChatsCircle, detail: "Intercom · Warranty question · 4 Oct" },
}

function getAttachmentMeta(label: string) {
  return ATTACHMENT_META[label] ?? { icon: Paperclip, detail: "PDF" }
}

function AttachmentTile({ label }: { label: string }) {
  const { icon: AttachmentIcon, detail } = getAttachmentMeta(label)
  return (
    <div className={cn(PANEL, "flex min-w-0 flex-col gap-3 p-3")}>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
        <AttachmentIcon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="truncate text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

function RecipientChip({ address }: { address: string }) {
  return (
    <span className="inline-flex h-6 max-w-full items-center rounded-full bg-muted px-2.5 text-xs font-medium text-foreground">
      <span className="truncate">{address}</span>
    </span>
  )
}

export function GmailMark({ className }: { className?: string }) {
  return (
    <Image
      src={BRAND_LOGOS.gmail.src}
      alt="Gmail"
      width={20}
      height={20}
      unoptimized
      className={cn("size-5 shrink-0 object-contain", className)}
    />
  )
}

export function LetterPanel({
  letter,
  merchantName,
  status,
  signature,
}: {
  letter: RebuttalLetter
  merchantName: string
  status: LetterStatus
  signature: string | null
}) {
  const fields: { label: string; value: React.ReactNode }[] = [
    { label: "From", value: <span className="text-foreground">{letter.email.from}</span> },
    {
      label: "To",
      value: (
        <span className="flex flex-wrap gap-1">
          {letter.email.to.map((address) => (
            <RecipientChip key={address} address={address} />
          ))}
        </span>
      ),
    },
    {
      label: "Cc",
      value: (
        <span className="flex flex-wrap gap-1">
          {letter.email.cc.map((address) => (
            <RecipientChip key={address} address={address} />
          ))}
        </span>
      ),
    },
    {
      label: "Subject",
      value: (
        <span className="text-foreground">
          Rebuttal: chargeback {letter.caseLine.split(" · ").slice(0, 2).join(" · ")}
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground">{letter.caseLine}</p>
        <LetterStatusBadge status={status} />
      </div>
      <div className={cn(PANEL, "flex flex-col gap-4 p-4")}>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b border-border pb-4">
          {fields.map((field) => (
            <React.Fragment key={field.label}>
              <dt className="text-muted-foreground">{field.label}</dt>
              <dd className="min-w-0">{field.value}</dd>
            </React.Fragment>
          ))}
        </dl>
        <p className="leading-6 text-foreground">{letter.body}</p>
        {letter.needsSignature ? (
          <div className="flex flex-col gap-1 border-t border-border pt-4">
            <p className={SECTION_LABEL}>Signature</p>
            <div className="flex h-16 items-center">
              {signature ? (
                // Signature is a local data URL drawn or uploaded by the merchant.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={signature} alt="Signature" className="h-14 w-auto object-contain" />
              ) : (
                <span className="text-muted-foreground">Not signed yet</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Authorised signatory, {merchantName}</p>
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <p className={SECTION_LABEL}>Attachments ({letter.attachments.length})</p>
        <div className="grid grid-cols-2 gap-2">
          {letter.attachments.map((attachment) => (
            <AttachmentTile key={attachment} label={attachment} />
          ))}
        </div>
      </div>
    </div>
  )
}

// Pinned footer of the letter panel: the same confirm-then-send guard as the
// approval card in the chat, so the letter can be sent from either place.
export function LetterSendFooter({
  status,
  needsSignature,
  signed,
  confirmed,
  onToggle,
  onSend,
}: {
  status: LetterStatus
  needsSignature: boolean
  signed: boolean
  confirmed: boolean
  onToggle: () => void
  onSend: () => void
}) {
  const sent = status === "Submitted"
  const awaitingSignature = needsSignature && !signed

  return (
    <div className="flex flex-col gap-3">
      {sent ? null : (
        <ConfirmRow checked={confirmed} disabled={awaitingSignature} onToggle={onToggle} />
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {sent ? (
            <>
              <CheckCircle className={cn("size-3.5 shrink-0", SUCCESS_TEXT)} weight="fill" />
              Sent to the Pine Labs disputes desk
            </>
          ) : awaitingSignature ? (
            "Sign the letter in the chat to send it."
          ) : (
            <>
              <Lock className="size-3.5 shrink-0" />
              Nothing is sent until you approve.
            </>
          )}
        </p>
        <Button
          type="button"
          className="shrink-0"
          disabled={sent || awaitingSignature || !confirmed}
          onClick={onSend}
        >
          {sent ? <Check data-icon="inline-start" weight="bold" /> : <PaperPlane data-icon="inline-start" />}
          {sent ? "Sent" : "Send email"}
        </Button>
      </div>
    </div>
  )
}

function ConfirmRow({
  checked,
  disabled,
  onToggle,
}: {
  checked: boolean
  disabled: boolean
  onToggle: () => void
}) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-3 text-sm text-foreground has-disabled:cursor-default">
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={onToggle} />
      I confirm the information is correct.
    </label>
  )
}

function ApprovalFooter({
  label,
  disabled,
  onApprove,
}: {
  label: string
  disabled: boolean
  onApprove: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3.5 shrink-0" />
        Nothing is sent to the bank until you approve.
      </p>
      <Button type="button" disabled={disabled} onClick={onApprove}>
        {label}
      </Button>
    </div>
  )
}

function ConnectorTile({
  id,
  connected,
  connecting,
  disabled,
  onConnect,
}: {
  id: ConnectorId
  connected: boolean
  connecting: boolean
  disabled: boolean
  onConnect: (id: ConnectorId) => void
}) {
  const connector = CONNECTORS[id]
  return (
    <div
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-lg border px-3 py-2.5",
        // Selected state in the primary teal, like other selected options.
        connected ? "border-primary/30 bg-primary/5 dark:border-primary/40 dark:bg-primary/10" : "border-border bg-card"
      )}
    >
      <div className="flex h-7 min-w-7 max-w-14 shrink-0 items-center">
        <SourceLogo source={id} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{connector.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {connected ? "Connected · read only" : connector.sub}
        </p>
      </div>
      {connected ? (
        <CheckCircle className="size-5 shrink-0 text-primary" weight="fill" />
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          disabled={disabled || connecting}
          onClick={() => onConnect(id)}
        >
          {connecting ? "Connecting…" : "Connect"}
        </Button>
      )}
    </div>
  )
}

export function OnboardingCard({
  step,
  done,
  connected,
  connecting,
  skipped,
  onConnect,
  onSkip,
  onContinue,
}: {
  step: number
  done: boolean
  connected: Set<ConnectorId>
  connecting: ConnectorId | null
  skipped: string[]
  onConnect: (id: ConnectorId) => void
  onSkip: () => void
  onContinue: () => void
}) {
  const current = ONBOARDING_STEPS[Math.min(step, ONBOARDING_STEPS.length) - 1]
  const connectedInStep = current.ids.filter((id) => connected.has(id)).length
  const connectedNames = [
    "Pine Labs",
    ...(Object.keys(CONNECTORS) as ConnectorId[])
      .filter((id) => connected.has(id))
      .map((id) => CONNECTORS[id].name),
  ]

  return (
    <div className={cn(CARD, "flex flex-col gap-4")}>
      <div className="flex items-center justify-between gap-3">
        <p className={CARD_TITLE}>Connect your tools</p>
        <p className={SECTION_LABEL}>
          {done ? "Setup complete" : `Step ${step} of ${ONBOARDING_STEPS.length}`}
        </p>
      </div>
      <ProgressStepper
        size="sm"
        steps={ONBOARDING_STEPS.map((item) => ({ label: item.name }))}
        current={Math.min(step, ONBOARDING_STEPS.length) - 1}
        complete={done}
      />

      {done ? (
        <dl className={cn(PANEL, "flex flex-col gap-2 p-4 text-sm")}>
          <div>
            <dt className="inline text-muted-foreground">Connected: </dt>
            <dd className="inline text-foreground">{connectedNames.join(", ")}</dd>
          </div>
          <div>
            <dt className="inline text-muted-foreground">Skipped: </dt>
            <dd className="inline text-foreground">
              {skipped.length ? `${skipped.join(", ")}. I’ll ask when I need it.` : "None"}
            </dd>
          </div>
        </dl>
      ) : (
        <>
          <p className={CARD_SUB}>{current.sub}</p>
          <div className="grid gap-2 @min-[28rem]:grid-cols-2">
            {current.ids.map((id) => (
              <ConnectorTile
                key={id}
                id={id}
                connected={connected.has(id)}
                connecting={connecting === id}
                disabled={connecting !== null}
                onConnect={onConnect}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className={CARD_SUB}>
              {connectedInStep ? `${connectedInStep} connected` : "Nothing connected yet"}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onSkip} disabled={connecting !== null}>
                Skip
              </Button>
              <Button
                type="button"
                onClick={onContinue}
                disabled={connecting !== null || connectedInStep === 0}
              >
                Continue
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function ConnectInboxCard({
  connected,
  connecting,
  locked,
  onConnect,
  onSkip,
  onUpload,
}: {
  connected: Set<ConnectorId>
  connecting: ConnectorId | null
  locked: boolean
  onConnect: (id: ConnectorId) => void
  onSkip: () => void
  onUpload: () => void
}) {
  const ids: ConnectorId[] = ["gmail", "outlook", "intercom", "freshdesk"]
  return (
    <div className={cn(CARD, "flex flex-col gap-3")}>
      <div className="grid gap-2 @min-[28rem]:grid-cols-2">
        {ids.map((id) => (
          <ConnectorTile
            key={id}
            id={id}
            connected={connected.has(id)}
            connecting={connecting === id}
            disabled={locked || connecting !== null}
            onConnect={onConnect}
          />
        ))}
      </div>
      {!locked ? (
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="ghost" onClick={onUpload}>
            Upload instead
          </Button>
          <Button type="button" variant="outline" onClick={onSkip}>
            Skip
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export function SignatureCard({
  merchantName,
  caseLine,
  signature,
  confirmed,
  done,
  onSignature,
  onToggle,
  onApprove,
}: {
  merchantName: string
  caseLine: string
  signature: string | null
  confirmed: boolean
  done: boolean
  onSignature: (value: string | null) => void
  onToggle: () => void
  onApprove: () => void
}) {
  const [tab, setTab] = React.useState<"draw" | "upload">("draw")
  const [uploadName, setUploadName] = React.useState<string | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const drawingRef = React.useRef(false)
  const lastPointRef = React.useRef<{ x: number; y: number } | null>(null)

  const pointFor = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    }
  }

  const handleDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (done) return
    const ctx = event.currentTarget.getContext("2d")
    if (!ctx) return
    ctx.lineWidth = 5
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    // Ink colour stays dark: the signature is embedded in a white letter.
    ctx.strokeStyle = "#16260A"
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true
    lastPointRef.current = pointFor(event)
  }

  const handleMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return
    const ctx = event.currentTarget.getContext("2d")
    if (!ctx) return
    const point = pointFor(event)
    ctx.beginPath()
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    lastPointRef.current = point
  }

  const handleUp = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    const canvas = canvasRef.current
    if (canvas) onSignature(canvas.toDataURL("image/png"))
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height)
    setUploadName(null)
    onSignature(null)
  }

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadName(file.name)
        onSignature(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className={cn(CARD, "flex flex-col gap-4")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className={CARD_TITLE}>Sign the letter</p>
          <p className={CARD_SUB}>{caseLine}</p>
        </div>
        <div className="inline-flex rounded-lg bg-muted p-0.5" role="tablist" aria-label="Signature method">
          {(["draw", "upload"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              disabled={done}
              onClick={() => setTab(value)}
              className={cn(
                "h-7 rounded-md px-3 text-sm font-medium capitalize transition-colors",
                tab === value
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {tab === "draw" ? (
        <div className="relative h-36 overflow-hidden rounded-lg border border-border bg-white">
          <canvas
            ref={canvasRef}
            width={1200}
            height={288}
            aria-label="Signature pad"
            className={cn("absolute inset-0 size-full touch-none", done ? "cursor-default" : "cursor-crosshair")}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onPointerLeave={handleUp}
          />
          {!signature ? (
            <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">
              Sign here
            </span>
          ) : null}
          <div className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-dashed border-border" />
        </div>
      ) : (
        <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-card text-sm">
          <span className="font-medium text-foreground">
            {uploadName ? `Uploaded: ${uploadName}` : "Upload a signature image"}
          </span>
          <span className="text-xs text-muted-foreground">PNG or JPG</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            disabled={done}
            onChange={handleFile}
          />
        </label>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Authorised signatory, {merchantName}</p>
        <Button type="button" variant="ghost" size="sm" disabled={done || !signature} onClick={handleClear}>
          Clear
        </Button>
      </div>

      <ConfirmRow checked={confirmed} disabled={done} onToggle={onToggle} />
      <ApprovalFooter
        label={done ? "Approved" : "Approve and submit"}
        disabled={!signature || !confirmed || done}
        onApprove={onApprove}
      />
    </div>
  )
}

export function InboxConsentDialog({
  open,
  onCancel,
  onAllow,
}: {
  open: boolean
  onCancel: () => void
  onAllow: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => (!next ? onCancel() : undefined)}>
      <AlertDialogContent className="data-[size=default]:sm:max-w-md">
        <AlertDialogHeader className="text-left">
          <p className="text-xs text-muted-foreground">
            Google consent (illustrative, the actual screen is Google’s)
          </p>
          <AlertDialogTitle>Pine One wants read-only access to your Gmail</AlertDialogTitle>
          <AlertDialogDescription>
            Review what Pine One will be able to do. You can revoke this any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="flex flex-col gap-2 text-sm text-foreground">
          {[
            `Read emails about order ${CASE_APP_ORDER.order} only`,
            "Read only: it can’t send, edit or delete emails",
            "Remove access anytime from Agent Settings → Connected accounts",
          ].map((line) => (
            <li key={line} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" />
              {line}
            </li>
          ))}
        </ul>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <Button type="button" onClick={onAllow}>
            Allow
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Custom output blocks. The chat renders these through the output library as
// `{ type: "custom", name: "chargeback.<card>", props }`; interactive ones are
// app-only, so email and WhatsApp show the block's fallback text.
registerBlock<React.ComponentProps<typeof ChargeslipCard>>("chargeback.slip", { Component: ChargeslipCard })
registerBlock<React.ComponentProps<typeof CaseConnectorsCard>>("chargeback.case-connectors", {
  Component: CaseConnectorsCard,
})
registerBlock<React.ComponentProps<typeof OnboardingCard>>("chargeback.onboarding", {
  Component: OnboardingCard,
  appOnly: true,
})
registerBlock<React.ComponentProps<typeof ConnectInboxCard>>("chargeback.connect-inbox", {
  Component: ConnectInboxCard,
  appOnly: true,
})
registerBlock<React.ComponentProps<typeof SignatureCard>>("chargeback.signature", {
  Component: SignatureCard,
  appOnly: true,
})
