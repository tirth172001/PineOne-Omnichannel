"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { useSearchParams } from "next/navigation"
import {
  ArrowsClockwise,
  Bank,
  CaretLeft,
  CaretRight,
  ContactlessPayment,
  CreditCard,
  CurrencyInr,
  FunnelSimple,
  MagnifyingGlass,
  Upi,
  Wallet,
  X,
} from "@/lib/reicon"
import type { Icon } from "@/lib/reicon"
import { BankMark, PaymentProviderMark } from "@/components/ui/brand-mark"

import {
  DateAndTimeSelector,
  type DateAndTimeRange,
} from "@/components/support/date-and-time-selector"
import { MobileBottomNav, MobileSectionChrome } from "@/components/home/mobile-app-shell"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { GuideContextRegistrar } from "@/components/guide/guide-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Field, FieldLabel } from "@/components/ui/field"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

type PaymentsTab = "transactions" | "settlements" | "refunds"
type TransactionStatus = "all" | "success" | "pending" | "failed" | "cancelled" | "session-expired" | "user-cancelled"

type PaymentRow = {
  id: string
  primary: string
  secondary: string
  amount: string
  status: string
  method: string
  timestamp: string
}

type TransactionRow = {
  id: string
  createdAt: string
  store: string
  amount: number
  paymentMode: string
  /** UPI app, bank or wallet the customer paid with, when known. */
  paymentProvider?: string
  transactionMode: TransactionModeFilterValue
  zone: ZoneFilterValue
  batchStatus: BatchStatusFilterValue
  status: Exclude<TransactionStatus, "all">
  deviceId: string
  tid: string
  posId: string
  customer: string
}

type PaymentTabConfig = {
  value: PaymentsTab
  label: string
  title: string
  description: string
  icon: Icon
  metrics: Array<{ label: string; value: string }>
  rows: PaymentRow[]
}

const TRANSACTIONS_PAGE_SIZE = 10
const TRANSACTION_MODE_FILTER_OPTIONS = [
  { value: "dcc", label: "DCC" },
  { value: "emi", label: "EMI" },
  { value: "rewards", label: "Rewards" },
  { value: "pinexpert", label: "PineXpert" },
] as const
const ZONE_FILTER_OPTIONS = [
  { value: "north", label: "North" },
  { value: "west", label: "West" },
  { value: "east", label: "East" },
  { value: "south", label: "South" },
] as const
const BATCH_STATUS_FILTER_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
] as const
const DATE_RANGE_PRESET_OPTIONS = [
  { value: "custom", label: "Custom" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this-week", label: "This week" },
  { value: "this-month", label: "This month" },
] as const
type TransactionModeFilterValue = (typeof TRANSACTION_MODE_FILTER_OPTIONS)[number]["value"]
type ZoneFilterValue = (typeof ZONE_FILTER_OPTIONS)[number]["value"]
type BatchStatusFilterValue = (typeof BATCH_STATUS_FILTER_OPTIONS)[number]["value"]
type DateRangePreset = (typeof DATE_RANGE_PRESET_OPTIONS)[number]["value"]
const DEFAULT_DATE_RANGE_PRESET: DateRangePreset = "today"

type MoreTransactionFilters = {
  transactionModes: TransactionModeFilterValue[]
  zones: ZoneFilterValue[]
  batchStatuses: BatchStatusFilterValue[]
}

const transactionStatuses: Array<{ value: TransactionStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "success", label: "Success" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "session-expired", label: "Session Expired" },
  { value: "user-cancelled", label: "User Cancelled" },
]

const transactionRows = createDummyTransactions()
const storeOptions = getUniqueOptions(transactionRows.map((row) => row.store))
const paymentModeOptions = getUniqueOptions(transactionRows.map((row) => row.paymentMode))
const deviceIdOptions = getUniqueOptions(transactionRows.map((row) => row.deviceId))
const statusOptions = transactionStatuses.filter((status) => status.value !== "all")

