import { readFile } from "node:fs/promises"
import { parseFeed, updatePackages } from "../../src/updates/policy.ts"

async function main(){
  const [pkg,filename,...extra]=process.argv.slice(2)
  if(!updatePackages.includes(pkg)||!filename||extra.length)throw new Error("Usage: node backend/releases/prepare.mjs PACKAGE_ID RELEASE_JSON")
  const release=JSON.parse(await readFile(filename,"utf8"))
  if(release===null){console.log("null");return}
  const now=Date.now()
  const approved=parseFeed({schema:1,packageId:pkg,release},pkg,now)
  if(!approved?.fullyAvailable)throw new Error("Finish the rollout before promoting the feed")
  if(approved.releasedAt>now)throw new Error("Publish only after the installation link is live")
  // Manual review still must confirm store country coverage or the APK signature/build number.
  const response=await fetch(approved.url,{
    method:"GET",redirect:"error",headers:{Range:"bytes=0-4095"},signal:AbortSignal.timeout(10_000),
  })
  const type=response.headers.get("content-type")??""
  await response.body?.cancel()
  const apk=new URL(approved.url).hostname!=="play.google.com" && approved.url.toLowerCase().endsWith(".apk")
  if(!response.ok || (apk?!/^(application\/vnd\.android\.package-archive|application\/octet-stream)(?:;|$)/i.test(type):!/^text\/html(?:;|$)/i.test(type))){
    throw new Error("Official update link did not serve the expected download or store page")
  }
  console.log(JSON.stringify({build:approved.build,version:approved.version,releasedAt:new Date(approved.releasedAt).toISOString(),
    requiredAt:approved.requiredAt===null?null:new Date(approved.requiredAt).toISOString(),url:approved.url,notes:approved.notes,fullyAvailable:true}))
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
