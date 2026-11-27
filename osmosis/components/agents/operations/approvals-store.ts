"use client"

import * as React from "react"

import { useAgentState } from "@/components/agents/operations/agent-state-store"
import { APPROVALS, sortApprovals, type Approval } from "@/lib/agents/agent-operations"

// Pending approvals shared by My agents and each agent's dashboard, so
// approving on one page clears the row on the other for the session.

let pending: Approval[] = APPROVALS
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Brings back every sample approval, for a fresh demo. */
export function resetApprovals() {
  pending = APPROVALS
  listeners.forEach((listener) => listener())
}

export function resolveApprovals(ids: string[]) {
  pending = pending.filter((approval) => !ids.includes(approval.id))
  listeners.forEach((listener) => listener())
}

export function usePendingApprovals(agentId?: string) {
  const all = React.useSyncExternalStore(subscribe, () => pending, () => APPROVALS)
  // Uninstalled agents have nothing waiting.
  const { installed } = useAgentState()
  return React.useMemo(
    () =>
      sortApprovals(
        all.filter((approval) => {
          const agent = installed[approval.agentId]
          if (!agent || (agentId && approval.agentId !== agentId)) return false
          // A freshly set-up agent only has what has arrived since setup.
          return !agent.fresh || Boolean(agent.arrived?.includes(approval.id))
        })
      ),
    [agentId, all, installed]
  )
}
