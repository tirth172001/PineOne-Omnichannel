"use client"

import * as React from "react"
import { toast } from "sonner"

import { StatusPill } from "@/components/agents/operations/ops-ui"
import { Button } from "@/components/ui/button"
import { OutputLogo } from "@/components/outputs/primitives"
import type { Run, RunChargeback } from "@/lib/agents/agent-operations"
import type { EvidenceSource } from "@/lib/agents/chargeback-agent"
import { evidenceMedia } from "@/lib/agents/chargeback-outputs"
import { ArrowLeft, ArrowUpRight, Info, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Run details side panel ("Final Design" Figma): what a run did, the
// chargebacks it handled and the evidence it found. Opening a chargeback
// replaces the panel's content with its details, with a back arrow.

const PANEL = "rounded-xl border border-border bg-card"

// Data source names in run records, mapped to the connector logos the
// agent page and chat use.
const SOURCE_CONNECTOR: Record<string, EvidenceSource> = {
  "Pine Labs Payments": "pinelabs",
  "Zoho Books": "zoho",
  "DHL Delivery": "dhl",
  Intercom: "intercom",
}

export function ConnectorLogo({ source, className }: { source: string; className?: string }) {
  const connector = SOURCE_CONNECTOR[source]
  if (!connector) return null
  return <OutputLogo media={evidenceMedia(connector)} className={cn("size-6", className)} />
}

function Field({
  label,
  children,
  wide,
}: {
  label: string
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className={cn("flex flex-col gap-1", wide && "col-span-2")}>
      <p className="text-sm leading-5 text-muted-foreground">{label}</p>
      <p className="text-sm leading-5 font-medium text-foreground">
        {children}
      </p>
    </div>
  )
}

function ActionNeeded({
  message,
  cta,
  compact,
}: {
  message: string
  cta: string
  compact?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg bg-amber-50 p-3 dark:bg-amber-500/10">
      <div className="flex min-w-0 items-start gap-2">
        <Info className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <div className="flex min-w-0 flex-col gap-0.5">
          {compact ? null : (
            <p className="text-sm leading-5 font-medium text-foreground">
              Action needed
            </p>
          )}
          <p
            className={cn(
              "text-sm leading-5",
              compact ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {message}
          </p>
        </div>
      </div>
      <Button
        size="sm"
        className="shrink-0"
        onClick={() =>
          toast("Upload or reconnect DHL to add the delivery proof")
        }
      >
        {cta}
      </Button>
    </div>
  )
}

const CHARGEBACK_TONE: Record<
  RunChargeback["status"],
  "success" | "warning" | "neutral"
> = {
  Won: "success",
  Submitted: "success",
  "Ready for approval": "neutral",
  "Needs attention": "warning",
}

function RunOverview({
  run,
  onOpenChargeback,
}: {
  run: Run
  onOpenChargeback: (chargeback: RunChargeback) => void
}) {
  return (
    <div className="flex flex-col gap-6">
      {run.actionNeeded ? <ActionNeeded {...run.actionNeeded} /> : null}

      <div className={cn(PANEL, "grid grid-cols-2 gap-x-4 gap-y-4 p-4")}>
        <Field label="Run ID">{run.id}</Field>
        <Field label="Started">{run.started}</Field>
        <Field label="Finished">{run.finished}</Field>
        <Field label="Time taken">{run.timeTaken}</Field>
        <Field label="AI usage">{run.tokens}</Field>
        <Field label="Cost">{run.cost}</Field>
        <div className="col-span-2 flex flex-col gap-2">
          <p className="text-sm leading-5 text-muted-foreground">
            Data sources used
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {run.sources.map((source) => (
              <li
                key={source}
                className="flex items-center gap-2 text-sm leading-5 font-medium text-foreground"
              >
                <ConnectorLogo source={source} />
                {source}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h3 className="text-base leading-6 font-medium text-foreground">
          What happened
        </h3>
        <ol className={cn(PANEL, "flex flex-col p-4")}>
          {run.steps.map((step, index) => (
            <li key={step.title} className="relative flex gap-3 pb-4 last:pb-0">
              {index < run.steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-6 bottom-0 left-[11px] w-px bg-border"
                />
              ) : null}
              <span className="relative grid size-6 shrink-0 place-items-center rounded-full border border-border bg-card text-xs text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm leading-5 font-medium text-foreground">
                  {step.title}
                </p>
                <p className="text-sm leading-5 text-muted-foreground">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-base leading-6 font-medium text-foreground">
          Chargebacks processed
        </h3>
        <ul className={cn(PANEL, "divide-y divide-border")}>
          {run.chargebacks.map((chargeback) => (
            <li key={chargeback.id}>
              <button
                type="button"
                onClick={() => onOpenChargeback(chargeback)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
              >
                <span className="text-sm leading-5 text-foreground tabular-nums">
                  {chargeback.id} · {chargeback.amount}
                </span>
                <span className="flex items-center gap-3">
                  <StatusPill tone={CHARGEBACK_TONE[chargeback.status]}>
                    {chargeback.status}
                  </StatusPill>
                  <ArrowUpRight className="size-4 text-foreground" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-base leading-6 font-medium text-foreground">
          Evidence found
        </h3>
        <ul className={cn(PANEL, "divide-y divide-border px-4")}>
          {run.evidence.map((item) => (
            <li
              key={item.type}
              className="flex items-center justify-between gap-3 py-3"
            >
              <span className="flex min-w-0 items-center gap-3">
                <ConnectorLogo source={item.source} />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm leading-5 text-foreground">
                    {item.type}
                  </span>
                  <span className="text-sm leading-5 text-muted-foreground">
                    {item.source}
                  </span>
                </span>
              </span>
              <StatusPill tone={item.found > 0 ? "success" : "warning"}>
                {item.found > 0 ? `${item.found} found` : "None found"}
              </StatusPill>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ChargebackOverview({ chargeback }: { chargeback: RunChargeback }) {
  return (
    <div className={cn(PANEL, "flex flex-col gap-4 p-4")}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Field label="Chargeback ID">{chargeback.id}</Field>
        <Field label="Amount">{chargeback.amount}</Field>
        <Field label="Outlet">{chargeback.outlet}</Field>
        <Field label="Dispute reason">{chargeback.reason}</Field>
        <Field label="What happened">{chargeback.whatHappened}</Field>
        <Field label="Status">{chargeback.status}</Field>
      </div>
      {chargeback.actionNeeded ? (
        <ActionNeeded {...chargeback.actionNeeded} compact />
      ) : null}
    </div>
  )
}

export function RunDetailsSheet({
  run,
  onClose,
}: {
  run: Run
  onClose: () => void
}) {
  const [chargeback, setChargeback] = React.useState<RunChargeback | null>(null)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (chargeback) setChargeback(null)
      else onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [chargeback, onClose])

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={chargeback ? "Chargeback details" : "Run details"}
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 animate-in bg-[rgba(12,12,9,0.5)] duration-200 fade-in-0"
        onClick={onClose}
      />
      <aside className="absolute inset-y-0 right-0 flex w-[420px] max-w-full animate-in flex-col bg-card duration-200 slide-in-from-right">
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border pr-3 pl-4">
          <div className="flex min-w-0 items-center gap-2">
            {chargeback ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Back to run details"
                onClick={() => setChargeback(null)}
              >
                <ArrowLeft className="size-4" />
              </Button>
            ) : null}
            <h2 className="truncate text-base leading-6 font-medium text-foreground">
              {chargeback ? "Chargeback details" : "Run details"}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {chargeback ? (
            <ChargebackOverview chargeback={chargeback} />
          ) : (
            <RunOverview run={run} onOpenChargeback={setChargeback} />
          )}
        </div>
      </aside>
    </div>
  )
}
