// Sample settlements for the Settlements list and detail pages ("Pine one
// Settlements" Figma). Illustrative prototype data, not live records.

export type SettlementType = "on-demand" | "same-day" | "t1"
export type SettlementStatus = "Initiated" | "Settled" | "Failed"

export type Settlement = {
  id: string
  count: number
  countLabel: "transactions" | "payments"
  type: SettlementType
  status: SettlementStatus
  utr?: string
  gross: number
  recoveries: number
  deductions: number
  /** Manual corrections from earlier settlements; most settlements have none. */
  adjustments?: number
  net: number
  bank: string
  batchId: string
  date?: [string, string]
  initiated: [string, string]
  copyId?: boolean
}

export const SETTLEMENTS: Settlement[] = [
  { id: "6876347862389", count: 123, countLabel: "transactions", type: "on-demand", status: "Initiated", gross: 15000, recoveries: 0, deductions: 1000, net: 14000, bank: "HDFC bank, xx4989", batchId: "B-20260818-001", initiated: ["18 Aug 2026", "08:10 PM"] },
  { id: "6876347862384", count: 123, countLabel: "transactions", type: "same-day", status: "Settled", utr: "6876347862384", gross: 10000, recoveries: 0, deductions: 1000, net: 9000, bank: "HDFC bank, xx4989", date: ["18 Aug 2026", "9:30 PM"], batchId: "B-20260818-002", initiated: ["18 Aug 2026", "06:00 PM"], copyId: true },
  { id: "6876347862390", count: 123, countLabel: "transactions", type: "same-day", status: "Failed", gross: 20000, recoveries: 0, deductions: 1000, net: 19000, bank: "ICICI bank, xx2210", date: ["18 Aug 2026", "9:30 PM"], batchId: "B-20260818-003", initiated: ["18 Aug 2026", "06:00 PM"] },
  // Deductions equal the gross amount, so nothing is paid out but the
  // settlement still counts as settled.
  { id: "6876347862391", count: 123, countLabel: "payments", type: "t1", status: "Settled", gross: 18000, recoveries: 0, deductions: 18000, net: 0, bank: "HDFC bank, xx4989", date: ["20 Aug 2026", "3:00 PM"], batchId: "B-20260819-004", initiated: ["19 Aug 2026", "11:00 PM"] },
  { id: "6876347862392", count: 123, countLabel: "transactions", type: "t1", status: "Settled", utr: "6876347862384", gross: 25000, recoveries: 0, deductions: 1000, net: 24000, bank: "Axis bank, xx7312", date: ["21 Aug 2026", "1:00 PM"], batchId: "B-20260820-005", initiated: ["20 Aug 2026", "11:00 PM"] },
  { id: "6876347862393", count: 123, countLabel: "transactions", type: "t1", status: "Failed", gross: 30000, recoveries: 0, deductions: 1000, net: 29000, bank: "HDFC bank, xx4989", date: ["19 Aug 2026", "2:45 PM"], batchId: "B-20260818-006", initiated: ["18 Aug 2026", "11:00 PM"] },
  { id: "6876347862394", count: 123, countLabel: "transactions", type: "t1", status: "Settled", utr: "6876347862384", gross: 12000, recoveries: 0, deductions: 1000, net: 11000, bank: "HDFC bank, xx4989", date: ["17 Aug 2026", "11:15 AM"], batchId: "B-20260816-007", initiated: ["16 Aug 2026", "11:00 PM"] },
  { id: "6876347862371", count: 98, countLabel: "transactions", type: "t1", status: "Settled", utr: "6876347862371", gross: 9400, recoveries: 0, deductions: 600, net: 8800, bank: "ICICI bank, xx2210", date: ["16 Aug 2026", "11:15 AM"], batchId: "B-20260815-008", initiated: ["15 Aug 2026", "11:00 PM"] },
  { id: "6876347862366", count: 142, countLabel: "transactions", type: "same-day", status: "Settled", utr: "6876347862366", gross: 21600, recoveries: 0, deductions: 1200, net: 20400, bank: "HDFC bank, xx4989", date: ["15 Aug 2026", "9:30 PM"], batchId: "B-20260815-009", initiated: ["15 Aug 2026", "06:00 PM"] },
  // The settlement drawn in the detail design. Net payout is gross less
  // recoveries, deductions and adjustments.
  { id: "6876347862395", count: 100, countLabel: "transactions", type: "on-demand", status: "Settled", utr: "76473646374767346", gross: 244234, recoveries: 18450, deductions: 5826, adjustments: 1520, net: 218438, bank: "HDFC bank, xx4989", date: ["10 Aug 2026", "4:10 PM"], batchId: "B-20260810-010", initiated: ["10 Aug 2026", "03:00 PM"] },
]

