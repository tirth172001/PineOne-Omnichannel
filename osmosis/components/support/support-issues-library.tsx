"use client"

import * as React from "react"
import Link from "next/link"
import { Dialog } from "@base-ui/react/dialog"
import { CaretLeft, CaretRight, CheckCircle, CircleDashed, X } from "@/lib/reicon"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  DateAndTimeSelector,
  type DateAndTimeRange,
} from "@/components/support/date-and-time-selector"
import { SUPPORT_GRID_TILE_CLASS } from "@/components/support/support-card-styles"
import type { SupportTicketRecord, SupportTicketStatus } from "@/lib/support/types"
import { cn } from "@/lib/utils"

const ISSUES_CARD_CLASS = "rounded-none bg-card p-0 ring-0 shadow-none"
const SUPPORT_TICKETS_PAGE_SIZE = 10
const ISSUE_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All" },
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

type IssueStatusFilter = (typeof ISSUE_STATUS_FILTER_OPTIONS)[number]["value"]
type DateRangePreset = (typeof DATE_RANGE_PRESET_OPTIONS)[number]["value"]

const DEFAULT_DATE_RANGE_PRESET: DateRangePreset = "today"

function getIssueStatusFilterLabel(value: IssueStatusFilter) {
  return ISSUE_STATUS_FILTER_OPTIONS.find((option) => option.value === value)?.label ?? "All"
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

function SupportIssueHistorySection({
  tickets,
  selectedTicket,
  onSelectTicket,
}: {
  tickets: SupportTicketRecord[]
  selectedTicket: SupportTicketRecord | null
  onSelectTicket: (value: string | null) => void
}) {
  const previewTickets = tickets.slice(0, 3)

  return (
    <>
      <section className="px-4 py-5 sm:px-6">
        <div className="mb-4 flex flex-row items-center justify-between gap-4">
          <h2 className="text-[22px] font-medium leading-7 text-[#414942]">Support tickets</h2>
          <Link
            href="/support/issues"
            className={cn(buttonVariants({ variant: "link", size: "sm" }), "h-auto px-0 text-sm text-[#005A59]")}
          >
            View all
          </Link>
        </div>

        {previewTickets.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {previewTickets.map((ticket) => (
              <SupportIssueCard
                key={ticket.id}
                ticket={ticket}
                onSelect={() => onSelectTicket(ticket.reference)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-[16px] bg-muted/20 px-4 py-4 text-sm text-muted-foreground">
            No issue history yet. Use the support flow above to raise the first request.
          </div>
        )}
      </section>

      <SupportTicketDetailDialog ticket={selectedTicket} onClose={() => onSelectTicket(null)} />
    </>
  )
}

function SupportIssuesLibrary({ initialTicketRef = null }: { initialTicketRef?: string | null }) {
  const { selectedProfile } = useAuthFlow()
  const [tickets, setTickets] = React.useState<SupportTicketRecord[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedTicketRef, setSelectedTicketRef] = React.useState<string | null>(initialTicketRef)
  const [activeIssueFilter, setActiveIssueFilter] = React.useState<IssueStatusFilter>("all")
  const [activeDateRangePreset, setActiveDateRangePreset] =
    React.useState<DateRangePreset>(DEFAULT_DATE_RANGE_PRESET)
  const [dateTimeRange, setDateTimeRange] = React.useState<DateAndTimeRange>(() =>
    getDateRangePresetValue(DEFAULT_DATE_RANGE_PRESET)
  )
  const [currentPage, setCurrentPage] = React.useState(1)

  function updateDateRangePreset(preset: DateRangePreset) {
    setActiveDateRangePreset(preset)

    if (preset !== "custom") {
      setDateTimeRange(getDateRangePresetValue(preset))
    }
  }

  function updateDateTimeRange(dateTimeRange: DateAndTimeRange) {
    setActiveDateRangePreset("custom")
    setDateTimeRange(dateTimeRange)
  }

  React.useEffect(() => {
    setSelectedTicketRef(initialTicketRef)
  }, [initialTicketRef])

  React.useEffect(() => {
    if (!selectedProfile) {
      setTickets([])
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    let isActive = true

    setIsLoading(true)

    fetch(`/api/support/tickets?merchantId=${encodeURIComponent(selectedProfile.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load tickets.")
        }

        return (await response.json()) as SupportTicketRecord[]
      })
      .then((ticketRecords) => {
        if (!isActive) {
          return
        }

        setTickets(ticketRecords)
        setIsLoading(false)
      })
      .catch((error: unknown) => {
        if (!isActive || (error as Error).name === "AbortError") {
          return
        }

        setTickets([])
        setIsLoading(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [selectedProfile])

  const sortedTickets = React.useMemo(() => sortSupportTickets(tickets), [tickets])
  const visibleTickets = React.useMemo(
    () =>
      sortedTickets.filter((ticket) => {
        const matchesStatus =
          activeIssueFilter === "all" ||
          (activeIssueFilter === "open" ? ticket.status === "open" : ticket.status === "closed")

        if (!matchesStatus) {
          return false
        }

        return isTicketWithinDateTimeRange(ticket, dateTimeRange)
      }),
    [activeIssueFilter, dateTimeRange, sortedTickets]
  )
  const selectedTicket = React.useMemo(
    () => findTicketByReference(sortedTickets, selectedTicketRef),
    [selectedTicketRef, sortedTickets]
  )
  const hasActiveFilter =
    activeIssueFilter !== "all" || activeDateRangePreset !== DEFAULT_DATE_RANGE_PRESET
  const totalPages = Math.max(1, Math.ceil(visibleTickets.length / SUPPORT_TICKETS_PAGE_SIZE))
  const activePage = Math.min(currentPage, totalPages)
  const pageStartIndex = (activePage - 1) * SUPPORT_TICKETS_PAGE_SIZE
  const paginatedTickets = React.useMemo(
    () => visibleTickets.slice(pageStartIndex, pageStartIndex + SUPPORT_TICKETS_PAGE_SIZE),
    [pageStartIndex, visibleTickets]
  )
  const pageRangeStart = visibleTickets.length > 0 ? pageStartIndex + 1 : 0
  const pageRangeEnd = Math.min(pageStartIndex + paginatedTickets.length, visibleTickets.length)

  React.useEffect(() => {
    setCurrentPage(1)
  }, [activeIssueFilter, dateTimeRange.from, dateTimeRange.to])

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  React.useEffect(() => {
    if (!isLoading && selectedTicketRef && !selectedTicket) {
      setSelectedTicketRef(null)
    }
  }, [isLoading, selectedTicket, selectedTicketRef])

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
      <PageBreadcrumbs
        items={[
          { label: "Support", href: "/support" },
          { label: "Support tickets" },
        ]}
        className="shrink-0 px-4 pt-4 sm:px-6"
      />

      <Card className={cn(ISSUES_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
        <CardHeader className="shrink-0 gap-4 px-4 pb-3 pt-6 sm:px-6">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-[24px] font-medium leading-8 text-[#171d1b]">Support tickets</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
          <SupportTicketsFilterBar
            activeIssueFilter={activeIssueFilter}
            activeDateRangePreset={activeDateRangePreset}
            dateTimeRange={dateTimeRange}
            hasActiveFilter={hasActiveFilter}
            onDateRangePresetChange={updateDateRangePreset}
            onDateTimeRangeChange={updateDateTimeRange}
            onIssueFilterChange={setActiveIssueFilter}
          />

          {isLoading ? (
            <div className="rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground">
              Loading issue history...
            </div>
          ) : sortedTickets.length > 0 ? (
            visibleTickets.length > 0 ? (
              <div className="space-y-4">
                <SupportIssuesTable
                  tickets={paginatedTickets}
                  onSelectTicket={setSelectedTicketRef}
                />
                <SupportTicketsPagination
                  currentPage={activePage}
                  totalPages={totalPages}
                  rangeStart={pageRangeStart}
                  rangeEnd={pageRangeEnd}
                  totalItems={visibleTickets.length}
                  onPageChange={setCurrentPage}
                />
              </div>
            ) : (
              <div className="rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground">
                No tickets match the selected filters.
              </div>
            )
          ) : (
            <div className="rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground">
              No support tickets yet. Use the support flow to raise the first request.
            </div>
          )}
        </CardContent>
      </Card>

      <SupportTicketDetailDialog ticket={selectedTicket} onClose={() => setSelectedTicketRef(null)} />
    </div>
  )
}

function SupportTicketsFilterBar({
  activeIssueFilter,
  activeDateRangePreset,
  dateTimeRange,
  hasActiveFilter,
  onDateRangePresetChange,
  onDateTimeRangeChange,
  onIssueFilterChange,
}: {
  activeIssueFilter: IssueStatusFilter
  activeDateRangePreset: DateRangePreset
  dateTimeRange: DateAndTimeRange
  hasActiveFilter: boolean
  onDateRangePresetChange: (value: DateRangePreset) => void
  onDateTimeRangeChange: (dateTimeRange: DateAndTimeRange) => void
  onIssueFilterChange: (value: IssueStatusFilter) => void
}) {
  return (
    <div className="mb-4 flex w-full min-w-0 flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div className="grid min-w-0 grid-cols-1 items-end gap-4 lg:grid-cols-[120px_140px_516px] lg:gap-x-4">
        <div className="w-full min-w-0 lg:w-[120px] lg:max-w-[120px]">
          <Field className="w-full min-w-0 gap-1">
            <FieldLabel
              htmlFor="support-ticket-status-filter"
              className="text-xs font-medium leading-4 text-muted-foreground"
            >
              Status
            </FieldLabel>
            <Select
              value={activeIssueFilter}
              onValueChange={(value) => onIssueFilterChange(value as IssueStatusFilter)}
            >
              <SelectTrigger
                id="support-ticket-status-filter"
                aria-label="Filter tickets by status"
                className="h-8 w-full min-w-0 bg-white"
              >
                <span className="truncate">{getIssueStatusFilterLabel(activeIssueFilter)}</span>
              </SelectTrigger>
              <SelectContent align="start" className="min-w-[120px]">
                {ISSUE_STATUS_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {getIssueStatusFilterLabel(option.value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="w-full min-w-0 lg:w-[140px] lg:max-w-[140px]">
          <Field className="w-full min-w-0 gap-1">
            <FieldLabel
              htmlFor="support-ticket-date-range-preset"
              className="text-xs font-medium leading-4 text-muted-foreground"
            >
              Date range
            </FieldLabel>
            <Select
              value={activeDateRangePreset}
              onValueChange={(value) => onDateRangePresetChange(value as DateRangePreset)}
            >
              <SelectTrigger
                id="support-ticket-date-range-preset"
                aria-label="Select ticket date range"
                className="h-8 w-full min-w-0 bg-white"
              >
                <span className="truncate">{getDateRangePresetLabel(activeDateRangePreset)}</span>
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
        </div>
        <div className="w-full min-w-0 lg:w-[516px] lg:max-w-[516px]">
          <DateAndTimeSelector
            idPrefix="support-ticket-created"
            value={dateTimeRange}
            onValueChange={onDateTimeRangeChange}
          />
        </div>
      </div>
      {hasActiveFilter ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 shrink-0 self-start rounded-full px-3 text-sm lg:self-end"
          onClick={() => {
            onIssueFilterChange("all")
            onDateRangePresetChange(DEFAULT_DATE_RANGE_PRESET)
          }}
        >
          Clear all
        </Button>
      ) : null}
    </div>
  )
}

function SupportTicketsPagination({
  currentPage,
  totalPages,
  rangeStart,
  rangeEnd,
  totalItems,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  rangeStart: number
  rangeEnd: number
  totalItems: number
  onPageChange: (page: number) => void
}) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {rangeStart}-{rangeEnd} of {totalItems} tickets
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="rounded-full text-[#005A59]"
          aria-label="Previous page"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        >
          <CaretLeft className="size-3.5" />
        </Button>
        <span className="min-w-20 text-center text-xs font-medium text-muted-foreground">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="rounded-full text-[#005A59]"
          aria-label="Next page"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        >
          <CaretRight className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

function SupportIssuesTable({
  tickets,
  onSelectTicket,
}: {
  tickets: SupportTicketRecord[]
  onSelectTicket: (value: string) => void
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-accent bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#fbfbf9] text-xs font-medium uppercase tracking-[0.04em] text-[#717971]">
            <tr className="border-b border-accent">
              <th scope="col" className="px-4 py-3 font-medium">Reference</th>
              <th scope="col" className="px-4 py-3 font-medium">Issue</th>
              <th scope="col" className="px-4 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3 font-medium">Priority</th>
              <th scope="col" className="px-4 py-3 font-medium">Product</th>
              <th scope="col" className="px-4 py-3 font-medium">Created</th>
              <th scope="col" className="px-4 py-3 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-accent">
            {tickets.map((ticket) => (
              <tr
                key={ticket.id}
                role="button"
                tabIndex={0}
                aria-label={`Open ${ticket.reference} details`}
                className="cursor-pointer transition-colors hover:bg-[#f8fbf4] focus-visible:bg-[#f8fbf4] focus-visible:outline-none"
                onClick={() => onSelectTicket(ticket.reference)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault()
                    onSelectTicket(ticket.reference)
                  }
                }}
              >
                <td className="whitespace-nowrap px-4 py-3 font-medium text-[#171d1b]">{ticket.reference}</td>
                <td className="max-w-[320px] px-4 py-3">
                  <p className="truncate font-medium text-[#171d1b]">{ticket.issueTitle}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{ticket.topicLabel}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Badge
                    variant={getTicketStatusBadgeVariant(ticket.status)}
                    className={getTicketStatusBadgeClassName(ticket.status)}
                  >
                    {getTicketStatusBadgeLabel(ticket.status)}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[#414942]">{formatTicketPriority(ticket.priority)}</td>
                <td className="max-w-[180px] px-4 py-3">
                  <p className="truncate text-[#414942]">{ticket.productLabel}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[#414942]">{formatTicketTableDate(ticket.createdAt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-[#414942]">{formatTicketTableDate(ticket.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SupportIssueCard({
  ticket,
  onSelect,
}: {
  ticket: SupportTicketRecord
  onSelect: () => void
}) {
  const statusBadgeLabel = getTicketStatusBadgeLabel(ticket.status)

  return (
    <button
      type="button"
      onClick={onSelect}
      className={SUPPORT_GRID_TILE_CLASS}
    >
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <Badge
            variant={getTicketStatusBadgeVariant(ticket.status)}
            className={getTicketStatusBadgeClassName(ticket.status)}
          >
            {statusBadgeLabel}
          </Badge>
          <CaretRight className="size-4 shrink-0 text-[#414942] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </div>

        <div className="flex min-w-0">
          <p className="min-w-0 truncate text-sm font-medium leading-5 text-[#171d1b]">{ticket.issueTitle}</p>
        </div>

        <p className="text-xs leading-4 text-[#717971]">{formatTicketTimestamp(ticket.createdAt)}</p>
      </div>
    </button>
  )
}

function SupportTicketDetailDialog({
  ticket,
  onClose,
}: {
  ticket: SupportTicketRecord | null
  onClose: () => void
}) {
  if (!ticket) {
    return null
  }

  return (
    <Dialog.Root open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/18 backdrop-blur-[1px] duration-150 data-open:animate-in data-open:fade-in-0" />
        <TicketDetailPanel ticket={ticket} onClose={onClose} />
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function TicketDetailPanel({
  ticket,
  onClose,
}: {
  ticket: SupportTicketRecord
  onClose: () => void
}) {
  const changeTrail = React.useMemo(() => buildTicketChangeTrail(ticket), [ticket])
  const ticketMeta = [
    { label: "Topic", value: ticket.topicLabel },
    { label: "Product", value: ticket.productLabel },
    { label: "Priority", value: ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1) },
    { label: "Last updated", value: formatTicketTimestamp(ticket.updatedAt) },
    { label: "Device ID", value: ticket.deviceId ?? "Not applicable" },
    { label: "Diagnostic run ID", value: ticket.diagnosticRunId ?? "Not captured" },
    { label: "Created", value: formatTicketTimestamp(ticket.createdAt) },
  ]

  return (
    <Dialog.Popup
      initialFocus={false}
      className="fixed inset-y-0 right-0 z-50 flex w-[min(420px,calc(100vw-1.5rem))] max-w-full flex-col overflow-hidden bg-card text-card-foreground shadow-2xl duration-150 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right-4 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right-4"
    >
      <div className="flex items-start justify-between gap-4 border-b border-muted/60 px-5 py-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{ticket.reference}</p>
            <Badge
              variant={getTicketStatusBadgeVariant(ticket.status)}
              className={getTicketStatusBadgeClassName(ticket.status)}
            >
              {getTicketStatusBadgeLabel(ticket.status)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{ticket.issueTitle}</p>
        </div>

        <Button type="button" size="icon-sm" variant="ghost" className="rounded-full" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <div className="space-y-5">
          <div className="divide-y divide-dashed divide-muted/70">
            {ticketMeta.map((item) => (
              <div key={item.label} className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
                <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
                <p className="max-w-[62%] text-right text-sm text-foreground">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium">Trail of changes</p>
            <div className="rounded-xl bg-muted/30 px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground">Expected resolution</p>
              <p className="mt-1 text-sm text-foreground">{getTicketResolutionExpectation(ticket)}</p>
            </div>
            <div className="space-y-3">
              {changeTrail.map((entry, index) => (
                <div key={`${entry.label}-${index}`} className="flex">
                  <div className="relative flex w-5 shrink-0 justify-center">
                    {index < changeTrail.length - 1 ? (
                      <span className="absolute left-1/2 top-3 h-[calc(100%-0.25rem)] -translate-x-1/2 border-l border-muted-foreground/20" />
                    ) : null}
                    {getTicketTrailEntryState(ticket, entry.label) === "done" ? (
                      <CheckCircle className="size-4 text-foreground/80" weight="fill" />
                    ) : (
                      <CircleDashed className="size-4 text-muted-foreground" weight="regular" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 pl-2">
                    <p className="text-xs text-muted-foreground">{formatTicketTimestamp(entry.timestamp)}</p>
                    <p className="text-sm font-medium">{entry.label}</p>
                    <p className="text-xs leading-[18px] text-muted-foreground">{entry.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {ticket.notes ? (
            <div className="space-y-1">
              <p className="text-sm font-medium">Manual support message</p>
              <p className="text-sm text-muted-foreground">{ticket.notes}</p>
            </div>
          ) : null}

          {ticket.attachments.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">Media attached</p>
              <div className="space-y-2">
                {ticket.attachments.map((attachment) => (
                  <div
                    key={attachment.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-muted/70 bg-muted/20 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{attachment.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {attachment.kind} · {formatAttachmentSize(attachment.size)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Dialog.Popup>
  )
}

function sortSupportTickets(tickets: SupportTicketRecord[]) {
  return [...tickets].sort(
    (leftTicket, rightTicket) => new Date(rightTicket.updatedAt).getTime() - new Date(leftTicket.updatedAt).getTime()
  )
}

function isTicketWithinDateTimeRange(ticket: SupportTicketRecord, dateTimeRange: DateAndTimeRange) {
  const createdAt = new Date(ticket.createdAt)

  if (Number.isNaN(createdAt.getTime())) {
    return true
  }

  const fromDate = getDateTimeRangeBoundary(dateTimeRange.from, "start")
  if (fromDate && createdAt < fromDate) {
    return false
  }

  const toDate = getDateTimeRangeBoundary(dateTimeRange.to, "end")
  if (toDate && createdAt > toDate) {
    return false
  }

  return true
}

function getDateTimeRangeBoundary(value: string, boundary: "start" | "end") {
  if (!value) {
    return null
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  date.setSeconds(boundary === "start" ? 0 : 59, boundary === "start" ? 0 : 999)

  return date
}

function findTicketByReference(tickets: SupportTicketRecord[], reference: string | null) {
  if (!reference) {
    return null
  }

  return tickets.find((ticket) => ticket.reference === reference) ?? null
}

function formatTicketTimestamp(value: string) {
  const date = new Date(value)

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function formatTicketTableDate(value: string) {
  const date = new Date(value)

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function formatTicketPriority(priority: SupportTicketRecord["priority"]) {
  return priority.charAt(0).toUpperCase() + priority.slice(1)
}

function buildTicketChangeTrail(ticket: SupportTicketRecord) {
  const changes = [
    {
      label: "Ticket created",
      timestamp: ticket.createdAt,
      detail: `Request logged for ${ticket.topicLabel}.`,
    },
    {
      label: "Context captured",
      timestamp: ticket.createdAt,
      detail: ticket.deviceId
        ? `${ticket.productLabel} linked with device ${ticket.deviceId}.`
        : `${ticket.productLabel} context attached to the ticket.`,
    },
  ]

  if (ticket.diagnosticRunId) {
    changes.push({
      label: "Diagnostic attached",
      timestamp: ticket.updatedAt,
      detail: `Diagnostic run ${ticket.diagnosticRunId} is attached to the request.`,
    })
  }

  if (ticket.notes) {
    changes.push({
      label: "Merchant note added",
      timestamp: ticket.updatedAt,
      detail: ticket.notes,
    })
  }

  changes.push({
    label: ticket.status === "open" ? "Open with support" : "Closed with resolution",
    timestamp: ticket.updatedAt,
    detail:
      ticket.status === "open"
        ? "The ticket is currently active with the support team."
        : "The ticket has been marked as resolved and closed.",
  })

  return changes
}

function getTicketTrailEntryState(
  ticket: SupportTicketRecord,
  label: string
): "done" | "active" {
  if (ticket.status === "closed") {
    return "done"
  }

  return label === "Open with support" ? "active" : "done"
}

function getTicketResolutionExpectation(ticket: SupportTicketRecord) {
  if (ticket.status === "closed") {
    return `Resolved on ${formatTicketTimestamp(ticket.updatedAt)}`
  }

  const createdAt = new Date(ticket.createdAt)
  const resolutionAt = new Date(createdAt.getTime())

  if (ticket.priority === "urgent") {
    resolutionAt.setHours(resolutionAt.getHours() + 4)
  } else if (ticket.priority === "high") {
    resolutionAt.setHours(resolutionAt.getHours() + 8)
  } else if (ticket.priority === "medium") {
    resolutionAt.setHours(resolutionAt.getHours() + 24)
  } else {
    resolutionAt.setHours(resolutionAt.getHours() + 48)
  }

  return `Expected by ${formatTicketTimestamp(resolutionAt.toISOString())}`
}

function getTicketStatusBadgeVariant(status: SupportTicketStatus) {
  return status === "open" ? "outline" : "secondary"
}

function getTicketStatusBadgeClassName(status: SupportTicketStatus) {
  return status === "open"
    ? "border-transparent bg-amber-200 text-amber-800"
    : "border-transparent bg-muted text-foreground"
}

function getTicketStatusBadgeLabel(status: SupportTicketStatus) {
  return status === "open" ? "Open" : "Closed"
}

function formatAttachmentSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  if (size >= 1024) {
    return `${Math.round(size / 1024)} KB`
  }

  return `${size} B`
}

export { SupportIssueHistorySection, SupportIssuesLibrary }
