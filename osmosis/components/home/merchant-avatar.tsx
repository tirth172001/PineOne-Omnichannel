"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

function getMerchantInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

// Merchant logo with an initials fallback, used when a profile has no logo
// or the image fails to load.
function MerchantAvatar({
  name,
  logo,
  className,
}: {
  name: string
  logo?: string
  className?: string
}) {
  return (
    <Avatar className={cn("size-8 rounded-full bg-primary text-primary-foreground", className)}>
      {logo ? (
        <AvatarImage src={logo} alt={`${name} merchant logo`} className="rounded-full object-cover" />
      ) : null}
      <AvatarFallback className="rounded-full bg-primary text-base font-semibold text-primary-foreground">
        {getMerchantInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

export { MerchantAvatar, getMerchantInitials }
