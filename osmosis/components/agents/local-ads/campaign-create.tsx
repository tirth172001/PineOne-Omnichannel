"use client"

/* Ported as-is from the Market Agent prototype; these rules flag prototype
   patterns (copy apostrophes, mock data effects) rather than bugs. */
/* eslint-disable react/no-unescaped-entities, react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @next/next/no-img-element */
import { LOCAL_ADS_BASE, Link, useNavigate, useRouteParams, useRouteSearch } from "@/components/agents/local-ads/router";
import { useIsPhone } from "@/components/agents/local-ads/use-is-phone";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import {
  Sparkles,
  Send,
  Wand2,
  Search,
  Users,
  Target,
  Image as ImageIcon,
  FileText,
  TrendingUp,
  CheckCircle2,
  Loader2,
  ArrowRight,
  IndianRupee,
  MapPin,
  Check,
  Download,
  Pencil,
  RefreshCw,
  AlertTriangle,
  Wallet,
  ExternalLink,
  Plus,
  X,
  Info,
  Mic,
  MicOff,
  Ban,
  Store,
  Monitor,
  Smartphone,
  Play,
  Video,
  ChevronDown,
  Repeat,
  CalendarIcon,
  HelpCircle,
  Star,
  Globe,
  Phone,
  Link2,
  Copy,
  MessageSquare,
} from "@/components/agents/local-ads/icons";
const creativeFestive = "/agents/local-ads/creative-festive.jpg";
const creativeMinimal = "/agents/local-ads/creative-minimal.jpg";
const creativeDiscount = "/agents/local-ads/creative-discount.jpg";
const creativeLifestyle = "/agents/local-ads/creative-lifestyle.jpg";
const creativeBanner = "/agents/local-ads/creative-banner.jpg";
const creativeHero = "/agents/local-ads/creative-hero.jpg";
import { AppShell, AppShellFooter } from "@/components/agents/local-ads/app-shell";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/agents/local-ads/ui";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/agents/local-ads/ui";
import { Calendar } from "@/components/agents/local-ads/ui";
import { cn } from "@/lib/utils";
import {
  CAMPAIGN_TYPES,
  bidStrategyLabel,
  type CampaignType,
  type BiddingStrategy,
  type Keyword,
  type CreativeVariant,
  type AdCopyVariant,
} from "@/lib/agents/local-ads/campaign-types";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/agents/local-ads/ui";
import { Button } from "@/components/agents/local-ads/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/agents/local-ads/ui";
import {
  DEMO_SCENARIOS,
  matchDemoScenario,
  type DemoScenario,
  type DemoScenarioId,
} from "@/lib/agents/local-ads/demo-scenarios";
import { typeOut, useDemoKeys } from "@/lib/demo-keys";
import { CreativeMedia, SearchAdPreview, PmaxAdPreview } from "@/components/agents/local-ads/ad-previews";
import { AdsBrandLogo, AdsPlacementLogo } from "@/components/agents/local-ads/brand-logo";


const streamSteps = [
  { key: "research", label: "Researching your business", icon: Search },
  { key: "competitors", label: "Finding nearby competitors", icon: Users },
  { key: "demand", label: "Analyzing local demand", icon: TrendingUp },
  { key: "keywords", label: "Discovering keywords", icon: Target },
  { key: "type", label: "Choosing campaign type", icon: Wand2 },
  { key: "creatives", label: "Generating creatives", icon: ImageIcon },
  { key: "copy", label: "Writing ad copy", icon: FileText },
  { key: "estimate", label: "Estimating performance", icon: TrendingUp },
] as const;

type ErrorMode =
  | "none"
  | "notfound"
  | "timeout"
  | "image-full"
  | "image-partial"
  | "video-full"
  | "video-partial"
  | "copy-failed"
  | "preview-failed";

const ERROR_MODES: { key: ErrorMode; label: string }[] = [
  { key: "none", label: "No errors" },
  { key: "notfound", label: "1. 404" },
  { key: "timeout", label: "2. API timeout" },
  { key: "image-full", label: "3. Image gen fully failed" },
  { key: "image-partial", label: "4. Image gen partially failed" },
  { key: "video-full", label: "5. Video gen fully failed" },
  { key: "video-partial", label: "6. Video gen partially failed" },
  { key: "copy-failed", label: "7. Copies failed to generate" },
  { key: "preview-failed", label: "8. Preview failed to generate" },
];

const generationErrorCopy: Record<
  "timeout" | "notfound",
  { title: string; body: string; code: string }
> = {
  timeout: {
    title: "This is taking too long",
    body: "Google isn't responding. Try again in a moment.",
    code: "504 · Gateway timeout · request_id gen_8f21c4",
  },
  notfound: {
    title: "Something went wrong",
    body: "We couldn't reach Google. We're fixing it.",
    code: "404 · Not found · customers/428-771-9032/campaigns:generate",
  },
};

const firstRunPrompt =
  "Diwali gift hampers with butter cookies and dry-fruit cake, ₹1,499 each, free pickup. Budget of ₹1,500 a day.";

const business = {
  name: "The Crumb Company",
  domain: "crumbcompany.in",
  logo: "/agents/local-ads/crumb-company-logo.png",
  phone: "+91 XXXXX XXXXX",
  address: "27th Main Rd, HSR Layout, Bengaluru",
};

const stores = [
  {
    id: "s1",
    name: "HSR Layout",
    address: "27th Main Rd, Sector 2, HSR Layout",
    rating: 4.8,
    reviews: 524,
  },
];

const suggestedNegatives = ["free", "jobs", "recipe", "wholesale"];

/**
 * Goals drive everything downstream. campaignType and biddingStrategy are
 * derived automatically (goal + prompt context) and are never merchant-editable.
 */
const GOALS = [
  {
    key: "walk-ins",
    label: "Increase Store Walk-ins",
    baseType: "DEMAND_GEN" as CampaignType,
  },
  { key: "awareness", label: "Improve Brand Awareness", baseType: "DEMAND_GEN" as CampaignType },
  { key: "website", label: "Get More Website Visitors", baseType: "SEARCH" as CampaignType },
];

/** Plain-language bidding explanation shown on the review screen, per goal. */
const goalBiddingCopy: Record<string, string> = {
  "walk-ins":
    "Set up to bring people into your store. You pay per click (CPC).",
  awareness:
    "Set up to get your business seen. You pay per click (CPC).",
  calls:
    "Set up for calls and bookings. You pay per lead (CPA).",
  website:
    "Set up to bring people to your website. You pay per click (CPC).",
  views:
    "Set up to get your video watched. You pay per view (CPV).",
};

/**
 * Resolve the campaign type from the goal, refined by prompt context.
 * Silent — the merchant never sees or changes this.
 */
function resolveCampaignType(goalKey: string, prompt: string): CampaignType {
  const base = GOALS.find((g) => g.key === goalKey)?.baseType ?? "DEMAND_GEN";
  const t = (prompt || "").toLowerCase();
  const mentionsVideo = /\b(video|youtube|reel|reels|shorts|film|ad film)\b/.test(t);


  switch (goalKey) {
    case "website":
      // A prompt clearly about a video asset is better served on Demand Gen.
      return mentionsVideo ? "DEMAND_GEN" : base;
    case "calls":
      // Performance Max — call assets and location targeting drive calls.
      return base;
    case "walk-ins":
      // Store walk-ins use Demand Gen in v1; no conversion tracking dependency.
      return base;
    default:
      return base;
  }
}

/** Bidding strategy is derived from the resolved campaign type + goal. */
function resolveBiddingStrategy(type: CampaignType, goalKey: string): BiddingStrategy {
  if (type === "PERFORMANCE_MAX") {
    return goalKey === "sales" ? "MAXIMIZE_CONVERSION_VALUE" : "MAXIMIZE_CONVERSIONS_STORE_VISITS";
  }
  if (type === "DEMAND_GEN") {
    return "MAXIMIZE_CLICKS";
  }
  return "MAXIMIZE_CLICKS";
}

/** One-line, view-only explanation of the bidding strategy shown at creation. */
const strategyPlainCopy: Record<BiddingStrategy, string> = {
  MAXIMIZE_CONVERSIONS_STORE_VISITS:
    "we'll optimise for Cost Per Acquisition (CPA) — paying for each store visit or action",
  MAXIMIZE_CONVERSION_VALUE:
    "we'll optimise for Return On Ad Spend (ROAS) — revenue earned per rupee spent",
  TARGET_CPV: "we'll optimise for Cost Per View (CPV) — what you pay per video view",
  MANUAL_CPA: "we'll optimise for Cost Per Acquisition (CPA) — you pay for valid leads",
  MAXIMIZE_CLICKS: "we'll optimise for Cost Per Click (CPC) — what you pay per click to your site",
};

/**
 * What the merchant already set up during onboarding (mock).
 * Empty string = missing → the creation screen asks for it as a follow-up.
 */
const merchantSetup = {
  phone: "+91 98450 33221",
  storeAddress: "27th Main Rd, Sector 2, HSR Layout, Bengaluru",
};

type FollowUpKey = "phone" | "storeAddress";

const followUpsByGoal: Record<string, FollowUpKey[]> = {
  website: [],
  calls: ["phone"],
  "walk-ins": ["storeAddress"],
  awareness: [],
  views: [],
};

const followUpMeta: Record<
  FollowUpKey,
  { label: string; hint: string; placeholder: string; icon: typeof Globe; required: boolean }
> = {
  phone: {
    label: "Business phone number",
    hint: "Calls from your ad ring here.",
    placeholder: "+91 98450 33221",
    icon: Phone,
    required: true,
  },
  storeAddress: {
    label: "Store address",
    hint: "Shows your store on Maps.",
    placeholder: "27th Main Rd, HSR Layout, Bengaluru",
    icon: MapPin,
    required: true,
  },
};

/** Where the ad sends people. Required for every campaign type. */
type DestinationKind = "website" | "whatsapp" | "custom";

const DESTINATIONS: Array<{
  key: DestinationKind;
  label: string;
  hint: string;
  placeholder: string;
  icon: typeof Globe;
}> = [
  {
    key: "website",
    label: "Website URL",
    hint: "Opens your website.",
    placeholder: "https://crumbcompany.in",
    icon: Globe,
  },
  {
    key: "whatsapp",
    label: "WhatsApp link",
    hint: "Opens a WhatsApp chat.",
    placeholder: "https://wa.me/919845033221",
    icon: MessageSquare,
  },
  {
    key: "custom",
    label: "Custom URL",
    hint: "A payment link, menu or booking page.",
    placeholder: "https://pay.pluralonline.com/…",
    icon: Link2,
  },
];


function validateDestination(kind: DestinationKind, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Add a landing page URL to continue.";
  try {
    const url = new URL(trimmed);
    if (!["http:", "https:"].includes(url.protocol)) {
      return "Link must start with http:// or https://.";
    }
    if (kind === "whatsapp" && !url.hostname.toLowerCase().startsWith("wa.me")) {
      return "WhatsApp links should use wa.me (e.g. https://wa.me/919845033221).";
    }
    return null;
  } catch {
    return "Enter a valid link like https://crumbcompany.in";
  }
}

const goalDescriptions: Record<string, string> = {
  "Phone calls": "Optimise for tap-to-call clicks from your ad.",
  Directions: "Optimise for direction requests on Google Maps.",
  "Store visits": "Modelled foot traffic from Google's location signals.",
  "Website leads": "Form fills or checkout events on your site.",
};

// The Crumb Company's own 10-second clips, used for every video creative.
const CRUMB_VIDEO_LANDSCAPE = "/agents/local-ads/crumb-video-landscape.mp4";
const CRUMB_VIDEO_VERTICAL = "/agents/local-ads/crumb-video-vertical.mp4";
const videoFor = (aspect: CreativeVariant["aspect"]) =>
  aspect === "9:16" || aspect === "4:5" ? CRUMB_VIDEO_VERTICAL : CRUMB_VIDEO_LANDSCAPE;

const allCreatives: CreativeVariant[] = [
  {
    id: "c1",
    label: "Festive",
    kind: "image",
    image: creativeFestive,
    aspect: "1:1",
    overlay: { badge: "20% OFF", headline: "Custom Birthday Cakes" },
  },
  {
    id: "c2",
    label: "Minimal",
    kind: "image",
    image: creativeMinimal,
    aspect: "1:1",
    overlay: { badge: "Flash Sale", headline: "20% OFF Custom Orders" },
  },
  {
    id: "c3",
    label: "Discount",
    kind: "image",
    image: creativeDiscount,
    aspect: "1:1",
    overlay: { badge: "Save 20%", headline: "Best Birthdays Start Here" },
  },
  {
    id: "c4",
    label: "Lifestyle",
    kind: "image",
    image: creativeLifestyle,
    aspect: "1:1",
    overlay: { badge: "Baked Locally", headline: "Baked with Love" },
  },
  {
    id: "c5",
    label: "Banner",
    kind: "image",
    image: creativeBanner,
    aspect: "1.91:1",
    overlay: { badge: "Fresh Daily", headline: "The Neighbourhood Bakery" },
  },
  {
    id: "c6",
    label: "Hero",
    kind: "image",
    image: creativeHero,
    aspect: "1.91:1",
    overlay: { badge: "Order Now", headline: "Your Perfect Cake, Delivered" },
  },
  {
    id: "v1",
    label: "Bumper",
    kind: "video",
    videoFormat: "bumper",
    duration: 6,
    image: creativeFestive,
    video: CRUMB_VIDEO_LANDSCAPE,
    aspect: "16:9",
    overlay: { badge: "6s · Non-skip", headline: "20% off — this weekend" },
  },
  {
    id: "v2",
    label: "Skippable in-stream",
    kind: "video",
    videoFormat: "skippable",
    duration: 15,
    image: creativeHero,
    video: CRUMB_VIDEO_LANDSCAPE,
    aspect: "16:9",
    overlay: { badge: "15s · Skippable", headline: "Your perfect cake, delivered" },
  },
  {
    id: "v3",
    label: "YouTube Shorts",
    kind: "video",
    videoFormat: "shorts",
    duration: 30,
    image: creativeLifestyle,
    video: CRUMB_VIDEO_VERTICAL,
    aspect: "9:16",
    overlay: { badge: "30s · Vertical", headline: "Baked with love, in HSR Layout" },
  },
];

