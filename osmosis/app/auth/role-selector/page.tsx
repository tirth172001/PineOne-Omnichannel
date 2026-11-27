"use client"

import * as React from "react"
import { CaretRight, SignOut, Storefront } from "@/lib/reicon"
import { useRouter } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

const AUTH_METHOD_LABEL: Record<string, string> = {
  password: "Email + password",
  otp: "Email OTP",
  google: "Google SSO",
  microsoft: "Microsoft SSO",
}

function RoleSelectorPage() {
  const router = useRouter()
  const { authMethod, merchantProfiles, selectMerchantProfile, signOut } = useAuthFlow()

  const [isSubmitting, setIsSubmitting] = React.useState<string | null>(null)

  const handleSelect = async (profileId: string) => {
    setIsSubmitting(profileId)
    await new Promise((resolve) => window.setTimeout(resolve, 200))
    selectMerchantProfile(profileId)
    router.push("/")
  }

  return (
    <div className="w-full max-w-3xl">
      <Card className="gap-0 rounded-2xl bg-card p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[28px] leading-tight font-semibold">Select merchant profile</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Signed in via{" "}
              <span className="font-medium text-foreground">
                {AUTH_METHOD_LABEL[authMethod ?? ""] ?? "merchant authentication"}
              </span>
              . Choose a profile to continue.
            </p>
          </div>

          <Button type="button" variant="ghost" className="h-8 px-2.5" onClick={signOut}>
            <SignOut className="size-4" />
            Use another account
          </Button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {merchantProfiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => void handleSelect(profile.id)}
              disabled={Boolean(isSubmitting)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Storefront className="size-4 text-muted-foreground" />
                  <p className="truncate text-base font-medium">{profile.businessName}</p>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.merchantId} • {profile.deviceCount} devices
                </p>
              </div>
              <CaretRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}

export default RoleSelectorPage
