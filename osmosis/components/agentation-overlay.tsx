"use client"

import dynamic from "next/dynamic"

const Agentation = dynamic(
  () => import("agentation").then((module) => module.Agentation),
  { ssr: false }
)

function AgentationOverlay() {
  // Hidden in production and in `npm run dev:demo` (for recordings).
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_DEMO) {
    return null
  }

  return <Agentation />
}

export { AgentationOverlay }
