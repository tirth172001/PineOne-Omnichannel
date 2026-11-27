"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const pathname = usePathname()

  if (pathname === "/auth/login1") {
    return <>{children}</>
  }

  return (
    <main className="min-h-screen bg-muted/35 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-6xl flex-col">
        <Link href="/auth/login" className="inline-flex w-fit items-center">
          <Image src="/pineone.svg" alt="Pine Labs One" width={136} height={40} className="h-10 w-auto" priority />
        </Link>
        <div className="flex flex-1 items-center justify-center py-6">{children}</div>
      </div>
    </main>
  )
}
