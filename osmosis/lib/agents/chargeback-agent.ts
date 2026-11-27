// Sample data for the Chargeback agent, taken from the "Chargeback Chat v4" design.
// Everything here is illustrative prototype data, not live Pine Labs records.

export const CHARGEBACK_AGENT_ID = "chargeback"

export const CHARGEBACK_AGENT = {
  id: CHARGEBACK_AGENT_ID,
  name: "Chargeback Agent",
  title: "Chargeback & Dispute Recovery",
  description:
    "Finds the evidence, drafts the rebuttal and submits it before the deadline.",
  intro:
    "I collect evidence, draft the rebuttal and submit it before the deadline.",
  imageSrc: "/pine-ai/agents/refund-watchman.png",
  imageTintClassName: "bg-[#ffab73]",
  heroImageClassName: "left-[-2.5%] top-[-43.7%] h-[187.1%] w-[105.3%]",
}

export const CHARGEBACK_LOGOS = {
  // Official Pine Labs wordmark, for UI chrome.
  pinelabs: "/logos/pine-labs/pine-labs-wordmark.svg",
  // Square icon mark, for compact slots such as evidence rows.
  pinelabsIcon: "/logos/pine-labs/pine-labs-icon-white.svg",
  // Black print version, used only on the printed chargeslip.
  pinelabsPrint: "/agents/chargeback/pinelabs.png",
  hdfc: "/logos/banks/hdfc/logo.svg",
} as const

export type ConnectorId =
  | "shiprocket"
  | "shipprime"
  | "dhl"
  | "bluedart"
  | "zoho"
  | "quickbooks"
  | "tally"
  | "vyapar"
  | "gmail"
  | "outlook"
  | "whatsapp"
  | "freshdesk"
  | "zendesk"
  | "intercom"

export const CONNECTORS: Record<
  ConnectorId,
  { name: string; sub: string; logo?: string; logoKind?: "tile" | "icon" | "wordmark" }
> = {
  shiprocket: { name: "Shiprocket", sub: "Shipping", logo: "/logos/brands/shiprocket.svg", logoKind: "tile" },
  shipprime: { name: "ShipPrime", sub: "Shipping", logo: "/agents/chargeback/shipprime.png" },
  dhl: { name: "DHL", sub: "Courier", logo: "/logos/brands/dhl.svg", logoKind: "tile" },
  bluedart: { name: "Blue Dart", sub: "Courier", logo: "/agents/chargeback/bluedart.png" },
  zoho: { name: "Zoho Books", sub: "Accounting", logo: "/logos/brands/zoho-books.svg", logoKind: "tile" },
  quickbooks: { name: "QuickBooks", sub: "Accounting", logo: "/logos/brands/quickbooks.svg", logoKind: "icon" },
  tally: { name: "Tally Prime", sub: "Accounting", logo: "/agents/chargeback/tally.png" },
  vyapar: { name: "Vyapar", sub: "Billing", logo: "/agents/chargeback/vyapar.png" },
  gmail: { name: "Gmail", sub: "Email", logo: "/logos/brands/gmail.svg", logoKind: "icon" },
  outlook: { name: "Outlook", sub: "Email", logo: "/logos/brands/outlook.svg", logoKind: "icon" },
  // Consumer WhatsApp mark until a WhatsApp Business logo is supplied.
  whatsapp: { name: "WhatsApp Business", sub: "Chat", logo: "/logos/upi-apps/whatsapp-circle.svg", logoKind: "icon" },
  freshdesk: { name: "Freshdesk", sub: "Helpdesk", logo: "/agents/chargeback/freshdesk.png" },
  zendesk: { name: "Zendesk", sub: "Helpdesk", logo: "/agents/chargeback/zendesk.png" },
  intercom: { name: "Intercom", sub: "Customer support", logo: "/logos/brands/intercom.svg", logoKind: "tile" },
}

