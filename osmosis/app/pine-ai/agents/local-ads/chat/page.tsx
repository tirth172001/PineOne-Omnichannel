import { Suspense } from "react"

import { LocalAdsChat } from "@/components/agents/local-ads/local-ads-chat"

// Market Agent opens in its chat from My agents; the campaign screens stay at
// /pine-ai/agents/local-ads/campaigns. The layout supplies the app frame.
export default function LocalAdsChatPage() {
  return (
    <Suspense>
      <LocalAdsChat />
    </Suspense>
  )
}
