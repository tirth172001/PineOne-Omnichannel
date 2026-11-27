import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { SupportSearchPage, type SupportSearchScope } from "@/components/support/support-search-page"
import { getSupportCatalog } from "@/lib/support/content"

export const dynamic = "force-dynamic"

type SupportSearchPageSearchParams = Record<string, string | string[] | undefined>

type SupportSearchRouteProps = {
  searchParams?: Promise<SupportSearchPageSearchParams>
}

export default async function SupportSearchRoute({ searchParams }: SupportSearchRouteProps) {
  const catalog = await getSupportCatalog()
  const resolvedSearchParams = await searchParams
  const scope = resolveSearchScope(resolvedSearchParams?.scope)

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            <SupportSearchPage catalog={catalog} scope={scope} />
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}

function resolveSearchScope(value: string | string[] | undefined): SupportSearchScope {
  const scope = Array.isArray(value) ? value[0] : value
  if (scope === "videos" || scope === "issues") {
    return scope
  }

  return "faqs"
}
