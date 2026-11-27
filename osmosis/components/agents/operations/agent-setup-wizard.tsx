"use client"

import * as React from "react"
import Link from "next/link"

import { AgentThumbnail } from "@/components/agents/agent-marketplace-card"
import { installAgent, useInstalledAgent } from "@/components/agents/operations/agent-state-store"
import { PluralCheckout } from "@/components/agents/operations/plural-checkout"
import { AppPage } from "@/components/home/app-page"
import { PageHeader } from "@/components/home/page-header"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ProgressStepper } from "@/components/ui/progress-stepper"
import {
  actionSummary,
  CHARGEBACK_SETUP,
  outletSummary,
  triggerSummary,
  type ChargebackSettings,
} from "@/lib/agents/agent-setup"
import type { MarketplaceAgent } from "@/lib/agents/catalog"
import { ArrowLeft, Check, CheckCircle, Lock, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Set up an agent from the marketplace: plan → permissions → payment (paid
// plans only, through Plural) → activate, then straight into the agent's
// chat. Connecting tools happens in the chat, not here; settings start from
// sensible defaults and change later in Manage agent.

type StepId = "plan" | "permissions" | "payment" | "activate"

const STEP_INFO: Record<StepId, { label: string }> = {
  plan: { label: "Plan" },
  permissions: { label: "Permissions" },
  payment: { label: "Payment" },
  activate: { label: "Activate" },
}

const GROUP = "flex flex-col rounded-md border border-muted bg-card"
const STEP_TITLE = "text-lg leading-7 font-medium text-foreground"
const STEP_HINT = "text-sm leading-5 text-muted-foreground"

function rupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
}

function StepIntro({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className={STEP_TITLE}>{title}</h2>
      <p className={STEP_HINT}>{hint}</p>
    </div>
  )
}

function PlanStep({ planId, onChange }: { planId: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <StepIntro title="Choose a plan" hint="You can switch plans or cancel any time from Manage agent." />
      <div role="radiogroup" aria-label="Plan" className="grid grid-cols-1 gap-4 @min-[44rem]:grid-cols-2">
        {CHARGEBACK_SETUP.plans.map((plan) => {
          const selected = plan.id === planId
          return (
            <button
              key={plan.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(plan.id)}
              className={cn(
                "flex flex-col gap-3 rounded-md border border-border bg-card p-4 text-left transition-colors hover:bg-muted/30",
                selected && "border-primary ring-1 ring-primary"
              )}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="flex flex-col gap-0.5">
                  <span className="text-base leading-6 font-medium text-foreground">{plan.name}</span>
                  <span className="text-lg leading-7 font-semibold text-foreground">{plan.price}</span>
                </span>
                <span
                  className={cn(
                    "mt-1 grid size-4 shrink-0 place-items-center rounded-full border border-input",
                    selected && "border-primary bg-primary"
                  )}
                >
                  {selected ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}
                </span>
              </span>
              <span className={STEP_HINT}>{plan.note}</span>
              <span className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm leading-5 text-foreground">
                {[
                  `Up to ${plan.runs} chargebacks a month`,
                  "Evidence from every connected source",
                  plan.monthly ? "Priority help from Pine Labs" : "No monthly fee",
                ].map((line) => (
                  <span key={line} className="flex items-center gap-2">
                    <Check className="size-4 text-muted-foreground" />
                    {line}
                  </span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function PermissionsStep({ agree, onAgree }: { agree: boolean; onAgree: (value: boolean) => void }) {
  const never = [
    "Move money, issue refunds or change prices",
    "Change your bank account or payout details",
    "Share your data outside Pine Labs and the sources you connected",
  ]
  return (
    <div className="flex flex-col gap-5">
      <StepIntro title="Review permissions" hint="What the agent will be able to do for GD Electronics." />
      <div className={GROUP}>
        <div className="flex flex-col gap-2 border-b border-border p-4">
          <p className="text-sm leading-5 font-medium text-foreground">The agent can</p>
          {CHARGEBACK_SETUP.permissions.map((permission) => (
            <p key={permission} className="flex items-start gap-2 text-sm leading-5 text-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              {permission}
            </p>
          ))}
        </div>
        <div className="flex flex-col gap-2 p-4">
          <p className="text-sm leading-5 font-medium text-foreground">It will never</p>
          {never.map((line) => (
            <p key={line} className="flex items-start gap-2 text-sm leading-5 text-foreground">
              <X className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              {line}
            </p>
          ))}
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm leading-5 text-foreground">
        <Checkbox checked={agree} onCheckedChange={onAgree} className="mt-0.5" />
        I allow the Chargeback Agent to act for GD Electronics as described, within the approval policy I set next.
      </label>
    </div>
  )
}

function PaymentStep({
  planId,
  transactionId,
  onPaid,
}: {
  planId: string
  transactionId: string | null
  onPaid: (transactionId: string) => void
}) {
  const [checkout, setCheckout] = React.useState(false)
  const plan = CHARGEBACK_SETUP.plans.find((item) => item.id === planId) ?? CHARGEBACK_SETUP.plans[0]
  const gst = Math.round(plan.monthly * 0.18 * 100) / 100
  return (
    <div className="flex flex-col gap-5">
      <StepIntro title="Payment" hint="The first month is charged now; it renews on the same date each month." />
      <dl className={cn(GROUP, "gap-2 p-4 text-sm leading-5")}>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{plan.name} plan · monthly</dt>
          <dd className="text-foreground tabular-nums">{rupees(plan.monthly)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">GST (18%)</dt>
          <dd className="text-foreground tabular-nums">{rupees(gst)}</dd>
        </div>
        <div className="flex justify-between gap-2 border-t border-border pt-2">
          <dt className="font-medium text-foreground">Due today</dt>
          <dd className="font-semibold text-foreground tabular-nums">{rupees(plan.monthly + gst)}</dd>
        </div>
      </dl>
      {transactionId ? (
        <p className="flex items-center gap-2 text-sm leading-5 text-foreground">
          <CheckCircle className="size-4 text-emerald-600" />
          Paid · Transaction ID <span className="tabular-nums">{transactionId}</span>
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setCheckout(true)}>Pay {rupees(plan.monthly + gst)}</Button>
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-4" />
            UPI, cards, netbanking and wallets through Plural
          </span>
        </div>
      )}
      {checkout ? (
        <PluralCheckout
          planName={plan.name}
          amount={plan.monthly}
          onClose={() => setCheckout(false)}
          onPaid={(id) => {
            setCheckout(false)
            onPaid(id)
          }}
        />
      ) : null}
    </div>
  )
}

function ActivateStep({
  planId,
  connected,
  transactionId,
  settings,
}: {
  planId: string
  connected: string[]
  transactionId: string | null
  settings: ChargebackSettings
}) {
  const plan = CHARGEBACK_SETUP.plans.find((item) => item.id === planId) ?? CHARGEBACK_SETUP.plans[0]
  const rest = CHARGEBACK_SETUP.connectors.filter((item) => !connected.includes(item.id)).map((item) => item.name)
  const rows = [
    ["Plan", `${plan.name} · ${plan.price}${transactionId ? ` · paid (${transactionId})` : ""}`],
    ["Connections", `Pine Labs is connected. You’ll connect ${rest.join(", ")} in the chat.`],
    ["Runs", triggerSummary(settings)],
    ["On its own", actionSummary(settings)],
    ["Outlets", outletSummary(settings)],
    ["Monthly limit", `${settings.cap} chargebacks`],
  ]
  return (
    <div className="flex flex-col gap-5">
      <StepIntro title="Review and turn on" hint="The agent starts with these defaults; change them any time from Manage agent." />
      <dl className={cn(GROUP, "divide-y divide-border")}>
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 p-4 text-sm leading-5 sm:flex-row sm:gap-4">
            <dt className="text-muted-foreground sm:w-40 sm:shrink-0">{label}</dt>
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function LiveScreen({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <span className="relative">
        <AgentThumbnail agentId={agent.id} className="size-20 rounded-2xl" iconClassName="size-9" />
        <span className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border-2 border-card bg-emerald-600 text-white">
          <Check className="size-4" />
        </span>
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl leading-8 font-semibold tracking-[-0.2px] text-foreground">{agent.name} is live</h2>
        <p className="max-w-md text-sm leading-5 text-muted-foreground">
          Next, it’ll help you connect your courier, accounting and support tools in the chat, then get to work on your open chargebacks.
        </p>
      </div>
      <Button nativeButton={false} render={<Link href={`/pine-ai/agents/${agent.id}/chat`} />}>
        Continue in chat
      </Button>
    </div>
  )
}

function SetupHeader({
  agent,
  footer,
}: {
  agent: MarketplaceAgent
  footer?: React.ReactNode
}) {
  return (
    <PageHeader
      eyebrow={
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Back to ${agent.name}`}
            className="-ml-1.5 hidden rounded-full text-foreground lg:inline-flex"
            nativeButton={false}
            render={<Link href={`/pine-ai/agents/${agent.id}`} />}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <Link href="/pine-ai" className="hover:text-foreground">
            Agents
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/pine-ai/agents/${agent.id}`} className="hover:text-foreground">
            {agent.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Set up</span>
        </nav>
      }
      icon={<AgentThumbnail agentId={agent.id} className="size-8 rounded-lg" iconClassName="size-4" />}
      title={`Set up ${agent.name}`}
      footer={footer}
      guideLabel={`Setting up ${agent.name}`}
    />
  )
}

export function AgentSetupWizard({ agent }: { agent: MarketplaceAgent }) {
  const installed = useInstalledAgent(agent.id)
  const [done, setDone] = React.useState(false)
  const [current, setCurrent] = React.useState(0)
  const [planId, setPlanId] = React.useState(CHARGEBACK_SETUP.plans[0].id)
  // Only the shared Pine Labs connection to start; the rest connect in chat.
  const connected = CHARGEBACK_SETUP.connectors.filter((item) => item.shared).map((item) => item.id)
  const [agree, setAgree] = React.useState(false)
  const [transactionId, setTransactionId] = React.useState<string | null>(null)
  const settings: ChargebackSettings = CHARGEBACK_SETUP.defaults

  const plan = CHARGEBACK_SETUP.plans.find((item) => item.id === planId) ?? CHARGEBACK_SETUP.plans[0]
  // Pay as you go has nothing to pay today, so it skips the payment step.
  const steps: StepId[] = ["plan", "permissions", ...(plan.monthly ? (["payment"] as const) : []), "activate"]
  const step = steps[Math.min(current, steps.length - 1)]

  const blocker =
    step === "permissions" && !agree
      ? "Allow the permissions to continue"
      : step === "payment" && !transactionId
        ? "Complete the payment to continue"
        : null

  const activate = () => {
    installAgent(agent.id, { planId, connected, settings })
    setDone(true)
  }

  if (installed && !done) {
    return (
      <AppPage header={<SetupHeader agent={agent} />}>
        <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
          <h2 className="text-lg leading-7 font-medium text-foreground">{agent.name} is already set up</h2>
          <p className="max-w-sm text-sm leading-5 text-muted-foreground">Change its plan, connections or settings from Manage agent.</p>
          <div className="flex gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href={`/pine-ai/agents/${agent.id}/settings`} />}>
              Manage agent
            </Button>
            <Button nativeButton={false} render={<Link href={`/pine-ai/agents/${agent.id}/chat`} />}>
              Open chat
            </Button>
          </div>
        </div>
      </AppPage>
    )
  }

  return (
    <AppPage
      header={<SetupHeader agent={agent} />}
      bodyClassName="flex flex-col overflow-hidden"
    >
      {done ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <LiveScreen agent={agent} />
        </div>
      ) : (
        <>
          {/* Below the header's separator, pinned while the step scrolls. */}
          <div className="w-full max-w-3xl shrink-0 px-4 pt-4 sm:px-5 sm:pt-5">
            <ProgressStepper steps={steps.map((id) => STEP_INFO[id])} current={current} onSelect={setCurrent} />
          </div>
          <div className="@container min-h-0 flex-1 overflow-y-auto">
            <div className="flex w-full max-w-3xl flex-col p-4 sm:p-5">
              {step === "plan" ? <PlanStep planId={planId} onChange={setPlanId} /> : null}
              {step === "permissions" ? <PermissionsStep agree={agree} onAgree={setAgree} /> : null}
              {step === "payment" ? <PaymentStep planId={planId} transactionId={transactionId} onPaid={setTransactionId} /> : null}
              {step === "activate" ? (
                <ActivateStep planId={planId} connected={connected} transactionId={transactionId} settings={settings} />
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-muted px-4 py-3 sm:px-5">
            <Button variant="ghost" disabled={current === 0} onClick={() => setCurrent((index) => index - 1)}>
              Back
            </Button>
            <div className="flex items-center gap-3">
              {blocker ? <span className="hidden text-sm text-muted-foreground sm:inline">{blocker}</span> : null}
              {step === "activate" ? (
                <Button onClick={activate}>Turn on agent</Button>
              ) : (
                <Button disabled={Boolean(blocker)} onClick={() => setCurrent((index) => index + 1)}>
                  Continue
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </AppPage>
  )
}
