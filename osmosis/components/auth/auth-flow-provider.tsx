"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

type AuthMethod = "password" | "otp" | "google" | "microsoft"

type MerchantProfile = {
  id: string
  businessName: string
  merchantId: string
  deviceCount: number
  /** Logo path; MerchantAvatar falls back to initials when missing. */
  logo?: string
  /**
   * "full": the side panel lists every module (Payments, Manage business and
   * Growth Hub as nested groups, Agents and the switchers). "flat": the same
   * modules with no nesting: every group's items (Devices, Promotions…) sit
   * at the top level.
   * Others keep the short default nav.
   */
  nav?: "full" | "flat"
}

type AuthFlowContextValue = {
  isAuthenticated: boolean
  authMethod: AuthMethod | null
  pendingEmail: string
  selectedProfile: MerchantProfile | null
  merchantProfiles: MerchantProfile[]
  signInWithPassword: (email: string, password: string) => void
  startOtp: (email: string) => void
  verifyOtp: (otpCode: string) => void
  signUp: (name: string, email: string, password: string, confirmPassword: string) => void
  signInWithProvider: (provider: "google" | "microsoft") => void
  selectMerchantProfile: (profileId: string) => void
  signOut: () => void
}

// GD Electronics is listed first: it is the default demo merchant and the
// merchant the Chargeback agent's sample cases belong to.
const MERCHANT_PROFILES: MerchantProfile[] = [
  // No logo yet (/avatars/gd-electronics.jpg is a person photo), so the
  // header shows the initials fallback.
  { id: "gd-electronics", businessName: "GD Electronics", merchantId: "MID-280212", deviceCount: 8 },
  { id: "sandowitch", businessName: "Sandowitch", merchantId: "MID-280143", deviceCount: 14, logo: "/avatars/sandowitch-logo.svg" },
  { id: "apollo-stores", businessName: "Apollo Stores", merchantId: "MID-280284", deviceCount: 21 },
  // Bakery in HSR Layout; the Market Agent demo runs as this merchant.
  { id: "the-crumb-company", businessName: "The Crumb Company", merchantId: "MID-280318", deviceCount: 2, logo: "/agents/local-ads/crumb-company-logo.png" },
  // Every module enabled: shows the full side panel (see components/home/full-sidebar-nav.tsx).
  { id: "shoppers-stop", businessName: "Shoppers Stop", merchantId: "MID-280355", deviceCount: 32, nav: "full" },
  // The same modules, no nested options.
  { id: "westside", businessName: "Westside", merchantId: "MID-280372", deviceCount: 18, nav: "flat" },
]

const AUTH_ENTRY_ROUTES = new Set(["/auth", "/auth/login", "/auth/login1", "/auth/signup", "/auth/otp"])
const ROLE_SELECTOR_ROUTE = "/auth/role-selector"
const DEV_BYPASS_ROUTES = new Set(["/", "/component", "/components"])
const AUTH_STORAGE_KEY = "osmosis.auth-flow.v1"

type PersistedAuthState = {
  isAuthenticated: boolean
  authMethod: AuthMethod | null
  pendingEmail: string
  selectedProfileId: string | null
}

const AuthFlowContext = React.createContext<AuthFlowContextValue | null>(null)

/**
 * Signed in by default (prototype): a first visit opens Home as GD Electronics
 * instead of the login page. Signing out is saved, so it sticks until the
 * next sign-in.
 */
const SIGNED_IN_DEFAULT: PersistedAuthState = {
  isAuthenticated: true,
  authMethod: "password",
  pendingEmail: "",
  selectedProfileId: MERCHANT_PROFILES[0].id,
}

function readPersistedAuthState(): PersistedAuthState {
  if (typeof window === "undefined") {
    return SIGNED_IN_DEFAULT
  }

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) {
      return SIGNED_IN_DEFAULT
    }

    const parsed = JSON.parse(raw) as Partial<PersistedAuthState>
    const allowedAuthMethods: AuthMethod[] = ["password", "otp", "google", "microsoft"]
    const authMethod = allowedAuthMethods.includes(parsed.authMethod as AuthMethod) ? (parsed.authMethod as AuthMethod) : null

    return {
      isAuthenticated: parsed.isAuthenticated === true,
      authMethod,
      pendingEmail: typeof parsed.pendingEmail === "string" ? parsed.pendingEmail : "",
      selectedProfileId: typeof parsed.selectedProfileId === "string" ? parsed.selectedProfileId : null,
    }
  } catch {
    return SIGNED_IN_DEFAULT
  }
}

function isDevAuthBypassEnabled(pathname: string, isAuthRoute: boolean) {
  if (process.env.NODE_ENV !== "development" || isAuthRoute || typeof window === "undefined") {
    return false
  }

  const params = new URLSearchParams(window.location.search)
  const overviewCards = params.get("overviewCards")
  const hasOverviewCardsPreview =
    pathname === "/" && ["1", "2", "3", "4"].includes(overviewCards ?? "")
  const hasOverviewStatePreview =
    pathname === "/" &&
    ["state_transactions", "state_payout", "state_refunds"].some((key) =>
      ["success", "empty", "error"].includes(params.get(key) ?? "")
    )

  const hasGlobalBypassFlag =
    params.get("authBypass") === "1" || params.get("preview") === "1"

  return hasOverviewCardsPreview || hasOverviewStatePreview || (DEV_BYPASS_ROUTES.has(pathname) && hasGlobalBypassFlag)
}

