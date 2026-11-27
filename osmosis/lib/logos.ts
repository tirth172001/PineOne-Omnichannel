// Brand logo registry for banks and UPI apps.
//
// Sources:
// - Bank logos and symbols: github.com/praveenpuglia/indian-banks
//   (`public/logos/banks/<ifsc-prefix>/{logo,symbol}.svg`). No licence file;
//   prototype use only until official brand assets are confirmed.
// - UPI app icons: the merchant-supplied "UPI Logos" set
//   (`public/logos/upi-apps/<slug>-{circle,square}.svg`, 48x48). "circle"
//   is an inset mark for round crops, "square" fills the tile.

export type BankLogo = { code: string; name: string; logo: string; symbol: string }
export type UpiAppShape = "circle" | "square"
export type UpiAppLogo = { slug: string; name: string; src: (shape?: UpiAppShape) => string }

const BANKS: { code: string; name: string; aliases?: string[] }[] = [
  { code: "airp", name: "Airtel Payments Bank", aliases: ["Airtel"] },
  { code: "aubl", name: "AU Small Finance Bank", aliases: ["AU Bank"] },
  { code: "barb", name: "Bank of Baroda", aliases: ["BoB"] },
  { code: "bdbl", name: "Bandhan Bank" },
  { code: "bkid", name: "Bank of India", aliases: ["BOI"] },
  { code: "cbin", name: "Central Bank of India" },
  { code: "ciub", name: "City Union Bank", aliases: ["CUB"] },
  { code: "cnrb", name: "Canara Bank" },
  { code: "csbk", name: "CSB Bank" },
  { code: "dcbl", name: "DCB Bank" },
  { code: "dlxb", name: "Dhanlaxmi Bank", aliases: ["Dhanalakshmi Bank"] },
  { code: "esmf", name: "ESAF Small Finance Bank" },
  { code: "fdrl", name: "Federal Bank" },
  { code: "fino", name: "FINO Payments Bank" },
  { code: "hdfc", name: "HDFC Bank", aliases: ["HDFC"] },
  { code: "ibkl", name: "IDBI Bank", aliases: ["IDBI"] },
  { code: "icic", name: "ICICI Bank", aliases: ["ICICI"] },
  { code: "idfb", name: "IDFC First Bank", aliases: ["IDFC"] },
  { code: "idib", name: "Indian Bank" },
  { code: "indb", name: "IndusInd Bank" },
  { code: "ioba", name: "Indian Overseas Bank", aliases: ["IOB"] },
  { code: "jaka", name: "Jammu and Kashmir Bank", aliases: ["J&K Bank"] },
  { code: "jiop", name: "Jio Payments Bank" },
  { code: "karb", name: "Karnataka Bank" },
  { code: "kkbk", name: "Kotak Mahindra Bank", aliases: ["Kotak", "Kotak Bank"] },
  { code: "kvbl", name: "Karur Vysya Bank", aliases: ["KVB"] },
  { code: "mahb", name: "Bank of Maharashtra" },
  // The source marks the Nainital Bank logo as needing review.
  { code: "ntbl", name: "Nainital Bank" },
  { code: "psib", name: "Punjab and Sind Bank" },
  { code: "punb", name: "Punjab National Bank", aliases: ["PNB"] },
  { code: "pytm", name: "Paytm Payments Bank" },
  { code: "ratn", name: "RBL Bank", aliases: ["RBL"] },
  { code: "sbin", name: "State Bank of India", aliases: ["SBI"] },
  { code: "scbl", name: "Standard Chartered Bank", aliases: ["Standard Chartered"] },
  { code: "sibl", name: "South Indian Bank" },
  { code: "tmbl", name: "Tamilnad Mercantile Bank", aliases: ["TMB"] },
  { code: "ubin", name: "Union Bank of India", aliases: ["Union Bank"] },
  { code: "ucba", name: "UCO Bank" },
  { code: "ujvn", name: "Ujjivan Small Finance Bank" },
  { code: "utib", name: "Axis Bank", aliases: ["Axis"] },
  { code: "yesb", name: "Yes Bank" },
]

