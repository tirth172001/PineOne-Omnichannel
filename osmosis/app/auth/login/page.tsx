"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { EnvelopeSimple, Lock } from "@/lib/reicon"
import { useRouter } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type LoginMode = "password" | "otp"

function LoginPage() {
  const router = useRouter()
  const { signInWithPassword, startOtp, signInWithProvider } = useAuthFlow()

  const [mode, setMode] = React.useState<LoginMode>("password")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")

    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Enter a valid work email.")
      return
    }

    if (mode === "password" && password.trim().length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }

    setIsSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 250))

    if (mode === "password") {
      signInWithPassword(email, password)
      router.push("/auth/role-selector")
    } else {
      startOtp(email)
      router.push("/auth/otp")
    }
  }

  const handleProviderSignIn = async (provider: "google" | "microsoft") => {
    setError("")
    setIsSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 250))
    signInWithProvider(provider)
    router.push("/auth/role-selector")
  }

  return (
    <div className="w-full max-w-[460px]">
      <Card className="gap-0 rounded-2xl bg-card p-6 sm:p-7">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold">Log in to Pine One</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use your merchant work email to continue.</p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
          <Button
            type="button"
            variant={mode === "password" ? "secondary" : "ghost"}
            onClick={() => setMode("password")}
          >
            Email + Password
          </Button>
          <Button
            type="button"
            variant={mode === "otp" ? "secondary" : "ghost"}
            onClick={() => setMode("otp")}
          >
            Email OTP
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Work email</Label>
            <div className="relative">
              <EnvelopeSimple className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="merchant@business.com"
                className="pl-9"
                autoComplete="email"
              />
            </div>
          </div>

          {mode === "password" ? (
            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="pl-9"
                  autoComplete="current-password"
                />
              </div>
            </div>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : mode === "password" ? "Log in" : "Send OTP"}
          </Button>
        </form>

        <div className="mt-6 space-y-3">
          <p className="text-center text-xs tracking-wide text-muted-foreground uppercase">Or continue with SSO</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => void handleProviderSignIn("google")} disabled={isSubmitting}>
              <Image src="/logo/google.svg" alt="" aria-hidden width={16} height={16} className="size-4" />
              Google
            </Button>
            <Button type="button" variant="outline" onClick={() => void handleProviderSignIn("microsoft")} disabled={isSubmitting}>
              <Image src="/logo/microsoft.svg" alt="" aria-hidden width={16} height={16} className="size-4" />
              Microsoft
            </Button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" className="font-medium text-foreground hover:underline">
            Sign up
          </Link>
        </p>
      </Card>
    </div>
  )
}

export default LoginPage
