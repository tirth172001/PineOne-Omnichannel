import Image from "next/image"

import { CurrentMerchantName } from "@/components/home/current-merchant-name"
import { PageHeader, PageHeaderDivider, PageHeaderMeta } from "@/components/home/page-header"
import { Button } from "@/components/ui/button"
import { Clock, Storefront } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Static home page sections from the "Pine one Settlements" Figma (Home,
// node 18:1678): greeting, alert banners, pinned reports, product tiles and
// the app download card.

const CARD = "relative flex min-w-0 flex-col overflow-hidden rounded-[18px] bg-card"
const ALERT_SURFACE =
  "relative overflow-hidden rounded-[18px] border border-muted bg-card shadow-[0_10px_25px_-5px_rgba(29,29,22,0.04)]"

/** Same header pattern as Settlements: title, facts row and Guide trigger. */
export function HomeHeader({ name }: { name: string }) {
  return (
    <PageHeader
      title={`Good morning, ${name}`}
      guideLabel="Home"
      meta={
        <>
          <PageHeaderMeta icon={<Storefront />}>
            <CurrentMerchantName /> · 3 stores
          </PageHeaderMeta>
          <PageHeaderDivider />
          <PageHeaderMeta icon={<Clock />}>Updated today, 3:32 PM</PageHeaderMeta>
        </>
      }
    />
  )
}

/** Alert on top of a stack: the cards behind peek out underneath. */
export function SettlementHolidayAlert() {
  return (
    <div className="relative pb-[10px]">
      <div aria-hidden="true" className="absolute inset-x-[19px] top-3 bottom-0 rounded-[18px] bg-card" />
      <div aria-hidden="true" className="absolute inset-x-[6px] top-1 bottom-1.5 rounded-[18px] bg-card" />
      <div className={cn(ALERT_SURFACE, "flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:py-6 sm:pr-6")}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[566px] max-w-full bg-gradient-to-r from-[rgba(255,222,222,0.5)] from-35% to-[rgba(255,241,241,0)] sm:right-0 sm:left-auto sm:bg-gradient-to-l dark:opacity-30"
        />
        {/* Phones: the illustration moves to the right of the copy. */}
        <div className="relative flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <Image src="/home/settlement-holiday.png" alt="" width={56} height={56} className="order-last size-[72px] shrink-0 object-cover sm:order-none sm:size-14" />
          <p className="min-w-0 flex-1 text-base leading-6 font-medium text-card-foreground sm:text-lg sm:leading-7">
            Payouts will be delayed due to a settlement holiday on 12 March 2027
          </p>
        </div>
        <Button variant="secondary" className="relative h-9 w-[212px] shrink-0 self-start bg-white px-3 text-secondary-foreground hover:bg-white/80 sm:w-auto dark:bg-muted">
          View details
        </Button>
      </div>
    </div>
  )
}

export function SettleOnDemandAlert() {
  return (
    <div className={cn(ALERT_SURFACE, "flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4")}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[237px] bg-[linear-gradient(106.16deg,rgba(239,222,255,0.5)_31.8%,rgba(248,241,255,0)_105.5%)] sm:right-0 sm:left-auto sm:bg-[linear-gradient(286.16deg,rgba(239,222,255,0.5)_31.8%,rgba(248,241,255,0)_105.5%)] dark:opacity-30"
      />
      <div className="relative flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-0">
        <span className="relative order-last size-[72px] shrink-0 overflow-hidden sm:order-none sm:size-14">
          <Image
            src="/home/lightning.png"
            alt=""
            width={120}
            height={128}
            className="absolute top-[calc(50%+1.65px)] left-[calc(50%-7.89px)] h-[78px] w-[73px] max-w-none sm:h-[60.6px] sm:w-[57px] -translate-x-1/2 -translate-y-1/2 object-cover"
          />
        </span>
        <p className="flex-1 text-base leading-6 font-medium text-card-foreground sm:text-lg sm:leading-7">Some of the settlements are ready to settle on demand</p>
      </div>
      <Button variant="secondary" className="relative h-9 w-[212px] shrink-0 self-start bg-white px-3 text-secondary-foreground hover:bg-white/80 sm:w-auto dark:bg-muted">
        Settle now
      </Button>
    </div>
  )
}

const PINNED_REPORTS = ["EMI Transactions report", "All transactions report", "UPI transactions report", "All transactions report"]

export function PinnedReportsCard() {
  return (
    <section className={cn(CARD, "pb-2")}>
      <div className="flex items-center justify-between px-6 pt-5 pb-2">
        <h2 className="text-lg leading-7 text-card-foreground">Pinned reports</h2>
        <Button variant="ghost" className="h-9 px-2.5">
          Pin new
        </Button>
      </div>
      <ul>
        {PINNED_REPORTS.map((report, index) => (
          <li key={index}>
            <a href="#" className="flex h-[52px] items-center gap-2 rounded-[18px] px-[21px] text-sm text-card-foreground transition-colors hover:bg-muted/40">
              <Image src="/home/icons/arrow-circle.svg" alt="" width={16} height={16} className="size-4 shrink-0 rotate-90" />
              {report}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const PRODUCTS = [
  { src: "/home/product-walk-ins.png", alt: "Drive more walk-ins to your store with GrowthHub" },
  { src: "/home/product-smartbill.png", alt: "SmartBill for smarter business" },
  { src: "/home/product-myemi.png", alt: "myEMI by Pine Labs Pay Later" },
  { src: "/home/product-contactless.png", alt: "Contactless payments" },
]

export function ExploreProductsCard() {
  return (
    <section className={CARD}>
      <div className="flex items-center justify-between p-5">
        <h2 className="text-lg leading-7 text-card-foreground">Explore Pine products</h2>
        <Button variant="ghost" className="h-9 px-3">
          View all
        </Button>
      </div>
      <div className="flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-6 [scrollbar-width:none] sm:scroll-px-6 sm:gap-[21px] sm:px-6 [&::-webkit-scrollbar]:hidden">
        {PRODUCTS.map((product) => (
          <a
            key={product.src}
            href="#"
            className="relative block aspect-[306/136] w-[min(280px,80vw)] shrink-0 snap-start overflow-hidden rounded-[11.4px] sm:w-[306px]"
          >
            <Image src={product.src} alt={product.alt} fill sizes="306px" className="object-cover" />
          </a>
        ))}
      </div>
    </section>
  )
}

export function DownloadAppCard() {
  return (
    <section className={cn(CARD, "items-center gap-6 py-4")}>
      <h2 className="text-base leading-6 font-medium text-card-foreground">Download Pineone app</h2>
      <div className="flex flex-col items-center gap-[13px]">
        <Image src="/home/app-qr.svg" alt="QR code to download the Pine One app" width={140} height={140} className="size-[140px]" />
        <div className="flex w-[51px] items-center justify-between">
          <Image src="/home/google-play.svg" alt="Google Play" width={15} height={16.48} className="h-[16.48px] w-[15px]" />
          <Image src="/home/app-store.svg" alt="App Store" width={16} height={16} className="size-4" />
        </div>
      </div>
    </section>
  )
}
