import Image from "next/image"

import { getBankLogo, getUpiAppLogo, type UpiAppShape } from "@/lib/logos"
import { cn } from "@/lib/utils"

// Small brand marks for banks and UPI apps. Both return null when the name
// is unknown so callers can fall back to a generic icon.

type BrandMarkProps = {
  name: string | undefined | null
  /** Rendered size in px. */
  size?: number
  className?: string
}

function BankMark({ name, size = 20, className }: BrandMarkProps) {
  const bank = getBankLogo(name)
  if (!bank) return null

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white",
        className
      )}
      style={{ width: size, height: size, padding: Math.max(2, Math.round(size / 8)) }}
    >
      <Image
        src={bank.symbol}
        alt={bank.name}
        width={size}
        height={size}
        unoptimized
        className="size-full object-contain"
      />
    </span>
  )
}

function UpiAppMark({
  name,
  size = 20,
  shape = "circle",
  className,
}: BrandMarkProps & { shape?: UpiAppShape }) {
  const app = getUpiAppLogo(name)
  if (!app) return null

  return (
    <Image
      src={app.src(shape)}
      alt={app.name}
      width={size}
      height={size}
      unoptimized
      className={cn(
        "shrink-0 object-contain",
        shape === "circle" ? "rounded-full" : "rounded-md",
        className
      )}
      style={{ width: size, height: size }}
    />
  )
}

/** Renders a UPI app mark if the name is a UPI app, otherwise a bank mark. */
function PaymentProviderMark(props: BrandMarkProps) {
  if (getUpiAppLogo(props.name)) return <UpiAppMark {...props} />
  return <BankMark {...props} />
}

export { BankMark, PaymentProviderMark, UpiAppMark }
