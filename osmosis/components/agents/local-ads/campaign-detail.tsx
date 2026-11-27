"use client"

/* Ported as-is from the Market Agent prototype; these rules flag prototype
   patterns (copy apostrophes, mock data effects) rather than bugs. */
/* eslint-disable react/no-unescaped-entities, react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @next/next/no-img-element */
import { LOCAL_ADS_BASE, Link, useRouteParams, useRouteSearch } from "@/components/agents/local-ads/router";
import { AppShell } from "@/components/agents/local-ads/app-shell";
import { AdsBrandLogo } from "@/components/agents/local-ads/brand-logo";
import {
  ArrowLeft, TrendingUp, TrendingDown, AlertTriangle, HelpCircle, Pencil, XCircle,
  Info, Pause, Play, FileText, Image as ImageIcon, Video, Type as TypeIcon, Check,
  LayoutGrid,
} from "@/components/agents/local-ads/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/agents/local-ads/ui";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/agents/local-ads/ui";
import type { CampaignType, CampaignPrimaryStatus } from "@/lib/agents/local-ads/campaign-types";
import { CAMPAIGN_TYPES, PRIMARY_STATUS_META, STATUS_TONE_CLASS } from "@/lib/agents/local-ads/campaign-types";
import { useState } from "react";
import { getDemoScenario, publishedSchedule } from "@/lib/agents/local-ads/demo-scenarios";
const creativeFestive = "/agents/local-ads/creative-festive.jpg";
const creativeMinimal = "/agents/local-ads/creative-minimal.jpg";
const creativeDiscount = "/agents/local-ads/creative-discount.jpg";
const creativeLifestyle = "/agents/local-ads/creative-lifestyle.jpg";
const creativeBanner = "/agents/local-ads/creative-banner.jpg";
const creativeHero = "/agents/local-ads/creative-hero.jpg";

