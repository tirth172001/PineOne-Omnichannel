"use client"

import * as React from "react"
import Image from "next/image"

import { OpsLineTabs } from "@/components/agents/operations/ops-ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CheckCircle, Lock, SpinnerGap, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Plural checkout, simulated for the setup wizard's payment step: UPI (QR or
// UPI ID), card, netbanking and wallets, then a processing state and a
// receipt with a transaction ID. Nothing is charged.

type Method = "upi" | "card" | "netbanking" | "wallet"
type Phase = "pay" | "processing" | "paid"

const BANKS = [
  { id: "hdfc", name: "HDFC Bank" },
  { id: "icic", name: "ICICI Bank" },
  { id: "sbin", name: "State Bank of India" },
  { id: "utib", name: "Axis Bank" },
  { id: "kkbk", name: "Kotak Mahindra Bank" },
]
const WALLETS = [
  { id: "paytm", name: "Paytm" },
  { id: "phonepe", name: "PhonePe" },
  { id: "amazonpay", name: "Amazon Pay" },
  { id: "mobikwik", name: "MobiKwik" },
]
const UPI_APPS = ["googlepay", "phonepe", "paytm", "bhim"]

function rupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** A QR-looking pattern; the prototype has nothing to scan. */
function FakeQr() {
  const size = 25
  const finder = (x: number, y: number) =>
    [
      [0, 0],
      [size - 7, 0],
      [0, size - 7],
    ].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7)
  const finderOn = (x: number, y: number) => {
    const local = (v: number) => (v >= size - 7 ? v - (size - 7) : v)
    const lx = local(x)
    const ly = local(y)
    const ring = lx === 0 || lx === 6 || ly === 0 || ly === 6
    const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4
    return ring || core
  }
  const cells: React.ReactNode[] = []
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const on = finder(x, y) ? finderOn(x, y) : (x * 7 + y * 13 + x * y) % 5 < 2
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />)
    }
  }
  return (
    <svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} className="size-40 rounded-md bg-white fill-neutral-900" aria-label="UPI QR code">
      {cells}
    </svg>
  )
}

function Choice({
  selected,
  onSelect,
  logo,
  label,
}: {
  selected: boolean
  onSelect: () => void
  logo: string
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex items-center gap-3 rounded-md border border-border p-3 text-left text-sm text-foreground transition-colors hover:bg-muted/30",
        selected && "border-primary ring-1 ring-primary"
      )}
    >
      <Image src={logo} alt="" width={24} height={24} unoptimized className="size-6 rounded object-contain" />
      {label}
    </button>
  )
}

