import { put } from "@vercel/blob"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll("files") as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    const uploads = await Promise.all(
      files.map(async (file) => {
        const safeName = `hostel-media/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`
        const blob = await put(safeName, file, { access: "public" })
        return { url: blob.url, type: file.type, name: file.name }
      })
    )

    return NextResponse.json({ uploads })
  } catch (error) {
    console.error("Media upload error:", error)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
