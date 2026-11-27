"use client"

import * as React from "react"

import { useAgentAudit } from "@/components/agents/operations/agent-state-store"
import { OpsLineTabs, StatusPill } from "@/components/agents/operations/ops-ui"
import { CaretRight } from "@/lib/reicon"
import { SNAPSHOT_AGENT_ID, SNAPSHOT_AUDIT, type SnapshotRunLog } from "@/lib/agents/snapshot-agent"

// Snapshot's run log and audit log, opened from the chat's menu into the
// side panel. The conversation shows what each run said; this shows whether
// it ran, how long it took and where it went, failures included.

type Tab = "runs" | "audit"

function statusTone(status: SnapshotRunLog["status"]) {
  return status === "Failed" ? "warning" : "success"
}

export function SnapshotActivityPanel({
  runs,
  onOpenRun,
}: {
  runs: SnapshotRunLog[]
  /** Scrolls the conversation to that run's message. */
  onOpenRun: (messageId: string) => void
}) {
  const [tab, setTab] = React.useState<Tab>("runs")
  const local = useAgentAudit(SNAPSHOT_AGENT_ID)
  const audit = [...local, ...SNAPSHOT_AUDIT]

  return (
    <div className="flex flex-col gap-3">
      <div className="border-b border-border">
        <OpsLineTabs<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "runs", label: "Runs" },
            { value: "audit", label: "Audit log" },
          ]}
        />
      </div>

      {tab === "runs" ? (
        <ul className="flex flex-col divide-y divide-border">
          {runs.map((run) => {
            const content = (
              <>
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm leading-5 font-medium text-foreground">{run.when}</span>
                  <StatusPill tone={statusTone(run.status)}>{run.status}</StatusPill>
                </span>
                <span className="text-sm leading-5 text-muted-foreground tabular-nums">
                  {run.id} · {run.duration} · {run.delivery}
                </span>
                {run.note ? <span className="text-sm leading-5 text-muted-foreground">{run.note}</span> : null}
              </>
            )
            return (
              <li key={run.id}>
                {run.messageId ? (
                  <button
                    type="button"
                    onClick={() => onOpenRun(run.messageId!)}
                    className="group flex w-full items-center gap-3 py-3 text-left hover:bg-muted/30"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">{content}</span>
                    <CaretRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ) : (
                  <div className="flex flex-col gap-1 py-3">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {audit.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-1 py-3">
              <p className="text-sm leading-5 text-foreground">{entry.whatHappened}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5 text-muted-foreground">
                <span>{entry.actor === "Admin" ? "You" : "Agent"}</span>
                <span aria-hidden="true">·</span>
                <span>{entry.when}</span>
                {entry.result === "Needs attention" ? <StatusPill tone="warning">Needs attention</StatusPill> : null}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