// The tools this agent relies on for online-order cases, matching "Connectors
// used" on the agent page. Pine Labs is always connected.
export const CASE_CONNECTORS: { id: "pinelabs" | ConnectorId; name: string; provides: string }[] = [
  { id: "pinelabs", name: "Pine Labs", provides: "Payments, settlements and order records" },
  { id: "dhl", name: "DHL", provides: "Proof of delivery and tracking" },
  { id: "zoho", name: "Zoho Books", provides: "Tax invoices" },
  { id: "intercom", name: "Intercom", provides: "Customer messages" },
]

export const ONBOARDING_STEPS: {
  name: string
  sub: string
  ids: ConnectorId[]
}[] = [
  {
    name: "Logistics",
    sub: "So I can find proof of delivery and tracking.",
    ids: ["dhl", "shiprocket", "shipprime", "bluedart"],
  },
  {
    name: "Invoice / accounting",
    sub: "So I can attach tax invoices.",
    ids: ["zoho", "quickbooks", "tally", "vyapar"],
  },
  {
    name: "Customer communication",
    sub: "So I can find messages from your customers.",
    ids: ["gmail", "outlook", "intercom", "whatsapp", "freshdesk", "zendesk"],
  },
]

export type EvidenceSource = "pinelabs" | ConnectorId | "none"

export type EvidenceItem = {
  name: string
  source: string
  logo: EvidenceSource
}

// Flow A: card-present case. Payment proof comes from Pine Labs; the invoice
// and a later customer chat come from connected tools.
export const CASE_STORE_KORAMANGALA = {
  id: "CB-24116",
  amount: "₹4,299",
  reason: "Transaction not recognised",
  due: "19 Oct",
  card: "Mastercard ending 3307",
  submittedLine: "CB-24116 · ₹4,299 · Submitted 9 Oct, 10 days before the deadline.",
  evidence: [
    { name: "Chargeslip: chip read, PIN verified", source: "Pine Labs terminal", logo: "pinelabs" },
    { name: "Transaction record: approved by issuer, approval code 731904", source: "Pine Labs", logo: "pinelabs" },
    { name: "Terminal and store details: terminal registered at the Koramangala store", source: "Pine Labs", logo: "pinelabs" },
    { name: "Settlement record: settled on 3 Oct", source: "Pine Labs", logo: "pinelabs" },
    { name: "Tax invoice INV-2024-8790 with the customer's mobile number", source: "Zoho Books", logo: "zoho" },
    { name: "Customer chat on 4 Oct asking about the warranty for this purchase", source: "Intercom", logo: "intercom" },
  ] satisfies EvidenceItem[],
}

// Demo merchant for the agent's sample cases. Electronics fits the scenarios
// well: high-ticket card payments in store, plus online orders that attract
// "Product not received" and "Not as described" disputes. GD Electronics is
// the default merchant profile. It has no logo yet, so cards fall back to its
// initial.
export const CHARGEBACK_DEMO_MERCHANT: { id: string; name: string; logo?: string } = {
  id: "gd-electronics",
  name: "GD Electronics",
}

// Flow B: online order where evidence needs connected tools.
export const CASE_APP_ORDER = {
  id: "CB-24117",
  amount: "₹3,499",
  reason: "Product not received",
  due: "16 Oct",
  order: "GD-48213",
  product: "Wireless earbuds",
  card: "Visa ending 4821",
  submittedLine: "CB-24117 · ₹3,499 · Submitted 9 Oct, 7 days before the deadline.",
  evidence: [
    { name: "Payment record and authorisation", source: "Pine Labs", logo: "pinelabs" },
    { name: "Order details and customer address", source: "Pine Labs order record", logo: "pinelabs" },
    { name: "Tax invoice INV-2024-8813", source: "Zoho Books", logo: "zoho" },
    { name: "Proof of delivery: 28 Sep, OTP verified, signed", source: "DHL", logo: "dhl" },
    { name: "Customer correspondence", source: "Not connected", logo: "none" },
  ] satisfies EvidenceItem[],
  customerEmail: {
    date: "30 Sep",
    quote: "Got the earbuds today. Can I exchange them for the black pair?",
  },
}

