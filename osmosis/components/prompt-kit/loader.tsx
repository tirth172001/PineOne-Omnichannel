"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type LoaderVariant =
  | "circular"
  | "classic"
  | "pulse"
  | "pulse-dot"
  | "dots"
  | "typing"
  | "wave"
  | "bars"
  | "terminal"
  | "text-blink"
  | "text-shimmer"
  | "loading-dots"

type LoaderProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: LoaderVariant
}

function WaveLoader({ className }: { className?: string }) {
  return (
    <div
      className={cn("inline-flex items-end gap-1 text-foreground/75", className)}
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <span
          key={index}
          className="h-3 w-1 rounded-full bg-current animate-[pine-wave_1s_ease-in-out_infinite]"
          style={{
            animationDelay: `${index * 120}ms`,
            opacity: 0.45 + index * 0.1,
          }}
        />
      ))}
    </div>
  )
}

export function Loader({
  variant = "wave",
  className,
  "aria-label": ariaLabel = "Loading",
  ...props
}: LoaderProps) {
  return (
    <div
      className={cn("inline-flex items-center", className)}
      aria-label={ariaLabel}
      role="status"
      {...props}
    >
      <style jsx>{`
        @keyframes pine-wave {
          0%,
          100% {
            transform: scaleY(0.55);
          }
          50% {
            transform: scaleY(1.35);
          }
        }
      `}</style>
      {variant === "wave" ? <WaveLoader /> : <WaveLoader />}
      <span className="sr-only">{ariaLabel}</span>
    </div>
  )
}
