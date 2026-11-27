import { NextResponse } from "next/server"

import { getBannerState, setBannerState } from "@/lib/support/mock-server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const merchantId = searchParams.get("merchantId")
  const productId = searchParams.get("productId")
  const deviceId = searchParams.get("deviceId")

  if (!merchantId || !productId) {
    return NextResponse.json({ message: "merchantId and productId are required" }, { status: 400 })
  }

  return NextResponse.json(getBannerState({ merchantId, productId, deviceId }))
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    merchantId?: string
    productId?: string
    deviceId?: string | null
    closedBannerShown?: boolean
  }

  if (!body.merchantId || !body.productId || typeof body.closedBannerShown !== "boolean") {
    return NextResponse.json({ message: "merchantId, productId, and closedBannerShown are required" }, { status: 400 })
  }

  return NextResponse.json(
    setBannerState(
      {
        merchantId: body.merchantId,
        productId: body.productId,
        deviceId: body.deviceId ?? null,
      },
      { closedBannerShown: body.closedBannerShown }
    )
  )
}
