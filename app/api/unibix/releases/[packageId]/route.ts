// Deployment source for Next's app/api/unibix/releases/[packageId]/route.ts.
// Copy the shared policy beside this route as policy.ts in the website repo.
import { parseFeed, updatePackages } from "./policy"

export const dynamic="force-dynamic"
const keys:Record<string,string> = {
  "com.tobixtech.unibix":"UNIBIX_OFFICIAL_ANDROID_RELEASE",
  "com.tobixtech.unibix.test":"UNIBIX_TEST_ANDROID_RELEASE",
}
export async function GET(_request:Request, {params}:{params:Promise<{packageId:string}>}) {
  const {packageId}=await params
  const now=Date.now()
  const headers={"Cache-Control":"no-store, max-age=0",Date:new Date(now).toUTCString()}
  if(!updatePackages.some(p=>p===packageId))return Response.json({error:"Unknown app"},{status:404,headers})
  try {
    const source=process.env[keys[packageId]]?.trim()
    const feed={schema:1,packageId,release:source?JSON.parse(source):null}
    parseFeed(feed,packageId,now)
    return Response.json(feed,{headers})
  } catch {
    // Broken configuration cannot block installed versions.
    return Response.json({error:"Release status unavailable"},{status:503,headers})
  }
}
