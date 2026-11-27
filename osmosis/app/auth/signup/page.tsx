"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { Lock, User } from "@/lib/reicon"
import { useRouter } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function SignupPage() {
  const router = useRouter()
  const { signUp, signInWithProvider } = useAuthFlow()

  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")

    if (name.trim().length < 2) {
      setError("Enter your full name.")
      return
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Enter a valid work email.")
      return
    }

    if (password.trim().length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setIsSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 250))
    signUp(name, email, password, confirmPassword)
    router.push("/auth/role-selector")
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
          <h1 className="text-[28px] leading-tight font-semibold">Create your merchant account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Set up your Pine One access in under a minute.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signup-name">Full name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="signup-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Rajesh Kumar"
                className="pl-9"
                autoComplete="name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-email">Work email</Label>
            <Input
              id="signup-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="merchant@business.com"
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="signup-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimum 8 characters"
                className="pl-9"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-confirm-password">Confirm password</Label>
            <Input
              id="signup-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              autoComplete="new-password"
            />
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Sign up"}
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
          Already have an account?{" "}
          <Link href="/auth/login" className="font-medium text-foreground hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  )
}

export default SignupPage
