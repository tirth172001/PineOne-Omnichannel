"use client"

import * as React from "react"

import { OpsSegmented, OpsSelect } from "@/components/agents/operations/ops-ui"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { OUTLETS, type Outlet } from "@/lib/agents/agent-operations"
import {
  ACTION_MODES,
  actionSummary,
  outletSummary,
  triggerSummary,
  type ChargebackSettings,
} from "@/lib/agents/agent-setup"
import { cn } from "@/lib/utils"

// The Chargeback Agent's settings, shared by the setup wizard's Configure
// step and Manage agent. Standard settings every agent has (when it runs,
// what it may do alone, where, how much) come first, then this agent's own
// fields. The preview beside it shows what the merchant will get.

export type SettingsChange = (
  patch: Partial<ChargebackSettings>,
  change: string
) => void

// Plain rows with space between them: the Manage agent tabs already
// separate the groups, so no boxes or dividers.
const GROUP = "flex flex-col gap-6"
const ROW = "flex flex-col gap-3"
const LABEL = "text-sm leading-5 font-medium text-foreground"
const HINT = "text-sm leading-5 text-muted-foreground"

function Row({
  label,
  hint,
  control,
  children,
}: {
  label: string
  hint?: string
  /** Sits to the right of the label, e.g. a switch. */
  control?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className={ROW}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className={LABEL}>{label}</p>
          {hint ? <p className={HINT}>{hint}</p> : null}
        </div>
        {control}
      </div>
      {children}
    </div>
  )
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-base leading-6 font-medium text-foreground">
      {children}
    </h3>
  )
}

/** Text input that saves when the merchant leaves the field, not per keystroke. */
function CommitInput({
  value,
  onCommit,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string
  onCommit: (value: string) => void
}) {
  const [draft, setDraft] = React.useState(value)
  React.useEffect(() => setDraft(value), [value])
  return (
    <Input
      {...props}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (draft.trim() && draft !== value) onCommit(draft.trim())
        else setDraft(value)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur()
      }}
    />
  )
}

const TIMES = ["07:00", "09:00", "12:00", "18:00"].map((time) => ({
  value: time,
  label: time,
}))

