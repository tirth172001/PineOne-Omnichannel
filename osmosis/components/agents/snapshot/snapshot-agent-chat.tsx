"use client"

import * as React from "react"
import { Pause } from "reicon-react"
import { toast } from "sonner"

import { AgentConversation, ConversationMenu, type ConversationMessage } from "@/components/agents/agent-conversation"
import type { EarlierSessions } from "@/components/agents/chargeback/chargeback-chat-chrome"
import { AgentNotSetUp, PausedBanner } from "@/components/agents/operations/agent-manage"
import { recordAudit, setAgentStatus, useInstalledAgent } from "@/components/agents/operations/agent-state-store"
import { resolveApprovals } from "@/components/agents/operations/approvals-store"
import { OpsSelect } from "@/components/agents/operations/ops-ui"
import { SnapshotActivityPanel } from "@/components/agents/snapshot/snapshot-activity-panel"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { getMarketplaceAgent } from "@/lib/agents/catalog"
import {
  DEFAULT_SNAPSHOT_SCHEDULE,
  INDIRANAGAR_DIP,
  SNAPSHOT_ACTION_RUNS,
  SNAPSHOT_AGENT,
  SNAPSHOT_RUN_LOG,
  SNAPSHOT_RUNS,
  WEEK_COMPARISON,
  scheduleSummary,
  type SnapshotChannel,
  type SnapshotFrequency,
  type SnapshotRunLog,
  type SnapshotSchedule,
} from "@/lib/agents/snapshot-agent"
import { adaptIcon, CalendarTick, ChartBar, Clock, History, Play } from "@/lib/reicon"

// The Daily business snapshot's home: every scheduled run arrives as a
// message with that day's summary, which opens in full in the side panel.
// The schedule sits under the title; Run now, Edit schedule, Pause and the
// run log live in the header menu.

const PauseIcon = adaptIcon(Pause)

const LATEST_CHIPS = ["Why is Indiranagar down?", "Compare with last week", "Run now"]

const EARLIER: EarlierSessions = [
  { group: "This week", items: ["Mon 12 Oct · 9 am snapshot", "Tue 13 Oct · 9 am snapshot", "Wed 14 Oct · 9 am snapshot"] },
  { group: "Earlier", items: ["September summary", "Setting up the snapshot"] },
]

function seedMessages(): ConversationMessage[] {
  const messages: ConversationMessage[] = []
  SNAPSHOT_RUNS.forEach((run, index) => {
    messages.push({ id: `divider-${run.id}`, role: "divider", text: run.heading })
    messages.push({
      id: run.id,
      role: "agent",
      // A run that didn't go to plan says so first, so nothing fails silently.
      eyebrow: run.issue
        ? { label: run.issue.label, tone: "amber" }
        : run.alert
          ? { label: run.alert, tone: "amber" }
          : undefined,
      text: run.issue ? `${run.issue.text}\n\n${run.text}` : run.text,
      output: run.output,
    })
    if (index === SNAPSHOT_RUNS.length - 1) {
      messages.push({ id: `${run.id}-pending`, role: "agent", text: "Here’s what’s waiting on you:", pending: true, chips: LATEST_CHIPS })
    }
  })
  return messages
}

