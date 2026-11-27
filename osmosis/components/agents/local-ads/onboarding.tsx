"use client"

/* Ported as-is from the Market Agent prototype; these rules flag prototype
   patterns (copy apostrophes, mock data effects) rather than bugs. */
/* eslint-disable react/no-unescaped-entities, react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @next/next/no-img-element */
import { Link, useNavigate, useRouteParams, useRouteSearch } from "@/components/agents/local-ads/router";
import { useRef, useState } from "react";
import { ProgressStepper } from "@/components/ui/progress-stepper";
import {
  Sparkles,
  Target,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  MapPin,
  HelpCircle,
  ChevronDown,
  ShoppingBag,
  Wrench,
  X,
  
  Info,
  Globe,
  MessageCircle,
  AlertTriangle,
  RefreshCw,
  Lock,
  Shield,
  Plus,
  Trash2,
  Building2,
  Upload,
  Image as ImageIcon,
  WalletCards,

} from "@/components/agents/local-ads/icons";
import { AppShell, AppShellFooter } from "@/components/agents/local-ads/app-shell";
import { typeOut, useDemoKeys } from "@/lib/demo-keys";
import { saveLinkedAccount } from "@/lib/agents/local-ads/linked-account";
import { AdsBrandLogo } from "@/components/agents/local-ads/brand-logo";

type StepKey = "ads" | "business";

type AdsCustomer = {
  id: string; // formatted customer ID, e.g. 742-119-3308
  name: string;
  currency: string;
  timezone: string;
  status: "Active" | "Paused" | "Suspended";
  manager?: boolean;
  alreadyLinked?: boolean;
};

/** Mock Google Ads accounts reachable by the signed-in Gmail account.
 *  hello@ → several accounts (multi-account flow)
 *  orders@ → exactly one account (single-account flow) */
const ADS_CUSTOMERS_BY_EMAIL: Record<string, AdsCustomer[]> = {
  "hello@crumbcompany.in": [
    {
      id: "742-119-3308",
      name: "The Crumb Company — HSR Layout",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Active",
    },
    {
      id: "913-556-2210",
      name: "The Crumb Company — Catering",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Active",
    },
    {
      id: "508-334-9071",
      name: "The Crumb Company Online Store",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Paused",
    },
    {
      id: "220-847-6613",
      name: "The Crumb Company Manager Account",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Active",
      manager: true,
    },
  ],
  "orders@crumbcompany.in": [
    {
      id: "486-702-1145",
      name: "Crumb Company Orders",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Active",
    },
  ],
  default: [
    {
      id: "486-702-1145",
      name: "Crumb Company Orders",
      currency: "INR",
      timezone: "Asia/Kolkata",
      status: "Active",
    },
  ],
};


/** Stores already created by the merchant in Pine Labs (mock). */
const PINE_STORES: { id: string; name: string; address: string }[] = [
  {
    id: "PL-1044",
    name: "The Crumb Company — HSR Layout",
    address: "27th Main Rd, Sector 2, HSR Layout, Bengaluru 560102",
  },
];

const steps: {
  key: StepKey;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { key: "ads", label: "Google Ads Account", icon: GoogleAdsLogo },
  { key: "business", label: "Business & products", icon: FileText },
];

