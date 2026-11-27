import { notFound } from "next/navigation"

import { AppPage } from "@/components/home/app-page"
import { SettlementDetail, SettlementDetailHeader } from "@/components/settlements/settlement-detail"
import { getSettlement } from "@/lib/settlements/data"

export default async function Page({ params }: { params: Promise<{ settlementId: string }> }) {
  const { settlementId } = await params
  const settlement = getSettlement(settlementId)
  if (!settlement) notFound()

  return (
    <AppPage header={<SettlementDetailHeader />}>
      <SettlementDetail settlement={settlement} />
    </AppPage>
  )
}