// Flow C: store case reviewed on request.
export const CASE_STORE_BANDRA = {
  id: "CB-24118",
  amount: "₹2,199",
  reason: "Transaction not recognised",
  due: "18 Oct",
  evidence: [
    { name: "Payment record and authorisation", source: "Pine Labs", logo: "pinelabs" },
    { name: "Signed chargeslip", source: "Pine Labs", logo: "pinelabs" },
    { name: "Terminal and store details · Bandra", source: "Pine Labs", logo: "pinelabs" },
  ] satisfies EvidenceItem[],
}

export type CaseTone = "red" | "amber" | "green"

export const OPEN_CASES: {
  id: string
  channel: string
  amount: string
  reason: string
  due: string
  tone: CaseTone
  status: string
}[] = [
  // Same three cases as the home banner, earliest deadline first.
  { id: "CB-24117", channel: "App", amount: "₹3,499", reason: "Product not received", due: "16 Oct", tone: "amber", status: "Collecting evidence" },
  { id: "CB-24118", channel: "Store · Bandra", amount: "₹2,199", reason: "Transaction not recognised", due: "18 Oct", tone: "green", status: "Ready to review" },
  { id: "CB-24116", channel: "Store · Koramangala", amount: "₹4,299", reason: "Transaction not recognised", due: "19 Oct", tone: "green", status: "Ready to approve" },
]

export const SEPTEMBER_INSIGHTS = {
  month: "September",
  total: 18,
  won: 12,
  lost: 4,
  pending: 2,
  wonValue: "₹41,860",
  lostValue: "₹9,450",
  pendingValue: "₹5,300",
  winRate: "75%",
  topLossReason: "Missing proof of delivery",
}

export function getMerchantSlug(merchantName: string) {
  return merchantName.toLowerCase().replace(/[^a-z0-9]+/g, "")
}

export function getRebuttalLetter(
  kind: "store" | "order",
  merchantName: string,
  includeCustomerEmail = true
) {
  // The letter is emailed from the merchant's connected Gmail to the Pine Labs
  // disputes desk, which files it with the issuing bank.
  const domain = `${getMerchantSlug(merchantName)}.com`
  const email = {
    from: `support@${domain}`,
    to: ["chargebacks@pinelabs.com"],
    cc: [`accounts@${domain}`],
  }

  if (kind === "store") {
    const c = CASE_STORE_KORAMANGALA
    return {
      caseLine: `${c.id} · ${c.amount} · ${c.card}`,
      preview: `${merchantName} disputes this chargeback. On 2 Oct the card was read by its chip at our Koramangala store and the cardholder entered the correct PIN…`,
      body: `${merchantName} disputes this chargeback. On 2 Oct the card was read by its chip at our Koramangala store and the cardholder entered the correct PIN. The issuer approved the transaction with approval code 731904. Tax invoice INV-2024-8790 was issued to the customer's registered mobile number, and on 4 Oct the customer contacted our support team about the warranty for this purchase. The signed chargeslip, transaction record, terminal details, settlement record, invoice and customer chat are attached. We request that the chargeback be reversed.`,
      attachments: [
        "Chargeslip",
        "Transaction record",
        "Terminal and store details",
        "Settlement record",
        "Tax invoice",
        "Customer chat",
      ],
      needsSignature: false,
      email,
    }
  }

  const c = CASE_APP_ORDER
  return {
    caseLine: `${c.id} · ${c.amount} · ${c.card}`,
    preview: `${merchantName} disputes this chargeback. The customer placed order ${c.order} on 24 Sep. The item was shipped through DHL and delivered to the registered address on 28 Sep…`,
    body: `${merchantName} disputes this chargeback. The customer placed order ${c.order} on 24 Sep. The item was shipped through DHL and delivered to the registered address on 28 Sep, with OTP verification and a signed proof of delivery.${includeCustomerEmail ? " On 30 Sep the customer emailed our support team asking to exchange the delivered item for a different size." : ""} Tax invoice INV-2024-8813 was issued for the order. We request that the chargeback be reversed.`,
    attachments: [
      "Payment record",
      "Order details",
      "Tax invoice",
      "Proof of delivery",
      ...(includeCustomerEmail ? ["Customer email"] : []),
    ],
    needsSignature: true,
    email,
  }
}