/* ---- Demo scenario ----
   The generated campaign (keywords, copy, creatives, preview search) comes
   from the scenario that matches the merchant's goal and prompt. NewCampaign
   sets it on each render, before any child reads it. */
let live: DemoScenario = DEMO_SCENARIOS.hampers;

/* ---- Mock "AI regeneration" — deterministic-ish variation pools ---- */
const headlinePool = [
  [
    "Cakes Made For Your Day",
    "Order Before 6 PM",
    "HSR Layout Bakery",
    "Fresh Cream & Fondant",
    "Free 2km Delivery",
  ],
  [
    "Birthday Cake, Sorted",
    "Designs From ₹499",
    "Eggless Options Too",
    "Same-Day Slots Open",
    "Rated 4.8 by 500+",
  ],
  [
    "Handmade Cakes Daily",
    "20% Off Weekend Orders",
    "Order on WhatsApp",
    "Delivered Chilled",
    "Pick Your Design",
  ],
  [
    "Celebrate With Us",
    "Custom Cakes in 24hrs",
    "Loved in HSR Layout",
    "Photo Cakes Available",
    "Book a Slot Now",
  ],
];
const descriptionPool = [
  [
    "Baked fresh this morning, delivered to your door in HSR Layout.",
    "Pick a design, pay online, we handle the rest.",
  ],
  [
    "Custom cakes for birthdays, anniversaries and office parties.",
    "Free delivery within 2km · 500+ five-star reviews.",
  ],
  [
    "Eggless and classic options, priced from ₹499 for a 6-inch.",
    "Same-day delivery when you order before 6 PM.",
  ],
];
const creativeLabelPool = [
  "Warm",
  "Bold",
  "Playful",
  "Elegant",
  "Studio",
  "Candid",
  "Pastel",
  "Contrast",
];
const imagePool = [
  creativeFestive,
  creativeMinimal,
  creativeDiscount,
  creativeLifestyle,
  creativeBanner,
  creativeHero,
];
const videoFormatPool: Array<{
  label: string;
  videoFormat: CreativeVariant["videoFormat"];
  duration: number;
  aspect: CreativeVariant["aspect"];
  badge: string;
}> = [
  { label: "Bumper", videoFormat: "bumper", duration: 6, aspect: "16:9", badge: "6s · Non-skip" },
  {
    label: "Skippable in-stream",
    videoFormat: "skippable",
    duration: 15,
    aspect: "16:9",
    badge: "15s · Skippable",
  },
  {
    label: "YouTube Shorts",
    videoFormat: "shorts",
    duration: 30,
    aspect: "9:16",
    badge: "30s · Vertical",
  },
  {
    label: "In-feed teaser",
    videoFormat: "in-stream",
    duration: 20,
    aspect: "16:9",
    badge: "20s · In-feed",
  },
];

const pick = <T,>(arr: T[], i: number) => arr[i % arr.length];

// Every creative type generates 3 options; merchants can pick up to 3.
export const VARIATIONS_PER_TYPE = 3;
export const MAX_SELECTED_CREATIVES = 3;

function generateCopyVariants(gen: number): AdCopyVariant[] {
  const base = gen === 0 ? live.copy : [];
  const extra = Array.from({ length: VARIATIONS_PER_TYPE - base.length }, (_, k) => {
    const i = k + base.length;
    return {
      id: `copy-g${gen}-${i}`,
      headlines: pick(live.headlinePool, gen * 2 + i),
      descriptions: pick(live.descriptionPool, gen + i),
      finalUrl: live.landingUrl,
    };
  });
  return [...base, ...extra];
}

function generateImageCreatives(gen: number): CreativeVariant[] {
  const base =
    gen === 0
      ? allCreatives
          .filter((c) => c.kind !== "video")
          .slice(0, VARIATIONS_PER_TYPE)
          .map((c, i) => ({ ...c, overlay: live.imageOverlays[i] ?? c.overlay }))
      : [];
  const extra = Array.from({ length: Math.max(0, VARIATIONS_PER_TYPE - base.length) }, (_, k) => {
    const i = k + base.length;
    return {
      id: `img-g${gen}-${i}`,
      label: pick(creativeLabelPool, gen * 2 + i),
      kind: "image" as const,
      image: pick(imagePool, gen * 3 + i),
      aspect: (i % 3 === 2 ? "1.91:1" : "1:1") as CreativeVariant["aspect"],
      overlay: {
        badge: pick(live.badgePool, gen + i),
        headline: pick(live.headlinePool, gen + i)[0],
      },
    };
  });
  return [...base, ...extra];
}

function generateVideoCreatives(gen: number): CreativeVariant[] {
  const base =
    gen === 0
      ? allCreatives
          .filter((c) => c.kind === "video")
          .slice(0, VARIATIONS_PER_TYPE)
          .map((c, i) => ({ ...c, overlay: { ...c.overlay, headline: live.videoHeadlines[i] ?? c.overlay?.headline } }))
      : [];
  const extra = Array.from({ length: Math.max(0, VARIATIONS_PER_TYPE - base.length) }, (_, k) => {
    const i = k + base.length;
    const f = pick(videoFormatPool, gen + i);
    return {
      id: `vid-g${gen}-${i}`,
      label: f.label,
      kind: "video" as const,
      videoFormat: f.videoFormat,
      duration: f.duration,
      image: pick(imagePool, gen * 2 + i),
      video: videoFor(f.aspect),
      aspect: f.aspect,
      overlay: { badge: f.badge, headline: pick(live.headlinePool, gen + i)[0] },
    };
  });
  return [...base, ...extra];
}

/* ---- Per-asset regeneration ---- */
export const MAX_REGENERATIONS = 3;
export const REGEN_FEEDBACK_MAX_WORDS = 100;
export const REGEN_REASONS = ["Colour", "Flow", "Creative", "Keyword", "Tone", "Offer"] as const;
/** Plan B prompt used when feedback is empty or too vague to act on. */
export const DEFAULT_REGEN_PROMPT =
  "Create a fresh variation of this asset for the same brief and goal. Change the visual style, layout and wording noticeably while keeping the brand, offer and landing destination the same.";
type RegenKind = "copy" | "image" | "video";

const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
/** Feedback is vague when no reason is picked and the note is under 4 words or generic. */
export function isVagueFeedback(reasons: string[], text: string) {
  if (reasons.length) return false;
  const t = text.trim().toLowerCase();
  return countWords(t) < 4 || /^(bad|not good|change it|try again|don'?t like( it)?|meh|no|redo)\.?$/.test(t);
}

function regenerateCopy(v: AdCopyVariant, n: number): AdCopyVariant {
  const s = v.id.length + n * 3;
  return { ...v, headlines: pick(live.headlinePool, s), descriptions: pick(live.descriptionPool, s + 1) };
}

function regenerateCreative(c: CreativeVariant, n: number): CreativeVariant {
  const s = c.id.length + n * 2;
  const nextImage = imagePool[(Math.max(0, imagePool.indexOf(c.image)) + n) % imagePool.length];
  if (c.kind === "video") {
    const f = pick(videoFormatPool, s);
    return {
      ...c,
      label: f.label,
      videoFormat: f.videoFormat,
      duration: f.duration,
      aspect: f.aspect,
      image: nextImage,
      video: videoFor(f.aspect),
      overlay: { badge: f.badge, headline: pick(live.headlinePool, s)[0] },
    };
  }
  return {
    ...c,
    label: pick(creativeLabelPool, s),
    image: nextImage,
    overlay: {
      badge: pick(live.badgePool, s),
      headline: pick(live.headlinePool, s)[1],
    },
  };
}

/* ---- Loading state while the model generates creatives ---- */
function GeneratingState({
  label,
  count = 4,
  variant = "card",
}: {
  label: string;
  count?: number;
  variant?: "card" | "row";
}) {
  return (
    <div>
      <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin text-foreground" />
        {label}
      </div>
      <div className={variant === "card" ? "grid grid-cols-2 gap-2.5" : "space-y-2.5"}>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className={`animate-pulse rounded-xl bg-muted/50 ${
 variant === "card" ? "aspect-[4/3]" : "h-20"
 }`}
          />
        ))}
      </div>
    </div>
  );
}

/** Explicit generation failure tile (image / video / copy / preview). */
function GenerationFailure({
  title,
  body,
  code,
  retrying,
  onRetry,
  onEdit,
}: {
  title: string;
  body: string;
  code: string;
  retrying?: boolean;
  onRetry: () => void;
  onEdit?: () => void;
}) {
  return (
    <div className="rounded-xl bg-destructive/5 p-4">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-destructive">{title}</div>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground">{body}</p>
          <div className="mt-2 rounded-lg bg-background/70 px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
            {code}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={onRetry}
          disabled={retrying}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {retrying ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          {retrying ? "Retrying…" : "Retry"}
        </button>
        {onEdit && (
          <button
            onClick={onEdit}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            Reword the brief
          </button>
        )}
      </div>
    </div>
  );
}

/** Partial-failure strip shown above a creative grid. */
function PartialFailureNote({
  failed,
  total,
  kind,
  onRetry,
}: {
  failed: number;
  total: number;
  kind: string;
  onRetry: () => void;
}) {
  return (
    <div className="mb-2.5 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span>
        {failed} of {total} {kind} failed.
      </span>
      <button
        onClick={onRetry}
        className="ml-auto inline-flex items-center gap-1 font-semibold underline underline-offset-2"
      >
        <RefreshCw className="h-3 w-3" /> Retry failed
      </button>
    </div>
  );
}

/** Placeholder tile for a single creative that failed to generate. */
function FailedCreativeTile() {
  return (
    <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl bg-destructive/5 p-3 text-center">
      <AlertTriangle className="h-4 w-4 text-destructive" />
      <span className="text-xs font-medium text-destructive">Generation failed</span>
    </div>
  );
}

/** Progressive shimmer skeleton for the live ad preview. */
function PreviewSkeleton({ stage }: { stage: "static" | "copy" | "media" }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="h-7 w-7 animate-pulse rounded-full bg-muted" />
        <div className="space-y-1.5">
          <div className="h-2.5 w-32 animate-pulse rounded bg-muted" />
          <div className="h-2 w-20 animate-pulse rounded bg-muted/70" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted/70" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-muted/70" />
      </div>
      <div className="mt-4 aspect-video w-full animate-pulse rounded-lg bg-muted/60" />
      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin text-foreground" />
        {stage === "static"
          ? "Loading…"
          : stage === "copy"
            ? "Writing ad copy…"
            : "Rendering media…"}
      </div>
    </div>
  );
}

// Past campaigns for "repeat" chips
/** Suggested prompts on the prompt screen: the two demo campaigns. */
const recentCampaigns: {
  id: DemoScenarioId;
  title: string;
  prompt: string;
  budget: number;
  goal: string;
  days: number;
  landingUrl: string;
}[] = Object.values(DEMO_SCENARIOS).map((d) => ({
  id: d.id,
  title: d.title,
  prompt: d.prompt,
  budget: d.budget,
  goal: d.goal,
  days: d.days,
  landingUrl: d.landingUrl,
}));

const CAMPAIGN_TYPE_ORDER: CampaignType[] = [
  "SEARCH",
  "PERFORMANCE_MAX",
  "DEMAND_GEN",
];

const campaignTypeTooltip: Record<CampaignType, { headline: string; surfaces: string }> = {
  SEARCH: {
    headline: "Text ads on Google Search",
    surfaces: "Shows when people search for keywords related to your business.",
  },
  PERFORMANCE_MAX: {
    headline: "One campaign across all Google surfaces",
    surfaces:
      "Shows on Search, Display, YouTube, Gmail, Discover and Maps using AI-optimized assets.",
  },
  DEMAND_GEN: {
    headline: "Image & video ads in Google's feeds",
    surfaces:
      "Shows on YouTube (including Shorts), Discover and Gmail to build demand with people who aren't searching yet.",
  },
};