function ScheduleEditor({
  schedule,
  onSave,
}: {
  schedule: SnapshotSchedule
  onSave: (schedule: SnapshotSchedule) => void
}) {
  const [draft, setDraft] = React.useState(schedule)
  const times = ["07:00", "08:00", "09:00", "10:00", "18:00", "21:00"].map((time) => ({
    value: time,
    label: scheduleSummary({ ...draft, time }).split(" at ")[1].split(" · ")[0],
  }))
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="text-sm leading-5 font-medium text-foreground">How often</span>
        <RadioGroup
          value={draft.frequency}
          onValueChange={(value) => setDraft((current) => ({ ...current, frequency: value as SnapshotFrequency }))}
          className="gap-3"
        >
          {(
            [
              ["Daily", "Every day"],
              ["Weekdays", "Monday to Friday"],
              ["Weekly", "Every Monday, for the week before"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm text-foreground">
              <RadioGroupItem value={value} />
              {label}
            </label>
          ))}
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm leading-5 font-medium text-foreground">Time</span>
        <OpsSelect
          value={draft.time}
          options={times}
          label="Time"
          className="w-full"
          onChange={(time) => setDraft((current) => ({ ...current, time }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm leading-5 font-medium text-foreground">Send it to</span>
        <OpsSelect<SnapshotChannel>
          value={draft.channel}
          options={(["Push notification", "WhatsApp", "Email"] as const).map((value) => ({ value, label: value }))}
          label="Send it to"
          className="w-full"
          onChange={(channel) => setDraft((current) => ({ ...current, channel }))}
        />
        <span className="text-sm leading-5 text-muted-foreground">Every run also lands here.</span>
      </div>
      <Button className="w-fit" onClick={() => onSave(draft)}>
        Save schedule
      </Button>
    </div>
  )
}

export function SnapshotAgentChat() {
  const installed = useInstalledAgent(SNAPSHOT_AGENT.id)
  const agent = getMarketplaceAgent(SNAPSHOT_AGENT.id)
  if (!installed && agent) {
    return (
      <div className="flex h-full items-center justify-center">
        <AgentNotSetUp agent={agent} />
      </div>
    )
  }
  return <SnapshotConversation paused={installed?.status === "Paused"} />
}

function SnapshotConversation({ paused }: { paused: boolean }) {
  const [schedule, setSchedule] = React.useState(DEFAULT_SNAPSHOT_SCHEDULE)
  const [runLog, setRunLog] = React.useState<SnapshotRunLog[]>(SNAPSHOT_RUN_LOG)
  const [initialMessages] = React.useState(seedMessages)

  const togglePause = () => {
    setAgentStatus(SNAPSHOT_AGENT.id, paused ? "Live" : "Paused")
    toast(paused ? "Snapshot resumed" : "Snapshot paused", {
      description: paused ? `Next one ${scheduleSummary(schedule).split(" · ")[0].toLowerCase()}.` : "No snapshots until you resume.",
    })
  }

  return (
    <AgentConversation
      agent={SNAPSHOT_AGENT}
      initialMessages={initialMessages}
      openOnLoad="run-19"
      composerPlaceholder="Ask about your sales"
      starterPrompts={LATEST_CHIPS}
      earlier={EARLIER}
      actionTargets={SNAPSHOT_ACTION_RUNS}
      meta={
        <span className="flex items-center gap-1.5">
          <Clock className="size-4 text-muted-foreground" />
          {paused ? "Paused" : scheduleSummary(schedule)}
        </span>
      }
      notice={paused ? <PausedBanner agentId={SNAPSHOT_AGENT.id} /> : null}
      onSend={(raw, api) => {
        const text = raw.toLowerCase().replace(/[’‘]/g, "'")
        if (/run now|run it|refresh/.test(text)) {
          api.append({ role: "divider", text: "Just now · run on request" })
          recordAudit("You ran the snapshot on request", "Completed", SNAPSHOT_AGENT.id)
          const latest = SNAPSHOT_RUNS[SNAPSHOT_RUNS.length - 1]
          const messageId = api.reply(
            {
              text: "Here’s the latest: nothing new since this morning’s snapshot. Indiranagar is still the one to watch.",
              output: { ...latest.output, id: `${latest.output.id}-${Date.now()}`, subtitle: "Run on request, just now" },
              chips: ["Why is Indiranagar down?", "Compare with last week"],
            },
            { label: "Running the snapshot", delay: 1400 }
          )
          setRunLog((current) => [
            { id: `#${8813 + current.length - SNAPSHOT_RUN_LOG.length}`, when: "Just now", status: "Sent", duration: "1.4 s", delivery: "This chat", messageId },
            ...current,
          ])
          return
        }
        if (/indiranagar|why|down|dip/.test(text)) {
          api.reply(
            {
              text: "Card payments at Indiranagar fell sharply after 4 pm, while UPI held up. That pattern usually means a card terminal went offline. Ask the store to check terminal **PL-IND-02**.",
              output: INDIRANAGAR_DIP,
              chips: ["Mark as reviewed", "Compare with last week"],
            },
            { label: "Looking into Indiranagar", delay: 1100 }
          )
          return
        }
        if (/mark as reviewed|reviewed|done/.test(text)) {
          resolveApprovals(["ap-snap-indiranagar"])
          api.reply({ text: "Marked as reviewed. I’ll flag Indiranagar again if tomorrow’s numbers are still low.", chips: ["Compare with last week"] })
          return
        }
        if (/compare|last week|week/.test(text)) {
          api.reply(
            {
              text: "This week was **5% up** on last week. Friday and Saturday did the heavy lifting; Sunday was the only weaker day.",
              output: WEEK_COMPARISON,
              chips: ["Why is Indiranagar down?"],
            },
            { label: "Comparing weeks", delay: 1100 }
          )
          return
        }
        if (/schedule|time|whatsapp|email/.test(text)) {
          api.openPanel("schedule")
          api.reply({ text: "The schedule is open on the side. Pick when and where you’d like the snapshot." })
          return
        }
        api.reply({
          text: "I send a summary of yesterday’s business every morning. Ask me about a store, a day or a comparison.",
          chips: LATEST_CHIPS,
        })
      }}
      headerActions={(api) => (
        <ConversationMenu
          items={[
            {
              label: "Run now",
              icon: <Play className="size-4 text-muted-foreground" />,
              onSelect: () => {
                api.append({ role: "user", text: "Run now" })
                api.append({ role: "divider", text: "Just now · run on request" })
                const latest = SNAPSHOT_RUNS[SNAPSHOT_RUNS.length - 1]
                recordAudit("You ran the snapshot on request", "Completed", SNAPSHOT_AGENT.id)
                const messageId = api.reply(
                  {
                    text: "Here’s the latest: nothing new since this morning’s snapshot.",
                    output: { ...latest.output, id: `${latest.output.id}-${Date.now()}`, subtitle: "Run on request, just now" },
                  },
                  { label: "Running the snapshot", delay: 1400 }
                )
                setRunLog((current) => [
                  { id: `#${8813 + current.length - SNAPSHOT_RUN_LOG.length}`, when: "Just now", status: "Sent", duration: "1.4 s", delivery: "This chat", messageId },
                  ...current,
                ])
              },
            },
            { label: "Edit schedule", icon: <CalendarTick className="size-4 text-muted-foreground" />, onSelect: () => api.openPanel("schedule") },
            {
              label: paused ? "Resume schedule" : "Pause schedule",
              icon: paused ? <Play className="size-4 text-muted-foreground" /> : <PauseIcon className="size-4 text-muted-foreground" />,
              onSelect: togglePause,
            },
            { label: "Runs and audit log", icon: <History className="size-4 text-muted-foreground" />, onSelect: () => api.openPanel("activity") },
            // Analytics will live here; not part of this release.
            { label: "Analytics", icon: <ChartBar className="size-4" />, disabled: "Coming soon" },
          ]}
        />
      )}
      panels={{
        schedule: {
          title: "Schedule",
          render: () => (
            <ScheduleEditor
              schedule={schedule}
              onSave={(next) => {
                setSchedule(next)
                recordAudit(`You changed the snapshot schedule to ${scheduleSummary(next)}`, "Completed", SNAPSHOT_AGENT.id)
                toast("Schedule saved", { description: scheduleSummary(next) })
              }}
            />
          ),
        },
        activity: {
          title: "Activity",
          render: () => (
            <SnapshotActivityPanel
              runs={runLog}
              onOpenRun={(messageId) => document.getElementById(`entry-${messageId}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          ),
        },
      }}
    />
  )
}
