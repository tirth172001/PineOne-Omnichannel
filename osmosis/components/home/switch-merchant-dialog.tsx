"use client"

import { Dialog } from "@base-ui/react/dialog"
import { toast } from "sonner"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { MerchantAvatar } from "@/components/home/merchant-avatar"
import { Check, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

/** What each merchant's side panel looks like, so the list says what switching will show. */
const NAV_LABEL = { full: "Full menu, grouped", flat: "Full menu, no nesting" } as const

/**
 * Switch Merchant from the side panel: every merchant profile in a modal,
 * the current one ticked. Picking one switches in place (the page stays,
 * its data and the side panel follow the new merchant) and closes the modal.
 * Same modal pattern as Guide's feedback dialog.
 */
function SwitchMerchantDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { selectedProfile, merchantProfiles, selectMerchantProfile } = useAuthFlow()

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-black/40 duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[71] flex max-h-[min(640px,calc(100dvh-2rem))] w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-card p-5 text-foreground shadow-xl outline-none duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="text-lg leading-7 font-medium">Switch merchant</Dialog.Title>
              <Dialog.Description className="text-sm leading-5 text-muted-foreground">
                Pick a merchant to see their business and menu.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close" className="-mt-0.5 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-muted">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <ul className="-mx-1 flex min-h-0 flex-col gap-1 overflow-y-auto px-1">
            {merchantProfiles.map((profile) => {
              const current = profile.id === selectedProfile?.id
              return (
                <li key={profile.id}>
                  <button
                    type="button"
                    aria-current={current ? "true" : undefined}
                    onClick={() => {
                      onClose()
                      if (current) return
                      selectMerchantProfile(profile.id)
                      toast(`Switched to ${profile.businessName}`)
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none hover:bg-muted focus-visible:bg-muted",
                      current && "bg-muted"
                    )}
                  >
                    <MerchantAvatar name={profile.businessName} logo={profile.logo} className="size-10 shrink-0" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm leading-5 font-medium">{profile.businessName}</span>
                      <span className="truncate text-xs leading-4 text-muted-foreground">
                        {profile.merchantId} · {profile.nav ? NAV_LABEL[profile.nav] : "Standard menu"}
                      </span>
                    </span>
                    {current ? <Check className="size-5 shrink-0 text-primary" aria-label="Current merchant" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { SwitchMerchantDialog }
