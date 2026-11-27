"use client"

import * as React from "react"

import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type PromptInputContextType = {
  isLoading: boolean
  value: string
  setValue: (value: string) => void
  maxHeight: number | string
  onSubmit?: () => void
  disabled?: boolean
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
}

const PromptInputContext = React.createContext<PromptInputContextType>({
  isLoading: false,
  value: "",
  setValue: () => {},
  maxHeight: 240,
  onSubmit: undefined,
  disabled: false,
  textareaRef: React.createRef<HTMLTextAreaElement>(),
})

const COLLAPSED_PROMPT_ACTIONS_WIDTH = 96

function usePromptInput() {
  return React.useContext(PromptInputContext)
}

export type PromptInputProps = {
  isLoading?: boolean
  value?: string
  onValueChange?: (value: string) => void
  maxHeight?: number | string
  onSubmit?: () => void
  children: React.ReactNode
  className?: string
  disabled?: boolean
} & React.ComponentProps<"div">

function PromptInput({
  className,
  isLoading = false,
  maxHeight = 240,
  value,
  onValueChange,
  onSubmit,
  children,
  disabled = false,
  onClick,
  ...props
}: PromptInputProps) {
  const [internalValue, setInternalValue] = React.useState(value || "")
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  const handleChange = (newValue: string) => {
    setInternalValue(newValue)
    onValueChange?.(newValue)
  }

  const handleClick: React.MouseEventHandler<HTMLDivElement> = (event) => {
    if (!disabled) {
      textareaRef.current?.focus()
    }

    onClick?.(event)
  }

  return (
    <PromptInputContext.Provider
      value={{
        isLoading,
        value: value ?? internalValue,
        setValue: onValueChange ?? handleChange,
        maxHeight,
        onSubmit,
        disabled,
        textareaRef,
      }}
    >
      <div
        data-prompt-measure-root
        onClick={handleClick}
        className={cn(
          "cursor-text rounded-3xl border border-input bg-background p-2 shadow-xs",
          disabled && "cursor-not-allowed",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </PromptInputContext.Provider>
  )
}

export type PromptInputTextareaProps = {
  disableAutosize?: boolean
} & React.ComponentProps<typeof Textarea>

const PromptInputTextarea = React.forwardRef<
  HTMLTextAreaElement,
  PromptInputTextareaProps
>(function PromptInputTextarea(
  { className, onKeyDown, disableAutosize = false, ...props },
  forwardedRef
) {
  const { value, setValue, maxHeight, onSubmit, disabled, textareaRef } =
    usePromptInput()

  const adjustHeight = (element: HTMLTextAreaElement | null) => {
    if (!element || disableAutosize) {
      return
    }

    element.style.height = "auto"

    if (typeof maxHeight === "number") {
      element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`
    } else {
      element.style.height = `min(${element.scrollHeight}px, ${maxHeight})`
    }
  }

  const handleRef = (element: HTMLTextAreaElement | null) => {
    textareaRef.current = element
    if (typeof forwardedRef === "function") {
      forwardedRef(element)
    } else if (forwardedRef) {
      forwardedRef.current = element
    }
    adjustHeight(element)
  }

  React.useLayoutEffect(() => {
    if (!textareaRef.current || disableAutosize) {
      return
    }

    const element = textareaRef.current
    element.style.height = "auto"

    if (typeof maxHeight === "number") {
      element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`
    } else {
      element.style.height = `min(${element.scrollHeight}px, ${maxHeight})`
    }
  }, [value, maxHeight, disableAutosize, textareaRef])

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    adjustHeight(event.target)
    setValue(event.target.value)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      onSubmit?.()
    }
    onKeyDown?.(event)
  }

  return (
    <Textarea
      ref={handleRef}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={cn(
        "min-h-[44px] w-full resize-none border-none bg-transparent text-primary shadow-none outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:bg-transparent disabled:opacity-100 dark:disabled:bg-transparent",
        className
      )}
      rows={1}
      disabled={disabled}
      {...props}
    />
  )
})

function usePromptNeedsMultiline(
  value: string,
  textareaRef: React.RefObject<HTMLTextAreaElement | null>,
  collapsedActionsWidth = COLLAPSED_PROMPT_ACTIONS_WIDTH
) {
  const [needsMultiline, setNeedsMultiline] = React.useState(false)

  React.useLayoutEffect(() => {
    const element = textareaRef.current

    if (!element || typeof window === "undefined") {
      setNeedsMultiline(false)
      return
    }

    const updateNeedsMultiline = () => {
      const text = value.replace(/\r\n/g, "\n")

      if (text.trim().length === 0) {
        setNeedsMultiline(false)
        return
      }

      if (text.includes("\n")) {
        setNeedsMultiline(true)
        return
      }

      const styles = window.getComputedStyle(element)
      const root = element.closest<HTMLElement>("[data-prompt-measure-root]")
      const rootWidth = root?.clientWidth ?? element.clientWidth
      const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0
      const paddingRight = Number.parseFloat(styles.paddingRight) || 0
      const availableWidth = Math.max(
        48,
        rootWidth - collapsedActionsWidth - paddingLeft - paddingRight
      )
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("2d")

      if (!context) {
        setNeedsMultiline(false)
        return
      }

      context.font = [
        styles.fontStyle,
        styles.fontVariant,
        styles.fontWeight,
        styles.fontSize,
        styles.fontFamily,
      ].join(" ")

      setNeedsMultiline(context.measureText(text).width > availableWidth)
    }

    updateNeedsMultiline()

    const root = element.closest<HTMLElement>("[data-prompt-measure-root]")
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateNeedsMultiline)
        : null

    if (resizeObserver) {
      resizeObserver.observe(element)
      if (root) {
        resizeObserver.observe(root)
      }
    } else {
      window.addEventListener("resize", updateNeedsMultiline)
    }

    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener("resize", updateNeedsMultiline)
    }
  }, [collapsedActionsWidth, textareaRef, value])

  return needsMultiline
}

export type PromptInputActionsProps = React.HTMLAttributes<HTMLDivElement>

function PromptInputActions({
  children,
  className,
  ...props
}: PromptInputActionsProps) {
  return (
    <div className={cn("flex items-center gap-2", className)} {...props}>
      {children}
    </div>
  )
}

export type PromptInputActionProps = {
  className?: string
  tooltip: React.ReactNode
  children: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  delayDuration?: number
}

function PromptInputAction({
  tooltip,
  children,
  className,
}: PromptInputActionProps) {
  const { disabled } = usePromptInput()

  return (
    <span
      className={className}
      title={typeof tooltip === "string" ? tooltip : undefined}
      aria-disabled={disabled || undefined}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </span>
  )
}

export {
  PromptInput,
  PromptInputTextarea,
  PromptInputActions,
  PromptInputAction,
  usePromptNeedsMultiline,
}
