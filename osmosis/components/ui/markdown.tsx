import * as React from "react"
import { memo, useMemo } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"

export type MarkdownProps = {
  children: string
  className?: string
  components?: Partial<Components>
}

const defaultComponents: Partial<Components> = {
  pre: function PreComponent({ children }) {
    return (
      <pre className="overflow-x-auto rounded-xl border bg-card px-4 py-3 text-[13px] leading-6 text-card-foreground">
        {children}
      </pre>
    )
  },
  code: function CodeComponent({ className, children, ...props }) {
    const isInline =
      !props.node?.position?.start.line ||
      props.node?.position?.start.line === props.node?.position?.end.line

    if (isInline) {
      return (
        <code
          className={cn(
            "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]",
            className
          )}
          {...props}
        >
          {children}
        </code>
      )
    }

    return (
      <code className={cn("font-mono text-[13px]", className)} {...props}>
        {children}
      </code>
    )
  },
  ul: function UnorderedList({ children, ...props }) {
    return (
      <ul className="list-disc space-y-1 pl-5" {...props}>
        {children}
      </ul>
    )
  },
  ol: function OrderedList({ children, ...props }) {
    return (
      <ol className="list-decimal space-y-1 pl-5" {...props}>
        {children}
      </ol>
    )
  },
  p: function Paragraph({ children, ...props }) {
    return (
      <p className="leading-7" {...props}>
        {children}
      </p>
    )
  },
}

const MemoizedMarkdown = memo(function MemoizedMarkdown({
  content,
  components,
}: {
  content: string
  components: Partial<Components>
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkBreaks]}
      components={components}
    >
      {content}
    </ReactMarkdown>
  )
})

function Markdown({ children, className, components }: MarkdownProps) {
  const resolvedComponents = useMemo(
    () => ({ ...defaultComponents, ...components }),
    [components]
  )

  return (
    <div className={cn("space-y-4", className)}>
      <MemoizedMarkdown content={children} components={resolvedComponents} />
    </div>
  )
}

export { Markdown }
