import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { PineAiExperience } from "@/components/pine-ai/pine-ai-experience"
import { getSupportCatalog } from "@/lib/support/content"
import { redirect } from "next/navigation"

type PineAiPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default async function PineAiPage({ searchParams }: PineAiPageProps) {
  const resolvedSearchParams = await searchParams
  if (!resolvedSearchParams?.view || resolvedSearchParams.view === "chat") {
    redirect("/?guide=guide")
  }
  const supportCatalog = await getSupportCatalog()

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            <PineAiExperience supportCatalog={supportCatalog} />
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}
