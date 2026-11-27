"use client"

import * as React from "react"
import { X } from "@/lib/reicon"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type MobileDrawerProps = {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  className?: string
  contentClassName?: string
  headerLeading?: React.ReactNode
  side?: "left" | "bottom"
}

function MobileDrawer({
  open,
  onClose,
  title,
  children,
  className,
  contentClassName,
  headerLeading,
  side = "left",
}: MobileDrawerProps) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label={title ? `Close ${title}` : "Close panel"}
        className="absolute inset-0 bg-black/10 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside
        className={cn(
          side === "bottom"
            ? "absolute inset-x-0 bottom-0 flex max-h-[82vh] min-h-[320px] flex-col overflow-hidden rounded-t-[28px] border border-border/80 border-b-0 bg-white shadow-2xl animate-in fade-in-0 slide-in-from-bottom-4 duration-150"
            : "absolute inset-y-3 left-3 flex w-[min(320px,calc(100vw-24px))] flex-col overflow-hidden rounded-[24px] border border-border/80 bg-white shadow-xl",
          className
        )}
      >
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <div className="flex min-w-0 items-center">
            {headerLeading ? headerLeading : null}
            {title ? (
              <p className="text-sm font-semibold text-foreground">{title}</p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 rounded-full"
            onClick={onClose}
            aria-label={title ? `Close ${title}` : "Close panel"}
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className={cn("min-h-0 flex-1 overflow-y-auto", contentClassName)}>
          {children}
        </div>
      </aside>
    </div>
  )
}

export { MobileDrawer }