export function AgentSettingsForm({
  settings,
  onChange,
  maxCap,
  section,
}: {
  settings: ChargebackSettings
  onChange: SettingsChange
  /** The plan's monthly allowance; the cap can't go above it. */
  maxCap: number
  /** Show one group only, without its title, e.g. under a tab. */
  section?: "general" | "agent"
}) {
  const toggleOutlet = (outlet: Outlet, checked: boolean) => {
    const outlets = checked
      ? OUTLETS.filter(
          (item) => item === outlet || settings.outlets.includes(item)
        )
      : settings.outlets.filter((item) => item !== outlet)
    onChange(
      { outlets },
      `You ${checked ? "added" : "removed"} the ${outlet} outlet`
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {section === "agent" ? null : (
        <section className="flex flex-col gap-3">
          {section ? null : <GroupTitle>How it works</GroupTitle>}
          <div className={GROUP}>
            <Row
              label="When it runs"
              hint="Start as soon as the bank raises a chargeback, or check once a day."
            >
              <RadioGroup
                value={settings.trigger}
                onValueChange={(value) =>
                  onChange(
                    { trigger: value as ChargebackSettings["trigger"] },
                    value === "new"
                      ? "You set the agent to run on every new chargeback"
                      : `You set the agent to run daily at ${settings.dailyAt}`
                  )
                }
                className="gap-3"
              >
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <RadioGroupItem value="new" />
                  When the bank raises a chargeback
                </label>
                <span className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <RadioGroupItem value="daily" />
                    Once a day at
                  </label>
                  <OpsSelect
                    value={settings.dailyAt}
                    options={TIMES}
                    label="Daily run time"
                    className="min-w-24"
                    disabled={settings.trigger !== "daily"}
                    onChange={(dailyAt) =>
                      onChange(
                        { dailyAt },
                        `You moved the daily run to ${dailyAt}`
                      )
                    }
                  />
                </span>
              </RadioGroup>
            </Row>

            <Row
              label="What it can do on its own"
              hint="Nothing reaches your bank without your say unless you allow it here."
            >
              <RadioGroup
                value={settings.actionMode}
                onValueChange={(value) => {
                  const mode = ACTION_MODES.find((item) => item.value === value)
                  onChange(
                    { actionMode: value as ChargebackSettings["actionMode"] },
                    `You changed the approval policy to “${mode?.title}”`
                  )
                }}
                className="gap-2"
              >
                {ACTION_MODES.map((mode) => (
                  <label
                    key={mode.value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 transition-colors hover:bg-muted/30",
                      settings.actionMode === mode.value && "border-primary/60"
                    )}
                  >
                    <RadioGroupItem value={mode.value} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className={LABEL}>{mode.title}</span>
                      <span className={HINT}>{mode.description}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
              {settings.actionMode === "auto-under" ? (
                <label className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                  Submit on its own below
                  <span className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                      ₹
                    </span>
                    <CommitInput
                      inputMode="numeric"
                      aria-label="Auto-submit limit"
                      className="h-8 w-28 pl-6 tabular-nums"
                      value={String(settings.autoLimit)}
                      onCommit={(value) => {
                        const limit =
                          Number(value.replace(/[^\d]/g, "")) ||
                          settings.autoLimit
                        onChange(
                          { autoLimit: limit },
                          `You set the auto-submit limit to ₹${limit.toLocaleString("en-IN")}`
                        )
                      }}
                    />
                  </span>
                  per chargeback
                </label>
              ) : null}
            </Row>

            <Row
              label="Ask me if evidence is missing"
              hint="Even when it may act alone, the agent stops and asks if a document couldn’t be found."
              control={
                <Switch
                  checked={settings.guardrail}
                  aria-label="Ask me if evidence is missing"
                  onCheckedChange={(guardrail) =>
                    onChange(
                      { guardrail },
                      guardrail
                        ? "You turned on asking when evidence is missing"
                        : "You turned off asking when evidence is missing"
                    )
                  }
                />
              }
            />

            <Row
              label="Outlets"
              hint="The agent only handles chargebacks from the outlets you pick."
            >
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {OUTLETS.map((outlet) => (
                  <label
                    key={outlet}
                    className="flex items-center gap-2 text-sm text-foreground"
                  >
                    <Checkbox
                      checked={settings.outlets.includes(outlet)}
                      onCheckedChange={(checked) =>
                        toggleOutlet(outlet, checked)
                      }
                    />
                    {outlet}
                  </label>
                ))}
              </div>
            </Row>

            <Row
              label="Monthly limit"
              hint="The agent stops for the month once it has handled this many, so your bill stays predictable."
              control={
                <span className="text-sm leading-5 font-medium whitespace-nowrap text-foreground tabular-nums">
                  {settings.cap} a month
                </span>
              }
            >
              <Slider
                min={10}
                max={maxCap}
                step={10}
                value={[Math.min(settings.cap, maxCap)]}
                aria-label="Monthly limit"
                onValueCommitted={(value) => {
                  const cap = Array.isArray(value) ? value[0] : value
                  onChange(
                    { cap },
                    `You set the monthly limit to ${cap} chargebacks`
                  )
                }}
                onValueChange={(value) => {
                  // Moves the number while dragging; saved once released.
                  const cap = Array.isArray(value) ? value[0] : value
                  onChange({ cap }, "")
                }}
              />
            </Row>
          </div>
        </section>
      )}

      {section === "general" ? null : (
        <section className="flex flex-col gap-3">
          {section ? null : <GroupTitle>Chargeback Agent</GroupTitle>}
          <div className={GROUP}>
            <Row
              label="Remind me before deadlines"
              hint="An email and a Guide nudge when an approval is close to the bank’s deadline."
              control={
                <OpsSelect
                  value={String(settings.reminderDays)}
                  options={[1, 2, 3, 5].map((days) => ({
                    value: String(days),
                    label: `${days} day${days > 1 ? "s" : ""} before`,
                  }))}
                  label="Reminder"
                  className="min-w-32"
                  onChange={(value) =>
                    onChange(
                      { reminderDays: Number(value) },
                      `You set deadline reminders to ${value} day${value === "1" ? "" : "s"} before`
                    )
                  }
                />
              }
            />
            <Row
              label="Sign rebuttals as"
              hint="The name at the bottom of every letter the agent sends to your bank."
            >
              <CommitInput
                aria-label="Sign rebuttals as"
                className="h-8 max-w-sm"
                value={settings.signOff}
                onCommit={(signOff) =>
                  onChange(
                    { signOff },
                    `You changed the rebuttal sign-off to “${signOff}”`
                  )
                }
              />
            </Row>
            <Row
              label="Letter tone"
              hint="How rebuttal letters read."
              control={
                <OpsSegmented
                  value={settings.tone}
                  options={[
                    { value: "formal", label: "Formal" },
                    { value: "warm", label: "Friendly" },
                  ]}
                  onChange={(tone) =>
                    onChange(
                      { tone },
                      `You set the letter tone to ${tone === "formal" ? "formal" : "friendly"}`
                    )
                  }
                />
              }
            />
          </div>
        </section>
      )}
    </div>
  )
}

/** What the settings add up to: a summary and a sample of the letter. */
export function AgentSettingsPreview({
  settings,
  className,
}: {
  settings: ChargebackSettings
  className?: string
}) {
  const opening =
    settings.tone === "formal"
      ? "We write regarding chargeback CB-24116 for ₹4,299 raised against our outlet. The cardholder received the order on 12 Oct; the signed proof of delivery and tax invoice are attached."
      : "Thanks for flagging chargeback CB-24116 for ₹4,299. Good news: the customer did receive this order on 12 Oct, and we’ve attached the signed delivery proof and invoice."
  const lines = [
    ["Runs", triggerSummary(settings)],
    ["On its own", actionSummary(settings)],
    ["Outlets", outletSummary(settings)],
    ["Limit", `${settings.cap} chargebacks a month`],
    [
      "Reminders",
      `${settings.reminderDays} day${settings.reminderDays > 1 ? "s" : ""} before a deadline`,
    ],
  ]

  return (
    <aside className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col rounded-md border border-muted bg-card">
        <dl className="flex flex-col gap-2 border-b border-border p-4">
          {lines.map(([label, value]) => (
            <div
              key={label}
              className="flex items-start justify-between gap-4 text-sm leading-5"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2 p-4">
          <p className="text-sm leading-5 text-muted-foreground">
            Sample rebuttal to HDFC Bank
          </p>
          <div className="flex flex-col gap-2 rounded-md bg-muted/50 p-3 text-sm leading-5 text-foreground">
            <p>
              {settings.tone === "formal"
                ? "Dear Disputes Team,"
                : "Hi HDFC Disputes team,"}
            </p>
            <p>{opening}</p>
            <p>
              {settings.tone === "formal" ? "Yours faithfully," : "Thanks,"}
              <br />
              {settings.signOff}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
