"use client"

import { Menu } from "@/lib/reicon"

import { useMobileNavigation } from "@/components/home/mobile-navigation-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function MobileAppNavTrigger({ className }: { className?: string }) {
  const { togglePanel } = useMobileNavigation()

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn("rounded-full lg:hidden", className)}
      onClick={() => togglePanel("app-nav")}
      aria-label="Open menu"
    >
      <Menu className="size-4" />
    </Button>
  )
}

export { MobileAppNavTrigger }
