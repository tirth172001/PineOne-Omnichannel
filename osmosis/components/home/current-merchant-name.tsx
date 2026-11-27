"use client"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"

/** The signed-in merchant's name, for server-rendered headers (GD Electronics until a profile is picked). */
function CurrentMerchantName() {
  const { selectedProfile } = useAuthFlow()
  return <>{selectedProfile?.businessName ?? "GD Electronics"}</>
}

export { CurrentMerchantName }
