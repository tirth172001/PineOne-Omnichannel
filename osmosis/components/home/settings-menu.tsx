"use client"

import * as React from "react"
import { GearSix, Moon, SignOut, Sun } from "@/lib/reicon"
import { useTheme } from "next-themes"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Button } from "@/components/ui/button"
import { NavTooltip } from "@/components/home/nav-tooltip"
import { cn } from "@/lib/utils"

const TRANSITION_CLASS = "theme-transitioning"
const TRANSITION_DURATION_MS = 360

function SettingsMenu({ collapsed = false }: { collapsed?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()
  const { signOut } = useAuthFlow()
  const [mounted, setMounted] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const timeoutRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    setMounted(true)

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  React.useEffect(() => {
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
      }
    }

    window.addEventListener("mousedown", onPointerDown)
    window.addEventListener("touchstart", onPointerDown)
    window.addEventListener("keydown", onKeyDown)

    return () => {
      window.removeEventListener("mousedown", onPointerDown)
      window.removeEventListener("touchstart", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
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
    <div ref={rootRef} className="relative">
      <NavTooltip label="Settings" enabled={collapsed && !open}>
        <Button
          variant="ghost"
          onClick={() => setOpen((value) => !value)}
          aria-haspopup="menu"
          aria-expanded={open}
          className={cn(
            "h-10 w-auto justify-start gap-2.5 rounded-xl px-2.5 text-sm",
            collapsed
              ? "lg:size-11 lg:justify-center lg:px-0"
              : "lg:w-full"
          )}
        >
          <GearSix className="size-5 shrink-0" />
          <span className={cn(collapsed && "lg:hidden")}>Settings</span>
        </Button>
      </NavTooltip>

      {open ? (
        <div
          role="menu"
          aria-hidden={false}
          className={cn(
            "absolute top-full right-0 z-40 mt-2 w-[220px] origin-top-right animate-in rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-md duration-150 fade-in-0 zoom-in-95",
            collapsed
              ? "lg:top-1/2 lg:right-auto lg:left-full lg:mt-0 lg:ml-2 lg:origin-left lg:-translate-y-1/2"
              : "lg:top-auto lg:right-auto lg:bottom-full lg:left-0 lg:mt-0 lg:mb-2 lg:origin-bottom-left"
          )}
        >
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Appearance
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleThemeChange("light")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-sm font-medium transition-colors",
                activeTheme === "light"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              <Sun
                className="size-4"
                weight={activeTheme === "light" ? "fill" : "regular"}
              />
              Light
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange("dark")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-sm font-medium transition-colors",
                activeTheme === "dark"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              <Moon
                className="size-4"
                weight={activeTheme === "dark" ? "fill" : "regular"}
              />
              Dark
            </button>
          </div>
          <div className="mt-3 border-t border-border pt-3">
            <Button
              type="button"
              variant="ghost"
              className="h-8 w-full justify-start px-2"
              onClick={() => {
                setOpen(false)
                signOut()
              }}
            >
              <SignOut className="size-4" />
              Log out
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export { SettingsMenu }
