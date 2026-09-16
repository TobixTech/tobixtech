import { put } from "@vercel/blob"
import { handleUpload } from "@vercel/blob/client"
import { type NextRequest, NextResponse } from "next/server"

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_BYTES = 100 * 1024 * 1024
const MAX_FILES = 8
const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".mov"])
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"])

function extensionOf(name: string) {
  const index = name.lastIndexOf(".")
  return index >= 0 ? name.slice(index).toLowerCase() : ""
}
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"])

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? ""
  if (contentType.includes("application/json")) {
    try {
      const body = await request.json()
      const jsonResponse = await handleUpload({
        body,
        request,
        onBeforeGenerateToken: async () => ({
          allowedContentTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
          maximumSizeInBytes: MAX_VIDEO_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ purpose: "hostel-media" }),
        }),
        onUploadCompleted: async () => undefined,
      })
      return NextResponse.json(jsonResponse)
    } catch (error) {
      console.error("Blob client upload token error:", error)
      const message = error instanceof Error ? error.message : "Could not prepare the upload"
      return NextResponse.json({ error: message }, { status: 500 })
    }
  }

  try {
    const formData = await request.formData()
    const files = formData.getAll("files").filter((value): value is File => value instanceof File && value.size > 0)
    if (!files.length) return NextResponse.json({ error: "No files provided" }, { status: 400 })
    if (files.length > MAX_FILES) return NextResponse.json({ error: `Upload up to ${MAX_FILES} files at a time` }, { status: 400 })

    for (const file of files) {
      const extension = extensionOf(file.name)
      const isImage = IMAGE_TYPES.has(file.type) || (!file.type && IMAGE_EXTENSIONS.has(extension))
      const isVideo = VIDEO_TYPES.has(file.type) || (!file.type && VIDEO_EXTENSIONS.has(extension))
      if (!isImage && !isVideo) return NextResponse.json({ error: `${file.name}: unsupported file type. Use JPG, PNG, WEBP, MP4, WEBM, or MOV.` }, { status: 415 })
      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
      if (file.size > maxBytes) return NextResponse.json({ error: `${file.name}: file is larger than ${isVideo ? "100MB" : "10MB"}` }, { status: 413 })
    }

    const uploads = await Promise.all(files.map(async (file) => {
      const safeName = `hostel-media/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`
      const blob = await put(safeName, file, { access: "public", contentType: file.type })
      return { url: blob.url, type: file.type, name: file.name, size: file.size }
    }))
    return NextResponse.json({ uploads })
  } catch (error) {
    console.error("Media upload error:", error)
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 })
  }
}

export const runtime = "nodejs"
export const maxDuration = 60
