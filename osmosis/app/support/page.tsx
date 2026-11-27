import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { SupportExperience } from "@/components/support/support-experience"
import { getSupportCatalog } from "@/lib/support/content"
import { parseSupportRouteContext } from "@/lib/support/navigation"

export const dynamic = "force-dynamic"

type SupportPageSearchParams = Record<string, string | string[] | undefined>

type SupportPageProps = {
  searchParams?: Promise<SupportPageSearchParams>
}

export default async function SupportPage({ searchParams }: SupportPageProps) {
  const catalog = await getSupportCatalog()
  const resolvedSearchParams = await searchParams
  const initialRouteContext = parseSupportRouteContext(resolvedSearchParams)

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            <SupportExperience catalog={catalog} initialRouteContext={initialRouteContext} />
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}
