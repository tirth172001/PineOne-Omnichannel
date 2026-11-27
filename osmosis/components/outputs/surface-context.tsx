"use client"

import * as React from "react"

import type { OutputBlock, OutputEventHandler, OutputSurface } from "@/lib/outputs/types"

type OutputSurfaceContextValue = {
  surface: OutputSurface
  /** Email and WhatsApp: no animation, hover or input; draws like a snapshot. */
  isStatic: boolean
  onAction?: OutputEventHandler
  /** Renders nested blocks (used by group blocks) without a circular import. */
  renderBlocks: (blocks: OutputBlock[]) => React.ReactNode
}

const OutputSurfaceContext = React.createContext<OutputSurfaceContextValue>({
  surface: "guide",
  isStatic: false,
  renderBlocks: () => null,
})

export function OutputSurfaceProvider({
  value,
  children,
}: {
  value: OutputSurfaceContextValue
  children: React.ReactNode
}) {
  return <OutputSurfaceContext.Provider value={value}>{children}</OutputSurfaceContext.Provider>
}

export function useOutputSurface() {
  return React.useContext(OutputSurfaceContext)
}

/** Fires an output event; a no-op on static surfaces. */
export function useOutputAction() {
  const { onAction, isStatic } = useOutputSurface()
  return React.useCallback(
    (id: string, blockId?: string, value?: unknown) => {
      if (!isStatic) onAction?.({ id, blockId, value })
    },
    [isStatic, onAction]
  )
}
