import { Suspense } from "react"

import { CampaignDetail } from "@/components/agents/local-ads/campaign-detail"

export default function LocalAdsCampaignPage() {
  return (
    <Suspense>
      <CampaignDetail />
    </Suspense>
  )
}
