"use client"

import { Bell, QrCode } from "@/lib/reicon"
import Image from "next/image"
import { usePathname } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { MerchantAvatar } from "@/components/home/merchant-avatar"
import { MobileAppNavTrigger } from "@/components/home/mobile-app-nav-trigger"
import { Button } from "@/components/ui/button"

// Shown before a profile is picked, e.g. while the session loads.
const DEFAULT_MERCHANT: { businessName: string; logo?: string } = { businessName: "GD Electronics" }

function MerchantShellHeader() {
  const pathname = usePathname()
  const { selectedProfile } = useAuthFlow()
  const merchant = selectedProfile ?? DEFAULT_MERCHANT
  const showDesktopHeader = pathname !== "/support"

  return (
    <header className="space-y-4">
      <div className="relative flex items-center justify-between gap-3 lg:hidden">
        <MobileAppNavTrigger />

        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2">
          <Image
            src="/logos/pine-labs/pine-one-wordmark.svg"
            alt="Pine One"
            width={28}
            height={28}
            className="h-[22px] w-auto"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Button size="icon" variant="ghost" className="relative rounded-full">
            <Bell className="size-5" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 lg:hidden">
        <MerchantAvatar name={merchant.businessName} logo={merchant.logo} />
        <div>
          <p className="text-xl leading-none font-semibold">{merchant.businessName}</p>
        </div>
      </div>

      {showDesktopHeader ? (
        <div className="hidden items-center justify-between gap-4 lg:flex">
          <div className="flex items-center gap-3">
            <MerchantAvatar name={merchant.businessName} logo={merchant.logo} className="size-12" />
            <div>
              <p className="text-2xl leading-none font-semibold">{merchant.businessName}</p>
            </div>
          </div>

          <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
            <Button size="icon" variant="ghost" className="rounded-full">
              <QrCode className="size-5" />
            </Button>
            <Button size="icon" variant="ghost" className="relative rounded-full">
              <Bell className="size-5" />
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" />
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

export { MerchantShellHeader }
