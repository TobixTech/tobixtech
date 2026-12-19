export type ReviewState = "pending" | "approved" | "rejected" | "hidden"
export type RoomReview = { id: string; rating: number; body: string; publishedAt: string }
export type RoomReviewPage = {
  items: RoomReview[]; mine: { state: ReviewState; rating: number; body: string } | null; eligible: boolean
  summary: { count: number; average: number }; nextOffset: number | null
}
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)
const validRating = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 5
const state = (x: unknown): x is ReviewState => typeof x === "string" && ["pending","approved","rejected","hidden"].includes(x)
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const control = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u
const contact = /(?:https?:\/\/|www\.|mailto:|tel:|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[ .()-]*){7,})/i
export function cleanRoomReview(raw: unknown) {
  if (typeof raw !== "string") return null
  const clean = raw.replace(/\r\n?/g, "\n").trim()
  return clean.length >= 10 && clean.length <= 500 && !control.test(clean)
    && !contact.test(clean) && !/[<>]/.test(clean) ? clean : null
}
export function parseRoomReviews(raw: unknown): RoomReviewPage | null {
  if (!obj(raw) || !Array.isArray(raw.items) || raw.items.length > 10 || !obj(raw.summary)) return null
  const { count, average } = raw.summary
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 || typeof average !== "number"
    || !Number.isFinite(average) || average < 0 || average > 5) return null
  const items = raw.items.flatMap((v: unknown) => {
    if (!obj(v) || typeof v.id !== "string" || !uuid.test(v.id) || !validRating(v.rating)
      || typeof v.publishedAt !== "string" || !Number.isFinite(Date.parse(v.publishedAt))) return []
    const body = cleanRoomReview(v.body)
    return body ? [{id:v.id,rating:v.rating,body,publishedAt:v.publishedAt}] : []
  })
  const ownBody = obj(raw.mine) ? cleanRoomReview(raw.mine.body) : null
  const mine = obj(raw.mine) && state(raw.mine.state) && validRating(raw.mine.rating) && ownBody
    ? {state:raw.mine.state,rating:raw.mine.rating,body:ownBody} : null
  const nextOffset = typeof raw.nextOffset === "number" && Number.isInteger(raw.nextOffset) && raw.nextOffset > 0
    && raw.nextOffset <= 500 && raw.nextOffset % 10 === 0 ? raw.nextOffset : null
  return {items,mine,eligible:raw.eligible===true&&!mine,summary:{count,average},nextOffset}
}
