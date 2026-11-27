"use client"

import * as React from "react"

import { useAgentAudit } from "@/components/agents/operations/agent-state-store"
import { OpsLineTabs, StatusPill } from "@/components/agents/operations/ops-ui"
import { RunDetailsSheet } from "@/components/agents/operations/run-details-sheet"
import { Button } from "@/components/ui/button"
import { AUDIT_LOG, getRun, RUNS, type Run } from "@/lib/agents/agent-operations"

// The agent's audit log and runs, opened from the chat's menu into the side
// panel. Kept out of the way: the conversation is the everyday surface.

type Tab = "audit" | "runs"
const STEP = 12

function runTone(result: Run["result"]) {
  return result === "Success" ? "success" : "warning"
}

export function AgentActivityPanel({ fresh = false }: { fresh?: boolean }) {
  const audit = useAgentAudit("chargeback")
  // A just-set-up agent has only what happened since setup.
  const runs = fresh ? [] : RUNS
  const [tab, setTab] = React.useState<Tab>("audit")
  const [shown, setShown] = React.useState(STEP)
  const [openRun, setOpenRun] = React.useState<Run | null>(null)
  const closeRun = React.useCallback(() => setOpenRun(null), [])
  // Changes made in this browser (settings, pause, setup) come first.
  const entries = fresh ? audit : [...audit, ...AUDIT_LOG]
  const total = tab === "audit" ? entries.length : runs.length

  return (
    <div className="flex flex-col gap-3">
      <div className="border-b border-border">
        <OpsLineTabs<Tab>
          value={tab}
          onChange={(next) => {
            setTab(next)
            setShown(STEP)
          }}
          options={[
            { value: "audit", label: "Audit log" },
            { value: "runs", label: "Runs" },
          ]}
        />
      </div>

      <ul className="flex flex-col divide-y divide-border">
        {tab === "audit"
          ? entries.slice(0, shown).map((entry) => {
              const run = entry.runId ? getRun(entry.runId) : undefined
              return (
                <li key={entry.id} className="flex flex-col gap-1 py-3">
                  <p className="text-sm leading-5 text-foreground">{entry.whatHappened}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-sm leading-5 text-muted-foreground">
                    <span>{entry.actor === "Admin" ? "You" : "Agent"}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.when}</span>
                    {entry.result === "Needs attention" ? <StatusPill tone="warning">Needs attention</StatusPill> : null}
                    {run ? (
                      <button type="button" className="ml-auto text-foreground underline-offset-2 hover:underline" onClick={() => setOpenRun(run)}>
                        Run {run.id}
                      </button>
                    ) : null}
                  </p>
                </li>
              )
            })
          : runs.slice(0, shown).map((run) => (
              <li key={run.id}>
                <button type="button" className="flex w-full flex-col gap-1 py-3 text-left hover:bg-muted/30" onClick={() => setOpenRun(run)}>
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-sm leading-5 text-foreground">{run.summary}</span>
                    <StatusPill tone={runTone(run.result)}>{run.result}</StatusPill>
                  </span>
                  <span className="text-sm leading-5 text-muted-foreground tabular-nums">
                    {run.id} · {run.when} · {run.amount}
                  </span>
                </button>
              </li>
            ))}
      </ul>

      {total === 0 ? (
        <p className="py-6 text-sm leading-5 text-muted-foreground">
          {tab === "runs" ? "No runs yet. They’ll show here once the first chargeback comes in." : "Nothing yet."}
        </p>
      ) : null}

      {shown < total ? (
        <Button variant="ghost" size="sm" className="w-fit" onClick={() => setShown((value) => value + STEP)}>
          Show more
        </Button>
      ) : null}

      {openRun ? <RunDetailsSheet run={openRun} onClose={closeRun} /> : null}
    </div>
  )
}
