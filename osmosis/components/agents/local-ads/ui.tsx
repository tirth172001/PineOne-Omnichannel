"use client"

// Dialog, tooltip and popover primitives for the Market Agent screens, built on
// Base UI like the rest of Osmosis. They keep the Radix-style API the ported
// screens use (`asChild`, `onOpenChange`, `delayDuration`).

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

import { X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

export { Button } from "@/components/ui/button"
export { Calendar } from "@/components/ui/calendar"
export { Checkbox } from "@/components/ui/checkbox"
export {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type AsChild = { asChild?: boolean; children?: React.ReactNode }

/** Radix `asChild` → Base UI `render`. */
function asRender(asChild: boolean | undefined, children: React.ReactNode) {
  if (asChild && React.isValidElement(children)) {
    return { render: children as React.ReactElement }
  }
  return { children }
}

// Dialog ---------------------------------------------------------------------

export function Dialog({
  open,
  onOpenChange,
  children,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      {children}
    </DialogPrimitive.Root>
  )
}

// Below lg a dialog becomes a bottom sheet (or, for long reviews, the whole
// screen) so actions sit within thumb reach.
const PHONE_LAYOUT = {
  sheet:
    "max-lg:top-auto max-lg:bottom-0 max-lg:left-0 max-lg:max-h-[90dvh] max-lg:w-full max-lg:max-w-none max-lg:translate-x-0 max-lg:translate-y-0 max-lg:overflow-y-auto max-lg:rounded-t-2xl max-lg:rounded-b-none max-lg:border-x-0 max-lg:border-b-0 max-lg:px-4 max-lg:pt-3 max-lg:pb-[calc(1rem+env(safe-area-inset-bottom))] max-lg:duration-200 max-lg:data-open:slide-in-from-bottom max-lg:data-closed:slide-out-to-bottom",
  fullscreen:
    "max-lg:inset-0 max-lg:top-0 max-lg:left-0 max-lg:h-[100dvh] max-lg:w-full max-lg:max-w-none max-lg:translate-x-0 max-lg:translate-y-0 max-lg:rounded-none max-lg:border-0 max-lg:duration-200 max-lg:data-open:slide-in-from-bottom max-lg:data-closed:slide-out-to-bottom",
} as const

export function DialogContent({
  className,
  children,
  hideClose,
  phone = "sheet",
}: {
  className?: string
  children?: React.ReactNode
  hideClose?: boolean
  phone?: keyof typeof PHONE_LAYOUT
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/30 duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <DialogPrimitive.Popup
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          PHONE_LAYOUT[phone],
          className
        )}
      >
        {phone === "sheet" ? (
          <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30 lg:hidden" />
        ) : null}
        {children}
        {hideClose ? null : (
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5 text-left", className)} {...props} />
}

export function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      className={cn("text-base font-semibold text-foreground", className)}
      {...props}
    />
  )
}

export function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

// Tooltip --------------------------------------------------------------------

export function TooltipProvider({
  delayDuration,
  children,
}: {
  delayDuration?: number
  children?: React.ReactNode
}) {
  return <TooltipPrimitive.Provider delay={delayDuration}>{children}</TooltipPrimitive.Provider>
}

export function Tooltip({ children }: { children?: React.ReactNode }) {
  return <TooltipPrimitive.Root>{children}</TooltipPrimitive.Root>
}

export function TooltipTrigger({ asChild, children, ...props }: AsChild & TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger {...props} {...asRender(asChild, children)} />
}

export function TooltipContent({
  side = "top",
  sideOffset = 6,
  align,
  className,
  children,
}: {
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
  align?: "start" | "center" | "end"
  className?: string
  children?: React.ReactNode
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} align={align} className="z-50">
        <TooltipPrimitive.Popup
          className={cn(
            "rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md",
            className
          )}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

// Popover --------------------------------------------------------------------

export function Popover({
  open,
  onOpenChange,
  children,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children?: React.ReactNode
}) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      {children}
    </PopoverPrimitive.Root>
  )
}

export function PopoverTrigger({ asChild, children, ...props }: AsChild & PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger {...props} {...asRender(asChild, children)} />
}

export function PopoverContent({
  align = "center",
  side = "bottom",
  sideOffset = 4,
  className,
  children,
}: {
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
  className?: string
  children?: React.ReactNode
}) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner align={align} side={side} sideOffset={sideOffset} className="isolate z-50">
        <PopoverPrimitive.Popup
          className={cn(
            "z-50 w-72 rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
            className
          )}
        >
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}
