"use client"

import * as React from "react"
import { CaretLeft, CaretRight } from "@/lib/reicon"
import Image from "next/image"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type TickerImage = {
  src: string
  alt: string
  width: number
  height: number
}

const GAP_PX = 12
const TRANSITION_MS = 1000
const TRANSITION_EASING = "cubic-bezier(0.22, 1, 0.36, 1)"

function ExploreProductsTicker({
  images,
  delayMs = 2000,
}: {
  images: TickerImage[]
  delayMs?: number
}) {
  const count = images.length
  const loopable = count > 1
  const middleStart = count
  const track = React.useMemo(() => [...images, ...images, ...images], [images])

  const [index, setIndex] = React.useState(loopable ? middleStart : 0)
  const [animated, setAnimated] = React.useState(true)
  const [stepPx, setStepPx] = React.useState(380)
  const firstCardRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (!firstCardRef.current) {
      return
    }

    const measure = () => {
      if (!firstCardRef.current) {
        return
      }

      const width = Math.round(firstCardRef.current.getBoundingClientRect().width)
      setStepPx(width + GAP_PX)
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(firstCardRef.current)

    return () => observer.disconnect()
  }, [])

  const next = React.useCallback(() => {
    if (!loopable) {
      return
    }
    setIndex((value) => value + 1)
  }, [loopable])

  const prev = React.useCallback(() => {
    if (!loopable) {
      return
    }
    setIndex((value) => value - 1)
  }, [loopable])

  React.useEffect(() => {
    if (!loopable) {
      return
    }

    const timer = window.setInterval(next, delayMs)
    return () => window.clearInterval(timer)
  }, [delayMs, loopable, next])

  React.useEffect(() => {
    if (animated) {
      return
    }

    const frame = window.requestAnimationFrame(() => setAnimated(true))
    return () => window.cancelAnimationFrame(frame)
  }, [animated])

  const handleTransitionEnd = () => {
    if (!loopable) {
      return
    }

    if (index >= count * 2) {
      setAnimated(false)
      setIndex((value) => value - count)
      return
    }

    if (index < count) {
      setAnimated(false)
      setIndex((value) => value + count)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Explore Pine products</h2>
        <div className="flex items-center gap-2">
          <Button
            size="icon-sm"
            variant="outline"
            className="rounded-full"
            onClick={prev}
            aria-label="Previous product"
          >
            <CaretLeft className="size-4" />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            className="rounded-full"
            onClick={next}
            aria-label="Next product"
          >
            <CaretRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-hidden">
        <div
          className={cn("flex items-stretch gap-3 will-change-transform")}
          style={{
            transform: `translateX(-${index * stepPx}px)`,
            transitionProperty: animated ? "transform" : "none",
            transitionDuration: animated ? `${TRANSITION_MS}ms` : "0ms",
            transitionTimingFunction: TRANSITION_EASING,
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {track.map((image, idx) => (
            <article
              key={`${image.src}-${idx}`}
              ref={idx === 0 ? firstCardRef : undefined}
              className="relative shrink-0 overflow-hidden rounded-[13px] border border-border/70 bg-card w-[min(84vw,368px)] sm:w-[min(62vw,368px)] md:w-[min(48vw,368px)] lg:w-[min(36vw,368px)] xl:w-[min(31vw,368px)]"
              style={{ aspectRatio: `${image.width} / ${image.height}` }}
            >
              <Image src={image.src} alt={image.alt} fill className="object-cover" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export { ExploreProductsTicker }
