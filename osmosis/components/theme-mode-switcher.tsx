"use client"

import * as React from "react"
import { Moon, Sun } from "@/lib/reicon"
import { useTheme } from "next-themes"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

type Language = "en" | "hi"

const TRANSITION_CLASS = "theme-transitioning"
const TRANSITION_DURATION_MS = 360

function ThemeModeSwitcher({
  language,
  onLanguageChange,
}: {
  language: Language
  onLanguageChange: (language: Language) => void
}) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const timeoutRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    setMounted(true)

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const activeTheme = mounted ? resolvedTheme : "light"

  const handleThemeChange = (nextTheme: "light" | "dark") => {
    if (activeTheme === nextTheme) {
      return
    }

    const root = document.documentElement
    root.classList.add(TRANSITION_CLASS)
    setTheme(nextTheme)

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = window.setTimeout(() => {
      root.classList.remove(TRANSITION_CLASS)
      timeoutRef.current = null
    }, TRANSITION_DURATION_MS)
  }

  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center rounded-full border border-border bg-card/85 p-1 shadow-xs backdrop-blur-sm">
        <button
          type="button"
          onClick={() => handleThemeChange("light")}
          aria-label="Switch to light mode"
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-full transition-all duration-300 ease-out",
            activeTheme === "light"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Sun className="size-3.5" weight={activeTheme === "light" ? "fill" : "regular"} />
        </button>
        <button
          type="button"
          onClick={() => handleThemeChange("dark")}
          aria-label="Switch to dark mode"
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-full transition-all duration-300 ease-out",
            activeTheme === "dark"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Moon className="size-3.5" weight={activeTheme === "dark" ? "fill" : "regular"} />
        </button>
      </div>

      <Select value={language} onValueChange={(value) => onLanguageChange(value as Language)}>
        <SelectTrigger className="h-9 w-[128px] rounded-full bg-card/85">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="en">English</SelectItem>
          <SelectItem value="hi">हिन्दी</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

export { ThemeModeSwitcher }
