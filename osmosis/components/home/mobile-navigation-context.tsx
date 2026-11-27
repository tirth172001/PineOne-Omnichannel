"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

type MobilePanel = "app-nav" | "pine-history"

type MobileNavigationContextValue = {
  activePanel: MobilePanel | null
  openPanel: (panel: MobilePanel) => void
  closePanel: () => void
  togglePanel: (panel: MobilePanel) => void
}

const MobileNavigationContext =
  React.createContext<MobileNavigationContextValue | null>(null)

function MobileNavigationProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [activePanel, setActivePanel] = React.useState<MobilePanel | null>(null)

  React.useEffect(() => {
    setActivePanel(null)
  }, [pathname])

  React.useEffect(() => {
    if (!activePanel) {
      return
    }

    const originalOverflow = document.body.style.overflow
    const originalTouchAction = document.body.style.touchAction

    document.body.style.overflow = "hidden"
    document.body.style.touchAction = "none"

    return () => {
      document.body.style.overflow = originalOverflow
      document.body.style.touchAction = originalTouchAction
    }
  }, [activePanel])

  React.useEffect(() => {
    if (!activePanel) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActivePanel(null)
      }
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [activePanel])

  const value: MobileNavigationContextValue = {
    activePanel,
    openPanel: (panel) => setActivePanel(panel),
    closePanel: () => setActivePanel(null),
    togglePanel: (panel) =>
      setActivePanel((current) => (current === panel ? null : panel)),
  }

  return (
    <MobileNavigationContext.Provider value={value}>
      {children}
    </MobileNavigationContext.Provider>
  )
}

function useMobileNavigation() {
  const context = React.useContext(MobileNavigationContext)

  if (!context) {
    throw new Error(
      "useMobileNavigation must be used within MobileNavigationProvider"
    )
  }

  return context
}

export { MobileNavigationProvider, useMobileNavigation }
