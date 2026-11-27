"use client"

// TanStack-style routing helpers for the Market Agent screens, backed by the
// Next.js router. The screens were ported from a TanStack Router prototype,
// so `<Link to params search>` and `useNavigate()` keep their original shape
// and resolve under the agent's base path.

import * as React from "react"
import NextLink from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"

export const LOCAL_ADS_BASE = "/pine-ai/agents/local-ads"

type Search = Record<string, string | number | boolean | undefined | null>

type To = {
  to: string
  params?: Record<string, string>
  search?: Search
}

// Legacy paths from the prototype that now point elsewhere.
const ALIASES: Record<string, string> = {
  "/campaigns/new": "/campaigns/create/creation",
  "/campaigns/create": "/campaigns/create/creation",
  "/onboarding": "/onboarding/step1",
  "/": "",
  "/dashboard": "/campaigns",
  "/analytics": "/campaigns",
}

export function resolveHref({ to, params, search }: To) {
  let path = to.replace(/\$([A-Za-z]+)/g, (_, key: string) => encodeURIComponent(params?.[key] ?? ""))
  path = ALIASES[path] ?? path
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(search ?? {})) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value))
  }
  const qs = query.toString()
  return `${LOCAL_ADS_BASE}${path}${qs ? `?${qs}` : ""}`
}

type LinkProps = Omit<React.ComponentProps<typeof NextLink>, "href"> & To

export function Link({ to, params, search, ...props }: LinkProps) {
  return <NextLink href={resolveHref({ to, params, search })} {...props} />
}

export function useNavigate() {
  const router = useRouter()
  return React.useCallback((target: To) => router.push(resolveHref(target)), [router])
}

/** Route params, e.g. `{ step }` or `{ campaignId }`. */
export function useRouteParams<T extends Record<string, string>>() {
  return useParams() as unknown as T
}

/** Query string as a plain object. */
export function useRouteSearch<T extends Record<string, string | undefined>>() {
  const params = useSearchParams()
  return React.useMemo(() => Object.fromEntries(params.entries()) as T, [params])
}
