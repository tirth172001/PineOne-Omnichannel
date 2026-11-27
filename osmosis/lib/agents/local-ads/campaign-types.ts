// Google Ads campaign types — modeled on Google Ads API resources
// (see developers.google.com/google-ads/api/docs/campaigns/create-campaigns)
// Fields shown here mirror the API surface so the editor UI can guide
// what's editable vs auto-optimized per campaign type.

export type CampaignType = "SEARCH" | "PERFORMANCE_MAX" | "DEMAND_GEN";

export type BiddingStrategy =
  | "MAXIMIZE_CONVERSIONS_STORE_VISITS"
  | "MAXIMIZE_CONVERSION_VALUE"
  | "TARGET_CPV"
  | "MANUAL_CPA"
  | "MAXIMIZE_CLICKS";

export type MatchType = "EXACT" | "PHRASE" | "BROAD";

export type Keyword = { text: string; matchType: MatchType; volume: number; cpc: number };

export type AdCopyVariant = {
  id: string;
  headlines: string[]; // up to 15 for RSA, 30 chars each
  descriptions: string[]; // up to 4 for RSA, 90 chars each
  finalUrl: string;
};

export type CreativeVariant = {
  id: string;
  label: string;
  image: string; // src (thumbnail — real render happens in Google Ads)
  aspect: "1:1" | "1.91:1" | "4:5" | "9:16" | "16:9";
  kind?: "image" | "video";
  duration?: number; // seconds, for video
  videoFormat?: "bumper" | "skippable" | "in-stream" | "shorts";
  overlay?: { badge?: string; headline?: string; sub?: string };
  /** Video file for video creatives; `image` is its poster. */
  video?: string;
};

export const CAMPAIGN_TYPES: Record<
  CampaignType,
  {
    name: string;
    tagline: string;
    strengths: string[];
    hasKeywords: boolean;
    creativeKinds: Array<"image" | "copy" | "video">;
    previewSurface: "search" | "display" | "pmax";
    docsHint: string;
  }
> = {
  SEARCH: {
    name: "Search",
    tagline: "Text ads on Google search results",
    strengths: ["High intent", "Phone calls", "Directions"],
    hasKeywords: true,
    creativeKinds: ["copy"],
    previewSurface: "search",
    docsHint:
      "Responsive Search Ad — 15 headlines (30ch) × 4 descriptions (90ch). Keywords with exact/phrase/broad match.",
  },
  PERFORMANCE_MAX: {
    name: "Performance Max",
    tagline: "One campaign across all Google surfaces",
    strengths: ["Widest reach", "AI optimized", "All Google surfaces"],
    hasKeywords: true, // audience/search themes
    creativeKinds: ["image", "copy", "video"],
    previewSurface: "pmax",
    docsHint:
      "Asset group — headlines, long headlines, descriptions, marketing images (1.91:1), square (1:1), logos, videos. Audience signals.",
  },
  DEMAND_GEN: {
    name: "Demand Gen",
    tagline: "Image and video ads across YouTube, Discover and Gmail",
    strengths: ["Brand awareness", "Visual reach", "Feed placements"],
    hasKeywords: true,
    creativeKinds: ["video", "copy", "image"],
    previewSurface: "pmax",
    docsHint:
      "Demand Gen campaign — image and video ads served across YouTube (incl. Shorts), Discover and Gmail feeds. No Search placements; Google picks placements toward the goal.",
  },
};

// Mock keyword pools by match type — realistic CPC/volume for local Bengaluru bakery
export const mockKeywords: Record<MatchType, Keyword[]> = {
  EXACT: [
    { text: "birthday cake hsr layout", matchType: "EXACT", volume: 2400, cpc: 18 },
    { text: "custom cakes bangalore", matchType: "EXACT", volume: 1800, cpc: 22 },
    { text: "cake delivery hsr layout", matchType: "EXACT", volume: 900, cpc: 16 },
    { text: "wedding cake bangalore", matchType: "EXACT", volume: 720, cpc: 34 },
    { text: "same day cake delivery", matchType: "EXACT", volume: 1600, cpc: 25 },
    { text: "eggless birthday cake", matchType: "EXACT", volume: 1200, cpc: 15 },
  ],
  PHRASE: [
    { text: `"custom birthday cake"`, matchType: "PHRASE", volume: 4200, cpc: 20 },
    { text: `"cake shop near me"`, matchType: "PHRASE", volume: 6800, cpc: 24 },
    { text: `"order cake online"`, matchType: "PHRASE", volume: 5400, cpc: 26 },
    { text: `"designer cakes"`, matchType: "PHRASE", volume: 2200, cpc: 19 },
    { text: `"birthday cake delivery"`, matchType: "PHRASE", volume: 3800, cpc: 22 },
  ],
  BROAD: [
    { text: "bakery hsr layout", matchType: "BROAD", volume: 5200, cpc: 12 },
    { text: "cake bangalore", matchType: "BROAD", volume: 12400, cpc: 14 },
    { text: "birthday cake ideas", matchType: "BROAD", volume: 8900, cpc: 11 },
    { text: "cupcake delivery", matchType: "BROAD", volume: 2100, cpc: 13 },
    { text: "cakes and desserts", matchType: "BROAD", volume: 6600, cpc: 10 },
  ],
};

