import { pushHandlers, type PushStore } from "./handlers"

type Rpc = (name: string, args: Record<string, unknown>) => Promise<{data: unknown; error: unknown}>

export function supabasePushStore(rpc: Rpc): PushStore {
  async function call(name: string, args: Record<string, unknown>) {
    const result = await rpc(name,args)
    if (result.error) throw new Error("Push store unavailable")
    return result.data
  }
  return {
    register: async (key,token) => {
      const result = await call("mobile_push_register",{p_key:key,p_token:token})
      if (result !== "ok" && result !== "limited" && result !== "unavailable") throw new Error("Unexpected registration result")
      return result
    },
    preview: async (actor,draft) => {
      const result = await call("mobile_push_preview",{p_actor:actor,p_title:draft.title,p_body:draft.body,p_route:draft.route}) as Awaited<ReturnType<PushStore["preview"]>>
      if (!result || typeof result.id !== "string" || !Number.isSafeInteger(result.eligibleCount)) throw new Error("Unexpected preview result")
      return result
    },
    launch: async (actor,id,count) => {
      const result = await call("mobile_push_launch",{p_actor:actor,p_id:id,p_count:count}) as Awaited<ReturnType<PushStore["launch"]>>
      if (!result || !["queued","missing","changed","expired"].includes(result.status)) throw new Error("Unexpected launch result")
      return result
    },
  }
}

// Instantiate only inside a server-only module in the TobixFuoye website.
// Then export each handler as POST in its own Next.js App Router route.ts.
export function createPushRoutes(input: Omit<Parameters<typeof pushHandlers>[0], "store"> & {rpc: Rpc}) {
  return pushHandlers({...input,store:supabasePushStore(input.rpc)})
}
