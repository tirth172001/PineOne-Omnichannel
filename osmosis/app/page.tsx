import { AppPage } from "@/components/home/app-page"
import { RefundsCard, SettlementsCard, TransactionsCard } from "@/components/home/home-overview-cards"
import {
  DownloadAppCard,
  ExploreProductsCard,
  HomeHeader,
  PinnedReportsCard,
} from "@/components/home/home-sections"

// Home, following the "Pine one Settlements" Figma (node 18:1678). The left
// nav is the app's existing sidebar.

export default function HomePage() {
  return (
    <AppPage header={<HomeHeader name="Krishnan" />} mobileSection="overview" className="bg-[#fafafa] dark:bg-background">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 sm:p-5 lg:pb-8">
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_354px]">
          <div className="flex min-w-0 flex-col gap-5">
            <TransactionsCard />
            <SettlementsCard />
            <div className="hidden xl:block">
              <ExploreProductsCard />
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <RefundsCard />
            <PinnedReportsCard />
            {/* Single column: the product banners follow the reports. */}
            <div className="xl:hidden">
              <ExploreProductsCard />
            </div>
            {/* The app QR isn't needed when already on a phone. */}
            <div className="hidden lg:block">
              <DownloadAppCard />
            </div>
          </div>
        </div>
      </div>
    </AppPage>
  )
}
