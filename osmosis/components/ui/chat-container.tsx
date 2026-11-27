"use client"

import * as React from "react"

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { cn } from "@/lib/utils"

export type ChatContainerRootProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLAttributes<HTMLDivElement>

export type ChatContainerContentProps = {
  children: React.ReactNode
  className?: string
} & React.HTMLAttributes<HTMLDivElement>

export type ChatContainerScrollAnchorProps = {
  className?: string
  ref?: React.RefObject<HTMLDivElement>
} & React.HTMLAttributes<HTMLDivElement>

function ChatContainerRoot({
  children,
  className,
  ...props
}: ChatContainerRootProps) {
  return (
    <MessageScrollerProvider
      autoScroll
      defaultScrollPosition="end"
      scrollPreviousItemPeek={48}
    >
      <MessageScroller className={cn("flex min-h-0", className)} {...props}>
        <MessageScrollerViewport>{children}</MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}

function ChatContainerContent({
  children,
  className,
  ...props
}: ChatContainerContentProps) {
  const rows = React.Children.toArray(children)

  return (
    <MessageScrollerContent className={cn("w-full", className)} {...props}>
      {rows.map((child, index) => {
        const rawKey = React.isValidElement(child) && child.key !== null
          ? String(child.key)
          : `chat-row-${index}`
        const messageId = rawKey.replace(/^\.\$/, "")

        return (
          <MessageScrollerItem
            key={messageId}
            messageId={messageId}
            scrollAnchor={messageId.includes("user-")}
          >
            {child}
          </MessageScrollerItem>
        )
      })}
    </MessageScrollerContent>
  )
}

function ChatContainerScrollAnchor({
  className,
  ...props
}: ChatContainerScrollAnchorProps) {
  return (
    <MessageScrollerItem
      messageId="chat-scroll-anchor"
      className={cn("h-px w-full shrink-0 scroll-mt-4", className)}
      aria-hidden="true"
      {...props}
    />
  )
}

export { ChatContainerRoot, ChatContainerContent, ChatContainerScrollAnchor }
