// Only the exact UniBix origin uses the dedicated app entry. Keep the
// existing TobixFUOYE website, native endpoints and installed /uni app intact.
export const appOrigin = "https://app.unibix.com.ng"
const entries = new Map([
  ["/cbt", "cbt"], ["/study", "study"], ["/campus", "campus"],
  ["/profile", "me"], ["/downloads", "saved"], ["/history", "attempts"],
])
export function appRoute(url:URL,method:string,agent:string){
  if(url.origin!==appOrigin)return
  const path=url.pathname.replace(/\/$/,"")||"/"
  if(/^\/(?:admin|api\/(?:admin|cron|internal|korapay\/webhook|paystack\/webhook))(?:\/|$)/.test(path))return {kind:"deny"} as const
  if(method!=="GET"&&method!=="HEAD")return
  if((path==="/"||path==="/uni"||entries.has(path))&&/android/i.test(agent))
    return {kind:"download"} as const
  if(path==="/")return {kind:"shell"} as const
  const tab=entries.get(path)
  if(tab)return {kind:"tab",tab} as const
}