export function Onboarding() {
  const { step } = useRouteParams<Record<string, string>>();
  const { relink } = useRouteSearch<Record<string, string | undefined>>();
  const relinkOnly = relink === "1";
  const navigate = useNavigate();
  const parsed = Number.parseInt(String(step).replace(/[^0-9]/g, ""), 10);
  const current = relinkOnly
    ? 0
    : Number.isFinite(parsed)
      ? Math.min(Math.max(parsed - 1, 0), steps.length - 1)
      : 0;
  const goToStep = (i: number) =>
    navigate({
      to: "/onboarding/$step",
      params: { step: `step${Math.min(Math.max(i, 0), steps.length - 1) + 1}` },
      search: {},
    });

  // Google Ads OAuth (mock browser window)
  const [adsOAuth, setAdsOAuth] = useState<"idle" | "chooser" | "consent" | "connecting" | "error">(
    "idle",
  );
  const [adsConnected, setAdsConnected] = useState(false);
  const [adsAccountEmail, setAdsAccountEmail] = useState("");
  const [oauthError, setOauthError] = useState<string>("");
  const [adsHelp, setAdsHelp] = useState(false);
  // Google Ads customer (account) selection after OAuth
  const [adsCustomers, setAdsCustomers] = useState<AdsCustomer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerConfirmed, setCustomerConfirmed] = useState(false);
  const selectedCustomer = adsCustomers.find((c) => c.id === selectedCustomerId) ?? null;


  // Business
  const [businessType, setBusinessType] = useState<"product" | "service" | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [logoName, setLogoName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [logoError, setLogoError] = useState("");
  const [businessDesc, setBusinessDesc] = useState("");
  const [website, setWebsite] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  // Stores created in Pine Labs, to be mapped to a Google Maps link
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([PINE_STORES[0]!.id]);
  const [storeLinks, setStoreLinks] = useState<Record<string, string>>({});
  const [storePickerOpen, setStorePickerOpen] = useState(false);
  const setStoreLink = (id: string, v: string) =>
    setStoreLinks((prev) => ({ ...prev, [id]: v }));

  const isValidMapsLink = (l: string) =>
    l.trim().length > 0 && /maps\.(app\.)?goo|google\.[a-z.]+\/maps/.test(l);
  const hasStore = selectedStoreIds.some((id) => isValidMapsLink(storeLinks[id] ?? ""));


  const onLogoPick = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "image/png") {
      setLogoError("Logo must be a PNG file.");
      return;
    }
    // Google Ads LOGO asset limit: 5120 KB
    if (file.size > 5 * 1024 * 1024) {
      setLogoError("Logo file must be 5 MB or smaller (Google's limit).");
      return;
    }
    const url = URL.createObjectURL(file);
    // Google requires square (1:1), min 128 × 128 px; 1200 × 1200 recommended
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < 128 || img.naturalHeight < 128) {
        URL.revokeObjectURL(url);
        setLogoError(
          `Logo is ${img.naturalWidth}×${img.naturalHeight}px — Google needs at least 128×128px.`
        );
        return;
      }
      if (img.naturalWidth !== img.naturalHeight) {
        URL.revokeObjectURL(url);
        setLogoError("Logo must be square (1:1 aspect ratio), e.g. 1200×1200px.");
        return;
      }
      setLogoError("");
      setLogoName(`${file.name} · ${img.naturalWidth}×${img.naturalHeight}px`);
      setLogoUrl(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setLogoError("Couldn't read this image. Please try another PNG.");
    };
    img.src = url;
  };

  const canNext = (() => {
    if (current === 0) return adsConnected && customerConfirmed && !!selectedCustomer;
    if (current === 1)
      return (
        businessType !== null &&
        businessName.trim().length >= 2 &&
        !!logoUrl &&
        businessDesc.trim().length >= 20 &&
        hasStore
      );
    return false;
  })();


  const isLast = current === steps.length - 1;

  const startAdsOAuth = () => {
    setOauthError("");
    setAdsOAuth("chooser");
  };
  const pickAdsAccount = (email: string) => {
    setAdsAccountEmail(email);
    setAdsOAuth("consent");
  };
  const grantAdsConsent = (shouldFail: boolean) => {
    setAdsOAuth("connecting");
    setTimeout(() => {
      if (shouldFail) {
        setOauthError(
          "Google denied access. This account can't link to a manager account, or consent was withdrawn.",
        );
        setAdsOAuth("error");
        return;
      }
      const list = ADS_CUSTOMERS_BY_EMAIL[adsAccountEmail] ?? ADS_CUSTOMERS_BY_EMAIL.default;
      setAdsCustomers(list);
      // Single account on this Gmail → pre-select it, merchant just confirms.
      setSelectedCustomerId(list.length === 1 ? list[0].id : "");
      setCustomerConfirmed(false);
      setAdsConnected(true);
      setAdsOAuth("idle");
    }, 1200);
  };

  // Recording mode: Ctrl + . walks setup for The Crumb Company, one action per
  // press, then continues into the Demand Gen campaign on the create screen.
  const demoStepRef = useRef(0);
  const demoTypingRef = useRef<(() => void) | null>(null);
  const demoType = (text: string, set: (v: string) => void, ms = 28) => {
    demoTypingRef.current = typeOut(text, set, () => (demoTypingRef.current = null), ms);
  };
  const DEMO_ACCOUNT = "hello@crumbcompany.in";
  const DEMO_CUSTOMER_ID = "742-119-3308";
  const DEMO_STORE_ID = PINE_STORES[0]!.id;
  const demoSteps: Array<() => void> = [
    // Step 1 · Google Account Link
    () => startAdsOAuth(),
    () => pickAdsAccount(DEMO_ACCOUNT),
    () => grantAdsConsent(false),
    () => setSelectedCustomerId(DEMO_CUSTOMER_ID),
    () => {
      const customer = adsCustomers.find((c) => c.id === DEMO_CUSTOMER_ID);
      setCustomerConfirmed(true);
      if (customer) {
        saveLinkedAccount({ email: DEMO_ACCOUNT, name: customer.name, customerId: customer.id, currency: customer.currency });
      }
    },
    () => goToStep(1),
    // Step 2 · Business & products
    () => setBusinessType("product"),
    () => demoType("The Crumb Company", setBusinessName, 45),
    () => {
      setLogoError("");
      setLogoName("the-crumb-company-logo.png · 376×376px");
      setLogoUrl("/agents/local-ads/crumb-company-logo.png");
    },
    () =>
      demoType(
        "The Crumb Company is a small neighbourhood bakery in HSR Layout, Bengaluru, known for fresh-baked buns with white butter and jam, bun maska and chai, and eggless cakes. We also make custom birthday cakes, cupcakes, and festive gift hampers. Most items are priced between ₹40 and ₹900, and cakes start at ₹650. Open daily 7am–10pm, with same-day cake orders before 2pm.",
        setBusinessDesc,
        12,
      ),
    () => demoType("https://maps.app.goo.gl/CrumbCompanyHSR", (v) => setStoreLink(DEMO_STORE_ID, v), 35),
    () => demoType("https://crumbcompany.in/", setWebsite, 45),
    () =>
      navigate({
        to: "/campaigns/create/$stage",
        params: { stage: "creation" },
        search: { first: "1", demo: "1" },
      }),
  ];
  useDemoKeys(() => {
    // A press while text is still typing finishes it instead of moving on.
    if (demoTypingRef.current) {
      demoTypingRef.current();
      return;
    }
    const step = demoStepRef.current;
    if (step >= demoSteps.length) return;
    demoStepRef.current = step + 1;
    demoSteps[step]!();
  });

  const disconnectAds = () => {
    setAdsConnected(false);
    setAdsCustomers([]);
    setSelectedCustomerId("");
    setCustomerConfirmed(false);
  };


  return (
    <AppShell
      title={relinkOnly ? "Link Google Ads account" : "Set up Market Agent"}
      merchantLabel="Setting up for"
      subtitle={
        relinkOnly
          ? "Sign in with Google and choose the Google Ads account to use."
          : "Takes about 2 minutes."
      }
    >
      <div className="mx-auto max-w-3xl">
        {relinkOnly ? null : (
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Step {current + 1} of {steps.length}
          </p>
        )}
        {relinkOnly ? null : (
          <ProgressStepper
            className="mb-8"
            steps={[
              { label: steps[0].label },
              { label: steps[1].label },
            ]}
            current={current}
            onSelect={goToStep}
          />
        )}

        {/* Steps sit straight on the page; the page is already a white card. */}
        <div className="pt-2">
          {/* STEP 1 — GOOGLE ADS */}
          {current === 0 && (
            <StepShell
              icon={GoogleAdsLogo}
              title="Google Account Link"
              subtitle="Sign in to link the Google Ads account your ads run from."
              action={
                adsConnected ? null : (
                  <button
                      type="button"
                      onClick={startAdsOAuth}
                      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-auto sm:w-auto sm:py-2.5"
                    >
                      <AdsBrandLogo brand="google" size={20} />
                      Sign in with Google
                    </button>
                )
              }
            >
              {!adsConnected ? (
                <div className="space-y-4">
                  {oauthError && (
                    <ErrorBanner
                      title="Couldn't connect Google Ads"
                      body={oauthError}
                      actionLabel="Try again"
                      onAction={startAdsOAuth}
                    />
                  )}

                  <button
                    onClick={() => setAdsHelp((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border bg-background px-3 py-1.5 text-left text-xs text-foreground hover:bg-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <HelpCircle className="h-3.5 w-3.5 text-foreground" />
                      No Google Ads account? Create one
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${adsHelp ? "rotate-180" : ""}`}
                    />
                  </button>

                  {adsHelp && (
                    <HowToCreate
                      steps={[
                        {
                          title: "Go to Google Ads",
                          body: "Open ads.google.com, tap Start now and sign in with your business account.",
                        },
                        {
                          title: "Skip the campaign wizard",
                          body: "Choose Switch to Expert Mode, then Create an account without a campaign.",
                        },
                        {
                          title: "Set country and currency",
                          body: "India, IST and INR. No billing details needed yet.",
                        },
                        {
                          title: "Come back and sign in",
                          body: "Tap Sign in with Google above.",
                        },
                      ]}
                      cta={{ label: "Open Google Ads", href: "https://ads.google.com" }}
                    />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <ConnectedCard
                    brand="google"
                    title="Signed in with Google"
                    meta={adsAccountEmail}
                    onDisconnect={disconnectAds}
                  />

                  {!customerConfirmed ? (
                    <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
                      <div className="flex items-start gap-2.5">
                        <AdsBrandLogo brand="google-ads" size={20} className="mt-0.5" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-foreground">
                            {adsCustomers.length === 1
                              ? "Confirm your Google Ads account"
                              : "Select the Google Ads account to link"}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {adsCustomers.length === 1
                              ? `Found on ${adsAccountEmail || "this Google account"}.`
                              : `${adsCustomers.length} accounts found on ${adsAccountEmail || "this Google account"}. You can change this later.`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        {adsCustomers.map((c) => {
                          const disabled = !!c.manager || c.status === "Suspended";
                          const active = selectedCustomerId === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => setSelectedCustomerId(c.id)}
                              className={`flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition ${
 disabled
 ? "cursor-not-allowed border-transparent bg-muted/50 opacity-60"
 : active
 ? "border-transparent bg-primary-soft "
 : "border-border bg-background hover:border-border hover:bg-muted"
 }`}
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
 active ? "border-transparent bg-foreground" : "border-border"
 }`}
                              >
                                {active && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-foreground">{c.name}</span>
                                  {c.manager && (
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                                      Manager (MCC)
                                    </span>
                                  )}
                                  {c.status !== "Active" && (
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                                      {c.status}
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                                  Customer ID {c.id}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {c.currency} · {c.timezone}
                                  {c.manager
                                    ? " · Can't run ads directly"
                                    : ""}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            setCustomerConfirmed(true);
                            if (selectedCustomer) {
                              saveLinkedAccount({
                                email: adsAccountEmail,
                                name: selectedCustomer.name,
                                customerId: selectedCustomer.id,
                                currency: selectedCustomer.currency,
                              });
                            }
                          }}
                          disabled={!selectedCustomer}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                        >
                          {adsCustomers.length === 1 ? "Use this account" : "Link this account"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        {adsCustomers.length > 1 && !selectedCustomer && (
                          <span className="text-xs text-muted-foreground">
                            Pick an account to continue.
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <ConnectedCard
                      brand="google-ads"
                      title={selectedCustomer?.name}
                      meta={adsAccountEmail}
                      onDisconnect={adsCustomers.length > 1 ? () => setCustomerConfirmed(false) : undefined}
                    />
                  )}

                  <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground">
                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                    <span>
                      <span className="font-semibold text-foreground">
                        Linked to the Pine Labs manager account (MCC 428-771-9032).
                      </span>{" "}
                      Billing stays in your Google Ads account. Disconnect any time.
                    </span>
                  </div>
                </div>
              )}

            </StepShell>
          )}

          {/* STEP 2 — BUSINESS */}
          {current === 1 && (
            <StepShell
              icon={FileText}
              title="Business & products"
              subtitle="What you sell and where to find you."
            >
              <div className="mb-5">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  What do you sell?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <TypeChoice
                    active={businessType === "product"}
                    onClick={() => setBusinessType("product")}
                    title="Product"
                    desc="Cakes, electronics, apparel"
                  />
                  <TypeChoice
                    active={businessType === "service"}
                    onClick={() => setBusinessType("service")}
                    title="Service"
                    desc="Salon, clinic, repairs"
                  />
                </div>
              </div>

              {/* Business name & logo — min-w-0 so a long file name can't widen the page */}
              <div className="mb-5 grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5" /> Business name
                  </label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value.slice(0, 25))}
                    placeholder="The Crumb Company"
                    maxLength={25}
                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Shown on your ads.
                    </p>
                    <span
                      className={`shrink-0 text-xs tabular-nums ${
 businessName.length >= 25 ? "font-semibold text-destructive" : "text-muted-foreground"
 }`}
                    >
                      {businessName.length}/25
                    </span>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <ImageIcon className="h-3.5 w-3.5" /> Business logo
                  </label>
                  <div className="rounded-lg border border-dashed border-border bg-surface px-3.5 py-2.5">
                    <div className="flex items-center gap-3">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Business logo preview"
                          className="h-10 w-10 shrink-0 rounded-lg border border-border object-contain"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <ImageIcon className="h-4 w-4" />
                        </span>
                      )}
                      {/* File name on the left, the upload button on the right. */}
                      <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {logoName || "PNG, up to 5 MB"}
                      </p>
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold whitespace-nowrap text-foreground hover:border-foreground">
                        <Upload className="h-3.5 w-3.5" />
                        {logoUrl ? "Replace" : "Upload PNG"}
                        <input
                          type="file"
                          accept="image/png"
                          className="hidden"
                          onChange={(e) => onLogoPick(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    {/* Logo preview as Google will render it */}
                    {logoUrl && (
                      <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-background p-3">
                        <img
                          src={logoUrl}
                          alt="Logo as it appears on your ads"
                          className="h-14 w-14 rounded-full border border-border bg-background object-contain p-1"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {businessName.trim() || "Your business name"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Sponsored · How it shows on Google
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Square, at least 128px (1200px works best).
                  </p>
                  {logoError && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
                      <AlertTriangle className="h-3 w-3" /> {logoError}
                    </p>
                  )}
                </div>
              </div>



              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Business description
                  </span>
                  <span className="group relative inline-flex">
                    <Info className="h-3.5 w-3.5 cursor-help text-muted-foreground hover:text-foreground" />
                    <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 rounded-lg bg-foreground p-3 text-xs leading-relaxed text-background opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                      The agent writes your ad copy, keywords and creatives from this. More detail
                      makes better ads.
                    </span>
                  </span>
                </div>
              </div>

              <textarea
                value={businessDesc}
                onChange={(e) => setBusinessDesc(e.target.value)}
                rows={5}
                placeholder={
                  businessType === "service"
                    ? "We're a neighbourhood salon in HSR Layout offering haircuts, colour and bridal packages. Known for same-day appointments and organic products."
                    : "The Crumb Company is a small neighbourhood bakery in HSR Layout, Bengaluru, known for fresh-baked buns with white butter and jam, bun maska and chai, and eggless cakes. We also make custom birthday cakes, cupcakes, and festive gift hampers. Most items are priced between ₹40 and ₹900, and cakes start at ₹650. Open daily 7am–10pm, with same-day cake orders before 2pm."
                }
                className="w-full resize-none rounded-xl border border-border bg-surface p-4 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
              />
              <div className="mt-2 flex items-center justify-end text-xs text-muted-foreground">
                <span>{businessDesc.trim().length} / 500</span>
              </div>

              <div className="my-6 border-t border-border" />

              {/* Store location on Google Maps */}
              <div>
                <div className="mb-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Store locations{" "}
                    <span className="normal-case tracking-normal text-muted-foreground">
                      (at least one)
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Add each store's Google Maps link so ads reach people nearby.
                  </p>
                </div>

                {/* Store picker */}
                <div className="relative mb-3">
                  <button
                    type="button"
                    onClick={() => setStorePickerOpen((o) => !o)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-left text-sm text-foreground hover:border-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {selectedStoreIds.length === 0
                        ? "Select stores"
                        : `${selectedStoreIds.length} store${selectedStoreIds.length > 1 ? "s" : ""} selected`}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </button>
                  {storePickerOpen && (
                    <div className="absolute z-30 mt-1.5 max-h-72 w-full overflow-auto rounded-lg border border-border bg-surface p-1.5 shadow-md">
                      {PINE_STORES.map((s) => {
                        const checked = selectedStoreIds.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              setSelectedStoreIds((prev) =>
                                checked ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                              )
                            }
                            className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-muted"
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
 checked
 ? "border-transparent bg-foreground text-background"
 : "border-border"
 }`}
                            >
                              {checked && <CheckCircle2 className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-foreground">
                                {s.name}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {s.address}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Map each selected store to a Maps link */}
                <div className="space-y-2.5">
                  {selectedStoreIds.map((id) => {
                    const store = PINE_STORES.find((s) => s.id === id);
                    if (!store) return null;
                    const link = storeLinks[id] ?? "";
                    const invalid = link.trim().length > 0 && !isValidMapsLink(link);
                    return (
                      <div key={id} className="rounded-xl border border-border bg-surface p-3.5">
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-foreground">
                              {store.name}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {store.address}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedStoreIds((prev) => prev.filter((x) => x !== id))
                            }
                            aria-label={`Remove ${store.name}`}
                            className="shrink-0 rounded-lg border border-border p-2 text-muted-foreground hover:border-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          <AdsBrandLogo brand="google-maps" size={18} /> Google Maps link
                        </label>
                        <input
                          value={link}
                          onChange={(e) => setStoreLink(id, e.target.value)}
                          placeholder="https://maps.app.goo.gl/xxxxxxxx"
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
                        />
                        {invalid && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                            <AlertTriangle className="h-3 w-3" /> That doesn't look like a Google
                            Maps link.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                {!hasStore && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                    <AlertTriangle className="h-3 w-3" /> Add a Maps link for at least one store.
                  </p>
                )}

                <p className="mt-1.5 text-xs text-muted-foreground">
                  On Google Maps, open your store →{" "}
                  <span className="font-medium text-foreground">Share</span> →{" "}
                  <span className="font-medium text-foreground">Copy link</span>.
                </p>

              </div>

              <div className="my-6 border-t border-border" />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <Globe className="h-3.5 w-3.5" /> Website{" "}
                    <span className="normal-case tracking-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://crumbcompany.in"
                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Where your ads send people.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    <AdsBrandLogo brand="whatsapp" size={18} /> WhatsApp link{" "}
                    <span className="normal-case tracking-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <input
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="https://wa.me/919845012345"
                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/50"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Adds a Chat on WhatsApp button to your ads.
                  </p>
                </div>
              </div>
            </StepShell>
          )}

          {/* Nav */}
          {/* Pinned to the bottom of the page in every step. */}
          <AppShellFooter>
          {relinkOnly ? (
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => navigate({ to: "/campaigns" })}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium sm:h-10 sm:min-w-36 sm:flex-none border border-border bg-background text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={() => navigate({ to: "/campaigns" })}
                disabled={!canNext}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium sm:h-10 sm:min-w-36 sm:flex-none bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                Done
              </button>
            </div>
          ) : (
          // Back and the next step share one size; on phones they split the row.
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => goToStep(current - 1)}
              disabled={current === 0}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium sm:h-10 sm:min-w-36 sm:flex-none border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40"
            >
              Back
            </button>
            {isLast ? (
              <button
                onClick={() =>
                  navigate({
                    to: "/campaigns/create/$stage",
                    params: { stage: "creation" },
                    search: { first: "1" },
                  })
                }
                disabled={!canNext}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium sm:h-10 sm:min-w-36 sm:flex-none bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                Create first ad
              </button>
            ) : (
              <button
                onClick={() => goToStep(current + 1)}
                disabled={!canNext}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium sm:h-10 sm:min-w-36 sm:flex-none bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                Continue
              </button>
            )}
          </div>
          )}
          </AppShellFooter>
        </div>

      </div>


      {/* Google Ads OAuth — mock browser window */}
      {adsOAuth !== "idle" && (
        <OAuthBrowserWindow
          onClose={() => setAdsOAuth("idle")}
          product="Google Ads"
          scopes={[
            "See and manage your Google Ads campaigns",
            "See your ad performance and reports",
            "Manage keywords, budgets and bids",
          ]}
          accounts={[
            { email: "hello@crumbcompany.in", name: "The Crumb Company", initial: "C" },
            { email: "orders@crumbcompany.in", name: "Crumb Company Orders", initial: "C" },
          ]}
          stage={adsOAuth}
          errorMessage={oauthError}
          onPick={pickAdsAccount}
          onGrant={grantAdsConsent}
          onRetry={startAdsOAuth}
          accountEmail={adsAccountEmail}
        />
      )}
    </AppShell>
  );
}

function ErrorBanner({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <div>
          <div className="text-xs font-semibold text-destructive">{title}</div>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground">{body}</p>
        </div>
      </div>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          <RefreshCw className="h-3 w-3" /> {actionLabel}
        </button>
      )}
    </div>
  );
}

// Each step opens with its icon, title and description. A step with a main
// action (e.g. Sign in with Google) wraps them and the action in a card;
// otherwise they read as a plain page title.
function StepShell({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-float-in">
      <div className={action ? "mb-5 rounded-xl border border-border bg-card p-4 sm:p-5" : "mb-5"}>
        {/* Stacked: the icon on top, then the title and description. */}
        <div className="flex flex-col items-start gap-3">
          <div className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${Icon === GoogleAdsLogo ? "bg-muted" : "bg-gradient-mint"}`}>
            <Icon className="h-5 w-5 text-foreground" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
      {children}
    </div>
  );
}

// A linked account: the service's logo on a white tile, what's linked, and
// Disconnect. Used for both the Google sign-in and the Google Ads account so
// the two read as one set.
function ConnectedCard({
  brand,
  title,
  meta,
  onDisconnect,
  children,
}: {
  brand: "google" | "google-ads";
  title: React.ReactNode;
  meta: React.ReactNode;
  onDisconnect?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-primary-soft p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
          <AdsBrandLogo brand={brand} size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">{title}</div>
          <div className="text-xs text-muted-foreground">{meta}</div>
        </div>
        {onDisconnect ? (
          <button onClick={onDisconnect} className="shrink-0 text-xs font-medium text-foreground hover:underline">
            Disconnect
          </button>
        ) : null}
      </div>
      {children}
    </div>
  );
}

// No fill either way: selected gets a dark outline, unselected a light one.
function TypeChoice({
  active,
  onClick,
  title,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
 active
 ? "border-foreground bg-transparent"
 : "border-border bg-transparent hover:border-foreground/30"
 }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="mt-0.5 text-xs leading-snug text-muted-foreground">{desc}</div>
      </div>
    </button>
  );
}

function HowToCreate({
  steps,
  cta,
}: {
  steps: { title: string; body: string }[];
  cta: { label: string; href: string };
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-foreground">
              {i + 1}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">{s.title}</div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {s.body}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <a
        href={cta.href}
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
      >
        {cta.label} <ArrowRight className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

/* ============================================================
   Mock OAuth "browser window"
   ============================================================ */

function OAuthBrowserWindow({
  onClose,
  product,
  scopes,
  accounts,
  stage,
  errorMessage,
  accountEmail,
  onPick,
  onGrant,
  onRetry,
}: {
  onClose: () => void;
  product: string;
  scopes: string[];
  accounts: { email: string; name: string; initial: string }[];
  stage: "chooser" | "consent" | "connecting" | "error";
  errorMessage: string;
  accountEmail: string;
  onPick: (email: string) => void;
  onGrant: (shouldFail: boolean) => void;
  onRetry: () => void;
}) {
  const [mccAgreed, setMccAgreed] = useState(false);
  const url =
    stage === "chooser"
      ? "accounts.google.com/o/oauth2/auth?client_id=pine-one"
      : stage === "error"
        ? "accounts.google.com/signin/oauth/error"
        : "accounts.google.com/signin/oauth/consent";

  return (
    // Phones: the sign-in window rises as a sheet from the bottom edge.
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-xl overflow-hidden overflow-y-auto rounded-t-2xl border border-border bg-background pb-[env(safe-area-inset-bottom)] shadow-md sm:max-h-none sm:rounded-xl sm:pb-0">
        {/* Browser chrome */}
        <div className="border-b border-transparent bg-muted/70">
          <div className="flex items-center gap-2 px-3 pt-3">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
              <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
              <span className="h-3 w-3 rounded-full bg-[#28c840]" />
            </div>
            <div className="ml-2 flex max-w-[70%] items-center gap-1.5 truncate rounded-t-lg border border-b-0 border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground">
              <AdsBrandLogo brand="google" size={14} />
              <span className="truncate">Sign in — Google Accounts</span>
              <button
                onClick={onClose}
                className="ml-1 text-muted-foreground hover:text-foreground"
                aria-label="Close window"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="flex items-center gap-1 text-muted-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              <ArrowRight className="h-3.5 w-3.5 opacity-40" />
              <RefreshCw className="h-3 w-3" />
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1">
              <Lock className="h-3 w-3 shrink-0 text-foreground" />
              <span className="truncate text-xs text-muted-foreground">{url}</span>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div className="max-h-[70vh] overflow-y-auto bg-background">
          <div className="border-b border-border px-6 py-4">
            <div className="flex items-center gap-2">
              <AdsBrandLogo brand="google" size={24} />
              <span className="text-sm font-medium text-foreground">Sign in with Google</span>
            </div>
          </div>

          {stage === "chooser" && (
            <div className="px-6 py-6">
              <h3 className="text-lg font-semibold text-foreground">Choose an account</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                to continue to Pine One · {product}
              </p>
              <div className="mt-5 space-y-1">
                {accounts.map((a) => (
                  <button
                    key={a.email}
                    onClick={() => onPick(a.email)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-muted"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background">
                      {a.initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-foreground">{a.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{a.email}</div>
                    </div>
                  </button>
                ))}
                <button className="mt-2 flex w-full items-center gap-3 rounded-lg border border-dashed border-border px-3 py-3 text-left text-sm text-muted-foreground hover:bg-muted">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border">
                    +
                  </div>
                  Use another account
                </button>
              </div>
            </div>
          )}

          {stage === "consent" && (
            <div className="px-6 py-6">
              <h3 className="text-base font-semibold text-foreground">
                Pine One wants access to your {product} account
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Signed in as {accountEmail || "your Google account"}. You can revoke this any time.
              </p>
              <ul className="mt-5 space-y-3">
                {scopes.map((s) => (
                  <li
                    key={s}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-foreground" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>

              {/* MCC link agreement */}
              <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface p-4">
                <input
                  type="checkbox"
                  checked={mccAgreed}
                  onChange={(e) => setMccAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                />
                <span className="text-xs leading-relaxed text-foreground">
                  <span className="font-semibold">
                    Link my Google Ads account to the Pine Labs manager account (MCC 428-771-9032).
                  </span>{" "}
                  This lets Pine Labs create, edit and optimise campaigns on my behalf. Billing
                  stays in my own Google Ads account and I can unlink at any time from Google Ads →
                  Settings → Account access.
                </span>
              </label>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                <button
                  onClick={() => onGrant(true)}
                  className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Deny
                </button>
                <button
                  onClick={() => onGrant(false)}
                  disabled={!mccAgreed}
                  className="rounded-lg bg-[#1a73e8] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Allow
                </button>
              </div>
              {!mccAgreed && (
                <p className="mt-2 text-right text-xs text-muted-foreground">
                  Agree to the manager account link to continue.
                </p>
              )}
            </div>
          )}

          {stage === "connecting" && (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-foreground" />
              <div className="mt-3 text-sm font-medium text-foreground">Connecting to {product}…</div>
              <div className="mt-1 text-xs text-muted-foreground">
                Granting access and linking to the Pine Labs manager account
              </div>
            </div>
          )}

          {stage === "error" && (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div className="mt-3 text-sm font-semibold text-foreground">Authorisation failed</div>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {errorMessage}
              </p>
              <div className="mt-6 flex justify-center gap-2">
                <button
                  onClick={onClose}
                  className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Close window
                </button>
                <button
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Try again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleAdsLogo({ className }: { className?: string }) {
  return <AdsBrandLogo brand="google-ads" size={20} className={className} />;
}