function CampaignTypeMiniPreview({ type }: { type: CampaignType }) {
  if (type === "SEARCH") {
    return (
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b border-border bg-card px-2 py-1.5">
          <AdsBrandLogo brand="google" size={16} decorative={false} />
          <div className="flex-1 rounded-full bg-muted/50 h-2.5" />
        </div>
        <div className="p-2">
          <div className="text-[7px] font-bold text-foreground">Sponsored</div>
          <div className="mt-1 h-1.5 w-3/4 rounded bg-[#1a0dab]" />
          <div className="mt-0.5 h-1.5 w-1/2 rounded bg-[#1a0dab]" />
          <div className="mt-1 h-1 w-full rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (type === "DEMAND_GEN") {
    return (
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex items-center gap-1 border-b border-border bg-card px-2 py-1.5">
          <AdsBrandLogo brand="youtube" size={16} />
          <span className="text-xs font-medium text-foreground">YouTube</span>
        </div>
        <div className="p-2">
          <div className="relative flex h-12 items-center justify-center rounded bg-black/85">
            <Play className="h-4 w-4 text-white" fill="currentColor" />
            <span className="absolute left-1 top-1 rounded-sm bg-[#FFCC00] px-1 text-[5px] font-bold text-black">
              AD
            </span>
            <span className="absolute bottom-1 right-1 rounded-sm bg-white/90 px-1 text-[5px] font-semibold text-black">
              Skip in 5s
            </span>
          </div>
          <div className="mt-1 h-1.5 w-2/3 rounded bg-foreground" />
          <div className="mt-0.5 h-1 w-1/2 rounded bg-muted" />
        </div>
      </div>
    );
  }

  // PERFORMANCE_MAX

  return (
    <div className="grid grid-cols-2 gap-1.5">
      <div className="rounded-lg border border-border bg-card p-1.5 shadow-sm">
        <div className="h-1.5 w-3/4 rounded bg-foreground" />
        <div className="mt-0.5 h-1 w-1/2 rounded bg-[#1a0dab]" />
        <div className="mt-1 h-1 w-full rounded bg-muted" />
        <div className="mt-1 flex items-center gap-1 text-[6px] font-medium text-muted-foreground"><AdsBrandLogo brand="google" size={10} /> Search</div>
      </div>
      <div className="rounded-lg border border-border bg-card p-1.5 shadow-sm">
        <div className="h-8 w-full rounded bg-muted" />
        <div className="mt-1 h-1 w-full rounded bg-foreground" />
        <div className="mt-1 flex items-center gap-1 text-[6px] font-medium text-muted-foreground"><AdsBrandLogo brand="google-ads" size={10} /> Display</div>
      </div>
      <div className="col-span-2 rounded-lg border border-border bg-card p-1.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-black">
            <Play className="h-3 w-3 text-white" fill="currentColor" />
          </div>
          <div className="flex-1">
            <div className="h-1.5 w-2/3 rounded bg-foreground" />
            <div className="mt-0.5 h-1 w-1/2 rounded bg-muted" />
          </div>
        </div>
        <div className="mt-1 flex items-center gap-1 text-[6px] font-medium text-muted-foreground"><AdsBrandLogo brand="youtube" size={10} /> YouTube</div>
      </div>
    </div>
  );
}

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

// Prototype control for recreating failure states; hidden in the demo.
const SHOW_DEV_NOTES = false

export function NewCampaign() {
  const search = useRouteSearch<Record<string, string | undefined>>();
  const { stage } = useRouteParams<Record<string, string>>();
  const navigate = useNavigate();
  const goStage = (next: "creation" | "edit" | "review") =>
    navigate({
      to: "/campaigns/create/$stage",
      params: { stage: next },
      search: { ...search, scenario: scenarioRef.current },
    });
  const isFirstRun = Boolean(search.first);

  // Which demo campaign the agent generates; kept in the URL across stages.
  const [scenarioId, setScenarioId] = useState<DemoScenarioId>(
    search.scenario === "corporate" ? "corporate" : "hampers",
  );
  const scenarioRef = useRef(scenarioId);
  scenarioRef.current = scenarioId;
  // eslint-disable-next-line react-hooks/globals -- module-level demo data, see `live`
  live = DEMO_SCENARIOS[scenarioId];
  // Opening the edit or review stage directly restores the scenario's brief.
  const resumed = stage !== "creation" && search.scenario ? DEMO_SCENARIOS[scenarioId] : null;

  // Recording from setup (?demo=1): start empty so the prompt types itself.
  const isDemo = Boolean(search.demo);
  const [input, setInput] = useState(resumed?.prompt ?? (isFirstRun && !isDemo ? firstRunPrompt : ""));
  const [budget, setBudget] = useState(resumed?.budget ?? 0);
  const [seedType, setSeedType] = useState<CampaignType>(resumed?.type ?? "SEARCH");
  const [goal, setGoal] = useState<string>(resumed?.goal ?? "");
  const [phase, setPhase] = useState<"prompt" | "streaming" | "canvas" | "error">(
    stage === "creation" ? "prompt" : "canvas",
  );
  const [stepIndex, setStepIndex] = useState(-1);
  const [submitted, setSubmitted] = useState<string>(resumed?.prompt ?? "");
  // Demo-able failure simulation for the generation pipeline.
  const [errorMode, setErrorMode] = useState<ErrorMode>("none");
  const [genError, setGenError] = useState<"timeout" | "notfound">("timeout");

  // If entered via ?repeat=r2, pre-seed and jump to canvas
  useEffect(() => {
    if (search.repeat) {
      const r = recentCampaigns.find((c) => c.id === search.repeat);
      if (r) {
        setScenarioId(r.id);
        setInput(r.prompt);
        setBudget(r.budget);
        setGoal(r.goal);
        setSeedType(resolveCampaignType(r.goal, r.prompt));
        setSubmitted(r.prompt);
        setPhase("streaming");
        setStepIndex(0);
      }
    }
  }, [search.repeat]);

  useEffect(() => {
    if (phase !== "streaming") return;
    if ((errorMode === "timeout" || errorMode === "notfound") && stepIndex === 3) {
      const t = setTimeout(() => {
        setGenError(errorMode);
        setPhase("error");
      }, 800);
      return () => clearTimeout(t);
    }
    if (stepIndex >= streamSteps.length - 1) {
      const t = setTimeout(() => {
        setPhase("canvas");
        goStage("edit");
      }, 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStepIndex((i) => i + 1), 550);
    return () => clearTimeout(t);
  }, [stepIndex, phase, errorMode]);

  // campaignType is resolved silently from goal + prompt context — never merchant-editable.
  const start = (text: string, b: number, selectedGoal: string) => {
    if (!text.trim()) return;
    setSubmitted(text);
    setBudget(b);
    const scenario = matchDemoScenario(selectedGoal, text);
    // eslint-disable-next-line react-hooks/immutability -- read by goStage in the stream effect
    scenarioRef.current = scenario.id;
    setScenarioId(scenario.id);
    setSeedType(resolveCampaignType(selectedGoal, text));
    setGoal(selectedGoal);
    setPhase("streaming");
    setStepIndex(0);
  };

  return (
    <AppShell
      title="Create a campaign"
      merchantLabel="Creating ads for"
      backHref={`${LOCAL_ADS_BASE}/campaigns`}
      subtitle="Describe the ad. Nothing goes live until you approve."
    >
      <div className="mx-auto max-w-3xl">
        {phase === "prompt" && (
          <PromptScreen
            input={input}
            setInput={setInput}
            budget={budget}
            setBudget={setBudget}
            goal={goal}
            setGoal={setGoal}
            onStart={(t, b, selectedGoal) => start(t, b, selectedGoal)}
            isFirstRun={isFirstRun}
            errorMode={errorMode}
            setErrorMode={setErrorMode}
          />
        )}

        {phase === "streaming" && (
          <StreamingScreen
            submitted={submitted}
            stepIndex={stepIndex}
            onEdit={() => {
              setPhase("prompt");
              goStage("creation");
            }}
          />
        )}

        {phase === "error" && (
          <GenerationErrorScreen
            kind={genError}
            submitted={submitted}
            onRetry={() => {
              setErrorMode("none");
              setPhase("streaming");
              setStepIndex(0);
            }}
            onEdit={() => {
              setPhase("prompt");
              setStepIndex(-1);
              goStage("creation");
            }}
          />
        )}

        {phase === "canvas" && (
          <CanvasScreen
            submitted={submitted}
            initialBudget={budget}
            initialType={seedType}
            initialGoal={goal}
            onEdit={() => {
              setPhase("prompt");
              setStepIndex(-1);
              goStage("creation");
            }}
            failure={errorMode}
            reviewOpen={stage === "review"}
            setReviewOpen={(v: boolean) => goStage(v ? "review" : "edit")}
          />
        )}
      </div>
    </AppShell>
  );
}

/* ============================================================
   PHASE 1 — Prompt (chat-first, centered)
   ============================================================ */

function PromptScreen({
  input,
  setInput,
  budget,
  setBudget,
  goal,
  setGoal,
  onStart,
  isFirstRun,
  errorMode,
  setErrorMode,
}: {
  input: string;
  setInput: (s: string) => void;
  budget: number;
  setBudget: (n: number) => void;
  goal: string;
  setGoal: (g: string) => void;
  onStart: (text: string, b: number, selectedGoal: string) => void;
  isFirstRun: boolean;
  errorMode: ErrorMode;
  setErrorMode: (m: ErrorMode) => void;
}) {
  const [customBudget, setCustomBudget] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(
    new Date(Date.now() + 13 * 24 * 60 * 60 * 1000),
  );
  const budgetPresets = [500, 1500, 3000, 5000];
  const isPhone = useIsPhone();
  // Follow-up details the goal needs but onboarding didn't capture.
  const [details, setDetails] = useState<Record<FollowUpKey, string>>({ ...merchantSetup });
  
  const [copiedLink, setCopiedLink] = useState(false);
  // Landing page — where the ad sends people (all campaign types).
  const [destKind, setDestKind] = useState<DestinationKind>("website");
  const [destUrls, setDestUrls] = useState<Record<DestinationKind, string>>({
    website: "",
    whatsapp: "",
    custom: "",
  });
  const destMeta = DESTINATIONS.find((d) => d.key === destKind)!;
  const destUrl = destUrls[destKind];
  const destError = validateDestination(destKind, destUrl);
  // Performance Max optional bidding targets
  const [targetCpa, setTargetCpa] = useState("");
  const [targetRoas, setTargetRoas] = useState("");

  const resolvedType = resolveCampaignType(goal, input);
  const resolvedStrategy = resolveBiddingStrategy(resolvedType, goal);
  const followUps = (followUpsByGoal[goal] ?? []).filter((k) => !details[k]?.trim());
  const missingRequired = followUps.filter((k) => followUpMeta[k].required);



  const hasPrompt = input.trim().length > 0;
  const canGo =
    hasPrompt &&
    Boolean(goal) &&
    budget > 0 &&
    missingRequired.length === 0 &&
    !destError;

  // Picking a suggestion, or typing a prompt that matches one, fills in the
  // goal, budget and duration the agent would infer from it.
  const applySuggestion = (r: (typeof recentCampaigns)[number]) => {
    setInput(r.prompt);
    setGoal(r.goal);
    setCustomBudget(!budgetPresets.includes(r.budget));
    setBudget(r.budget);
    const from = new Date();
    setStartDate(from);
    setEndDate(new Date(from.getTime() + (r.days - 1) * 24 * 60 * 60 * 1000));
    setDestKind("website");
    setDestUrls((urls) => ({ ...urls, website: r.landingUrl }));
  };
  const appliedRef = useRef<string | null>(null);
  // Recording mode: Ctrl + . fills the Demand Gen demo one field per press.
  const demoStepRef = useRef(0);
  const demoTypingRef = useRef<(() => void) | null>(null);
  const demo = DEMO_SCENARIOS.hampers;
  useDemoKeys(() => {
    // A press while text is still typing finishes it instead of moving on.
    if (demoTypingRef.current) {
      demoTypingRef.current();
      return;
    }
    const step = demoStepRef.current;
    demoStepRef.current = step + 1;
    appliedRef.current = demo.id; // don't let the prompt auto-fill everything at once
    if (step === 0) {
      demoTypingRef.current = typeOut(demo.prompt, setInput, () => {
        demoTypingRef.current = null;
      });
    } else if (step === 1) {
      setCustomBudget(!budgetPresets.includes(demo.budget));
      setBudget(demo.budget);
    } else if (step === 2) {
      setGoal(demo.goal);
    } else if (step === 3) {
      // Duration already defaults to the demo's 14 days, so no step for it.
      setDestKind("website");
      demoTypingRef.current = typeOut(
        demo.landingUrl,
        (value) => setDestUrls((urls) => ({ ...urls, website: value })),
        () => {
          demoTypingRef.current = null;
        },
        45,
      );
    } else if (step === 4) {
      onStart(demo.prompt, demo.budget, demo.goal);
    }
  });
  useEffect(() => {
    if (demoStepRef.current > 0) return;
    const t = input.toLowerCase();
    const match = recentCampaigns.find((r) =>
      r.id === "corporate"
        ? /corporate/.test(t) && /catalogue|website/.test(t)
        : /hamper/.test(t) && /1,?500/.test(t),
    );
    if (match && appliedRef.current !== match.id) {
      appliedRef.current = match.id;
      applySuggestion(match);
    }
    if (!match) appliedRef.current = null;
  }, [input]);

  const computedDurationText = useMemo(() => {
    if (startDate && endDate) {
      const days = Math.max(
        1,
        Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1,
      );
      return `${format(startDate, "d MMM")} – ${format(endDate, "d MMM")} · ${days} days`;
    }
    return "Select start and end dates";
  }, [startDate, endDate]);

  return (
    <div className="pt-4 pb-8 sm:pt-8">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-mint sm:h-14 sm:w-14">
          <Sparkles className="h-5 w-5 text-foreground sm:h-6 sm:w-6" strokeWidth={2.4} />
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:mt-5">
          {isFirstRun ? "Let's build your first ad" : "What campaign are we creating today?"}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-xs text-muted-foreground sm:mt-3 sm:text-sm">
          {isFirstRun
            ? "We've started one from your profile. Edit or replace it."
            : "Describe your offer. The agent drafts the rest."}
        </p>
      </div>

      {/* Suggested prompts */}
      {(
        <div className="mt-6 sm:mt-8">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            <Sparkles className="h-3 w-3" /> Suggested
          </div>
          {/* One swipeable row on phones, wrapping from sm. */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {recentCampaigns.map((r) => (
              <button
                key={r.id}
                onClick={() => applySuggestion(r)}
                className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm text-foreground hover:border-foreground hover:bg-primary-soft sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <span className="font-medium">{r.title}</span>
                <span className="text-xs text-muted-foreground">₹{r.budget}/day</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Prompt box */}
      <div className="mt-4 rounded-xl border border-border bg-card p-3 shadow-md focus-within:border-foreground focus-within:ring-2 focus-within:ring-foreground/15 sm:mt-5 sm:p-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Weekend 20% off on custom birthday cakes at our HSR Layout store"
          rows={4}
          className="w-full resize-none bg-transparent px-2 py-1.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        {/* Voice — fills the prompt and every selection below */}
        <div className="mt-1 px-0.5">
          <VoiceCampaignBar
            value={input}
            onChange={setInput}
            setBudget={(n) => {
              setCustomBudget(!budgetPresets.includes(n));
              setBudget(n);
            }}
            setGoal={setGoal}
            setDurationDays={(n) => {
              const from = new Date();
              setStartDate(from);
              setEndDate(new Date(from.getTime() + (n - 1) * 24 * 60 * 60 * 1000));
            }}
          />
        </div>

        <div className="mt-2 text-right text-xs text-muted-foreground">
          {input.length} chars
        </div>


        {/* Budget row */}
        <div className="mt-5 pt-1">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-base font-semibold text-foreground">
              Daily budget
              <HelpTooltip label="How daily budget works">
                Average spend per day. Busy days may cost a little more, never above your total
                budget. Pause any time.
              </HelpTooltip>
            </span>
            <span className="text-xs text-muted-foreground">
              {budget > 0
                ? `₹${(budget * 30).toLocaleString("en-IN")} / month max`
                : "Pick a budget"}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {budgetPresets.map((b) => (
              <button
                key={b}
                onClick={() => {
                  setBudget(b);
                  setCustomBudget(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
 !customBudget && budget === b
 ? "border-transparent bg-primary-soft text-foreground"
 : "border-border bg-background text-foreground hover:border-foreground"
 }`}
              >
                {!customBudget && budget === b && <Check className="h-3.5 w-3.5 text-foreground" />}
                ₹{b.toLocaleString("en-IN")}/day
              </button>
            ))}
            {customBudget ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-4 py-2 text-sm">
                <IndianRupee className="h-3.5 w-3.5 text-foreground" />
                <input
                  type="number"
                  autoFocus
                  value={budget || ""}
                  onChange={(e) => setBudget(Number(e.target.value) || 0)}
                  className="w-20 bg-transparent text-base font-semibold text-foreground focus:outline-none sm:text-sm"
                />
                <span className="text-xs text-muted-foreground">/day</span>
              </div>
            ) : (
              <button
                onClick={() => setCustomBudget(true)}
                className="rounded-full border border-dashed border-border bg-background px-4 py-2 text-sm font-medium text-muted-foreground hover:border-foreground hover:text-foreground"
              >
                Custom
              </button>
            )}
          </div>
        </div>

        {/* Goal selector */}
        <div className="mt-5 pt-1">
          <div className="mb-2.5 text-base font-semibold text-foreground">
            Goal
          </div>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button
                key={g.key}
                onClick={() => setGoal(g.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
 goal === g.key
 ? "border-transparent bg-primary-soft text-foreground"
 : "border-border bg-background text-foreground hover:border-foreground"
 }`}
              >
                {goal === g.key && <Check className="h-3.5 w-3.5 text-foreground" />}
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Campaign type + bidding strategy — derived from your goal, view only. */}
        {goal && (
          <div className="mt-4 rounded-xl bg-primary-soft/50 p-3.5">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
              <p className="text-sm leading-relaxed text-foreground">
                This creates a{" "}
                <span className="font-semibold">{CAMPAIGN_TYPES[resolvedType].name}</span> campaign.
              </p>
            </div>
          </div>
        )}

        {/* Performance Max — optional bidding targets */}
        {goal && resolvedType === "PERFORMANCE_MAX" && (
          <div className="mt-5 pt-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-base font-semibold text-foreground">
                Performance Max targets
                <HelpTooltip label="Optional bidding targets">
                  Leave blank to let Google optimise, or cap the cost per conversion (CPA) or set a
                  return per ₹1 (ROAS).
                </HelpTooltip>
              </span>
              <span className="text-xs text-muted-foreground">Optional</span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <label className="rounded-xl border border-border bg-background p-2.5">
                <span className="text-xs font-medium text-foreground">Target CPA</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Max per conversion
                </span>
                <span className="mt-1.5 flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5">
                  <IndianRupee className="h-3 w-3 text-muted-foreground" />
                  <input
                    type="number"
                    value={targetCpa}
                    onChange={(e) => setTargetCpa(e.target.value)}
                    placeholder="250"
                    className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                </span>
              </label>
              <label className="rounded-xl border border-border bg-background p-2.5">
                <span className="text-xs font-medium text-foreground">Target ROAS</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Return per ₹1 spent
                </span>
                <span className="mt-1.5 flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5">
                  <input
                    type="number"
                    value={targetRoas}
                    onChange={(e) => setTargetRoas(e.target.value)}
                    placeholder="4"
                    className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <span className="text-xs text-muted-foreground">×</span>
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Follow-up details this goal needs */}
        {followUps.length > 0 && (
          <div className="mt-5 space-y-3 pt-1">
            <div className="text-base font-semibold text-foreground">
              We still need
            </div>
            {followUps.map((k) => {
              const meta = followUpMeta[k];
              const Icon = meta.icon;
              return (
                <div key={k} className="rounded-xl border border-border bg-background p-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Icon className="h-3.5 w-3.5 text-foreground" />
                    {meta.label}
                    {meta.required ? (
                      <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 text-xs font-semibold text-destructive">
                        Required
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                        Optional
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{meta.hint}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <input
                      value={details[k]}
                      onChange={(e) => setDetails((d) => ({ ...d, [k]: e.target.value }))}
                      placeholder={meta.placeholder}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>
              );
            })}

          </div>
        )}

        {/* Landing page — every campaign type needs a destination */}
        {goal && (
          <div className="mt-5 pt-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-base font-semibold text-foreground">
                Landing page
                <HelpTooltip label="Where your ad sends people">
                  Where people go when they tap your ad.
                </HelpTooltip>
              </span>
              {!destUrl.trim() && (
                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                  Required
                </span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-1 items-start gap-2 sm:grid-cols-[180px_1fr]">
              <Select value={destKind} onValueChange={(v) => setDestKind(v as DestinationKind)}>
                <SelectTrigger className="h-11 w-full rounded-lg sm:h-[34px] border-border bg-card text-xs text-foreground focus:ring-foreground/15 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
                  <SelectValue placeholder="Select destination" />
                </SelectTrigger>
                <SelectContent>
                  {DESTINATIONS.map((d) => {
                    const Icon = d.icon;
                    return (
                      <SelectItem
                        key={d.key}
                        value={d.key}
                        className="text-xs text-foreground"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {d.key === "whatsapp" ? <AdsBrandLogo brand="whatsapp" size={16} /> : <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
                          {d.label}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  value={destUrl}
                  onChange={(e) =>
                    setDestUrls((d) => ({ ...d, [destKind]: e.target.value }))
                  }
                  placeholder={destMeta.placeholder}
                  className={`min-w-0 flex-1 rounded-lg border bg-card px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:px-2.5 sm:py-1.5 sm:text-xs ${
 destError ? "border-destructive focus:border-destructive" : "border-border focus:border-ring"
 }`}
                />
                {destUrl.trim() && !destError && (
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(destUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1.5 text-xs font-medium text-foreground hover:border-foreground"
                  >
                    {copiedLink ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedLink ? "Copied" : "Copy"}
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{destMeta.hint}</p>
            {destError && (
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive">
                <AlertTriangle className="h-3 w-3" />
                {destError}
              </div>
            )}
          </div>
        )}



        {/* Duration selector */}
        <div className="mt-5 pt-1">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-base font-semibold text-foreground">
              Campaign duration
              <HelpTooltip label="Minimum duration recommended">
                Run at least 7 days so Google can learn who to target.
              </HelpTooltip>
            </span>
            <span className="text-xs text-muted-foreground">{computedDurationText}</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
              <Popover>
                <div className="grid w-full grid-cols-2 gap-2">
                  <div>
                    <div className="mb-1 text-xs font-medium text-foreground">Start date</div>
                    <PopoverTrigger asChild>
                      <button
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground transition hover:border-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50",
                          !startDate && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {startDate ? format(startDate, "d MMM yyyy") : "Pick a date"}
                      </button>
                    </PopoverTrigger>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-medium text-foreground">End date</div>
                    <PopoverTrigger asChild>
                      <button
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm font-medium text-foreground transition hover:border-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50",
                          !endDate && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        {endDate ? format(endDate, "d MMM yyyy") : "Pick a date"}
                      </button>
                    </PopoverTrigger>
                  </div>
                </div>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="range"
                    selected={{ from: startDate, to: endDate }}
                    onSelect={(range) => {
                      setStartDate(range?.from);
                      setEndDate(range?.to);
                    }}
                    numberOfMonths={isPhone ? 1 : 2}
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                    initialFocus
                    className="pointer-events-auto p-3"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>
      </div>

      {/* Prototype-only: recreate every failure state for engineering */}
{SHOW_DEV_NOTES ? (
      <div className="mt-5 rounded-xl border border-dashed border-border bg-surface/40 p-4">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5" /> Recreate failure states (developers only)
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Pick a state, then generate the campaign to see how it surfaces.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ERROR_MODES.map((m) => (
            <button
              key={m.key}
              onClick={() => setErrorMode(m.key)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
 errorMode === m.key
 ? "border-transparent bg-foreground text-background"
 : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground"
 }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
) : null}

      {/* Generate bar, pinned to the bottom of the page — on phones the hint
          sits above a full-width button, clear of the home indicator. */}
      <AppShellFooter>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="min-w-0 truncate text-center text-xs text-muted-foreground sm:text-left">
            {!hasPrompt
              ? "Describe your ad to continue"
              : !goal
                ? "Pick a goal to continue"
                : budget <= 0
                  ? "Set a daily budget to continue"
                  : missingRequired.length > 0
                    ? `Add your ${followUpMeta[missingRequired[0]].label.toLowerCase()} to continue`
                    : destError
                      ? destError
                      : "Ready to generate"}
          </span>
          <button
            onClick={() => onStart(input, budget, goal)}
            disabled={!canGo}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40 sm:h-auto sm:rounded-lg sm:py-2.5 sm:text-sm"
          >
            <Send className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> Generate campaign
          </button>
        </div>
      </AppShellFooter>
    </div>
  );
}

/* ============================================================
   PHASE 2 — Streaming
   ============================================================ */

function StreamingScreen({
  submitted,
  stepIndex,
  onEdit,
}: {
  submitted: string;
  stepIndex: number;
  onEdit: () => void;
}) {
  return (
    <div className="pt-2 pb-16 sm:pt-4">
      {/* User bubble */}
      <div className="flex justify-end">
        <div className="max-w-lg rounded-xl rounded-br-md bg-muted px-4 py-3 text-sm text-foreground">
          {submitted}
          <button
            onClick={onEdit}
            className="ml-2 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Edit
          </button>
        </div>
      </div>

      {/* Assistant response */}
      <div className="mt-4 flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-mint">
          <Sparkles className="h-4 w-4 text-foreground" strokeWidth={2.4} />
        </div>
        <div className="flex-1">
          <div className="text-xs font-semibold text-foreground">Market Agent</div>
          <div className="mt-1.5 space-y-1.5">
            {streamSteps.map((s, i) => {
              const state = i < stepIndex ? "done" : i === stepIndex ? "active" : "pending";
              const Icon = s.icon;
              return (
                <div key={s.key} className="flex items-center gap-2.5 text-sm">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg transition ${
 state === "done"
 ? "bg-primary-soft text-foreground"
 : state === "active"
 ? "bg-foreground text-background"
 : "bg-muted text-muted-foreground"
 }`}
                  >
                    {state === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : state === "active" ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Icon className="h-3 w-3" />
                    )}
                  </span>
                  <span className={state === "pending" ? "text-muted-foreground" : "text-foreground"}>
                    {s.label}
                    {state === "active" && "…"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function GenerationErrorScreen({
  kind,
  submitted,
  onRetry,
  onEdit,
}: {
  kind: "timeout" | "notfound";
  submitted: string;
  onRetry: () => void;
  onEdit: () => void;
}) {
  const copy = generationErrorCopy[kind];
  return (
    <div className="pt-2 pb-16 sm:pt-4">
      <div className="flex justify-end">
        <div className="max-w-lg rounded-xl rounded-br-md bg-muted px-4 py-3 text-sm text-foreground">
          {submitted}
        </div>
      </div>

      <div className="mt-4 flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
          <AlertTriangle className="h-4 w-4 text-destructive" />
        </div>
        <div className="flex-1">
          <div className="text-xs font-semibold text-foreground">Market Agent</div>
          <div className="mt-1.5 rounded-xl bg-destructive/5 p-4">
            <div className="text-sm font-semibold text-destructive">{copy.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-foreground">{copy.body}</p>
            <div className="mt-3 rounded-lg bg-background/70 px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
              {copy.code}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <RefreshCw className="h-3 w-3" /> Try again
              </button>
              <button
                onClick={onEdit}
                className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                Edit brief
              </button>
              {kind === "notfound" && (
                <button
                  onClick={() => {}}
                  className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Contact Support
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   PHASE 3 — Canvas (collapsible sections)
   ============================================================ */

type SectionKey = "type" | "targeting" | "keywords" | "copy" | "creative" | "estimate";

function CanvasScreen({
  submitted,
  initialBudget,
  initialType,
  initialGoal,
  onEdit,
  failure,
  reviewOpen,
  setReviewOpen,
}: {
  submitted: string;
  initialBudget: number;
  initialType: CampaignType;
  initialGoal: string;
  onEdit: () => void;
  failure: ErrorMode;
  reviewOpen: boolean;
  setReviewOpen: (v: boolean) => void;
}) {
  // Read-only from here on: set once from goal + prompt, never editable.
  const type: CampaignType = initialType;
  const strategy: BiddingStrategy = resolveBiddingStrategy(initialType, initialGoal);
  const [budget, setBudget] = useState(initialBudget);
  const [radius, setRadius] = useState(5);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([stores[0].id]);
  const [copyGen, setCopyGen] = useState(0);
  const [imageGen, setImageGen] = useState(0);
  const [imageError, setImageError] = useState(failure === "image-full");
  const [imageRetrying, setImageRetrying] = useState(false);
  const [videoGen, setVideoGen] = useState(0);
  // Explicit generation failure states (developer-simulated in the prototype).
  const [videoError, setVideoError] = useState(failure === "video-full");
  const [videoRetrying, setVideoRetrying] = useState(false);
  const [copyError, setCopyError] = useState(failure === "copy-failed");
  const [copyRetrying, setCopyRetrying] = useState(false);
  const [previewError, setPreviewError] = useState(failure === "preview-failed");
  const [imagePartial, setImagePartial] = useState(failure === "image-partial");
  const [videoPartial, setVideoPartial] = useState(failure === "video-partial");
  // Generation loaders — creatives take a few seconds to come back from the model.
  const [copyLoading, setCopyLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const [videoLoading, setVideoLoading] = useState(true);
  // Progressive reveal: static campaign details land first, then copy, then media.
  const [shellLoading, setShellLoading] = useState(true);
  useEffect(() => {
    const t0 = setTimeout(() => setShellLoading(false), 600);
    const t1 = setTimeout(() => setCopyLoading(false), 1400);
    const t2 = setTimeout(() => setImageLoading(false), 2100);
    const t3 = setTimeout(() => setVideoLoading(false), 2800);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);
  // Per-asset regeneration: overrides keep the same id so selection is preserved.
  const [copyOverrides, setCopyOverrides] = useState<Record<string, AdCopyVariant>>({});
  const [imageOverrides, setImageOverrides] = useState<Record<string, CreativeVariant>>({});
  const [videoOverrides, setVideoOverrides] = useState<Record<string, CreativeVariant>>({});
  const [regenCounts, setRegenCounts] = useState<Record<string, number>>({});
  const [regenTarget, setRegenTarget] = useState<{ kind: RegenKind; id: string } | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [creativesFinal, setCreativesFinal] = useState(false);
  const [editBriefOpen, setEditBriefOpen] = useState(false);
  const [brief, setBrief] = useState({
    landingUrl: live.landingUrl,
    days: live.days,
    targetCpa: "",
    targetRoas: "",
  });
  const openEditBrief = () => setEditBriefOpen(true);
  const copyVariants = useMemo(
    () => generateCopyVariants(copyGen).map((c) => copyOverrides[c.id] ?? c),
    [copyGen, copyOverrides],
  );
  const imageCreatives = useMemo(
    () => generateImageCreatives(imageGen).map((c) => imageOverrides[c.id] ?? c),
    [imageGen, imageOverrides],
  );
  const videoCreatives = useMemo(
    () => generateVideoCreatives(videoGen).map((c) => videoOverrides[c.id] ?? c),
    [videoGen, videoOverrides],
  );
  const regenLeft = (id: string) => MAX_REGENERATIONS - (regenCounts[id] ?? 0);
  const runRegen = () => {
    if (!regenTarget) return;
    const { kind, id } = regenTarget;
    const n = (regenCounts[id] ?? 0) + 1;
    setRegenTarget(null);
    setCreativesFinal(false);
    setRegeneratingId(id);
    setTimeout(
      () => {
        if (kind === "copy") {
          const cur = copyVariants.find((c) => c.id === id);
          if (cur) setCopyOverrides((o) => ({ ...o, [id]: regenerateCopy(cur, n) }));
        } else if (kind === "image") {
          const cur = imageCreatives.find((c) => c.id === id);
          if (cur) setImageOverrides((o) => ({ ...o, [id]: regenerateCreative(cur, n) }));
        } else {
          const cur = videoCreatives.find((c) => c.id === id);
          if (cur) setVideoOverrides((o) => ({ ...o, [id]: regenerateCreative(cur, n) }));
        }
        setRegenCounts((c) => ({ ...c, [id]: n }));
        setRegeneratingId(null);
      },
      kind === "video" ? 2200 : kind === "image" ? 1500 : 900,
    );
  };

  // Preview focus (single) + chosen set (up to 3 per creative type)
  const [selectedCopyId, setSelectedCopyId] = useState(copyVariants[0].id);
  const [selectedImageId, setSelectedImageId] = useState(imageCreatives[0].id);
  const [selectedVideoId, setSelectedVideoId] = useState(videoCreatives[0].id);
  const [chosenCopyIds, setChosenCopyIds] = useState<string[]>(() =>
    generateCopyVariants(0)
      .slice(0, 3)
      .map((c) => c.id),
  );
  const [chosenImageIds, setChosenImageIds] = useState<string[]>(() =>
    generateImageCreatives(0)
      .slice(0, 3)
      .map((c) => c.id),
  );
  const [chosenVideoIds, setChosenVideoIds] = useState<string[]>(() =>
    generateVideoCreatives(0)
      .slice(0, 3)
      .map((c) => c.id),
  );
  const makeToggle =
    (chosen: string[], setChosen: (v: string[]) => void, setPreview: (id: string) => void) =>
    (id: string) => {
      setCreativesFinal(false);
      setPreview(id);
      if (chosen.includes(id)) {
        if (chosen.length === 1) return; // keep at least one
        setChosen(chosen.filter((x) => x !== id));
      } else if (chosen.length < MAX_SELECTED_CREATIVES) {
        setChosen([...chosen, id]);
      }
    };
  const toggleCopy = makeToggle(chosenCopyIds, setChosenCopyIds, setSelectedCopyId);
  const toggleImage = makeToggle(chosenImageIds, setChosenImageIds, setSelectedImageId);
  const toggleVideo = makeToggle(chosenVideoIds, setChosenVideoIds, setSelectedVideoId);

  const [keywords, setKeywords] = useState<Keyword[]>(() =>
    [
      ...live.keywords.EXACT.slice(0, 2),
      ...live.keywords.PHRASE.slice(0, 2),
      ...live.keywords.BROAD.slice(0, 1),
    ].slice(0, 5),
  );
  const [keywordInput, setKeywordInput] = useState("");
  const [editingKeyword, setEditingKeyword] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const MAX_KEYWORDS = 5;
  const [negatives, setNegatives] = useState<string[]>(["free", "jobs", "recipe"]);
  const [negativeInput, setNegativeInput] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  // Recording mode (Ctrl + .): walk the generated campaign to publish.
  const demoNavigate = useNavigate();
  const canvasDemoStepRef = useRef(0);
  useDemoKeys(() => {
    const step = canvasDemoStepRef.current;
    canvasDemoStepRef.current = step + 1;
    if (step === 0 && copyVariants[1]) setSelectedCopyId(copyVariants[1].id);
    else if (step === 1) setPreviewDevice("mobile");
    else if (step === 2) setPreviewDevice("desktop");
    else if (step === 3) setCreativesFinal(true);
    else if (step === 4) setReviewOpen(true);
    else if (step === 5) demoNavigate({ to: "/campaigns", search: { published: live.id } });
  });
  const [pmaxSurface, setPmaxSurface] = useState<"search" | "display" | "youtube">("search");
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    type: false,
    targeting: false,
    keywords: false,
    copy: false,
    creative: false,
    estimate: false,
  });

  const cfg = CAMPAIGN_TYPES[type];
  const copy = copyVariants.find((c) => c.id === selectedCopyId) ?? copyVariants[0];
  const supportsVideo = cfg.creativeKinds.includes("video");
  // Which surface the preview (and therefore the variation rail) is showing
  const activeSurface: "search" | "display" | "youtube" =
    cfg.previewSurface === "pmax" ? pmaxSurface : "search";
  const imageCreative = imageCreatives.find((c) => c.id === selectedImageId) ?? imageCreatives[0];
  const videoCreative = videoCreatives.find((c) => c.id === selectedVideoId) ?? videoCreatives[0];
  const creative = activeSurface === "youtube" ? videoCreative : imageCreative;
  const primaryStore = stores.find((s) => s.id === selectedStoreIds[0]) ?? stores[0];
  const totalKeywords = keywords.length;
  const walletBalance = 4820;
  const previewQuery = live.previewQuery;

  const toggle = (k: SectionKey) => setOpen((o) => ({ ...o, [k]: !o[k] }));

  return (
    <div className="pt-2 pb-8 sm:pt-4">
      <RegenFeedbackDialog
        target={regenTarget}
        left={regenTarget ? regenLeft(regenTarget.id) : 0}
        onClose={() => setRegenTarget(null)}
        onSubmit={runRegen}
      />
      <EditBriefDialog
        open={editBriefOpen}
        onClose={() => setEditBriefOpen(false)}
        prompt={submitted}
        goalLabel={GOALS.find((g) => g.key === initialGoal)?.label ?? "—"}
        strategyLabel={bidStrategyLabel[strategy]}
        isPmax={type === "PERFORMANCE_MAX"}
        budget={budget}
        brief={brief}
        onSave={(b, next) => {
          setBudget(b);
          setBrief(next);
          setEditBriefOpen(false);
        }}
      />
      {/* Original prompt bubble */}
      <div className="flex justify-end">
        <div className="max-w-lg rounded-xl rounded-br-md bg-muted px-3.5 py-2 text-xs text-foreground">
          {submitted}
          <button
            onClick={openEditBrief}
            className="ml-2 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Edit brief
          </button>
        </div>

      </div>

      {/* Assistant summary */}
      <div className="mt-3 flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-mint">
          <Sparkles className="h-4 w-4 text-foreground" strokeWidth={2.4} />
        </div>
        <div className="flex-1 text-sm text-foreground">
          <p>
            Here's your draft <span className="font-semibold">{cfg.name}</span> campaign. Edit
            anything below before you publish.
          </p>
        </div>
      </div>

      {/* Collapsible sections */}
      <div className="mt-4 space-y-3">
        {/* Targeting, budget & keywords */}
        <Collapsible
          icon={MapPin}
          title="Targeting, budget & keywords"
          summary={`${selectedStoreIds.length === stores.length && stores.length > 1 ? "All stores" : primaryStore.name} · ${radius} km · ₹${budget}/day${cfg.hasKeywords ? ` · ${totalKeywords} keywords` : ""}`}
          open={open.targeting}
          onToggle={() => toggle("targeting")}
        >
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  Store{selectedStoreIds.length > 1 ? "s" : ""}
                </span>
                <button
                  onClick={() =>
                    setSelectedStoreIds(
                      selectedStoreIds.length === stores.length
                        ? [stores[0].id]
                        : stores.map((s) => s.id),
                    )
                  }
                  className="text-xs font-medium text-foreground hover:underline"
                >
                  {stores.length > 1
                    ? selectedStoreIds.length === stores.length
                      ? "Just one"
                      : `All ${stores.length}`
                    : null}
                </button>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-left"
                  >
                    <span className="truncate text-xs font-semibold text-foreground">
                      {selectedStoreIds.length === stores.length && stores.length > 1
                        ? `All ${stores.length} stores`
                        : selectedStoreIds
                            .map((id) => stores.find((s) => s.id === id)?.name)
                            .join(", ")}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" sideOffset={6} className="w-[320px] p-1.5">
                  <div className="max-h-72 overflow-y-auto">
                    {stores.map((s) => {
                      const on = selectedStoreIds.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg p-2.5 text-left transition hover:bg-surface ${
 on ? "bg-surface" : ""
 }`}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              setSelectedStoreIds((prev) => {
                                if (prev.includes(s.id))
                                  return prev.length > 1
                                    ? prev.filter((x) => x !== s.id)
                                    : prev;
                                return [...prev, s.id];
                              })
                            }
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-foreground">
                              {s.name}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {s.address}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <span>Radius</span>
                <span className="normal-case font-semibold text-foreground">{radius} km</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full accent-[hsl(var(--primary))]"
              />
            </div>

            {cfg.hasKeywords && (
              <div className="space-y-3 pt-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  <Search className="h-3 w-3" /> Keywords &amp; negatives
                </div>
                <KeywordsPanel
                  keywords={keywords}
                  max={MAX_KEYWORDS}
                  editingKeyword={editingKeyword}
                  editingValue={editingValue}
                  keywordInput={keywordInput}
                  onInputChange={setKeywordInput}
                  onAdd={(text) => {
                    const v = text.trim().toLowerCase();
                    if (!v || keywords.some((k) => k.text === v) || keywords.length >= MAX_KEYWORDS)
                      return;
                    const pool = [
                      ...live.keywords.EXACT,
                      ...live.keywords.PHRASE,
                      ...live.keywords.BROAD,
                    ];
                    const match = pool.find((k) => k.text === v);
                    setKeywords((prev) => [
                      ...prev,
                      match ?? { text: v, matchType: "BROAD", volume: 500, cpc: 15 },
                    ]);
                    setKeywordInput("");
                  }}
                  onRemove={(text) => setKeywords((prev) => prev.filter((k) => k.text !== text))}
                  onStartEdit={(text) => {
                    setEditingKeyword(text);
                    setEditingValue(text);
                  }}
                  onEditChange={setEditingValue}
                  onSaveEdit={() => {
                    const v = editingValue.trim().toLowerCase();
                    if (!v || !editingKeyword) {
                      setEditingKeyword(null);
                      return;
                    }
                    setKeywords((prev) =>
                      prev.map((k) => (k.text === editingKeyword ? { ...k, text: v } : k)),
                    );
                    setEditingKeyword(null);
                  }}
                  onCancelEdit={() => setEditingKeyword(null)}
                  suggestions={[
                    ...live.keywords.EXACT,
                    ...live.keywords.PHRASE,
                    ...live.keywords.BROAD,
                  ]
                    .filter((s) => !keywords.some((k) => k.text === s.text))
                    .slice(0, 4)}
                  onAddSuggestion={(kw) => {
                    if (keywords.length >= MAX_KEYWORDS) return;
                    setKeywords((prev) => [...prev, kw]);
                  }}
                />

                <div className="rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center justify-between text-sm font-semibold text-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="h-3.5 w-3.5 text-destructive" /> Negative keywords
                    </span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-xs">
                      {negatives.length}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {negatives.map((n) => (
                      <span
                        key={n}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs text-foreground"
                      >
                        −{n}
                        <button
                          onClick={() => setNegatives((prev) => prev.filter((x) => x !== n))}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const v = negativeInput.trim().toLowerCase();
                        if (v && !negatives.includes(v)) setNegatives((prev) => [...prev, v]);
                        setNegativeInput("");
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-border bg-background px-2 py-0.5"
                    >
                      <Plus className="h-2.5 w-2.5 text-muted-foreground" />
                      <input
                        value={negativeInput}
                        onChange={(e) => setNegativeInput(e.target.value)}
                        placeholder="Add"
                        className="w-16 bg-transparent px-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                    </form>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    <Sparkles className="h-2.5 w-2.5 text-foreground" /> AI:
                    {suggestedNegatives
                      .filter((s) => !negatives.includes(s))
                      .map((s) => (
                        <button
                          key={s}
                          onClick={() => setNegatives((prev) => [...prev, s])}
                          className="rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-foreground hover:border-foreground"
                        >
                          + {s}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Collapsible>

        {/* Live preview + variations — everything for tweaking the ad lives here */}
        <div className="mt-5 rounded-xl border border-border bg-card">
          <div className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <div className="text-sm font-semibold text-foreground">Ad preview &amp; variations</div>
              <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {cfg.name} campaign
              </span>
            </div>
            {/* Phones always preview the phone ad, so no device switch. */}
            <div className="hidden self-start rounded-lg border border-border bg-background p-0.5 sm:inline-flex sm:self-auto">
              <button
                onClick={() => setPreviewDevice("desktop")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
 previewDevice === "desktop"
 ? "bg-foreground text-background"
 : "text-muted-foreground"
 }`}
              >
                <Monitor className="h-3 w-3" /> Desktop
              </button>
              <button
                onClick={() => setPreviewDevice("mobile")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
 previewDevice === "mobile"
 ? "bg-foreground text-background"
 : "text-muted-foreground"
 }`}
              >
                <Smartphone className="h-3 w-3" /> Mobile
              </button>
            </div>
          </div>

          {/* Split view — variations rail on the left, live preview pinned on the
              right. Phones put the preview first with swipeable variations
              under it, so a tap and its result stay on one screen. */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: variation rail — scoped to the surface showing on the right */}
            <div className="min-w-0 border-border bg-surface/40 p-4 lg:col-span-5 lg:border-r">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {activeSurface === "youtube" ? (
                  <>
                    <AdsBrandLogo brand="youtube" size={16} /> YouTube variations
                  </>
                ) : activeSurface === "display" ? (
                  <>
                    <ImageIcon className="h-3 w-3" /> Display variations
                  </>
                ) : (
                  <>
                    <AdsBrandLogo brand="google" size={16} /> Search variations
                  </>
                )}
              </div>

              {/* Videos — YouTube surface */}
              {activeSurface === "youtube" && supportsVideo && (
                <>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      <Video className="h-3 w-3" /> Videos · {chosenVideoIds.length} of{" "}
                      {MAX_SELECTED_CREATIVES} selected
                    </div>
                  </div>
                  {videoLoading && !videoError ? (
                    <GeneratingState
                      label="Generating videos…"
                      count={4}
                    />
                  ) : videoError ? (
                    <GenerationFailure
                      title="Video generation failed"
                      body="Couldn't generate videos. Try again."
                      code="422 · video_generation_failed · request_id vid_7a30de"
                      retrying={videoRetrying}
                      onEdit={openEditBrief}
                      onRetry={() => {
                        setVideoRetrying(true);
                        setTimeout(() => {
                          const next = generateVideoCreatives(videoGen + 1);
                          setVideoGen((g) => g + 1);
                          setSelectedVideoId(next[0].id);
                          setChosenVideoIds(next.slice(0, MAX_SELECTED_CREATIVES).map((c) => c.id));
                          setVideoRetrying(false);
                          setVideoError(false);
                        }, 1200);
                      }}
                    />
                  ) : (
                    <>
                      {videoPartial && (
                        <PartialFailureNote
                          failed={2}
                          total={videoCreatives.length + 2}
                          kind="videos"
                          onRetry={() => setVideoPartial(false)}
                        />
                      )}
                      <p className="mb-2.5 text-xs text-muted-foreground">
                        {videoCreatives.length} generated — pick up to {MAX_SELECTED_CREATIVES} to
                        run.<span className="lg:hidden"> Swipe to see them all.</span>
                        <span className="hidden lg:inline"> Tap one to preview it.</span>
                      </p>
                      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:w-[46%] [&>*]:shrink-0 [&>*]:snap-start lg:[&>*]:w-auto">
                        {videoPartial && (
                          <>
                            <FailedCreativeTile />
                            <FailedCreativeTile />
                          </>
                        )}
                        {videoCreatives.map((c) => (
                          <CreativeCard
                            key={c.id}
                            creative={c}
                            selected={chosenVideoIds.includes(c.id)}
                            previewing={c.id === selectedVideoId}
                            disabled={
                              !chosenVideoIds.includes(c.id) &&
                              chosenVideoIds.length >= MAX_SELECTED_CREATIVES
                            }
                            onSelect={() => toggleVideo(c.id)}
                            regenLeft={regenLeft(c.id)}
                            regenerating={regeneratingId === c.id}
                            onRegenerate={() => setRegenTarget({ kind: "video", id: c.id })}
                          />
                        ))}
                      </div>
                    </>
                  )}

                </>
              )}

              {/* Images — Display surface */}
              {activeSurface === "display" && (
                <>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      <ImageIcon className="h-3 w-3" /> Images · {chosenImageIds.length} of{" "}
                      {MAX_SELECTED_CREATIVES} selected
                    </div>
                  </div>
                  {imageLoading && !imageError ? (
                    <GeneratingState label="Generating images…" count={4} />
                  ) : imageError ? (
                    <GenerationFailure
                      title="Image generation failed"
                      body="Couldn't generate images. Try again."
                      code="422 · image_generation_failed · request_id img_5c91ab"
                      retrying={imageRetrying}
                      onEdit={openEditBrief}
                      onRetry={() => {
                        setImageRetrying(true);
                        setTimeout(() => {
                          const next = generateImageCreatives(imageGen + 1);
                          setImageGen((g) => g + 1);
                          setSelectedImageId(next[0].id);
                          setChosenImageIds(next.slice(0, MAX_SELECTED_CREATIVES).map((c) => c.id));
                          setImageRetrying(false);
                          setImageError(false);
                        }, 1100);
                      }}
                    />
                  ) : (
                    <>
                      {imagePartial && (
                        <PartialFailureNote
                          failed={2}
                          total={imageCreatives.length + 2}
                          kind="images"
                          onRetry={() => setImagePartial(false)}
                        />
                      )}
                      <p className="mb-2.5 text-xs text-muted-foreground">
                        {imageCreatives.length} generated — pick up to {MAX_SELECTED_CREATIVES} to
                        run.<span className="lg:hidden"> Swipe to see them all.</span>
                        <span className="hidden lg:inline"> Tap one to preview it.</span>
                      </p>
                      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:w-[46%] [&>*]:shrink-0 [&>*]:snap-start lg:[&>*]:w-auto">
                        {imagePartial && (
                          <>
                            <FailedCreativeTile />
                            <FailedCreativeTile />
                          </>
                        )}
                        {imageCreatives.map((c) => (
                          <CreativeCard
                            key={c.id}
                            creative={c}
                            selected={chosenImageIds.includes(c.id)}
                            previewing={c.id === selectedImageId}
                            disabled={
                              !chosenImageIds.includes(c.id) &&
                              chosenImageIds.length >= MAX_SELECTED_CREATIVES
                            }
                            onSelect={() => toggleImage(c.id)}
                            regenLeft={regenLeft(c.id)}
                            regenerating={regeneratingId === c.id}
                            onRegenerate={() => setRegenTarget({ kind: "image", id: c.id })}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* Ad copy — every surface */}
              <div
                className={`${activeSurface === "search" ? "" : "mt-5"} mb-2.5 flex items-center justify-between gap-2`}
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  <FileText className="h-3 w-3" /> Ad copy · {chosenCopyIds.length} of{" "}
                  {MAX_SELECTED_CREATIVES} selected
                </div>
              </div>
              {copyLoading && !copyError ? (
                <GeneratingState label="Writing ad copy…" count={3} variant="row" />
              ) : copyError ? (
                <GenerationFailure
                  title="Ad copy generation failed"
                  body="Couldn't write ad copy. Try again."
                  code="422 · copy_generation_failed · request_id cpy_2f88b1"
                  retrying={copyRetrying}
                  onEdit={openEditBrief}
                  onRetry={() => {
                    setCopyRetrying(true);
                    setTimeout(() => {
                      const next = generateCopyVariants(copyGen + 1);
                      setCopyGen((g) => g + 1);
                      setSelectedCopyId(next[0].id);
                      setChosenCopyIds(next.slice(0, MAX_SELECTED_CREATIVES).map((c) => c.id));
                      setCopyRetrying(false);
                      setCopyError(false);
                    }, 1200);
                  }}
                />
              ) : (
                <>
                  <p className="mb-3 text-xs text-muted-foreground">
                    {copyVariants.length} generated — pick up to {MAX_SELECTED_CREATIVES} to run.
                    <span className="lg:hidden"> Swipe to see them all.</span>
                    <span className="hidden lg:inline"> Tap one to preview it.</span>
                  </p>
                  <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-stretch gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:block lg:space-y-2.5 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden [&>*]:w-[82%] [&>*]:shrink-0 [&>*]:snap-start lg:[&>*]:w-full">
                    {copyVariants.map((c, idx) => (
                      <CopyVariantCard
                        key={c.id}
                        variant={c}
                        index={idx + 1}
                        selected={chosenCopyIds.includes(c.id)}
                        previewing={c.id === selectedCopyId}
                        disabled={
                          !chosenCopyIds.includes(c.id) &&
                          chosenCopyIds.length >= MAX_SELECTED_CREATIVES
                        }
                        onSelect={() => toggleCopy(c.id)}
                        regenLeft={regenLeft(c.id)}
                        regenerating={regeneratingId === c.id}
                        onRegenerate={() => setRegenTarget({ kind: "copy", id: c.id })}
                      />
                    ))}
                  </div>
                </>
              )}

            </div>

            {/* Right: live preview */}
            <div className="order-first min-w-0 border-b border-border p-4 lg:order-none lg:col-span-7 lg:border-b-0">
              <div className="lg:sticky lg:top-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    Live preview
                  </div>
                  {cfg.previewSurface === "pmax" && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { key: "search", label: "Search", icon: Search },
                          { key: "display", label: "Display", icon: ImageIcon },
                          { key: "youtube", label: "YouTube video", icon: Video },
                        ] as const
                      ).map((s) => (
                        <button
                          key={s.key}
                          onClick={() => setPmaxSurface(s.key)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
 pmaxSurface === s.key
 ? "bg-foreground text-background"
 : "border border-border bg-background text-foreground hover:border-foreground"
 }`}
                        >
                          <AdsPlacementLogo name={s.label} size={14} /> {s.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`mx-auto ${previewDevice === "mobile" ? "max-w-sm" : "max-w-xl"}`}>
                  {previewError ? (
                    <GenerationFailure
                      title="Preview failed to generate"
                      body="Couldn't load the preview. Your details are saved."
                      code="500 · preview_render_failed · request_id prv_9d41fc"
                      onEdit={openEditBrief}
                      onRetry={() => setPreviewError(false)}
                    />
                  ) : shellLoading ? (
                    <PreviewSkeleton stage="static" />
                  ) : copyLoading && !copyError ? (
                    <PreviewSkeleton stage="copy" />
                  ) : (activeSurface === "youtube" ? videoLoading : imageLoading) &&
                    cfg.previewSurface !== "search" &&
                    !imageError &&
                    !videoError ? (
                    <PreviewSkeleton stage="media" />
                  ) : (
                    <>
                      {cfg.previewSurface === "search" && (
                        <SearchAdPreview query={previewQuery} copy={copy} business={business} />
                      )}
                      {cfg.previewSurface === "pmax" && (
                        <PmaxAdPreview
                          creative={creative}
                          copy={copy}
                          query={previewQuery}
                          business={business}
                          surface={pmaxSurface}
                        />
                      )}
                    </>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                    <Info className="h-3.5 w-3.5" /> Tap a variation to preview it
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Publish bar, pinned to the bottom of the page — phones get one
          button that confirms the creatives, then turns into Review & publish. */}
      <AppShellFooter>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {creativesFinal ? "Creatives confirmed" : "Confirm creatives to continue"}
            </span>
            <span className="mt-0.5 block sm:hidden">
              {chosenCopyIds.length} copy
              {cfg.creativeKinds.includes("image") ? ` · ${chosenImageIds.length} images` : ""}
              {supportsVideo ? ` · ${chosenVideoIds.length} videos` : ""}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant={creativesFinal ? "outline" : "secondary"}
              onClick={() => setCreativesFinal(true)}
              disabled={creativesFinal || copyLoading || imageLoading || (supportsVideo && videoLoading)}
              className="hidden sm:inline-flex"
            >
              <CheckCircle2 className="h-4 w-4" />
              {creativesFinal ? "Creatives confirmed" : "Confirm creatives"}
            </Button>
            <button className="hidden rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted sm:inline-flex">
              Save draft
            </button>
            {!creativesFinal && (
              <Button
                type="button"
                onClick={() => setCreativesFinal(true)}
                disabled={copyLoading || imageLoading || (supportsVideo && videoLoading)}
                className="h-11 rounded-xl px-4 text-sm sm:hidden"
              >
                <CheckCircle2 className="h-4 w-4" /> Confirm creatives
              </Button>
            )}
            <Button
              onClick={() => setReviewOpen(true)}
              disabled={!creativesFinal}
              size="sm"
              className={creativesFinal ? "h-11 rounded-xl px-4 text-sm sm:h-8 sm:rounded-lg sm:px-3" : "hidden sm:inline-flex"}
            >
              Review & publish <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </AppShellFooter>

      <ReviewPublishModal
        open={reviewOpen && creativesFinal}
        onClose={() => setReviewOpen(false)}
        type={type}
        strategy={strategy}
        goal={initialGoal}
        budget={budget}
        radius={radius}
        storeLabel={
          selectedStoreIds.length === stores.length && stores.length > 1
            ? `All ${stores.length} stores`
            : primaryStore.name
        }
        keywords={keywords}
        negatives={negatives}
        copy={copy}
        creative={creative}
        previewQuery={previewQuery}
        walletBalance={walletBalance}
      />
    </div>
  );
}

/* ============================================================
   PHASE 4 — Review & publish (read-only, near full-page modal)
   ============================================================ */

const SURFACES: Record<CampaignType, { name: string; detail: string }[]> = {
  SEARCH: [
    { name: "Google Search", detail: "Text ads above organic results for your keywords" },
    { name: "Search partners", detail: "Partner sites that show Google search results" },
  ],
  DEMAND_GEN: [
    { name: "YouTube & Shorts", detail: "In-stream and Shorts video placements" },
    { name: "Discover feed", detail: "Image ads in the Google Discover feed" },
    { name: "Gmail", detail: "Promotions tab placements in Gmail" },
  ],
  PERFORMANCE_MAX: [
    { name: "Google Search", detail: "Matched to relevant search themes" },
    { name: "Google Maps", detail: "Store visits and directions" },
    { name: "YouTube", detail: "Short video and image ads" },
    { name: "Display network", detail: "Banner placements across 2M+ sites and apps" },
    { name: "Gmail & Discover", detail: "Feed placements on Google-owned surfaces" },
  ],
};

function ReviewPublishModal({
  open,
  onClose,
  type,
  strategy,
  goal,
  budget,
  radius,
  storeLabel,
  keywords,
  negatives,
  copy,
  creative,
  previewQuery,
  walletBalance,
}: {
  open: boolean;
  onClose: () => void;
  type: CampaignType;
  strategy: BiddingStrategy;
  goal: string;
  budget: number;
  radius: number;
  storeLabel: string;
  keywords: Keyword[];
  negatives: string[];
  copy: AdCopyVariant;
  creative: CreativeVariant;
  previewQuery: string;
  walletBalance: number;
}) {
  const cfg = CAMPAIGN_TYPES[type];
  const surfaces = SURFACES[type];
  // A campaign can be created but will not go live if the Google Ads balance
  // can't cover at least one day of the daily budget.
  const insufficientBalance = walletBalance < budget;
  const [publishAttempted, setPublishAttempted] = useState(false);
  const blocked = insufficientBalance && publishAttempted;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent phone="fullscreen" className="max-w-none w-[96vw] h-[94vh] gap-0 overflow-hidden rounded-xl p-0 sm:w-[92vw] lg:max-w-5xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="min-w-0">
            <DialogTitle className="text-base font-semibold text-foreground">
              Review &amp; publish
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Go back to the draft to change anything.
            </DialogDescription>
          </div>
        </div>

        <div className="h-full overflow-y-auto px-4 py-5 pb-40 sm:px-5 sm:pb-28">
          <div className="mx-auto max-w-3xl space-y-5">
            {/* Publish blocked — insufficient Google Ads balance */}
            {blocked && (
              <div className="rounded-xl bg-destructive/5 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-destructive">
                      Not published — balance too low
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-foreground">
                      Your ₹{walletBalance.toLocaleString("en-IN")} balance doesn't cover a day at ₹
                      {budget.toLocaleString("en-IN")}/day. Your draft is saved — top up, then
                      publish.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <a
                        href="https://ads.google.com/aw/billing"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                      >
                        <AdsBrandLogo brand="google-ads" size={18} /> Go to Google Ads to top up <ExternalLink className="h-3 w-3" />
                      </a>
                      <span className="text-xs text-muted-foreground">
                        Balance updates a few minutes after top-up.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!blocked && insufficientBalance && (
              <div className="flex items-start gap-2.5 rounded-xl bg-warning/5 p-4">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <p className="text-xs leading-relaxed text-foreground">
                  <span className="font-semibold text-warning">Low balance.</span> ₹
                  {walletBalance.toLocaleString("en-IN")} won't cover a day at ₹
                  {budget.toLocaleString("en-IN")}/day. Top up in Google Ads to publish.
                </p>
              </div>
            )}

            {/* What happens next */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <Sparkles className="h-3 w-3 text-foreground" /> What happens after you publish
              </div>
              <ol className="space-y-3">
                {[
                  {
                    icon: Check,
                    title: "Google reviews your ad",
                    body: "Usually within a few hours. We'll tell you if anything needs changing.",
                  },
                  {
                    icon: TrendingUp,
                    title: "Results in about 3 days",
                    body: "Performance data needs a few days of delivery.",
                  },
                  {
                    icon: Wallet,
                    title: "Spend starts once it's live",
                    body: `About ₹${budget} a day, never above your total budget.`,
                  },
                ].map((s, i) => (
                  <li key={s.title} className="flex gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-foreground">
                      <s.icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">
                        {i + 1}. {s.title}
                      </div>
                      <div className="text-xs leading-relaxed text-muted-foreground">
                        {s.body}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Surfaces */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <Monitor className="h-3 w-3" /> Where your {cfg.name} ad will show
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {surfaces.map((s) => (
                  <div key={s.name} className="rounded-xl border border-border bg-surface p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground"><AdsPlacementLogo name={s.name} /> {s.name}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {s.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Campaign summary */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <FileText className="h-3 w-3" /> Campaign summary
              </div>
              <p className="mb-3 rounded-xl bg-primary-soft p-3 text-xs leading-relaxed text-foreground">
                {goalBiddingCopy[goal]}
              </p>
              <dl className="grid gap-2 sm:grid-cols-2">
                {[
                  ["Campaign type", cfg.name],
                  ["Goal", GOALS.find((g) => g.key === goal)?.label ?? "—"],
                  ["Bidding strategy", bidStrategyLabel[strategy]],
                  ["Locations", `${storeLabel} · ${radius} km radius`],
                  ["Daily budget", `₹${budget}/day`],
                  ...(cfg.hasKeywords
                    ? ([
                        ["Keywords", keywords.map((k) => k.text).join(", ") || "—"],
                        ["Negatives", negatives.map((n) => `−${n}`).join(", ") || "—"],
                      ] as [string, string][])
                    : []),
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-border bg-surface p-3">
                    <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                      {k}
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Final ad preview */}
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <ImageIcon className="h-3 w-3" /> Final ad preview
              </div>
              <div className="mx-auto max-w-2xl">
                {cfg.previewSurface === "search" && (
                  <SearchAdPreview query={previewQuery} copy={copy} business={business} />
                )}
                {cfg.previewSurface === "pmax" && (
                  <PmaxAdPreview
                    creative={creative}
                    copy={copy}
                    query={previewQuery}
                    business={business}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 border-t border-border bg-card/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:pb-3">
          <span className="text-center text-xs text-muted-foreground sm:text-left">
            {blocked
              ? "Top up your Google Ads balance to publish."
              : null}
          </span>
          <div className="flex shrink-0 items-center gap-2 [&>*]:h-11 [&>*]:flex-1 [&>*]:justify-center [&>*]:text-sm sm:[&>*]:h-auto sm:[&>*]:flex-none sm:[&>*]:text-xs">
            <button
              onClick={onClose}
              className="inline-flex items-center rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
            >
              Back to draft
            </button>
            {insufficientBalance ? (
              <button
                onClick={() => setPublishAttempted(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Publish campaign <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <Link
                to="/campaigns"
                search={{ published: live.id }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Publish campaign <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================
   Shared pieces
   ============================================================ */

function Collapsible({
  icon: Icon,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-3.5 text-left transition hover:bg-muted/40 sm:p-4"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft">
          <Icon className="h-4 w-4 text-foreground" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{title}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{summary}</div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="border-t border-border p-3.5 animate-float-in sm:p-4">{children}</div>
      )}
    </div>
  );
}

function KeywordsPanel({
  keywords,
  max,
  editingKeyword,
  editingValue,
  keywordInput,
  onInputChange,
  onAdd,
  onRemove,
  onStartEdit,
  onEditChange,
  onSaveEdit,
  onCancelEdit,
  suggestions,
  onAddSuggestion,
}: {
  keywords: Keyword[];
  max: number;
  editingKeyword: string | null;
  editingValue: string;
  keywordInput: string;
  onInputChange: (v: string) => void;
  onAdd: (text: string) => void;
  onRemove: (text: string) => void;
  onStartEdit: (text: string) => void;
  onEditChange: (v: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  suggestions: Keyword[];
  onAddSuggestion: (kw: Keyword) => void;
}) {
  const totalVol = keywords.reduce((s, k) => s + k.volume, 0);
  const avgCpc = keywords.length
    ? Math.round(keywords.reduce((s, k) => s + k.cpc, 0) / keywords.length)
    : 0;
  const atMax = keywords.length >= max;

  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-foreground">Keywords</div>
          <div className="text-xs text-muted-foreground">Up to {max} · add, edit or delete</div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          <span>
            {keywords.length}/{max}
          </span>
          <span>·</span>
          <span>{totalVol.toLocaleString("en-IN")} vol</span>
          <span>·</span>
          <span>₹{avgCpc}</span>
        </div>
      </div>

      <ul className="mt-2 space-y-1">
        {keywords.map((k) => (
          <li
            key={k.text}
            className="flex items-center justify-between gap-2 rounded-lg bg-background px-2 py-1.5 text-xs text-foreground"
          >
            {editingKeyword === k.text ? (
              <input
                autoFocus
                value={editingValue}
                onChange={(e) => onEditChange(e.target.value)}
                onBlur={onSaveEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSaveEdit();
                  if (e.key === "Escape") onCancelEdit();
                }}
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-foreground focus:outline-none"
              />
            ) : (
              <button
                onClick={() => onStartEdit(k.text)}
                className="min-w-0 flex-1 truncate text-left hover:text-foreground"
                title="Click to edit"
              >
                {k.text}
              </button>
            )}
            <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {k.volume >= 1000 ? `${(k.volume / 1000).toFixed(1)}k` : k.volume}
              </span>
              <span>·</span>
              <span>₹{k.cpc}</span>
              <button
                onClick={() => onRemove(k.text)}
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${k.text}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          </li>
        ))}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(keywordInput);
        }}
        className="mt-2 flex items-center gap-1.5 rounded-lg border border-dashed border-border bg-background/50 px-2 py-1.5"
      >
        <Plus className="h-3 w-3 text-muted-foreground" />
        <input
          value={keywordInput}
          onChange={(e) => onInputChange(e.target.value)}
          disabled={atMax}
          placeholder={atMax ? `Max ${max} keywords` : "Add a keyword"}
          className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={atMax || !keywordInput.trim()}
          className="rounded-md bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground disabled:opacity-40"
        >
          Add
        </button>
      </form>

      {!atMax && suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <Sparkles className="h-2.5 w-2.5 text-foreground" /> AI:
          {suggestions.map((s) => (
            <button
              key={s.text}
              onClick={() => onAddSuggestion(s)}
              className="rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-foreground hover:border-foreground"
            >
              + {s.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CopyVariantCard({
  variant,
  index,
  selected,
  previewing,
  disabled,
  onSelect,
  regenLeft = MAX_REGENERATIONS,
  regenerating,
  onRegenerate,
}: {
  variant: AdCopyVariant;
  index: number;
  selected: boolean;
  previewing?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  regenLeft?: number;
  regenerating?: boolean;
  onRegenerate?: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      className={`relative flex w-full cursor-pointer flex-col rounded-lg border p-3 text-left transition ${
 selected
 ? "border-transparent bg-primary-soft "
 : "border-border bg-surface hover:border-border"
 } ${previewing ? "ring-2 ring-foreground/15" : ""} ${disabled && !selected ? "opacity-50" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Variation {index}
        </div>
        <div className="flex items-center gap-1">
          {previewing && (
            <span className="rounded-full border border-border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-foreground">
              Previewing
            </span>
          )}
          {selected && (
            <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-background">
              Selected
            </span>
          )}
        </div>
      </div>
      <div className="mt-2 text-xs font-semibold text-foreground">{variant.headlines[0]}</div>
      <p className="mt-2 border-t border-border/50 pt-2 text-xs leading-relaxed text-muted-foreground">
        {variant.descriptions[0]}
      </p>
      {onRegenerate && (
        <div className="mt-2 flex items-center justify-end">
          <RegenButton left={regenLeft} busy={regenerating} onClick={onRegenerate} />
        </div>
      )}
      {regenerating && <RegenOverlay />}
    </div>
  );
}

function CreativeCard({
  creative,
  selected,
  previewing,
  disabled,
  onSelect,
  regenLeft = MAX_REGENERATIONS,
  regenerating,
  onRegenerate,
}: {
  creative: CreativeVariant;
  selected: boolean;
  previewing?: boolean;
  disabled?: boolean;
  onSelect: () => void;
  regenLeft?: number;
  regenerating?: boolean;
  onRegenerate?: () => void;
}) {
  const aspectClass: Record<CreativeVariant["aspect"], string> = {
    "1:1": "aspect-square",
    "4:5": "aspect-[4/5]",
    "1.91:1": "aspect-[1.91/1]",
    "9:16": "aspect-[9/16]",
    "16:9": "aspect-video",
  };
  const isVideo = creative.kind === "video";
  const formatLabel =
    isVideo && creative.videoFormat
      ? creative.videoFormat === "bumper"
        ? "Bumper"
        : creative.videoFormat === "skippable"
          ? "Skippable"
          : creative.videoFormat === "shorts"
            ? "Shorts"
            : "In-stream"
      : creative.label;

  return (
    <div
      onClick={onSelect}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-lg border bg-card transition ${
 selected ? "border-foreground" : "border-border hover:border-border"
 } ${previewing ? "ring-2 ring-foreground/15" : ""} ${disabled && !selected ? "opacity-50" : ""}`}
    >
      <div className={`relative w-full overflow-hidden bg-muted ${aspectClass[creative.aspect]}`}>
        <CreativeMedia
          creative={creative}
          alt={creative.overlay?.headline ?? creative.label}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span
          className={`absolute left-1.5 top-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-full border ${
 selected
 ? "border-transparent bg-foreground text-background"
 : "border-white/70 bg-black/25 text-transparent"
 }`}
        >
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>

        {creative.overlay?.badge && !isVideo && (
          <span className="absolute right-1.5 top-1.5 z-20 rounded-full bg-foreground/95 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-background">
            {creative.overlay.badge}
          </span>
        )}
        {isVideo && (
          <>
            {/* Playing clips only need a light scrim for the duration chip */}
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-t from-black/60 via-black/10 to-black/25">
              {creative.video ? null : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 shadow-lg">
                  <Play
                    className="h-5 w-5 translate-x-0.5 text-foreground"
                    fill="currentColor"
                    strokeWidth={0}
                  />
                </div>
              )}
            </div>
            {typeof creative.duration === "number" && (
              <span className="absolute bottom-1.5 right-1.5 z-20 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
                0:{String(creative.duration).padStart(2, "0")}
              </span>
            )}
          </>
        )}
        {regenerating && <RegenOverlay />}
        {!isVideo && creative.overlay?.headline && (
          <>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 z-10 p-2">
              <div className="line-clamp-2 text-xs font-semibold leading-tight text-white drop-shadow">
                {creative.overlay.headline}
              </div>
            </div>
          </>
        )}
      </div>
      <div className="flex items-center justify-between gap-1 border-t border-border bg-card px-2 py-1.5">
        <div className="flex min-w-0 items-center gap-1">
          {isVideo ? (
            <Video className="h-2.5 w-2.5 shrink-0 text-muted-foreground" />
          ) : (
            <ImageIcon className="h-2.5 w-2.5 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate text-xs font-medium text-muted-foreground">
            <span className="text-foreground">{creative.aspect}</span>
            {isVideo && typeof creative.duration === "number"
              ? ` · ${creative.duration}s`
              : ""} · {formatLabel}
          </span>
        </div>
        <div className="flex shrink-0 items-center">
          <button
            className="rounded-md p-0.5 text-muted-foreground hover:text-foreground"
            aria-label="Edit"
          >
            <Pencil className="h-2.5 w-2.5" />
          </button>
          <button
            className="rounded-md p-0.5 text-muted-foreground hover:text-foreground"
            aria-label="Download"
          >
            <Download className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>
      {onRegenerate && (
        <div className="flex items-center justify-end border-t border-border bg-card px-2 py-1.5">
          <RegenButton left={regenLeft} busy={regenerating} onClick={onRegenerate} compact />
        </div>
      )}
    </div>
  );
}

/** Parse spoken text into campaign selections (budget, goal, duration). */
function parseVoiceSelections(text: string) {
  const t = text.toLowerCase();
  const out: {
    budget?: number;
    goal?: string;
    days?: number;
    labels: string[];
  } = { labels: [] };

  const budgetMatch =
    t.match(/(?:₹|rs\.?|rupees?\s*)\s*([\d,]+)/) || t.match(/([\d,]+)\s*(?:rupees|rs)\b/);
  if (budgetMatch) {
    const n = parseInt(budgetMatch[1].replace(/,/g, ""), 10);
    if (n >= 100 && n <= 100000) {
      out.budget = n;
      out.labels.push(`₹${n.toLocaleString("en-IN")}/day`);
    }
  }

  const daysMatch = t.match(/(\d{1,3})\s*(?:day|days)/) || t.match(/(\d{1,2})\s*(?:week|weeks)/);
  if (daysMatch) {
    const raw = parseInt(daysMatch[1], 10);
    const days = /week/.test(daysMatch[0]) ? raw * 7 : raw;
    if (days >= 1 && days <= 365) {
      out.days = days;
      out.labels.push(`${days} days`);
    }
  }

  if (/walk[- ]?in|footfall|store visit|visit(?:ors)? to (?:my|the) store/.test(t)) {
    out.goal = "walk-ins";
  } else if (/website visit|traffic|visit my (?:site|website)|clicks/.test(t)) {
    out.goal = "website";
  } else if (/awareness|brand|reach more people|get known/.test(t)) {
    out.goal = "awareness";
  }
  if (out.goal) out.labels.push(GOALS.find((g) => g.key === out.goal)?.label ?? "");

  return out;
}

/** Prominent voice capture — fills the prompt AND the campaign selections below it. */
function VoiceCampaignBar({
  value,
  onChange,
  setBudget,
  setGoal,
  setDurationDays,
}: {
  value: string;
  onChange: (s: string) => void;
  setBudget: (n: number) => void;
  setGoal: (g: string) => void;
  setDurationDays: (n: number) => void;
}) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [captured, setCaptured] = useState<string[]>([]);
  const recognitionRef = useRef<any>(null);
  const baseRef = useRef<string>("");
  const applyRef = useRef<(t: string) => void>(() => {});

  applyRef.current = (transcript: string) => {
    const parsed = parseVoiceSelections(transcript);
    if (parsed.budget) setBudget(parsed.budget);
    if (parsed.goal) setGoal(parsed.goal);
    if (parsed.days) setDurationDays(parsed.days);
    if (parsed.labels.length) setCaptured(parsed.labels);
  };

  useEffect(() => {
    const SR: any =
      typeof window !== "undefined" &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    rec.onresult = (event: any) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      const combined = [baseRef.current, final || interim]
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      onChange(combined);
      applyRef.current(combined);
      if (final) baseRef.current = [baseRef.current, final].filter(Boolean).join(" ").trim();
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    return () => {
      try {
        rec.stop();
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    const rec = recognitionRef.current;
    if (!rec) return;
    if (listening) {
      try {
        rec.stop();
      } catch {}
      setListening(false);
      return;
    }
    baseRef.current = value.trim();
    setCaptured([]);
    try {
      rec.start();
      setListening(true);
    } catch {}
  };

  if (!supported) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
        <MicOff className="h-3.5 w-3.5" /> Voice isn't available in this browser.
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border p-2.5 transition ${
 listening ? "border-transparent bg-primary-soft" : "border-border bg-surface"
 }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={listening}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition ${
 listening ? "" : " hover:opacity-90"
 }`}
        >
          {listening && (
            <span className="absolute inset-0 animate-ping rounded-full bg-pine/40" />
          )}
          <Mic className="relative h-5 w-5 text-pine" strokeWidth={2.2} />

        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            {listening ? "Listening…" : "Speak your whole campaign"}
            {listening && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-foreground" />}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {listening
              ? "Keep going — we're filling this in."
              : "e.g. “20% off birthday cakes, ₹1500 a day for 14 days”"}
          </p>
        </div>
        {listening && (
          <button
            type="button"
            onClick={toggle}
            className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground"
          >
            Done
          </button>
        )}
      </div>

      {captured.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Set from your voice
          </span>
          {captured.map((c) => (
            <span
              key={c}
              className="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs font-medium text-foreground"
            >
              <Check className="h-3 w-3 text-foreground" /> {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---- Per-asset regenerate controls ---- */
function RegenButton({
  left,
  busy,
  onClick,
  compact,
}: {
  left: number;
  busy?: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const out = left <= 0;
  return (
    <button
      type="button"
      disabled={out || busy}
      title={out ? "Regeneration limit reached (3 of 3 used)" : `Regenerate this asset · ${left} left`}
      aria-label={`Regenerate this asset · ${left} of ${MAX_REGENERATIONS} left`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`inline-flex items-center gap-1 rounded-full border font-semibold transition ${
 compact ? "px-1.5 py-0.5 text-xs" : "px-2 py-1 text-xs"
 } ${
 out
 ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground opacity-60"
 : "border-transparent bg-foreground/10 text-foreground hover:bg-foreground/20"
 } disabled:opacity-40`}
    >
      <RefreshCw
        className={`${compact ? "h-2.5 w-2.5" : "h-3 w-3"} ${busy ? "animate-spin" : ""}`}
      />
      Regenerate
      <span className="font-medium tabular-nums opacity-80">
        {left}/{MAX_REGENERATIONS}
      </span>
    </button>
  );
}

function RegenOverlay() {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center rounded-lg bg-background/70 backdrop-blur-sm">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-foreground" /> Regenerating…
      </span>
    </div>
  );
}

function RegenFeedbackDialog({
  target,
  left,
  onClose,
  onSubmit,
}: {
  target: { kind: RegenKind; id: string } | null;
  left: number;
  onClose: () => void;
  onSubmit: (feedback: { reasons: string[]; text: string; prompt: string }) => void;
}) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [text, setText] = useState("");
  useEffect(() => {
    if (target) {
      setReasons([]);
      setText("");
    }
  }, [target]);
  const words = countWords(text);
  const over = words > REGEN_FEEDBACK_MAX_WORDS;
  const vague = isVagueFeedback(reasons, text);
  const kindLabel = target?.kind === "video" ? "video" : target?.kind === "image" ? "image" : "ad copy";
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-xl">
        <DialogTitle className="text-base font-semibold text-foreground">
          Regenerate this {kindLabel}
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Only this {kindLabel} changes. {left} of {MAX_REGENERATIONS} left.
        </DialogDescription>
        <div>
          <div className="mb-2 text-xs font-semibold text-foreground">What didn't work?</div>
          <div className="flex flex-wrap gap-1.5">
            {REGEN_REASONS.map((r) => {
              const on = reasons.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReasons(on ? reasons.filter((x) => x !== r) : [...reasons, r])}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
 on
 ? "border-transparent bg-primary-soft text-foreground"
 : "border-border bg-background text-foreground hover:border-foreground"
 }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="e.g. warmer colours, mention same-day delivery"
            className="mt-3 w-full resize-none rounded-lg border border-border bg-background p-3 text-base text-foreground focus:border-ring focus:outline-none sm:text-sm"
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className={over ? "text-destructive" : "text-muted-foreground"}>
              {over ? `Keep it under ${REGEN_FEEDBACK_MAX_WORDS} words` : "Optional"}
            </span>
            <span className={over ? "text-destructive" : "text-muted-foreground"}>
              {words}/{REGEN_FEEDBACK_MAX_WORDS} words
            </span>
          </div>
          {vague && (
            <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              We'll try a fresh take on the same brief.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 max-sm:[&>*]:inline-flex max-sm:[&>*]:h-11 max-sm:[&>*]:flex-1 max-sm:[&>*]:items-center max-sm:[&>*]:justify-center max-sm:[&>*]:text-sm">
          <button
            onClick={onClose}
            className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            disabled={over || left <= 0}
            onClick={() =>
              onSubmit({
                reasons,
                text,
                prompt: vague
                  ? DEFAULT_REGEN_PROMPT
                  : `Regenerate addressing: ${[...reasons, text.trim()].filter(Boolean).join("; ")}`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <RefreshCw className="h-3 w-3" /> Regenerate
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type BriefEditable = { landingUrl: string; days: number; targetCpa: string; targetRoas: string };

function EditBriefDialog({
  open,
  onClose,
  prompt,
  goalLabel,
  strategyLabel,
  isPmax,
  budget,
  brief,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  prompt: string;
  goalLabel: string;
  strategyLabel: string;
  isPmax: boolean;
  budget: number;
  brief: BriefEditable;
  onSave: (budget: number, brief: BriefEditable) => void;
}) {
  const [b, setB] = useState(budget);
  const [d, setD] = useState(brief);
  useEffect(() => {
    if (open) {
      setB(budget);
      setD(brief);
    }
  }, [open]);
  const urlOk = /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(d.landingUrl.trim());
  const valid = b >= 100 && urlOk && d.days >= 1;
  const locked = (label: string, value: string) => (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-foreground">
        {label}
        <span className="text-xs font-medium text-muted-foreground">Fixed</span>
      </div>
      <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        {value}
      </div>
    </div>
  );
  const input =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-base text-foreground focus:border-ring focus:outline-none sm:py-2 sm:text-sm";
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-xl">
        <DialogTitle className="text-base font-semibold text-foreground">Edit brief</DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Prompt, goal and bidding are fixed. Start a new campaign to change them.
        </DialogDescription>
        <div className="space-y-4">
          {locked("Prompt", prompt)}
          {locked("Goal", goalLabel)}
          {locked("Bidding strategy", strategyLabel)}
          <div>
            <div className="mb-1 text-xs font-semibold text-foreground">Daily budget (₹)</div>
            <input type="number" min={100} value={b || ""} onChange={(e) => setB(Number(e.target.value) || 0)} className={input} />
            {b < 100 && <p className="mt-1 text-xs text-destructive">Minimum ₹100 per day.</p>}
          </div>
          {isPmax && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 text-xs font-semibold text-foreground">Target CPA (₹, optional)</div>
                <input type="number" value={d.targetCpa} onChange={(e) => setD({ ...d, targetCpa: e.target.value })} className={input} />
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold text-foreground">Target ROAS (%, optional)</div>
                <input type="number" value={d.targetRoas} onChange={(e) => setD({ ...d, targetRoas: e.target.value })} className={input} />
              </div>
            </div>
          )}
          <div>
            <div className="mb-1 text-xs font-semibold text-foreground">Landing page / redirect URL</div>
            <input value={d.landingUrl} onChange={(e) => setD({ ...d, landingUrl: e.target.value })} className={input} />
            {!urlOk && <p className="mt-1 text-xs text-destructive">Enter a valid http(s) link.</p>}
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-foreground">Campaign duration</div>
            <div className="flex flex-wrap gap-2">
              {[7, 14, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setD({ ...d, days: n })}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
 d.days === n ? "border-transparent bg-primary-soft text-foreground" : "border-border bg-background text-foreground hover:border-foreground"
 }`}
                >
                  {n} days
                </button>
              ))}
              <input
                type="number"
                min={1}
                value={d.days}
                onChange={(e) => setD({ ...d, days: Number(e.target.value) || 0 })}
                className="w-24 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground focus:border-ring focus:outline-none"
                aria-label="Custom days"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 max-sm:[&>*]:inline-flex max-sm:[&>*]:h-11 max-sm:[&>*]:flex-1 max-sm:[&>*]:items-center max-sm:[&>*]:justify-center max-sm:[&>*]:text-sm">
          <button onClick={onClose} className="rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted">
            Cancel
          </button>
          <button
            disabled={!valid}
            onClick={() => onSave(b, d)}
            className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            Save changes
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
