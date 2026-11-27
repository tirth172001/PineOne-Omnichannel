"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

// Labels for the collapsed nav. The first tooltip waits 2s; once one is
// showing, moving to the next item opens its label straight away.

const FIRST_DELAY_MS = 2000
// How long after one label closes the next still opens instantly.
const INSTANT_WINDOW_MS = 600

export function NavTooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delay={FIRST_DELAY_MS} closeDelay={0} timeout={INSTANT_WINDOW_MS}>
      {children}
    </TooltipPrimitive.Provider>
  )
}

/** Wraps a nav item; shows `label` to its right when `enabled`. */
export function NavTooltip({
  label,
  enabled,
  children,
}: {
  label: string
  enabled: boolean
  children: React.ReactElement
}) {
  if (!enabled) return children
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side="right" sideOffset={10} className="z-50">
          <TooltipPrimitive.Popup className="rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md transition-opacity duration-100 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
            {label}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
