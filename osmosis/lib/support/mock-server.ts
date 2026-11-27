import type {
  SupportBannerState,
  SupportChatRecord,
  SupportCheckResult,
  SupportDiagnosticResult,
  SupportTicketDraft,
  SupportTicketRecord,
} from "@/lib/support/types"

const globalSupportState = globalThis as typeof globalThis & {
  __osmosisSupportBannerStore?: Map<string, SupportBannerState>
  __osmosisSupportChats?: SupportChatRecord[]
  __osmosisSupportTickets?: SupportTicketRecord[]
}

const bannerStore =
  globalSupportState.__osmosisSupportBannerStore ??
  (globalSupportState.__osmosisSupportBannerStore = new Map())

const ticketStore =
  globalSupportState.__osmosisSupportTickets ??
  (globalSupportState.__osmosisSupportTickets = [])

const chatStore =
  globalSupportState.__osmosisSupportChats ??
  (globalSupportState.__osmosisSupportChats = [])

const MIN_SEEDED_SUPPORT_TICKET_COUNT = 30
type SeedTicketTemplate = {
  productId: string
  productLabel: string
  topicId: string
  topicLabel: string
  articleId: string
  issueTitle: string
  entityState: string
  entityType: NonNullable<SupportTicketRecord["entityType"]>
  devicePrefix: string | null
  diagnosticEligible: boolean
}

function getBannerState(key: { merchantId: string; productId: string; deviceId: string | null }): SupportBannerState {
  const storeKey = createBannerKey(key)
  return bannerStore.get(storeKey) ?? { closedBannerShown: false }
}

function setBannerState(
  key: { merchantId: string; productId: string; deviceId: string | null },
  state: SupportBannerState
) {
  bannerStore.set(createBannerKey(key), state)
  return state
}

function runMockHealthCheck(input: {
  productId: string
  articleId: string
  deviceId: string
}): SupportDiagnosticResult {
  const seed = hashString(`${input.productId}:${input.articleId}:${input.deviceId}`)
  const statusRoll = seed % 6
  const status = statusRoll <= 2 ? "success" : statusRoll <= 4 ? "degraded" : "failed"
  const checks: SupportCheckResult[] =
    status === "success"
      ? [
          {
            label: "Battery health",
            status: "pass",
            detail: "Battery charge and thermal levels are within the normal operating range.",
          },
          {
            label: "Screen responsiveness",
            status: "pass",
            detail: "Touch response and display refresh are behaving normally.",
          },
          {
            label: "Printer and receipt path",
            status: "pass",
            detail: "Printer head, paper path, and receipt feed checks completed successfully.",
          },
          {
            label: "Internet connectivity",
            status: "pass",
            detail: "The terminal reached the network gateway and payment services without delay.",
          },
        ]
      : status === "degraded"
        ? [
            {
              label: "Battery health",
              status: seed % 2 === 0 ? "warn" : "pass",
              detail:
                seed % 2 === 0
                  ? "Battery drain is higher than expected during active usage. Check charger and cable fitment."
                  : "Battery charge and thermal levels are within the normal operating range.",
            },
            {
              label: "Screen responsiveness",
              status: "pass",
              detail: "Touch response and display refresh are behaving normally.",
            },
            {
              label: "Printer and receipt path",
              status: seed % 3 === 0 ? "warn" : "pass",
              detail:
                seed % 3 === 0
                  ? "Receipt feed is slightly inconsistent. Verify paper roll alignment and printer latch."
                  : "Printer head, paper path, and receipt feed checks completed successfully.",
            },
            {
              label: "Internet connectivity",
              status: "warn",
              detail: "Network latency is elevated and packet loss was detected during the gateway check.",
            },
          ]
        : [
            {
              label: "Battery health",
              status: "warn",
              detail: "Battery voltage dipped during the test run. Keep the terminal on charge while troubleshooting.",
            },
            {
              label: "Screen responsiveness",
              status: seed % 2 === 0 ? "warn" : "pass",
              detail:
                seed % 2 === 0
                  ? "The screen woke slowly after the last restart. Reboot once more if the display stays blank."
                  : "Touch response and display refresh are behaving normally.",
            },
            {
              label: "Printer and receipt path",
              status: seed % 3 === 0 ? "warn" : "pass",
              detail:
                seed % 3 === 0
                  ? "Printer communication recovered, but the receipt path still needs a manual paper-roll check."
                  : "Printer head, paper path, and receipt feed checks completed successfully.",
            },
            {
              label: "Internet connectivity",
              status: "fail",
              detail: "The terminal could not reach the payment gateway. Internet connectivity failed validation.",
            },
          ]

  const stepsTried = [
    "Reviewed the guided troubleshooting steps in Support",
    "Ran inline device health check",
    status === "failed" ? "Confirmed gateway timeout from diagnostics" : "Validated connectivity path from diagnostics",
  ]

  return {
    runId: `diag-${seed.toString(36)}-${Date.now().toString(36)}`,
    status,
    summary:
      status === "success"
        ? "Device responded normally. You can retry the payment flow before raising a ticket."
        : status === "degraded"
          ? "The device is reachable, but network quality is unstable. Capture a ticket if the issue repeats."
          : "The device failed connectivity validation. Raise a request with diagnostics attached.",
    checks: checks.map((check) => ({ ...check })),
    stepsTried,
  }
}

