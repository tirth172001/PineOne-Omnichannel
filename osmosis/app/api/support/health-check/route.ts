import { NextResponse } from "next/server"

import { runMockHealthCheck } from "@/lib/support/mock-server"

export async function POST(request: Request) {
  const body = (await request.json()) as {
    productId?: string
    articleId?: string
    deviceId?: string
  }

  if (!body.productId || !body.articleId || !body.deviceId) {
    return NextResponse.json({ message: "productId, articleId, and deviceId are required" }, { status: 400 })
  }

  await new Promise((resolve) => {
    setTimeout(resolve, 800)
  })

  return NextResponse.json(
    runMockHealthCheck({
      productId: body.productId,
      articleId: body.articleId,
      deviceId: body.deviceId,
    })
  )
}
