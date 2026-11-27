"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Pause } from "reicon-react"
import { toast } from "sonner"

import { AgentThumbnail } from "@/components/agents/agent-marketplace-card"
import { AgentAccess } from "@/components/agents/operations/agent-access"
import { AgentSettingsForm, AgentSettingsPreview } from "@/components/agents/operations/agent-settings-form"
import {
  setAgentConnected,
  setAgentStatus,
  uninstallAgent,
  updateAgentSettings,
  useInstalledAgent,
  type AgentStatus,
} from "@/components/agents/operations/agent-state-store"
import { resolveApprovals, usePendingApprovals } from "@/components/agents/operations/approvals-store"
import { ConnectConsentDialog } from "@/components/agents/operations/connect-consent-dialog"
import { OPS_CELL, OPS_HEAD, OPS_TABLE, OpsLineTabs, StatusPill } from "@/components/agents/operations/ops-ui"
import { ConnectorLogo } from "@/components/agents/operations/run-details-sheet"
import { PageHeader } from "@/components/home/page-header"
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
import { CHARGEBACK_SETUP, type ChargebackSettings, type SetupConnector } from "@/lib/agents/agent-setup"
import type { MarketplaceAgent } from "@/lib/agents/catalog"
import { CONNECTORS, type ConnectorId } from "@/lib/agents/chargeback-agent"
import { adaptIcon, ArrowLeft, CheckCircle, Play, Trash2, WarningCircle } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Manage agent: the settings the agent was set up with (saved as they
// change, each change noted in the audit log), its connections, pausing,
// and uninstalling. Built for the Chargeback Agent first.

const PauseIcon = adaptIcon(Pause)
const MY_AGENTS_HREF = "/pine-ai?view=tasks&tab=my"

export function statusTone(status: AgentStatus) {
  return status === "Live" ? "live" : status === "Paused" ? "warning" : "inactive"
}

function Breadcrumb({ agent, current }: { agent: MarketplaceAgent; current: string }) {
  const dashboardHref = `/pine-ai/agents/${agent.id}/chat`
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Back to ${agent.name}`}
        className="-ml-1.5 hidden rounded-full text-foreground lg:inline-flex"
        nativeButton={false}
        render={<Link href={dashboardHref} />}
      >
        <ArrowLeft className="size-4" />
      </Button>
      <Link href={MY_AGENTS_HREF} className="hover:text-foreground">
        My agents
      </Link>
      <span aria-hidden="true">/</span>
      <Link href={dashboardHref} className="hover:text-foreground">
        {agent.name}
      </Link>
      <span aria-hidden="true">/</span>
      <span className="text-foreground">{current}</span>
    </nav>
  )
}

/** Pause or resume the agent, from the page header. */
function StatusToggle({ agentId, paused }: { agentId: string; paused: boolean }) {
  return (
    <Button
      variant="outline"
      className="h-8 gap-1.5 rounded-md border-input bg-background px-2.5 shadow-xs"
      onClick={() => {
        setAgentStatus(agentId, paused ? "Live" : "Paused")
        toast(paused ? "Agent resumed" : "Agent paused")
      }}
    >
      {paused ? <Play className="size-4" /> : <PauseIcon className="size-4" />}
      {paused ? "Resume" : "Pause agent"}
    </Button>
  )
}

export function AgentManageHeader({ agent }: { agent: MarketplaceAgent }) {
  const installed = useInstalledAgent(agent.id)
  return (
    <PageHeader
      eyebrow={<Breadcrumb agent={agent} current="Manage" />}
      icon={<AgentThumbnail agentId={agent.id} className="size-8 rounded-lg" iconClassName="size-4" />}
      title="Manage agent"
      badge={installed ? <StatusPill tone={statusTone(installed.status)}>{installed.status}</StatusPill> : null}
      guideLabel={`${agent.name} settings`}
      actions={installed ? <StatusToggle agentId={agent.id} paused={installed.status === "Paused"} /> : null}
    />
  )
}

/** Shown on the dashboard and here while the agent is paused. */
export function PausedBanner({ agentId }: { agentId: string }) {
  const installed = useInstalledAgent(agentId)
  if (installed?.status !== "Paused") return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
      <p className="flex items-start gap-2 text-sm leading-5 text-amber-900 dark:text-amber-200">
        <WarningCircle className="mt-0.5 size-4 shrink-0" />
        Paused. No new runs will start; approvals already waiting stay open.
      </p>
      <Button
        size="sm"
        variant="outline"
        className="bg-background"
        onClick={() => {
          setAgentStatus(agentId, "Live")
          toast("Agent resumed")
        }}
      >
        <Play className="size-4" />
        Resume
      </Button>
    </div>
  )
}

/** Shown in place of the agent's pages once it is uninstalled. */
export function AgentNotSetUp({ agent }: { agent: MarketplaceAgent }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
      <AgentThumbnail agentId={agent.id} className="size-16 rounded-xl" iconClassName="size-7" />
      <div className="flex flex-col gap-1">
        <h2 className="text-lg leading-7 font-medium text-foreground">{agent.name} isn’t set up</h2>
        <p className="max-w-sm text-sm leading-5 text-muted-foreground">
          Set it up again to pick a plan, connect your data and choose what it may do on its own.
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" nativeButton={false} render={<Link href={`/pine-ai/agents/${agent.id}`} />}>
          About the agent
        </Button>
        {/* Only the Chargeback Agent has a setup flow so far. */}
        {agent.id === "chargeback" ? (
          <Button nativeButton={false} render={<Link href={`/pine-ai/agents/${agent.id}/setup`} />}>
            Set up agent
          </Button>
        ) : null}
      </div>
    </div>
  )
}

// Every tool the agent can use: what it reads, whether it's connected, and
// connect, reconnect or disconnect (required tools can't be disconnected).
function ConnectionsSettings({ agent, connected }: { agent: MarketplaceAgent; connected: string[] }) {
  const [consent, setConsent] = React.useState<SetupConnector | null>(null)
  // Other tools the merchant connected while chatting with the agent.
  const standard = new Set(CHARGEBACK_SETUP.connectors.map((connector) => connector.id))
  const extras = connected
    .filter((id) => !standard.has(id) && id in CONNECTORS)
    .map((id) => CONNECTORS[id as ConnectorId].name)
  return (
    <section className="flex flex-col gap-3">
      <div className={OPS_TABLE}>
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr>
              <th className={OPS_HEAD}>Tool</th>
              <th className={OPS_HEAD}>What the agent reads</th>
              <th className={OPS_HEAD}>Status</th>
              <th className={cn(OPS_HEAD, "text-right")} aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {CHARGEBACK_SETUP.connectors.map((connector) => {
              const isConnected = connected.includes(connector.id)
              return (
                <tr key={connector.id} className="last:[&>td]:border-b-0">
                  <td className={OPS_CELL}>
                    <span className="flex items-center gap-3">
                      <ConnectorLogo source={connector.name} className="size-8" />
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium text-foreground">{connector.name}</span>
                        <span className="text-muted-foreground">{connector.required ? "Required" : "Optional"}</span>
                      </span>
                    </span>
                  </td>
                  <td className={cn(OPS_CELL, "text-muted-foreground")}>{connector.scopes.join(" · ")}</td>
                  <td className={cn(OPS_CELL, "whitespace-nowrap")}>
                    {isConnected ? (
                      <span className="flex items-center gap-1.5 text-foreground">
                        <CheckCircle className="size-4 text-emerald-600" />
                        Connected
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not connected</span>
                    )}
                  </td>
                  <td className={cn(OPS_CELL, "text-right")}>
                    <span className="flex items-center justify-end gap-1">
                      {isConnected ? (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => setConsent(connector)}>
                            Reconnect
                          </Button>
                          {!connector.required ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-muted-foreground"
                              onClick={() => {
                                setAgentConnected(agent.id, connector.id, connector.name, false)
                                toast(`${connector.name} disconnected`)
                              }}
                            >
                              Disconnect
                            </Button>
                          ) : null}
                        </>
                      ) : (
                        <Button size="sm" variant="outline" className="bg-background" onClick={() => setConsent(connector)}>
                          Connect
                        </Button>
                      )}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {extras.length ? (
        <p className="text-sm leading-5 text-muted-foreground">Also connected in the chat: {extras.join(", ")}.</p>
      ) : null}
      <ConnectConsentDialog
        connector={consent}
        agentName={agent.name}
        onClose={() => setConsent(null)}
        onAllow={(connector) => {
          setAgentConnected(agent.id, connector.id, connector.name, true)
          setConsent(null)
          toast(`${connector.name} connected`)
        }}
      />
    </section>
  )
}

function UninstallDialog({
  agent,
  open,
  onOpenChange,
}: {
  agent: MarketplaceAgent
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const pending = usePendingApprovals(agent.id)
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Uninstall {agent.name}?</AlertDialogTitle>
          <AlertDialogDescription>This can’t be undone. You can set the agent up again later.</AlertDialogDescription>
        </AlertDialogHeader>
        <ul className="flex flex-col gap-2 text-sm leading-5 text-foreground">
          {[
            "The agent stops immediately; nothing new is sent to your bank.",
            pending.length > 0
              ? `${pending.length} approval${pending.length > 1 ? "s" : ""} waiting on you will be discarded.`
              : "Nothing is waiting on you, so nothing will be discarded.",
            "Its access to Pine Labs, DHL, Zoho Books and Intercom is revoked.",
            "Billing stops at the end of this cycle. Run and audit logs are kept for 90 days.",
          ].map((line) => (
            <li key={line} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground" />
              {line}
            </li>
          ))}
        </ul>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep agent</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={() => {
              resolveApprovals(pending.map((approval) => approval.id))
              uninstallAgent(agent.id)
              onOpenChange(false)
              toast(`${agent.name} uninstalled`)
              router.push(MY_AGENTS_HREF)
            }}
          >
            Uninstall
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Form-like tabs take two thirds of a wide page so controls stay near their
// labels; on narrower pages they use the full width. Tables stay full width.
const FORM_WIDTH = "w-full @min-[64rem]:max-w-[66%]"

type ManageTab = "general" | "agent" | "connections" | "access" | "preview" | "uninstall"

const MANAGE_TABS: { value: ManageTab; label: string }[] = [
  { value: "general", label: "How it works" },
  { value: "agent", label: "Letters and reminders" },
  { value: "connections", label: "Connections" },
  { value: "access", label: "Access" },
  { value: "preview", label: "Preview" },
  { value: "uninstall", label: "Uninstall" },
]

export function AgentManage({ agent }: { agent: MarketplaceAgent }) {
  const installed = useInstalledAgent(agent.id)
  const [uninstalling, setUninstalling] = React.useState(false)
  const [tab, setTab] = React.useState<ManageTab>("general")
  if (!installed) return <AgentNotSetUp agent={agent} />

  const settings = installed.settings ?? CHARGEBACK_SETUP.defaults
  const plan = CHARGEBACK_SETUP.plans.find((item) => item.id === installed.planId) ?? CHARGEBACK_SETUP.plans[0]

  const change = (patch: Partial<ChargebackSettings>, description: string) => {
    updateAgentSettings(agent.id, patch, description)
    if (description) toast("Saved", { id: "agent-settings", description })
  }

  return (
    <div className="@container flex flex-col gap-8 p-4 sm:p-5">
      <PausedBanner agentId={agent.id} />

      {/* Everything else sits under line tabs, one section at a time. */}
      <div className="flex flex-col gap-5">
        <div className="border-b border-border">
          <OpsLineTabs<ManageTab> value={tab} onChange={setTab} options={MANAGE_TABS} />
        </div>

        {tab === "general" ? (
          <div className={FORM_WIDTH}>
            <AgentSettingsForm section="general" settings={settings} onChange={change} maxCap={plan.runs} />
          </div>
        ) : null}
        {tab === "agent" ? (
          <div className={FORM_WIDTH}>
            <AgentSettingsForm section="agent" settings={settings} onChange={change} maxCap={plan.runs} />
          </div>
        ) : null}
        {tab === "connections" ? <ConnectionsSettings agent={agent} connected={installed.connected} /> : null}
        {/* Kept mounted so team changes survive switching tabs. */}
        <div hidden={tab !== "access"}>
          <AgentAccess />
        </div>
        {tab === "preview" ? <AgentSettingsPreview settings={settings} className={FORM_WIDTH} /> : null}
        {tab === "uninstall" ? (
          <div className={cn(FORM_WIDTH, "flex flex-wrap items-center justify-between gap-3 rounded-md border border-muted bg-card p-4")}>
            <p className="text-sm leading-5 text-muted-foreground">
              Stops the agent, discards what’s waiting on you and revokes its access to your data.
            </p>
            <Button variant="outline" className="bg-background text-destructive" onClick={() => setUninstalling(true)}>
              <Trash2 className="size-4" />
              Uninstall agent
            </Button>
          </div>
        ) : null}
      </div>

      <UninstallDialog agent={agent} open={uninstalling} onOpenChange={setUninstalling} />
    </div>
  )
}
