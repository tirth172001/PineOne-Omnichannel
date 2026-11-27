"use client"

import Link from "next/link"

import { cn } from "@/lib/utils"

type PageBreadcrumbItem = {
  label: string
  href?: string
  onClick?: () => void
}

type PageBreadcrumbsProps = {
  items: PageBreadcrumbItem[]
  className?: string
}

function PageBreadcrumbs({ items, className }: PageBreadcrumbsProps) {
  const visibleItems = items.filter((item) => item.label.trim().length > 0)

  if (visibleItems.length === 0) {
    return null
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex flex-wrap items-center gap-2 text-sm text-muted-foreground",
        className
      )}
    >
      {visibleItems.map((item, index) => {
        const isCurrent = index === visibleItems.length - 1

        return (
          <span
            key={`${item.label}-${index}`}
            className="flex min-w-0 items-center gap-2"
          >
            {index > 0 ? (
              <span aria-hidden="true" className="shrink-0">
                /
              </span>
            ) : null}
            {item.href && !isCurrent ? (
              <Link
                href={item.href}
                className="truncate transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ) : item.onClick && !isCurrent ? (
              <button
                type="button"
                className="truncate transition-colors hover:text-foreground"
                onClick={item.onClick}
              >
                {item.label}
              </button>
            ) : (
              <span
                aria-current={isCurrent ? "page" : undefined}
                className={cn("truncate", isCurrent && "text-foreground")}
              >
                {item.label}
              </span>
            )}
          </span>
        )
      })}
    </nav>
  )
}

export { PageBreadcrumbs }
