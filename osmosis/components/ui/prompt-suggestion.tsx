"use client"

import * as React from "react"
import { type VariantProps } from "class-variance-authority"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type PromptSuggestionProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode
  variant?: VariantProps<typeof buttonVariants>["variant"]
  size?: VariantProps<typeof buttonVariants>["size"]
  highlight?: string
}

function PromptSuggestion({
  children,
  variant,
  size,
  className,
  highlight,
  ...props
}: PromptSuggestionProps) {
  const content = typeof children === "string" ? children : ""
  const isHighlightMode = Boolean(highlight?.trim())

  if (!isHighlightMode) {
    return (
      <Button
        variant={variant ?? "outline"}
        size={size ?? "lg"}
        className={cn(
          "rounded-full border-border/70 bg-background/80 text-foreground shadow-xs hover:bg-card",
          className
        )}
        {...props}
      >
        {children}
      </Button>
    )
  }

  const term = highlight?.trim().toLowerCase() ?? ""
  const lower = content.toLowerCase()
  const matchIndex = lower.indexOf(term)

  return (
    <Button
      variant={variant ?? "ghost"}
      size={size ?? "sm"}
      className={cn(
        "h-auto w-full justify-start rounded-2xl px-3 py-2 text-left",
        className
      )}
      {...props}
    >
      {matchIndex === -1 ? (
        <span className="whitespace-pre-wrap text-muted-foreground">
          {content}
        </span>
      ) : (
        <>
          {matchIndex > 0 ? (
            <span className="whitespace-pre-wrap text-muted-foreground">
              {content.slice(0, matchIndex)}
            </span>
          ) : null}
          <span className="font-medium whitespace-pre-wrap text-foreground">
            {content.slice(matchIndex, matchIndex + term.length)}
          </span>
          <span className="whitespace-pre-wrap text-muted-foreground">
            {content.slice(matchIndex + term.length)}
          </span>
        </>
      )}
    </Button>
  )
}

export { PromptSuggestion }
