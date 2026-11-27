// What setting up and managing an agent needs: plans, connectors and their
// scopes, permissions, and the agent's settings. Modelled on the Agent App
// Store prototype's manifest (plan → connections → permissions → payment →
// configure → activate). Only the Chargeback Agent is described so far.

import { CHARGEBACK_LOGOS } from "@/lib/agents/chargeback-agent"
import { OUTLETS, type Outlet } from "@/lib/agents/agent-operations"

export type AgentPlan = {
  id: string
  name: string
  price: string
  /** Monthly charge in rupees; 0 means pay as you go, with no payment step. */
  monthly: number
  runs: number
  runUnit: string
  note: string
}

export type SetupConnector = {
  id: string
  name: string
  description: string
  logo: { src: string; fit?: "tile" | "icon" }
  required: boolean
  /** Already connected for another agent; reused as is. */
  shared?: boolean
  scopes: string[]
}

export type ActionMode = "ask" | "auto-under" | "draft"
export type TriggerMode = "new" | "daily"

export type ChargebackSettings = {
  trigger: TriggerMode
  dailyAt: string
  actionMode: ActionMode
  /** Auto-submit only when the chargeback is below this amount. */
  autoLimit: number
  /** Still ask before sending anything with missing evidence. */
  guardrail: boolean
  outlets: Outlet[]
  /** Monthly cap on chargebacks handled, up to the plan. */
  cap: number
  reminderDays: number
  signOff: string
  tone: "formal" | "warm"
}

export type AgentSetup = {
  plans: AgentPlan[]
  connectors: SetupConnector[]
  permissions: string[]
  defaults: ChargebackSettings
}

export const ACTION_MODES: { value: ActionMode; title: string; description: string }[] = [
  { value: "ask", title: "Ask me before submitting", description: "The agent prepares everything; nothing reaches the bank until you approve." },
  { value: "auto-under", title: "Submit small cases on its own", description: "Rebuttals below your limit go out automatically; bigger ones wait for you." },
  { value: "draft", title: "Draft only", description: "The agent drafts rebuttals for you to send yourself." },
]

export const CHARGEBACK_SETUP: AgentSetup = {
  plans: [
    {
      id: "payg",
      name: "Pay as you go",
      price: "₹12 per chargeback",
      monthly: 0,
      runs: 300,
      runUnit: "chargeback",
      note: "Billed at the end of the month against your Pine Labs payout. Nothing to pay today.",
    },
    {
      id: "growth",
      name: "Growth",
      price: "₹999 / month",
      monthly: 999,
      runs: 150,
      runUnit: "chargeback",
      note: "Up to 150 chargebacks a month, then ₹8 each. Paid monthly through Plural.",
    },
  ],
  connectors: [
    {
      id: "pinelabs",
      name: "Pine Labs Payments",
      description: "Transactions, chargeslips, settlements and order records",
      logo: { src: CHARGEBACK_LOGOS.pinelabsIcon, fit: "tile" },
      required: true,
      shared: true,
      scopes: ["Read transactions and chargeslips", "Read settlement records", "Read chargeback cases"],
    },
    {
      id: "dhl",
      name: "DHL Delivery",
      description: "Proof of delivery and tracking for app orders",
      logo: { src: "/logos/brands/dhl.svg", fit: "tile" },
      required: true,
      scopes: ["Read shipment status", "Download proof of delivery"],
    },
    {
      id: "zoho",
      name: "Zoho Books",
      description: "Tax invoices and order details",
      logo: { src: "/logos/brands/zoho-books.svg", fit: "tile" },
      required: false,
      scopes: ["Read invoices", "Read customer details on invoices"],
    },
    {
      id: "intercom",
      name: "Intercom",
      description: "Customer conversations that show the order was received",
      logo: { src: "/logos/brands/intercom.svg", fit: "tile" },
      required: false,
      scopes: ["Read conversations about a disputed order", "No access to other conversations"],
    },
  ],
  permissions: [
    "Read your transactions, chargeslips and settlement records",
    "Read chargeback cases raised by your bank",
    "Draft rebuttal letters and attach evidence",
    "Submit rebuttals to your bank, only as your approval policy allows",
    "Email you and your approvers about deadlines",
  ],
  defaults: {
    trigger: "new",
    dailyAt: "09:00",
    actionMode: "ask",
    autoLimit: 2000,
    guardrail: true,
    outlets: [...OUTLETS],
    cap: 100,
    reminderDays: 2,
    signOff: "Accounts team, GD Electronics",
    tone: "formal",
  },
}

export function triggerSummary(settings: ChargebackSettings) {
  return settings.trigger === "new" ? "When the bank raises a chargeback" : `Every day at ${settings.dailyAt}`
}

export function actionSummary(settings: ChargebackSettings) {
  if (settings.actionMode === "ask") return "Asks you before submitting"
  if (settings.actionMode === "draft") return "Drafts only; you send"
  return `Submits under ₹${settings.autoLimit.toLocaleString("en-IN")} on its own`
}

export function outletSummary(settings: ChargebackSettings) {
  return settings.outlets.length === OUTLETS.length ? "All outlets" : settings.outlets.join(", ") || "No outlets"
}
