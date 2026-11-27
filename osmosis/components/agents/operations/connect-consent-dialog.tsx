"use client"

import * as React from "react"
import Image from "next/image"

import { ConnectorLogo } from "@/components/agents/operations/run-details-sheet"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { SetupConnector } from "@/lib/agents/agent-setup"
import { ArrowSwapHorizontal, Check, Lock, SpinnerGap } from "@/lib/reicon"

// The provider's consent screen, simulated: which agent wants access, what
// it can read, and Allow. Used when connecting or reconnecting a tool from
// Manage agent.

export function ConnectConsentDialog({
  connector,
  agentName,
  signedInAs = "accounts@gdelectronics.in",
  footnote = "Read only. You can disconnect any time from Manage agent.",
  onClose,
  onAllow,
}: {
  connector: SetupConnector | null
  agentName: string
  signedInAs?: string
  footnote?: string
  onClose: () => void
  onAllow: (connector: SetupConnector) => void
}) {
  const [connecting, setConnecting] = React.useState(false)

  const allow = () => {
    if (!connector) return
    setConnecting(true)
    // Stands in for the round trip to the provider.
    window.setTimeout(() => {
      setConnecting(false)
      onAllow(connector)
    }, 900)
  }

  return (
    <AlertDialog open={Boolean(connector)} onOpenChange={(open) => (!open && !connecting ? onClose() : undefined)}>
      <AlertDialogContent className="gap-5 sm:max-w-md">
        {connector ? (
          <>
            <div className="flex items-center justify-center gap-3 pt-2">
              <span className="grid size-12 place-items-center rounded-xl border border-border bg-white">
                <Image src="/logos/pine-labs/pine-labs-icon.svg" alt="Pine One" width={28} height={28} unoptimized />
              </span>
              <ArrowSwapHorizontal className="size-4 text-muted-foreground" />
              {connector.logo.src || connector.id !== "meta" ? (
                <ConnectorLogo source={connector.name} className="size-12 rounded-xl" />
              ) : (
                // No Meta logo in the prototype's assets yet.
                <span className="grid size-12 place-items-center rounded-xl bg-[#0866ff] text-lg font-semibold text-white">M</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5 text-center">
              <AlertDialogTitle className="text-base leading-6">
                {agentName} wants to access your {connector.name} account
              </AlertDialogTitle>
              <AlertDialogDescription>
                Signed in as {signedInAs}. Pine One will be able to:
              </AlertDialogDescription>
            </div>
            <ul className="flex flex-col gap-2 rounded-md border border-border p-3">
              {connector.scopes.map((scope) => (
                <li key={scope} className="flex items-start gap-2 text-sm leading-5 text-foreground">
                  <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {scope}
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
              <Lock className="mt-0.5 size-4 shrink-0" />
              {footnote}
            </p>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={connecting}>Cancel</AlertDialogCancel>
              <Button onClick={allow} disabled={connecting}>
                {connecting ? <SpinnerGap className="size-4 animate-spin" /> : null}
                {connecting ? "Connecting…" : "Allow"}
              </Button>
            </AlertDialogFooter>
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  )
}
