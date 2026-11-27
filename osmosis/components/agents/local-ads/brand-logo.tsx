import Image from "next/image"

import { cn } from "@/lib/utils"

// Maps: Google's product logo (fonts.gstatic.com/s/i/productlogos/maps/v7/192px.svg).
// YouTube: Simple Icons (CC0), rendered in the platform's red/white palette.
// Other marks reuse the prototype's existing local brand assets.
const ADS_BRANDS = {
  google: { name: "Google", src: "/logos/brands/google.svg?v=svgrepo-1" },
  "google-ads": { name: "Google Ads", src: "/logos/brands/google-ads.svg?v=svgrepo-1" },
  "google-maps": { name: "Google Maps", src: "/logos/brands/google-maps.svg" },
  youtube: { name: "YouTube", src: "/logos/brands/youtube.svg" },
  gmail: { name: "Gmail", src: "/logos/brands/gmail.svg" },
  whatsapp: { name: "WhatsApp", src: "/logos/upi-apps/whatsapp-square.svg" },
} as const

type AdsBrand = keyof typeof ADS_BRANDS

/** Local assets keep company marks crisp and available throughout a recording. */
export function AdsBrandLogo({
  brand,
  size = 20,
  decorative = true,
  className,
}: {
  brand: AdsBrand
  size?: number
  /** Marks beside a company label do not need a second screen-reader label. */
  decorative?: boolean
  className?: string
}) {
  const asset = ADS_BRANDS[brand]
  return (
    <Image
      src={asset.src}
      alt={decorative ? "" : asset.name}
      aria-hidden={decorative || undefined}
      width={size}
      height={size}
      unoptimized
      className={cn("inline-block shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  )
}

/** Match the placement labels used by the review and preview screens. */
export function AdsPlacementLogo({ name, size = 20 }: { name: string; size?: number }) {
  const label = name.toLowerCase()
  if (label.includes("youtube")) return <AdsBrandLogo brand="youtube" size={size} />
  if (label.includes("gmail")) return <AdsBrandLogo brand="gmail" size={size} />
  if (label.includes("maps")) return <AdsBrandLogo brand="google-maps" size={size} />
  if (label.includes("search") || label.includes("discover")) {
    return <AdsBrandLogo brand="google" size={size} />
  }
  return <AdsBrandLogo brand="google-ads" size={size} />
}
