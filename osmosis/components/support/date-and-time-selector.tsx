"use client"

import * as React from "react"
import { CaretDown } from "@/lib/reicon"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type DateAndTimeRange = {
  from: string
  to: string
}

export const EMPTY_DATE_AND_TIME_RANGE: DateAndTimeRange = {
  from: "",
  to: "",
}

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"))
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, "0"))
const MERIDIEM_OPTIONS = ["AM", "PM"] as const

type Meridiem = (typeof MERIDIEM_OPTIONS)[number]

export type DateAndTimeSelectorProps = {
  value: DateAndTimeRange
  onValueChange: (value: DateAndTimeRange) => void
  className?: string
  idPrefix?: string
}

export function DateAndTimeSelector({
  value,
  onValueChange,
  className,
  idPrefix = "date-and-time-selector",
}: DateAndTimeSelectorProps) {
  const fromDate = parseDateTimeValue(value.from)
  const toDate = parseDateTimeValue(value.to)
  const fromTime = getDateTimeValueTime(value.from, "start")
  const toTime = getDateTimeValueTime(value.to, "end")

  function updateFrom(nextValue: string) {
    onValueChange({
      from: nextValue,
      to: value.to && isDateTimeAfter(nextValue, value.to) ? "" : value.to,
    })
  }

  function updateTo(nextValue: string) {
    onValueChange({
      ...value,
      to: nextValue,
    })
  }

  return (
    <FieldGroup
      className={cn(
        "!grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-[248px_auto_248px] sm:items-end sm:gap-0 lg:w-auto lg:justify-end",
        className
      )}
    >
      <DateAndTimeField
        label="From date"
        id={`${idPrefix}-from-date`}
        datePlaceholder="Select date"
        selectedDate={fromDate}
        onDateChange={(date) => updateFrom(formatDateTimeInputValue(date, fromTime))}
        timeLabel="From time"
        timePlaceholder="Start time"
        timeValue={value.from ? fromTime : ""}
        fallbackTimeValue={fromTime}
        onTimeChange={(time) => updateFrom(formatDateTimeInputValue(fromDate ?? new Date(), time))}
      />
      <span
        aria-hidden="true"
        className="hidden h-8 items-center px-2 text-sm text-muted-foreground sm:flex"
      >
        -
      </span>
      <DateAndTimeField
        label="To date"
        id={`${idPrefix}-to-date`}
        datePlaceholder="Select date"
        selectedDate={toDate}
        onDateChange={(date) => updateTo(formatDateTimeInputValue(date, toTime))}
        timeLabel="To time"
        timePlaceholder="End time"
        timeValue={value.to ? toTime : ""}
        fallbackTimeValue={toTime}
        onTimeChange={(time) => updateTo(formatDateTimeInputValue(toDate ?? new Date(), time))}
      />
    </FieldGroup>
  )
}

function DateAndTimeField({
  label,
  id,
  datePlaceholder,
  selectedDate,
  onDateChange,
  timeLabel,
  timePlaceholder,
  timeValue,
  fallbackTimeValue,
  onTimeChange,
}: {
  label: string
  id: string
  datePlaceholder: string
  selectedDate: Date | undefined
  onDateChange: (date: Date) => void
  timeLabel: string
  timePlaceholder: string
  timeValue: string
  fallbackTimeValue: string
  onTimeChange: (value: string) => void
}) {
  return (
    <Field className="w-full min-w-0 gap-1 sm:w-[248px] sm:flex-none">
      <FieldLabel className="text-xs font-medium leading-4 text-muted-foreground">{label}</FieldLabel>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_112px] gap-2">
        <DatePickerControl
          id={id}
          ariaLabel={label}
          placeholder={datePlaceholder}
          selectedDate={selectedDate}
          onDateChange={onDateChange}
        />
        <TimePickerControl
          ariaLabel={timeLabel}
          placeholder={timePlaceholder}
          value={timeValue}
          fallbackValue={fallbackTimeValue}
          onValueChange={onTimeChange}
        />
      </div>
    </Field>
  )
}

function DatePickerControl({
  id,
  ariaLabel,
  placeholder,
  selectedDate,
  onDateChange,
}: {
  id: string
  ariaLabel: string
  placeholder: string
  selectedDate: Date | undefined
  onDateChange: (date: Date) => void
}) {
  function updateDate(date: Date | undefined) {
    if (!date) {
      return
    }

    onDateChange(date)
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            id={id}
            aria-label={ariaLabel}
            className={cn(
              "h-8 w-full min-w-0 justify-between bg-white px-2.5 font-normal hover:bg-white aria-expanded:bg-white",
              !selectedDate && "text-muted-foreground"
            )}
          >
            <span className="truncate">{selectedDate ? formatDateFilterLabel(selectedDate) : placeholder}</span>
            <CaretDown data-icon="inline-end" />
          </Button>
        }
      />
      <PopoverContent className="w-auto gap-2 p-2" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={updateDate}
          defaultMonth={selectedDate}
        />
      </PopoverContent>
    </Popover>
  )
}

