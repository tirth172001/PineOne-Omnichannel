import * as React from "react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Markdown } from "@/components/ui/markdown"
import { cn } from "@/lib/utils"

export type MessageProps = React.ComponentProps<"div"> & {
  align?: "start" | "end"
}

function Message({
  className,
  align = "start",
  ...props
}: MessageProps) {
  return (
    <div
      data-slot="message"
      data-align={align}
      className={cn(
        "group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse",
        className
      )}
      {...props}
    />
  )
}

function MessageGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-group"
      className={cn("flex min-w-0 flex-col gap-2", className)}
      {...props}
    />
  )
}

export type MessageAvatarProps = {
  src?: string
  alt: string
  fallback?: string
  delayMs?: number
  className?: string
}

const MessageAvatar = ({
  src,
  alt,
  fallback,
  delayMs,
  className,
}: MessageAvatarProps) => {
  return (
    <div
      data-slot="message-avatar"
      className="flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted group-has-data-[slot=message-footer]/message:-translate-y-8"
    >
      <Avatar className={cn("size-8", className)}>
        {src ? <AvatarImage src={src} alt={alt} /> : null}
        {fallback ? (
          <AvatarFallback delay={delayMs}>{fallback}</AvatarFallback>
        ) : null}
      </Avatar>
    </div>
  )
}

export type MessageContentProps = {
  children: React.ReactNode
  markdown?: boolean
  className?: string
} & React.ComponentProps<typeof Markdown> &
  React.HTMLProps<HTMLDivElement>

const MessageContent = ({
  children,
  markdown = false,
  className,
  ...props
}: MessageContentProps) => {
  const classNames = cn(
    "flex w-full min-w-0 flex-col gap-2.5 text-foreground wrap-break-word group-data-[align=end]/message:*:self-end",
    className
  )

  return markdown ? (
    <Markdown className={classNames} {...props}>
      {children as string}
    </Markdown>
  ) : (
    <div className={classNames} {...props}>
      {children}
    </div>
  )
}

export type MessageTimestampProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLParagraphElement>

function MessageHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-header"
      className={cn(
        "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0",
        className
      )}
      {...props}
    />
  )
}

function MessageFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-footer"
      className={cn(
        "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end",
        className
      )}
      {...props}
    />
  )
}

const MessageTimestamp = ({
  children,
  className,
  ...props
}: MessageTimestampProps) => (
  <MessageFooter className={cn("text-xs leading-4", className)} {...props}>
    {children}
  </MessageFooter>
)

export type MessageActionsProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLProps<HTMLDivElement>

const MessageActions = ({
  children,
  className,
  ...props
}: MessageActionsProps) => (
  <MessageFooter className={className} {...props}>
    {children}
  </MessageFooter>
)

export type MessageActionProps = {
  className?: string
  tooltip: React.ReactNode
  children: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  delayDuration?: number
}

const MessageAction = ({
  tooltip,
  children,
  className,
}: MessageActionProps) => {
  return (
    <span
      className={className}
      title={typeof tooltip === "string" ? tooltip : undefined}
    >
      {children}
    </span>
  )
}

export {
  MessageGroup,
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageFooter,
  MessageTimestamp,
  MessageActions,
  MessageAction,
}
