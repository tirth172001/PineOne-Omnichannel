"use client"

import * as React from "react"
import NumberFlow, { type Value } from "@number-flow/react"

type NumberTicker02Props = {
  value: Value
  currency?: string
  decimals?: number
  locales?: Intl.LocalesArgument
  animateOnMount?: boolean
  className?: string
}

function NumberTicker02({
  value,
  currency = "INR",
  decimals = 0,
  locales = "en-IN",
  animateOnMount = true,
  className,
}: NumberTicker02Props) {
  const initialValue = animateOnMount && typeof value === "number" ? 0 : value
  const [displayValue, setDisplayValue] = React.useState<Value>(initialValue)

  React.useEffect(() => {
    if (!animateOnMount) {
      setDisplayValue(value)
      return
    }

    const frame = window.requestAnimationFrame(() => setDisplayValue(value))
    return () => window.cancelAnimationFrame(frame)
  }, [animateOnMount, value])

  return (
    <NumberFlow
      value={displayValue}
      locales={locales}
      format={{
        style: "currency",
        currency,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }}
      className={className}
    />
  )
}

export { NumberTicker02 }