function AuthFlowProvider({ children }: { children: React.ReactNode }) {
  const [initialAuthState] = React.useState<PersistedAuthState>(() => readPersistedAuthState())

  const [isAuthenticated, setIsAuthenticated] = React.useState(initialAuthState.isAuthenticated)
  const [authMethod, setAuthMethod] = React.useState<AuthMethod | null>(initialAuthState.authMethod)
  const [pendingEmail, setPendingEmail] = React.useState(initialAuthState.pendingEmail)
  const [selectedProfile, setSelectedProfile] = React.useState<MerchantProfile | null>(
    MERCHANT_PROFILES.find((item) => item.id === initialAuthState.selectedProfileId) ?? null
  )

  const pathname = usePathname()
  const router = useRouter()

  const signInWithPassword = React.useCallback((email: string, _password: string) => {
    setPendingEmail(email.trim())
    setAuthMethod("password")
    setIsAuthenticated(true)
    setSelectedProfile(null)
  }, [])

  const startOtp = React.useCallback((email: string) => {
    setPendingEmail(email.trim())
    setAuthMethod("otp")
    setIsAuthenticated(false)
    setSelectedProfile(null)
  }, [])

  const verifyOtp = React.useCallback((otpCode: string) => {
    if (otpCode.trim().length < 6) {
      return
    }

    setAuthMethod("otp")
    setIsAuthenticated(true)
    setSelectedProfile(null)
  }, [])

  const signUp = React.useCallback(
    (_name: string, email: string, _password: string, _confirmPassword: string) => {
      setPendingEmail(email.trim())
      setAuthMethod("password")
      setIsAuthenticated(true)
      setSelectedProfile(null)
    },
    []
  )

  const signInWithProvider = React.useCallback((provider: "google" | "microsoft") => {
    setPendingEmail("")
    setAuthMethod(provider)
    setIsAuthenticated(true)
    setSelectedProfile(null)
  }, [])

  const selectMerchantProfile = React.useCallback((profileId: string) => {
    const profile = MERCHANT_PROFILES.find((item) => item.id === profileId) ?? null
    setSelectedProfile(profile)
  }, [])

  const signOut = React.useCallback(() => {
    setIsAuthenticated(false)
    setAuthMethod(null)
    setPendingEmail("")
    setSelectedProfile(null)
    // Saved, not cleared: with no saved state the prototype signs people in by default.
    if (typeof window !== "undefined") {
      const signedOut: PersistedAuthState = { isAuthenticated: false, authMethod: null, pendingEmail: "", selectedProfileId: null }
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(signedOut))
    }
    router.replace("/auth/login")
  }, [router])

  React.useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const payload: PersistedAuthState = {
      isAuthenticated,
      authMethod,
      pendingEmail,
      selectedProfileId: selectedProfile?.id ?? null,
    }

    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload))
  }, [authMethod, isAuthenticated, pendingEmail, selectedProfile])

  React.useEffect(() => {
    if (!pathname) {
      return
    }

    const isAuthRoute = pathname.startsWith("/auth")
    const isRoleSelectorRoute = pathname === ROLE_SELECTOR_ROUTE
    const isEntryAuthRoute = AUTH_ENTRY_ROUTES.has(pathname)
    const isDevAuthBypass = isDevAuthBypassEnabled(pathname, isAuthRoute)

    if (!isAuthenticated) {
      if (!isEntryAuthRoute && !isDevAuthBypass) {
        router.replace("/auth/login")
      }
      return
    }

    if (isAuthenticated && !selectedProfile) {
      if (!isRoleSelectorRoute) {
        router.replace(ROLE_SELECTOR_ROUTE)
      }
      return
    }

    // The role selector stays open to signed-in merchants, so its link always works for switching.
    if (isAuthenticated && selectedProfile && isAuthRoute && !isRoleSelectorRoute) {
      router.replace("/")
    }
  }, [isAuthenticated, pathname, router, selectedProfile])

  const isAllowedPath = React.useMemo(() => {
    if (!pathname) {
      return false
    }

    const isAuthRoute = pathname.startsWith("/auth")
    const isRoleSelectorRoute = pathname === ROLE_SELECTOR_ROUTE
    const isEntryAuthRoute = AUTH_ENTRY_ROUTES.has(pathname)
    const isDevAuthBypass = isDevAuthBypassEnabled(pathname, isAuthRoute)

    if (!isAuthenticated) {
      return isEntryAuthRoute || isDevAuthBypass
    }

    if (isAuthenticated && !selectedProfile) {
      return isRoleSelectorRoute
    }

    if (isAuthenticated && selectedProfile) {
      return !isAuthRoute || isRoleSelectorRoute
    }

    return false
  }, [isAuthenticated, pathname, selectedProfile])

  const contextValue = React.useMemo<AuthFlowContextValue>(
    () => ({
      isAuthenticated,
      authMethod,
      pendingEmail,
      selectedProfile,
      merchantProfiles: MERCHANT_PROFILES,
      signInWithPassword,
      startOtp,
      verifyOtp,
      signUp,
      signInWithProvider,
      selectMerchantProfile,
      signOut,
    }),
    [
      authMethod,
      isAuthenticated,
      pendingEmail,
      selectMerchantProfile,
      selectedProfile,
      signInWithPassword,
      signInWithProvider,
      signOut,
      signUp,
      startOtp,
      verifyOtp,
    ]
  )

  return (
    <AuthFlowContext.Provider value={contextValue}>
      {isAllowedPath ? children : null}
    </AuthFlowContext.Provider>
  )
}

function useAuthFlow() {
  const context = React.useContext(AuthFlowContext)
  if (!context) {
    throw new Error("useAuthFlow must be used within AuthFlowProvider")
  }
  return context
}

export { AuthFlowProvider, useAuthFlow }
export type { MerchantProfile, AuthMethod }
