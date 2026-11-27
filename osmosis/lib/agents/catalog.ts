// Agent marketplace catalog: card metadata and detail-page content for every
// Guide agent. Structure follows the "Agent marketplace" Figma file
// (Discover agents, node 92:3253; agent detail, node 106:8130).
//
// Artwork is unchanged from the existing agent cards: the same image, tint and
// crop for each agent. Stats, reviews and FAQs are prototype sample data.

import { CHARGEBACK_AGENT, CHARGEBACK_AGENT_ID } from "@/lib/agents/chargeback-agent"

export type AgentVisual = {
  imageSrc: string
  imageTintClassName: string
  heroImageClassName: string
}

// Moved from components/pine-ai/pine-ai-experience.tsx so the marketplace,
// detail page and task builder share one source.
export const AI_ASSISTANT_TASK_VISUALS: Record<string, AgentVisual> = {
  daily_business_snapshot: {
    imageSrc: "/pine-ai/agents/daily-business-snapshot.png",
    imageTintClassName: "bg-[#fa95dc]",
    heroImageClassName:
      "left-1/2 top-1/2 h-[200.7%] w-[112.9%] -translate-x-1/2 -translate-y-1/2",
  },
  settlement_reconciliation_recon: {
    imageSrc: "/pine-ai/agents/settlement-recon.png",
    imageTintClassName: "bg-[#75e8f2]",
    heroImageClassName: "left-[-22.8%] top-[-43.8%] h-[237.2%] w-[181.3%]",
  },
  refund_watchman: {
    imageSrc: "/pine-ai/agents/refund-watchman.png",
    imageTintClassName: "bg-[#d2ec9f]",
    heroImageClassName: "left-[-2.5%] top-[-43.7%] h-[187.1%] w-[105.3%]",
  },
  payment_failure_spike_alert: {
    imageSrc: "/pine-ai/agents/payment-failure-alert.png",
    imageTintClassName: "bg-[#2e90f1]",
    heroImageClassName: "left-[-24.1%] top-[-61%] h-[186%] w-[124.1%]",
  },
  low_payment_volume_alert: {
    imageSrc: "/pine-ai/agents/low-payment-volume.png",
    imageTintClassName: "bg-[#a575f2]",
    heroImageClassName:
      "left-1/2 top-1/2 h-[186.4%] w-[104.9%] -translate-x-1/2 -translate-y-1/2",
  },
}

export const DEFAULT_AGENT_VISUAL: AgentVisual = {
  imageSrc: "/pine-ai/pine-ai-agents.svg",
  imageTintClassName: "bg-[#d2ec9f]",
  heroImageClassName: "left-[-2.5%] top-[-43.7%] h-[187.1%] w-[105.3%]",
}

export type AgentCategory = "payments" | "sales" | "risk" | "settlements"

export const AGENT_CATEGORY_LABELS: Record<AgentCategory, string> = {
  payments: "Payments",
  sales: "Sales",
  risk: "Risk Management",
  settlements: "Settlements",
}

export type AgentConnector = {
  name: string
  description: string
  /** Logo path; falls back to an initial when missing. */
  logo?: string
}

// Icon names for capability and step rows. Kept as strings because the
// catalog is passed from server routes to client components.
export type AgentDetailIcon =
  | "message-search"
  | "search-status"
  | "folder-open"
  | "document-text"
  | "shield-tick"
  | "user-tick"
  | "send-square"
  | "calendar-tick"
  | "chart-success"
  | "link"
  | "magic-star"
  | "trend-up"

export type MarketplaceAgent = {
  id: string
  /** "chat" agents open a full-page chat; "task" agents open the task builder. */
  /** "chat" opens a full-page chat, "task" the task builder, "app" its own screens. */
  kind: "chat" | "task" | "app"
  /** Where Set up agent leads, for "app" agents. */
  launchHref?: string
  name: string
  cardDescription: string
  visual: AgentVisual
  section: "recommended" | "featured"
  categories: AgentCategory[]
  price: string
  pricingLabel: string
  users: string
  rating: number
  reviewCount: number
  successRate: string
  detail: {
    tagline: string
    about: string
    capabilities: { title: string; description: string; icon?: AgentDetailIcon }[]
    steps: { title: string; description: string; icon?: AgentDetailIcon }[]
    connectors: AgentConnector[]
    faqs: { question: string; answer: string }[]
    reviews: { author: string; date: string; rating: number; body: string }[]
    preview: string[]
    /** Extra preview cards fanned behind the main one in the hero. */
    morePreviews?: string[][]
    /** Short sample conversation for chat-style previews. */
    previewChat?: { from: "agent" | "user"; text: string }[]
  }
}

