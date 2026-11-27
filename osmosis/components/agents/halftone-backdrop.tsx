import { cn } from "@/lib/utils"

// Agent backdrop: a liquid, non-uniform colour field (soft diagonal bands of
// several hues, heavily blurred) under a fine halftone dot screen. Drawn in
// CSS so it stays sharp at any size. Each agent keeps its own colour family.

type HalftonePalette = {
  /** Base fill behind the bands. */
  base: string
  /** Four band colours, in a mix of hues so the field isn't one flat tone. */
  bands: [string, string, string, string]
}

const AGENT_PALETTES: Record<string, HalftonePalette> = {
  "local-ads": {
    base: "#2f6c8f",
    bands: ["#cfe3f2", "#3f8f6b", "#5d6f8f", "#e3c46a"],
  },
  "campaign-analyzer": {
    base: "#3b5b9e",
    bands: ["#c3d2f2", "#5d78b8", "#6e6f90", "#8fa8e0"],
  },
  chargeback: {
    base: "#7a5a42",
    bands: ["#d8c1a8", "#8c6f3a", "#5b4a44", "#b78a66"],
  },
  daily_business_snapshot: {
    base: "#b7678f",
    bands: ["#d8cbd6", "#8f8a55", "#6e6f80", "#e7a3c4"],
  },
  payment_failure_spike_alert: {
    base: "#2f5f93",
    bands: ["#a9c8ea", "#4c8f9e", "#7d7a9e", "#1f3d66"],
  },
  settlement_reconciliation_recon: {
    base: "#2b7f86",
    bands: ["#b8e6e2", "#6f9f6a", "#5a7a8f", "#9ad4d8"],
  },
  refund_watchman: {
    base: "#6f8a3a",
    bands: ["#d6e3b0", "#9a9a3c", "#6f7f7a", "#c9b8a0"],
  },
  low_payment_volume_alert: {
    base: "#5d3f9e",
    bands: ["#c9b6f0", "#8a6fae", "#6e7aa0", "#d5a6d8"],
  },
}

// Band shapes inside a container tilted -35°, so the colours flow diagonally.
const BAND_SHAPES = [
  "left-[-5%] top-[5%] h-[45%] w-[65%]",
  "left-[30%] top-[30%] h-[32%] w-[75%]",
  "left-[5%] top-[58%] h-[26%] w-[60%]",
  "left-[55%] top-[55%] h-[45%] w-[60%]",
]

const TOP_RIGHT_FADE = "radial-gradient(ellipse 85% 90% at 100% 0%, black 0%, rgb(0 0 0 / 0.5) 40%, transparent 75%)"

function HalftoneBackdrop({
  agentId,
  size = "lg",
  className,
}: {
  agentId: string
  /** "sm" for small cards: tighter blur and a finer, lighter dot screen. */
  size?: "sm" | "lg"
  className?: string
}) {
  const palette = AGENT_PALETTES[agentId] ?? AGENT_PALETTES.chargeback
  const small = size === "sm"
  const dot = small ? 4 : 6

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ backgroundColor: palette.base }}
    >
      <div
        className="absolute -inset-[30%] -rotate-[35deg]"
        style={{ filter: `blur(${small ? 14 : 48}px)` }}
      >
        {palette.bands.map((color, index) => (
          <span
            key={color}
            className={cn("absolute rounded-full", BAND_SHAPES[index])}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      {/* Halftone screen: small dots on a regular grid. On banners the dots
          are lighter and gather in the top-right corner, fading out before
          the title and copy on the left. */}
      <div
        className={cn("absolute inset-0 mix-blend-multiply", small ? "opacity-30" : "opacity-25")}
        style={{
          backgroundImage: `radial-gradient(circle, rgb(20 10 4 / 0.5) ${small ? 0.6 : 0.9}px, transparent ${small ? 1 : 1.4}px)`,
          backgroundSize: `${dot}px ${dot}px`,
          ...(small ? null : { maskImage: TOP_RIGHT_FADE, WebkitMaskImage: TOP_RIGHT_FADE }),
        }}
      />
    </div>
  )
}

export { HalftoneBackdrop }
