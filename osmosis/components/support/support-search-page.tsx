"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, CaretRight, CheckCircle, CircleDashed, MagnifyingGlass, Play } from "@/lib/reicon"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { buildSupportHref } from "@/lib/support/navigation"
import {
  normalizeSupportSearchText,
  searchSupportFaqs,
  type SupportSearchFaqResult,
} from "@/lib/support/search"
import type {
  SupportArticle,
  SupportCatalog,
  SupportFabProduct,
  SupportProduct,
  SupportTicketRecord,
  SupportTopic,
  SupportVideo,
} from "@/lib/support/types"

type SupportSearchScope = "faqs" | "videos" | "issues"

type SupportSearchPageProps = {
  catalog: SupportCatalog
  scope: SupportSearchScope
}

const SEARCH_CARD_CLASS = "flex h-[100dvh] min-h-0 flex-col rounded-none bg-card p-0 ring-0 shadow-none"

function SupportSearchPage({ catalog, scope }: SupportSearchPageProps) {
  const { selectedProfile } = useAuthFlow()
  const [query, setQuery] = React.useState("")
  const [tickets, setTickets] = React.useState<SupportTicketRecord[]>([])
  const [isLoadingIssues, setIsLoadingIssues] = React.useState(true)
  const deferredQuery = React.useDeferredValue(query)
  const normalizedQuery = normalizeSupportSearchText(deferredQuery)
  const hasQuery = normalizedQuery.length > 0

  React.useEffect(() => {
    if (!selectedProfile) {
      setTickets([])
      setIsLoadingIssues(false)
      return
    }

    const controller = new AbortController()
    let isActive = true

    setIsLoadingIssues(true)

    fetch(`/api/support/tickets?merchantId=${encodeURIComponent(selectedProfile.id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load tickets.")
        }

        return (await response.json()) as SupportTicketRecord[]
      })
      .then((ticketRecords) => {
        if (!isActive) {
          return
        }

        setTickets(ticketRecords)
        setIsLoadingIssues(false)
      })
      .catch((error: unknown) => {
        if (!isActive || (error as Error).name === "AbortError") {
          return
        }

        setTickets([])
        setIsLoadingIssues(false)
      })

    return () => {
      isActive = false
      controller.abort()
    }
  }, [selectedProfile])

  const faqResults = React.useMemo(
    () => (hasQuery ? searchSupportFaqs(catalog.products, deferredQuery) : []),
    [catalog.products, deferredQuery, hasQuery]
  )
  const videoResults = React.useMemo(
    () => (hasQuery ? searchSupportVideos(catalog.supportVideos, deferredQuery) : []),
    [catalog.supportVideos, deferredQuery, hasQuery]
  )
  const issueResults = React.useMemo(
    () => (hasQuery ? searchSupportIssues(tickets, deferredQuery) : []),
    [deferredQuery, hasQuery, tickets]
  )

  const backHref = getSearchBackHref(scope)
  const crumbLabel = getSearchCrumbLabel(scope)
  const title = "Search FAQ, Video and Issues"
  const description = "Search support questions, troubleshooting videos, and issue history."
  const placeholder = "Search FAQs, videos, or issues"
  const resultCount = faqResults.length + videoResults.length + issueResults.length
  const showIssueLoadingState = hasQuery && isLoadingIssues

  return (
    <Card className={SEARCH_CARD_CLASS}>
      <CardHeader className="gap-5 px-4 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            aria-label={`Back to ${crumbLabel}`}
            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
          >
            <ArrowLeft />
          </Link>

          <PageBreadcrumbs
            items={[
              { label: "Support", href: "/support" },
              { label: crumbLabel, href: backHref },
              { label: "Search" },
            ]}
          />
        </div>

        <div className="space-y-1">
          <CardTitle className="text-[24px] font-medium leading-8 text-[#171d1b]">{title}</CardTitle>
          <CardDescription className="text-sm leading-6 text-muted-foreground">{description}</CardDescription>
        </div>

        <div className="relative w-full max-w-[560px]">
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            className="h-11 rounded-[12px] border-[#e8e8e3] bg-white pl-9 text-sm shadow-none"
          />
        </div>
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-y-auto px-0 pb-3 pt-0">
        {!hasQuery ? (
          <div className="mx-4 rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground sm:mx-6">
            Start typing to search FAQs, videos, and issues.
          </div>
        ) : resultCount === 0 && !showIssueLoadingState ? (
          <div className="mx-4 rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground sm:mx-6">
            No results found.
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {faqResults.length > 0 ? <FaqSearchResults results={faqResults} /> : null}
            {videoResults.length > 0 ? <VideoSearchResults videos={videoResults} /> : null}
            {issueResults.length > 0 ? <IssueSearchResults tickets={issueResults} /> : null}
            {showIssueLoadingState ? (
              <SearchResultsSection title="Issues">
                <div className="mx-4 rounded-[16px] bg-muted/20 px-4 py-5 text-sm text-muted-foreground sm:mx-6">
                  Loading issue history...
                </div>
              </SearchResultsSection>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function FaqSearchResults({ results }: { results: SupportSearchFaqResult[] }) {
  return (
    <SearchResultsSection title="FAQs">
      <div>
        {results.map((result) => (
          <Link
            key={`${result.product.id}-${result.topic.id}-${result.article.id}`}
            href={buildFaqResultHref(result.product, result.topic, result.article)}
            className="relative flex min-h-16 w-full items-center justify-between gap-4 bg-white px-4 py-3 text-left transition-colors after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-sidebar-accent after:content-[''] last:after:hidden hover:bg-[#f8fbf4] sm:px-6 sm:after:inset-x-6"
          >
            <span className="flex min-w-0 flex-col gap-1">
              <span className="block text-sm leading-5 text-[#171d1b]">{result.article.question}</span>
              <span className="block text-xs leading-4 text-muted-foreground">
                {result.product.label} / {result.topic.label}
              </span>
            </span>
            <CaretRight className="size-4 shrink-0 text-[#414942]" />
          </Link>
        ))}
      </div>
    </SearchResultsSection>
  )
}

function VideoSearchResults({ videos }: { videos: SupportVideo[] }) {
  return (
    <SearchResultsSection title="Videos">
      <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-3">
        {videos.map((video) => (
          <Link key={video.id} href={`/support/videos#${video.slug}`} className="group flex flex-col gap-2">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[12px] bg-[#EBFCB2]">
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url("${video.previewThumbnailSrc}")` }}
              />
              <div className="absolute inset-0 bg-black/12" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-[2px]">
                  <Play className="size-5" weight="fill" />
                </span>
              </div>
            </div>

            <p className="line-clamp-2 text-sm font-medium text-foreground transition-colors group-hover:text-foreground/80">
              {video.title}
            </p>
          </Link>
        ))}
      </div>
    </SearchResultsSection>
  )
}

function IssueSearchResults({ tickets }: { tickets: SupportTicketRecord[] }) {
  return (
    <SearchResultsSection title="Issues">
      <div>
        {tickets.map((ticket) => (
          <Link
            key={ticket.id}
            href={`/support/issues?ticket_ref=${encodeURIComponent(ticket.reference)}`}
            className="relative flex min-h-16 w-full items-center justify-between gap-4 bg-white px-4 py-3 text-left transition-colors after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-sidebar-accent after:content-[''] last:after:hidden hover:bg-[#f8fbf4] sm:px-6 sm:after:inset-x-6"
          >
            <span className="flex min-w-0 flex-col gap-2">
              <span className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className={
                    ticket.status === "closed"
                      ? "border-transparent bg-[#F2FCCC] pl-1 pr-2 text-[#005A59]"
                      : "border-transparent bg-amber-600/10 pl-1 pr-2 text-amber-800"
                  }
                >
                  {ticket.status === "closed" ? (
                    <CheckCircle data-icon="inline-start" className="size-3" weight="fill" />
                  ) : (
                    <CircleDashed data-icon="inline-start" className="size-3" weight="bold" />
                  )}
                  {ticket.status === "closed" ? "Resolved" : "Open"}
                </Badge>
                <span className="text-xs leading-4 text-muted-foreground">{ticket.reference}</span>
              </span>
              <span className="block truncate text-sm font-medium leading-5 text-[#171d1b]">{ticket.issueTitle}</span>
              <span className="block text-xs leading-4 text-muted-foreground">
                {ticket.productLabel} / {ticket.topicLabel} / {formatSearchTicketTimestamp(ticket.createdAt)}
              </span>
            </span>
            <CaretRight className="size-4 shrink-0 text-[#414942]" />
          </Link>
        ))}
      </div>
    </SearchResultsSection>
  )
}

function SearchResultsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-4 text-sm font-semibold leading-5 text-[#171d1b] sm:px-6">{title}</h2>
      {children}
    </section>
  )
}

function searchSupportVideos(videos: SupportVideo[], rawQuery: string) {
  const query = normalizeSupportSearchText(rawQuery)

  if (!query) {
    return []
  }

  return videos.filter((video) =>
    normalizeSupportSearchText(
      `${video.title} ${video.relatedTopicLabels.join(" ")} ${video.relatedProductLabels.join(" ")}`
    ).includes(query)
  )
}

function searchSupportIssues(tickets: SupportTicketRecord[], rawQuery: string) {
  const query = normalizeSupportSearchText(rawQuery)

  if (!query) {
    return []
  }

  return [...tickets]
    .sort(
      (leftTicket, rightTicket) =>
        new Date(rightTicket.updatedAt).getTime() - new Date(leftTicket.updatedAt).getTime()
    )
    .filter((ticket) =>
      normalizeSupportSearchText(
        [
          ticket.reference,
          ticket.issueTitle,
          ticket.productLabel,
          ticket.topicLabel,
          ticket.deviceId ?? "",
          ticket.diagnosticRunId ?? "",
          ticket.status === "closed" ? "resolved closed" : "open",
        ].join(" ")
      ).includes(query)
    )
}

function getSearchBackHref(scope: SupportSearchScope) {
  if (scope === "videos") {
    return "/support/videos"
  }

  if (scope === "issues") {
    return "/support/issues"
  }

  return "/support"
}

function getSearchCrumbLabel(scope: SupportSearchScope) {
  if (scope === "videos") {
    return "All videos"
  }

  if (scope === "issues") {
    return "Support tickets"
  }

  return "All FAQs"
}

function formatSearchTicketTimestamp(value: string) {
  const date = new Date(value)

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function buildFaqResultHref(product: SupportProduct, topic: SupportTopic, article: SupportArticle) {
  const routeProduct = getRouteProductForProduct(product)

  return buildSupportHref({
    product: routeProduct ?? undefined,
    topic: topic.slug,
    faq: article.slug,
    device_model: product.isOfflineDevice ? product.id : undefined,
  })
}

function getRouteProductForProduct(product: SupportProduct): SupportFabProduct | null {
  if (product.isOfflineDevice) {
    return "offline_device"
  }

  if (product.id === "pine-checkout") {
    return "pine_checkout"
  }

  if (product.id === "upi") {
    return "upi"
  }

  if (product.id === "dcc-dynamic-currency-conversion") {
    return "dcc"
  }

  if (product.id === "vas-value-added-services") {
    return "vas"
  }

  if (product.id === "growthhub") {
    return "growthhub"
  }

  if (product.id === "training-requests") {
    return "training"
  }

  return null
}

export { SupportSearchPage }
export type { SupportSearchScope }
