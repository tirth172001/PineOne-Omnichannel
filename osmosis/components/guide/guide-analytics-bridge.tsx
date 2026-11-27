"use client"

import * as React from "react"

const GUIDE_ANALYTICS_EVENTS = [
  "guide:initiator-impression",
  "guide:initiator-selected",
  "guide:initiator-dismissed",
] as const

/** Persists Guide prompt events without coupling presentation to analytics. */
function GuideAnalyticsBridge() {
  React.useEffect(() => {
    const send = (event: Event) => {
      const detail =
        event instanceof CustomEvent && event.detail && typeof event.detail === "object"
          ? event.detail
          : {}

      void fetch("/api/guide/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ name: event.type, detail }),
      })
    }

    GUIDE_ANALYTICS_EVENTS.forEach((name) => window.addEventListener(name, send))
    return () => GUIDE_ANALYTICS_EVENTS.forEach((name) => window.removeEventListener(name, send))
  }, [])

  return null
}

export { GuideAnalyticsBridge }