const paymentTabs: PaymentTabConfig[] = [
  {
    value: "transactions",
    label: "Transactions",
    title: "Transactions",
    description: "Recent payment attempts across cards, UPI, and contactless devices.",
    icon: CreditCard,
    metrics: [
      { label: "Total", value: String(transactionRows.length) },
      { label: "Successful", value: String(transactionRows.filter((row) => row.status === "success").length) },
      { label: "Failed", value: String(transactionRows.filter((row) => row.status === "failed").length) },
    ],
    rows: [],
  },
  {
    value: "settlements",
    label: "Settlements",
    title: "Settlements",
    description: "Settlement batches, bank credits, and reconciliation status.",
    icon: Bank,
    metrics: [
      { label: "Settled", value: "₹65,000" },
      { label: "Deductions", value: "₹9,000" },
      { label: "On hold", value: "₹500" },
    ],
    rows: [
      {
        id: "SET-7812",
        primary: "Daily settlement",
        secondary: "HDFC Bank",
        amount: "₹48,320.00",
        status: "Settled",
        method: "NEFT",
        timestamp: "11 May 26, 11:42 am",
      },
      {
        id: "SET-7808",
        primary: "Weekend batch",
        secondary: "Axis Bank",
        amount: "₹16,680.00",
        status: "Processing",
        method: "IMPS",
        timestamp: "10 May 26, 5:15 pm",
      },
      {
        id: "SET-7799",
        primary: "Adjustment hold",
        secondary: "HDFC Bank",
        amount: "₹500.00",
        status: "On hold",
        method: "Review",
        timestamp: "09 May 26, 9:10 am",
      },
    ],
  },
  {
    value: "refunds",
    label: "Refunds",
    title: "Refunds",
    description: "Refund requests, aging, and processed refund amounts.",
    icon: ArrowsClockwise,
    metrics: [
      { label: "Refunds", value: "2" },
      { label: "Processed", value: "₹12.00" },
      { label: "Pending", value: "₹0.00" },
    ],
    rows: [
      {
        id: "REF-1024",
        primary: "Customer refund",
        secondary: "PRABHAT",
        amount: "₹11.00",
        status: "Processed",
        method: "UPI",
        timestamp: "10 May 26, 4:05 pm",
      },
      {
        id: "REF-1021",
        primary: "Partial reversal",
        secondary: "PAYMENT SK",
        amount: "₹1.00",
        status: "Processed",
        method: "Card",
        timestamp: "08 May 26, 2:18 pm",
      },
      {
        id: "REF-1019",
        primary: "Refund audit",
        secondary: "7D review",
        amount: "₹12.00",
        status: "Closed",
        method: "Report",
        timestamp: "07 May 26, 10:30 am",
      },
    ],
  },
]

function PaymentsExperience() {
  // ?tab=refunds opens Refunds; the phone tab bar links here with it.
  const requestedTab = useSearchParams().get("tab")
  const tabFromUrl = (tab: string | null): PaymentsTab =>
    tab === "refunds" || tab === "settlements" ? tab : "transactions"
  const [activeTab, setActiveTab] = React.useState<PaymentsTab>(() => tabFromUrl(requestedTab))
  const [syncedTab, setSyncedTab] = React.useState(requestedTab)
  if (requestedTab !== syncedTab) {
    setSyncedTab(requestedTab)
    setActiveTab(tabFromUrl(requestedTab))
  }
  const activeConfig = paymentTabs.find((tab) => tab.value === activeTab) ?? paymentTabs[0]

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card pb-32 lg:px-6 lg:pt-4 lg:pb-0">
      <GuideContextRegistrar context={{ surface: `payments-${activeTab}` as "payments-transactions" | "payments-settlements" | "payments-refunds", source: "fab", focus: "business" }} />
      <div className="-mb-4 shrink-0 lg:hidden">
        <MobileSectionChrome section="payments" />
      </div>
      <MobileBottomNav active="payments" />
      <header className="hidden shrink-0 flex-col gap-4 pt-2 lg:flex">
        <PageBreadcrumbs
          items={[
            { label: "Payments" },
            { label: activeConfig.label },
          ]}
        />
        <h1 className="text-[24px] font-medium leading-8 text-[#171d1b]">Payments</h1>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as PaymentsTab)} className="-mx-4 gap-0 sm:-mx-6">
          <TabsList variant="line" className="w-full max-w-full justify-start gap-6 overflow-x-auto px-4 sm:px-6">
            {paymentTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                variant="line"
                className="shrink-0 text-sm font-medium"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden px-4 lg:px-0">
        {activeTab === "transactions" ? (
          <TransactionsPanel />
        ) : (
          <PaymentTabPanel config={activeConfig} />
        )}
      </div>
    </div>
  )
}

