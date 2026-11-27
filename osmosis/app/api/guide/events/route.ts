import { NextResponse } from "next/server"

type GuideAnalyticsEvent = {
  name: string
  detail: Record<string, unknown>
  occurredAt: string
}

const guideAnalyticsState = globalThis as typeof globalThis & {
  __osmosisGuideAnalyticsEvents?: GuideAnalyticsEvent[]
}

const guideAnalyticsEvents =
  guideAnalyticsState.__osmosisGuideAnalyticsEvents ??
  (guideAnalyticsState.__osmosisGuideAnalyticsEvents = [])

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<GuideAnalyticsEvent>
  if (typeof body.name !== "string" || !body.name.startsWith("guide:")) {
    return NextResponse.json({ message: "Invalid Guide event" }, { status: 400 })
  }

  guideAnalyticsEvents.push({
    name: body.name,
    detail: body.detail && typeof body.detail === "object" ? body.detail : {},
    occurredAt: new Date().toISOString(),
  })

  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function GET() {
  return NextResponse.json(guideAnalyticsEvents)
}
