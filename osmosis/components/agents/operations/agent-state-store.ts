"use client"

import * as React from "react"

import { MY_AGENTS, type AuditEntry } from "@/lib/agents/agent-operations"
import { CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"
import { CHARGEBACK_SETUP, type ChargebackSettings } from "@/lib/agents/agent-setup"

// Which agents are set up, their status and settings, plus audit entries
// made in this browser. Kept in localStorage so pausing, uninstalling and
// changing settings hold across pages and reloads in the prototype.

export type AgentStatus = "Live" | "Paused" | "Inactive"

export type InstalledAgent = {
  status: AgentStatus
  planId?: string
  connected: string[]
  settings?: ChargebackSettings
  /** Set up in this browser just now: no history yet, and cases arrive live. */
  fresh?: boolean
  /** For a fresh agent, the approvals that have come in so far. */
  arrived?: string[]
}

type AgentState = {
  installed: Record<string, InstalledAgent>
  /** Agents the merchant uninstalled; everything else starts set up. */
  uninstalled?: string[]
  audit: AuditEntry[]
}

const STORAGE_KEY = "pine-one:agents-v1"

function defaultState(): AgentState {
  const installed: Record<string, InstalledAgent> = {}
  for (const agent of MY_AGENTS) {
    installed[agent.id] = { status: agent.status, connected: [] }
  }
  installed[CHARGEBACK_AGENT_ID] = {
    status: "Live",
    planId: "payg",
    connected: CHARGEBACK_SETUP.connectors.map((connector) => connector.id),
    settings: CHARGEBACK_SETUP.defaults,
  }
  return { installed, uninstalled: [], audit: [] }
}

/** Fills in agents a saved state doesn't know about, unless uninstalled. */
function withDefaults(saved: AgentState): AgentState {
  const defaults = defaultState().installed
  const uninstalled = new Set(saved.uninstalled ?? [])
  const installed = { ...saved.installed }
  for (const [id, agent] of Object.entries(defaults)) {
    if (!installed[id] && !uninstalled.has(id)) installed[id] = agent
  }
  return { ...saved, installed, uninstalled: [...uninstalled] }
}

const SERVER_STATE = defaultState()
let state: AgentState | null = null
const listeners = new Set<() => void>()

function read(): AgentState {
  if (state) return state
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    state = saved ? withDefaults(JSON.parse(saved) as AgentState) : defaultState()
  } catch {
    state = defaultState()
  }
  return state
}

function write(next: AgentState) {
  state = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can be unavailable; changes still hold for this visit.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAgentState() {
  return React.useSyncExternalStore(subscribe, read, () => SERVER_STATE)
}

export function useInstalledAgent(agentId: string) {
  return useAgentState().installed[agentId]
}

function now() {
  const date = new Date()
  return `Today, ${date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`
}

/** Records something the merchant did, newest first in the audit log. */
export function recordAudit(whatHappened: string, result: AuditEntry["result"] = "Completed", agentId?: string) {
  const current = read()
  write({
    ...current,
    audit: [
      { id: `au-local-${Date.now()}`, whatHappened, actor: "Admin", when: now(), day: "Today", result, agentId },
      ...current.audit,
    ],
  })
}

/** Audit entries made in this browser for one agent, newest first. */
export function useAgentAudit(agentId: string) {
  const { audit } = useAgentState()
  return React.useMemo(
    () => audit.filter((entry) => (entry.agentId ?? "chargeback") === agentId),
    [agentId, audit]
  )
}

export function installAgent(agentId: string, install: Omit<InstalledAgent, "status">) {
  const current = read()
  write({
    ...current,
    installed: { ...current.installed, [agentId]: { ...install, status: "Live", fresh: true, arrived: [] } },
    uninstalled: (current.uninstalled ?? []).filter((id) => id !== agentId),
  })
  recordAudit("You set up the agent and turned it on", "Completed", agentId)
}

export function updateAgentSettings(agentId: string, patch: Partial<ChargebackSettings>, change: string) {
  const current = read()
  const agent = current.installed[agentId]
  if (!agent) return
  write({
    ...current,
    installed: {
      ...current.installed,
      [agentId]: { ...agent, settings: { ...(agent.settings ?? CHARGEBACK_SETUP.defaults), ...patch } },
    },
  })
  // Live updates while dragging a slider pass no change and skip the log.
  if (change) recordAudit(change, "Completed", agentId)
}

export function setAgentStatus(agentId: string, status: AgentStatus) {
  const current = read()
  const agent = current.installed[agentId]
  if (!agent) return
  write({ ...current, installed: { ...current.installed, [agentId]: { ...agent, status } } })
  recordAudit(status === "Paused" ? "You paused the agent; no new runs will start" : "You resumed the agent", "Completed", agentId)
}

export function setAgentConnected(agentId: string, connectorId: string, name: string, connected: boolean) {
  const current = read()
  const agent = current.installed[agentId]
  if (!agent) return
  const list = connected
    ? Array.from(new Set([...agent.connected, connectorId]))
    : agent.connected.filter((id) => id !== connectorId)
  write({ ...current, installed: { ...current.installed, [agentId]: { ...agent, connected: list } } })
  recordAudit(connected ? `You connected ${name}` : `You disconnected ${name}`, "Completed", agentId)
}

export function uninstallAgent(agentId: string) {
  const current = read()
  const installed = { ...current.installed }
  delete installed[agentId]
  write({ ...current, installed, uninstalled: [...new Set([...(current.uninstalled ?? []), agentId])] })
  recordAudit("You uninstalled the agent; pending items were discarded and data access revoked", "Completed", agentId)
}

/** A case reaching a freshly set-up agent: its approval starts showing. */
export function markArrived(agentId: string, approvalId: string) {
  const current = read()
  const agent = current.installed[agentId]
  if (!agent || agent.arrived?.includes(approvalId)) return
  write({
    ...current,
    installed: { ...current.installed, [agentId]: { ...agent, arrived: [...(agent.arrived ?? []), approvalId] } },
  })
}

/**
 * Demo reset (any page with ?demo=fresh): the Chargeback Agent goes back to
 * not set up and this browser's audit entries are cleared, so the whole
 * flow can be shown again from the marketplace.
 */
export function resetDemo() {
  const fresh = defaultState()
  delete fresh.installed[CHARGEBACK_AGENT_ID]
  write({ ...fresh, uninstalled: [CHARGEBACK_AGENT_ID] })
}
