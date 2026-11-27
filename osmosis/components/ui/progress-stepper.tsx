"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// Progress stepper for agent workflows: one continuous track with a dot per
// step, filled up to the current step, and each step's name (and an optional
// line about it) underneath. Each dot sits where its step's text starts, so
// the fill reads against the labels. Reached steps take the primary colour,
// the rest primary at half strength; steps already done can be clicked to go
// back when `onSelect` is given.

const COLUMN_GAP = 12 // px, matches gap-3 between the label columns
const DOT_INSET = 1 // px, keeps the first dot inside the track's rounded end
const FILL_PAST_DOT = 14 // px of fill beyond the current step's dot

/** Where step `index` starts across the track, as a CSS length. */
function stepStart(index: number, count: number) {
  return `calc(${(index * 100) / count}% + ${(index * COLUMN_GAP) / count}px)`
}

// Primary at half strength, mixed rather than transparent so the dots stay
// visible on top of the primary fill.
const HALF_PRIMARY = "bg-[color-mix(in_oklab,var(--primary)_50%,var(--background))]"

export type ProgressStep = {
  label: string
  description?: string
}

export function ProgressStepper({
  steps,
  current,
  complete = false,
  onSelect,
  size = "default",
  className,
}: {
  steps: ProgressStep[]
  /** Index of the step in progress. */
  current: number
  /** Every step is done: the track fills completely. */
  complete?: boolean
  onSelect?: (index: number) => void
  /** "sm" for narrow places such as a chat card. */
  size?: "default" | "sm"
  className?: string
}) {
  const count = steps.length
  // The fill runs just past the current step's dot.
  const fill = complete
    ? "100%"
    : `calc(${stepStart(Math.min(current, count - 1), count)} + ${DOT_INSET + FILL_PAST_DOT}px)`

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      <div
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={complete ? count : current + 1}
        aria-label={`Step ${Math.min(current + 1, count)} of ${count}`}
        className="relative h-2 rounded-full bg-muted"
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-500 ease-out"
          style={{ width: fill }}
        />
        {steps.map((step, index) => (
          <span
            key={step.label}
            aria-hidden="true"
            className={cn("absolute top-1/2 size-1.5 -translate-y-1/2 rounded-full", HALF_PRIMARY)}
            style={{ left: `calc(${stepStart(index, count)} + ${DOT_INSET}px)` }}
          />
        ))}
      </div>

      <ol className="grid gap-3" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {steps.map((step, index) => {
          const reached = complete || index <= current
          const done = complete || index < current
          const canSelect = Boolean(onSelect) && done && !complete
          const content = (
            <>
              <span
                className={cn(
                  "block truncate font-medium",
                  size === "sm" ? "text-sm leading-5" : "text-base leading-6",
                  reached ? "text-primary" : "text-primary/50"
                )}
              >
                {step.label}
              </span>
              {step.description ? (
                <span
                  className={cn(
                    "mt-0.5 block text-sm leading-5",
                    reached ? "text-muted-foreground" : "text-muted-foreground/70"
                  )}
                >
                  {step.description}
                </span>
              ) : null}
            </>
          )
          return (
            <li key={step.label} aria-current={!complete && index === current ? "step" : undefined} className="min-w-0">
              {canSelect ? (
                <button type="button" onClick={() => onSelect?.(index)} className="w-full text-left hover:opacity-80">
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
