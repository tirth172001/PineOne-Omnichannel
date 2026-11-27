"use client"

import * as React from "react"
import Link from "next/link"
import { Play } from "@/lib/reicon"

import { PageBreadcrumbs } from "@/components/home/page-breadcrumbs"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SupportSearchEntry } from "@/components/support/support-search-entry"
import { normalizeSupportSearchText } from "@/lib/support/search"
import type { SupportVideo } from "@/lib/support/types"
import { cn } from "@/lib/utils"

const LIBRARY_CARD_CLASS = "rounded-none bg-card p-0 ring-0 shadow-none"

function SupportVideosPreviewSection({
  videos,
  title = "Popular troubleshooting videos",
  titleClassName,
}: {
  videos: SupportVideo[]
  title?: string
  titleClassName?: string
}) {
  const previewVideos = videos.slice(0, 3)

  if (previewVideos.length === 0) {
    return null
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 px-1 pt-1 sm:flex-row sm:items-start sm:justify-between">
        <p className={cn("text-[16px] font-medium leading-5 text-foreground", titleClassName)}>{title}</p>

        <Link
          href="/support/videos"
          className={cn(buttonVariants({ variant: "link", size: "sm" }), "h-auto self-start px-0 text-sm")}
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {previewVideos.map((video) => (
          <SupportVideoTile
            key={video.id}
            video={video}
            href={`/support/videos#${video.slug}`}
          />
        ))}
      </div>
    </div>
  )
}

function SupportVideosLibrary({ videos }: { videos: SupportVideo[] }) {
  const [activeVideoTopic, setActiveVideoTopic] = React.useState("All")
  const [videoSearchQuery, setVideoSearchQuery] = React.useState("")
  const deferredVideoSearchQuery = React.useDeferredValue(videoSearchQuery)
  const normalizedVideoSearchQuery = normalizeSupportSearchText(deferredVideoSearchQuery)
  const videoTopicLabels = React.useMemo(
    () => Array.from(new Set(videos.flatMap((video) => video.relatedTopicLabels))).filter(Boolean),
    [videos]
  )
  const topicFilteredVideos = React.useMemo(
    () =>
      activeVideoTopic === "All"
        ? videos
        : videos.filter((video) => video.relatedTopicLabels.includes(activeVideoTopic)),
    [activeVideoTopic, videos]
  )
  const visibleVideos = React.useMemo(() => {
    if (!normalizedVideoSearchQuery) {
      return topicFilteredVideos
    }

    return topicFilteredVideos.filter((video) =>
      normalizeSupportSearchText(
        [
          video.title,
          video.relatedTopicLabels.join(" "),
          video.relatedProductLabels.join(" "),
        ].join(" ")
      ).includes(normalizedVideoSearchQuery)
    )
  }, [normalizedVideoSearchQuery, topicFilteredVideos])

  React.useEffect(() => {
    if (activeVideoTopic !== "All" && !videoTopicLabels.includes(activeVideoTopic)) {
      setActiveVideoTopic("All")
    }
  }, [activeVideoTopic, videoTopicLabels])

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col gap-4 overflow-hidden bg-card">
      <PageBreadcrumbs
        items={[
          { label: "Support", href: "/support" },
          { label: "Troubleshooting videos" },
        ]}
        className="shrink-0 px-4 pt-4 sm:px-6"
      />

      <Card className={cn(LIBRARY_CARD_CLASS, "min-h-0 flex-1 gap-0")}>
        <CardHeader className="shrink-0 gap-5 px-4 pb-3 pt-6 sm:px-6">
          <div className="flex flex-col gap-3">
            <CardTitle className="text-[24px] font-medium leading-8 text-[#171d1b]">All videos</CardTitle>
            <SupportSearchEntry
              value={videoSearchQuery}
              onValueChange={setVideoSearchQuery}
              placeholder="Search videos"
              className="max-w-[560px]"
            />
          </div>

          {videoTopicLabels.length > 0 ? (
            <Tabs value={activeVideoTopic} onValueChange={setActiveVideoTopic} className="-mx-4 gap-0 sm:-mx-6">
              <TabsList variant="line" className="w-full max-w-full justify-start gap-6 overflow-x-auto px-4 sm:px-6">
                {["All", ...videoTopicLabels].map((topicLabel) => (
                  <TabsTrigger
                    key={topicLabel}
                    value={topicLabel}
                    variant="line"
                    className="shrink-0 text-sm font-medium"
                  >
                    {topicLabel}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          ) : null}
        </CardHeader>

        <CardContent className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-0 sm:px-6 sm:pb-6">
          {visibleVideos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleVideos.map((video) => (
                <SupportVideoTile key={video.id} video={video} anchorId={video.slug} />
              ))}
            </div>
          ) : (
            <div className="rounded-[16px] border border-[#ecebe5] bg-[#fbfbf9] px-4 py-5 text-sm leading-6 text-muted-foreground">
              {topicFilteredVideos.length > 0
                ? "No videos match this search."
                : "No support videos are available right now."}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SupportVideoTile({
  video,
  href,
  anchorId,
}: {
  video: SupportVideo
  href?: string
  anchorId?: string
}) {
  const content = (
    <>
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
    </>
  )

  if (href) {
    return (
      <Link href={href} className="group block space-y-2">
        {content}
      </Link>
    )
  }

  return (
    <article id={anchorId} className="group block space-y-2">
      {content}
    </article>
  )
}

export { SupportVideosLibrary, SupportVideosPreviewSection }
