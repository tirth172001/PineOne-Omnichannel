"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowClockwise, EnvelopeSimple } from "@/lib/reicon"
import { useRouter } from "next/navigation"

import { useAuthFlow } from "@/components/auth/auth-flow-provider"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const OTP_LENGTH = 6
const RESEND_SECONDS = 30

function OtpPage() {
  const router = useRouter()
  const { pendingEmail, startOtp, verifyOtp } = useAuthFlow()

  const [otpCode, setOtpCode] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [resendIn, setResendIn] = React.useState(RESEND_SECONDS)

  React.useEffect(() => {
    if (!pendingEmail) {
      router.replace("/auth/login")
    }
  }, [pendingEmail, router])

  React.useEffect(() => {
    if (resendIn <= 0) {
      return
    }

    const timer = window.setInterval(() => {
      setResendIn((value) => Math.max(value - 1, 0))
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [resendIn])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")

    if (otpCode.length !== OTP_LENGTH) {
      setError("Enter the 6-digit OTP sent to your email.")
      return
    }

    setIsSubmitting(true)
    await new Promise((resolve) => window.setTimeout(resolve, 250))
    verifyOtp(otpCode)
    router.push("/auth/role-selector")
  }

  const handleResend = () => {
    if (resendIn > 0 || !pendingEmail) {
      return
    }

    startOtp(pendingEmail)
    setOtpCode("")
    setError("")
    setResendIn(RESEND_SECONDS)
  }

  return (
    <div className="w-full max-w-[460px]">
      <Card className="gap-0 rounded-2xl bg-card p-6 sm:p-7">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold">Verify email OTP</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter the code sent to <span className="font-medium text-foreground">{pendingEmail || "your email"}</span>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="otp-code">6-digit OTP</Label>
            <div className="relative">
              <EnvelopeSimple className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="otp-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={otpCode}
                onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
                placeholder="Enter OTP"
                className="pl-9 tracking-[0.2em]"
                autoComplete="one-time-code"
              />
            </div>
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Verifying..." : "Verify and continue"}
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Button type="button" variant="ghost" className="h-8 px-0" onClick={handleResend} disabled={resendIn > 0 || !pendingEmail}>
            <ArrowClockwise className="size-4" />
            {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
          </Button>
          <Link href="/auth/login" className="text-muted-foreground hover:text-foreground hover:underline">
            Use another email
          </Link>
        </div>
      </Card>
    </div>
  )
}

export default OtpPage
