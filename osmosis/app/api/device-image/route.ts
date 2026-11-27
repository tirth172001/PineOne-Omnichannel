import { readFile } from "node:fs/promises"
import path from "node:path"

import { NextResponse } from "next/server"

const DEVICE_IMAGE_MAP: Record<string, string> = {
  touch: "Touch.png",
  go: "Go.png",
  duo: "Duo.png",
  mini: "Mini.png",
  voicepod: "Voicepod.png",
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const model = normalizeModel(searchParams.get("model"))

  if (!model || !DEVICE_IMAGE_MAP[model]) {
    return NextResponse.json({ message: "Unknown device model" }, { status: 404 })
  }

  const filePath = path.resolve(process.cwd(), "../Assets/Device", DEVICE_IMAGE_MAP[model])

  try {
    const image = await readFile(filePath)

    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    })
  } catch {
    return NextResponse.json({ message: "Device image not found" }, { status: 404 })
  }
}

function normalizeModel(value: string | null) {
  if (!value) {
    return ""
  }

  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
}