// Mock ad copy variants (RSA-shaped) — 3 variations
export const mockCopyVariants: AdCopyVariant[] = [
  {
    id: "copy-1",
    headlines: [
      "Custom Birthday Cakes",
      "20% Off This Weekend",
      "Fresh, Handmade Daily",
      "Order in 30 Minutes",
    ],
    descriptions: [
      "Handcrafted custom cakes delivered fresh in HSR Layout. 20% off — this weekend only.",
      "Free delivery within 2km. 500+ five-star reviews on Google.",
    ],
    finalUrl: "https://crumbcompany.in",
  },
  {
    id: "copy-2",
    headlines: [
      "Bake the Perfect Birthday",
      "Same-Day Cake Delivery",
      "Eggless & Egg Options",
      "From ₹499 · 6 inch",
      "Book in 60 Seconds",
    ],
    descriptions: [
      "Fresh cakes baked daily. Choose your design, pay online, delivered on time.",
      "500+ happy customers in HSR Layout, BTM & Agara this month.",
    ],
    finalUrl: "https://crumbcompany.in",
  },
  {
    id: "copy-3",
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
    finalUrl: "https://crumbcompany.in",
  },
];

export const bidStrategyLabel: Record<BiddingStrategy, string> = {
  MAXIMIZE_CONVERSIONS_STORE_VISITS: "Maximize Conversions (Store Visits)",
  MAXIMIZE_CONVERSION_VALUE: "Maximize Conversion Value",
  TARGET_CPV: "Target CPV",
  MANUAL_CPA: "Manual CPA",
  MAXIMIZE_CLICKS: "Maximize Clicks (Target Spend)",
};

// ---------------------------------------------------------------------------
// Campaign status — mirrors Google Ads API CampaignStatus + CampaignPrimaryStatus
// (developers.google.com/google-ads/api/reference/rpc/v25/CampaignPrimaryStatusEnum)
// ---------------------------------------------------------------------------

export type CampaignStatus = "ENABLED" | "PAUSED" | "REMOVED";

export type CampaignPrimaryStatus =
  | "ELIGIBLE"
  | "LEARNING"
  | "LIMITED"
  | "PENDING"
  | "MISCONFIGURED"
  | "NOT_ELIGIBLE"
  | "PAUSED"
  | "ENDED"
  | "REMOVED";

export const PRIMARY_STATUS_META: Record<
  CampaignPrimaryStatus,
  { label: string; tone: "positive" | "neutral" | "warning" | "danger"; help: string }
> = {
  ELIGIBLE: { label: "Eligible", tone: "positive", help: "Campaign is running and can show ads." },
  LEARNING: { label: "Learning", tone: "positive", help: "Google's bidding is still learning — performance settles in a few days." },
  LIMITED: { label: "Limited by budget", tone: "warning", help: "Ads are running but the daily budget is capping delivery." },
  PENDING: { label: "Pending review", tone: "warning", help: "Google is still reviewing the campaign before it can start." },
  MISCONFIGURED: { label: "Not published", tone: "danger", help: "Something in the setup needs fixing before Google can run this campaign." },
  NOT_ELIGIBLE: { label: "Not eligible", tone: "danger", help: "Campaign cannot serve — usually billing or policy related." },
  PAUSED: { label: "Paused", tone: "neutral", help: "You paused this campaign. No spend and no ads showing." },
  ENDED: { label: "Completed", tone: "neutral", help: "The campaign's end date has passed. Completed campaigns can't be reactivated." },
  REMOVED: { label: "Removed", tone: "neutral", help: "Campaign was removed and is kept for reporting only." },
};

