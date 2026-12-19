import type { Route } from "./handlers"

type Delivery = { token: string; title: string; body: string; route: Route }
type Outcome = { state: "accepted"; ticket: string } | { state: "invalid" | "rejected" | "unknown" }
type Exchange = (request: Request) => Promise<Response>

// No default fetch: the worker's server-only composition must inject it explicitly.
// An unknown outcome is not safe to retry blindly: Expo might have accepted the first request.
export async function exchangePush(
  input: readonly Delivery[],
  exchange: Exchange,
  accessToken?: string,
): Promise<Outcome[]> {
  const unknown = (): Outcome[] => input.map(() => ({state:"unknown"}))
  if (!input.length) return []
  if (input.length > 100) throw new Error("Use batches of at most 100")
  try {
    const response = await exchange(new Request("https://exp.host/--/api/v2/push/send",{
      method:"POST",redirect:"error",
      headers:{"Content-Type":"application/json",Accept:"application/json",...(accessToken ? {Authorization:`Bearer ${accessToken}`} : {})},
      body:JSON.stringify(input.map(item => ({
        to:item.token,title:item.title,body:item.body,channelId:"tobix-announcements",data:{route:item.route},
      }))),
    }))
    if (!response.ok) return unknown()
    const tickets = (await response.json()).data
    if (!Array.isArray(tickets) || tickets.length !== input.length) return unknown()
    return tickets.map((ticket): Outcome => {
      if (ticket?.status === "ok" && typeof ticket.id === "string") return {state:"accepted",ticket:ticket.id}
      if (ticket?.status === "error") return {state:ticket.details?.error === "DeviceNotRegistered" ? "invalid" : "rejected"}
      return {state:"unknown"}
    })
  } catch { return unknown() }
}
