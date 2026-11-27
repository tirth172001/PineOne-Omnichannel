import { Suspense } from "react"

import { Onboarding } from "@/components/agents/local-ads/onboarding"

// Setup lives in the layout so it stays mounted while the URL moves between
// steps and keeps the linked account and business details.
export default function LocalAdsOnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense>
        <Onboarding />
      </Suspense>
      {children}
    </>
  )
}