function TransactionsPanel() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [activeDateRangePreset, setActiveDateRangePreset] =
    React.useState<DateRangePreset>(DEFAULT_DATE_RANGE_PRESET)
  const [dateTimeRange, setDateTimeRange] = React.useState<DateAndTimeRange>(() =>
    getDateRangePresetValue(DEFAULT_DATE_RANGE_PRESET)
  )
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = React.useState(false)
  const [moreFilters, setMoreFilters] = React.useState<MoreTransactionFilters>(() =>
    createEmptyMoreTransactionFilters()
  )
  const [draftMoreFilters, setDraftMoreFilters] = React.useState<MoreTransactionFilters>(() =>
    createEmptyMoreTransactionFilters()
  )
  const [storeFilter, setStoreFilter] = React.useState("all")
  const [paymentModeFilter, setPaymentModeFilter] = React.useState("all")
  const [deviceIdFilter, setDeviceIdFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState<TransactionStatus>("all")
  const [currentPage, setCurrentPage] = React.useState(1)

  const filteredRows = React.useMemo(
    () =>
      transactionRows.filter((row) => {
        const normalizedQuery = searchQuery.trim().toLowerCase()

        if (normalizedQuery) {
          const searchableIds = [row.tid, row.posId, row.deviceId]

          if (!searchableIds.some((value) => value.toLowerCase().includes(normalizedQuery))) {
            return false
          }
        }

        if (!isTransactionWithinDateTimeRange(row, dateTimeRange)) {
          return false
        }

        if (!matchesSelectedFilter(row.transactionMode, moreFilters.transactionModes)) {
          return false
        }

        if (!matchesSelectedFilter(row.zone, moreFilters.zones)) {
          return false
        }

        if (!matchesSelectedFilter(row.batchStatus, moreFilters.batchStatuses)) {
          return false
        }

        if (storeFilter !== "all" && row.store !== storeFilter) {
          return false
        }

        if (paymentModeFilter !== "all" && row.paymentMode !== paymentModeFilter) {
          return false
        }

        if (deviceIdFilter !== "all" && row.deviceId !== deviceIdFilter) {
          return false
        }

        if (statusFilter !== "all" && row.status !== statusFilter) {
          return false
        }

        return true
      }),
    [
      dateTimeRange,
      deviceIdFilter,
      moreFilters,
      paymentModeFilter,
      searchQuery,
      statusFilter,
      storeFilter,
    ]
  )
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / TRANSACTIONS_PAGE_SIZE))
  const activePage = Math.min(currentPage, totalPages)
  const pageStartIndex = (activePage - 1) * TRANSACTIONS_PAGE_SIZE
  const paginatedRows = filteredRows.slice(pageStartIndex, pageStartIndex + TRANSACTIONS_PAGE_SIZE)
  const rangeStart = filteredRows.length > 0 ? pageStartIndex + 1 : 0
  const rangeEnd = Math.min(pageStartIndex + paginatedRows.length, filteredRows.length)
  React.useEffect(() => {
    setCurrentPage(1)
  }, [
    dateTimeRange.from,
    dateTimeRange.to,
    deviceIdFilter,
    moreFilters,
    paymentModeFilter,
    searchQuery,
    statusFilter,
    storeFilter,
  ])

  function clearFilters() {
    setSearchQuery("")
    setActiveDateRangePreset(DEFAULT_DATE_RANGE_PRESET)
    setDateTimeRange(getDateRangePresetValue(DEFAULT_DATE_RANGE_PRESET))
    setStoreFilter("all")
    setPaymentModeFilter("all")
    setDeviceIdFilter("all")
    setStatusFilter("all")
    setMoreFilters(createEmptyMoreTransactionFilters())
    setDraftMoreFilters(createEmptyMoreTransactionFilters())
  }

  function openMoreFilters() {
    setDraftMoreFilters(cloneMoreTransactionFilters(moreFilters))
    setIsMoreFiltersOpen(true)
  }

  function resetMoreFilters() {
    setDraftMoreFilters(createEmptyMoreTransactionFilters())
  }

  function applyMoreFilters() {
    setMoreFilters(cloneMoreTransactionFilters(draftMoreFilters))
    setIsMoreFiltersOpen(false)
  }

  function updateDateRangePreset(preset: DateRangePreset) {
    setActiveDateRangePreset(preset)

    if (preset !== "custom") {
      setDateTimeRange(getDateRangePresetValue(preset))
    }
  }

  function updateDateTimeRange(nextDateTimeRange: DateAndTimeRange) {
    setActiveDateRangePreset("custom")
    setDateTimeRange(nextDateTimeRange)
  }

  return (
    <Card className="flex h-full min-h-0 flex-col gap-0 overflow-hidden rounded-none border-none bg-card p-0 ring-0 shadow-none">
      <CardContent className="min-h-0 flex-1 overflow-y-auto px-0 pb-4 pt-2 sm:pb-6">
        <div className="mb-4">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end gap-3">
              <InputGroup className="w-full bg-white sm:w-[360px] sm:flex-none">
                <InputGroupAddon align="inline-start">
                  <MagnifyingGlass />
                </InputGroupAddon>
                <InputGroupInput
                  value={searchQuery}
                  placeholder="Search by TID, POS ID, Device ID"
                  aria-label="Search by TID, POS ID, Device ID"
                  className="text-sm"
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </InputGroup>
              <FilterSelect
                label="Stores"
                value={storeFilter}
                options={storeOptions}
                className="min-w-[140px] flex-1"
                onValueChange={setStoreFilter}
              />
              <FilterSelect
                label="Payment modes"
                value={paymentModeFilter}
                options={paymentModeOptions}
                className="min-w-[160px] flex-1"
                onValueChange={setPaymentModeFilter}
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                options={statusOptions}
                className="min-w-[140px] flex-1"
                onValueChange={(value) => setStatusFilter(value as TransactionStatus)}
              />
              <FilterSelect
                label="Device ID"
                value={deviceIdFilter}
                options={deviceIdOptions}
                className="min-w-[140px] flex-1"
                onValueChange={setDeviceIdFilter}
              />
              <Button
                type="button"
                variant="outline"
                className="h-8 w-full justify-start bg-white px-2.5 font-medium sm:w-[180px] sm:flex-none"
                aria-haspopup="dialog"
                aria-expanded={isMoreFiltersOpen}
                onClick={openMoreFilters}
              >
                <FunnelSimple data-icon="inline-start" />
                More filters
              </Button>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <DateRangePresetSelect
                value={activeDateRangePreset}
                onValueChange={updateDateRangePreset}
              />
              <div className="min-w-0 flex-none">
                <DateAndTimeSelector
                  idPrefix="payment-transaction"
                  value={dateTimeRange}
                  onValueChange={updateDateTimeRange}
                  className="lg:justify-start"
                />
              </div>
              <Button type="button" variant="ghost" size="sm" className="ml-auto h-8 rounded-full px-3" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        </div>

        <MoreFiltersCurtain
          open={isMoreFiltersOpen}
          value={draftMoreFilters}
          onValueChange={setDraftMoreFilters}
          onReset={resetMoreFilters}
          onApply={applyMoreFilters}
          onClose={() => setIsMoreFiltersOpen(false)}
        />

        <div className="overflow-hidden rounded-[12px] border border-accent bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#fbfbf9] text-xs font-medium uppercase tracking-[0.04em] text-[#717971]">
                <tr className="border-b border-accent">
                  <th scope="col" className="px-4 py-3 font-medium">Transaction ID</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date and time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Store</th>
                  <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                  <th scope="col" className="px-4 py-3 font-medium">Mode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Device ID</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">TID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-accent">
                {paginatedRows.length > 0 ? (
                  paginatedRows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-[#f8fbf4]">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">{row.id}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatTransactionDateTime(row.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-foreground">{row.store}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">{formatCurrency(row.amount)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        <PaymentModeCell mode={row.paymentMode} provider={row.paymentProvider} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{row.deviceId}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <TransactionStatusBadge status={row.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{row.tid}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No transactions match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {rangeStart}-{rangeEnd} of {filteredRows.length} transactions
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Previous page"
              disabled={activePage <= 1}
              onClick={() => setCurrentPage(Math.max(1, activePage - 1))}
            >
              <CaretLeft />
            </Button>
            <span className="min-w-24 text-center text-sm font-medium">
              Page {activePage} of {totalPages}
            </span>
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Next page"
              disabled={activePage >= totalPages}
              onClick={() => setCurrentPage(Math.min(totalPages, activePage + 1))}
            >
              <CaretRight />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function MoreFiltersCurtain({
  open,
  value,
  onValueChange,
  onReset,
  onApply,
  onClose,
}: {
  open: boolean
  value: MoreTransactionFilters
  onValueChange: (value: MoreTransactionFilters) => void
  onReset: () => void
  onApply: () => void
  onClose: () => void
}) {
  const isAllSelected = areAllMoreFiltersSelected(value)

  function updateAll(checked: boolean) {
    onValueChange(checked ? getAllMoreTransactionFilters() : createEmptyMoreTransactionFilters())
  }

  function updateFilterGroup<Key extends keyof MoreTransactionFilters>(
    key: Key,
    nextValues: MoreTransactionFilters[Key]
  ) {
    onValueChange({
      ...value,
      [key]: nextValues,
    })
  }

  return (
    <Dialog.Root open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Dialog.Popup
          initialFocus={false}
          className="fixed inset-y-0 right-0 z-50 flex w-[min(720px,calc(100vw-24px))] max-w-full flex-col overflow-hidden bg-card text-card-foreground shadow-2xl duration-150 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-4 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border/70 bg-muted/40 px-6 py-5">
            <Dialog.Title className="text-xl font-semibold leading-7 text-foreground">
              More filters
            </Dialog.Title>
            <Dialog.Close
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-foreground transition-colors hover:bg-muted"
              aria-label="Close more filters"
            >
              <X />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <FilterCheckboxRow
              label="Select all"
              checked={isAllSelected}
              onCheckedChange={updateAll}
            />

            <div className="mt-6 grid gap-8 border-t border-border/70 pt-6 md:grid-cols-3">
              <FilterCheckboxGroup
                title="Transactions modes"
                values={value.transactionModes}
                options={TRANSACTION_MODE_FILTER_OPTIONS}
                allLabel="Select all"
                onValuesChange={(nextValues) => updateFilterGroup("transactionModes", nextValues)}
              />
              <FilterCheckboxGroup
                title="Zones"
                values={value.zones}
                options={ZONE_FILTER_OPTIONS}
                allLabel="Select all"
                onValuesChange={(nextValues) => updateFilterGroup("zones", nextValues)}
              />
              <FilterCheckboxGroup
                title="Batch status"
                values={value.batchStatuses}
                options={BATCH_STATUS_FILTER_OPTIONS}
                onValuesChange={(nextValues) => updateFilterGroup("batchStatuses", nextValues)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/70 px-6 py-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11 rounded-full px-10" onClick={onReset}>
              Reset
            </Button>
            <Button type="button" className="h-11 rounded-full px-10" onClick={onApply}>
              Apply
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function FilterCheckboxGroup<Value extends string>({
  title,
  values,
  options,
  allLabel,
  onValuesChange,
}: {
  title: string
  values: Value[]
  options: readonly { value: Value; label: string }[]
  allLabel?: string
  onValuesChange: (values: Value[]) => void
}) {
  const isEveryOptionSelected = values.length === options.length

  function updateAll(checked: boolean) {
    onValuesChange(checked ? options.map((option) => option.value) : [])
  }

  function updateOption(optionValue: Value, checked: boolean) {
    if (checked) {
      onValuesChange(values.includes(optionValue) ? values : [...values, optionValue])
      return
    }

    onValuesChange(values.filter((value) => value !== optionValue))
  }

  return (
    <div className="min-w-0">
      <p className="mb-4 text-base font-semibold text-foreground">{title}</p>
      <div className="divide-y divide-border/70">
        {allLabel ? (
          <FilterCheckboxRow
            label={allLabel}
            checked={isEveryOptionSelected}
            onCheckedChange={updateAll}
          />
        ) : null}
        {options.map((option) => (
          <FilterCheckboxRow
            key={option.value}
            label={option.label}
            checked={values.includes(option.value)}
            onCheckedChange={(checked) => updateOption(option.value, checked)}
          />
        ))}
      </div>
    </div>
  )
}

function FilterCheckboxRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-2">
      <span className="text-sm text-foreground">{label}</span>
      <Checkbox
        checked={checked}
        onCheckedChange={(nextChecked) => onCheckedChange(nextChecked === true)}
        aria-label={label}
      />
    </div>
  )
}

function DateRangePresetSelect({
  value,
  onValueChange,
}: {
  value: DateRangePreset
  onValueChange: (value: DateRangePreset) => void
}) {
  return (
    <Field className="w-full min-w-[140px] gap-1 sm:w-[140px] sm:flex-none">
      <FieldLabel
        htmlFor="payment-transaction-date-range-preset"
        className="text-xs font-medium leading-4 text-muted-foreground"
      >
        Date range
      </FieldLabel>
      <Select value={value} onValueChange={(nextValue) => onValueChange(nextValue as DateRangePreset)}>
        <SelectTrigger
          id="payment-transaction-date-range-preset"
          aria-label="Select transaction date range"
          className="w-full min-w-0 bg-white"
        >
          <span className="truncate">{getDateRangePresetLabel(value)}</span>
        </SelectTrigger>
        <SelectContent align="start" className="min-w-[140px]">
          {DATE_RANGE_PRESET_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {getDateRangePresetLabel(option.value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function FilterSelect({
  label,
  value,
  options,
  icon,
  className,
  allLabel,
  onValueChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  icon?: React.ReactNode
  className?: string
  allLabel?: string
  onValueChange: (value: string) => void
}) {
  const selectedLabel = value === "all" ? label : options.find((option) => option.value === value)?.label ?? label

  return (
    <div className={cn("min-w-0", className)}>
      <Select
        value={value}
        onValueChange={(nextValue) => {
          if (nextValue) {
            onValueChange(nextValue)
          }
        }}
      >
        <SelectTrigger aria-label={label} className="w-full min-w-0 bg-white">
          <span className="flex min-w-0 items-center gap-2">
            {icon ? <span className="shrink-0 text-primary">{icon}</span> : null}
            <span className="truncate">{selectedLabel}</span>
          </span>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value="all">{allLabel ?? `All ${label.toLowerCase()}`}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/45 px-3 py-2">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  )
}

function PaymentModeCell({ mode, provider }: { mode: string; provider?: string }) {
  const providerMark = provider ? <PaymentProviderMark name={provider} size={20} /> : null

  return (
    <span className="inline-flex items-center gap-2">
      {providerMark ?? getPaymentModeIconElement(mode)}
      <span>
        {mode}
        {provider ? <span className="text-muted-foreground/80"> · {provider}</span> : null}
      </span>
    </span>
  )
}

function TransactionStatusBadge({ status }: { status: Exclude<TransactionStatus, "all"> }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent",
        status === "failed"
          ? "bg-destructive/10 text-destructive"
          : status === "pending" || status === "session-expired"
            ? "bg-amber-200 text-amber-800"
            : status === "cancelled" || status === "user-cancelled"
              ? "bg-muted text-muted-foreground"
              : "bg-muted text-foreground"
      )}
    >
      {getTransactionStatusLabel(status)}
    </Badge>
  )
}

function PaymentTabPanel({ config }: { config: PaymentTabConfig }) {
  const Icon = config.icon

  return (
    <Card className="overflow-hidden rounded-[18px] border-none bg-card p-0 ring-0 shadow-none">
      <CardHeader className="gap-4 px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                <Icon className="size-5" />
              </span>
              <CardTitle className="text-xl font-semibold">{config.title}</CardTitle>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{config.description}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:min-w-[360px]">
            {config.metrics.map((metric) => (
              <MetricTile key={metric.label} label={metric.label} value={metric.value} />
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-0 pb-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead className="bg-muted/35 text-xs font-medium uppercase tracking-[0.04em] text-muted-foreground">
              <tr className="border-y border-border/70">
                <th scope="col" className="px-4 py-3 font-medium sm:px-6">Reference</th>
                <th scope="col" className="px-4 py-3 font-medium">Details</th>
                <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 font-medium">Method</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {config.rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-muted/30">
                  <td className="whitespace-nowrap px-4 py-4 font-medium text-foreground sm:px-6">{row.id}</td>
                  <td className="max-w-[280px] px-4 py-4">
                    <p className="truncate font-medium text-foreground">{row.primary}</p>
                    <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                      <BankMark name={row.secondary} size={16} />
                      <span className="truncate">{row.secondary}</span>
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 font-medium text-foreground">{row.amount}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{row.method}</td>
                  <td className="whitespace-nowrap px-4 py-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "border-transparent",
                        row.status === "Failed"
                          ? "bg-destructive/10 text-destructive"
                          : row.status === "Pending" || row.status === "Processing" || row.status === "On hold"
                            ? "bg-amber-200 text-amber-800"
                            : "bg-muted text-foreground"
                      )}
                    >
                      {row.status}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">{row.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

function createDummyTransactions() {
  const stores = ["Koramangala", "Indiranagar", "MG Road", "Whitefield", "Jayanagar", "HSR Layout"]
  const paymentModes = ["UPI", "Credit card", "Debit card", "Net banking", "Wallet", "Contactless"]
  const transactionModes = TRANSACTION_MODE_FILTER_OPTIONS.map((option) => option.value)
  const zones = ZONE_FILTER_OPTIONS.map((option) => option.value)
  const batchStatuses = BATCH_STATUS_FILTER_OPTIONS.map((option) => option.value)
  const statuses: Array<Exclude<TransactionStatus, "all">> = [
    "success",
    "pending",
    "failed",
    "cancelled",
    "session-expired",
    "user-cancelled",
  ]
  const customers = ["Walk-in customer", "PRABHAT", "PAYMENT SK", "Ravi Kumar", "Asha Stores", "Nisha Rao"]
  const providersByMode: Record<string, string[]> = {
    UPI: ["Google Pay", "PhonePe", "Paytm", "BHIM", "CRED", "Amazon Pay"],
    "Net banking": ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra Bank"],
    Wallet: ["Paytm", "Amazon Pay", "MobiKwik"],
  }
  const baseDate = new Date(2026, 4, 11, 23, 45, 0, 0)

  return Array.from({ length: 120 }, (_, index): TransactionRow => {
    const createdAt = new Date(baseDate)
    createdAt.setMinutes(baseDate.getMinutes() - index * 23)
    const amount = 250 + ((index * 739) % 18500)
    const status = statuses[index % statuses.length]
    const deviceNumber = 101 + (index % 8)
    const tidNumber = 4201 + (index % 12)
    const posNumber = 701 + (index % 10)
    const paymentMode = paymentModes[index % paymentModes.length]
    const providers = providersByMode[paymentMode]
    const paymentProvider = providers
      ? providers[Math.floor(index / paymentModes.length) % providers.length]
      : undefined

    return {
      id: `TXN-${String(26000 - index).padStart(5, "0")}`,
      createdAt: formatLocalDateTimeInputValue(createdAt),
      store: stores[index % stores.length],
      amount,
      paymentMode,
      paymentProvider,
      transactionMode: transactionModes[index % transactionModes.length] ?? "dcc",
      zone: zones[index % zones.length] ?? "north",
      batchStatus: batchStatuses[index % batchStatuses.length] ?? "open",
      status,
      deviceId: `DEV-${deviceNumber}`,
      tid: `TID-${tidNumber}`,
      posId: `POS-${posNumber}`,
      customer: customers[index % customers.length],
    }
  })
}

function getUniqueOptions(values: string[]) {
  return Array.from(new Set(values)).map((value) => ({ value, label: value }))
}

function createEmptyMoreTransactionFilters(): MoreTransactionFilters {
  return {
    transactionModes: [],
    zones: [],
    batchStatuses: [],
  }
}

function cloneMoreTransactionFilters(filters: MoreTransactionFilters): MoreTransactionFilters {
  return {
    transactionModes: [...filters.transactionModes],
    zones: [...filters.zones],
    batchStatuses: [...filters.batchStatuses],
  }
}

function getAllMoreTransactionFilters(): MoreTransactionFilters {
  return {
    transactionModes: TRANSACTION_MODE_FILTER_OPTIONS.map((option) => option.value),
    zones: ZONE_FILTER_OPTIONS.map((option) => option.value),
    batchStatuses: BATCH_STATUS_FILTER_OPTIONS.map((option) => option.value),
  }
}

function areAllMoreFiltersSelected(filters: MoreTransactionFilters) {
  return (
    filters.transactionModes.length === TRANSACTION_MODE_FILTER_OPTIONS.length &&
    filters.zones.length === ZONE_FILTER_OPTIONS.length &&
    filters.batchStatuses.length === BATCH_STATUS_FILTER_OPTIONS.length
  )
}

function matchesSelectedFilter<Value extends string>(value: Value, selectedValues: Value[]) {
  return selectedValues.length === 0 || selectedValues.includes(value)
}

function isTransactionWithinDateTimeRange(row: TransactionRow, dateTimeRange: DateAndTimeRange) {
  const createdAt = new Date(row.createdAt)
  const fromDate = dateTimeRange.from ? new Date(dateTimeRange.from) : null
  const toDate = dateTimeRange.to ? new Date(dateTimeRange.to) : null

  if (fromDate && createdAt < fromDate) {
    return false
  }

  if (toDate && createdAt > toDate) {
    return false
  }

  return true
}

function buildDateTimeRange(startDate: Date, endDate: Date): DateAndTimeRange {
  const from = new Date(startDate)
  const to = new Date(endDate)

  from.setHours(0, 0, 0, 0)
  to.setHours(23, 59, 0, 0)

  return {
    from: formatLocalDateTimeInputValue(from),
    to: formatLocalDateTimeInputValue(to),
  }
}

function formatLocalDateTimeInputValue(date: Date) {
  return [
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`,
  ].join("T")
}

function formatTransactionDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value))
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value)
}

function getTransactionStatusLabel(status: Exclude<TransactionStatus, "all">) {
  return transactionStatuses.find((item) => item.value === status)?.label ?? status
}

function getDateRangePresetLabel(value: DateRangePreset) {
  return DATE_RANGE_PRESET_OPTIONS.find((option) => option.value === value)?.label ?? "Custom"
}

function getDateRangePresetValue(preset: DateRangePreset): DateAndTimeRange {
  const today = new Date()

  if (preset === "today") {
    return buildDateTimeRange(today, today)
  }

  if (preset === "yesterday") {
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)

    return buildDateTimeRange(yesterday, yesterday)
  }

  if (preset === "this-week") {
    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7))

    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)

    return buildDateTimeRange(startOfWeek, endOfWeek)
  }

  if (preset === "this-month") {
    return buildDateTimeRange(
      new Date(today.getFullYear(), today.getMonth(), 1),
      new Date(today.getFullYear(), today.getMonth() + 1, 0)
    )
  }

  return { from: "", to: "" }
}

function getPaymentModeIconElement(mode: string) {
  switch (mode) {
    case "UPI":
      return <Upi className="size-4 shrink-0 text-muted-foreground" />
    case "Credit card":
    case "Debit card":
      return <CreditCard className="size-4 shrink-0 text-muted-foreground" />
    case "Net banking":
      return <Bank className="size-4 shrink-0 text-muted-foreground" />
    case "Wallet":
      return <Wallet className="size-4 shrink-0 text-muted-foreground" />
    case "Contactless":
      return <ContactlessPayment className="size-4 shrink-0 text-muted-foreground" />
    default:
      return <CurrencyInr className="size-4 shrink-0 text-muted-foreground" />
  }
}

export { PaymentsExperience }
