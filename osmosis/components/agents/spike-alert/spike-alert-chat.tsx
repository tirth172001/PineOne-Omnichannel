"use client"

import * as React from "react"

import { AgentConversation, ConversationMenu, type ConversationMessage } from "@/components/agents/agent-conversation"
import { resolveApprovals } from "@/components/agents/operations/approvals-store"
import { SPIKE_ALERT_ID } from "@/lib/agents/agent-operations"
import type { AgentOutput } from "@/lib/outputs/types"
import { ChartBar, Clock } from "@/lib/reicon"

// Spike Alert in its chat: each check that finds something arrives as a
// message, with the failure trend opening in the side panel. The fixes it
// suggests are what's waiting on the merchant.

const AGENT = {
  id: SPIKE_ALERT_ID,
  name: "Spike Alert",
  title: "Know when payments start failing",
  intro: "Watches payment failures across stores and devices, and tells you what to do when they spike.",
  imageSrc: "",
  imageTintClassName: "",
}

const FAILURE_TREND: AgentOutput = {
  id: "spike-trend",
  title: "Payment failures · today",
  subtitle: "Against the usual for a Monday",
  blocks: [
    {
      type: "metric",
      items: [
        { label: "UPI success · Bandra", value: "91%", delta: { value: "from 98%", trend: "down" } },
        { label: "Card declines · Koramangala", value: "2.4×", delta: { value: "since 10 am", trend: "up", good: false } },
        { label: "Payments affected", value: "63" },
      ],
    },
    {
      type: "chart",
      kind: "line",
      title: "Failed payments by hour",
      xKey: "hour",
      series: [
        { key: "usual", label: "Usual" },
        { key: "today", label: "Today" },
      ],
      data: [
        { hour: "9 am", usual: 3, today: 3 },
        { hour: "10 am", usual: 4, today: 6 },
        { hour: "11 am", usual: 4, today: 14 },
        { hour: "12 pm", usual: 5, today: 22 },
      ],
    },
  ],
}

const BY_DEVICE: AgentOutput = {
  id: "spike-devices",
  title: "Failures by device · today",
  subtitle: "Bandra and Koramangala terminals",
  blocks: [
    {
      type: "table",
      columns: [
        { key: "device", label: "Device", strong: true },
        { key: "store", label: "Store" },
        { key: "failed", label: "Failed", numeric: true, align: "end" },
        { key: "rate", label: "Success rate", align: "end" },
      ],
      rows: [
        { device: "PL-BAN-01", store: "Bandra", failed: "31", rate: { text: "88%", tone: "danger" } },
        { device: "PL-BAN-02", store: "Bandra", failed: "4", rate: { text: "97%", tone: "success" } },
        { device: "PL-KOR-01", store: "Koramangala", failed: "22", rate: { text: "90%", tone: "danger" } },
        { device: "PL-KOR-02", store: "Koramangala", failed: "6", rate: { text: "96%", tone: "success" } },
      ],
    },
  ],
}

const CHIPS = ["Restart the Bandra device", "Switch Koramangala’s acquirer", "Show failures by device"]

const INITIAL: ConversationMessage[] = [
  { id: "spike-divider-yesterday", role: "divider", text: "Yesterday · Daily check" },
  { id: "spike-yesterday", role: "agent", text: "All clear: failures stayed within the usual range at every store." },
  { id: "spike-divider-today", role: "divider", text: "Today, 12:10 pm · Spike detected" },
  {
    id: "spike-today",
    role: "agent",
    eyebrow: { label: "Spike detected", tone: "red" },
    text: "UPI payments at **Bandra** are failing: success fell from 98% to 91% in 2 hours. Card declines at **Koramangala** are up 2.4× since 10 am, clustered on one acquirer.",
    output: FAILURE_TREND,
  },
  { id: "spike-pending", role: "agent", text: "Here’s what I suggest:", pending: true, chips: CHIPS },
]

export function SpikeAlertChat() {
  return (
    <AgentConversation
      agent={AGENT}
      initialMessages={INITIAL}
      openOnLoad="spike-today"
      composerPlaceholder="Ask about payment failures"
      starterPrompts={CHIPS}
      actionTargets={{ "ap-spike-bandra": "spike-today", "ap-spike-koramangala": "spike-today" }}
      earlier={[{ group: "Earlier", items: ["Sat 10 Oct · Spike at Indiranagar", "Setting up the alert"] }]}
      meta={
        <span className="flex items-center gap-1.5">
          <Clock className="size-4 text-muted-foreground" />
          Checks every 15 minutes · Push notification
        </span>
      }
      onSend={(raw, api) => {
        const text = raw.toLowerCase().replace(/[’‘]/g, "'")
        if (/restart|bandra/.test(text)) {
          resolveApprovals(["ap-spike-bandra"])
          api.reply({ text: "Restart sent to **PL-BAN-01** at Bandra. I’ll check again in 15 minutes and raise a service visit if failures continue." }, { label: "Sending the restart" })
          return
        }
        if (/switch|acquirer|koramangala/.test(text)) {
          resolveApprovals(["ap-spike-koramangala"])
          api.reply({ text: "Switched **PL-KOR-01** to the backup acquirer. Declines should settle within a few minutes; I’ll confirm." }, { label: "Switching the acquirer" })
          return
        }
        if (/device|terminal|breakdown/.test(text)) {
          api.reply({ text: "Two terminals account for most of today’s failures.", output: BY_DEVICE, chips: CHIPS.slice(0, 2) }, { label: "Checking devices", delay: 1100 })
          return
        }
        api.reply({ text: "I watch payment failures across your stores and tell you when they spike. Ask about a store or a device.", chips: CHIPS })
      }}
      headerActions={() => (
        <ConversationMenu
          items={[
            // Analytics will live here; not part of this release.
            { label: "Analytics", icon: <ChartBar className="size-4" />, disabled: "Coming soon" },
          ]}
        />
      )}
    />
  )
}
