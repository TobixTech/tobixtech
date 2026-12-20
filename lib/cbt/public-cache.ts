// Only published, identical-for-everyone projections may use this cache.
// Never key by headers, cookies, user IDs, or arbitrary request URLs.
type PublicKey="exams"|"guides"|`guide/${string}`
export async function publicData<T>(key:PublicKey, load:()=>Promise<T>):Promise<T>{
  const edge=(globalThis.caches as (CacheStorage & {default?:Cache})|undefined)?.default
  if(!edge||process.env.NODE_ENV!=="production")return load()
  const url="https://tobixfuoye.com.ng/__published/v1/"+key
  try{
    const hit=await edge.match(url)
    if(hit)return await hit.json() as T
  }catch{/* A cache miss must never block a student. */}
  const value=await load()
  if(value!=null)try{
    await edge.put(url,Response.json(value,{headers:{"Cache-Control":"public,max-age=30"}}))
  }catch{/* Fall back to the original response. */}
  return value
}
