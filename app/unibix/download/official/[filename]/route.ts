import { filename, MIME } from "@/lib/unibix/release-model"
import { apkAvailable, downloadObjectUrl, readPublicReleaseState } from "@/lib/unibix/release-storage"
import { isInitialApkRequest } from "@/lib/unibix/analytics-filters"
import { trackUniBix } from "@/lib/unibix/analytics"
export const runtime="nodejs"
export const dynamic="force-dynamic"
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
const missing=()=>new Response("This Android release is not available.",{status:404,headers})
const outage=()=>new Response("Android download is temporarily unavailable.",{status:503,headers})
async function download(req:Request,{params}:{params:Promise<{filename:string}>},method:"GET"|"HEAD"){
 const {filename:name}=await params
 if(process.env.UNIBIX_RELEASE_MANAGEMENT!=="1"||!name||!/^[a-zA-Z0-9._-]{12,120}\.apk$/.test(name))return missing()
 try{
  const {state}=await readPublicReleaseState()
  if(!state||state.paused)return missing()
  const release=[state.current,...state.history].find(v=>filename(v)===name)
  if(!release)return missing()
  if(!await apkAvailable(release))return outage()
  if(method==="HEAD")return new Response(null,{headers:{...headers,"Content-Type":MIME,"Content-Length":String(release.size),"Content-Disposition":'attachment; filename="'+name+'"'}})
  // The browser downloads directly from R2. Large APKs never cross a Vercel Function response body.
  const response=new Response(null,{status:307,headers:{...headers,Location:downloadObjectUrl(release)}})
  if(isInitialApkRequest(req.headers))trackUniBix("apk_start",release.build)
  return response
 }catch{return outage()}
}
export const GET=(req:Request,c:{params:Promise<{filename:string}>})=>download(req,c,"GET")
export const HEAD=(req:Request,c:{params:Promise<{filename:string}>})=>download(req,c,"HEAD")
