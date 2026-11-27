import type { Metadata, Viewport } from "next"
import { Anek_Devanagari, Geist, Geist_Mono, Inter } from "next/font/google"
import localFont from "next/font/local"
import Script from "next/script"
import { Suspense } from "react"

import "./globals.css"
import { AgentationOverlay } from "@/components/agentation-overlay"
import { AuthFlowProvider } from "@/components/auth/auth-flow-provider"
import { GuidePanel } from "@/components/guide/guide-panel"
import { GuideContextProvider } from "@/components/guide/guide-context"
import { GuideAnalyticsBridge } from "@/components/guide/guide-analytics-bridge"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"

// Opened from a phone's home screen, the prototype runs full screen.
export const metadata: Metadata = {
  title: "Pine One",
  appleWebApp: { capable: true, title: "Pine One", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
}

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
})

const fontDevanagari = Anek_Devanagari({
  weight: ["400", "500", "600", "700"],
  subsets: ["devanagari"],
  variable: "--font-devanagari",
})

const fontHeading = Geist({
  subsets: ["latin"],
  variable: "--font-heading",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

const fontSerif = localFont({
  src: [
    {
      path: "./fonts/Sentient-Variable.ttf",
      style: "normal",
      weight: "200 700",
    },
    {
      path: "./fonts/Sentient-VariableItalic.ttf",
      style: "italic",
      weight: "200 700",
    },
  ],
  variable: "--font-serif",
  display: "swap",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-demo-recording={process.env.DEMO ? "true" : undefined}
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        fontSans.variable,
        fontDevanagari.variable,
        fontHeading.variable,
        fontMono.variable,
        fontSerif.variable
      )}
    >
      <body>
        <Script
          src="https://mcp.figma.com/mcp/html-to-design/capture.js"
          strategy="afterInteractive"
        />
        <ThemeProvider>
          <AuthFlowProvider>
            <GuideContextProvider>
              <GuideAnalyticsBridge />
              {children}
              <Suspense fallback={null}>
                <GuidePanel />
              </Suspense>
              <Toaster />
            </GuideContextProvider>
          </AuthFlowProvider>
          <AgentationOverlay />
        </ThemeProvider>
      </body>
    </html>
  )
}
