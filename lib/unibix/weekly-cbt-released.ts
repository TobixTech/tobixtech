import "server-only"

export type ReleasedStanding = {
  place:number
  label:string
  score:number
  total:number
  aiCreditsAwarded:number|null
}
export type ReleasedStandings = {
  lane:"official"|"revision"
  roundTitle:string
  standings:ReleasedStanding[]
  aiAwardedCount:number
  airtimeAssignedCount:number
}
const anonymousLabel="•••••"
const integer=(value:unknown,low:number,high:number):value is number=>
  typeof value==="number"&&Number.isSafeInteger(value)&&value>=low&&value<=high
const record=(value:unknown):value is Record<string,unknown>=>
  !!value&&typeof value==="object"&&!Array.isArray(value)

// The service-only RPC masks profile names before returning data. Still enforce an exact response
// projection here: unexpected extra fields, full names, PII or id-derived labels never reach clients.
export function projectReleasedStandings(value:unknown):ReleasedStandings|null {
  if(value===null)return null
  if(!record(value)||!(value.lane==="official"||value.lane==="revision")||
      typeof value.roundTitle!=="string"||!value.roundTitle.trim()||value.roundTitle.length>160||
      !Array.isArray(value.standings)||value.standings.length>100||
      !integer(value.aiAwardedCount,0,1000000)||!integer(value.airtimeAssignedCount,0,30))
    throw new Error("Invalid released standings")
  const official=value.lane==="official"
  if(!official&&(value.aiAwardedCount!==0||value.airtimeAssignedCount!==0))throw new Error("Invalid revision rewards")
  const standings=value.standings.map((row:unknown):ReleasedStanding=>{
    if(!record(row)||!integer(row.place,1,10)||!integer(row.total,1,30)||!integer(row.score,0,row.total))
      throw new Error("Invalid released standing")
    const label=typeof row.label==="string"&&/^[A-Z][a-z]•••$/.test(row.label)?row.label:anonymousLabel
    const units=row.aiCreditsAwarded
    if(units!==null&&(!official||row.place!==1||row.score===0||!integer(units,1,20)))
      throw new Error("Invalid released award")
    return {place:row.place,label,score:row.score,total:row.total,aiCreditsAwarded:units as number|null}
  })
  // A reward tag cannot exceed the durable count. Ties may extend beyond the bounded leaderboard.
  if(standings.filter(row=>row.aiCreditsAwarded!==null).length>value.aiAwardedCount)
    throw new Error("Invalid released award count")
  return {lane:value.lane,roundTitle:value.roundTitle,standings,aiAwardedCount:value.aiAwardedCount,airtimeAssignedCount:value.airtimeAssignedCount}
}
