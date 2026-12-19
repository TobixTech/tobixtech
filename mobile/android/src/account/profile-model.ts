export type CampusProfile = {displayName:string; email:string; campus:"fuoye"}
export function normalizedDisplayName(value:unknown):string|null{
  if(typeof value!=="string"||/[\p{Cc}\p{Cf}]/u.test(value))return null
  const name=value.trim().replace(/\s+/g," ")
  return name.length>=2&&name.length<=64?name:null
}
