export const DAY = 86_400_000
export type Release = {packageId:string;build:number;version:string;releasedAt:number;requiredAt:number|null;url:string;notes:string;fullyAvailable:boolean}
export const updatePackages = ["com.tobixtech.unibix.test","com.tobixtech.unibix"] as const
const record = (v:unknown):v is Record<string,unknown> => !!v && typeof v==="object" && !Array.isArray(v)
function epoch(v:unknown) {
  if(typeof v!=="string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)) return NaN
  const n=Date.parse(v)
  return Number.isFinite(n) && new Date(n).toISOString() === (v.length===20?v.replace("Z",".000Z"):v) ? n : NaN
}
export function approvedEndpoint(raw:string|undefined,pkg:string) {
  if(!raw || !updatePackages.some(p=>p===pkg))return null
  try{
    const url=new URL(raw)
    if(url.protocol!=="https:" || url.hostname!=="tobixfuoye.com.ng" || url.port || url.username || url.password || url.search || url.hash || url.pathname!=="/api/unibix/releases/"+pkg) return null
    return url.href
  }catch{return null}
}
function approvedInstall(raw:unknown,pkg:string) {
  if(typeof raw!=="string")return null
  try{
    const u=new URL(raw)
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash)return null
    if(pkg==="com.tobixtech.unibix" && u.hostname==="play.google.com" && u.pathname==="/store/apps/details" && u.search==="?id="+pkg) return u.href
    const channel=pkg==="com.tobixtech.unibix.test"?"test":"official"
    return u.hostname==="tobixfuoye.com.ng" && !u.search && new RegExp("^/unibix/download/"+channel+"/[a-zA-Z0-9._-]+$").test(u.pathname) && !u.pathname.endsWith("/.") && !u.pathname.endsWith("/..") ? u.href:null
  }catch{return null}
}
export function parseFeed(raw:unknown,pkg:string,serverNow:number): Release|null {
  if(!record(raw)||raw.schema!==1||raw.packageId!==pkg||!updatePackages.some(p=>p===pkg)||!Number.isFinite(serverNow)) throw new Error("Invalid release feed")
  if(raw.release===null)return null
  const r=raw.release
  if(!record(r)||!Number.isSafeInteger(r.build)||typeof r.build!=="number"||r.build<1||r.build>2_100_000_000||
    typeof r.version!=="string"||!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(r.version)||r.version.length>40||
    typeof r.fullyAvailable!=="boolean") throw new Error("Invalid release")
  const releasedAt=epoch(r.releasedAt)
  const parsed=epoch(r.requiredAt)
  const url=approvedInstall(r.url,pkg)
  if(!url||!Number.isFinite(releasedAt)||releasedAt>serverNow+30*DAY||
    (r.requiredAt!==null&&(!Number.isFinite(parsed)||parsed<releasedAt+3*DAY||!r.fullyAvailable)))throw new Error("Unsafe release")
  return {packageId:pkg,build:r.build,version:r.version,url,releasedAt,requiredAt:r.requiredAt===null?null:parsed,fullyAvailable:r.fullyAvailable,notes:typeof r.notes==="string"?r.notes.trim().slice(0,480):""}
}
export function decideUpdate(release:Release|null,installed:number,now:number) {
  if(!release||!Number.isSafeInteger(installed)||installed<1||release.build<=installed||!release.fullyAvailable||now<release.releasedAt)return null
  const days=Math.floor((now-release.releasedAt)/DAY)
  return {release,mandatory:release.requiredAt!==null&&now>=release.requiredAt,days,
    message:days===0?"A new version of Unibix is available.":`Your app is ${days} day${days===1?"":"s"} out of date.`}
}
export function reminderDue(previous:string|null,build:number,now:number) {
  if (!previous) return true
  const [code,at]=previous.split(":").map(Number)
  return code!==build || !Number.isFinite(at) || at>now || now-at>=DAY
}

