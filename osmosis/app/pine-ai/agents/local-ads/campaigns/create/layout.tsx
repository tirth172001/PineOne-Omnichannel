import { Suspense } from "react"

import { NewCampaign } from "@/components/agents/local-ads/campaign-create"

// The create flow lives in the layout so it stays mounted while the URL moves
// between stages (creation → edit → review) and keeps the merchant's answers.
export default function LocalAdsCreateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense>
        <NewCampaign />
      </Suspense>
      {children}
    </>
  )
}
