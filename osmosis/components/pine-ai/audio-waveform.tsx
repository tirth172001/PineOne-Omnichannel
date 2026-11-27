"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

type AudioWaveformProps = React.ComponentProps<"div"> & {
  analyser?: AnalyserNode | null
  levels?: number[]
  label?: string
}

/** Draws either a live or a saved voice-note waveform. */
function AudioWaveform({
  analyser = null,
  levels = [],
  label = "Voice note waveform",
  className,
  ...props
}: AudioWaveformProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || (!analyser && levels.length === 0)) {
      return
    }

    const context = canvas.getContext("2d")
    if (!context) {
      return
    }

    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    let frameId = 0
    let width = 0
    let height = 0

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      width = bounds.width
      height = bounds.height
      canvas.width = Math.max(1, Math.round(width * pixelRatio))
      canvas.height = Math.max(1, Math.round(height * pixelRatio))
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    const draw = () => {
      if (analyser && data) {
        analyser.getByteFrequencyData(data)
      }
      context.clearRect(0, 0, width, height)

      const barCount = analyser
        ? Math.max(18, Math.floor(width / 8))
        : Math.max(levels.length, 18)
      const gap = 3
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount)
      const minHeight = 3

      context.fillStyle = "rgba(82, 82, 91, 0.82)"
      for (let index = 0; index < barCount; index += 1) {
        const level = analyser && data
          ? data[
              Math.min(
                data.length - 1,
                Math.floor((index / barCount) * Math.max(data.length * 0.35, 1))
              )
            ] / 255
          : (levels[index % Math.max(levels.length, 1)] ?? 16) / 100
        const barHeight = Math.max(minHeight, level * (height - minHeight))
        const x = index * (barWidth + gap)
        const y = (height - barHeight) / 2
        context.beginPath()
        context.roundRect(x, y, barWidth, barHeight, barWidth / 2)
        context.fill()
      }

      if (analyser) {
        frameId = window.requestAnimationFrame(draw)
      }
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    draw()

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
    }
  }, [analyser, levels])

  return (
    <div
      aria-label={label}
      role="status"
      className={cn("h-8 w-full", className)}
      {...props}
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  )
}

export { AudioWaveform }
