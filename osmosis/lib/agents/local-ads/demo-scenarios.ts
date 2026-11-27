// Demo campaigns for The Crumb Company. Each scenario is what the agent
// "generates" for one prompt: goal, budget, duration, keywords, ad copy,
// creative captions and the search shown in the ad preview.

import type { AdCopyVariant, CampaignType, Keyword, MatchType } from "@/lib/agents/local-ads/campaign-types"

export type DemoScenarioId = "hampers" | "corporate"

export type DemoScenario = {
  id: DemoScenarioId
  /** Chip label on the prompt screen. */
  title: string
  /** Campaign name once published. */
  name: string
  /** Campaign type the goal resolves to (walk-ins → Demand Gen, website → Search). */
  type: CampaignType
  goalLabel: string
  prompt: string
  goal: "walk-ins" | "website"
  budget: number
  days: number
  landingUrl: string
  previewQuery: string
  keywords: Record<MatchType, Keyword[]>
  copy: AdCopyVariant[]
  /** Captions for the six image creatives, in order. */
  imageOverlays: { badge: string; headline: string }[]
  /** Captions for the three video creatives, in order. */
  videoHeadlines: [string, string, string]
  /** Extra headlines and descriptions used by Regenerate. */
  headlinePool: string[][]
  descriptionPool: string[][]
  /** Badges used on regenerated creatives. */
  badgePool: string[]
}

const kw = (text: string, matchType: MatchType, volume: number, cpc: number): Keyword => ({ text, matchType, volume, cpc })

