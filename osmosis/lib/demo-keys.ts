"use client"

// Keyboard shortcuts for recording demos. Each press of the "next" key
// performs the next scripted step, so the flow looks hand-filled on camera.
//
//   Ctrl + .   next step
//   Ctrl + ,   restart the demo
//
// While the Guide panel is open the keys drive Guide; otherwise they drive
// the page (the Market Agent demo).

import * as React from "react"

const isNext = (e: KeyboardEvent) => e.ctrlKey && !e.metaKey && !e.altKey && e.key === "."
const isRestart = (e: KeyboardEvent) => e.ctrlKey && !e.metaKey && !e.altKey && e.key === ","
const guideOpen = () => document.documentElement.dataset.guideOpen === "true"

export const DEMO_RESTART_HREF = "/pine-ai/agents/local-ads/onboarding/step1"

/**
 * Calls `onNext` on Ctrl + . and restarts on Ctrl + , (by default, back to
 * the first Market Agent setup screen). Pass `surface: "guide"` to listen
 * only while Guide is open.
 */
export function useDemoKeys(
  onNext: () => void,
  options: { surface?: "page" | "guide"; onRestart?: () => void } = {}
) {
  const handlers = React.useRef({ onNext, onRestart: options.onRestart })
  React.useEffect(() => {
    handlers.current = { onNext, onRestart: options.onRestart }
  })
  const forGuide = options.surface === "guide"

  React.useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!isNext(event) && !isRestart(event)) return
      if (guideOpen() !== forGuide) return
      event.preventDefault()
      if (isNext(event)) handlers.current.onNext()
      else if (handlers.current.onRestart) handlers.current.onRestart()
      else window.location.assign(DEMO_RESTART_HREF)
    }
    window.addEventListener("keydown", handle)
    return () => window.removeEventListener("keydown", handle)
  }, [forGuide])
}

/** Types `text` into a setter one character at a time; returns a cancel function. */
export function typeOut(text: string, set: (value: string) => void, onDone?: () => void, msPerChar = 28) {
  let i = 0
  const timer = window.setInterval(() => {
    i += 1
    set(text.slice(0, i))
    if (i >= text.length) {
      window.clearInterval(timer)
      onDone?.()
    }
  }, msPerChar)
  return () => {
    window.clearInterval(timer)
    set(text)
    onDone?.()
  }
}
