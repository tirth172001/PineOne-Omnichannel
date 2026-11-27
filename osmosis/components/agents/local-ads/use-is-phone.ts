"use client"

import * as React from "react"

// True below the lg breakpoint, where the app switches to its phone layout.
// Used where a prop (not a class) has to change, e.g. calendar month count.
const QUERY = "(max-width: 1023px)"

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

export function useIsPhone() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  )
}