export const DEMO_SCENARIOS: Record<DemoScenarioId, DemoScenario> = {
  hampers: {
    id: "hampers",
    title: "Diwali gift hampers",
    name: "Diwali Gift Hampers — HSR Layout",
    type: "DEMAND_GEN",
    goalLabel: "Increase store walk-ins",
    prompt:
      "Diwali gift hampers with butter cookies and dry-fruit cake, ₹1,499 each, free pickup. Budget of ₹1,500 a day.",
    goal: "walk-ins",
    budget: 1500,
    days: 14,
    landingUrl: "https://crumbcompany.in/",
    previewQuery: "diwali gift hampers hsr layout",
    keywords: {
      EXACT: [
        kw("diwali gift hampers hsr layout", "EXACT", 880, 14),
        kw("diwali hamper bangalore", "EXACT", 2400, 18),
        kw("dry fruit cake hsr layout", "EXACT", 390, 9),
        kw("butter cookies gift box", "EXACT", 720, 11),
      ],
      PHRASE: [
        kw('"diwali gift hamper near me"', "PHRASE", 3600, 16),
        kw('"bakery near me"', "PHRASE", 6800, 12),
        kw('"eggless dry fruit cake"', "PHRASE", 1300, 10),
      ],
      BROAD: [
        kw("diwali gifts bangalore", "BROAD", 9900, 15),
        kw("festive hampers", "BROAD", 5400, 13),
        kw("bakery hsr layout", "BROAD", 2900, 8),
      ],
    },
    copy: [
      {
        id: "copy-1",
        headlines: ["Diwali Gift Hampers ₹1,499", "Butter Cookies & Dry-Fruit Cake", "Free Pickup in HSR Layout", "Freshly Baked This Week"],
        descriptions: [
          "Diwali hampers with butter cookies and dry-fruit cake, ₹1,499 each. Free pickup from our HSR Layout bakery.",
          "Open daily 7am–10pm. Eggless options available.",
        ],
        finalUrl: "https://crumbcompany.in/",
      },
      {
        id: "copy-2",
        headlines: ["Gift a Box of Fresh Bakes", "Diwali Hampers From ₹1,499", "Pick Up Today in HSR", "Eggless Cakes Available", "Open 7am–10pm"],
        descriptions: [
          "Handmade butter cookies and dry-fruit cake, packed for Diwali. Free store pickup.",
          "Your neighbourhood bakery in HSR Layout, loved for bun maska and chai.",
        ],
        finalUrl: "https://crumbcompany.in/",
      },
      {
        id: "copy-3",
        headlines: ["Diwali at The Crumb Company", "Hampers Ready for Pickup", "₹1,499 · Free Pickup", "Rated 4.8 on Google", "Visit Us in HSR Layout"],
        descriptions: [
          "Drop by our HSR Layout bakery for Diwali hampers: ₹1,499 each, ready to take home.",
          "Add a custom cake too. Same-day cake orders before 2pm.",
        ],
        finalUrl: "https://crumbcompany.in/",
      },
    ],
    imageOverlays: [
      { badge: "₹1,499", headline: "Diwali Gift Hampers" },
      { badge: "Free Pickup", headline: "Butter Cookies & Dry-Fruit Cake" },
      { badge: "This Diwali", headline: "Gift Fresh Bakes" },
      { badge: "HSR Layout", headline: "Your Neighbourhood Bakery" },
      { badge: "Open 7am–10pm", headline: "Diwali Hampers, Ready to Pick Up" },
      { badge: "Visit Us", headline: "Diwali at The Crumb Company" },
    ],
    videoHeadlines: ["Diwali hampers · ₹1,499", "Pick up your Diwali hamper in HSR", "Baked fresh for Diwali"],
    headlinePool: [
      ["Diwali Hampers in HSR", "₹1,499 Each", "Free Store Pickup", "Butter Cookies Inside", "Open Till 10pm"],
      ["Gift Something Freshly Baked", "Dry-Fruit Cake Hampers", "Eggless Options", "Pick Up Same Day", "Rated 4.8 on Google"],
      ["Your Diwali Hamper Is Ready", "Cookies, Cake & More", "Collect From HSR Layout", "Made in Our Bakery", "Order Before 2pm"],
    ],
    descriptionPool: [
      ["Butter cookies and dry-fruit cake hampers for Diwali, ₹1,499. Collect free from HSR Layout.", "Open every day, 7am to 10pm."],
      ["Fresh-baked Diwali hampers from your neighbourhood bakery. Free pickup, no delivery wait.", "Eggless cakes and cookies available."],
    ],
    badgePool: ["₹1,499", "Free Pickup", "This Diwali", "Open Today"],
  },
  corporate: {
    id: "corporate",
    title: "Corporate Diwali gifting",
    name: "Corporate Diwali Gifting — Website",
    type: "SEARCH",
    goalLabel: "Get more website visitors",
    prompt:
      "Our corporate Diwali gifting catalogue is on our website and open for orders. Want offices in HSR to check it out. ₹3,000 a day for 2 weeks.",
    goal: "website",
    budget: 3000,
    days: 14,
    landingUrl: "https://crumbcompany.in/corporate-gifting",
    previewQuery: "corporate diwali gifts bangalore",
    keywords: {
      EXACT: [
        kw("corporate diwali gifts bangalore", "EXACT", 1900, 28),
        kw("corporate gift hampers hsr layout", "EXACT", 320, 22),
        kw("diwali gifts for employees", "EXACT", 2600, 30),
        kw("bulk diwali hampers", "EXACT", 1100, 26),
      ],
      PHRASE: [
        kw('"corporate gifting catalogue"', "PHRASE", 1400, 24),
        kw('"office diwali gifts"', "PHRASE", 2100, 25),
        kw('"client gift hampers"', "PHRASE", 880, 21),
      ],
      BROAD: [
        kw("corporate gifts bangalore", "BROAD", 6600, 27),
        kw("employee gifting ideas", "BROAD", 4400, 19),
        kw("festive gift boxes", "BROAD", 5900, 16),
      ],
    },
    copy: [
      {
        id: "copy-1",
        headlines: ["Corporate Diwali Gifting", "Browse Our Catalogue", "Hampers for Every Team", "Order Online Today"],
        descriptions: [
          "See our corporate Diwali gifting catalogue: hampers for teams and clients, open for orders now.",
          "Freshly baked in HSR Layout. Bulk orders with GST invoices.",
        ],
        finalUrl: "https://crumbcompany.in/corporate-gifting",
      },
      {
        id: "copy-2",
        headlines: ["Diwali Gifts for Your Office", "Bulk Hampers From ₹1,499", "Delivered Across HSR", "GST Invoice Available", "View the Catalogue"],
        descriptions: [
          "Butter cookies, dry-fruit cake and festive boxes for offices. Pick your hampers online.",
          "Branded cards and team-wise packing on request.",
        ],
        finalUrl: "https://crumbcompany.in/corporate-gifting",
      },
      {
        id: "copy-3",
        headlines: ["Gift Your Team Fresh Bakes", "Corporate Hampers Open Now", "Order on crumbcompany.in", "Eggless Options Too", "Book Before Diwali"],
        descriptions: [
          "Our corporate gifting catalogue is live. Choose hampers for your team in minutes.",
          "A trusted HSR Layout bakery, open daily 7am–10pm.",
        ],
        finalUrl: "https://crumbcompany.in/corporate-gifting",
      },
    ],
    imageOverlays: [
      { badge: "Corporate Gifting", headline: "Diwali Hampers for Your Team" },
      { badge: "Bulk Orders", headline: "From ₹1,499 a Hamper" },
      { badge: "GST Invoice", headline: "Gift Clients Fresh Bakes" },
      { badge: "HSR Offices", headline: "Delivered to Your Office" },
      { badge: "Catalogue Live", headline: "Corporate Diwali Gifting Catalogue" },
      { badge: "Order Online", headline: "Browse the Catalogue at crumbcompany.in" },
    ],
    videoHeadlines: ["Corporate Diwali hampers", "Browse our gifting catalogue", "Gift your team fresh bakes"],
    headlinePool: [
      ["Corporate Gift Hampers", "See the Full Catalogue", "Bulk Pricing for Offices", "GST Invoices", "Order Online"],
      ["Thank Your Team This Diwali", "Fresh-Baked Gift Boxes", "Delivered in HSR", "Eggless Options", "Order in Minutes"],
      ["Client Gifts, Sorted", "Diwali Catalogue Is Live", "Custom Notes Included", "Made in HSR Layout", "Book Before Diwali"],
    ],
    descriptionPool: [
      ["Corporate Diwali hampers for teams and clients. Browse the catalogue and order online.", "Bulk orders with GST invoices and office delivery."],
      ["Fresh-baked gift boxes from an HSR Layout bakery. Pick hampers for your whole team online.", "Branded cards and team-wise packing on request."],
    ],
    badgePool: ["Corporate", "Bulk Orders", "GST Invoice", "Order Online"],
  },
}

/** Picks the scenario for a goal, or for a prompt that mentions the catalogue. */
export function matchDemoScenario(goal: string, prompt: string): DemoScenario {
  if (goal === "website") return DEMO_SCENARIOS.corporate
  if (goal === "walk-ins") return DEMO_SCENARIOS.hampers
  return /corporate|catalogue|website|office/i.test(prompt) ? DEMO_SCENARIOS.corporate : DEMO_SCENARIOS.hampers
}

/** Schedule of a campaign published today. */
export function publishedSchedule(days: number) {
  const start = new Date()
  const end = new Date(start.getTime() + (days - 1) * 24 * 60 * 60 * 1000)
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  return { start: iso(start), end: iso(end), updated: start.toISOString() }
}

export function getDemoScenario(id: string | undefined) {
  return id && id in DEMO_SCENARIOS ? DEMO_SCENARIOS[id as DemoScenarioId] : undefined
}
