import { AppPage } from "@/components/home/app-page"
import { SettlementsHeader, SettlementsPage } from "@/components/settlements/settlements-page"

export default function Page() {
  return (
    <AppPage header={<SettlementsHeader />} mobileSection="payments">
      <SettlementsPage />
    </AppPage>
  )
}
