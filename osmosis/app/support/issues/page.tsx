import { HomeSidebar } from "@/components/home/home-sidebar"
import { MobileNavigationProvider } from "@/components/home/mobile-navigation-context"
import { SupportIssuesLibrary } from "@/components/support/support-issues-library"

export const dynamic = "force-dynamic"

type SupportIssuesPageSearchParams = Record<string, string | string[] | undefined>

type SupportIssuesPageProps = {
  searchParams?: Promise<SupportIssuesPageSearchParams>
}

export default async function SupportIssuesPage({ searchParams }: SupportIssuesPageProps) {
  const resolvedSearchParams = await searchParams
  const initialTicketRef = resolveTicketRef(resolvedSearchParams?.ticket_ref)

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f3f3f2] text-foreground transition-colors duration-300 ease-out lg:p-3">
      <MobileNavigationProvider>
        <div className="grid min-h-screen grid-cols-1 lg:min-h-[calc(100dvh-1.5rem)] lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-3">
          <HomeSidebar />

          <section className="h-[100dvh] min-w-0 overflow-hidden bg-card p-0 transition-colors duration-300 ease-out lg:h-[calc(100dvh-1.5rem)] lg:rounded-xl">
            <SupportIssuesLibrary initialTicketRef={initialTicketRef} />
          </section>
        </div>
      </MobileNavigationProvider>
    </main>
  )
}

function resolveTicketRef(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}