/** Line items behind the recoveries and deductions in the breakdown panel. */
export function getBreakdown(settlement: Settlement) {
  const recoveryChargebacks = Math.round(settlement.recoveries * 0.7)
  const mdr = Math.round(settlement.deductions / 1.18)
  return {
    recoveries: [
      { label: "Chargeback recoveries", value: recoveryChargebacks },
      { label: "Refund recoveries", value: settlement.recoveries - recoveryChargebacks },
    ].filter((item) => item.value > 0),
    deductions: [
      { label: "MDR", value: mdr },
      { label: "GST on MDR (18%)", value: settlement.deductions - mdr },
    ].filter((item) => item.value > 0),
  }
}

export function getSettlement(id: string) {
  return SETTLEMENTS.find((settlement) => settlement.id === id)
}

export type SettlementTransaction = {
  id: string
  date: string
  time: string
  store: string
  address: string
  mode: "UPI" | "Card" | "Net banking"
  modeDetail: string
  amount: number
  /** MDR charged on the transaction, as a percentage. */
  mdrRate: number
  deduction: number
  payout: number
}

const STORES = ["Noida Kiosk", "Sector 35", "Sector 21", "Sector 27", "Sector 10", "Sector 15", "Sector 12", "Sector 32", "Sector 18", "Sector 62"]
const MODES: [SettlementTransaction["mode"], string][] = [
  ["UPI", "HDFC"],
  ["Card", "VISA"],
  ["Card", "Mastercard"],
  ["Card", "Rupay"],
  ["Net banking", "HDFC"],
  ["Net banking", "Axis"],
  ["UPI", "HDFC"],
  ["UPI", "Axis"],
  ["UPI", "Kotak"],
  ["UPI", "Axis"],
]
const MDR_RATES = [0.3, 1.8, 1.9, 0.4, 1.2, 1.2, 0.3, 0.3, 0.3, 0.3]
const TIMES = ["10:10 PM", "9:30 PM", "3:00 PM", "1:00 PM", "2:45 PM", "4:30 PM", "11:15 AM", "8:00 AM", "6:20 PM", "12:05 PM"]
const AMOUNTS = [12500, 22500, 20000, 40000, 30000, 17500, 35000, 27500, 8400, 14200]
const DEDUCTIONS = [11000, 15750, 10200, 13300, 9500, 14850, 8750, 16400, 2100, 3550]

/** The transactions included in a settlement, generated deterministically. */
export function getSettlementTransactions(settlement: Settlement): SettlementTransaction[] {
  const seed = Number(settlement.id.slice(-3))
  return Array.from({ length: settlement.count }, (_, index) => {
    const k = (index + seed) % 10
    const [mode, modeDetail] = MODES[k]
    return {
      id: String(1525039333 + ((index * 3 + seed) % 997)),
      date: `${16 + (index % 10)} Aug 2026`,
      time: TIMES[k],
      store: `PineLabs - ${STORES[k]}`,
      address: "PineLabs, Candor TechSpace, Noida Sector 62",
      mode,
      modeDetail,
      amount: AMOUNTS[k],
      mdrRate: MDR_RATES[k],
      deduction: DEDUCTIONS[k],
      payout: AMOUNTS[k],
    }
  })
}

export function formatRupees(value: number) {
  return `₹ ${value.toLocaleString("en-IN")}`
}
