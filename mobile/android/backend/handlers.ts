type Result = "ok" | "limited" | "unavailable"
type Preview = { id: string; eligibleCount: number }
type QueueResult = { status: "queued" | "missing" | "changed" | "expired"; count?: number }
export type Route = "home" | "guide" | "cbt" | "settings"
type Draft = { title: string; body: string; route: Route }
export type PushStore = {
  register(key: string, token: string): Promise<Result>
  preview(actor: string, draft: Draft): Promise<Preview>
  launch(actor: string, id: string, count: number): Promise<QueueResult>
}
type Options = {
  store: PushStore
  registrationEnabled?: boolean
  launchEnabled?: boolean
  appOrigin: string
  // Must return a stable, server-derived HMAC key from verified install proof, never a client-selected identifier.
  verifiedInstallKey(request: Request, token: string): Promise<string | null>
  // Must check the staff session and the explicit permission on the server every time.
  authorize(request: Request): Promise<string | null>
}
const uuidShape = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const expoTokenShape = /^(?:ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{8,200}\]$/
const routes = new Set<Route>(["home", "guide", "cbt", "settings"])
const json = (value: object, status = 200) => Response.json(value, {status, headers: {"Cache-Control":"no-store"}})

async function parse(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let collected = ""
  let size = 0
  try {
    while (true) {
      const {value,done} = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 2048) {
        await reader.cancel()
        return null
      }
      collected += decoder.decode(value,{stream:true})
    }
    const value: unknown = JSON.parse(collected + decoder.decode())
    return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch {
    return null
  }
}

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length >= 1 && Array.from(trimmed).length <= maxLength && !/[\u0000-\u001f\u007f]/.test(trimmed) ? trimmed : null
}

export function pushHandlers(options: Options) {
  return {
    register: async (request: Request) => {
      if (request.method !== "POST") return json({error:"method"},405)
      if (options.registrationEnabled !== true) return json({error:"unavailable"},503)
      const data = await parse(request)
      const token = data?.token
      if (data?.platform !== "android" || data?.audience !== "general" || typeof token !== "string" || !expoTokenShape.test(token)) {
        return json({error:"invalid"},400)
      }
      try {
        const key = await options.verifiedInstallKey(request, token)
        if (!key || !/^[a-f0-9]{64}$/.test(key)) return json({error:"proof"},401)
        const result = await options.store.register(key,token)
        if (result === "ok") return json({registered:true})
        if (result === "limited") return json({error:"limited"},429)
        return json({error:"unavailable"},503)
      } catch {
        return json({error:"unavailable"},503)
      }
    },
    admin: async (request: Request) => {
      if (request.method !== "POST") return json({error:"method"},405)
      if (request.headers.get("origin") !== options.appOrigin) return json({error:"origin"},403)
      try {
        const actor = await options.authorize(request)
        if (!actor || !uuidShape.test(actor)) return json({error:"forbidden"},403)
        const data = await parse(request)
        if (data?.action === "preview") {
          const title = cleanText(data.title,70)
          const body = cleanText(data.body,180)
          const route = data.route as Route
          if (!title || !body || !routes.has(route)) return json({error:"invalid"},400)
          return json(await options.store.preview(actor,{title,body,route}))
        }
        if (data?.action === "launch") {
          if (options.launchEnabled !== true) return json({error:"unavailable"},503)
          if (data.confirm !== true || typeof data.previewId !== "string" || !uuidShape.test(data.previewId)
            || typeof data.eligibleCount !== "number" || !Number.isSafeInteger(data.eligibleCount)
            || data.eligibleCount < 1 || data.eligibleCount > 2147483647) return json({error:"invalid"},400)
          const result = await options.store.launch(actor,data.previewId,data.eligibleCount)
          if (result.status !== "queued") return json({error:"preview_required"},409)
          return json({queued:true,count:result.count},202)
        }
        return json({error:"invalid"},400)
      } catch {
        return json({error:"unavailable"},503)
      }
    },
  }
}