function TimePickerControl({
  ariaLabel,
  placeholder,
  value,
  fallbackValue,
  onValueChange,
}: {
  ariaLabel: string
  placeholder: string
  value: string
  fallbackValue: string
  onValueChange: (value: string) => void
}) {
  const selectedTime = value ? parseTimeParts(value) : null
  const fallbackTime = parseTimeParts(value || fallbackValue)
  const [draftValue, setDraftValue] = React.useState(value ? formatTimeOptionLabel(value) : "")
  const [isPickerOpen, setIsPickerOpen] = React.useState(false)

  React.useEffect(() => {
    setDraftValue(value ? formatTimeOptionLabel(value) : "")
  }, [value])

  function applyTime(nextValue: string) {
    onValueChange(nextValue)
    setDraftValue(formatTimeOptionLabel(nextValue))
  }

  function updateHour(hour: string) {
    applyTime(formatTimeInputValue(hour, fallbackTime.minute, fallbackTime.meridiem))
  }

  function updateMinute(minute: string) {
    applyTime(formatTimeInputValue(fallbackTime.hour12, minute, fallbackTime.meridiem))
  }

  function updateMeridiem(meridiem: Meridiem) {
    applyTime(formatTimeInputValue(fallbackTime.hour12, fallbackTime.minute, meridiem))
  }

  function commitDraftValue() {
    const nextValue = parseKeyboardTimeValue(draftValue, fallbackTime.meridiem)

    if (nextValue) {
      applyTime(nextValue)
      return
    }

    setDraftValue(value ? formatTimeOptionLabel(value) : "")
  }

  return (
    <Popover open={isPickerOpen} onOpenChange={setIsPickerOpen}>
      <InputGroup className="h-8 bg-white">
        <InputGroupInput
          value={draftValue}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="h-8 text-sm"
          onChange={(event) => setDraftValue(event.target.value)}
          onBlur={commitDraftValue}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              commitDraftValue()
            } else if (event.key === "ArrowDown") {
              event.preventDefault()
              setIsPickerOpen(true)
            }
          }}
        />
        <InputGroupAddon align="inline-end">
          <PopoverTrigger
            render={
              <InputGroupButton
                size="icon-xs"
                variant="ghost"
                aria-label={`Open ${ariaLabel} picker`}
              />
            }
          >
            <CaretDown />
          </PopoverTrigger>
        </InputGroupAddon>
      </InputGroup>
      <PopoverContent className="w-[224px] gap-2 p-2" align="center" sideOffset={4}>
        <div className="grid min-w-0 grid-cols-[64px_64px_64px] gap-2">
          <div className="min-w-0">
            <p className="pb-1 text-center text-xs font-medium text-muted-foreground">Hour</p>
            <div className="flex max-h-48 flex-col overflow-y-auto overscroll-contain">
              {HOUR_OPTIONS.map((hour) => (
                <Button
                  key={hour}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={selectedTime?.hour12 === hour}
                  className={cn(
                    "h-8 w-full justify-center rounded-md px-2 font-normal tabular-nums",
                    selectedTime?.hour12 === hour && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => updateHour(hour)}
                >
                  {hour}
                </Button>
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <p className="pb-1 text-center text-xs font-medium text-muted-foreground">Minute</p>
            <div className="flex max-h-48 flex-col overflow-y-auto overscroll-contain">
              {MINUTE_OPTIONS.map((minute) => (
                <Button
                  key={minute}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={selectedTime?.minute === minute}
                  className={cn(
                    "h-8 w-full justify-center rounded-md px-2 font-normal tabular-nums",
                    selectedTime?.minute === minute && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => updateMinute(minute)}
                >
                  {minute}
                </Button>
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <p className="pb-1 text-center text-xs font-medium text-muted-foreground">AM/PM</p>
            <div className="flex max-h-48 flex-col overflow-y-auto overscroll-contain">
              {MERIDIEM_OPTIONS.map((meridiem) => (
                <Button
                  key={meridiem}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={selectedTime?.meridiem === meridiem}
                  className={cn(
                    "h-8 w-full justify-center rounded-md px-2 font-normal",
                    selectedTime?.meridiem === meridiem && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => updateMeridiem(meridiem)}
                >
                  {meridiem}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function parseDateTimeValue(value: string) {
  if (!value) {
    return undefined
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? undefined : date
}

function getDateTimeValueTime(value: string, boundary: "start" | "end") {
  if (!value) {
    return boundary === "start" ? "00:00" : "23:59"
  }

  const time = value.split("T")[1]?.slice(0, 5)

  return time && /^\d{2}:\d{2}$/.test(time) ? time : boundary === "start" ? "00:00" : "23:59"
}

function parseTimeParts(value: string) {
  const [hour = "00", minute = "00"] = value.split(":")
  const hourNumber = Number(hour)
  const minuteNumber = Number(minute)
  const normalizedHour = Number.isInteger(hourNumber) && hourNumber >= 0 && hourNumber <= 23 ? hourNumber : 0
  const normalizedMinute = Number.isInteger(minuteNumber) && minuteNumber >= 0 && minuteNumber <= 59 ? minuteNumber : 0
  const hour12 = normalizedHour % 12 || 12
  const meridiem: Meridiem = normalizedHour < 12 ? "AM" : "PM"

  return {
    hour12: String(hour12).padStart(2, "0"),
    minute: String(normalizedMinute).padStart(2, "0"),
    meridiem,
  }
}

function formatTimeInputValue(hour12: string, minute: string, meridiem: Meridiem) {
  const parsedHour = Number(hour12)
  const normalizedHour = Number.isInteger(parsedHour) && parsedHour >= 1 && parsedHour <= 12 ? parsedHour : 12
  const parsedMinute = Number(minute)
  const normalizedMinute = Number.isInteger(parsedMinute) && parsedMinute >= 0 && parsedMinute <= 59 ? parsedMinute : 0
  const baseHour = normalizedHour === 12 ? 0 : normalizedHour
  const hour24 = meridiem === "PM" ? baseHour + 12 : baseHour

  return `${String(hour24).padStart(2, "0")}:${String(normalizedMinute).padStart(2, "0")}`
}

function parseKeyboardTimeValue(value: string, fallbackMeridiem: Meridiem) {
  const trimmedValue = value.trim()

  if (!trimmedValue) {
    return null
  }

  const meridiemMatch = trimmedValue.match(/\s*(AM|PM|A|P)\s*$/i)
  const meridiem: Meridiem = meridiemMatch
    ? meridiemMatch[1]?.toUpperCase().startsWith("P") ? "PM" : "AM"
    : fallbackMeridiem
  const timeValue = meridiemMatch ? trimmedValue.slice(0, meridiemMatch.index).trim() : trimmedValue
  let hour: number
  let minute: number

  if (timeValue.includes(":")) {
    const [hourPart = "", minutePart = "0"] = timeValue.split(":")
    hour = Number(hourPart)
    minute = Number(minutePart || "0")
  } else if (/^\d{3,4}$/.test(timeValue)) {
    hour = Number(timeValue.slice(0, -2))
    minute = Number(timeValue.slice(-2))
  } else if (/^\d{1,2}$/.test(timeValue)) {
    hour = Number(timeValue)
    minute = 0
  } else {
    return null
  }

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    return null
  }

  if (!meridiemMatch && (hour === 0 || hour > 12) && hour <= 23) {
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
  }

  if (hour < 1 || hour > 12) {
    return null
  }

  return formatTimeInputValue(String(hour), String(minute), meridiem)
}

function formatDateTimeInputValue(date: Date, time: string) {
  const [hours = 0, minutes = 0] = time.split(":").map(Number)
  const nextDate = new Date(date)

  nextDate.setHours(hours, minutes, 0, 0)

  return [
    `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(nextDate.getDate()).padStart(2, "0")}`,
    `${String(nextDate.getHours()).padStart(2, "0")}:${String(nextDate.getMinutes()).padStart(2, "0")}`,
  ].join("T")
}

function formatDateFilterLabel(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  }).format(date)
}

function formatTimeOptionLabel(value: string) {
  const { hour12, minute, meridiem } = parseTimeParts(value)

  return `${Number(hour12)}:${minute} ${meridiem}`
}

function isDateTimeAfter(leftValue: string, rightValue: string) {
  const leftDate = parseDateTimeValue(leftValue)
  const rightDate = parseDateTimeValue(rightValue)

  if (!leftDate || !rightDate) {
    return false
  }

  return leftDate.getTime() > rightDate.getTime()
}
