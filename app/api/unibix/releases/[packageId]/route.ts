// Deployment source for Next's app/api/unibix/releases/[packageId]/route.ts.
// Copy the shared policy beside this route as policy.ts in the website repo.
import { trackUniBix } from "@/lib/unibix/analytics"
import { isSpeculative } from "@/lib/unibix/analytics-filters"
import { readPublicReleaseState, apkAvailable, ReleaseFailure } from "@/lib/unibix/release-storage"
import { parseFeed, updatePackages } from "./policy"

export const dynamic="force-dynamic"
const keys:Record<string,string> = {
  "com.tobixtech.unibix":"UNIBIX_OFFICIAL_ANDROID_RELEASE",
  "com.tobixtech.unibix.test":"UNIBIX_TEST_ANDROID_RELEASE",
}
export async function GET(request:Request, {params}:{params:Promise<{packageId:string}>}) {
  const {packageId}=await params
  const now=Date.now()
  const headers={"Cache-Control":"no-store, max-age=0",Date:new Date(now).toUTCString()}
  if(!updatePackages.some(p=>p===packageId))return Response.json({error:"Unknown app"},{status:404,headers})
  let stage="configuration"
  try {
    const managed=packageId==="com.tobixtech.unibix"&&process.env.UNIBIX_RELEASE_MANAGEMENT==="1"
    const source=process.env[keys[packageId]]?.trim()
    let release=managed?null:source?JSON.parse(source):null
    if(managed){
      stage="release-pointer"
      const {state}=await readPublicReleaseState()
      stage="apk-availability"
      if(state&&!state.paused&&await apkAvailable(state.current)){
        const {sha256,size,...manifest}=state.current
        release=manifest
      }
    }
    const feed={schema:1,packageId,release}
    stage="manifest-validation"
    parseFeed(feed,packageId,now)
    stage="analytics"
    if (packageId==="com.tobixtech.unibix" && !isSpeculative(request.headers)) trackUniBix("update_check")
    return Response.json(feed,{headers})
  } catch(error) {
    // Record a fixed label and status only; never log signed URLs or credentials.
    const details = {
      "Android release storage is unavailable.": "storage-config",
      "Latest Android release could not be read.": "storage-read",
      "Android release metadata is invalid.": "pointer-invalid",
      "Storage returned an invalid size.": "pointer-size",
    } as const
    const reason = error instanceof ReleaseFailure && Object.prototype.hasOwnProperty.call(details, error.message)
      ? details[error.message as keyof typeof details]
      : error instanceof TypeError ? "type-error" : "unexpected"
    console.warn("Cloudflare preview release check failed", { stage, reason })
    // Broken configuration cannot block installed versions.
    return Response.json({error:"Release status unavailable"},{status:503,headers})
  }
}