function createMockSupportTicket(input: SupportTicketDraft) {
  ensureSeededTickets(input.merchantId, input.merchantName)

  const record: SupportTicketRecord = {
    ...input,
    id: `ticket-${Date.now().toString(36)}`,
    reference: `PL-${Math.abs(hashString(`${input.merchantId}:${input.issueTitle}:${Date.now()}`))
      .toString()
      .slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "open",
  }

  ticketStore.unshift(record)
  return record
}

function updateMockSupportTicket(reference: string, input: Partial<SupportTicketDraft>) {
  const existingIndex = ticketStore.findIndex((ticket) => ticket.reference === reference)

  if (existingIndex < 0) {
    return null
  }

  const existingTicket = ticketStore[existingIndex]
  const updatedTicket: SupportTicketRecord = {
    ...existingTicket,
    ...input,
    reference: existingTicket.reference,
    id: existingTicket.id,
    merchantId: input.merchantId ?? existingTicket.merchantId,
    merchantName: input.merchantName ?? existingTicket.merchantName,
    articleId: input.articleId === undefined ? existingTicket.articleId : input.articleId ?? null,
    deviceId: input.deviceId === undefined ? existingTicket.deviceId : input.deviceId ?? null,
    diagnosticRunId:
      input.diagnosticRunId === undefined ? existingTicket.diagnosticRunId : input.diagnosticRunId ?? null,
    stepsTried: Array.isArray(input.stepsTried) ? input.stepsTried : existingTicket.stepsTried,
    attachments: Array.isArray(input.attachments) ? input.attachments : existingTicket.attachments,
    entityType: input.entityType === undefined ? existingTicket.entityType : input.entityType ?? null,
    entityId: input.entityId === undefined ? existingTicket.entityId : input.entityId ?? null,
    entityState: input.entityState === undefined ? existingTicket.entityState : input.entityState ?? null,
    createdAt: existingTicket.createdAt,
    updatedAt: new Date().toISOString(),
    status: existingTicket.status,
  }

  ticketStore.splice(existingIndex, 1, updatedTicket)
  return normalizeTicketRecord(updatedTicket)
}

function listMockSupportTickets(merchantId?: string) {
  if (merchantId) {
    ensureSeededTickets(merchantId)
    ensureSeededChats(merchantId)
  }

  const tickets = merchantId ? ticketStore.filter((ticket) => ticket.merchantId === merchantId) : [...ticketStore]
  return tickets
    .map((ticket) => normalizeTicketRecord(ticket))
    .slice()
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
}

function upsertMockSupportChat(input: Omit<SupportChatRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
  ensureSeededChats(input.merchantId, input.merchantName)

  const now = new Date().toISOString()
  const existingIndex = input.id ? chatStore.findIndex((chat) => chat.id === input.id) : -1

  if (existingIndex >= 0) {
    const existing = chatStore[existingIndex]
    const updatedRecord: SupportChatRecord = {
      ...existing,
      ...input,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: now,
    }

    chatStore.splice(existingIndex, 1)
    chatStore.unshift(updatedRecord)
    return updatedRecord
  }

  const record: SupportChatRecord = {
    ...input,
    id: `chat-${Date.now().toString(36)}-${Math.abs(hashString(`${input.merchantId}:${input.title}:${now}`)).toString(36).slice(0, 4)}`,
    createdAt: now,
    updatedAt: now,
  }

  chatStore.unshift(record)
  return record
}

function listMockSupportChats(merchantId?: string) {
  if (merchantId) {
    ensureSeededChats(merchantId)
  }

  const chats = merchantId ? chatStore.filter((chat) => chat.merchantId === merchantId) : [...chatStore]
  return chats.slice().sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
}

function ensureSeededTickets(merchantId: string, merchantName = "Merchant") {
  const existingMerchantTickets = ticketStore.filter((ticket) => ticket.merchantId === merchantId)

  if (existingMerchantTickets.length >= MIN_SEEDED_SUPPORT_TICKET_COUNT) {
    return
  }

  const merchantSuffix = merchantId.replace(/[^0-9A-Z]/gi, "").slice(-4).toUpperCase() || "0001"
  const now = Date.now()
  const existingIds = new Set(existingMerchantTickets.map((ticket) => ticket.id))
  const existingReferences = new Set(existingMerchantTickets.map((ticket) => ticket.reference))
  const missingSeededTickets = createSeededSupportTickets({
    merchantId,
    merchantName,
    merchantSuffix,
    now,
  })
    .filter((ticket) => !existingIds.has(ticket.id) && !existingReferences.has(ticket.reference))
    .slice(0, MIN_SEEDED_SUPPORT_TICKET_COUNT - existingMerchantTickets.length)

  ticketStore.push(...missingSeededTickets)
}

function createSeededSupportTickets({
  merchantId,
  merchantName,
  merchantSuffix,
  now,
}: {
  merchantId: string
  merchantName: string
  merchantSuffix: string
  now: number
}) {
  const issueTemplates: SeedTicketTemplate[] = [
    {
      productId: "touch",
      productLabel: "Pine Touch",
      topicId: "terminal-and-hardware-issues",
      topicLabel: "Terminal & Hardware Issue",
      articleId: "pos-terminal-not-responding-during-a-transaction",
      issueTitle: "PoS terminal not responding during a transaction",
      entityState: "unresponsive",
      entityType: "device",
      devicePrefix: "TOU",
      diagnosticEligible: true,
    },
    {
      productId: "pine-checkout",
      productLabel: "Pine Checkout",
      topicId: "payment-acceptance",
      topicLabel: "Payment acceptance",
      articleId: "failed-transaction-what-to-do",
      issueTitle: "Failed transaction — what to do",
      entityState: "failed",
      entityType: "transaction",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "touch",
      productLabel: "Pine Touch",
      topicId: "settlements-and-mpr",
      topicLabel: "Settlements & MPR",
      articleId: "settlement-not-received-what-to-do",
      issueTitle: "Settlement not received — what to do",
      entityState: "missing",
      entityType: "settlement",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "upi",
      productLabel: "UPI",
      topicId: "upi-qr-and-collect",
      topicLabel: "UPI QR & Collect",
      articleId: "upi-qr-not-working",
      issueTitle: "UPI QR not working at checkout",
      entityState: "needs_attention",
      entityType: "transaction",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "voicepod",
      productLabel: "Pine VoicePod",
      topicId: "voicepod-and-soundbox",
      topicLabel: "VoicePod & Soundbox",
      articleId: "voicepod-not-announcing-payments",
      issueTitle: "VoicePod not announcing payments",
      entityState: "silent",
      entityType: "device",
      devicePrefix: "VOP",
      diagnosticEligible: true,
    },
    {
      productId: "growthhub",
      productLabel: "Pine GrowthHub",
      topicId: "reports-and-analytics",
      topicLabel: "Reports & Analytics",
      articleId: "report-download-failed",
      issueTitle: "Report download failed",
      entityState: "download_failed",
      entityType: "report",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "pine-checkout",
      productLabel: "Pine Checkout",
      topicId: "refunds-and-voids",
      topicLabel: "Refunds & Voids",
      articleId: "refund-not-processed",
      issueTitle: "Refund not processed",
      entityState: "pending",
      entityType: "transaction",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "touch",
      productLabel: "Pine Touch",
      topicId: "paper-roll-and-printer",
      topicLabel: "Paper Roll & Printer",
      articleId: "receipt-not-printing",
      issueTitle: "Receipt not printing",
      entityState: "printer_error",
      entityType: "device",
      devicePrefix: "TOU",
      diagnosticEligible: true,
    },
    {
      productId: "dcc",
      productLabel: "DCC",
      topicId: "dcc-and-forex",
      topicLabel: "DCC & Forex",
      articleId: "dcc-option-not-visible",
      issueTitle: "DCC option not visible",
      entityState: "not_available",
      entityType: "transaction",
      devicePrefix: null,
      diagnosticEligible: false,
    },
    {
      productId: "vas",
      productLabel: "VAS",
      topicId: "merchant-services",
      topicLabel: "Merchant Services",
      articleId: "vas-activation-pending",
      issueTitle: "VAS activation pending",
      entityState: "pending_activation",
      entityType: "report",
      devicePrefix: null,
      diagnosticEligible: false,
    },
  ]
  const priorities: SupportTicketRecord["priority"][] = ["urgent", "high", "medium", "low"]

  return Array.from({ length: MIN_SEEDED_SUPPORT_TICKET_COUNT }, (_, index): SupportTicketRecord => {
    const ticketNumber = index + 1
    const template = issueTemplates[index % issueTemplates.length]
    const status: SupportTicketRecord["status"] = index % 5 === 2 || index % 5 === 4 ? "closed" : "open"
    const createdHoursAgo = 6 + index * 8 + (index % 4) * 3
    const updatedHoursAgo =
      status === "closed"
        ? Math.max(2, createdHoursAgo - (index % 6 + 2) * 5)
        : Math.max(1, (index % 10) + 1)
    const reference = `PL-${merchantSuffix}${String(ticketNumber).padStart(2, "0")}`
    const deviceId = template.devicePrefix
      ? `${template.devicePrefix}-${merchantSuffix}-${String((index % 4) + 1).padStart(2, "0")}`
      : null

    return {
      id: `seed-ticket-${merchantSuffix}-${String(ticketNumber).padStart(2, "0")}`,
      reference,
      merchantId,
      merchantName,
      productId: template.productId,
      productLabel: template.productLabel,
      topicId: template.topicId,
      topicLabel: template.topicLabel,
      articleId: template.articleId,
      issueTitle: template.issueTitle,
      deviceId,
      diagnosticRunId:
        template.diagnosticEligible && index % 3 !== 1
          ? `diag-seeded-${merchantSuffix.toLowerCase()}-${String(ticketNumber).padStart(2, "0")}`
          : null,
      stepsTried: [
        "Reviewed support guidance for the selected topic",
        "Followed the recommended troubleshooting steps",
        ...(template.diagnosticEligible ? ["Ran inline device health check"] : []),
      ],
      priority: priorities[index % priorities.length],
      notes: status === "closed" ? "Issue resolved after support follow-up." : "",
      attachments: [],
      entityType: template.entityType,
      entityId: createSeededTicketEntityId(template.entityType, merchantSuffix, ticketNumber, deviceId),
      entityState: template.entityState,
      createdAt: new Date(now - 1000 * 60 * 60 * createdHoursAgo).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * updatedHoursAgo).toISOString(),
      status,
    }
  })
}

function createSeededTicketEntityId(
  entityType: SupportTicketRecord["entityType"],
  merchantSuffix: string,
  ticketNumber: number,
  deviceId: string | null
) {
  if (entityType === "device") {
    return deviceId
  }

  if (entityType === "settlement") {
    return `set-${merchantSuffix.toLowerCase()}-${String(100 + ticketNumber)}`
  }

  if (entityType === "report") {
    return `rpt-${merchantSuffix.toLowerCase()}-${String(200 + ticketNumber)}`
  }

  return `txn-${merchantSuffix.toLowerCase()}-${String(3000 + ticketNumber)}`
}

function ensureSeededChats(merchantId: string, merchantName = "Merchant") {
  if (chatStore.some((chat) => chat.merchantId === merchantId)) {
    return
  }

  ensureSeededTickets(merchantId, merchantName)

  const merchantSuffix = merchantId.replace(/[^0-9A-Z]/gi, "").slice(-4).toUpperCase() || "0001"
  const now = Date.now()

  const seededChats: SupportChatRecord[] = [
    {
      id: `seed-chat-${merchantSuffix}-1`,
      merchantId,
      merchantName,
      flow: "context",
      entryType: "faq",
      title: "Failed transaction — what to do",
      productId: "pine-checkout",
      productLabel: "Pine Checkout",
      topicId: "payment-acceptance",
      topicLabel: "Payment acceptance",
      articleId: "failed-transaction-what-to-do",
      status: "resolved",
      ticketReference: null,
      lastMessage: "Marked as solved after reviewing the payment acceptance steps.",
      snapshot: {
        context: {
          routeContext: {
            page: "home",
            product: "pine_checkout",
            topic: "payment-acceptance",
            faq: "failed-transaction-what-to-do",
          },
          entryLabel: "Failed transaction — what to do",
          articleId: "failed-transaction-what-to-do",
          feedback: "solved",
        },
      },
      createdAt: new Date(now - 1000 * 60 * 60 * 18).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 75).toISOString(),
    },
    {
      id: `seed-chat-${merchantSuffix}-2`,
      merchantId,
      merchantName,
      flow: "terminal",
      entryType: "terminal",
      title: "Touch terminal not responding",
      productId: "touch",
      productLabel: "Pine Touch",
      topicId: "terminal-and-hardware-issues",
      topicLabel: "Terminal & Hardware Issue",
      articleId: "pos-terminal-not-responding-during-a-transaction",
      status: "ticket_raised",
      ticketReference: `PL-${merchantSuffix}01`,
      lastMessage: "Ticket raised after device health check showed connectivity issues.",
      snapshot: {
        terminal: {
          routeContext: {
            page: "home",
            product: "offline_device",
            topic: "terminal-and-hardware-issues",
            faq: "pos-terminal-not-responding-during-a-transaction",
            device_model: "touch",
            device_id: `TOU-${merchantSuffix}-02`,
          },
          entryLabel: "Terminal issues",
          deviceId: `TOU-${merchantSuffix}-02`,
          issueKey: "device_not_responding",
          articleId: "pos-terminal-not-responding-during-a-transaction",
          healthCheckState: "completed",
          latestDiagnostic: {
            runId: "diag-seeded-touch",
            status: "failed",
            summary: "The device failed connectivity validation. Raise a request with diagnostics attached.",
            checks: [
              {
                label: "Network reachability",
                status: "fail",
                detail: "Gateway did not respond within the expected timeout.",
              },
              {
                label: "SIM and carrier state",
                status: "warn",
                detail: "Carrier session is intermittent. Manual verification is recommended.",
              },
              {
                label: "App heartbeat",
                status: "warn",
                detail: "Payment app heartbeat is stale after the last reboot.",
              },
            ],
            stepsTried: [
              "Reviewed the guided troubleshooting steps in Support",
              "Ran inline device health check",
              "Confirmed gateway timeout from diagnostics",
            ],
          },
          resolutionState: "unresolved",
          feedback: "not_solved",
        },
      },
      createdAt: new Date(now - 1000 * 60 * 60 * 28).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 42).toISOString(),
    },
  ]

  chatStore.push(...seededChats)
}

function createBannerKey(input: { merchantId: string; productId: string; deviceId: string | null }) {
  return `${input.merchantId}:${input.productId}:${input.deviceId ?? "no-device"}`
}

function hashString(value: string) {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index)
    hash |= 0
  }
  return Math.abs(hash)
}

function normalizeTicketRecord(ticket: SupportTicketRecord) {
  return {
    ...ticket,
    attachments: Array.isArray(ticket.attachments) ? ticket.attachments : [],
  }
}

export {
  createMockSupportTicket,
  getBannerState,
  listMockSupportChats,
  listMockSupportTickets,
  runMockHealthCheck,
  setBannerState,
  updateMockSupportTicket,
  upsertMockSupportChat,
}