// Same tones as the Osmosis status chips (success, warning, danger, neutral).
export const STATUS_TONE_CLASS: Record<"positive" | "neutral" | "warning" | "danger", { pill: string; dot: string }> = {
  positive: { pill: "border-transparent bg-[#F2FCCC] text-[#005A59] dark:bg-secondary/30 dark:text-secondary-foreground", dot: "bg-[#005A59]" },
  neutral: { pill: "border-transparent bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  warning: { pill: "border-transparent bg-amber-200 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300", dot: "bg-amber-600" },
  danger: { pill: "border-transparent bg-destructive/10 text-destructive", dot: "bg-destructive" },
};

// ---------------------------------------------------------------------------
// Merchant-facing status — what we show the merchant, derived from the Google
// Ads CampaignPrimaryStatus + CampaignStatus + PrimaryStatusReasons triplet.
// ---------------------------------------------------------------------------

export type MerchantStatus =
  | "LIVE"
  | "PAUSED"
  | "ENDED"
  | "UNDER_REVIEW"
  | "DRAFT"
  | "NEEDS_ATTENTION"
  | "AD_REJECTED"
  | "INSUFFICIENT_BUDGET";

export const MERCHANT_STATUS_META: Record<
  MerchantStatus,
  { label: string; tone: "positive" | "neutral" | "warning" | "danger" }
> = {
  LIVE: { label: "Live", tone: "positive" },
  PAUSED: { label: "Paused", tone: "neutral" },
  ENDED: { label: "Campaign ended", tone: "neutral" },
  UNDER_REVIEW: { label: "Under review", tone: "warning" },
  DRAFT: { label: "In draft", tone: "neutral" },
  NEEDS_ATTENTION: { label: "Needs your attention", tone: "warning" },
  AD_REJECTED: { label: "Ad rejected", tone: "danger" },
  INSUFFICIENT_BUDGET: { label: "Insufficient budget", tone: "warning" },
};

export type StatusMappingRow = {
  merchant: MerchantStatus;
  primaryStatus: string;
  status: CampaignStatus;
  reasons: string[];
  note?: string;
};

/** The exact merchant-status mapping table, used both by the mock data and by
 *  the developer note modal on the campaigns page. */
export const STATUS_MAPPING: StatusMappingRow[] = [
  { merchant: "LIVE", primaryStatus: "ELIGIBLE", status: "ENABLED", reasons: [], note: "No reason code; nothing blocking" },
  { merchant: "PAUSED", primaryStatus: "PAUSED", status: "PAUSED", reasons: ["CAMPAIGN_PAUSED", "CAMPAIGN_GROUP_PAUSED"] },
  { merchant: "ENDED", primaryStatus: "ENDED", status: "ENABLED", reasons: ["CAMPAIGN_ENDED", "CAMPAIGN_GROUP_ALL_GROUP_BUDGETS_ENDED"] },
  { merchant: "UNDER_REVIEW", primaryStatus: "PENDING", status: "ENABLED", reasons: ["CAMPAIGN_PENDING"] },
  { merchant: "DRAFT", primaryStatus: "NOT_ELIGIBLE", status: "ENABLED", reasons: ["CAMPAIGN_DRAFT"] },
  {
    merchant: "NEEDS_ATTENTION",
    primaryStatus: "MISCONFIGURED",
    status: "ENABLED",
    reasons: ["BUDGET_MISCONFIGURED", "BIDDING_STRATEGY_MISCONFIGURED", "MISSING_LOCATION_TARGETING"],
    note: "Shown as “Needs attention”",
  },
  {
    merchant: "NEEDS_ATTENTION",
    primaryStatus: "NOT_ELIGIBLE",
    status: "ENABLED",
    reasons: [
      "MISSING_CALL_EXTENSION",
      "MISSING_LEAD_FORM_EXTENSION",
      "NO_AD_GROUPS",
      "NO_KEYWORDS",
      "NO_AD_GROUP_ADS",
      "NO_ASSET_GROUPS",
    ],
  },
  {
    merchant: "UNDER_REVIEW",
    primaryStatus: "PENDING / LIMITED",
    status: "ENABLED",
    reasons: [
      "MOST_ADS_UNDER_REVIEW",
      "MOST_ASSET_GROUPS_UNDER_REVIEW",
      "LEAD_FORM_EXTENSION_UNDER_REVIEW",
      "CALL_EXTENSION_UNDER_REVIEW",
    ],
  },
  {
    merchant: "AD_REJECTED",
    primaryStatus: "NOT_ELIGIBLE",
    status: "ENABLED",
    reasons: [
      "HAS_ADS_DISAPPROVED",
      "HAS_ASSET_GROUPS_DISAPPROVED",
      "LEAD_FORM_EXTENSION_DISAPPROVED",
      "CALL_EXTENSION_DISAPPROVED",
    ],
  },
  {
    merchant: "LIVE",
    primaryStatus: "LIMITED",
    status: "ENABLED",
    reasons: ["HAS_ADS_LIMITED_BY_POLICY", "HAS_ASSET_GROUPS_LIMITED_BY_POLICY"],
  },
  {
    merchant: "NEEDS_ATTENTION",
    primaryStatus: "NOT_ELIGIBLE",
    status: "ENABLED",
    reasons: ["AD_GROUPS_PAUSED", "KEYWORDS_PAUSED", "AD_GROUP_ADS_PAUSED", "ASSET_GROUPS_PAUSED"],
  },
  { merchant: "INSUFFICIENT_BUDGET", primaryStatus: "LIMITED", status: "ENABLED", reasons: ["BUDGET_CONSTRAINED"] },
  { merchant: "LIVE", primaryStatus: "LIMITED", status: "ENABLED", reasons: ["SEARCH_VOLUME_LIMITED", "BIDDING_STRATEGY_LIMITED"] },
  { merchant: "LIVE", primaryStatus: "LEARNING", status: "ENABLED", reasons: ["BIDDING_STRATEGY_LEARNING"] },
  { merchant: "LIVE", primaryStatus: "LIMITED", status: "ENABLED", reasons: ["BIDDING_STRATEGY_CONSTRAINED"] },
];

