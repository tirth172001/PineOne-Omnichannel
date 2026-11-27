import { NextResponse } from "next/server"

import {
  createMockSupportTicket,
  listMockSupportTickets,
  updateMockSupportTicket,
} from "@/lib/support/mock-server"
import type { SupportTicketAttachment, SupportTicketDraft } from "@/lib/support/types"

function sanitizeAttachments(value: unknown): SupportTicketAttachment[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.flatMap((attachment) => {
    if (!attachment || typeof attachment !== "object") {
      return []
    }

    const candidate = attachment as Partial<SupportTicketAttachment>
    if (
      typeof candidate.id !== "string" ||
      typeof candidate.name !== "string" ||
      typeof candidate.mimeType !== "string" ||
      typeof candidate.size !== "number" ||
      (candidate.kind !== "image" && candidate.kind !== "video")
    ) {
      return []
    }

    return [
      {
        id: candidate.id,
        name: candidate.name,
        mimeType: candidate.mimeType,
        size: candidate.size,
        kind: candidate.kind,
      },
    ]
  })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const merchantId = searchParams.get("merchantId") ?? undefined

  return NextResponse.json(listMockSupportTickets(merchantId))
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<SupportTicketDraft>

  if (
    !body.merchantId ||
    !body.merchantName ||
    !body.productId ||
    !body.productLabel ||
    !body.topicId ||
    !body.topicLabel ||
    !body.issueTitle ||
    !body.priority
  ) {
    return NextResponse.json({ message: "Missing required ticket fields" }, { status: 400 })
  }

  const record = createMockSupportTicket({
    merchantId: body.merchantId,
    merchantName: body.merchantName,
    productId: body.productId,
    productLabel: body.productLabel,
    topicId: body.topicId,
    topicLabel: body.topicLabel,
    articleId: body.articleId ?? null,
    issueTitle: body.issueTitle,
    deviceId: body.deviceId ?? null,
    diagnosticRunId: body.diagnosticRunId ?? null,
    stepsTried: Array.isArray(body.stepsTried) ? body.stepsTried : [],
    priority: body.priority,
    notes: typeof body.notes === "string" ? body.notes : "",
    attachments: sanitizeAttachments(body.attachments),
    entityType: body.entityType ?? null,
    entityId: body.entityId ?? null,
    entityState: body.entityState ?? null,
  })

  return NextResponse.json(record, { status: 201 })
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as Partial<SupportTicketDraft> & {
    reference?: string
  }

  if (!body.reference) {
    return NextResponse.json({ message: "Missing ticket reference" }, { status: 400 })
  }

  const record = updateMockSupportTicket(body.reference, {
    ...(body.merchantId ? { merchantId: body.merchantId } : {}),
    ...(body.merchantName ? { merchantName: body.merchantName } : {}),
    ...(body.productId ? { productId: body.productId } : {}),
    ...(body.productLabel ? { productLabel: body.productLabel } : {}),
    ...(body.topicId ? { topicId: body.topicId } : {}),
    ...(body.topicLabel ? { topicLabel: body.topicLabel } : {}),
    ...(body.articleId !== undefined ? { articleId: body.articleId ?? null } : {}),
    ...(body.issueTitle ? { issueTitle: body.issueTitle } : {}),
    ...(body.deviceId !== undefined ? { deviceId: body.deviceId ?? null } : {}),
    ...(body.diagnosticRunId !== undefined ? { diagnosticRunId: body.diagnosticRunId ?? null } : {}),
    ...(Array.isArray(body.stepsTried) ? { stepsTried: body.stepsTried } : {}),
    ...(body.priority ? { priority: body.priority } : {}),
    ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
    ...(body.attachments ? { attachments: sanitizeAttachments(body.attachments) } : {}),
    ...(body.entityType !== undefined ? { entityType: body.entityType ?? null } : {}),
    ...(body.entityId !== undefined ? { entityId: body.entityId ?? null } : {}),
    ...(body.entityState !== undefined ? { entityState: body.entityState ?? null } : {}),
  })

  if (!record) {
    return NextResponse.json({ message: "Ticket not found" }, { status: 404 })
  }

  return NextResponse.json(record)
}
