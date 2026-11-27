import { NextResponse } from "next/server"

import { listMockSupportChats, upsertMockSupportChat } from "@/lib/support/mock-server"
import type { SupportChatRecord } from "@/lib/support/types"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const merchantId = searchParams.get("merchantId") ?? undefined

  return NextResponse.json(listMockSupportChats(merchantId))
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<SupportChatRecord>

  if (
    !body.merchantId ||
    !body.merchantName ||
    !body.flow ||
    !body.entryType ||
    !body.title ||
    !body.productId ||
    !body.productLabel ||
    !body.topicId ||
    !body.topicLabel ||
    !body.status ||
    !body.lastMessage
  ) {
    return NextResponse.json({ message: "Missing required chat fields" }, { status: 400 })
  }

  const record = upsertMockSupportChat({
    id: body.id,
    merchantId: body.merchantId,
    merchantName: body.merchantName,
    flow: body.flow,
    entryType: body.entryType,
    title: body.title,
    productId: body.productId,
    productLabel: body.productLabel,
    topicId: body.topicId,
    topicLabel: body.topicLabel,
    articleId: body.articleId ?? null,
    status: body.status,
    ticketReference: body.ticketReference ?? null,
    lastMessage: body.lastMessage,
    snapshot: body.snapshot ?? {},
  })

  return NextResponse.json(record, { status: 201 })
}
