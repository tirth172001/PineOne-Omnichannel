import { Suspense } from "react"

import { Campaigns } from "@/components/agents/local-ads/campaigns-list"

export default function LocalAdsCampaignsPage() {
  return (
    <Suspense>
      <Campaigns />
    </Suspense>
  )
}