const PINE_LABS_PAYMENTS: AgentConnector = {
  name: "Pine Labs Payments",
  description: "Access transaction details and payment records.",
  logo: "/logos/pine-labs/pine-labs-icon-white.svg",
}

const PINE_LABS_SETTLEMENTS: AgentConnector = {
  name: "Pine Labs Settlements",
  description: "Read settlement batches, credits and deductions.",
  logo: "/logos/pine-labs/pine-labs-icon-white.svg",
}

export const MARKETPLACE_AGENTS: MarketplaceAgent[] = [
  {
    id: CHARGEBACK_AGENT_ID,
    kind: "chat",
    name: CHARGEBACK_AGENT.name,
    cardDescription:
      "Investigates disputes, collects evidence, and prepares responses to protect your earnings.",
    visual: {
      imageSrc: CHARGEBACK_AGENT.imageSrc,
      imageTintClassName: CHARGEBACK_AGENT.imageTintClassName,
      heroImageClassName: CHARGEBACK_AGENT.heroImageClassName,
    },
    section: "recommended",
    categories: ["risk", "payments"],
    price: "₹12",
    pricingLabel: "₹12 per chargeback",
    users: "1.2k",
    rating: 4,
    reviewCount: 12,
    successRate: "100%",
    detail: {
      tagline:
        "Your AI-powered dispute assistant that helps you manage chargebacks effortlessly. It investigates disputed transactions, gathers supporting evidence, and prepares responses to help you protect your earnings.",
      about:
        "The Chargeback Agent helps you handle payment disputes without the manual effort. It understands why a transaction was disputed, collects relevant evidence, and prepares responses on your behalf—helping you save time and protect your revenue.",
      capabilities: [
        {
          title: "Understand disputes instantly",
          description:
            "Automatically analyses chargebacks, explains dispute reasons, and identifies the actions required.",
          icon: "message-search",
        },
        {
          title: "Gather supporting evidence",
          description:
            "Collects transaction records, payment details, and relevant documents to help build your case.",
          icon: "folder-open",
        },
        {
          title: "Prepare dispute responses",
          description:
            "Creates evidence-backed responses for your review, helping you challenge eligible chargebacks with confidence.",
          icon: "shield-tick",
        },
      ],
      steps: [
        {
          title: "Review chargeback",
          description: "Spots new chargebacks, explains the reason and flags cases close to their deadline.",
          icon: "search-status",
        },
        {
          title: "Gather evidence",
          description: "Pulls chargeslips, payment records, invoices and delivery proof from your connected tools.",
          icon: "folder-open",
        },
        {
          title: "Prepare response",
          description: "Drafts a rebuttal letter with every document attached, ready for you to check.",
          icon: "document-text",
        },
        {
          title: "Approve and submit",
          description:
            "You sign and approve the letter. The agent emails it and tracks the case until the bank decides.",
          icon: "user-tick",
        },
      ],
      connectors: [
        PINE_LABS_PAYMENTS,
        {
          name: "ZOHO Books",
          description: "Access invoices, order details, and delivery information.",
          logo: "/logos/brands/zoho-books.svg",
        },
        {
          name: "DHL Delivery",
          description: "Access shipment tracking, delivery status, and proof of delivery.",
          logo: "/logos/brands/dhl.svg",
        },
        {
          name: "Intercom Customer Support",
          description: "Retrieve customer interactions and supporting communications.",
          logo: "/logos/brands/intercom.svg",
        },
      ],
      faqs: [
        {
          question: "What is a chargeback?",
          answer:
            "A chargeback occurs when a customer disputes a transaction with their bank, potentially resulting in a payment reversal.",
        },
        {
          question: "Can the agent help recover my money?",
          answer:
            "Yes. The agent builds an evidence-backed rebuttal for eligible chargebacks. If the bank rules in your favour, the amount is credited back in your next settlement.",
        },
        {
          question: "Will the agent automatically respond to disputes?",
          answer:
            "No. The agent prepares the response, but nothing is sent to the bank until you review and approve it.",
        },
        {
          question: "What happens if additional evidence is needed?",
          answer:
            "The agent tells you exactly what is missing and asks to connect the right tool, or lets you upload the document yourself.",
        },
        {
          question: "Can I track my chargeback status?",
          answer:
            "Yes. Every case shows its deadline and status, and the agent messages you as soon as the bank decides.",
        },
      ],
      reviews: [
        {
          author: "Kavya Fashion House",
          date: "April 15, 2024",
          rating: 5,
          body: "The Chargeback Agent saved us hours of manual work. It quickly identified disputed transactions and helped us prepare strong responses. Highly recommend for any Indian e-commerce business.",
        },
        {
          author: "Gunsbery Drinks",
          date: "April 15, 2024",
          rating: 5,
          body: "This tool is a game changer for our payment dispute process. It gathered all necessary evidence automatically and made responding to chargebacks much easier. Our recovery rate has improved significantly.",
        },
      ],
      preview: [
        "You have 3 chargebacks requiring attention, worth ₹9,997.",
        "I've gathered the evidence for CB-24116 (₹4,299) and CB-24118 (₹2,199). CB-24117 for ₹3,499 is due first, on 16 Oct.",
        "I've prepared a response for your review.",
      ],
      morePreviews: [
        [
          "CB-24116 for ₹4,299 is submitted to the bank, 10 days before the deadline.",
          "All 6 documents came from Pine Labs, Zoho Books and Intercom.",
        ],
        [
          "CB-24117 for ₹3,499 needs proof of delivery.",
          "Connect DHL and I'll attach it for you.",
        ],
      ],
    },
  },
  {
    id: "local-ads",
    kind: "app",
    launchHref: "/pine-ai/agents/local-ads/onboarding/step1",
    name: "Market Agent",
    cardDescription:
      "Describe your business and the agent creates, launches and optimises Google Ads that bring customers to your store.",
    visual: DEFAULT_AGENT_VISUAL,
    section: "recommended",
    categories: ["sales"],
    price: "Free",
    pricingLabel: "Free · you pay Google for ad spend",
    users: "2.4k",
    rating: 4,
    reviewCount: 312,
    successRate: "92%",
    detail: {
      tagline:
        "Turn Google searches into store visits. The agent researches your market, writes the ads, makes the creatives and keeps tuning them, with your approval at every step.",
      about:
        "Market Agent helps your store reach the right customers on Google without managing complicated campaigns. Describe your business in plain words and the agent builds a Search, Performance Max or Demand Gen campaign with keywords, copy and creatives, then keeps optimising budget and keywords on live performance.",
      capabilities: [
        {
          title: "Build the campaign for you",
          description: "Picks the campaign type for your goal and writes keywords, headlines and descriptions from your brief.",
        },
        {
          title: "Generate creatives",
          description: "Makes image and video creatives in the right sizes for Search, YouTube, Discover and Gmail.",
        },
        {
          title: "Keep optimising",
          description: "Tunes budget, keywords and creatives on live results, and flags anything that needs your approval.",
        },
      ],
      steps: [
        {
          title: "Link Google Ads",
          description: "Sign in with Google and pick the Ads account to use. Only one account is active at a time.",
          icon: "link",
        },
        {
          title: "Describe your business",
          description: "Tell the agent what you sell, where your stores are and what you want more of.",
          icon: "message-search",
        },
        {
          title: "Review and publish",
          description: "Check the keywords, copy and creatives the agent prepared, then publish in one tap.",
          icon: "magic-star",
        },
        {
          title: "Optimise",
          description: "The agent keeps tuning the campaign and reports results in Campaigns.",
          icon: "trend-up",
        },
      ],
      connectors: [
        {
          name: "Google Ads",
          description: "Create campaigns, publish ads and read performance.",
          logo: "/logos/brands/google-ads.svg",
        },
        PINE_LABS_PAYMENTS,
        {
          name: "Google Business Profile",
          description: "Use your store addresses, hours and reviews in ads.",
          logo: "/logos/brands/google.svg",
        },
        {
          name: "WhatsApp Business",
          description: "Send leads and campaign updates to your phone.",
          logo: "/logos/upi-apps/whatsapp-circle.svg",
        },
      ],
      faqs: [
        {
          question: "Do I need to know Google Ads?",
          answer: "No. Describe your business in plain words and the agent sets up the campaign. You approve everything before it goes live.",
        },
        {
          question: "How much does it cost?",
          answer: "The agent is free. You set a daily budget and pay Google directly for the ad spend.",
        },
        {
          question: "Which campaign types are supported?",
          answer: "Search, Performance Max and Demand Gen. The agent recommends one based on your goal, like store visits or calls.",
        },
        {
          question: "Can I pause or change a campaign?",
          answer: "Yes. Pause, edit or end any campaign from Campaigns at any time.",
        },
      ],
      reviews: [
        {
          author: "Sugar & Spice Bakery",
          date: "May 6, 2024",
          rating: 5,
          body: "Set up my first Google Ads in 6 minutes. Weekend cake orders doubled by the second week.",
        },
        {
          author: "Bloom Salon",
          date: "April 30, 2024",
          rating: 4,
          body: "Never understood keywords. Now I don't have to. It just brings walk-ins to my salon.",
        },
      ],
      preview: [
        "Your Diwali gift hampers campaign reached 12,400 people near HSR Layout this week.",
        "Calls are up 2.1× and store visits up 38% since launch.",
        "I've moved ₹300 of budget to your best-performing keywords.",
      ],
      morePreviews: [
        ["Your new Diwali campaign is ready for review.", "I've made 6 creatives and 3 versions of the ad copy."],
        ["Google approved all your ads.", "The campaign goes live tomorrow at 9 am."],
      ],
    },
  },
  {
    id: "campaign-analyzer",
    kind: "chat",
    name: "Campaign Analyzer Agent",
    cardDescription: "Reviews your Meta Ads and shows how each campaign did against the period before.",
    visual: DEFAULT_AGENT_VISUAL,
    section: "recommended",
    categories: ["sales"],
    price: "Free",
    pricingLabel: "Free",
    users: "640",
    rating: 4,
    reviewCount: 58,
    successRate: "97%",
    detail: {
      tagline: "See how each Meta Ads campaign did this week, compared with the week before, from one read-only connection.",
      about:
        "Campaign Analyzer Agent reads one Meta ad account and reports spend, delivery and leads for the account and each campaign, as daily, weekly, monthly or custom reviews. The figures are calculated the same way every time and compared with the preceding period. It reports what Meta returns: it doesn't calculate sales or ROAS, and it can't change your campaigns.",
      capabilities: [
        {
          title: "Account information",
          description: "Reads the configured Meta account's ID, name, status, currency and timezone.",
        },
        {
          title: "Campaign inventory",
          description: "Lists each campaign's name, objective, status and dates.",
        },
        {
          title: "Campaign insights",
          description: "Reads summary or daily metrics for chosen campaigns, with breakdowns like age, region and device.",
        },
        {
          title: "Performance review",
          description: "Calculates account and campaign metrics, compares them with the previous period and notes any data gaps.",
        },
      ],
      steps: [
        {
          title: "Connect Meta",
          description: "Connect through Meta or enter an access token, and choose one ad account.",
          icon: "link",
        },
        {
          title: "Ask for a review",
          description: "Ask for a daily, weekly, monthly or custom period, or for one campaign.",
          icon: "message-search",
        },
        {
          title: "Read the report",
          description: "See spend, leads and cost per lead by campaign, against the period before.",
          icon: "chart-success",
        },
      ],
      connectors: [
        {
          name: "Meta Ads",
          description: "Read one ad account's campaigns and performance. Read-only (ads_read).",
        },
      ],
      faqs: [
        {
          question: "Can it pause or change my campaigns?",
          answer: "No. It only has read access to your Meta account, so changes stay in Meta Ads Manager.",
        },
        {
          question: "Does it show sales or ROAS?",
          answer: "No. This report does not calculate revenue, sales, ROAS, or payment attribution. Leads are as Meta reports them.",
        },
        {
          question: "Which ad platforms does it cover?",
          answer: "Meta Ads, for one connected ad account.",
        },
        {
          question: "What period does it compare against?",
          answer: "The immediately preceding period of the same length.",
        },
      ],
      reviews: [],
      preview: [
        "Last week you spent ₹2,800 on Meta Ads and got 77 leads.",
        "Leads are down 21.43% and cost per lead is up 49.69%.",
        "Diwali gift hampers got the most leads: 35 at ₹20 each.",
      ],
      morePreviews: [["You have 4 active campaigns, all with a leads objective."]],
    },
  },
  {
    id: "daily_business_snapshot",
    kind: "task",
    name: "Snapshot",
    cardDescription:
      "Runs every day and prepares a daily summary of business performance across stores and methods.",
    visual: AI_ASSISTANT_TASK_VISUALS.daily_business_snapshot,
    section: "recommended",
    categories: ["sales"],
    price: "Free",
    pricingLabel: "Free",
    users: "3.7k",
    rating: 3,
    reviewCount: 847,
    successRate: "99%",
    detail: {
      tagline:
        "A daily business summary across your stores, transaction trends and payment methods, delivered before you open.",
      about:
        "Snapshot reviews yesterday's performance every morning and tells you what changed: sales by store, success rates, payment method mix and anything that needs a look. You start the day knowing where to focus, without opening a single report.",
      capabilities: [
        {
          title: "Summarise yesterday",
          description: "Totals, success rate and average ticket size for every store, in one short message.",
        },
        {
          title: "Spot what changed",
          description: "Highlights stores and payment methods that moved meaningfully versus last week.",
        },
        {
          title: "Suggest next steps",
          description: "Points out the one or two things worth acting on today, like a store to call or a device to check.",
        },
      ],
      steps: [
        {
          title: "Pick stores and time",
          description: "Choose the stores, payment methods and the time you want your summary.",
          icon: "calendar-tick",
        },
        {
          title: "Read your data",
          description: "Every night the agent reads your Pine Labs transactions and settlements.",
          icon: "folder-open",
        },
        {
          title: "Spot what changed",
          description: "Compares yesterday with last week and flags the stores or methods that moved.",
          icon: "chart-success",
        },
        {
          title: "Deliver the summary",
          description: "A short summary lands in Guide before you open, and on WhatsApp if you like.",
          icon: "send-square",
        },
      ],
      connectors: [
        PINE_LABS_PAYMENTS,
        PINE_LABS_SETTLEMENTS,
        {
          name: "ZOHO Books",
          description: "Read sales invoices and returns for each store.",
          logo: "/logos/brands/zoho-books.svg",
        },
        {
          name: "WhatsApp Business",
          description: "Send the daily summary to you and your store managers.",
          logo: "/logos/upi-apps/whatsapp-circle.svg",
        },
      ],
      faqs: [
        {
          question: "When does the summary arrive?",
          answer: "At the time you choose when scheduling the task, every day. Most merchants pick 8 am.",
        },
        {
          question: "Can I choose which stores are included?",
          answer: "Yes. You can include all stores or pick specific ones, and change this anytime.",
        },
        {
          question: "What counts as a meaningful change?",
          answer: "The agent compares each store with its own last four weeks, so it only flags moves that are unusual for that store.",
        },
        {
          question: "Can my store managers get it too?",
          answer: "Yes. Connect WhatsApp Business and add their numbers. Each manager can get only their own store.",
        },
        {
          question: "Can I pause it?",
          answer: "Yes. Pause or resume it anytime from Scheduled tasks.",
        },
      ],
      reviews: [
        {
          author: "Anand Sweets",
          date: "May 2, 2024",
          rating: 4,
          body: "The morning summary is the first thing I read. It is short and tells me which store to call. We caught a broken terminal at one branch before the weekend rush.",
        },
        {
          author: "Urban Brew Cafe",
          date: "April 28, 2024",
          rating: 5,
          body: "I run four outlets and used to check each dashboard every morning. Now one message tells me how yesterday went and what to look at first.",
        },
      ],
      preview: [
        "Yesterday you processed ₹4.8L across 6 stores, up 6% on last week.",
        "Whitefield's UPI success rate dropped to 91%. Worth a check.",
        "I've shared the full store-wise summary in Guide.",
      ],
      morePreviews: [
        [
          "Koramangala had its best Saturday this month at ₹1.2L.",
          "Card payments made up 58% of sales, up from 51% last week.",
        ],
        [
          "Average ticket size fell 8% at HSR Layout.",
          "Most of the drop came from UPI orders under ₹200.",
        ],
      ],
      previewChat: [
        { from: "agent", text: "Good morning! Yesterday you processed ₹4.8L across 6 stores, up 6% on last week." },
        { from: "user", text: "Nice. Anything I should check?" },
        { from: "agent", text: "Whitefield's UPI success rate dropped to 91%. Worth a call to the store." },
        { from: "user", text: "Thanks, calling them now 👍" },
      ],
    },
  },
  {
    id: "payment_failure_spike_alert",
    kind: "task",
    name: "Spike Alert",
    cardDescription:
      "Detects when payment failures increase meaningfully versus the merchant’s normal baseline.",
    visual: AI_ASSISTANT_TASK_VISUALS.payment_failure_spike_alert,
    section: "recommended",
    categories: ["payments", "risk"],
    price: "Free",
    pricingLabel: "Free",
    users: "5.1k",
    rating: 2,
    reviewCount: 615,
    successRate: "97%",
    detail: {
      tagline:
        "Alerts you when payment failures rise above your normal baseline, split by store, device and method.",
      about:
        "Spike Alert watches failure rates continuously and only alerts you when something is genuinely off, so you can fix a terminal or network issue before it costs sales.",
      capabilities: [
        { title: "Learn your baseline", description: "Understands normal failure rates for each store, device and payment method." },
        { title: "Detect spikes", description: "Flags meaningful increases instead of everyday noise." },
        { title: "Point to the cause", description: "Shows whether a device, a method or a bank is behind the spike." },
      ],
      steps: [
        { title: "Set up", description: "Choose the stores and the sensitivity you want." },
        { title: "Monitor", description: "The agent compares live failures with your baseline." },
        { title: "Alert", description: "You get an alert with the likely cause and a suggested fix." },
      ],
      connectors: [PINE_LABS_PAYMENTS],
      faqs: [
        { question: "How is a spike defined?", answer: "A meaningful increase over the usual failure rate for that store, device and method at that time of day." },
        { question: "Will I get too many alerts?", answer: "No. Alerts are grouped and only sent when the change is significant." },
      ],
      reviews: [
        { author: "GD Electronics", date: "March 9, 2024", rating: 3, body: "Caught a faulty terminal at our MG Road store within the hour." },
      ],
      preview: ["Card failures at Koramangala are 3x higher than usual in the last hour.", "Most failures come from device DEV-104."],
    },
  },
  {
    id: "settlement_reconciliation_recon",
    kind: "task",
    name: "Transaction & Settlement Recon",
    cardDescription:
      "Runs after the latest settlement and prepares transaction-level reconciliation for the merchant.",
    visual: AI_ASSISTANT_TASK_VISUALS.settlement_reconciliation_recon,
    section: "featured",
    categories: ["settlements", "payments"],
    price: "Free",
    pricingLabel: "Free",
    users: "2.9k",
    rating: 4,
    reviewCount: 274,
    successRate: "99%",
    detail: {
      tagline:
        "Reconciles every settlement against your transactions and flags anything that does not match.",
      about:
        "After each settlement lands, the agent matches it to the underlying transactions, explains deductions and lists exceptions that need your attention.",
      capabilities: [
        { title: "Match settlements", description: "Ties each settlement credit back to its transactions." },
        { title: "Explain deductions", description: "Breaks down MDR, refunds, chargebacks and holds." },
        { title: "Flag exceptions", description: "Lists unmatched or short-settled transactions for review." },
      ],
      steps: [
        { title: "Trigger", description: "Runs automatically after each settlement." },
        { title: "Reconcile", description: "Matches settlement lines with transaction records." },
        { title: "Report", description: "Sends a summary with exceptions to review." },
      ],
      connectors: [PINE_LABS_SETTLEMENTS, PINE_LABS_PAYMENTS],
      faqs: [
        { question: "When does the reconciliation run?", answer: "Shortly after each settlement is credited to your bank account." },
        { question: "What counts as an exception?", answer: "Any transaction that is missing, short-settled or deducted without a matching reason." },
      ],
      reviews: [
        { author: "Apollo Stores", date: "February 21, 2024", rating: 4, body: "Our finance team stopped doing this in spreadsheets." },
      ],
      preview: ["Settlement of ₹48,320 matched 312 of 314 transactions.", "2 transactions worth ₹1,940 are short-settled."],
    },
  },
  {
    id: "refund_watchman",
    kind: "task",
    name: "Refund Watchman",
    cardDescription: "Runs daily refund analysis and detects refund spikes by store and method.",
    visual: AI_ASSISTANT_TASK_VISUALS.refund_watchman,
    section: "featured",
    categories: ["payments", "risk"],
    price: "Free",
    pricingLabel: "Free",
    users: "7.3k",
    rating: 1,
    reviewCount: 983,
    successRate: "96%",
    detail: {
      tagline: "Watches refunds every day and flags unusual spikes by store and payment method.",
      about:
        "Refund Watchman analyses refunds daily so you notice misuse or operational issues early, before they add up.",
      capabilities: [
        { title: "Track refunds", description: "Daily refund counts and values for every store." },
        { title: "Detect spikes", description: "Flags stores or methods with unusual refund activity." },
        { title: "Highlight patterns", description: "Shows repeat customers, cashiers or times behind refunds." },
      ],
      steps: [
        { title: "Schedule", description: "Choose when the daily check runs." },
        { title: "Analyse", description: "The agent reviews yesterday's refunds against your normal levels." },
        { title: "Alert", description: "You get a summary and alerts for anything unusual." },
      ],
      connectors: [PINE_LABS_PAYMENTS],
      faqs: [
        { question: "Does it block refunds?", answer: "No. It only analyses refunds and alerts you." },
        { question: "Can I change what counts as unusual?", answer: "Yes. Adjust the threshold when configuring the task." },
      ],
      reviews: [
        { author: "Sandowitch", date: "January 12, 2024", rating: 2, body: "Useful, but I would like fewer alerts on weekends." },
      ],
      preview: ["Refunds at HSR Layout were ₹6,200 yesterday, 4x the usual.", "Most were UPI refunds between 8 and 9 pm."],
    },
  },
  {
    id: "low_payment_volume_alert",
    kind: "task",
    name: "Volume Alert",
    cardDescription:
      "Detects when transaction count or value drops sharply for a store during its usual active hours.",
    visual: AI_ASSISTANT_TASK_VISUALS.low_payment_volume_alert,
    section: "featured",
    categories: ["sales"],
    price: "Free",
    pricingLabel: "Free",
    users: "4.6k",
    rating: 3,
    reviewCount: 761,
    successRate: "98%",
    detail: {
      tagline: "Alerts you when a store goes unusually quiet during its normal business hours.",
      about:
        "Volume Alert learns each store's usual rhythm and tells you when transactions drop sharply, which often means a device is offline or the store is closed unexpectedly.",
      capabilities: [
        { title: "Learn store rhythm", description: "Understands normal volume by store, day and hour." },
        { title: "Detect drops", description: "Flags sharp drops in count or value during active hours." },
        { title: "Suggest checks", description: "Points to devices that went quiet so you can follow up." },
      ],
      steps: [
        { title: "Set up", description: "Choose stores and active hours." },
        { title: "Monitor", description: "The agent compares live volume with the usual pattern." },
        { title: "Alert", description: "You get an alert when a store goes unusually quiet." },
      ],
      connectors: [PINE_LABS_PAYMENTS],
      faqs: [
        { question: "What is a sharp drop?", answer: "A significant fall in transactions compared with that store's usual level for the same hour." },
        { question: "Does it work for new stores?", answer: "It needs about two weeks of history to learn a store's pattern." },
      ],
      reviews: [
        { author: "Asha Stores", date: "March 30, 2024", rating: 3, body: "Told us a terminal was offline before the store manager noticed." },
      ],
      preview: ["Jayanagar has had no card transactions for 45 minutes during peak hours.", "Device DEV-105 last synced at 6:12 pm."],
    },
  },
]

/** Agent shown in the "Agent of the week" hero. */
export const AGENT_OF_THE_WEEK_ID = "daily_business_snapshot"

export function getMarketplaceAgent(id: string) {
  return MARKETPLACE_AGENTS.find((agent) => agent.id === id) ?? null
}

/** Where an agent's primary action goes. */
export function getAgentLaunchHref(agent: MarketplaceAgent) {
  if (agent.launchHref) return agent.launchHref
  return agent.kind === "chat"
    ? `/pine-ai/agents/${agent.id}/chat`
    : `/pine-ai?view=task-builder&source=template&task=${encodeURIComponent(agent.id)}`
}
