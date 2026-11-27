"use client"

import * as React from "react"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"

export const LOCAL_ADS_MERCHANT_ID = "the-crumb-company"

/**
 * Market Agent runs as The Crumb Company. Keep that selection in the shared
 * auth state so Home and other pages continue using the demo merchant.
 */
export function LocalAdsMerchantSwitch() {
  const { selectedProfile, selectMerchantProfile } = useAuthFlow()

  React.useEffect(() => {
    if (!selectedProfile || selectedProfile.id === LOCAL_ADS_MERCHANT_ID) return
    selectMerchantProfile(LOCAL_ADS_MERCHANT_ID)
  }, [selectedProfile, selectMerchantProfile])

  return null
}