const UPI_APPS: { slug: string; name: string; aliases?: string[] }[] = [
  { slug: "googlepay", name: "Google Pay", aliases: ["GPay", "Tez"] },
  { slug: "phonepe", name: "PhonePe" },
  { slug: "paytm", name: "Paytm" },
  { slug: "bhim", name: "BHIM", aliases: ["BHIM UPI"] },
  { slug: "amazonpay", name: "Amazon Pay" },
  { slug: "cred", name: "CRED" },
  { slug: "mobikwik", name: "MobiKwik" },
  { slug: "navi", name: "Navi" },
  { slug: "whatsapp", name: "WhatsApp", aliases: ["WhatsApp Pay"] },
  { slug: "samsung-pay", name: "Samsung Pay" },
  { slug: "slice", name: "slice" },
  { slug: "jupiter", name: "Jupiter" },
  { slug: "groww", name: "Groww" },
  { slug: "tataneu", name: "Tata Neu" },
  { slug: "flipkart", name: "Flipkart" },
  { slug: "make-my-trip", name: "MakeMyTrip" },
  { slug: "fampay", name: "FamPay" },
  { slug: "kiwi", name: "Kiwi" },
  { slug: "niyo-global", name: "Niyo Global" },
  { slug: "dhani", name: "Dhani" },
  { slug: "bajaj-finserv", name: "Bajaj Finserv" },
  { slug: "omnicard", name: "OmniCard" },
  { slug: "ultracash", name: "Ultracash" },
  { slug: "timepay", name: "TimePay" },
  { slug: "digikhata", name: "DigiKhata" },
  { slug: "shriram-one", name: "Shriram One" },
  { slug: "aditya-birla-capital-digital", name: "Aditya Birla Capital" },
  // Bank UPI apps.
  { slug: "state-bank-of-india-apps", name: "SBI (YONO)", aliases: ["YONO", "YONO SBI"] },
  { slug: "hdfc-bank-apps", name: "HDFC Bank app", aliases: ["HDFC PayZapp", "PayZapp"] },
  { slug: "icici-bank-apps", name: "ICICI iMobile Pay", aliases: ["iMobile", "iMobile Pay"] },
  { slug: "axis-bank-apps", name: "Axis Bank app" },
  { slug: "kotak-mahindra-bank-apps", name: "Kotak app" },
  { slug: "punjab-national-bank-apps", name: "PNB ONE" },
  { slug: "bank-of-baroda-apps", name: "bob World" },
  { slug: "yes-bank-apps", name: "Yes Bank app" },
  { slug: "union-bank-apps", name: "Union Bank app" },
  { slug: "canara-bank-apps", name: "Canara Bank app" },
  { slug: "india-post-payments-bank-apps", name: "IPPB app" },
  { slug: "airtel-payments-bank-apps", name: "Airtel Thanks" },
  { slug: "jio-payments-bank-apps", name: "Jio Payments Bank app" },
]

function normalise(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(the|ltd|limited)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const bankIndex = new Map<string, BankLogo>()
for (const bank of BANKS) {
  const entry: BankLogo = {
    code: bank.code,
    name: bank.name,
    logo: `/logos/banks/${bank.code}/logo.svg`,
    symbol: `/logos/banks/${bank.code}/symbol.svg`,
  }
  for (const key of [bank.code, bank.name, ...(bank.aliases ?? [])]) {
    bankIndex.set(normalise(key), entry)
  }
}

const upiIndex = new Map<string, UpiAppLogo>()
for (const app of UPI_APPS) {
  const entry: UpiAppLogo = {
    slug: app.slug,
    name: app.name,
    src: (shape = "circle") => `/logos/upi-apps/${app.slug}-${shape}.svg`,
  }
  for (const key of [app.slug, app.name, ...(app.aliases ?? [])]) {
    upiIndex.set(normalise(key), entry)
  }
}

/** Looks up a bank by name, short name or IFSC prefix (e.g. "HDFC Bank", "SBI", "utib"). */
export function getBankLogo(nameOrCode: string | undefined | null): BankLogo | null {
  if (!nameOrCode) return null
  return bankIndex.get(normalise(nameOrCode)) ?? bankIndex.get(normalise(nameOrCode.slice(0, 4))) ?? null
}

/** Looks up a UPI app by name or alias (e.g. "Google Pay", "GPay", "PhonePe"). */
export function getUpiAppLogo(name: string | undefined | null): UpiAppLogo | null {
  if (!name) return null
  return upiIndex.get(normalise(name)) ?? null
}

// Other brand assets. "tile" logos carry their own background; "icon" logos
// are bare glyphs; "wordmark" logos are horizontal text marks.
export type BrandLogo = { name: string; src: string; kind: "tile" | "icon" | "wordmark" }

export const BRAND_LOGOS = {
  pineLabsWordmark: { name: "Pine Labs", src: "/logos/pine-labs/pine-labs-wordmark.svg", kind: "wordmark" },
  pineLabsIcon: { name: "Pine Labs", src: "/logos/pine-labs/pine-labs-icon.svg", kind: "tile" },
  // New teal Pine One brand. The app shell still uses /one.svg and /pineone.svg.
  pineOneWordmark: { name: "Pine One", src: "/logos/pine-labs/pine-one-wordmark.svg", kind: "wordmark" },
  pineOneStacked: { name: "Pine Labs One", src: "/logos/pine-labs/pine-one-stacked.svg", kind: "wordmark" },
  setu: { name: "Setu", src: "/logos/brands/setu.svg", kind: "tile" },
  shiprocket: { name: "Shiprocket", src: "/logos/brands/shiprocket.svg", kind: "tile" },
  zohoBooks: { name: "Zoho Books", src: "/logos/brands/zoho-books.svg", kind: "tile" },
  gmail: { name: "Gmail", src: "/logos/brands/gmail.svg", kind: "icon" },
  outlook: { name: "Outlook", src: "/logos/brands/outlook.svg", kind: "icon" },
  quickbooks: { name: "QuickBooks", src: "/logos/brands/quickbooks.svg", kind: "icon" },
  // DHL and Intercom marks from Simple Icons (CC0), set on brand-colour tiles.
  dhl: { name: "DHL", src: "/logos/brands/dhl.svg", kind: "tile" },
  intercom: { name: "Intercom", src: "/logos/brands/intercom.svg", kind: "tile" },
} satisfies Record<string, BrandLogo>
