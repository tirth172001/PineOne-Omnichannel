import Image from "next/image"

import type { AgentVisual } from "@/lib/agents/catalog"
import { cn } from "@/lib/utils"

// Agent artwork: the existing agent image, tinted with mix-blend-color and
// cropped by `heroImageClassName`. Same rendering as the original agent cards;
// the container decides the aspect ratio.
function AgentArtwork({
  visual,
  fill = false,
  className,
  children,
}: {
  visual: AgentVisual
  /**
   * Cover the whole container instead of a width-sized square. Use for
   * banners whose height can exceed their width (e.g. heroes on mobile).
   */
  fill?: boolean
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden",
        visual.imageTintClassName,
        className
      )}
    >
      <div
        className={cn(
          "absolute",
          fill ? "inset-0" : "top-[-2.1%] left-1/2 aspect-square w-full -translate-x-1/2"
        )}
        aria-hidden="true"
      >
        <div className={cn("absolute max-w-none", visual.heroImageClassName)}>
          <Image
            src={visual.imageSrc}
            alt=""
            width={760}
            height={760}
            unoptimized
            className="absolute inset-0 size-full max-w-none object-cover"
          />
        </div>
        <span
          className={cn(
            "pointer-events-none absolute inset-0 mix-blend-color",
            visual.imageTintClassName
          )}
        />
      </div>
      {children}
    </div>
  )
}

export { AgentArtwork }
