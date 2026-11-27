"use client"

import * as React from "react"
import { DEFAULT_GUIDE_LAUNCH_CONTEXT, type GuideLaunchContext } from "@/lib/guide/initiator-prompts"

const noopSetContext: (context: GuideLaunchContext) => void = () => {}
const GuideContext = React.createContext({ context: DEFAULT_GUIDE_LAUNCH_CONTEXT, setContext: noopSetContext })

function GuideContextProvider({ children }: { children: React.ReactNode }) {
  const [context, setContextState] = React.useState(DEFAULT_GUIDE_LAUNCH_CONTEXT)
  const setContext = React.useCallback((next: GuideLaunchContext) => {
    setContextState((current) =>
      current.surface === next.surface &&
      current.source === next.source &&
      current.focus === next.focus &&
      current.routeContext === next.routeContext &&
      current.entryLabel === next.entryLabel &&
      current.ticketIntent === next.ticketIntent &&
      current.ticketForm === next.ticketForm &&
      current.ticketReference === next.ticketReference
        ? current
        : next
    )
  }, [])
  const value = React.useMemo(() => ({ context, setContext }), [context, setContext])
  return <GuideContext.Provider value={value}>{children}</GuideContext.Provider>
}

function useGuideContext() { return React.useContext(GuideContext) }

function GuideContextRegistrar({ context }: { context: GuideLaunchContext }) {
  const { setContext } = useGuideContext()
  React.useEffect(() => { setContext(context) }, [context, setContext])
  return null
}

export { GuideContextProvider, GuideContextRegistrar, useGuideContext }
