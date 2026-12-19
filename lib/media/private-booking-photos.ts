import "server-only"
import { getCloudflareContext } from "@opennextjs/cloudflare"
import { createServiceClient } from "@/lib/supabase/service"
import { hashAccessToken, secureAccessToken } from "@/lib/media/s3"

const EXT: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
}
const PREFIX = "private-booking-photos/"
const MAX_BYTES = 4 * 1024 * 1024
type PhotoBucket = {
  put(key: string, data: ArrayBuffer, options: {httpMetadata: {contentType: string}}): Promise<unknown>
  get(key: string): Promise<{body: ReadableStream<Uint8Array>; size: number} | null>
  delete(key: string): Promise<void>
}

async function bookingBucket(): Promise<PhotoBucket | null> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const bucket = (env as unknown as { PRIVATE_BOOKING_PHOTOS?: PhotoBucket }).PRIVATE_BOOKING_PHOTOS
    return bucket && typeof bucket.put === "function" && typeof bucket.get === "function"
      && typeof bucket.delete === "function" ? bucket : null
  } catch {
    return null
  }
}
export function isBookingPhotoKey(key: string): boolean {
  return key.startsWith(PREFIX)
}
export async function storePrivateBookingPhoto(file: File, owner: string) {
  const ext = EXT[file.type]
  if (!ext || !file.size || file.size > MAX_BYTES) return null
  const bucket = await bookingBucket()
  if (!bucket) return null
  const id = crypto.randomUUID()
  const objectKey = `${PREFIX}${id}.${ext}`
  await bucket.put(objectKey, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } })
  try {
    const db = createServiceClient()
    const { error } = await db.from("media_assets").insert({
      id, object_key: objectKey, file_name: `booking-verification.${ext}`,
      mime_type: file.type, bytes: file.size, purpose: "verification", visibility: "private",
      status: "ready", primary_provider: "r2", r2_ready: true, b2_ready: false,
      uploader_id: owner, access_secret_hash: hashAccessToken(secureAccessToken()),
    })
    if (!error) return { id }
  } catch {
    // Roll back only the new object, never an existing booking's photo.
  }
  await bucket.delete(objectKey).catch(() => undefined)
  return null
}

export async function readPrivateBookingPhoto(id: string, key: string, mime: string, bytes: number) {
  if (!EXT[mime] || key !== `${PREFIX}${id}.${EXT[mime]}` ||
      !Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_BYTES) return null
  const bucket = await bookingBucket()
  const object = await bucket?.get(key)
  return object && object.size === bytes ? object.body : null
}