export function PluralCheckout({
  planName,
  amount,
  onClose,
  onPaid,
}: {
  planName: string
  /** Before GST. */
  amount: number
  onClose: () => void
  onPaid: (transactionId: string) => void
}) {
  const [method, setMethod] = React.useState<Method>("upi")
  const [phase, setPhase] = React.useState<Phase>("pay")
  const [bank, setBank] = React.useState(BANKS[0].id)
  const [wallet, setWallet] = React.useState(WALLETS[0].id)
  const [transactionId] = React.useState(() => `PLR${Date.now().toString().slice(-10)}`)
  const gst = Math.round(amount * 0.18 * 100) / 100
  const total = amount + gst

  const pay = () => {
    setPhase("processing")
    window.setTimeout(() => setPhase("paid"), 1800)
  }

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && phase === "pay") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose, phase])

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Plural checkout">
      <div className="absolute inset-0 bg-[rgba(12,12,9,0.5)] animate-in fade-in-0 duration-200" />
      <div className="relative grid max-h-[calc(100dvh-2rem)] w-full max-w-[760px] grid-cols-1 overflow-hidden rounded-xl bg-card shadow-xl animate-in fade-in-0 zoom-in-95 duration-200 md:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-4 border-b border-border bg-muted/50 p-5 md:border-r md:border-b-0">
          <div className="flex items-center gap-2">
            <Image src="/logos/pine-labs/pine-labs-icon.svg" alt="" width={28} height={28} unoptimized className="size-7" />
            <span className="flex flex-col">
              <span className="text-sm leading-5 font-medium text-foreground">Pine One</span>
              <span className="text-xs leading-4 text-muted-foreground">Agent subscriptions</span>
            </span>
          </div>
          <dl className="flex flex-col gap-2 text-sm leading-5">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Chargeback Agent · {planName}</dt>
              <dd className="text-foreground tabular-nums">{rupees(amount)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">GST (18%)</dt>
              <dd className="text-foreground tabular-nums">{rupees(gst)}</dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-border pt-2">
              <dt className="font-medium text-foreground">Total</dt>
              <dd className="text-base font-semibold text-foreground tabular-nums">{rupees(total)}</dd>
            </div>
          </dl>
          <p className="text-sm leading-5 text-muted-foreground">Billed monthly. Cancel any time from Manage agent.</p>
          <p className="mt-auto flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
            <Lock className="size-3.5" />
            Secured by Plural
          </p>
        </aside>

        <div className="flex min-h-[420px] flex-col overflow-y-auto">
          <div className="flex items-center justify-between gap-2 border-b border-border px-5 pt-3">
            {phase === "pay" ? (
              <OpsLineTabs<Method>
                value={method}
                onChange={setMethod}
                options={[
                  { value: "upi", label: "UPI" },
                  { value: "card", label: "Card" },
                  { value: "netbanking", label: "Netbanking" },
                  { value: "wallet", label: "Wallet" },
                ]}
              />
            ) : (
              <p className="pb-3 text-sm font-medium text-foreground">Payment</p>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Close"
              className="mb-2"
              disabled={phase === "processing"}
              onClick={phase === "paid" ? () => onPaid(transactionId) : onClose}
            >
              <X className="size-4" />
            </Button>
          </div>

          {phase === "pay" ? (
            <div className="flex flex-1 flex-col gap-5 p-5">
              {method === "upi" ? (
                <div className="flex flex-col items-center gap-4">
                  <FakeQr />
                  <p className="text-sm leading-5 text-muted-foreground">Scan with any UPI app</p>
                  <div className="flex gap-2">
                    {UPI_APPS.map((app) => (
                      <Image key={app} src={`/logos/upi-apps/${app}-circle.svg`} alt={app} width={28} height={28} unoptimized className="size-7" />
                    ))}
                  </div>
                  <div className="flex w-full items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    or pay with UPI ID
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <Input aria-label="UPI ID" placeholder="yourname@bank" className="h-9" />
                </div>
              ) : null}

              {method === "card" ? (
                <div className="grid grid-cols-2 gap-3">
                  <Input aria-label="Card number" placeholder="Card number" inputMode="numeric" className="col-span-2 h-9" />
                  <Input aria-label="Expiry" placeholder="MM / YY" className="h-9" />
                  <Input aria-label="CVV" placeholder="CVV" inputMode="numeric" className="h-9" />
                  <Input aria-label="Name on card" placeholder="Name on card" className="col-span-2 h-9" />
                </div>
              ) : null}

              {method === "netbanking" ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {BANKS.map((item) => (
                    <Choice
                      key={item.id}
                      selected={bank === item.id}
                      onSelect={() => setBank(item.id)}
                      logo={`/logos/banks/${item.id}/symbol.svg`}
                      label={item.name}
                    />
                  ))}
                </div>
              ) : null}

              {method === "wallet" ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {WALLETS.map((item) => (
                    <Choice
                      key={item.id}
                      selected={wallet === item.id}
                      onSelect={() => setWallet(item.id)}
                      logo={`/logos/upi-apps/${item.id}-circle.svg`}
                      label={item.name}
                    />
                  ))}
                </div>
              ) : null}

              <Button className="mt-auto h-10 w-full" onClick={pay}>
                Pay {rupees(total)}
              </Button>
            </div>
          ) : null}

          {phase === "processing" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <SpinnerGap className="size-8 animate-spin text-muted-foreground" />
              <p className="text-base leading-6 font-medium text-foreground">Processing payment</p>
              <p className="max-w-xs text-sm leading-5 text-muted-foreground">
                {method === "upi" ? "Approve the request in your UPI app." : "Waiting for your bank to confirm. Don’t close this window."}
              </p>
            </div>
          ) : null}

          {phase === "paid" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
              <CheckCircle className="size-10 text-emerald-600" />
              <div className="flex flex-col gap-1">
                <p className="text-base leading-6 font-medium text-foreground">Payment successful</p>
                <p className="text-sm leading-5 text-muted-foreground">
                  {rupees(total)} paid · Transaction ID <span className="text-foreground tabular-nums">{transactionId}</span>
                </p>
              </div>
              <Button onClick={() => onPaid(transactionId)}>Continue setup</Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