function HelpTooltip({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground"
            aria-label={label || "More info"}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          sideOffset={6}
          className="max-w-[260px] rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-foreground shadow-md"
        >
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

type Status = CampaignPrimaryStatus;

type CampaignRecord = {
  name: string;
  type: CampaignType;
  status: Status;
  budget: string;
  goal: string;
  /** Campaign schedule (ISO yyyy-mm-dd). */
  start: string;
  end: string;
  brief: string;
  keywords: Array<{ text: string; match: "Exact" | "Phrase" | "Broad" }>;
  creatives: Array<{
    label: string;
    kind: "image" | "video" | "copy";
    meta: string;
    /** Text-asset content (copy creatives). */
    headlines?: string[];
    descriptions?: string[];
    /** Visual overlay shown on image/video preview tiles. */
    overlay?: { badge?: string; headline?: string; sub?: string };
    /** The exact image or video thumbnail chosen during campaign creation. */
    image?: string;
    /** Video file for video creatives. */
    video?: string;
  }>;
  /** Present when Google rejected the publish request — each item is an input we still need. */
  publishBlockers?: Array<{ field: string; detail: string; code: string }>;
};


const CAMPAIGNS: Record<string, CampaignRecord> = {
  c1: {
    name: "Weekend Custom Cakes — HSR Layout",
    start: "2026-08-01",
    end: "2026-08-29",
    type: "SEARCH",
    status: "ELIGIBLE",
    budget: "₹1,500/day",
    goal: "Increase store walk-ins",
    brief:
      "Promote weekend custom cakes with 20% off for customers within 3km of the HSR Layout store. Highlight same-day delivery, eggless options and 4.8★ Google rating.",
    keywords: [
      { text: "birthday cake hsr layout", match: "Exact" },
      { text: "custom cakes bangalore", match: "Exact" },
      { text: "same day cake delivery", match: "Exact" },
      { text: `"cake shop near me"`, match: "Phrase" },
      { text: `"order cake online"`, match: "Phrase" },
      { text: "bakery hsr layout", match: "Broad" },
      { text: "cake bangalore", match: "Broad" },
    ],
    creatives: [
      {
        label: "Custom Birthday Cakes",
        kind: "copy",
        meta: "5 headlines · 2 descriptions",
        headlines: [
          "Custom Birthday Cakes",
          "20% Off This Weekend",
          "Fresh, Handmade Daily",
          "Order in 30 Minutes",
          "Bake the Perfect Birthday",
        ],
        descriptions: [
          "Handcrafted custom cakes delivered fresh in HSR Layout. 20% off — this weekend only.",
          "Free delivery within 2km. 500+ five-star reviews on Google.",
        ],
      },
      {
        label: "Weekend Cake Sale",
        kind: "copy",
        meta: "5 headlines · 2 descriptions",
        headlines: [
          "Weekend Cake Sale",
          "Flat 20% Off · Free Delivery",
          "Custom Designs · 24hr Notice",
          "Rated 4.8 on Google",
          "Call Now to Order",
        ],
        descriptions: [
          "Save ₹200+ on custom orders this weekend. Handmade in HSR Layout.",
          "Order via WhatsApp or call — delivery within 2km is free.",
        ],
      },
      {
        label: "Same-Day Delivery",
        kind: "copy",
        meta: "5 headlines · 2 descriptions",
        headlines: [
          "Same-Day Cake Delivery",
          "Order by 4 PM, There Today",
          "Fresh From Our Oven",
          "Eggless Options Too",
          "Delivered in 2 Hours",
        ],
        descriptions: [
          "Order by 4 PM and we hand-deliver the same day across HSR Layout and BTM.",
          "Fresh cream, eggless choices and free delivery within 2km.",
        ],
      },
    ],
  },
  c2: {
    name: "Diwali Special — 20% off",
    start: "2026-10-05",
    end: "2026-11-05",
    type: "PERFORMANCE_MAX",
    status: "LEARNING",
    budget: "₹1,200/day",
    goal: "Get more online sales",
    brief:
      "Festive gifting hampers and sweet boxes for Diwali across Search, Display, YouTube and Maps. Push pay-by-link checkout and bulk corporate orders.",
    keywords: [
      { text: "diwali sweets online", match: "Exact" },
      { text: `"diwali gift hamper"`, match: "Phrase" },
      { text: "festive gifting bangalore", match: "Broad" },
    ],
    creatives: [
      {
        label: "Festive hero",
        kind: "image",
        meta: "1.91:1 · marketing image",
        image: creativeHero,
        overlay: { badge: "Festive offer", headline: "Diwali Hampers", sub: "20% off · Pay by link" },
      },
      {
        label: "Hamper square",
        kind: "image",
        meta: "1:1 · square",
        image: creativeFestive,
        overlay: { badge: "Gifting", headline: "Gift a Sweet Box", sub: "Bulk & corporate orders" },
      },
      {
        label: "Diwali 15s",
        kind: "video",
        meta: "15s · in-feed",
        image: creativeLifestyle,
        overlay: { badge: "15s", headline: "Diwali Sweets", sub: "YouTube & Discover feeds" },
      },
      {
        label: "Asset group copy",
        kind: "copy",
        meta: "5 headlines · 3 descriptions",
        headlines: [
          "Diwali Sweets Online",
          "Festive Hampers From ₹499",
          "20% Off This Diwali",
          "Bulk & Corporate Orders",
          "Same-Day Delivery",
        ],
        descriptions: [
          "Festive gifting hampers and sweet boxes, delivered across Bengaluru.",
          "Pay instantly with a secure link — no app download needed.",
          "Order corporate gifting for teams of 10 to 500.",
        ],
      },
    ],
  },
  c3: {
    name: "Birthday Cake Delivery",
    start: "2026-07-12",
    end: "2026-08-12",
    type: "PERFORMANCE_MAX",
    status: "PAUSED",
    budget: "₹800/day",
    goal: "Get more calls",
    brief:
      "Drive calls and direction requests for birthday cake orders from HSR Layout and Ejipura. Emphasise 30-minute pickup and free 2km delivery.",
    keywords: [
      { text: "cake delivery hsr layout", match: "Exact" },
      { text: `"birthday cake delivery"`, match: "Phrase" },
      { text: "cupcake delivery", match: "Broad" },
    ],
    creatives: [
      {
        label: "Storefront photo",
        kind: "image",
        meta: "1:1 · business photo",
        image: creativeMinimal,
        overlay: { badge: "Business photo", headline: "Birthday Cake Delivery", sub: "30-minute pickup · Free 2km delivery" },
      },
      {
        label: "Call-focused copy",
        kind: "copy",
        meta: "3 headlines · 2 descriptions",
        headlines: ["Birthday Cake Delivery", "30-Minute Pickup", "Call to Order Now"],
        descriptions: [
          "Cake delivery from HSR Layout and Ejipura. 30-minute pickup available.",
          "Free delivery within 2km. Call now to place your order.",
        ],
      },
    ],
  },
  c4: {
    name: "Corporate Orders",
    start: "2026-06-01",
    end: "2026-09-01",
    type: "SEARCH",
    status: "LIMITED",
    budget: "₹500/day",
    goal: "Get more website visitors",
    brief:
      "Target office admins and event planners searching for bulk dessert catering. Highlight GST invoicing and 24-hour lead time.",
    keywords: [
      { text: "bulk cake order bangalore", match: "Exact" },
      { text: `"corporate dessert catering"`, match: "Phrase" },
      { text: "office party cakes", match: "Broad" },
    ],
    creatives: [
      {
        label: "Corporate RSA",
        kind: "copy",
        meta: "5 headlines · 2 descriptions",
        headlines: ["Corporate Orders", "Bulk Dessert Catering", "GST Invoicing", "24-Hour Lead Time", "Office Party Cakes"],
        descriptions: [
          "Bulk dessert catering for offices and events. GST invoicing available.",
          "Order today for next-day delivery across Bengaluru.",
        ],
      },
      {
        label: "Bulk offer RSA",
        kind: "copy",
        meta: "4 headlines · 2 descriptions",
        headlines: ["Bulk Cake Orders", "From ₹40 a Slice", "Event Packages", "Dedicated Manager"],
        descriptions: [
          "Custom quotes for 50 to 1,000 servings with a dedicated account manager.",
          "GST invoicing and single-invoice billing for corporate teams.",
        ],
      },
    ],
  },
  c5: {
    name: "New Store Launch — HSR",
    start: "2026-09-10",
    end: "2026-10-10",
    type: "DEMAND_GEN",
    status: "PENDING",
    budget: "₹1,000/day",
    goal: "Improve brand awareness",
    brief:
      "Announce the new HSR Layout store with a short brand film on YouTube and Shorts, targeting a 5km radius.",
    keywords: [
      { text: "new bakery hsr", match: "Exact" },
      { text: `"bakery near me"`, match: "Phrase" },
      { text: "desserts bangalore", match: "Broad" },
    ],
    creatives: [
      {
        label: "Launch film",
        kind: "video",
        meta: "20s · skippable in-stream",
        image: creativeHero,
        overlay: { badge: "20s", headline: "Now Open in HSR", sub: "Skippable in-stream" },
      },
      {
        label: "Shorts cut",
        kind: "video",
        meta: "9:16 · 6s bumper",
        image: creativeLifestyle,
        overlay: { badge: "6s", headline: "HSR Is Open", sub: "Shorts bumper" },
      },
      {
        label: "Companion copy",
        kind: "copy",
        meta: "1 headline · 1 description",
        headlines: ["New Store in HSR Layout"],
        descriptions: ["Our newest bakery is now open in HSR Layout. Visit us this week."],
      },
    ],
  },
  c6: {
    name: "Ganesh Chaturthi Sweets",
    start: "2026-08-20",
    end: "2026-09-20",
    type: "PERFORMANCE_MAX",
    status: "MISCONFIGURED",
    budget: "₹900/day",
    goal: "Get more online sales",
    brief:
      "Festive modak and sweet box hampers with pay-by-link checkout, targeting HSR Layout, BTM and Koramangala.",
    keywords: [
      { text: "modak online bangalore", match: "Exact" },
      { text: `"ganesh chaturthi sweets"`, match: "Phrase" },
      { text: "festive sweets delivery", match: "Broad" },
    ],
    creatives: [
      {
        label: "Festive hero",
        kind: "image",
        meta: "1.91:1 · marketing image",
        image: creativeBanner,
        overlay: { badge: "Festive offer", headline: "Ganesh Chaturthi Sweets", sub: "Modak & hampers · Pay by link" },
      },
      {
        label: "Modak square",
        kind: "image",
        meta: "1:1 · square",
        image: creativeDiscount,
        overlay: { badge: "Bestseller", headline: "Fresh Modak Boxes", sub: "Order by 6 PM today" },
      },
      {
        label: "Asset group copy",
        kind: "copy",
        meta: "5 headlines · 3 descriptions",
        headlines: [
          "Ganesh Chaturthi Sweets",
          "Fresh Modak Online",
          "Sweet Box Hampers",
          "20% Off Festive Packs",
          "Same-Day Delivery",
        ],
        descriptions: [
          "Modak, laddoo and festive sweet boxes delivered across Bengaluru.",
          "Pay securely with a link — checkout takes under a minute.",
          "Bulk orders for pandals and offices welcome.",
        ],
      },
    ],
    publishBlockers: [
      {
        field: "Landing page URL",
        detail: "The payment link returned a 404 when Google crawled it. Add a working link.",
        code: "DESTINATION_NOT_WORKING",
      },
      {
        field: "Logo asset",
        detail: "Performance Max needs a square logo of at least 128×128 px.",
        code: "ASSET_GROUP_MISSING_LOGO",
      },
      {
        field: "Business phone number",
        detail: "The call asset has no verified phone number attached.",
        code: "MISSING_CALL_ASSET",
      },
      {
        field: "Wallet balance",
        detail: "Your Google Ads account balance is too low to start this campaign.",
        code: "CUSTOMER_NOT_ENABLED_FOR_BILLING",
      },
    ],
  },
};


type Metric = { l: string; v: string; d?: string; up?: boolean; t: string };

const METRICS_BY_TYPE: Record<CampaignType, Metric[]> = {
  // No conversion tracking is configured in v1, so reporting is limited to
  // Views/Impressions, Clicks and CTR.
  SEARCH: [
    { l: "Impressions", v: "184k", d: "+22%", up: true, t: "How many times your ad appeared on Google Search." },
    { l: "Clicks", v: "8,412", d: "+18%", up: true, t: "How many times someone tapped your ad." },
    { l: "CTR", v: "4.8%", d: "+0.6pp", up: true, t: "Click-through rate — clicks ÷ impressions." },
  ],
  PERFORMANCE_MAX: [
    { l: "Impressions", v: "412k", d: "+31%", up: true, t: "Times your assets showed across Search, Display, YouTube, Gmail and Maps." },
    { l: "Clicks", v: "14,208", d: "+26%", up: true, t: "Clicks across all Google surfaces." },
    { l: "CTR", v: "3.4%", d: "+0.3pp", up: true, t: "Click-through rate across all surfaces." },
  ],
  DEMAND_GEN: [
    { l: "Views", v: "96k", d: "+24%", up: true, t: "Views counted after 30 seconds, or full play for shorter ads." },
    { l: "Impressions", v: "268k", d: "+28%", up: true, t: "Times your ad was served on YouTube, Discover and Gmail." },
    { l: "Clicks", v: "9,214", d: "+19%", up: true, t: "How many times someone tapped your ad." },
    { l: "CTR", v: "3.4%", d: "+0.4pp", up: true, t: "Click-through rate — clicks ÷ impressions." },
  ],
};

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const CREATIVE_ICON = { image: ImageIcon, video: Video, copy: TypeIcon } as const;

function AssetsModal({
  open,
  onOpenChange,
  creatives,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatives: CampaignRecord["creatives"];
}) {
  const copy = creatives.filter((c) => c.kind === "copy");
  const images = creatives.filter((c) => c.kind === "image");
  const videos = creatives.filter((c) => c.kind === "video");

  const sections: Array<{
    title: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    body: React.ReactNode;
  }> = [
    ...(copy.length
      ? [
          {
            title: "Text creatives",
            count: copy.length,
            icon: TypeIcon,
            body: (
              <div className="space-y-3">
                {copy.map((c) => (
                  <div key={c.label} className="rounded-xl border border-border bg-background p-4">
                    <div className="text-xs font-semibold text-muted-foreground">{c.label}</div>
                    <div className="mt-2 text-sm font-semibold text-foreground">
                      {c.headlines?.[0] ?? c.label}
                    </div>
                    {c.descriptions?.[0] && (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {c.descriptions[0]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ),
          },
        ]
      : []),
    ...(images.length
      ? [
          {
            title: "Image creatives",
            count: images.length,
            icon: ImageIcon,
            body: (
              <div className="grid gap-3 sm:grid-cols-2">
                {images.map((c) => (
                  <div key={c.label} className="overflow-hidden rounded-xl border border-border bg-surface">
                    <div className="relative aspect-[1.91/1] overflow-hidden bg-muted">
                      {c.image ? (
                        <img src={c.image} alt={c.overlay?.headline ?? c.label} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center"><ImageIcon className="h-5 w-5 text-muted-foreground" /></div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand/90 to-transparent p-3 pt-8">
                        <div className="text-xs font-semibold text-primary-foreground">{c.overlay?.headline ?? c.label}</div>
                        {c.overlay?.sub && <div className="text-xs text-primary-foreground/80">{c.overlay.sub}</div>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="truncate text-xs font-medium text-foreground">{c.label}</div>
                      {c.overlay?.badge && (
                        <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                          {c.overlay.badge}
                        </span>
                      )}
                    </div>
                    <div className="px-3 pb-2 text-xs text-muted-foreground">{c.meta}</div>
                  </div>
                ))}
              </div>
            ),
          },
        ]
      : []),
    ...(videos.length
      ? [
          {
            title: "Video creatives",
            count: videos.length,
            icon: Video,
            body: (
              <div className="grid gap-3 sm:grid-cols-2">
                {videos.map((c) => (
                  <div key={c.label} className="overflow-hidden rounded-xl border border-border bg-surface">
                    <div className="relative flex aspect-video flex-col items-center justify-center gap-2 overflow-hidden bg-muted p-4 text-center">
                      {c.video ? (
                        <video src={c.video} poster={c.image} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
                      ) : c.image ? (
                        <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      ) : null}
                      <div className="absolute inset-0 bg-black/40" />
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80">
                        <Play className="relative ml-0.5 h-4 w-4 text-foreground" />
                      </div>
                      <div className="relative text-xs font-semibold text-primary-foreground">{c.overlay?.headline ?? c.label}</div>
                      {c.overlay?.sub && <div className="relative text-xs text-primary-foreground/80">{c.overlay.sub}</div>}
                      {c.overlay?.badge && (
                        <span className="absolute bottom-2 right-2 rounded-md bg-background/90 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-foreground">
                          {c.overlay.badge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="truncate text-xs font-medium text-foreground">{c.label}</div>
                      <div className="shrink-0 text-xs text-muted-foreground">{c.meta}</div>
                    </div>
                  </div>
                ))}
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto rounded-xl border-border bg-card p-0 shadow-md">
        <DialogHeader className="space-y-1 px-6 pt-6 text-left">
          <DialogTitle className="text-base font-semibold text-foreground">Campaign assets</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            The exact text, image and video choices confirmed during campaign creation.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 px-6 pb-6">
          {sections.map((s) => (
            <div key={s.title}>
              <div className="flex items-center gap-2">
                <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  {s.title} · {s.count}
                </div>
              </div>
              <div className="mt-2.5">{s.body}</div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A campaign just published from the create flow, under Google review. */
function campaignFromScenario(campaignId: string): CampaignRecord | undefined {
  const d = campaignId.startsWith("new-") ? getDemoScenario(campaignId.slice(4)) : undefined;
  if (!d) return undefined;
  const { start, end } = publishedSchedule(d.days);
  const toMatch = (m: string) => (m === "EXACT" ? "Exact" : m === "PHRASE" ? "Phrase" : "Broad") as "Exact" | "Phrase" | "Broad";
  const images = d.type === "SEARCH" ? [] : [creativeFestive, creativeMinimal, creativeDiscount];
  return {
    name: d.name,
    type: d.type,
    status: "PENDING",
    budget: `₹${d.budget.toLocaleString("en-IN")}/day`,
    goal: d.goalLabel,
    start,
    end,
    brief: d.prompt,
    keywords: [...d.keywords.EXACT.slice(0, 3), ...d.keywords.PHRASE.slice(0, 2), ...d.keywords.BROAD.slice(0, 2)].map((k) => ({
      text: k.text,
      match: toMatch(k.matchType),
    })),
    creatives: [
      ...d.copy.map((c) => ({
        label: c.headlines[0]!,
        kind: "copy" as const,
        meta: "Text creative",
        headlines: c.headlines,
        descriptions: c.descriptions,
      })),
      ...(d.type === "DEMAND_GEN"
        ? [
            { label: d.videoHeadlines[0], meta: "Video · 6s bumper", video: "/agents/local-ads/crumb-video-landscape.mp4" },
            { label: d.videoHeadlines[2], meta: "Video · Shorts", video: "/agents/local-ads/crumb-video-vertical.mp4" },
          ].map((v) => ({ ...v, kind: "video" as const, overlay: { headline: v.label } }))
        : []),
      ...images.map((image, i) => ({
        label: d.imageOverlays[i]!.headline,
        kind: "image" as const,
        meta: "Image · 1:1",
        overlay: d.imageOverlays[i],
        image,
      })),
    ],
  };
}

export function CampaignDetail() {
  const { campaignId } = useRouteParams<Record<string, string>>();
  const campaign = campaignFromScenario(campaignId) ?? CAMPAIGNS[campaignId] ?? CAMPAIGNS.c1;
  const [liveStatus, setLiveStatus] = useState<Status>(campaign.status);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const meta = PRIMARY_STATUS_META[liveStatus];
  const tone = STATUS_TONE_CLASS[meta.tone];
  const typeInfo = CAMPAIGN_TYPES[campaign.type];
  const metrics = METRICS_BY_TYPE[campaign.type];

  const isRunning = liveStatus === "ELIGIBLE" || liveStatus === "LEARNING" || liveStatus === "LIMITED";
  const isPaused = liveStatus === "PAUSED";
  const isEnded = liveStatus === "ENDED" || liveStatus === "REMOVED";

  return (
    <AppShell
      title={campaign.name}
      backHref={`${LOCAL_ADS_BASE}/campaigns`}
      subtitle={`Campaign ${campaignId} · ${typeInfo.name} · ${formatDay(campaign.start)} – ${formatDay(campaign.end)} · Last 30 days`}
      action={
        <div className="flex items-center gap-2">
          {(isRunning || isPaused || isEnded) && (
            <button
              disabled={isEnded}
              title={isEnded ? "Completed campaigns can't be reactivated." : undefined}
              onClick={() => setLiveStatus(isPaused ? "ELIGIBLE" : "PAUSED")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium whitespace-nowrap text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {isPaused ? "Activate campaign" : "Pause campaign"}
            </button>
          )}
          <Link
            to="/campaigns/create/$stage"
            params={{ stage: "edit" }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium whitespace-nowrap text-primary-foreground hover:opacity-90"
          >
            <Pencil className="h-4 w-4" /> Edit campaign
          </Link>
          <Link to="/campaigns" className="hidden items-center gap-1.5 rounded-lg border lg:inline-flex border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted">
            <ArrowLeft className="h-4 w-4" /> All campaigns
          </Link>
        </div>
      }
    >
      {/* Status pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span
          title={meta.help}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} /> {meta.label}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
          {typeInfo.name}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
          {campaign.budget}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
          {campaign.goal}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
          {formatDay(campaign.start)} – {formatDay(campaign.end)}
        </span>
      </div>

      {isEnded && (
        <div className="mb-4 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          This campaign has completed its run. Completed campaigns can't be reactivated — duplicate it
          from Edit campaign to run it again.
        </div>
      )}

      {/* Couldn't be published — inputs Google asked for */}
      {liveStatus === "MISCONFIGURED" && campaign.publishBlockers && (

        <div className="mb-4 rounded-xl bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-destructive">
                Campaign couldn't be published
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-foreground">
                Google rejected this campaign. Fix the {campaign.publishBlockers.length} items below
                and publish again — nothing has been spent.
              </p>
              <ul className="mt-3 space-y-2">
                {campaign.publishBlockers.map((b) => (
                  <li
                    key={b.code}
                    className="flex items-start gap-2.5 rounded-lg border border-border bg-background p-3"
                  >
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">{b.field}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {b.detail}
                      </div>
                      <div className="mt-1 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        {b.code}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to="/campaigns/create/$stage"
                  params={{ stage: "edit" }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" /> Fix and republish
                </Link>
                <button className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
                  Contact support
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Policy warning banner */}
      {liveStatus !== "MISCONFIGURED" && liveStatus !== "PENDING" && (
        <div className="mb-4 rounded-xl bg-warning/5 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <div className="text-sm font-semibold text-warning">Improve your Campaign</div>
              <div className="mt-0.5 text-xs font-medium text-warning">1 policy warning</div>
              <p className="mt-1 text-xs leading-relaxed text-foreground">
                Ad copy variation 2 uses superlative language ("best in Bengaluru") without substantiation. Google may limit reach until edited.
              </p>
            </div>
          </div>
        </div>
      )}


      {/* Brief · Keywords · Creatives */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileText className="h-4 w-4 text-muted-foreground" /> Brief
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{campaign.brief}</p>
          <div className="mt-4 rounded-lg bg-surface p-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">{typeInfo.name}</span> — {typeInfo.tagline}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              Keywords targeted
            </div>
            <span className="text-xs text-muted-foreground">{campaign.keywords.length} live</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {campaign.keywords.map((k) => (
              <span
                key={k.text}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-foreground"
              >
                {k.text}
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{k.match}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">Creatives submitted</div>
            <button
              type="button"
              onClick={() => setAssetsOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition hover:bg-muted"
            >
              <LayoutGrid className="h-3 w-3" /> View assets
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {campaign.creatives.map((c) => {
              const Icon = CREATIVE_ICON[c.kind];
              return (
                <div key={c.label} className="flex items-center gap-3 rounded-lg bg-surface px-3 py-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background">
                    <Icon className="h-3.5 w-3.5 text-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-foreground">{c.label}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {c.kind === "copy" ? "Text creative" : c.meta}
                    </div>
                  </div>
                  <Check className="h-3.5 w-3.5 shrink-0 text-foreground" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Campaign analytics: heading and metric tiles, no extra wrapper */}
{liveStatus === "PENDING" ? (
        // No numbers yet while Google reviews the campaign.
        <div className="mt-8 rounded-xl bg-muted p-5">
          <div className="text-sm font-semibold text-foreground">Campaign analytics</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Results show here once Google approves your ads, usually within 1 business day.
          </p>
        </div>
      ) : (
            <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-foreground">Campaign analytics</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <AdsBrandLogo brand="google-ads" size={18} />
              Metrics reported by Google Ads for {typeInfo.name} campaigns · last 30 days
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Info className="h-3 w-3" /> Billing model · {campaign.type === "DEMAND_GEN" ? "CPV" : "CPC"}
          </span>
        </div>

        {/* Three across on phones too, so the headline numbers sit together. */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-4">
          {metrics.map((k) => (
            <div key={k.l} className="min-w-0 rounded-xl border border-border bg-background p-3 text-left sm:p-4">
              <div className="flex min-w-0 items-center gap-1 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground sm:tracking-[0.08em]">
                {k.l}
                <HelpTooltip label={k.l}>{k.t}</HelpTooltip>
              </div>
              <div className="financial-value mt-1 text-lg font-semibold text-foreground sm:text-xl">{k.v}</div>
              {k.d && (
                <div className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${k.up ? "text-foreground" : "text-destructive"}`}>
                  {k.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />} {k.d}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      )}

      <AssetsModal open={assetsOpen} onOpenChange={setAssetsOpen} creatives={campaign.creatives} />
    </AppShell>
  );
}
